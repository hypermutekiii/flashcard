// Cây thư mục lồng nhau. Logic thuần, không DOM, không IndexedDB.
import { cleanText, textKey } from './text.js';

const collator = new Intl.Collator('vi', { numeric: true });

export function compareNames(a, b) {
  return collator.compare(a, b);
}

export function buildDeckTree(decks) {
  const nodes = new Map(decks.map((d) => [d.id, { deck: d, children: [] }]));
  const roots = [];
  for (const node of nodes.values()) {
    const parent = node.deck.parentId == null ? null : nodes.get(node.deck.parentId);
    (parent ? parent.children : roots).push(node);
  }
  const sort = (list) => {
    list.sort((a, b) => compareNames(a.deck.name, b.deck.name));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

export function flattenTree(tree) {
  const out = [];
  const walk = (list, depth) => {
    for (const n of list) {
      out.push({ deck: n.deck, depth });
      walk(n.children, depth + 1);
    }
  };
  walk(tree, 0);
  return out;
}

// Chính nó và mọi thư mục con cháu.
export function subtreeIds(decks, deckId) {
  const ids = new Set([deckId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const d of decks) {
      if (d.parentId != null && ids.has(d.parentId) && !ids.has(d.id)) {
        ids.add(d.id);
        grew = true;
      }
    }
  }
  return ids;
}

export function deckPath(decks, deckId) {
  const byId = new Map(decks.map((d) => [d.id, d]));
  const names = [];
  const seen = new Set();
  for (let d = byId.get(deckId); d && !seen.has(d.id); d = byId.get(d.parentId)) {
    seen.add(d.id);
    names.unshift(d.name);
  }
  return names.join(' > ');
}

export function parseDeckPath(text) {
  return String(text ?? '').split('>').map(cleanText).filter(Boolean);
}

export function findChild(decks, parentId, name) {
  const key = textKey(name);
  return decks.find((d) => (d.parentId ?? null) === parentId && textKey(d.name) === key);
}

// Dùng thư mục đã có, chỉ tạo phần còn thiếu (giữ đúng cách viết trong `parts`).
export function planEnsurePath(decks, parts, nowIso) {
  if (!parts || parts.length === 0) throw new Error('Đường dẫn thư mục không được rỗng.');
  const created = [];
  let parentId = null;
  for (const raw of parts) {
    const name = cleanText(raw);
    const found = findChild([...decks, ...created], parentId, name);
    if (found) {
      parentId = found.id;
      continue;
    }
    const deck = {
      id: crypto.randomUUID(), name, parentId, archived: false,
      createdAt: nowIso, updatedAt: nowIso,
    };
    created.push(deck);
    parentId = deck.id;
  }
  return { deckId: parentId, created };
}

export function validateDeckName(decks, { name, parentId, exceptId = null }) {
  const clean = cleanText(name);
  if (!clean) return 'Tên thư mục không được để trống.';
  if (clean.includes('>')) return 'Tên thư mục không được chứa dấu >.';
  const key = textKey(clean);
  const dup = decks.some((d) => d.id !== exceptId
    && (d.parentId ?? null) === (parentId ?? null) && textKey(d.name) === key);
  return dup ? 'Đã có thư mục cùng tên ở đây.' : null;
}

// Không cho chuyển vào chính nó hay vào con cháu của nó.
export function canMoveDeck(decks, deckId, newParentId) {
  const byId = new Map(decks.map((d) => [d.id, d]));
  const seen = new Set();
  let cur = newParentId;
  while (cur != null) {
    if (cur === deckId) return false;
    if (seen.has(cur)) return false; // cây hỏng (cha vòng tròn): dừng, từ chối
    seen.add(cur);
    cur = byId.get(cur)?.parentId ?? null;
  }
  return true;
}

// Kế hoạch xóa: cả cây con. Không đụng reviewLogs.
// Thẻ có deckId trong cây con nhưng ghi chú của nó còn sống ở thư mục NGOÀI cây thì GIỮ LẠI
// (xóa sẽ làm mất dữ liệu của ghi chú còn sống). Chỉ thẻ mồ côi (không có ghi chú) mới bị xóa theo.
export function planDeckDelete({ decks, notes, cards }, deckId) {
  const ids = subtreeIds(decks, deckId);
  const noteIdSet = new Set(notes.filter((n) => ids.has(n.deckId)).map((n) => n.id));
  const allNoteIds = new Set(notes.map((n) => n.id));
  const cardIds = cards
    .filter((c) => noteIdSet.has(c.noteId) || (ids.has(c.deckId) && !allNoteIds.has(c.noteId)))
    .map((c) => c.id);
  return { deckIds: [...ids], noteIds: [...noteIdSet], cardIds };
}

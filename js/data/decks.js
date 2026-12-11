// Thư mục (deck). Quy tắc tên, cây và xóa nằm ở core/deck-tree.js; file này chỉ đọc và ghi.
import { getDb, writeTransaction } from './db.js';
import { cleanText } from '../core/text.js';
import { validateDeckName, planEnsurePath, planDeckDelete, canMoveDeck } from '../core/deck-tree.js';

export function listDecks() {
  return getDb().getAll('decks');
}

// Kiểm tra tên rồi ghi trong cùng một giao dịch, để hai thao tác cùng lúc không tạo trùng tên.
export function createDeck({ name, parentId = null }) {
  return writeTransaction(['decks'], async (tx) => {
    const store = tx.objectStore('decks');
    const decks = await store.getAll();
    if (parentId != null && !decks.some((d) => d.id === parentId)) throw new Error('Không tìm thấy thư mục cha.');
    const problem = validateDeckName(decks, { name, parentId });
    if (problem) throw new Error(problem);
    const nowIso = new Date().toISOString();
    const deck = {
      id: crypto.randomUUID(), name: cleanText(name), parentId, archived: false,
      createdAt: nowIso, updatedAt: nowIso,
    };
    await store.put(deck);
    return deck;
  });
}

export function renameDeck(id, name) {
  return writeTransaction(['decks'], async (tx) => {
    const store = tx.objectStore('decks');
    const decks = await store.getAll();
    const deck = decks.find((d) => d.id === id);
    if (!deck) throw new Error('Không tìm thấy thư mục.');
    const problem = validateDeckName(decks, { name, parentId: deck.parentId, exceptId: id });
    if (problem) throw new Error(problem);
    await store.put({ ...deck, name: cleanText(name), updatedAt: new Date().toISOString() });
  });
}

export function moveDeck(id, newParentId) {
  return writeTransaction(['decks'], async (tx) => {
    const store = tx.objectStore('decks');
    const decks = await store.getAll();
    const deck = decks.find((d) => d.id === id);
    if (!deck) throw new Error('Không tìm thấy thư mục.');
    if (newParentId != null && !decks.some((d) => d.id === newParentId)) throw new Error('Không tìm thấy thư mục cha.');
    if (!canMoveDeck(decks, id, newParentId)) throw new Error('Không chuyển được thư mục vào chính nó hay thư mục con của nó.');
    const problem = validateDeckName(decks, { name: deck.name, parentId: newParentId ?? null, exceptId: id });
    if (problem) throw new Error(problem);
    await store.put({ ...deck, parentId: newParentId ?? null, updatedAt: new Date().toISOString() });
  });
}

// Dùng thư mục đã có, chỉ tạo phần còn thiếu; trả về id của thư mục cuối đường dẫn.
export function ensureDeckPath(parts) {
  return writeTransaction(['decks'], async (tx) => {
    const store = tx.objectStore('decks');
    const { deckId, created } = planEnsurePath(await store.getAll(), parts, new Date().toISOString());
    for (const deck of created) await store.put(deck);
    return deckId;
  });
}

async function readPlan(tx, id) {
  const [decks, notes, cards] = await Promise.all([
    tx.objectStore('decks').getAll(), tx.objectStore('notes').getAll(), tx.objectStore('cards').getAll(),
  ]);
  if (!decks.some((d) => d.id === id)) throw new Error('Không tìm thấy thư mục.');
  return planDeckDelete({ decks, notes, cards }, id);
}

// Đếm cả cây con (để hỏi xác nhận trước khi xóa). `subdecks` không tính chính thư mục.
export async function countDeckContents(id) {
  const tx = getDb().transaction(['decks', 'notes', 'cards'], 'readonly');
  const plan = await readPlan(tx, id);
  return { subdecks: plan.deckIds.length - 1, notes: plan.noteIds.length, cards: plan.cardIds.length };
}

// Xóa cả cây con, ghi chú và thẻ của nó. KHÔNG đụng reviewLogs (lịch sử ôn là dữ liệu quý, giữ lại).
export function deleteDeck(id) {
  return writeTransaction(['decks', 'notes', 'cards'], async (tx) => {
    const plan = await readPlan(tx, id);
    for (const cardId of plan.cardIds) await tx.objectStore('cards').delete(cardId);
    for (const noteId of plan.noteIds) await tx.objectStore('notes').delete(noteId);
    for (const deckId of plan.deckIds) await tx.objectStore('decks').delete(deckId);
  });
}

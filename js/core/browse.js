// Lọc danh sách ghi chú cho màn hình "Danh sách thẻ". Logic thuần, không DOM, không IndexedDB.
import { matchesQuery, truncate, textKey } from './text.js';
import { deckPath, subtreeIds } from './deck-tree.js';

const PREVIEW_MAX = 120;

export function filterNotes({ notes, cards, decks, deckId = null, tag = null, query = '', limit = 500 }) {
  const inTree = deckId == null ? null : subtreeIds(decks, deckId);
  const tagKey = tag ? textKey(tag) : null;

  const matched = notes.filter((n) => {
    if (inTree && !inTree.has(n.deckId)) return false;
    if (tagKey && !(n.tags ?? []).some((t) => textKey(t) === tagKey)) return false;
    const f = n.fields ?? {};
    return matchesQuery([f.front ?? '', f.back ?? '', f.extra ?? '', ...(n.tags ?? [])], query);
  });

  // Mới sửa lên trước; bằng nhau thì theo id để thứ tự luôn ổn định.
  matched.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));

  // Đếm thẻ trên MỌI ghi chú khớp, không chỉ phần đang hiện.
  const matchedIds = new Set(matched.map((n) => n.id));
  const cardCount = cards.filter((c) => matchedIds.has(c.noteId)).length;

  const rows = matched.slice(0, limit).map((note) => ({
    note,
    deckPath: deckPath(decks, note.deckId),
    preview: truncate(note.fields?.front ?? '', PREVIEW_MAX),
    isReverse: note.type === 'basic-reverse',
  }));
  return { rows, noteCount: matched.length, cardCount, truncated: matched.length > limit };
}

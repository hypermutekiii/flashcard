import test from 'node:test';
import assert from 'node:assert/strict';
import { filterNotes } from '../js/core/browse.js';
import { makeDeck, makeNote, makeCard } from './helpers/factories.js';

const decks = [makeDeck({ id: 'k', name: 'Kỳ 20261' }), makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' }),
               makeDeck({ id: 'n', name: 'Tiếng Nhật' })];
const notes = [
  makeNote({ id: 'a', deckId: 't', type: 'basic-reverse', tags: ['công thức'], updatedAt: '2026-12-10T10:00:00.000Z',
    fields: { front: 'Định luật Gauss', back: '$\\oint E\\,dA = Q/\\varepsilon_0$', extra: '' } }),
  makeNote({ id: 'b', deckId: 'k', tags: ['thi cuối kỳ'], updatedAt: '2026-12-10T11:00:00.000Z',
    fields: { front: 'Trở kháng của tụ điện', back: '$Z_C = \\frac{1}{j\\omega C}$', extra: 'đơn vị Ω' } }),
  makeNote({ id: 'c', deckId: 'n', updatedAt: '2026-12-10T09:00:00.000Z', fields: { front: '水', back: 'nước', extra: '' } }),
];
const cards = [makeCard({ noteId: 'a', template: 'forward' }), makeCard({ noteId: 'a', template: 'reverse' }),
               makeCard({ noteId: 'b' }), makeCard({ noteId: 'c' })];
const ids = (r) => r.rows.map((x) => x.note.id);

test('lọc theo thư mục gồm cả thư mục con; mới sửa lên trước', () => {
  const r = filterNotes({ notes, cards, decks, deckId: 'k' });
  assert.deepEqual(ids(r), ['b', 'a']);
  assert.deepEqual([r.noteCount, r.cardCount], [2, 3]);
  assert.equal(r.rows[1].deckPath, 'Kỳ 20261 > Trường điện từ');
  assert.equal(r.rows[1].isReverse, true);
});
test('tìm không dấu trong mọi ô và trong tag', () => {
  assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'dinh luat' })), ['a']);
  assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'don vi' })), ['b']);
  assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'cong thuc' })), ['a']);
});
test('lọc theo tag không phân biệt hoa thường', () => {
  assert.deepEqual(ids(filterNotes({ notes, cards, decks, tag: 'Thi Cuối Kỳ' })), ['b']);
});
test('chỉ hiện limit dòng nhưng vẫn đếm đủ', () => {
  const r = filterNotes({ notes, cards, decks, limit: 2 });
  assert.deepEqual(ids(r), ['b', 'a']);
  assert.deepEqual([r.noteCount, r.cardCount, r.truncated], [3, 4, true]);
});
test('mặt trước rút gọn còn 120 ký tự', () => {
  const long = makeNote({ deckId: 'n', fields: { front: 'x'.repeat(200), back: 'y', extra: '' } });
  assert.equal(filterNotes({ notes: [long], cards: [], decks }).rows[0].preview, 'x'.repeat(120) + '…');
});

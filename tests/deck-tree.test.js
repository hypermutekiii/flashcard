import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDeck, makeNote, makeCard } from './helpers/factories.js';
import { buildDeckTree, flattenTree, deckPath, parseDeckPath, planEnsurePath,
  validateDeckName, canMoveDeck, planDeckDelete } from '../js/core/deck-tree.js';
const NOW = '2026-12-10T13:00:00.000Z';
const decks = [
  makeDeck({ id: 'k', name: 'Kỳ 20261' }),
  makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' }),
  makeDeck({ id: 'c10', name: 'Chương 10', parentId: 't' }),
  makeDeck({ id: 'c2', name: 'Chương 2', parentId: 't' }),
  makeDeck({ id: 'n', name: 'Tiếng Nhật' }),
];

test('cây xếp theo tên hiểu số', () => {
  assert.deepEqual(flattenTree(buildDeckTree(decks)).map(({ deck, depth }) => `${depth}:${deck.name}`),
    ['0:Kỳ 20261', '1:Trường điện từ', '2:Chương 2', '2:Chương 10', '0:Tiếng Nhật']);
});
test('đường dẫn thư mục', () => {
  assert.equal(deckPath(decks, 'c2'), 'Kỳ 20261 > Trường điện từ > Chương 2');
  assert.deepEqual(parseDeckPath('  Kỳ 20261 >Trường điện từ>  '), ['Kỳ 20261', 'Trường điện từ']);
});
test('planEnsurePath dùng thư mục có sẵn (không phân biệt hoa thường), chỉ tạo phần thiếu', () => {
  const r = planEnsurePath(decks, ['kỳ 20261', 'TRƯỜNG ĐIỆN TỪ', 'Chương 3'], NOW);
  assert.equal(r.created.length, 1);
  assert.deepEqual([r.created[0].name, r.created[0].parentId], ['Chương 3', 't']);
  assert.equal(r.deckId, r.created[0].id);
  assert.equal(planEnsurePath(decks, ['Kỳ 20261'], NOW).created.length, 0);
});
test('planEnsurePath: tạo nhiều cấp, đủ trường; parts rỗng thì ném lỗi', () => {
  const r = planEnsurePath(decks, ['Mới', 'Con'], NOW);
  assert.equal(r.created.length, 2);
  assert.equal(r.created[0].parentId, null);
  assert.equal(r.created[1].parentId, r.created[0].id);
  assert.deepEqual(Object.keys(r.created[0]), ['id', 'name', 'parentId', 'archived', 'createdAt', 'updatedAt']);
  assert.equal(r.created[0].archived, false);
  assert.equal(r.created[0].createdAt, NOW);
  assert.equal(r.created[0].updatedAt, NOW);
  assert.throws(() => planEnsurePath(decks, [], NOW));
});
test('kiểm tra tên thư mục', () => {
  assert.equal(validateDeckName(decks, { name: '  ', parentId: null }), 'Tên thư mục không được để trống.');
  assert.equal(validateDeckName(decks, { name: 'A > B', parentId: null }), 'Tên thư mục không được chứa dấu >.');
  assert.equal(validateDeckName(decks, { name: 'chương 2', parentId: 't' }), 'Đã có thư mục cùng tên ở đây.');
  assert.equal(validateDeckName(decks, { name: 'Chương 2', parentId: 't', exceptId: 'c2' }), null);
  assert.equal(validateDeckName(decks, { name: 'Chương 2', parentId: 'k' }), null);
});
test('không chuyển thư mục vào chính nó hay thư mục con của nó', () => {
  assert.equal(canMoveDeck(decks, 't', 'c2'), false);
  assert.equal(canMoveDeck(decks, 't', 't'), false);
  assert.equal(canMoveDeck(decks, 'c2', 'n'), true);
  assert.equal(canMoveDeck(decks, 'c2', null), true);
});
test('canMoveDeck không lặp vô hạn khi cây hỏng (cha vòng tròn)', () => {
  const bad = [makeDeck({ id: 'a', parentId: 'b' }), makeDeck({ id: 'b', parentId: 'a' }), makeDeck({ id: 'z' })];
  assert.equal(canMoveDeck(bad, 'z', 'a'), false);
});
test('xóa thư mục xóa cả cây con, không đụng lịch sử ôn', () => {
  const notes = [makeNote({ id: 'n1', deckId: 'c2' }), makeNote({ id: 'n2', deckId: 'n' })];
  const cards = [makeCard({ id: 'x1', noteId: 'n1', deckId: 'c2' }), makeCard({ id: 'x2', noteId: 'n2', deckId: 'n' })];
  const plan = planDeckDelete({ decks, notes, cards }, 't');
  assert.deepEqual(new Set(plan.deckIds), new Set(['t', 'c2', 'c10']));
  assert.deepEqual(plan.noteIds, ['n1']);
  assert.deepEqual(plan.cardIds, ['x1']);
  assert.deepEqual(Object.keys(plan).sort(), ['cardIds', 'deckIds', 'noteIds']);
});
test('xóa thư mục: thẻ mồ côi trong cây con bị xóa, thẻ lệch của ghi chú còn sống ở nơi khác thì giữ', () => {
  const notes = [makeNote({ id: 'n1', deckId: 'c2' }), makeNote({ id: 'n2', deckId: 'n' })];
  const cards = [
    makeCard({ id: 'x1', noteId: 'n1', deckId: 'c2' }),
    makeCard({ id: 'orphan', noteId: 'khong-co', deckId: 'c10' }), // ghi chú không tồn tại
    makeCard({ id: 'lech', noteId: 'n2', deckId: 'c2' }),          // ghi chú n2 sống ở thư mục ngoài cây
  ];
  const plan = planDeckDelete({ decks, notes, cards }, 't');
  assert.deepEqual(plan.cardIds.slice().sort(), ['orphan', 'x1']);
});

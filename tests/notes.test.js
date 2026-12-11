import test from 'node:test';
import assert from 'node:assert/strict';
import { newNote, planNoteSave } from '../js/core/notes.js';
import { makeCard } from './helpers/factories.js';
const NOW = '2026-12-10T13:00:00.000Z', LATER = '2026-12-11T09:00:00.000Z';
const make = (type, deckId = 'd1') => newNote({ type, deckId, tags: [], fields: { front: 'a', back: 'b' } }, NOW);

test('tạo ghi chú: NFC, giữ xuống dòng, tag sạch', () => {
  const n = newNote({ type: 'basic', deckId: 'd1', tags: 'Công thức, công thức',
    fields: { front: 'Trường'.normalize('NFD'), back: 'b\nc' } }, NOW);
  assert.equal(n.fields.front, 'Trường');
  assert.equal(n.fields.back, 'b\nc');
  assert.equal(n.fields.extra, '');
  assert.deepEqual(n.tags, ['Công thức']);
  assert.deepEqual(n.source, { kind: 'manual' });
  assert.equal(n.createdAt, NOW);
});
test('ghi chú 2 chiều mới sinh 2 thẻ mới cùng thư mục', () => {
  const note = make('basic-reverse');
  const plan = planNoteSave({ oldNote: null, note, existingCards: [], nowIso: NOW });
  assert.deepEqual(plan.create.map((c) => [c.template, c.deckId, c.noteId, c.fsrs.state]),
    [['forward', 'd1', note.id, 0], ['reverse', 'd1', note.id, 0]]);
  assert.deepEqual([plan.update.length, plan.remove.length], [0, 0]);
});
test('chuyển thư mục: mọi thẻ của ghi chú đổi deckId theo', () => {
  const old = make('basic-reverse');
  const cards = [makeCard({ id: 'c1', noteId: old.id, template: 'forward', deckId: 'd1' }),
                 makeCard({ id: 'c2', noteId: old.id, template: 'reverse', deckId: 'd1' })];
  const plan = planNoteSave({ oldNote: old, note: { ...old, deckId: 'd2' }, existingCards: cards, nowIso: LATER });
  assert.deepEqual(plan.update.map((c) => [c.id, c.deckId]), [['c1', 'd2'], ['c2', 'd2']]);
  assert.deepEqual([plan.note.updatedAt, plan.note.createdAt], [LATER, NOW]);
});
test('2 chiều thành 1 chiều chỉ bỏ thẻ ngược; 1 chiều thành 2 chiều thêm thẻ ngược mới', () => {
  const old = make('basic-reverse');
  const cards = [makeCard({ id: 'c1', noteId: old.id, template: 'forward' }), makeCard({ id: 'c2', noteId: old.id, template: 'reverse' })];
  const toOne = planNoteSave({ oldNote: old, note: { ...old, type: 'basic' }, existingCards: cards, nowIso: LATER });
  assert.deepEqual(toOne.remove.map((c) => c.id), ['c2']);
  const one = make('basic');
  const toTwo = planNoteSave({ oldNote: one, note: { ...one, type: 'basic-reverse' }, existingCards: [makeCard({ noteId: one.id })], nowIso: LATER });
  assert.deepEqual(toTwo.create.map((c) => [c.template, c.fsrs.state]), [['reverse', 0]]);
});
test('chỉ sửa nội dung thì không tạo, không đổi, không xóa thẻ', () => {
  const old = make('basic');
  const plan = planNoteSave({ oldNote: old, note: { ...old, fields: { ...old.fields, back: 'mới' } },
    existingCards: [makeCard({ noteId: old.id })], nowIso: LATER });
  assert.deepEqual([plan.create.length, plan.update.length, plan.remove.length], [0, 0, 0]);
});
test('kiểu lạ thì báo lỗi', () => {
  assert.throws(() => planNoteSave({ oldNote: null, note: { ...make('basic'), type: 'la' }, existingCards: [], nowIso: NOW }), /Kiểu thẻ lạ: la/);
});

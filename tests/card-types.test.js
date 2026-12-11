import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_TYPES, getCardType, missingRequiredFields } from '../js/card-types/index.js';
const note = { fields: { front: 'Tần số cắt của mạch lọc RC', back: '$f_c = \\frac{1}{2\\pi RC}$', extra: 'R tính bằng Ω' } };

test('id kiểu thẻ không bao giờ đổi', () => {
  assert.deepEqual(CARD_TYPES.map((t) => t.id), ['basic', 'basic-reverse']);
  assert.deepEqual(getCardType('basic').templates, ['forward']);
  assert.deepEqual(getCardType('basic-reverse').templates, ['forward', 'reverse']);
  assert.equal(getCardType('la'), undefined);
});
test('chiều xuôi và chiều ngược; chú thích hiện ở mặt đáp của cả hai chiều', () => {
  const t = getCardType('basic-reverse');
  assert.equal(t.question(note, 'forward'), note.fields.front);
  assert.deepEqual(t.answer(note, 'forward'), { main: note.fields.back, extra: 'R tính bằng Ω' });
  assert.equal(t.question(note, 'reverse'), note.fields.back);
  assert.deepEqual(t.answer(note, 'reverse'), { main: note.fields.front, extra: 'R tính bằng Ω' });
});
test('ô bắt buộc', () => {
  assert.deepEqual(missingRequiredFields(getCardType('basic'), { front: '  ', back: 'x', extra: '' }), ['front']);
  assert.deepEqual(missingRequiredFields(getCardType('basic'), { front: 'a', back: 'b' }), []);
});

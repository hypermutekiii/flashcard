import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, matchesQuery, parseTags, textKey, collectTags, truncate } from '../js/core/text.js';

test('tìm không dấu', () => {
  assert.equal(fold('Trường Điện Từ'), 'truong dien tu');
  assert.equal(fold('ĐỒ THỊ  Bode'), 'do thi bode');
  assert.equal(fold('Trường'.normalize('NFD')), 'truong');
  assert.ok(matchesQuery(['Trường điện từ', 'chương 2'], 'truong dien'));
  assert.ok(matchesQuery(['Trường điện từ'], ''));
  assert.ok(!matchesQuery(['Trường điện từ'], 'mach loc'));
});
test('tag: tách dấu phẩy, bỏ trùng không phân biệt hoa thường, giữ cách viết đầu tiên', () => {
  assert.deepEqual(parseTags('công thức, Công Thức ,thi  cuối kỳ,'), ['công thức', 'thi cuối kỳ']);
  assert.deepEqual(parseTags(['a', ' A ', 'b']), ['a', 'b']);
  assert.equal(textKey(' Thi Giữa Kỳ '), 'thi giữa kỳ');
});
test('collectTags bỏ trùng và xếp hiểu số', () => {
  assert.deepEqual(collectTags([{ tags: ['chương 10', 'Chương 2'] }, { tags: ['chương 2'] }]), ['Chương 2', 'chương 10']);
});
test('truncate', () => {
  assert.equal(truncate('a\n\nb   c', 120), 'a b c');
  assert.equal(truncate('x'.repeat(130), 120), 'x'.repeat(120) + '…');
});

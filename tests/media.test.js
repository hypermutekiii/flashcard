import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaMarkdown, findMediaIds, fitWithin, pickPasteAction, bytesToHex } from '../js/core/media.js';
const A = 'a'.repeat(64), B = 'b'.repeat(64);

test('chèn và tìm ảnh', () => {
  assert.equal(mediaMarkdown(A), `![](media:${A})`);
  assert.deepEqual(findMediaIds(`x ![](media:${A}) y ![](media:${B}) ![](media:${A})`), [A, B]);
  assert.deepEqual(findMediaIds('![](media:ngan)'), []);
});
test('thu nhỏ cạnh dài nhất về 1600, không phóng to', () => {
  assert.deepEqual(fitWithin(3840, 2160), { width: 1600, height: 900 });
  assert.deepEqual(fitWithin(1000, 3000), { width: 533, height: 1600 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
});
test('clipboard có chữ thì dán chữ, kể cả khi có cả ảnh (Excel, Word)', () => {
  assert.equal(pickPasteAction({ types: ['text/plain', 'text/html', 'Files'], hasImageFile: true }), 'text');
  assert.equal(pickPasteAction({ types: ['Files'], hasImageFile: true }), 'image');
  assert.equal(pickPasteAction({ types: ['text/html', 'Files'], hasImageFile: true }), 'image');
  assert.equal(pickPasteAction({ types: ['text/plain'], hasImageFile: false }), 'text');
});
test('bytesToHex', () => {
  assert.equal(bytesToHex(new Uint8Array([0, 15, 255])), '000fff');
});

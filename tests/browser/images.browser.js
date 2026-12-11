// Test prepareImage (js/data/images.js) trong trình duyệt thật: cần createImageBitmap và OffscreenCanvas.
import { test } from './runner.js';
import { equal, deepEqual, ok, match, rejects } from './assert.js';
import { prepareImage } from '../../js/data/images.js';

// Vẽ vài hình để ảnh không phải một màu trơn, rồi xuất PNG.
async function makePng(width, height) {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d33';
  ctx.fillRect(width * 0.1, height * 0.1, width * 0.4, height * 0.3);
  ctx.fillStyle = '#36c';
  ctx.beginPath();
  ctx.arc(width * 0.7, height * 0.6, height * 0.2, 0, Math.PI * 2);
  ctx.fill();
  return canvas.convertToBlob({ type: 'image/png' });
}

test('ảnh lớn thu về cạnh dài 1600, ra WebP, id là SHA-256 hex', async () => {
  const out = await prepareImage(await makePng(3000, 2000));
  equal(out.mime, 'image/webp');
  deepEqual([out.width, out.height], [1600, 1067]);
  match(out.id, /^[0-9a-f]{64}$/);
  equal(out.bytes, out.blob.size);
  equal(out.blob.type, 'image/webp');
});

test('cùng một ảnh cho cùng id', async () => {
  const png = await makePng(600, 400);
  const a = await prepareImage(png);
  const b = await prepareImage(png);
  equal(a.id, b.id);
});

test('ảnh nhỏ không bị phóng to', async () => {
  const out = await prepareImage(await makePng(800, 600));
  deepEqual([out.width, out.height], [800, 600]);
  ok(out.bytes > 0);
});

test('file không phải ảnh thì báo lỗi rõ ràng', async () => {
  await rejects(prepareImage(new Blob(['abc'])), /Không đọc được ảnh này/);
});

// Tạo ba icon PNG cho app (cài thành app) mà không cần thư viện ngoài: tự ghi file PNG bằng node:zlib và CRC32 tự tính.
// Chạy: node tools/make-icons.mjs  → icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png
// Hình: nền màu nhấn (#0064dc, đúng --color-accent bản sáng), hai thẻ bo góc màu trắng xếp lệch nhau.
// Bản maskable: Edge có thể cắt icon thành hình tròn/bo góc, nên cả hình phải nằm trong vùng an toàn:
// một hình TRÒN ở giữa, bán kính 40% cạnh icon (không phải hình vuông 80%).
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const ACCENT = [0x00, 0x64, 0xdc];
const WHITE = [255, 255, 255];
const BACK = [0xb8, 0xd4, 0xf5]; // thẻ sau: trắng pha xanh nhạt để thấy hai lớp

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bit mỗi kênh, RGB
  const stride = size * 3 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // bộ lọc "không"
    rgb.copy(raw, y * stride + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Độ phủ (0..1) của điểm ảnh (px,py) trong hình chữ nhật bo góc: lấy mẫu 4x4 cho mép mượt
function coverage(px, py, r) {
  let hit = 0;
  for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
    const x = px + (sx + 0.5) / 4, y = py + (sy + 0.5) / 4;
    const dx = Math.max(r.x0 + r.r - x, 0, x - (r.x1 - r.r));
    const dy = Math.max(r.y0 + r.r - y, 0, y - (r.y1 - r.r));
    if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && dx * dx + dy * dy <= r.r * r.r) hit++;
  }
  return hit / 16;
}

// `safe` = cạnh vùng hình (tỉ lệ so với cả icon): 0.58 cho maskable, 0.62 cho bản thường (thoáng hơn, vẫn đọc rõ)
function draw(size, safe) {
  const rgb = Buffer.alloc(size * size * 3);
  const box = size * safe, off = (size - box) / 2;
  const cw = box * 0.62, ch = box * 0.76, rad = box * 0.09; // một thẻ
  const left = off, top = off; // thẻ sau: góc trên trái vùng hình
  const back = { x0: left, y0: top, x1: left + cw, y1: top + ch, r: rad };
  const front = { x0: off + box - cw, y0: off + box - ch, x1: off + box, y1: off + box, r: rad };
  const edge = Math.max(2, Math.round(size * 0.012)); // viền màu nền quanh thẻ trước để tách khỏi thẻ sau
  const frontEdge = { x0: front.x0 - edge, y0: front.y0 - edge, x1: front.x1 + edge, y1: front.y1 + edge, r: rad + edge };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let c = ACCENT;
    const mix = (to, a) => { c = c.map((v, i) => Math.round(v * (1 - a) + to[i] * a)); };
    mix(BACK, coverage(x, y, back));
    mix(ACCENT, coverage(x, y, frontEdge));
    mix(WHITE, coverage(x, y, front));
    rgb[(y * size + x) * 3] = c[0]; rgb[(y * size + x) * 3 + 1] = c[1]; rgb[(y * size + x) * 3 + 2] = c[2];
  }
  return encodePng(size, rgb);
}

mkdirSync(new URL('../icons/', import.meta.url), { recursive: true });
const out = (name, buf) => writeFileSync(new URL(`../icons/${name}`, import.meta.url), buf);
out('icon-192.png', draw(192, 0.62));
out('icon-512.png', draw(512, 0.62));
out('icon-maskable-512.png', draw(512, 0.58)); // góc thẻ cách tâm khoảng 39% < 40%: nằm gọn trong vùng an toàn hình tròn
console.log('Đã tạo 3 icon trong icons/');

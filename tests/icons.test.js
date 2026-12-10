import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

// Mọi biểu tượng được gọi bằng icon('<tên>') trong js/ui/ phải có đủ cả bản thường lẫn bản đặc trong lib/phosphor/.
const uiDir = new URL('../js/ui/', import.meta.url);
const libDir = new URL('../lib/phosphor/', import.meta.url);

function jsFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const url = new URL(e.name + (e.isDirectory() ? '/' : ''), dir);
    if (e.isDirectory()) out.push(...jsFiles(url));
    else if (e.name.endsWith('.js')) out.push(url);
  }
  return out;
}

test('mọi icon("…") được dùng đều có file svg thường và đặc', () => {
  const used = new Map(); // tên -> file dùng
  for (const file of jsFiles(uiDir)) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bicon\(\s*['"]([a-z0-9-]+)['"]/g)) used.set(m[1], file.pathname);
  }
  assert.ok(used.size > 0, 'không tìm thấy lời gọi icon(...) nào');
  for (const [name, file] of used) {
    for (const style of ['regular', 'fill']) {
      assert.ok(existsSync(new URL(`${style}/${name}.svg`, libDir)), `thiếu lib/phosphor/${style}/${name}.svg (dùng trong ${file})`);
    }
  }
});

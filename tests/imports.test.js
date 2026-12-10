import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Quy tắc: không import theo tên gói; mọi import là đường dẫn tương đối (./ hoặc ../).
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function collectJs(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...collectJs(p));
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

const files = [...collectJs(join(root, 'js')), join(root, 'lib', 'ts-fsrs', 'fsrs.js')];

test('mọi import trong js/ và file bọc ts-fsrs là đường dẫn tương đối', () => {
  const patterns = [
    /\bimport\s+[^'"();]*?\bfrom\s*['"]([^'"]+)['"]/g,
    // (?<!['"]) để không nhầm chuỗi tên màn hình 'import' (router.js) với câu lệnh import
    /(?<!['"])\bimport\s*['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bexport\s+[^'"();]*?\bfrom\s*['"]([^'"]+)['"]/g,
  ];
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const re of patterns) {
      for (const m of src.matchAll(re)) {
        assert.ok(/^\.\.?\//.test(m[1]), `${file}: import không tương đối: ${m[1]}`);
      }
    }
  }
});

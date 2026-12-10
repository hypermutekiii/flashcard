import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Đọc css/tokens.css, tính tỉ lệ tương phản WCAG 2.x cho mọi cặp chữ/nền, ở cả sáng lẫn tối.
const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');
const rootBlock = css.match(/:root\s*\{([\s\S]*?)\n\}/)[1];

const decls = new Map();
for (const m of rootBlock.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  decls.set(m[1], m[2].trim());
}

// Cắt chuỗi theo dấu phẩy ở cấp ngoài cùng (bỏ qua dấu phẩy trong ngoặc, ví dụ rgba(...)).
function splitTop(s) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

// Đổi một giá trị thành chuỗi màu thuần cho chế độ `mode`: thay var(--x), chọn nhánh light-dark().
function resolve(value, mode) {
  let v = value.trim();
  for (let i = 0; i < 20 && /var\(/.test(v); i++) {
    v = v.replace(/var\(\s*(--[\w-]+)\s*\)/g, (_, name) => {
      assert.ok(decls.has(name), `thiếu biến ${name}`);
      return decls.get(name);
    });
  }
  const ld = v.match(/^light-dark\((.*)\)$/s);
  if (ld) {
    const [light, dark] = splitTop(ld[1]);
    return resolve(mode === 'light' ? light : dark, mode);
  }
  return v;
}

function parseColor(s) {
  s = s.trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
  }
  throw new Error(`không đọc được màu: "${s}"`);
}

const color = (name, mode) => {
  assert.ok(decls.has(name), `thiếu biến ${name} trong tokens.css`);
  return parseColor(resolve(decls.get(name), mode));
};

// Trộn màu có alpha lên nền đặc.
const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
function ratio(fg, bg) {
  const [a, b] = [lum(fg), lum(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
const WHITE = { r: 255, g: 255, b: 255, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };

for (const mode of ['light', 'dark']) {
  // check(chữ, nền, ngưỡng): nền có thể là mảng [tên, 'nền đỡ phía sau'] khi nền có alpha.
  const check = (fgName, bgName, min, backdrop = null, label = '') => {
    const fg = color(fgName, mode);
    let bg = color(bgName, mode);
    if (backdrop) bg = over(bg, typeof backdrop === 'string' ? color(backdrop, mode) : backdrop);
    const fgOpaque = fg.a < 1 ? over(fg, bg) : fg;
    const r = ratio(fgOpaque, bg);
    assert.ok(r >= min, `[${mode}] ${fgName} trên ${bgName}${label} = ${r.toFixed(2)}, cần ≥ ${min}`);
  };
  const backgrounds = ['--color-bg', '--color-surface', '--color-surface-grouped'];

  test(`[${mode}] chữ chính ≥ 7 và chữ phụ ≥ 4,5 trên ba nền`, () => {
    for (const bg of backgrounds) {
      check('--color-text', bg, 7);
      check('--color-text-secondary', bg, 4.5);
    }
  });

  test(`[${mode}] kính: chữ chính ≥ 7 trên kính phủ nền trắng và nền đen`, () => {
    check('--color-text', '--glass-bg', 7, WHITE, ' (phủ trắng)');
    check('--color-text', '--glass-bg', 7, BLACK, ' (phủ đen)');
    check('--color-text', '--glass-solid', 7);
  });

  test(`[${mode}] kính: chữ phụ và chữ màu nhấn ≥ 4,5 trên kính phủ nền thường`, () => {
    check('--color-text-secondary', '--glass-bg', 4.5, '--color-bg');
    check('--color-accent-text', '--glass-bg', 4.5, '--color-bg');
  });

  test(`[${mode}] nút chính và chữ màu nhấn`, () => {
    check('--color-on-accent', '--color-accent', 4.5);
    for (const bg of [...backgrounds, '--color-accent-tint']) check('--color-accent-text', bg, 4.5);
  });

  test(`[${mode}] màu trạng thái trên nền thẻ`, () => {
    for (const fg of ['--color-danger', '--color-warning', '--color-success']) check(fg, '--color-surface', 4.5);
  });

  test(`[${mode}] bốn nút chấm điểm`, () => {
    for (const g of ['again', 'hard', 'good', 'easy']) check(`--grade-${g}`, `--grade-${g}-bg`, 4.5);
  });

  test(`[${mode}] khối code`, () => {
    check('--code-text', '--code-bg', 7);
    for (const c of ['comment', 'keyword', 'number', 'string', 'type']) check(`--code-${c}`, '--code-bg', 4.5);
  });

  test(`[${mode}] chữ phụ trên nền ô điều khiển (fill phủ nền nhóm)`, () => {
    check('--color-text-secondary', '--color-fill', 4.5, '--color-surface-grouped');
  });

  test(`[${mode}] khung ảnh dán (nền trắng cố định)`, () => {
    check('--paper-text', '--paper-bg', 7);
  });

  test(`[${mode}] thanh nhãn môi trường`, () => {
    check('--env-test-text', '--env-test-bg', 4.5);
    check('--env-unknown-text', '--env-unknown-bg', 4.5);
  });
}

test('bộ phân tích bắt được cặp màu xấu (kiểm chứng chính test này)', () => {
  assert.ok(ratio(parseColor('#777777'), WHITE) < 4.5);
  assert.ok(ratio(parseColor('#000000'), WHITE) > 20.9);
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0.5)'), { r: 0, g: 0, b: 0, a: 0.5 });
});

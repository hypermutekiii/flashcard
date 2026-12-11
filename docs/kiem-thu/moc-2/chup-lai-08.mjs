// Chụp lại ảnh 08 (mặt đáp) sau khi sửa cỡ công thức. Hồ sơ tạm, dữ liệu thử, chỉ localhost.
// Cách dùng: node shot08.mjs <thư-mục-ảnh>
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const SHOTS = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const issues = [];
async function shotBoth(page, name) {
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme }); await wait(300);
    await page.screenshot({ path: path.join(SHOTS, `${name}-${scheme === 'light' ? 'sang' : 'toi'}.png`) });
  }
  await page.emulateMedia({ colorScheme: 'light' }); await wait(150);
}
async function saveCard(page, front, back, extra) {
  for (const [k, v] of [['front', front], ['back', back], ['extra', extra]]) {
    if (!v) continue;
    if (k === 'extra' && !(await page.isVisible('#editor-field-extra'))) await page.click('.field--extra .field__toggle');
    await page.focus(`#editor-field-${k}`);
    await page.keyboard.type(v);
  }
  await page.waitForSelector('.editor__card .katex', { timeout: 5000 });
  await page.keyboard.press('Control+Enter');
  await page.waitForFunction(() => document.getElementById('editor-field-front').value === '', null, { timeout: 5000 });
}
async function flip(page) {
  await page.waitForFunction(() => { const f = document.querySelector('.review__flip'); return f && !f.disabled; }, null, { timeout: 5000 });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => !document.querySelector('.review__grades').hidden, null, { timeout: 5000 });
  await page.evaluate(() => document.fonts.ready); await wait(500);
}
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => issues.push('Lỗi JS: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') issues.push('console: ' + m.text()); });
  await page.goto('http://localhost:8080/');
  await page.evaluate(() => document.fonts.ready); await wait(900);
  await page.keyboard.press('n');
  await page.waitForSelector('dialog[open] .sheet__input', { timeout: 5000 });
  await page.keyboard.type('Kỳ 20261 > Mạch điện tử');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('dialog') && (document.querySelector('.deck-picker')?.selectedOptions[0]?.textContent ?? '').includes('Mạch điện tử'), null, { timeout: 5000 });
  await saveCard(page, 'Tần số cắt của mạch lọc RC', '$f_c = \\frac{1}{2\\pi RC}$', '');
  await saveCard(page, 'Tại tần số cắt, biên độ giảm bao nhiêu?',
    'Tại $f = f_c$ biên độ còn $\\frac{1}{\\sqrt{2}} \\approx 0{,}707$ lần, tức giảm 3 dB so với $f \\ll f_c$.',
    '$A_{dB} = 20\\log_{10}\\frac{1}{\\sqrt{2}} \\approx -3\\,\\text{dB}$');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => location.hash === '' || location.hash === '#/', null, { timeout: 5000 });
  await wait(400);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.review__card:not([hidden])', { timeout: 5000 });
  await flip(page);
  const m1 = await page.evaluate(() => {
    const main = document.querySelector('.review__face .card-view__main');
    return { text: main.innerText.trim(), display: main.querySelectorAll('.katex-display').length, katexPx: getComputedStyle(main.querySelector('.katex')).fontSize };
  });
  await shotBoth(page, '08-on-tap-mat-dap');
  await page.keyboard.press('4');
  await flip(page);
  const m2 = await page.evaluate(() => {
    const main = document.querySelector('.review__face .card-view__main');
    const extra = document.querySelector('.review__face .card-view__extra');
    const p = main.querySelector('p');
    return { mainDisplay: main.querySelectorAll('.katex-display').length, mainInline: main.querySelectorAll('.katex').length,
      extraDisplay: extra?.querySelectorAll('.katex-display').length ?? null, mainText: main.innerText.length,
      bodyPx: getComputedStyle(main).fontSize, lineH: getComputedStyle(main).lineHeight, pHeight: p.getBoundingClientRect().height };
  });
  await shotBoth(page, '08b-on-tap-cong-thuc-trong-dong');
  console.log(JSON.stringify({ m1, m2, issues }, null, 1));
} finally { await browser.close(); }

// Tự thử Mốc 2 bằng Playwright + Edge (chỉ localhost, hồ sơ tạm, dữ liệu thử).
// Cách dùng: node moc2.mjs <thư-mục-ảnh> <file-kết-quả.json>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const PW = process.env.PLAYWRIGHT_PATH ?? 'playwright';
const { chromium } = require(PW);

const SHOTS = process.argv[2];
const OUT = process.argv[3];
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = 'http://localhost:8080/';
const results = [];
const issues = [];

function record(id, name, ok, detail) {
  results.push({ id, name, ok, detail });
  console.log(`${ok ? 'ĐẠT' : 'LỖI'} ${id} ${name}${detail ? ' — ' + detail : ''}`);
}
function watch(page, label) {
  page.on('pageerror', (e) => issues.push(`[${label}] Lỗi JS: ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) issues.push(`[${label}] console.${m.type()}: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) issues.push(`[${label}] HTTP ${r.status()}: ${r.url()}`); });
  page.on('requestfailed', (r) => issues.push(`[${label}] Không tải được: ${r.url()} (${r.failure()?.errorText})`));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function settle(page, ms = 600) { await page.evaluate(() => document.fonts.ready); await wait(ms); }
async function shot(page, name, scheme) {
  await page.screenshot({ path: path.join(SHOTS, `${name}-${scheme === 'light' ? 'sang' : 'toi'}.png`) });
}
async function shotBoth(page, name, { keepToasts = false } = {}) {
  // Thông báo nhỏ còn sót từ các lần lưu nhanh của script: dọn đi cho ảnh sạch (trừ khi cần chụp chính nó)
  if (!keepToasts) await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  for (const scheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: scheme }); await wait(300); await shot(page, name, scheme); }
  await page.emulateMedia({ colorScheme: 'light' });
  await wait(150);
}
const hash = (page) => page.evaluate(() => location.hash);
const text = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const isHome = (h) => h === '' || h === '#/';
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent));
const dbCount = (page, mod, fn) => page.evaluate(([m, f]) => import(m).then((x) => x[f]()).then((l) => l.length), [mod, fn]);
const counts = async (page) => ({
  notes: await dbCount(page, '/js/data/notes.js', 'listNotes'),
  cards: await dbCount(page, '/js/data/cards.js', 'listCards'),
  logs: await dbCount(page, '/js/data/review-logs.js', 'listReviewLogs'),
});
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const navTitle = (page) => page.evaluate(() => document.querySelector('#nav-bar .nav__title')?.textContent ?? '');
const question = (page) => page.evaluate(() => document.querySelector('.review__face .card-view__question')?.innerText.trim() ?? '');
const answerMain = (page) => page.evaluate(() => document.querySelector('.review__face .card-view__main')?.innerText.trim() ?? '');
const gradesShown = (page) => page.evaluate(() => !document.querySelector('.review__grades').hidden);
const openDialogs = (page) => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.querySelector('.sheet__title')?.textContent ?? ''));
async function waitIdle(page) {
  // Màn ôn khóa nút khi đang ghi; chờ tới khi nút lật/chấm bật lại hoặc tóm tắt hiện
  await page.waitForFunction(() => {
    const s = document.querySelector('.review__summary');
    if (s && !s.hidden) return true;
    const f = document.querySelector('.review__flip');
    return f && !f.disabled;
  }, null, { timeout: 5000 });
  await wait(250);
}

// Ảnh thử: vẽ sơ đồ mạch lọc RC lên canvas, tạo file PNG, rồi bắn sự kiện paste vào ô đang focus
async function pasteDiagram(page) {
  return page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 900; c.height = 420;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#1c1c1e'; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(80, 120); g.lineTo(260, 120);
    for (let i = 0; i < 6; i++) g.lineTo(280 + i * 40, i % 2 ? 90 : 150);
    g.lineTo(520, 120); g.lineTo(820, 120);
    g.moveTo(640, 120); g.lineTo(640, 210);
    g.moveTo(590, 210); g.lineTo(690, 210);
    g.moveTo(590, 240); g.lineTo(690, 240);
    g.moveTo(640, 240); g.lineTo(640, 330);
    g.moveTo(80, 330); g.lineTo(820, 330);
    g.stroke();
    g.fillStyle = '#1c1c1e'; g.font = '36px sans-serif';
    g.fillText('R', 375, 60); g.fillText('C', 710, 238); g.fillText('vào', 60, 100); g.fillText('ra', 790, 100);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const file = new File([blob], 'image.png', { type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(ev);
    return { prevented: ev.defaultPrevented, types: [...dt.types] };
  });
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const asked = []; // câu hỏi "Bỏ thay đổi chưa lưu?" bất ngờ
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  watch(page, 'app');
  await page.goto(BASE);
  await settle(page, 900);

  // ---------- Mục 1: trang chính lúc chưa có thẻ ----------
  {
    const t = await text(page);
    const hasBtns = t.includes('Tạo thẻ đầu tiên') && t.includes('Nhập CSV');
    await shotBoth(page, '01-trang-chinh-chua-co-the');
    await page.keyboard.press('Enter');
    await settle(page);
    const h = await hash(page);
    record('M2-1', 'trang chính lúc chưa có thẻ hiện "Tạo thẻ đầu tiên" và "Nhập CSV"; Enter không đi đâu', hasBtns && isHome(h), `có hai nút=${hasBtns}, sau Enter địa chỉ="${h || '(trống)'}"`);
  }

  // ---------- Mục 2: bấm N, thư mục mới, công thức, Ctrl+Enter ----------
  let createMs = 0;
  {
    const parts = [];
    let ok = true;
    const t0 = Date.now();
    await page.keyboard.press('n');
    await page.waitForSelector('dialog[open] .sheet__input', { timeout: 5000 });
    const h = await hash(page);
    const autoPrompt = (await openDialogs(page)).includes('Thư mục mới');
    ok &&= h === '#/the/moi' && autoPrompt;
    parts.push(`N → "${h}", hộp "Thư mục mới" tự mở=${autoPrompt}`);
    await page.keyboard.type('Kỳ 20261 > Mạch điện tử');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 });
    const deckText = await page.$eval('.deck-picker', (s) => s.selectedOptions[0]?.textContent ?? '');
    ok &&= deckText.includes('Kỳ 20261') && deckText.includes('Mạch điện tử');
    parts.push(`ô Thư mục="${deckText}"`);
    const focusAfter = await page.evaluate(() => document.activeElement?.id);
    parts.push(`focus sau khi đóng hộp: ${focusAfter}`);
    await page.focus('#editor-field-front');
    await page.keyboard.type('Tần số cắt của mạch lọc RC');
    await page.keyboard.press('Tab');
    const tabTo = await page.evaluate(() => document.activeElement?.id);
    ok &&= tabTo === 'editor-field-back';
    await page.keyboard.type('$f_c = \\frac{1}{2\\pi RC}$');
    const tTyped = Date.now();
    await page.waitForSelector('.editor__card .card-view__main .katex', { timeout: 5000 });
    const previewMs = Date.now() - tTyped;
    const katexErr = await page.$$eval('.editor__card .katex-error', (l) => l.length);
    ok &&= katexErr === 0;
    parts.push(`Tab sang "${tabTo}", xem trước hiện công thức sau ~${previewMs} ms, lỗi KaTeX=${katexErr}`);
    await shotBoth(page, '02-soan-the-cong-thuc');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent === 'Đã lưu thẻ'), null, { timeout: 5000 });
    createMs = Date.now() - t0;
    const vals = await page.evaluate(() => ['front', 'back', 'extra'].map((k) => document.getElementById(`editor-field-${k}`).value));
    const focusFront = await page.evaluate(() => document.activeElement?.id);
    const c = await counts(page);
    ok &&= vals.every((v) => v === '') && focusFront === 'editor-field-front' && c.notes === 1 && c.cards === 1;
    parts.push(`Ctrl+Enter: "Đã lưu thẻ", ô trống=${vals.every((v) => v === '')}, focus về "${focusFront}", DB: ${c.notes} ghi chú/${c.cards} thẻ`);
    parts.push(`từ lúc bấm N tới "Đã lưu thẻ": ${(createMs / 1000).toFixed(1)} giây (máy gõ)`);
    record('M2-2', 'N → thư mục "Kỳ 20261 > Mạch điện tử", mặt sau có công thức, xem trước hiện công thức, Ctrl+Enter lưu', ok, parts.join(' | '));
  }

  // ---------- Mục 3: dán ảnh vào Mặt sau ----------
  {
    const parts = [];
    await page.focus('#editor-field-front');
    await page.keyboard.type('Sơ đồ mạch lọc RC thông thấp');
    await page.focus('#editor-field-back');
    const r = await pasteDiagram(page);
    parts.push(`sự kiện paste: chặn mặc định=${r.prevented}, kiểu=${r.types.join(',')}`);
    let backVal = '';
    let imgOk = false;
    try {
      await page.waitForFunction(() => document.getElementById('editor-field-back').value.includes('](media:'), null, { timeout: 8000 });
      backVal = await page.$eval('#editor-field-back', (t) => t.value);
      await page.waitForFunction(() => { const i = document.querySelector('.editor__card img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 });
      imgOk = true;
    } catch (e) { parts.push(`chờ ảnh: ${e.message.split('\n')[0]}`); }
    parts.push(`ô Mặt sau="${backVal}", xem trước có ảnh=${imgOk}`);
    await settle(page, 400);
    await shotBoth(page, '03-soan-the-anh');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.getElementById('editor-field-back').value === '', null, { timeout: 5000 });
    const c = await counts(page);
    parts.push(`lưu xong: ${c.notes} ghi chú/${c.cards} thẻ`);
    record('M2-3', 'dán ảnh (giả lập paste có file PNG) vào Mặt sau: chèn ![](media:…) và xem trước hiện ảnh', r.prevented && /^!\[\]\(media:[0-9a-f]+\)$/.test(backVal.trim()) && imgOk && c.notes === 2, parts.join(' | '));
  }

  // ---------- Mục 4: thẻ 2 chiều; Ctrl+M chèn $ $ ----------
  {
    const parts = [];
    let ok = true;
    // Chọn "2 chiều" bằng phím mũi tên trên thanh Kiểu
    await page.focus('[role=radiogroup][aria-label="Kiểu thẻ"] [aria-checked=true]');
    await page.keyboard.press('ArrowRight');
    const typeNow = await page.$eval('[role=radiogroup][aria-label="Kiểu thẻ"] [aria-checked=true]', (b) => b.textContent);
    ok &&= typeNow === '2 chiều';
    parts.push(`mũi tên phải → kiểu "${typeNow}"`);
    await page.focus('#editor-field-front');
    await page.keyboard.type('Định luật Ohm cho một đoạn mạch điện');
    await page.focus('#editor-field-back');
    await page.keyboard.press('Control+m');
    const afterM = await page.$eval('#editor-field-back', (t) => ({ v: t.value, a: t.selectionStart, b: t.selectionEnd }));
    ok &&= afterM.v === '$ $' && afterM.a === 1 && afterM.b === 2;
    parts.push(`Ctrl+M → "${afterM.v}", bôi đen [${afterM.a},${afterM.b}]`);
    await page.keyboard.type('U = IR');
    const backVal = await page.$eval('#editor-field-back', (t) => t.value);
    ok &&= backVal === '$U = IR$';
    parts.push(`gõ tiếp → "${backVal}"`);
    await page.waitForSelector('.editor__card .card-view__main .katex', { timeout: 5000 });
    // Xem trước chiều ngược: mặt hỏi là công thức
    await page.click('[role=radiogroup][aria-label="Chiều của thẻ"] [data-value=reverse]');
    await settle(page, 400);
    const revQ = await page.evaluate(() => !!document.querySelector('.editor__card .card-view__question .katex'));
    ok &&= revQ;
    parts.push(`xem trước "Chiều ngược": mặt hỏi là công thức=${revQ}`);
    await shotBoth(page, '04-soan-the-2-chieu');
    await page.focus('#editor-field-back');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.getElementById('editor-field-back').value === '', null, { timeout: 5000 });
    const c = await counts(page);
    ok &&= c.notes === 3 && c.cards === 4;
    parts.push(`lưu xong: ${c.notes} ghi chú/${c.cards} thẻ (thẻ 2 chiều sinh 2 thẻ)`);
    record('M2-4', 'thẻ "2 chiều"; Ctrl+M chèn $ $ và bôi đen khoảng giữa', ok, parts.join(' | '));
  }

  // Thêm một thẻ ở thư mục khác để thử số đếm theo thư mục
  {
    await page.selectOption('.deck-picker', '__new__');
    await page.waitForSelector('dialog[open] .sheet__input', { timeout: 5000 });
    await page.keyboard.type('Kỳ 20261 > Trường điện từ');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 });
    await page.click('[role=radiogroup][aria-label="Kiểu thẻ"] [data-value=basic]');
    await page.focus('#editor-field-front');
    await page.keyboard.type('Đơn vị của cường độ điện trường');
    await page.focus('#editor-field-back');
    await page.keyboard.type('V/m (vôn trên mét)');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.getElementById('editor-field-back').value === '', null, { timeout: 5000 });
    // Form trống, con trỏ trong ô: Esc về trang chính ngay, không hỏi
    await page.focus('#editor-field-front');
    await page.keyboard.press('Escape');
    await settle(page, 900);
  }

  // ---------- Mục 5: số đếm trên trang chính ----------
  {
    const h = await hash(page);
    const data = await page.evaluate(() => ({
      num: document.querySelector('.home__num')?.textContent,
      detail: document.querySelector('.home__detail')?.textContent,
      rows: [...document.querySelectorAll('.home__row')].map((r) => [r.querySelector('.home__row-name').textContent, r.querySelector('.home__row-count').textContent]),
    }));
    const c = await counts(page);
    const rows = Object.fromEntries(data.rows);
    const ok = isHome(h) && data.num === '4' && data.detail === '(4 mới)' && rows['Kỳ 20261'] === '4' && rows['Mạch điện tử'] === '3' && rows['Trường điện từ'] === '1' && c.cards === 5;
    record('M2-5', 'trang chính: tổng và số từng thư mục đúng; thẻ 2 chiều hôm nay chỉ tính 1', ok,
      `Esc ở form trống về "${h || '(trống)'}" không hỏi | số lớn=${data.num} ${data.detail} | thư mục: ${data.rows.map(([n, k]) => `${n}=${k || '(trống)'}`).join(', ')} | DB có ${c.cards} thẻ (4 ghi chú, 1 thẻ 2 chiều)`);
    // Nội dung đã lưu phải đúng từng chữ đã gõ
    const saved = await page.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes()).then((l) => l.map((n) => [n.fields.front, n.fields.back])));
    const expected = [
      ['Tần số cắt của mạch lọc RC', '$f_c = \\frac{1}{2\\pi RC}$'],
      ['Định luật Ohm cho một đoạn mạch điện', '$U = IR$'],
      ['Đơn vị của cường độ điện trường', 'V/m (vôn trên mét)'],
    ];
    const missing = expected.filter(([f, b]) => !saved.some(([sf, sb]) => sf === f && sb === b));
    const imageNote = saved.some(([f, b]) => f === 'Sơ đồ mạch lọc RC thông thấp' && /^!\[\]\(media:[0-9a-f]{64}\)$/.test(b));
    record('M2-5b', 'nội dung đã lưu đúng từng chữ đã gõ', missing.length === 0 && imageNote,
      `thiếu/sai: ${missing.map(([f]) => `"${f}"`).join(', ') || 'không'}; thẻ ảnh đúng=${imageNote}; đã lưu: ${saved.map(([f]) => `"${f}"`).join(', ')}`);
    await shotBoth(page, '05-trang-chinh');
  }

  // ---------- Mục 6: D, tìm không dấu, phím / ----------
  {
    const parts = [];
    let ok = true;
    await page.keyboard.press('d');
    await settle(page);
    const h = await hash(page);
    ok &&= h === '#/danh-sach';
    await page.keyboard.press('/');
    let active = await page.evaluate(() => document.activeElement?.className);
    ok &&= active === 'browse__search';
    parts.push(`D → "${h}", / → focus "${active}"`);
    await page.keyboard.type('mach dien');
    await settle(page, 500);
    const rows = await page.$$eval('.note-row__front', (l) => l.map((x) => x.textContent));
    const countLine = await page.$eval('.browse__count', (x) => x.textContent);
    ok &&= rows.length === 1 && rows[0].includes('Định luật Ohm');
    parts.push(`gõ "mach dien" → ${rows.length} dòng: ${rows.join(' / ')} ("${countLine}")`);
    await shotBoth(page, '06-danh-sach-tim');
    await page.keyboard.press('Escape');
    const cleared = await page.$eval('.browse__search', (x) => x.value === '');
    await page.keyboard.press('Escape');
    active = await page.evaluate(() => document.activeElement?.className);
    const blurred = active !== 'browse__search';
    await page.keyboard.press('/');
    const refocus = await page.evaluate(() => document.activeElement?.className === 'browse__search');
    ok &&= cleared && blurred && refocus;
    parts.push(`Esc xóa chữ=${cleared}, Esc nữa rời ô=${blurred}, / lần nữa vào ô=${refocus}`);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await settle(page);
    const back = await hash(page);
    ok &&= isHome(back);
    parts.push(`Esc lần ba về "${back || '(trống)'}"`);
    record('M2-6', 'D vào danh sách, gõ "mach dien" (không dấu) ra thẻ; / đưa con trỏ vào ô tìm', ok, parts.join(' | '));
  }

  // ---------- Mục 7-10: ôn ----------
  const seen = [];
  {
    const parts = [];
    let ok = true;
    await page.keyboard.press('Enter');
    await page.waitForSelector('.review__card:not([hidden])', { timeout: 5000 });
    await waitIdle(page);
    const h = await hash(page);
    const nav = await navTitle(page);
    ok &&= h === '#/on-tap' && nav === 'Đang học 0 · Ôn lại 0 · Mới 4';
    parts.push(`Enter → "${h}", thanh trên "${nav}"`);
    const q1 = await question(page);
    seen.push(q1);
    await page.keyboard.press('3'); // chưa lật: không có gì xảy ra
    await wait(300);
    const c0 = await counts(page);
    const noRate = c0.logs === 0 && !(await gradesShown(page)) && (await toasts(page)).length === 0;
    ok &&= noRate;
    parts.push(`bấm 3 khi chưa lật: không chấm, không báo=${noRate}`);
    await shotBoth(page, '07-on-tap-mat-hoi');
    await page.keyboard.press('Space');
    await wait(400);
    const shown = await gradesShown(page);
    const times = await page.$$eval('.review__grade', (l) => l.map((b) => `${b.querySelector('.review__grade-label').textContent} ${b.querySelector('.review__grade-time').textContent}`));
    const titles = await page.$$eval('.review__grade', (l) => l.map((b) => b.title));
    ok &&= shown && times.length === 4;
    parts.push(`Space lật: 4 nút=${shown}: ${times.join(', ')} (rê chuột: ${titles.join('/')})`);
    await shotBoth(page, '08-on-tap-mat-dap');
    await page.keyboard.press('4');
    await waitIdle(page);
    const q2 = await question(page);
    seen.push(q2);
    await page.keyboard.press('Space');
    await wait(300);
    await page.keyboard.press('4');
    await waitIdle(page);
    const c2 = await counts(page);
    const q3 = await question(page);
    parts.push(`chấm 4 hai thẻ: reviewLogs=${c2.logs}`);
    record('M2-7', 'Enter để ôn; Space lật; 1–4 chấm', ok && c2.logs === 2, parts.join(' | '));

    // ---------- Mục 8: Ctrl+Z hai lần ----------
    await page.keyboard.press('Control+z');
    await waitIdle(page);
    const u1 = await question(page);
    const u1q = !(await gradesShown(page));
    await page.keyboard.press('Control+z');
    await waitIdle(page);
    const u2 = await question(page);
    const c3 = await counts(page);
    const ok8 = u1 === q2 && u2 === q1 && u1q && c3.logs === 0;
    record('M2-8', 'Ctrl+Z hai lần: hai thẻ cuối hiện lại theo thứ tự ngược', ok8,
      `thẻ đang hiện trước khi hoàn tác: "${q3}" | Ctrl+Z → "${u1}" (thẻ thứ 2="${q2}"), ở mặt hỏi=${u1q} | Ctrl+Z → "${u2}" (thẻ thứ 1="${q1}") | reviewLogs 2 → ${c3.logs}`);
  }

  // ---------- Mục 9: E sửa khi đang ôn ----------
  {
    const parts = [];
    let ok = true;
    const qBefore = await question(page);
    await page.keyboard.press('e');
    await page.waitForSelector('dialog[open] #editor-field-back', { timeout: 5000 });
    await settle(page, 500);
    const dlg = await openDialogs(page);
    ok &&= dlg.includes('Sửa thẻ');
    // Trong bảng: phím 1-4 / Space không chấm (focus đang ở ô Mặt trước nên gõ là gõ chữ; thử ở nút Lưu)
    await shotBoth(page, '09-on-tap-sua-the');
    const align = await page.evaluate(() => ({
      form: Math.round(document.querySelector('dialog[open] .editor__form').getBoundingClientRect().top),
      preview: Math.round(document.querySelector('dialog[open] .editor__preview').getBoundingClientRect().top),
    }));
    const backBefore = await page.$eval('dialog[open] #editor-field-back', (t) => t.value);
    await page.focus('dialog[open] #editor-field-back');
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\n(đã sửa khi ôn)');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 });
    await waitIdle(page);
    const qAfter = await question(page);
    const onQ = !(await gradesShown(page));
    await page.keyboard.press('Space');
    await wait(400);
    // "Đã lưu thẻ" đang hiện: không được đè lên thanh nút chấm
    const overlap = await page.evaluate(() => {
      const toasts = [...document.querySelectorAll('.toast')].map((x) => x.getBoundingClientRect().bottom);
      return { n: toasts.length, toastBottom: Math.round(Math.max(...toasts)), barTop: Math.round(document.querySelector('.review__bar').getBoundingClientRect().top) };
    });
    await shotBoth(page, '09b-on-tap-sau-khi-sua', { keepToasts: true });
    record('M2-13', 'giao diện: thông báo nhỏ không đè thanh nút chấm; xem trước trong bảng Sửa thẻ thẳng hàng với form',
      overlap.n > 0 && overlap.toastBottom <= overlap.barTop && Math.abs(align.preview - align.form) <= 4,
      `có ${overlap.n} thông báo, đáy ${overlap.toastBottom} px, đỉnh thanh nút ${overlap.barTop} px | bảng Sửa thẻ: đỉnh form ${align.form} px, đỉnh xem trước ${align.preview} px`);
    const ans = await answerMain(page);
    const c = await counts(page);
    ok &&= qAfter === qBefore && onQ && ans.includes('(đã sửa khi ôn)') && c.logs === 0;
    parts.push(`E mở "${dlg.join(',')}"; mặt sau cũ="${backBefore.slice(0, 40)}"; Ctrl+Enter → bảng đóng, thẻ "${qAfter}" ở mặt hỏi=${onQ}; lật ra có "(đã sửa khi ôn)"=${ans.includes('(đã sửa khi ôn)')}; reviewLogs=${c.logs}`);

    // Gõ dở rồi Esc: hỏi trước khi bỏ
    await page.keyboard.press('e');
    await page.waitForSelector('dialog[open] #editor-field-front', { timeout: 5000 });
    await settle(page, 400);
    await page.focus('dialog[open] #editor-field-front');
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' gõ dở');
    await page.keyboard.press('Escape');
    await settle(page, 500);
    const dlg2 = await openDialogs(page);
    const asks = dlg2.filter((t) => t === 'Bỏ thay đổi chưa lưu?').length;
    await page.getByRole('button', { name: 'Ở lại' }).click();
    await settle(page, 500);
    const dlg3 = await openDialogs(page);
    const kept = await page.$eval('dialog[open] #editor-field-front', (t) => t.value.endsWith(' gõ dở')).catch(() => false);
    await page.focus('dialog[open] #editor-field-front');
    await page.keyboard.press('Escape');
    await settle(page, 500);
    await page.getByRole('button', { name: 'Bỏ thay đổi' }).click();
    await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 });
    await settle(page, 400);
    const note = await page.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes()).then((l) => l.map((n) => n.fields.front)));
    const notSaved = !note.some((f) => f.endsWith(' gõ dở'));
    ok &&= asks === 1 && dlg3.length === 1 && dlg3[0] === 'Sửa thẻ' && kept && notSaved;
    parts.push(`gõ dở + Esc → hộp đang mở: ${dlg2.join(' + ')} (hỏi ${asks} lần); "Ở lại" → còn "${dlg3.join(',')}", chữ còn=${kept}; Esc + "Bỏ thay đổi" → đóng hết, không lưu=${notSaved}`);
    record('M2-9', 'E khi đang ôn: sửa mặt sau, Ctrl+Enter thì thẻ hiện nội dung mới; gõ dở rồi Esc thì hỏi trước khi bỏ', ok, parts.join(' | '));
  }

  // ---------- Mục 10: chấm 4 tới hết, tóm tắt, Ctrl+Z ở tóm tắt ----------
  {
    const parts = [];
    let ok = true;
    // Đang ở mặt đáp của thẻ 1 (sau khi lật ở mục 9)
    if (!(await gradesShown(page))) { await page.keyboard.press('Space'); await wait(300); }
    let guard = 0;
    for (;;) {
      if (await page.evaluate(() => !document.querySelector('.review__summary').hidden)) break;
      if (++guard > 12) break;
      const q = await question(page);
      if (!seen.includes(q)) seen.push(q);
      if (!(await gradesShown(page))) { await page.keyboard.press('Space'); await wait(300); }
      await page.keyboard.press('4');
      await waitIdle(page);
    }
    const sumText = (await page.$eval('.review__summary', (s) => s.innerText.replace(/\s+/g, ' '))).trim();
    const c1 = await counts(page);
    ok &&= /Đã ôn 4 thẻ trong \d+ phút/.test(sumText) && c1.logs === 4;
    parts.push(`tóm tắt: "${sumText}", reviewLogs=${c1.logs}`);
    await shotBoth(page, '10-on-tap-tom-tat');
    await page.keyboard.press('Control+z');
    await waitIdle(page);
    const back = await question(page);
    const onQ = !(await gradesShown(page)) && (await page.evaluate(() => document.querySelector('.review__summary').hidden));
    const c2 = await counts(page);
    ok &&= onQ && back !== '' && c2.logs === 3;
    parts.push(`Ctrl+Z ở tóm tắt → thẻ "${back}" hiện lại ở mặt hỏi=${onQ}, reviewLogs=${c2.logs}`);
    await page.keyboard.press('Space');
    await wait(300);
    await page.keyboard.press('4');
    await waitIdle(page);
    const again = await page.evaluate(() => !document.querySelector('.review__summary').hidden);
    const c3 = await counts(page);
    ok &&= again && c3.logs === 4;
    parts.push(`chấm lại → tóm tắt hiện lại=${again}, reviewLogs=${c3.logs}`);
    record('M2-10', 'chấm 4 tới hết: hiện tóm tắt; ở đó Ctrl+Z vẫn hoàn tác được', ok, parts.join(' | '));

    // Mục 7 (phần thẻ 2 chiều): cả phiên chỉ có 4 thẻ, thẻ Ohm chỉ hiện chiều xuôi
    const ohm = seen.filter((q) => q.includes('Định luật Ohm'));
    const reverseShown = seen.some((q) => q.includes('U = IR') || q.includes('U=IR'));
    record('M2-7b', 'thẻ 2 chiều chỉ hiện chiều xuôi hôm nay', seen.length === 4 && ohm.length === 1 && !reverseShown,
      `các mặt hỏi đã gặp (${seen.length}): ${seen.map((q) => `"${q}"`).join(', ')}`);
  }

  // ---------- Mục 11: trang chính "Hôm nay xong rồi" ----------
  {
    await page.keyboard.press('Enter');
    await settle(page, 900);
    const h = await hash(page);
    const t = await text(page);
    const ok = isHome(h) && t.includes('Hôm nay xong rồi');
    const rowCounts = await page.$$eval('.home__row-count', (l) => l.map((x) => x.textContent));
    record('M2-11', 'trang chính hiện "Hôm nay xong rồi"', ok && rowCounts.every((x) => x === ''), `Enter ở tóm tắt → "${h || '(trống)'}"; số ở các thư mục: ${rowCounts.map((x) => x || '(trống)').join(', ')}`);
    await shotBoth(page, '11-trang-chinh-xong');
  }

  // ---------- Mục 12: cửa sổ hẹp 390 px, giảm chuyển động ----------
  {
    const parts = [];
    let ok = true;
    await page.setViewportSize({ width: 390, height: 844 });
    await settle(page);
    let ov = await overflowX(page);
    ok &&= ov <= 0;
    parts.push(`trang chính tràn ngang ${ov} px`);
    await shotBoth(page, '12-hep-trang-chinh');
    // Tạo một thẻ mới ở màn hẹp để có thẻ ôn
    await page.keyboard.press('n');
    await settle(page);
    await page.focus('#editor-field-front');
    await page.keyboard.type('Hằng số thời gian của mạch RC');
    await page.focus('#editor-field-back');
    await page.keyboard.type('$\\tau = RC$');
    await page.waitForSelector('.editor__card .card-view__main .katex', { timeout: 5000 });
    await settle(page, 300);
    ov = await overflowX(page);
    ok &&= ov <= 0;
    parts.push(`soạn thẻ tràn ngang ${ov} px`);
    await shotBoth(page, '12-hep-soan-the');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.getElementById('editor-field-back').value === '', null, { timeout: 5000 });
    await page.focus('#editor-field-front');
    await page.keyboard.press('Escape');
    await settle(page, 900);
    // Ôn ở màn hẹp, thường trước rồi giảm chuyển động
    await page.keyboard.press('Enter');
    await page.waitForSelector('.review__card:not([hidden])', { timeout: 5000 });
    await wait(60);
    const animNormal = await page.evaluate(() => { const c = document.querySelector('.review__card'); const cs = getComputedStyle(c); return `${cs.animationName} ${cs.animationDuration}`; });
    await waitIdle(page);
    ov = await overflowX(page);
    const nav = await page.evaluate(() => {
      const t = document.querySelector('#nav-bar .nav__title');
      const lh = parseFloat(getComputedStyle(t).lineHeight) || 22;
      return { text: t.textContent, oneLine: t.getBoundingClientRect().height < lh * 1.6, backText: document.querySelector('#nav-bar .nav-btn--back')?.innerText.trim() };
    });
    ok &&= ov <= 0 && nav.oneLine && nav.backText === '';
    parts.push(`ôn: tràn ngang ${ov} px, tiêu đề "${nav.text}" một dòng=${nav.oneLine}, nút quay lại chỉ còn mũi tên=${nav.backText === ''}`);
    await shotBoth(page, '12-hep-on-tap-mat-hoi');
    await page.keyboard.press('Space');
    await wait(400);
    await shotBoth(page, '12-hep-on-tap-mat-dap');
    // Giảm chuyển động: hoàn tác không có gì... nên chấm rồi Ctrl+Z để thẻ hiện lại (có chạy hiệu ứng vào)
    await page.keyboard.press('4');
    await waitIdle(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await wait(200);
    await page.keyboard.press('Control+z');
    await page.waitForSelector('.review__card:not([hidden])', { timeout: 5000 });
    await wait(60);
    const animReduced = await page.evaluate(() => { const c = document.querySelector('.review__card'); const cs = getComputedStyle(c); return `${cs.animationName} ${cs.animationDuration}`; });
    await waitIdle(page);
    ok &&= animReduced.startsWith('none') && !animNormal.startsWith('none');
    parts.push(`hiệu ứng thẻ vào: thường="${animNormal}", giảm chuyển động="${animReduced}"`);
    // Bảng sửa thẻ khi giảm chuyển động
    await page.keyboard.press('e');
    await page.waitForSelector('dialog[open]', { timeout: 5000 });
    await wait(60);
    const sheetAnim = await page.evaluate(() => getComputedStyle(document.querySelector('dialog[open]')).animationDuration);
    await shotBoth(page, '12-hep-on-tap-sua-the');
    await page.focus('dialog[open] #editor-field-front');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 });
    const toNum = (s) => Math.max(...String(s).split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 0.001 : 1)));
    ok &&= toNum(sheetAnim) < 0.02;
    parts.push(`bảng sửa thẻ khi giảm chuyển động: ${sheetAnim}`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await waitIdle(page);
    await page.keyboard.press('Space');
    await wait(300);
    await page.keyboard.press('4');
    await waitIdle(page);
    record('M2-12', 'cửa sổ hẹp 390 px (không tràn ngang) và "giảm chuyển động"; ảnh sáng/tối', ok, parts.join(' | '));
    await page.setViewportSize({ width: 1280, height: 800 });
  }
  await ctx.close();
} finally {
  await browser.close();
}
fs.writeFileSync(OUT, JSON.stringify({ results, issues: [...new Set(issues)], asked }, null, 1));
console.log('\nVấn đề phụ (console/mạng):\n' + ([...new Set(issues)].join('\n') || '(không có)'));

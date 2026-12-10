// Phần chạy chung của các trang mẫu giao diện (docs/mockups). Đây không phải code của app.
// Việc: gắn biểu tượng, hiện công thức (KaTeX), tô màu code (highlight.js), thanh chọn mẫu
// kèm nút Sáng/Tối, lật thẻ và chấm điểm bằng phím, bảng trượt khi bấm vào thư mục.
import katex from '../../../lib/katex/katex.esm.js';
import hljs from '../../../lib/highlight/core.min.js';
import langC from '../../../lib/highlight/languages/c.min.js';

hljs.registerLanguage('c', langC);

const root = document.documentElement;
const screen = root.dataset.screen;
const variant = root.dataset.variant;

const VARIANTS = [
  { id: 'a', dir: 'a-co-dien', label: 'A' },
  { id: 'b', dir: 'b-liquid-glass', label: 'B' },
  { id: 'c', dir: 'c-ghi-chu', label: 'C' },
];
const SCREENS = [
  { id: 'home', file: 'home.html', label: 'Trang chính' },
  { id: 'review', file: 'review.html', label: 'Ôn' },
  { id: 'editor', file: 'editor.html', label: 'Soạn thẻ' },
];

// ---------- Biểu tượng: <span class="icon" data-icon="tên" data-fill> ----------
for (const el of document.querySelectorAll('[data-icon]')) {
  const weight = el.hasAttribute('data-fill') ? 'fill' : 'regular';
  const href = new URL(`../../../lib/phosphor/${weight}/${el.dataset.icon}.svg`, import.meta.url).href;
  el.style.setProperty('--icon', `url("${href}")`);
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-hidden', 'true');
}

// ---------- Công thức và code ----------
for (const el of document.querySelectorAll('[data-tex]')) {
  katex.render(el.dataset.tex, el, { displayMode: el.hasAttribute('data-display'), throwOnError: false });
}
for (const el of document.querySelectorAll('pre code[class*="language-"]')) {
  hljs.highlightElement(el);
}

// ---------- Ngày hôm nay và nhãn môi trường ----------
const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
for (const el of document.querySelectorAll('[data-today]')) {
  el.textContent = todayText.charAt(0).toUpperCase() + todayText.slice(1);
}
for (const el of document.querySelectorAll('[data-env-bar]')) {
  el.textContent = `BẢN THỬ - ${location.hostname || 'localhost'}`;
}

// ---------- Thông báo nhỏ ----------
let toastTimer = null;
function toast(message) {
  document.querySelector('.mk-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'mk-toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}
for (const el of document.querySelectorAll('[data-todo]')) {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    toast(`"${el.dataset.todo}" chưa có trong mẫu. Mẫu chỉ có Trang chính, Ôn và Soạn thẻ.`);
  });
}

// ---------- Thanh chọn mẫu, kèm nút Sáng/Tối ----------
function buildMockbar() {
  const bar = document.createElement('div');
  bar.className = 'mockbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Chọn mẫu giao diện');

  const home = document.createElement('a');
  home.className = 'mockbar__home';
  home.href = '../index.html';
  home.textContent = '‹ Tất cả mẫu';
  bar.append(home);

  const group = (label, items) => {
    const g = document.createElement('div');
    g.className = 'mockbar__group';
    const l = document.createElement('span');
    l.className = 'mockbar__label';
    l.textContent = label;
    const seg = document.createElement('div');
    seg.className = 'mockbar__seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', label);
    seg.append(...items);
    g.append(l, seg);
    bar.append(g);
    return seg;
  };
  const link = (text, href, current) => {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    if (current) a.setAttribute('aria-current', 'page');
    return a;
  };

  const file = SCREENS.find((s) => s.id === screen)?.file ?? 'home.html';
  group('Mẫu', VARIANTS.map((v) => link(v.label, `../${v.dir}/${file}`, v.id === variant)));
  group('Màn hình', SCREENS.map((s) => link(s.label, s.file, s.id === screen)));

  const themeButtons = ['light', 'dark'].map((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.theme = t;
    b.textContent = t === 'light' ? 'Sáng' : 'Tối';
    b.addEventListener('click', () => setTheme(t));
    return b;
  });
  group('Giao diện', themeButtons);

  const hint = document.createElement('span');
  hint.className = 'mockbar__hint';
  hint.textContent = HINTS[screen] ?? '';
  bar.append(hint);

  document.body.prepend(bar);
  updateThemeButtons();
}
const HINTS = {
  home: 'Thử: bấm một thư mục · Enter vào Ôn · N soạn thẻ',
  review: 'Thử: Space lật thẻ · 1–4 chấm · E sửa · Esc về',
  editor: 'Thử: đổi Cơ bản/2 chiều · Chiều xuôi/ngược · Ctrl+M · Esc về',
};
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function currentTheme() {
  return root.dataset.theme ?? (darkQuery.matches ? 'dark' : 'light');
}
function setTheme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem('mockup-theme', t); } catch { /* không lưu được thì thôi */ }
  updateThemeButtons();
}
function updateThemeButtons() {
  for (const b of document.querySelectorAll('.mockbar [data-theme]')) {
    b.setAttribute('aria-pressed', String(b.dataset.theme === currentTheme()));
  }
}
darkQuery.addEventListener('change', updateThemeButtons);
buildMockbar();

// ---------- Nút chọn nhiều đoạn (segmented control) ----------
for (const group of document.querySelectorAll('[data-segmented]')) {
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('[role="radio"]');
    if (!btn) return;
    for (const b of group.querySelectorAll('[role="radio"]')) b.setAttribute('aria-checked', String(b === btn));
    group.dispatchEvent(new CustomEvent('segment-change', { detail: btn.dataset.value, bubbles: true }));
  });
}
// Soạn thẻ: đổi kiểu thẻ thì ẩn/hiện nút chiều; đổi chiều thì đổi nội dung xem trước.
document.addEventListener('segment-change', (e) => {
  const name = e.target.dataset.segmented;
  if (name === 'direction') showDirection(e.detail);
  if (name === 'type') {
    const dirGroup = document.querySelector('[data-segmented="direction"]');
    if (dirGroup) dirGroup.hidden = e.detail === 'basic';
    if (e.detail === 'basic') {
      for (const b of dirGroup?.querySelectorAll('[role="radio"]') ?? []) {
        b.setAttribute('aria-checked', String(b.dataset.value === 'forward'));
      }
      showDirection('forward');
    }
  }
});
function showDirection(dir) {
  for (const el of document.querySelectorAll('[data-direction]')) el.hidden = el.dataset.direction !== dir;
}

// ---------- Cây thư mục: thu gọn / mở rộng ----------
for (const toggle of document.querySelectorAll('.tree-row__toggle[aria-expanded]')) {
  toggle.addEventListener('click', () => {
    const row = toggle.closest('.tree-row');
    const depth = Number(row.dataset.depth);
    const expand = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expand));
    const name = row.querySelector('.tree-row__name')?.textContent ?? '';
    toggle.setAttribute('aria-label', `${expand ? 'Thu gọn' : 'Mở rộng'} ${name}`);
    // Ẩn/hiện mọi dòng con cháu; khi mở lại thì giữ trạng thái thu gọn của thư mục con.
    let next = row.nextElementSibling;
    const collapsedAt = [];
    while (next && Number(next.dataset.depth) > depth) {
      const d = Number(next.dataset.depth);
      while (collapsedAt.length && collapsedAt.at(-1) >= d) collapsedAt.pop();
      next.hidden = !expand || collapsedAt.length > 0;
      if (next.querySelector('.tree-row__toggle[aria-expanded="false"]')) collapsedAt.push(d);
      next = next.nextElementSibling;
    }
  });
}

// ---------- Bảng trượt ----------
function openSheet(dialog, source) {
  if (source) {
    for (const key of ['title', 'path', 'due']) {
      const target = dialog.querySelector(`[data-sheet-${key}]`);
      if (target && source.dataset[key]) target.textContent = source.dataset[key];
    }
  }
  dialog.showModal();
}
function closeSheet(dialog) {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  dialog.classList.add('is-closing');
  dialog.addEventListener('animationend', () => {
    dialog.classList.remove('is-closing');
    dialog.close();
  }, { once: true });
}
for (const opener of document.querySelectorAll('[data-sheet-open]')) {
  opener.addEventListener('click', () => openSheet(document.getElementById(opener.dataset.sheetOpen), opener));
}
for (const dialog of document.querySelectorAll('dialog.sheet')) {
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(dialog); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeSheet(dialog); });
  for (const btn of dialog.querySelectorAll('[data-sheet-close]')) btn.addEventListener('click', () => closeSheet(dialog));
}

// ---------- Ôn: lật thẻ, chấm điểm ----------
const answer = document.querySelector('[data-answer]');
const flipButton = document.querySelector('[data-flip]');
const grades = document.querySelector('[data-grades]');
let remaining = 63;
let done = 0;
function flip() {
  if (!answer || !answer.hidden) return;
  answer.hidden = false;
  flipButton.hidden = true;
  grades.hidden = false;
}
function grade(btn) {
  if (!answer || answer.hidden) return; // chưa lật thì không chấm được
  btn.classList.add('is-pressed');
  const label = btn.querySelector('.grade__label')?.textContent;
  const time = btn.querySelector('.grade__time')?.textContent;
  toast(`Đã chấm "${label}": gặp lại sau ${time}. (Mẫu lặp lại cùng một thẻ.)`);
  setTimeout(() => {
    btn.classList.remove('is-pressed');
    answer.hidden = true;
    grades.hidden = true;
    flipButton.hidden = false;
    remaining -= 1;
    done += 1;
    const rem = document.querySelector('[data-remaining]');
    if (rem) rem.textContent = `Còn ${remaining} thẻ`;
    document.querySelector('[data-progress]')?.style.setProperty('--done', String(done / 63));
    window.scrollTo({ top: 0 });
  }, 220);
}
flipButton?.addEventListener('click', flip);
for (const btn of document.querySelectorAll('[data-grade]')) btn.addEventListener('click', () => grade(btn));
document.querySelector('[data-undo]')?.addEventListener('click', () => toast('Hoàn tác lần chấm gần nhất (Ctrl+Z).'));

// ---------- Soạn thẻ: chèn công thức, lưu ----------
function insertMath() {
  const area = document.activeElement?.tagName === 'TEXTAREA' ? document.activeElement : document.querySelector('.field textarea');
  if (!area) return;
  const { selectionStart: s, selectionEnd: e, value } = area;
  const picked = value.slice(s, e);
  area.focus();
  area.setRangeText(`$${picked}$`, s, e, 'end');
  if (!picked) area.setSelectionRange(s + 1, s + 1); // con trỏ nằm giữa hai dấu $
}
document.querySelector('[data-insert-math]')?.addEventListener('click', insertMath);
document.querySelector('[data-save]')?.addEventListener('click', () => toast('Đã lưu. Mở thẻ mới, giữ nguyên thư mục, kiểu và tag. (Mẫu)'));

// ---------- Phím tắt ----------
document.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (document.querySelector('dialog[open]')) return; // bảng trượt tự xử lý Esc
  const inField = e.target.closest?.('input, textarea, select, [contenteditable]');
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

  if (key === 'Escape') {
    if (screen !== 'home') location.href = 'home.html';
    return;
  }
  if (screen === 'editor') {
    if (e.ctrlKey && key === 'Enter') { e.preventDefault(); document.querySelector('[data-save]')?.click(); }
    if (e.ctrlKey && key === 'm') { e.preventDefault(); insertMath(); }
    return;
  }
  if (screen === 'review' && e.ctrlKey && key === 'z') {
    e.preventDefault();
    toast('Hoàn tác lần chấm gần nhất (Ctrl+Z).');
    return;
  }
  if (inField || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; // giữ phím lâu thì bỏ qua

  const onPage = e.target === document.body || e.target === document.documentElement;
  if (screen === 'home') {
    if (key === 'Enter' && onPage) location.href = 'review.html';
    else if (key === 'n') location.href = 'editor.html';
    else if (key === 'i') toast('"Nhập CSV" chưa có trong mẫu.');
    else if (key === 'd') toast('"Danh sách thẻ" chưa có trong mẫu.');
    else if (key === 'c') toast('"Cài đặt" chưa có trong mẫu.');
  }
  if (screen === 'review') {
    if (key === ' ' || (key === 'Enter' && onPage)) { e.preventDefault(); flip(); }
    else if (['1', '2', '3', '4'].includes(key)) {
      const btn = document.querySelector(`[data-grade="${key}"]`);
      if (btn) grade(btn);
    } else if (key === 'e') location.href = 'editor.html';
  }
});

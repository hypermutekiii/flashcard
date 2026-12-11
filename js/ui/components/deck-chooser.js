// Bảng trượt chọn một thư mục (dùng khi chuyển thư mục hay chuyển ghi chú). Khác deck-picker.js (là <select> trong form soạn thẻ).
// Quy tắc đang giữ:
//  - Mỗi dòng là một <button> thật: Enter/Space bấm được sẵn, không gắn thêm phím.
//  - Mũi tên lên/xuống nghe ở chính bảng (không phải phím toàn trang) nên đóng bảng là hết, không rò rỉ.
//  - Dòng bị khóa (disabledIds) dùng thuộc tính `disabled`: không focus, không bấm được.
//  - Esc/bấm nền = hủy → trả null (do openSheet lo).
import { openSheet } from './dialog.js';
import { buildDeckTree, flattenTree } from '../../core/deck-tree.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Trả { deckId } (deckId có thể là null = ngoài cùng), hoặc null nếu hủy. */
export function chooseDeck({ decks, title, allowRoot = false, disabledIds = new Set() }) {
  let sheet;
  const content = el('div', 'chooser');
  const list = el('ul', 'grouped-list chooser__list');
  const rows = [];

  function addRow(label, deckId, depth, disabled) {
    const li = el('li');
    const b = el('button', 'chooser__row', label);
    b.type = 'button';
    b.style.setProperty('--depth', String(depth));
    b.disabled = disabled;
    b.addEventListener('click', () => sheet.close({ deckId }));
    li.append(b);
    list.append(li);
    rows.push(b);
  }

  if (allowRoot) addRow('Ngoài cùng (không nằm trong thư mục nào)', null, 0, false);
  for (const { deck, depth } of flattenTree(buildDeckTree(decks))) {
    addRow(deck.name, deck.id, depth, disabledIds.has(deck.id));
  }

  const cancel = el('button', 'sheet__action', 'Hủy');
  cancel.type = 'button';
  cancel.addEventListener('click', () => sheet.close(null));
  const actions = el('div', 'sheet__actions');
  actions.append(cancel);
  content.append(list, actions);

  // Lên/xuống đi giữa các dòng còn dùng được, bỏ qua dòng khóa.
  content.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const enabled = rows.filter((r) => !r.disabled);
    if (enabled.length === 0) return;
    e.preventDefault();
    const i = enabled.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? enabled[(i + 1) % enabled.length] : enabled[(i <= 0 ? enabled.length : i) - 1];
    next.focus();
  });

  sheet = openSheet({ title, content });
  (rows.find((r) => !r.disabled) ?? cancel).focus();
  return sheet.closed.then((r) => r ?? null);
}

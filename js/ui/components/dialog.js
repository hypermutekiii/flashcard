// Bảng trượt (sheet) dùng <dialog> và bốn hộp thoại dựng trên nó. Không đụng DOM lúc nạp module.
// Quy tắc giữ ở đây: Esc và bấm nền mờ đều là HỦY; đóng xong trả focus về chỗ cũ;
// hiệu ứng đóng bỏ qua khi người dùng bật "giảm chuyển động".

let sheetCount = 0;

const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Mở một bảng trượt.
 *  - title: tiêu đề; content: phần thân (HTMLElement); size: 'medium' | 'large'
 *  - onCancel: gọi khi người dùng hủy bằng Esc hoặc bấm nền
 *  - beforeCancel: (tùy chọn) () => boolean | Promise<boolean>, hỏi trước khi hủy. Trả false thì bảng ở lại, không gọi onCancel.
 *    Trong lúc câu hỏi chưa có đáp, Esc hay bấm nền thêm lần nữa bị bỏ qua. Không truyền thì hủy ngay như cũ.
 * Trả về { close(result), closed } — `closed` hoàn tất với `result` (hủy thì null).
 */
export function openSheet({ title, content, size = 'medium', onCancel, beforeCancel } = {}) {
  const previous = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = `sheet sheet--${size}`;
  const titleId = `sheet-title-${++sheetCount}`;
  dialog.setAttribute('aria-labelledby', titleId);

  const panel = document.createElement('div');
  panel.className = 'sheet__panel';
  const head = document.createElement('div');
  head.className = 'sheet__head';
  const h2 = document.createElement('h2');
  h2.className = 'sheet__title';
  h2.id = titleId;
  h2.textContent = title;
  head.append(h2);
  const body = document.createElement('div');
  body.className = 'sheet__body';
  body.append(content);
  panel.append(head, body);
  dialog.append(panel);

  let finished = false;
  let resolveClosed;
  const closed = new Promise((resolve) => { resolveClosed = resolve; });

  function finish(result) {
    const caret = readCaret(previous); // đọc TRƯỚC khi đóng: Chromium đóng <dialog> thì đưa con trỏ của ô về đầu ô
    dialog.close();
    dialog.remove();
    restoreFocus(previous, caret);
    resolveClosed(result);
  }

  function close(result) {
    if (finished) return;
    finished = true;
    if (prefersReducedMotion() || !dialog.open) { finish(result); return; }
    // Vẫn giữ thuộc tính `open` trong lúc chạy hiệu ứng đóng, để router biết bảng còn mở (Esc không quay lại màn hình)
    dialog.classList.add('is-closing');
    let done = false;
    const end = () => { if (!done) { done = true; finish(result); } };
    dialog.addEventListener('animationend', (e) => { if (e.target === dialog) end(); });
    setTimeout(end, 500); // phòng khi animationend không bắn
  }

  let asking = false; // đang chờ beforeCancel trả lời: không cho hỏi lồng nhau
  async function cancel() {
    if (finished || asking) return;
    if (beforeCancel) {
      asking = true;
      let ok = false;
      try { ok = (await beforeCancel()) !== false; } catch { ok = false; } finally { asking = false; }
      if (!ok || finished) return;
    }
    onCancel?.();
    close(null);
  }

  dialog.addEventListener('cancel', (e) => { e.preventDefault(); cancel(); }); // Esc
  // Bấm nền mờ = hủy. Chỉ tính khi cả lúc nhấn lẫn lúc nhả đều ở nền (kéo chọn chữ trong ô nhập rồi nhả ra ngoài thì không hủy)
  let pressedOnBackdrop = false;
  dialog.addEventListener('pointerdown', (e) => { pressedOnBackdrop = e.target === dialog; });
  dialog.addEventListener('click', (e) => { if (e.target === dialog && pressedOnBackdrop) cancel(); });

  document.body.append(dialog);
  dialog.showModal();
  return { close, closed };
}

// Vị trí con trỏ trong ô chữ (input/textarea); phần tử khác thì null.
function readCaret(el) {
  if (typeof el?.setSelectionRange !== 'function' || el.selectionStart == null) return null;
  return [el.selectionStart, el.selectionEnd, el.selectionDirection ?? 'none'];
}

// Trả focus về chỗ cũ, nếu chỗ đó còn trên trang.
// Ô chữ: Chromium tự trả focus khi đóng <dialog> nhưng KHÔNG đưa con trỏ gõ của trang về ô đó (và đưa con trỏ
// của ô về đầu ô), nên ô có focus mà phím chữ không vào: mất chữ đầu khi gõ ngay sau hộp "Thư mục mới".
// focus() lúc ô đã có focus thì không làm gì, nên đặt lại vùng chọn của chính ô về đúng chỗ cũ.
function restoreFocus(el, caret) {
  if (!el?.isConnected || typeof el.focus !== 'function') return;
  el.focus();
  if (caret && document.activeElement === el) el.setSelectionRange(...caret);
}

// ---------- Thành phần dùng chung của các hộp thoại ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function actionButton(label, { primary = false, danger = false } = {}) {
  const b = el('button', 'sheet__action', label);
  b.type = 'button';
  if (primary) b.classList.add('sheet__action--primary');
  if (danger) b.classList.add('sheet__action--danger');
  return b;
}

// Thân hộp thoại: lời nhắn ở trên, các nút xếp dọc kiểu action sheet iOS ở dưới
function dialogBody(message, extra, buttons) {
  const wrap = el('div', 'sheet__content');
  if (message) wrap.append(el('p', 'sheet__message', message));
  if (extra) wrap.append(extra);
  const actions = el('div', 'sheet__actions');
  actions.append(...buttons);
  wrap.append(actions);
  return wrap;
}

/** Hỏi đồng ý hay hủy. Esc hoặc bấm nền = false. */
export function confirmDialog({ title, message, confirmLabel = 'Đồng ý', cancelLabel = 'Hủy', danger = false }) {
  let sheet;
  const ok = actionButton(confirmLabel, { primary: true, danger });
  const cancel = actionButton(cancelLabel);
  ok.addEventListener('click', () => sheet.close(true));
  cancel.addEventListener('click', () => sheet.close(false));
  sheet = openSheet({ title, content: dialogBody(message, null, [ok, cancel]) });
  // Nút an toàn (Hủy) nhận focus trước nếu việc này nguy hiểm
  (danger ? cancel : ok).focus();
  return sheet.closed.then((r) => r === true);
}

/** Chọn một trong nhiều lựa chọn; trả về id, hoặc null nếu hủy. */
export function choiceDialog({ title, message, choices }) {
  let sheet;
  const buttons = choices.map((c) => {
    const b = actionButton(c.label, { danger: !!c.danger });
    b.addEventListener('click', () => sheet.close(c.id));
    return b;
  });
  const cancel = actionButton('Hủy');
  cancel.addEventListener('click', () => sheet.close(null));
  sheet = openSheet({ title, content: dialogBody(message, null, [...buttons, cancel]) });
  return sheet.closed.then((r) => r ?? null);
}

/** Việc nguy hiểm: nút xác nhận chỉ bật khi gõ đúng `phrase`. */
export function typedConfirmDialog({ title, message, phrase }) {
  let sheet;
  const input = el('input', 'sheet__input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-label', `Gõ "${phrase}" để xác nhận`);
  input.placeholder = phrase;
  const ok = actionButton('Xác nhận', { primary: true, danger: true });
  ok.disabled = true;
  const cancel = actionButton('Hủy');
  // Cùng một chữ có dấu có hai cách lưu (NFC: một ký tự; NFD: chữ và dấu tách rời) tùy bộ gõ; đưa về NFC rồi mới so.
  const matches = () => input.value.normalize('NFC') === phrase.normalize('NFC');
  input.addEventListener('input', () => { ok.disabled = !matches(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && matches()) { e.preventDefault(); sheet.close(true); }
  });
  ok.addEventListener('click', () => { if (matches()) sheet.close(true); });
  cancel.addEventListener('click', () => sheet.close(false));
  const hint = el('p', 'sheet__hint');
  hint.append('Gõ ', Object.assign(el('strong'), { textContent: phrase }), ' để tiếp tục.');
  const extra = el('div', 'sheet__field');
  extra.append(hint, input);
  sheet = openSheet({ title, content: dialogBody(message, extra, [ok, cancel]) });
  input.focus();
  return sheet.closed.then((r) => r === true);
}

/**
 * Hỏi một chuỗi. validate(value) → câu lỗi hoặc null; có lỗi thì hiện ngay dưới ô và hộp thoại chưa đóng.
 * Trả về chuỗi người dùng gõ, hoặc null nếu hủy.
 */
export function promptDialog({ title, label, value = '', placeholder = '', validate = null }) {
  let sheet;
  const form = el('form', 'sheet__form');
  form.noValidate = true;
  const field = el('label', 'sheet__field');
  field.append(el('span', 'sheet__hint', label));
  const input = el('input', 'sheet__input');
  input.type = 'text';
  input.value = value;
  input.placeholder = placeholder;
  const errorId = `sheet-error-${++sheetCount}`;
  const error = el('p', 'sheet__error');
  error.id = errorId;
  error.setAttribute('role', 'alert');
  error.hidden = true;
  field.append(input);
  const showError = (msg) => {
    error.textContent = msg ?? '';
    error.hidden = !msg;
    input.toggleAttribute('aria-invalid', !!msg);
    if (msg) input.setAttribute('aria-describedby', errorId); else input.removeAttribute('aria-describedby');
  };
  input.addEventListener('input', () => showError(null));

  const ok = actionButton('Đồng ý', { primary: true });
  ok.type = 'submit';
  const cancel = actionButton('Hủy');
  cancel.addEventListener('click', () => sheet.close(null));
  const actions = el('div', 'sheet__actions');
  actions.append(ok, cancel);
  form.append(field, error, actions);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = validate ? validate(input.value) : null;
    if (msg) { showError(msg); input.focus(); return; }
    sheet.close(input.value);
  });
  const content = el('div', 'sheet__content');
  content.append(form);
  sheet = openSheet({ title, content });
  input.focus();
  input.select();
  return sheet.closed.then((r) => r ?? null);
}

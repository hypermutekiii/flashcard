// Phím tắt. Không đụng DOM lúc nạp module (Node import file này để test).

const FIELD_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];
const CONTROL_TAGS = ['BUTTON', 'A'];

// Chữ cái so không phân biệt hoa thường; phím khác (Enter, Escape, ' ') so nguyên văn.
const norm = (k) => (typeof k === 'string' && k.length === 1 ? k.toLowerCase() : k);

/**
 * Hàm thuần: sự kiện có khớp binding không?
 * e = { key, ctrlKey, metaKey, shiftKey, repeat, isComposing, targetTag, targetEditable, targetIsControl }
 * Quy tắc:
 *  - bộ gõ tiếng Việt đang ghép chữ (isComposing): bỏ qua;
 *  - phím tự lặp khi giữ lâu: bỏ qua, trừ khi allowRepeat;
 *  - đang ở ô nhập (input/textarea/select/contenteditable): bỏ qua, trừ khi allowInInput;
 *  - Enter/Space khi đang ở nút hay liên kết: bỏ qua (trình duyệt tự bấm nút rồi), trừ khi allowOnControls;
 *  - Ctrl (hoặc Cmd) phải khớp đúng; Shift chỉ xét khi binding có ghi.
 */
export function matchBinding(binding, e) {
  if (e.isComposing) return false;
  if (e.repeat && !binding.allowRepeat) return false;
  const inField = e.targetEditable || FIELD_TAGS.includes(e.targetTag);
  if (inField && !binding.allowInInput) return false;
  const onControl = e.targetIsControl || CONTROL_TAGS.includes(e.targetTag);
  if (onControl && (e.key === 'Enter' || e.key === ' ') && !binding.allowOnControls) return false;
  if (norm(binding.key) !== norm(e.key)) return false;
  if (!!binding.ctrl !== !!(e.ctrlKey || e.metaKey)) return false;
  if (binding.shift !== undefined && !!binding.shift !== !!e.shiftKey) return false;
  return true;
}

/**
 * Gắn phím tắt cho cả trang. Trả về hàm gỡ ra.
 * bindings: [{ key, ctrl?, shift?, allowInInput?, allowRepeat?, allowOnControls?, handler(e) }]
 * Binding đầu tiên khớp thì chạy, các binding sau bị bỏ qua.
 */
export function bindKeys(bindings) {
  const onKeyDown = (e) => {
    const t = e.target;
    const descriptor = {
      key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey,
      repeat: e.repeat, isComposing: e.isComposing,
      targetTag: t?.tagName ?? '',
      targetEditable: !!(t?.isContentEditable || t?.closest?.('[contenteditable]:not([contenteditable="false"])')),
      targetIsControl: !!t?.closest?.('button, a[href], [role="button"]'),
    };
    for (const b of bindings) {
      if (matchBinding(b, descriptor)) { b.handler(e); return; }
    }
  };
  document.addEventListener('keydown', onKeyDown);
  return () => document.removeEventListener('keydown', onKeyDown);
}

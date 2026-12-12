// Công cụ chung cho các test mở MÀN HÌNH THẬT trong trình duyệt: chờ điều kiện, bấm nút trong hộp thoại, phát phím.
// Không chờ theo số mili giây cố định: luôn chờ một điều kiện, quá hạn thì báo rõ đang chờ gì.

export async function waitFor(condition, what, timeoutMs = 5000) {
  const deadline = performance.now() + timeoutMs;
  for (;;) {
    const value = await condition();
    if (value) return value;
    if (performance.now() > deadline) throw new Error(`Chờ quá lâu: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** Hộp thoại trên cùng đang mở (không tính hộp đang chạy hiệu ứng đóng), hoặc null. */
export const topDialog = () => [...document.querySelectorAll('dialog[open]:not(.is-closing)')].at(-1) ?? null;

/** Chờ hộp thoại có đúng tiêu đề này hiện ra. */
export const waitDialog = (title) => waitFor(() => {
  const d = topDialog();
  return d?.querySelector('.sheet__title')?.textContent === title ? d : null;
}, `hộp thoại “${title}”`);

/** Bấm nút có đúng chữ này trong `scope` (hộp thoại, màn hình...). */
export function clickText(scope, label) {
  const button = [...scope.querySelectorAll('button')].find((b) => b.textContent === label);
  if (!button) throw new Error(`Không thấy nút “${label}” trong: ${[...scope.querySelectorAll('button')].map((b) => b.textContent).join(' | ')}`);
  button.click();
}

/** Phát một phím tại phần tử đang có focus (như người dùng bấm). */
export function press(key, { ctrl = false, target = document.activeElement ?? document.body } = {}) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: ctrl, bubbles: true, cancelable: true }));
}

/** Chữ của các thông báo nhỏ (toast) đang hiện. */
export const toasts = () => [...document.querySelectorAll('.toast')].map((t) => t.textContent);

/**
 * Dựng khung trang tối thiểu cho một màn hình (#nav-bar và một khung nội dung), chạy `fn(root)`, rồi dọn sạch:
 * gỡ khung, đóng mọi hộp thoại còn sót, xóa toast, trả địa chỉ trang về như cũ.
 */
export async function withPage(fn) {
  const nav = document.createElement('header');
  nav.id = 'nav-bar';
  const root = document.createElement('div');
  document.body.append(nav, root);
  try {
    return await fn(root);
  } finally {
    for (const d of document.querySelectorAll('dialog')) d.remove();
    for (const t of document.querySelectorAll('.toast')) t.remove();
    nav.remove();
    root.remove();
    sessionStorage.clear();
    history.replaceState(null, '', location.pathname + location.search);
  }
}

// Thông báo nhỏ nổi ở dưới màn hình, tự biến mất. Không đụng DOM lúc nạp module.
const KINDS = ['info', 'success', 'warning', 'danger'];
let region = null;

function getRegion() {
  if (region?.isConnected) return region;
  region = document.createElement('div');
  region.className = 'toast-region';
  // Vùng đọc to cho trình đọc màn hình; lỗi (danger) dùng role="alert" riêng ở từng toast
  region.setAttribute('aria-live', 'polite');
  document.body.append(region);
  return region;
}

export function showToast(message, { kind = 'info', timeoutMs = 4000 } = {}) {
  if (!KINDS.includes(kind)) kind = 'info';
  const toast = document.createElement('div');
  toast.className = `toast toast--${kind}`;
  if (kind === 'danger') toast.setAttribute('role', 'alert');
  toast.textContent = message;
  getRegion().append(toast);

  const remove = () => {
    if (toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    let done = false;
    const end = () => { if (!done) { done = true; toast.remove(); } };
    toast.addEventListener('animationend', end, { once: true });
    setTimeout(end, 400);
  };
  setTimeout(remove, timeoutMs);
  toast.addEventListener('click', remove);
}

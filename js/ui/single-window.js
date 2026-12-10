// Chỉ một cửa sổ được mở app một lúc (hai cửa sổ cùng ghi IndexedDB dễ làm hỏng thứ tự ôn).
// Dùng Web Locks: cửa sổ đầu giữ khóa bằng một Promise không bao giờ xong; đóng cửa sổ thì khóa tự nhả.
const LOCK_NAME = 'flashcard-app-cua-so';
const forever = () => new Promise(() => {});

/** Thử giữ khóa. Trả true nếu lấy được; false nếu cửa sổ khác đang giữ. onLost() chạy khi bị cửa sổ khác giành mất. */
export function acquireWindowLock({ onLost } = {}) {
  // Trình duyệt không có Web Locks thì không bảo vệ được; vẫn cho chạy
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks.request(LOCK_NAME, { ifAvailable: true }, (lock) => {
      if (!lock) { resolve(false); return undefined; }
      resolve(true);
      return forever();
    }).catch((err) => {
      if (err?.name === 'AbortError') onLost?.(); // bị giành khóa (steal)
      else resolve(true); // lỗi lạ: không chặn người dùng
    });
  });
}

/** Giành khóa từ cửa sổ khác. Xong khi đã giữ khóa. */
export function takeOverWindowLock({ onLost } = {}) {
  if (!navigator.locks) return Promise.resolve();
  return new Promise((resolve) => {
    navigator.locks.request(LOCK_NAME, { steal: true }, () => {
      resolve();
      return forever();
    }).catch((err) => {
      if (err?.name === 'AbortError') onLost?.();
      resolve();
    });
  });
}

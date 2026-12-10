// Chế độ màu: 'auto' (theo Windows), 'light' hoặc 'dark'.
// data-theme trên <html> chỉ có khi người dùng chọn sáng/tối; 'auto' thì bỏ thuộc tính.
// Giá trị được chép vào localStorage để đoạn script đầu <head> của index.html đặt lại trước khi trang hiện.
const KEY = 'flashcard-theme';

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  else { theme = 'auto'; delete root.dataset.theme; }
  try { localStorage.setItem(KEY, theme); } catch { /* trình duyệt chặn lưu: vẫn đổi được cho lần này */ }
}

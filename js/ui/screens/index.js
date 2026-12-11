// Bảng màn hình: mỗi giá trị nạp file màn hình khi cần (import động), nên lúc khởi động chỉ tải màn hình đang mở.
// Màn hình chưa làm thì trỏ tới placeholder.js; làm xong chặng nào thì đổi dòng tương ứng.
const placeholder = () => import('./placeholder.js');

export const SCREENS = {
  home: () => import('./home.js'),
  review: () => import('./review.js'),
  editor: () => import('./editor.js'),
  browse: () => import('./browse.js'),
  import: () => import('./import.js'),
  settings: () => import('./settings.js'),
  restore: () => import('./restore.js'),
};

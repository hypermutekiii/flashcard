// Bộ test trình duyệt XÓA DB `flashcard-app` và OPFS trước mỗi test. Toàn bộ repo cũng được đưa lên
// GitHub Pages, nơi chứa dữ liệu THẬT. Vì vậy trang test chỉ được chạy ở máy chủ test của
// `npm run test:browser` (localhost hoặc 127.0.0.1, cổng 8081). Ở đâu khác là từ chối.
export function isTestServer({ hostname, port }) {
  return (hostname === 'localhost' || hostname === '127.0.0.1') && port === '8081';
}

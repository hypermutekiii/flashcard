// Trạng thái chung của app. Không đụng DOM, để cả lớp data lẫn lớp ui dùng được (và test bằng Node).
export const appState = {
  env: null,          // kết quả detectEnvironment, main.js đặt lúc khởi động
  isReviewing: false, // đang ôn: app không bao giờ tự tải lại trang lúc này
};

// Sự kiện: 'data-changed' (dữ liệu đổi), 'review-ended' (xong một phiên ôn), 'backup-status' (trạng thái backup đổi).
export const appEvents = new EventTarget();

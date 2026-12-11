// Trạng thái chung của app. Không đụng DOM, để cả lớp data lẫn lớp ui dùng được (và test bằng Node).
export const appState = {
  env: null,          // kết quả detectEnvironment, main.js đặt lúc khởi động
  isReviewing: false, // đang ôn: app không bao giờ tự tải lại trang lúc này
  updateReady: null,  // có bản mới chờ: hàm applyUpdate (chỉ nút "Cập nhật" ở màn hình chính được gọi), chưa có thì null
};

// Sự kiện: 'data-changed' (dữ liệu đổi), 'review-ended' (xong một phiên ôn), 'backup-status' (trạng thái backup đổi),
// 'update-ready' (có bản mới chờ cập nhật; appState.updateReady đã được đặt trước khi bắn).
export const appEvents = new EventTarget();

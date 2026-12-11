// Ngày giờ hiện cho người dùng: theo giờ máy, kiểu Việt Nam. Dùng chung cho màn hình khôi phục và các hộp thoại backup.
export function formatDateTime(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
}

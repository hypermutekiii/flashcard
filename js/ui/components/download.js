// Tải một file về máy: tạo link tạm có thuộc tính `download`, bấm rồi dọn.
// Nhập CSV (file mẫu) và xuất/backup thủ công dùng chung hàm này.
export function downloadFile(fileName, content, mime = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  // Hẹn giờ mới thu hồi: thu hồi ngay có thể làm trình duyệt chưa kịp bắt đầu tải
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

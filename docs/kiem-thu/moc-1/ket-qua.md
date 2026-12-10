# Mốc 1: kết quả tự thử bằng Playwright (11/12/2026)

Chủ dự án vắng nên Claude tự thử trên `http://localhost:8080` (bản thử, không có dữ liệu thật), bằng Playwright điều khiển Edge không cửa sổ. Sáng/tối và "giảm chuyển động" được giả lập thay cho cài đặt Windows.

| Mục | Kết quả |
|---|---|
| Thanh "BẢN THỬ - localhost", tab "[THỬ] Flashcard" | Đạt |
| `127.0.0.1` hiện "BẢN THỬ - 127.0.0.1" | Đạt |
| Đổi sáng/tối: trang đổi màu ngay | Đạt |
| Màn hình tạm có tiêu đề lớn và nút "‹ Trang chính"; Esc về trang chính; trang chính có 5 lối đi | Đạt |
| Cuộn xuống: tiêu đề lớn thu vào thanh trên | Đạt |
| `#/abc` hiện "Không có trang này", liên kết "Về trang chính" chạy | Đạt |
| Bảng hỏi: ở giữa màn hình; Esc hoặc bấm nền mờ là hủy; focus trả về chỗ cũ; Esc không đưa về trang chính | Đạt |
| Bảng hỏi trên màn hẹp nằm sát đáy | Đạt |
| Vòng sáng bàn phím trên nút trong bảng | Lỗi lần đầu (bị cắt), đã sửa ở commit "Sửa vòng sáng bàn phím bị cắt trong bảng trượt", thử lại đạt |
| Giảm chuyển động: bảng và chuyển màn hình không trượt | Đạt |
| Tab thứ hai báo "App đang mở ở cửa sổ khác"; "Dùng ở đây" giành quyền; đóng tab 2 thì tab 1 dùng lại được | Đạt |
| Trang thử Drive mở được, 4 nút, bấm Ghi khi chưa chọn thư mục thì báo dễ hiểu | Đạt |
| Ghi file vào Google Drive (mục 6–10 của danh sách) | **Chưa thử**: máy chưa có Google Drive cho máy tính (không có ổ G:), và hộp chọn thư mục cần người bấm |

Lỗi nhỏ còn lại: trình duyệt báo thiếu `favicon.ico` (biểu tượng tab). Task 29 sẽ thêm biểu tượng.

## Ảnh chụp

Mỗi ảnh có hai bản: `-sang.png` (chế độ sáng) và `-toi.png` (chế độ tối).

- `01-trang-chinh`: trang chính
- `02-man-hinh-tam-cai-dat`: màn hình tạm "Cài đặt"
- `03-khong-co-trang`: địa chỉ lạ
- `04-cuon-tieu-de-thu-vao-thanh-sang`: cửa sổ thấp, đã cuộn, tiêu đề thu vào thanh trên (chỉ bản sáng)
- `05-bang-hoi-xac-nhan`: bảng hỏi "Xóa thẻ này?"
- `06-dien-thoai-trang-chinh`, `07-dien-thoai-bang-hoi`: màn hẹp 390 px
- `08-bang-nhap-chu`: bảng nhập chữ
- `09-thong-bao-nho`: thông báo nhỏ "Đã lưu thẻ"
- `10-dang-mo-o-cua-so-khac`: tab thứ hai bị khóa
- `11-trang-thu-ghi-drive`: trang thử ghi Google Drive

# Việc cần thử trên Edge, chặng 1

## Task 4: trang app, nhãn môi trường, màu sáng/tối

1. `npm start`, mở `http://localhost:8080`: thanh "BẢN THỬ - localhost" ở trên cùng; tab ghi "[THỬ] Flashcard".
2. Mở `http://127.0.0.1:8080`: thanh ghi "BẢN THỬ - 127.0.0.1".
3. Cài đặt Windows → Cá nhân hóa → Màu → đổi giữa Sáng và Tối: trang đổi màu theo.

## Task 5: điều hướng, phím tắt, bảng trượt, một cửa sổ

1. `npm start`, mở `http://localhost:8080/#/cai-dat`, rồi `#/danh-sach`: thấy màn hình tạm có tiêu đề lớn và nút "‹ Trang chính" ở thanh trên. Cuộn xuống (thu nhỏ cửa sổ cho đủ dài): tiêu đề lớn thu vào thanh trên. Bấm Esc: quay về trang chính. Trang chính có danh sách lối đi tới các màn hình tạm.
2. Gõ địa chỉ lạ, ví dụ `#/abc`: thấy "Không có trang này" và liên kết "Về trang chính".
3. Mở tab thứ hai cùng địa chỉ: tab đó báo "App đang mở ở cửa sổ khác". Bấm "Dùng ở đây": tab đầu chuyển sang báo như vậy, tab thứ hai chạy bình thường.
4. Cài đặt Windows → Trợ năng → Hiệu ứng hình ảnh → tắt "Hiệu ứng hoạt ảnh": chuyển màn hình và bảng trượt không còn trượt/nảy (đổi ngay).
5. Phím tắt, bảng trượt và thông báo nhỏ chưa có nút nào gọi chúng ở bước này. Thử trong Console (F12) trên trang: `const d = await import('./js/ui/components/dialog.js'); d.confirmDialog({title:'Thử', message:'Xóa thẻ này?', danger:true})`. Bảng hiện giữa màn hình (hẹp thì sát đáy); Esc hoặc bấm nền mờ là hủy; đóng xong focus về chỗ cũ. Khi bảng đang mở, Esc không đưa về trang chính.

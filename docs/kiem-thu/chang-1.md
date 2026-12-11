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

## Task 6: thử ghi file vào thư mục Google Drive

Trang tạm, chỉ để xem Edge có ghi được vào Google Drive không. Mở `http://localhost:8080/tools/thu-thu-muc.html` (sau khi `npm start`).

1. Bấm "Chọn thư mục", chọn một thư mục trong Google Drive (ổ `G:` nếu Drive đang để chế độ "Truyền trực tuyến"). Bấm "Ghi file thử", rồi "Đọc lại". Nhật ký không báo LỖI, có thời gian ghi và 80 ký tự đầu của file.
2. Mở drive.google.com: đã thấy thư mục `thu-ghi/` và các file `lan-...json`, `moi-nhat.json` chưa?
3. Tải lại trang, bấm "Kiểm tra quyền", rồi "Xin quyền" nếu có nút. Edge có hiện lựa chọn "Cho phép mỗi lần truy cập" không? Đóng hẳn Edge, mở lại, kiểm tra quyền lần nữa và ghi lại kết quả (granted hay prompt).
4. Nếu bước 1 lỗi: chuyển Google Drive sang chế độ "Phản chiếu tệp" rồi thử lại.
5. Thử xong thì xóa thư mục `thu-ghi/` trong Drive.

## Task 10: lớp dữ liệu IndexedDB

Chạy `npm start`, mở `http://localhost:8080` (bản thử), rồi:

1. Bấm F12 → tab Application → IndexedDB → `flashcard-app`. Phải thấy version 1 và đủ 7 kho: `meta`, `decks`, `notes`, `cards`, `reviewLogs`, `media`, `local`.
2. Kho `meta` có hai dòng: `collection` (có `collectionId` dạng mã UUID và `createdAt`) và `settings` (có `theme: "auto"`, `newCardsPerDay: 20`...). Kho `local` có `deviceId` (mã UUID) và `backupState` (`dirty: false`).
3. Tải lại trang vài lần: `collectionId` và `deviceId` không đổi. Trang chính vẫn hiện bình thường.
4. Thử tab thứ hai (mở cùng địa chỉ): vẫn báo "App đang mở ở cửa sổ khác" như Task 5. Bấm "Dùng ở đây" rồi quay lại tab đầu: tab đầu báo cửa sổ khác, không báo lỗi gì khác.
5. Trong Application, bấm chuột phải `flashcard-app` → Delete database, rồi nhìn lại trang đang mở: hiện "Dữ liệu vừa bị thay đổi ở nơi khác. Hãy tải lại trang." kèm nút "Tải lại". Bấm nút: app tạo lại DB trống (đây là bản thử, không mất dữ liệu thật).
6. Chạy `npm run test:browser` (Edge không cửa sổ, cổng 8081, hồ sơ tạm): mọi dòng đều có dấu ✔, dòng cuối "Đạt: 21, hỏng: 0". Không được mở trang test ở cổng khác: nó từ chối chạy để khỏi xóa dữ liệu thật.

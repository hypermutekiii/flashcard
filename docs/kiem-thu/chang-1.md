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

## Task 12: màn hình soạn thẻ

Chạy `npm start`, mở `http://localhost:8080/#/the/moi` (hoặc ở trang chính bấm "Soạn thẻ").

1. Vào `#/the/moi`: con trỏ nằm ở "Mặt trước". Nếu chưa có thư mục nào, hộp "Thư mục mới" tự mở: gõ `Kỳ 20261 > Mạch điện tử` rồi Enter. (Đã có thư mục thì chọn mục "＋ Thư mục mới…" ở cuối danh sách "Thư mục" và gõ như trên.) Ô "Thư mục" hiện đường dẫn đầy đủ.
2. Gõ mặt trước `Tần số cắt của mạch lọc RC`, Tab, gõ mặt sau `$f_c = \frac{1}{2\pi RC}$`: khoảng 0,15 giây sau khi ngừng gõ, khung "Xem trước" hiện công thức.
3. Thêm vào mặt sau `$\frac{1$`: chỗ lỗi hiện chữ đỏ, phần còn lại vẫn hiện. Gõ `<b>x</b>`: hiện nguyên chữ, không in đậm.
4. Chọn "2 chiều" ở dòng "Kiểu" (dùng được phím mũi tên trái/phải), rồi bấm "Chiều ngược" ở khung xem trước: mặt hỏi là công thức.
5. Ctrl+Enter: hiện "Đã lưu thẻ"; ba ô nội dung trống; thư mục, kiểu và tag giữ nguyên; con trỏ về "Mặt trước". Bấm giờ: tạo một thẻ có công thức mất dưới 30 giây. Bấm Ctrl+Enter khi ô trống: dưới ô hiện "Cần nhập mặt trước.".
6. Gõ dở vài chữ rồi bấm Esc (con trỏ đang ở trong ô): app hỏi "Bỏ thay đổi chưa lưu?" đúng một lần. "Ở lại" thì giữ nguyên chữ; "Bỏ thay đổi" thì về trang chính. Khi form trống, Esc về trang chính ngay, không hỏi.
7. Ctrl+M chèn `$ $` và bôi đen khoảng trắng ở giữa: gõ tiếp là ra `$x$` (công thức cần dính liền hai dấu `$`). Nút "Code" chèn khối ```` ```c ```` và đặt con trỏ ở dòng trống bên trong. Nút "Ảnh" còn mờ, sẽ làm ở Task 13.
8. Ô Tag: gõ `công thức` rồi dấu phẩy hoặc Enter thì thành thẻ tag; Backspace ở ô trống bỏ tag cuối; bấm dấu × trên tag cũng bỏ được. Lưu thẻ nhớ tag.
9. Sửa thẻ cũ: mở `#/the/<id>` (id lấy từ F12 → Application → IndexedDB → `notes`). Ô điền sẵn nội dung; sửa rồi Ctrl+Enter thì lưu và quay lại. Đổi "2 chiều" thành "Cơ bản" rồi lưu: app hỏi "Bỏ thẻ chiều ngược?"; Hủy thì không lưu gì.
10. Thu hẹp cửa sổ dưới khoảng 960 px: xem trước xuống dưới form, không tràn ngang. Thử cả chế độ sáng và tối.

## Task 13: dán, kéo-thả và chọn ảnh

Chạy `npm start`, mở `http://localhost:8080/#/the/moi`. (Chạy thêm `npm run test:browser`: dòng cuối "Đạt: 29, hỏng: 0".)

1. Win+Shift+S chụp một vùng bài giảng, bấm vào ô Mặt sau, Ctrl+V: trong ô hiện `![](media:...)` và khung xem trước hiện ảnh. Ảnh lớn được thu về cạnh dài tối đa 1600 px.
2. Copy vài ô trong Excel rồi dán vào Mặt trước: ra chữ, không ra ảnh.
3. Kéo một file `.png` từ File Explorer thả vào Mặt sau: ảnh được chèn. Ctrl+Enter để lưu, mở lại để sửa (`#/the/<id>`): ảnh vẫn hiện. Kéo một file `.txt` thả vào: không có gì xảy ra, trang không chuyển sang file đó; thả ra ngoài ô cũng vậy.
4. Bấm nút "Ảnh", chọn cùng lúc 2-3 file: ảnh chèn lần lượt theo thứ tự, mỗi ảnh ở chỗ con trỏ; trong lúc xử lý có dòng "Đang xử lý ảnh…". Chọn một file không phải ảnh (đổi đuôi `.txt` thành `.png`): báo lỗi đỏ "Không đọc được ảnh này." và các ảnh khác vẫn chèn.
5. Dán ảnh rồi bấm Esc: app hỏi "Bỏ thay đổi chưa lưu?" (chèn ảnh cũng tính là đã sửa). Ô Tag và ô Thư mục không nhận ảnh dán.
6. Mở hộp "＋ Thư mục mới…", gõ gì đó rồi Ctrl+Enter trong hộp: thẻ không bị lưu.
7. Mở F12 → Application → IndexedDB → `media`: mỗi ảnh một dòng, `mime` là `image/webp`; dán lại đúng ảnh cũ không tạo dòng mới.

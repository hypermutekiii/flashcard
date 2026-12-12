# Việc cần thử trên Edge, chặng 1

## Mốc 1: nền tảng và thử ghi vào Google Drive (Task 4-6)

### Task 4: trang app, nhãn môi trường, màu sáng/tối

1. `npm start`, mở `http://localhost:8080`: thanh "BẢN THỬ - localhost" ở trên cùng; tab ghi "[THỬ] Flashcard".
2. Mở `http://127.0.0.1:8080`: thanh ghi "BẢN THỬ - 127.0.0.1".
3. Cài đặt Windows → Cá nhân hóa → Màu → đổi giữa Sáng và Tối: trang đổi màu theo.

### Task 5: điều hướng, phím tắt, bảng trượt, một cửa sổ

1. `npm start`, mở `http://localhost:8080/#/cai-dat`, rồi `#/danh-sach`: thấy màn hình tạm có tiêu đề lớn và nút "‹ Trang chính" ở thanh trên. Cuộn xuống (thu nhỏ cửa sổ cho đủ dài): tiêu đề lớn thu vào thanh trên. Bấm Esc: quay về trang chính. Trang chính có danh sách lối đi tới các màn hình tạm.
2. Gõ địa chỉ lạ, ví dụ `#/abc`: thấy "Không có trang này" và liên kết "Về trang chính".
3. Mở tab thứ hai cùng địa chỉ: tab đó báo "App đang mở ở cửa sổ khác". Bấm "Dùng ở đây": tab đầu chuyển sang báo như vậy, tab thứ hai chạy bình thường.
4. Cài đặt Windows → Trợ năng → Hiệu ứng hình ảnh → tắt "Hiệu ứng hoạt ảnh": chuyển màn hình và bảng trượt không còn trượt/nảy (đổi ngay).
5. Phím tắt, bảng trượt và thông báo nhỏ chưa có nút nào gọi chúng ở bước này. Thử trong Console (F12) trên trang: `const d = await import('./js/ui/components/dialog.js'); d.confirmDialog({title:'Thử', message:'Xóa thẻ này?', danger:true})`. Bảng hiện giữa màn hình (hẹp thì sát đáy); Esc hoặc bấm nền mờ là hủy; đóng xong focus về chỗ cũ. Khi bảng đang mở, Esc không đưa về trang chính.

### Task 6: thử ghi file vào thư mục Google Drive

Trang tạm, chỉ để xem Edge có ghi được vào Google Drive không. Mở `http://localhost:8080/tools/thu-thu-muc.html` (sau khi `npm start`).

1. Bấm "Chọn thư mục", chọn một thư mục trong Google Drive (ổ `G:` nếu Drive đang để chế độ "Truyền trực tuyến"). Bấm "Ghi file thử", rồi "Đọc lại". Nhật ký không báo LỖI, có thời gian ghi và 80 ký tự đầu của file.
2. Mở drive.google.com: đã thấy thư mục `thu-ghi/` và các file `lan-...json`, `moi-nhat.json` chưa?
3. Tải lại trang, bấm "Kiểm tra quyền", rồi "Xin quyền" nếu có nút. Edge có hiện lựa chọn "Cho phép mỗi lần truy cập" không? Đóng hẳn Edge, mở lại, kiểm tra quyền lần nữa và ghi lại kết quả (granted hay prompt).
4. Nếu bước 1 lỗi: chuyển Google Drive sang chế độ "Phản chiếu tệp" rồi thử lại.
5. Thử xong thì xóa thư mục `thu-ghi/` trong Drive.

## Mốc 2: soạn, quản lý và ôn thẻ (Task 10-19)

### Task 10: lớp dữ liệu IndexedDB

Chạy `npm start`, mở `http://localhost:8080` (bản thử), rồi:

1. Bấm F12 → tab Application → IndexedDB → `flashcard-app`. Phải thấy version 1 và đủ 7 kho: `meta`, `decks`, `notes`, `cards`, `reviewLogs`, `media`, `local`.
2. Kho `meta` có hai dòng: `collection` (có `collectionId` dạng mã UUID và `createdAt`) và `settings` (có `theme: "auto"`, `newCardsPerDay: 20`...). Kho `local` có `deviceId` (mã UUID) và `backupState` (`dirty: false`).
3. Tải lại trang vài lần: `collectionId` và `deviceId` không đổi. Trang chính vẫn hiện bình thường.
4. Thử tab thứ hai (mở cùng địa chỉ): vẫn báo "App đang mở ở cửa sổ khác" như Task 5. Bấm "Dùng ở đây" rồi quay lại tab đầu: tab đầu báo cửa sổ khác, không báo lỗi gì khác.
5. Trong Application, bấm chuột phải `flashcard-app` → Delete database, rồi nhìn lại trang đang mở: hiện "Dữ liệu vừa bị thay đổi ở nơi khác. Hãy tải lại trang." kèm nút "Tải lại". Bấm nút: app tạo lại DB trống (đây là bản thử, không mất dữ liệu thật).
6. Chạy `npm run test:browser` (Edge không cửa sổ, cổng 8081, hồ sơ tạm): mọi dòng đều có dấu ✔, dòng cuối "Đạt: 21, hỏng: 0". Không được mở trang test ở cổng khác: nó từ chối chạy để khỏi xóa dữ liệu thật.

### Task 12: màn hình soạn thẻ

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

### Task 13: dán, kéo-thả và chọn ảnh

Chạy `npm start`, mở `http://localhost:8080/#/the/moi`. (Chạy thêm `npm run test:browser`: dòng cuối "Đạt: 29, hỏng: 0".)

1. Win+Shift+S chụp một vùng bài giảng, bấm vào ô Mặt sau, Ctrl+V: trong ô hiện `![](media:...)` và khung xem trước hiện ảnh. Ảnh lớn được thu về cạnh dài tối đa 1600 px.
2. Copy vài ô trong Excel rồi dán vào Mặt trước: ra chữ, không ra ảnh.
3. Kéo một file `.png` từ File Explorer thả vào Mặt sau: ảnh được chèn. Ctrl+Enter để lưu, mở lại để sửa (`#/the/<id>`): ảnh vẫn hiện. Kéo một file `.txt` thả vào: không có gì xảy ra, trang không chuyển sang file đó; thả ra ngoài ô cũng vậy.
4. Bấm nút "Ảnh", chọn cùng lúc 2-3 file: ảnh chèn lần lượt theo thứ tự, mỗi ảnh ở chỗ con trỏ; trong lúc xử lý có dòng "Đang xử lý ảnh…". Chọn một file không phải ảnh (đổi đuôi `.txt` thành `.png`): báo lỗi đỏ "Không đọc được ảnh này." và các ảnh khác vẫn chèn.
5. Dán ảnh rồi bấm Esc: app hỏi "Bỏ thay đổi chưa lưu?" (chèn ảnh cũng tính là đã sửa). Ô Tag và ô Thư mục không nhận ảnh dán.
6. Mở hộp "＋ Thư mục mới…", gõ gì đó rồi Ctrl+Enter trong hộp: thẻ không bị lưu.
7. Mở F12 → Application → IndexedDB → `media`: mỗi ảnh một dòng, `mime` là `image/webp`; dán lại đúng ảnh cũ không tạo dòng mới.

### Task 14: danh sách thẻ và quản lý thư mục

Chạy `npm start`, mở `http://localhost:8080/#/danh-sach` (hoặc ở trang chính bấm "Danh sách thẻ"). Cần có vài thẻ trong các thư mục khác nhau (tạo ở `#/the/moi`).

1. Chọn thư mục "Trường điện từ" ở cột trái. Bấm "Thư mục mới", gõ `Chương 10` rồi Enter, làm tiếp với `Chương 2`: "Chương 2" đứng trước "Chương 10". Tạo thêm `chương 2` cùng chỗ: hộp vẫn mở và báo "Đã có thư mục cùng tên ở đây." (Esc để hủy).
2. Bấm "Đổi tên" để đổi tên một thư mục. Bấm "Chuyển vào…" để chuyển nó vào thư mục khác (dùng mũi tên lên/xuống, Enter để chọn, Esc để hủy). Mở lại "Chuyển vào…": dòng của chính thư mục đó và các thư mục con của nó bị mờ, không chọn được, mũi tên nhảy qua chúng. Khi đang ở "Tất cả thư mục", ba nút "Đổi tên", "Chuyển vào…", "Xóa" bị mờ.
3. Gõ `truong dien tu` vào ô tìm: ra các thẻ có chữ "Trường điện từ" ở mặt trước, mặt sau, chú thích hoặc tag (danh sách cập nhật sau khoảng 0,15 giây). Bấm `/` từ bất cứ đâu trong màn hình (không đang gõ trong ô): con trỏ nhảy vào ô tìm. Esc trong ô thì xóa chữ; Esc lần nữa thoát khỏi ô; Esc lần ba về trang chính. Chọn một tag ở ô "Mọi tag": chỉ còn thẻ có tag đó. Dòng "… ghi chú · … thẻ" đổi theo.
4. Chọn một thư mục còn thẻ rồi bấm "Xóa": hộp hỏi nói rõ số thư mục con, ghi chú, thẻ (phần nào bằng 0 thì không nhắc) và "Lịch sử ôn vẫn được giữ."; "Hủy" hoặc Esc thì không mất gì. Xóa thư mục trống: xóa ngay, hiện "Đã xóa thư mục". Xóa xong màn hình về "Tất cả thư mục".
5. Bấm một dòng thẻ để sửa, đổi vài chữ, Ctrl+Enter lưu, quay lại danh sách (nút "Quay lại" của Edge hoặc Esc về trang chính rồi vào lại): chữ đang tìm và tag đang chọn vẫn còn. Dòng thẻ có nút "Chuyển thư mục" (chọn thư mục khác) và "Xóa" (thẻ 2 chiều hỏi "Xóa thẻ này (cả 2 chiều)?").
6. Sửa địa chỉ thành `#/danh-sach/abc` (id không có): hiện "Không tìm thấy thư mục này." và về "Tất cả thư mục"; nút Back của Edge không bị kẹt ở địa chỉ sai.
7. Thu hẹp cửa sổ dưới khoảng 800 px: cột thư mục biến mất, thay bằng nút hiện tên thư mục đang chọn; bấm nút đó mở bảng có cây thư mục và các nút quản lý. Thử cả chế độ sáng và tối.

### Task 18: màn hình ôn

Chạy `npm start`, mở `http://localhost:8080/#/the/moi`, tạo 3 thẻ (một thẻ "2 chiều"), rồi mở `http://localhost:8080/#/on-tap`. (Chạy thêm `npm test`: 166 đạt.)

1. Thanh trên cùng ghi "Đang học 0 · Ôn lại 0 · Mới 3": thẻ 2 chiều chỉ hiện chiều xuôi hôm nay (chiều ngược để hôm sau). Bấm Esc về trang chính; ôn một thư mục thì tên thư mục đứng đầu thanh.
2. Space (hoặc Enter) lật thẻ; dưới bốn nút ghi "1 phút", "6 phút", "10 phút" và khoảng 8 ngày (do bật xáo trộn nên có thể ra 6 đến 8 ngày). Rê chuột vào nút thì hiện chữ Again, Hard, Good, Easy.
3. Bấm 3 khi chưa lật: không có gì xảy ra, không có thông báo lỗi. Lật rồi giữ phím 3 thật lâu: chỉ một thẻ được chấm (mở F12 → Application → IndexedDB → `reviewLogs`: thêm đúng một dòng).
4. Chấm vài thẻ bằng phím 1-4 (hoặc bấm nút), rồi Ctrl+Z hai lần: hai thẻ cuối hiện lại theo thứ tự ngược, ở mặt hỏi; `reviewLogs` giảm đúng hai dòng. Ctrl+Z thêm lần nữa khi hết gì để hoàn tác: hiện "Không còn gì để hoàn tác".
5. Bấm E: bảng "Sửa thẻ" mở, trong lúc đó phím 1-4 và Space không chấm gì. Sửa mặt sau rồi Ctrl+Enter: bảng đóng, thẻ hiện lại ở mặt hỏi, lật ra thấy nội dung mới. Gõ dở rồi bấm Esc trong bảng: app hỏi "Bỏ thay đổi chưa lưu?"; "Ở lại" giữ bảng và chữ đã gõ. Trong bảng, đổi thư mục của thẻ rồi Ctrl+Enter, chấm thẻ đó: ở màn hình danh sách thẻ nó vẫn nằm trong thư mục mới. Đổi "2 chiều" thành "Cơ bản" khi đang ôn chiều xuôi rồi lưu: không bị lỗi, thẻ ngược biến khỏi phiên.
6. Chấm "Quên" một thẻ: khoảng 1 phút sau thẻ đó quay lại (nếu hết thẻ khác thì quay lại ngay, vì app cho ôn sớm trong 20 phút). Hết thẻ: hiện "Đã ôn N thẻ trong M phút" và nút "Về trang chính" (Enter). Nếu còn thẻ đang học chưa tới giờ: thêm dòng "Còn K thẻ đang học, tới giờ lúc HH:mm".
7. Mở lại `#/on-tap` khi hết thẻ: hiện "Không có thẻ nào cần ôn lúc này." Mở `#/on-tap/abc` (id không có): hiện "Không tìm thấy thư mục này." và địa chỉ đổi thành `#/on-tap`, nút Back của Edge không kẹt.
8. Thu hẹp cửa sổ dưới 520 px: nút quay lại chỉ còn mũi tên, tiêu đề không bị xuống dòng. Thử cả chế độ sáng và tối; bật "giảm chuyển động" của Windows thì thẻ đổi ngay, không trượt.
9. Chấm nhầm thẻ cuối phiên: ở màn tóm tắt bấm Ctrl+Z (hoặc nút mũi tên vòng ở thanh trên): thẻ hiện lại ở mặt hỏi, `reviewLogs` giảm một dòng; chấm lại thì tóm tắt hiện lại. Chưa chấm thẻ nào mà bấm Ctrl+Z: hiện "Không còn gì để hoàn tác".

### Task 19: màn hình chính

Chạy `npm start`, mở `http://localhost:8080/`. (Chạy thêm `npm test`: 166 đạt.)

1. Lần đầu mở (chưa có thẻ nào): thấy lời mời với hai nút "Tạo thẻ đầu tiên" và "Nhập CSV". Bấm Enter lúc này không đi đâu cả.
2. Tạo 2 thẻ ở 2 thư mục khác nhau (ví dụ "Trường điện từ" và "Tiếng Nhật"): khối "Hôm nay cần ôn" ghi số 2 thật lớn, dòng nhỏ "(2 mới)"; mỗi thư mục ghi số thẻ của nó, thư mục cha cộng cả thư mục con. Thư mục không có thẻ đến hạn thì để trống số.
3. Bấm một thư mục: hộp hỏi hiện hai lựa chọn "Ôn thư mục này" và "Xem thẻ" (và "Hủy"). Chọn "Ôn thư mục này": chỉ ôn thẻ của thư mục đó. Ôn hết mọi thẻ rồi về trang chính: ghi "Hôm nay xong rồi".
4. Thử các phím trên trang chính: Enter (bắt đầu ôn, chỉ khi còn thẻ), N (tạo thẻ), I (nhập CSV), D (danh sách thẻ), C (cài đặt). Mỗi phím có chữ gợi ý ngay cạnh nút. Đang gõ trong một ô chữ (ví dụ ô tìm ở danh sách thẻ) thì các phím chữ cái không có tác dụng. Tab tới một dòng thư mục rồi bấm Enter: hộp hỏi mở ra đúng một lần.
5. Để app mở qua 4 giờ sáng (hoặc đổi giờ Windows sang sau 4 giờ sáng hôm sau): số thẻ tự làm mới. Chuyển sang cửa sổ khác rồi quay lại cũng làm mới số ngay.
6. Thu hẹp cửa sổ dưới 960 px: các khối xếp thành một cột, không bị tràn ngang. Thử cả chế độ sáng và tối.

## Mốc 3: nhập, backup, cài app và phát hành (Task 22-30)

### Task 22: màn hình nhập CSV

Chạy `npm start` rồi mở `http://localhost:8080/#/nhap-csv`. (Chạy thêm `npm test` và `npm run test:browser`.)

1. Bấm "Chép mẫu lệnh cho AI", dán vào ChatGPT hoặc Claude cùng vài trang bài giảng. AI trả CSV: bấm nút chép của AI, dán vào app. Xem trước hiện công thức đúng.
2. Bấm giờ: từ lúc dán tới lúc bấm "Nhập" khoảng 50 thẻ mất dưới 1 phút.
3. Trong Excel, lưu một file kiểu "CSV (phân cách bằng dấu phẩy)" (không phải UTF-8), chọn file đó: app báo đúng câu về UTF-8. Lưu lại kiểu "CSV UTF-8": đọc đúng, kể cả khi Excel dùng dấu `;`.
4. Dán lại đúng CSV vừa nhập: mọi dòng hiện "Trùng" và được bỏ qua.
5. Nhập xong bấm "Hoàn tác lần nhập này": thẻ và thư mục mới tạo biến mất.

### Task 25: backup tự động vào thư mục Google Drive

Chạy `npm start` rồi mở `http://localhost:8080/#/cai-dat` bằng Edge. (Chạy thêm `npm test` và `npm run test:browser`.) Bản thử chỉ ghi vào `ban-thu\`, không bao giờ vào `ban-that\`.

1. Cài đặt → "Chọn thư mục…" → chọn một thư mục trong Google Drive (ví dụ `G:\My Drive\Flashcard`). Edge hỏi quyền: chọn "Cho phép mỗi lần truy cập". Trong thư mục xuất hiện `ban-thu\` có `thong-tin.json`, `moi-nhat.json`, `lich-su\`, `anh\`. **Không** có `ban-that\`.
2. Thử chọn nhầm thư mục `ban-thu`: app báo "Bạn đã chọn thư mục “ban-thu”. Hãy chọn thư mục cha chứa nó." và không lưu thư mục đó.
3. Tạo một thẻ, chờ 2 phút: dòng trạng thái ghi "Backup: vừa xong", `moi-nhat.json` có thẻ mới.
4. Đóng hẳn Edge, mở lại app: nếu Edge hỏi lại quyền thì trang chính có nút "Bấm để tiếp tục backup"; một cú bấm là xong.
5. Đổi tên thư mục backup trong File Explorer, bấm "Backup ngay": trạng thái vàng "Không tìm thấy thư mục backup". Đổi tên lại, bấm "Backup ngay": về bình thường.

### Task 26: xuất file backup và khôi phục

Chạy `npm start` rồi mở `http://localhost:8080/#/cai-dat` bằng Edge. (Chạy thêm `npm test` và `npm run test:browser`.) Nên tạo vài thẻ có ảnh trước khi thử.

1. Cài đặt → "Xuất backup (.json)": file `flashcard-backup-….json` về thư mục Tải xuống. Mở bằng Notepad: phần chữ đọc được nằm ở trên, ảnh (một chuỗi dài) nằm ở cuối.
2. Xóa vài thẻ, rồi Cài đặt → "Khôi phục…" → "Chọn file .json…" → chọn file vừa xuất: bảng tóm tắt hai cột "Trong backup" và "Hiện tại" hiện đúng số. Bấm "Khôi phục", đồng ý: về trang chính, thẻ quay lại, ảnh vẫn hiện.
3. Mở file xuất bằng Notepad, xóa một đoạn ở giữa, lưu, rồi chọn file đó để khôi phục: app hiện khung đỏ nói rõ lý do và câu "Dữ liệu hiện tại không bị đụng tới."; không có nút Khôi phục; thẻ hiện tại còn nguyên.
4. Khôi phục → "Một bản trong lịch sử": thấy các file ngày (mới nhất trước). Chọn một bản: có bảng tóm tắt.
5. Sau khi khôi phục từ thư mục backup, trong `ban-thu\lich-su\` có file `truoc-khoi-phuc-….json`. Khôi phục hai lần trong cùng một phút: file thứ hai có đuôi `-2`, file đầu không bị ghi chồng.
6. Khôi phục khi chưa chọn thư mục backup (mà app đang có thẻ): app tải file backup của dữ liệu hiện tại về thư mục Tải xuống, rồi hỏi "Đã thấy file trong thư mục Tải xuống chưa?" và nêu tên file. Bấm "Dừng lại": chưa thay gì, nút Khôi phục bấm lại được. Làm lại, bấm "Đã có file, tiếp tục": khôi phục.
7. Trên bản thử, "Từ bản thật (ban-that, chỉ đọc)": đọc được bản của bản thật. Backup của bản thật có hộp xác nhận bình thường; backup của bản thử (`ban-thu`) hiện khung đỏ và hỏi xác nhận thêm một lần. Sau khi khôi phục, thư mục `ban-that\` không đổi gì.
8. Xóa một file trong `ban-thu\anh\` rồi khôi phục "Bản mới nhất": tóm tắt có dòng vàng "… ảnh không tìm thấy trong thư mục anh/…"; vẫn khôi phục được, thẻ đó hiện [thiếu ảnh].

### Task 27: máy chính, thư mục của bộ dữ liệu khác, lần đầu mở bản thật

Thử ở Mốc 3, trên bản thật `https://hypermutekiii.github.io/flashcard/` (cài thành app trong Edge). Chạy thêm `npm test` và `npm run test:browser`.

1. Lần đầu mở bản thật: hiện bảng "Chào mừng đến với Flashcard" với nút "Chọn thư mục backup" và "Để sau", kèm câu nhắc chọn "Cho phép mỗi lần truy cập". Bấm "Để sau": dòng trạng thái đỏ "Chưa chọn thư mục backup". Đóng app, mở lại: bảng không hiện nữa. Vào Cài đặt chọn thư mục: trạng thái về bình thường.
2. Trên localhost (`npm start`), chọn đúng thư mục cha mà bản thật đang dùng: bản thử chỉ ghi vào `ban-thu\`, không đụng `ban-that\`. Bảng lần đầu không bao giờ hiện trên localhost.
3. Thư mục của bộ dữ liệu khác (ví dụ chọn thư mục backup của một bản app đã xóa dữ liệu rồi tạo lại): hiện hộp "Thư mục này chứa backup của một bộ dữ liệu khác" với số thẻ và ngày ghi cuối.
   - "Chọn thư mục khác": mở lại hộp chọn thư mục, chưa lưu gì.
   - "Khôi phục từ backup này": mở màn hình Khôi phục với "Bản mới nhất" của thư mục đó.
   - "Ghi đè": hỏi gõ `GHI ĐÈ`; nút Xác nhận chỉ bật khi gõ đúng. Sau khi xác nhận, `moi-nhat.json` cũ nằm trong `lich-su\truoc-ghi-de-….json`, `moi-nhat.json` mới là dữ liệu của máy này.
   - Hủy hay bấm ra ngoài ở bất kỳ bước nào: thư mục không được lưu và không có file nào bị ghi.
4. Máy mới, app còn trống, chọn thư mục đã có backup: hiện "Thư mục này đã có backup (… thẻ, lần cuối …). Khôi phục dữ liệu từ backup này?". Đồng ý: mở màn hình Khôi phục.
5. Dữ liệu đã chuyển sang máy khác: trên máy phụ, chọn thư mục mà máy chính đang ghi: hiện hộp "Dữ liệu đã chuyển sang máy khác", ghi rõ trong thư mục có bao nhiêu thẻ và lần ghi cuối.
   - Hủy: thư mục không được lưu, không có file nào bị ghi.
   - "Khôi phục từ backup này": mở màn hình Khôi phục với "Bản mới nhất" của máy chính.
   - "Dùng dữ liệu của máy này": backup ghi được. `moi-nhat.json` cũ (có thẻ mới của máy kia) nằm trong `lich-su\truoc-ghi-de-….json`, `moi-nhat.json` mới là dữ liệu của máy này. Bấm "Backup ngay" lần nữa: không có thêm file `truoc-ghi-de-…`.
   - Quay lại máy kia: dòng trạng thái báo "Dữ liệu đã chuyển sang máy khác" kèm nút "Dùng máy này làm máy chính…"; bấm vào ra đúng hộp trên.
6. Khi thư mục đang dùng bị một bộ dữ liệu khác ghi vào (ví dụ app ở trình duyệt khác cùng chọn thư mục đó và ghi đè), bấm "Backup ngay": dòng trạng thái vàng "Thư mục backup đang chứa dữ liệu khác" có nút "Xử lý…", bấm ra đúng hộp ba lựa chọn ở mục 3.

### Task 28: màn hình Cài đặt đầy đủ

Chạy `npm start` rồi mở `http://localhost:8080/#/cai-dat` bằng Edge. (Chạy thêm `npm test` và `npm run test:browser`.) Các nhóm theo thứ tự: Ôn tập, Giao diện, Backup, Lưu trữ, Nâng cao, Thông tin.

1. Đổi "Giao diện" sang Tối rồi Sáng: đổi màu ngay; tải lại trang không bị nháy màu sai.
2. Đặt "Thẻ mới mỗi ngày" là 5 (rời ô hoặc bấm Enter: hiện "Đã lưu"): trang chính chỉ còn tối đa 5 thẻ mới. Gõ `-1`: báo lỗi ngay dưới ô, không lưu (về trang chính vẫn là 5).
3. Mục "Nâng cao" đang thu gọn; mở ra (chuột hoặc Tab rồi Enter), gõ bước học `10 phút`: báo lỗi; gõ `1m, 10m`: lưu được. Thử thêm mức nhớ `1,5` (báo lỗi) và `0,92` (lưu được).
4. Mục "Thông tin" ghi phiên bản app, phiên bản dữ liệu 1, mã bộ dữ liệu (8 ký tự).
5. Mục "Lưu trữ" ghi "Đã bật" hoặc "Chưa bật…" (có nút "Xin lưu trữ bền vững" khi chưa bật).
6. Công tắc "Xáo trộn nhẹ ngày ôn": Tab tới công tắc, bấm Space hoặc Enter để gạt; tải lại trang vẫn giữ trạng thái.

### Task 29: cài thành app và chạy offline (PWA)

Chạy `npm start`. Trên localhost, app mặc định KHÔNG đăng ký service worker (để code mới luôn được nạp); muốn thử offline thì thêm `?sw=1`. (Chạy thêm `npm test` và `npm run test:browser`.)

1. Mở `http://localhost:8080/?sw=1`, bấm F12 → Application → Service workers: đã đăng ký và đang "activated". Mục Cache storage có `flashcard-1.0.0`.
2. Tắt máy chủ (Ctrl+C ở cửa sổ đang chạy `npm start`), tải lại trang: app vẫn mở, vẫn ôn được. Bật lại `npm start`.
3. Mở lại `http://localhost:8080/` (không có `?sw=1`), rồi tải lại thêm một lần nữa (lần đầu trang còn do service worker cũ phục vụ, gỡ xong thì từ lần sau mới hết): trong Application, service worker đã bị gỡ và cache `flashcard-1.0.0` đã bị xóa.
4. Tab trình duyệt có biểu tượng app (hai thẻ trắng trên nền xanh), không còn lỗi 404 favicon trong F12 → Console.
5. Trên bản thật (GitHub Pages) trong Edge: bấm biểu tượng "Cài đặt ứng dụng" ở thanh địa chỉ, hoặc menu ... → Ứng dụng → Cài đặt Flashcard. App mở ở cửa sổ riêng, có biểu tượng đúng. Tắt mạng (hoặc bật chế độ máy bay), mở lại app: vẫn dùng được.
6. Cập nhật phiên bản: khi có bản mới, ở màn hình chính hiện dòng "Có bản mới" kèm nút "Cập nhật". Dòng này không hiện khi đang ôn và app không tự tải lại. Bấm "Cập nhật": trang tải lại và chạy bản mới.

### Task 30: phát hành bằng `npm run phat-hanh`

Chỉ thử trên máy khi đã có repo GitHub (Mốc 3). Không bao giờ push tay.

1. Lần phát hành đầu: `git checkout main`, `git merge --ff-only chang-1`. Các lần sau cứ ở `main`.
2. Chạy `npm run phat-hanh` khi đang còn file sửa chưa commit: lệnh từ chối bằng một câu tiếng Việt, không đổi gì.
3. Commit hết, chạy lại: lệnh chạy cả `npm test` lẫn `npm run test:browser`, đạt hết mới báo "Đã phát hành phiên bản ..." kèm địa chỉ. (Một bộ hỏng thì lệnh dừng, ghi tên test hỏng, không đẩy gì lên.) `js/version.js` và `sw.js` cùng tăng số vá.
4. Chờ vài phút, có khi tới 10 phút, mở app đã cài ở màn hình chính: hiện "Có bản mới · Cập nhật". Bấm "Cập nhật": Cài đặt ghi số phiên bản mới.

### Đợt sửa cuối chặng 1: các chỗ nên thử lại

Chạy `npm start`, dùng bản localhost với vài thẻ thử. (Chạy thêm `npm test` và `npm run test:browser`.)

1. Soạn thẻ: dán một ảnh lớn rồi bấm Lưu ngay: thẻ lưu xong có đủ ảnh. Gõ dở một thẻ rồi đóng tab: Edge hỏi có muốn rời trang không.
2. Ôn tập: bấm sửa thẻ, sửa thử rồi Hủy, sau đó bấm Space: thẻ lật ra chứ không mở lại bảng sửa. Đang cuộn ở cuối một thẻ dài mà sang thẻ mới: thẻ mới hiện từ đầu.
3. Nhập CSV: dán nội dung rồi bấm Ctrl+Enter ngay: nhập đúng nội dung vừa dán. Một dòng có công thức viết sai (ví dụ `$\frac{1$`): phần xem trước cảnh báo dòng đó.
4. Khôi phục khi chưa chọn thư mục backup: làm theo bước 6 của Task 26.
5. Gõ `GHI ĐÈ` bằng bộ gõ đang dùng (Unikey, EVKey hoặc của Windows): nút Xác nhận bật.

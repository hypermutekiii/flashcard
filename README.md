# Flashcard

App flashcard ôn tập lặp lại ngắt quãng (thuật toán FSRS) cho riêng mình. Ôn công thức (gõ `$...$`), ảnh và code C ngắn, chạy offline hoàn toàn.

**Dùng thật:** https://hypermutekiii.github.io/flashcard/

Cài thành app trong Edge: mở địa chỉ trên, bấm biểu tượng "Cài đặt ứng dụng" ở thanh địa chỉ (hoặc menu `...` → Ứng dụng → Cài đặt Flashcard).

> Thẻ thật chỉ nằm ở bản GitHub Pages này. Bản `localhost` luôn hiện nhãn "BẢN THỬ" và chỉ để sửa app.

## Chạy trên máy để sửa app

Cần Node 26 và Edge.

- `npm start`: mở bản thử ở http://localhost:8080
- `npm test`: chạy test logic
- `npm run test:browser`: chạy test trong trình duyệt

Thiết kế nằm ở `docs/design.md`; thư viện bên thứ ba và giấy phép ở `lib/README.md`.

## Đưa bản mới lên

Chỉ dùng một lệnh, không push tay:

```
npm run phat-hanh
```

Lệnh chạy ở nhánh `main` và tự làm lần lượt:

1. kiểm tra repo đã sẵn sàng: đúng nhánh, không còn gì chưa commit, không có dữ liệu cá nhân hay chữ riêng tư;
2. tăng số phiên bản ở cả `js/version.js` và `sw.js` (không cần tự sửa);
3. chạy **cả hai bộ test**, `npm test` rồi `npm run test:browser`, mất khoảng 10 giây;
4. đạt hết mới commit "Phát hành phiên bản X.Y.Z" rồi push.

**Chỉ cần một bộ test hỏng là lệnh dừng hẳn:** không commit, không push, số phiên bản về như cũ, và mấy dòng cuối màn hình ghi rõ test nào hỏng. Ví dụ:

```
Có 1 test hỏng trong "npm run test:browser":
  ✖ xuất rồi khôi phục: dữ liệu y như trước: không bằng nhau (nhận 1, cần 2)
Chưa phát hành: không commit, không push, hai file phiên bản đã trả về số cũ.
```

Sửa lỗi, commit phần sửa, rồi chạy lại lệnh.

Lần phát hành đầu tiên, đưa `main` lên bằng nhánh chặng: `git checkout main`, rồi `git merge --ff-only chang-1`. Các lần sau cứ làm việc trên `main`.

Sau khi phát hành, đợi vài phút, có khi tới 10 phút. App đã cài sẽ hiện "Có bản mới · Cập nhật" ở màn hình chính (không bao giờ hiện lúc đang ôn).

Nếu lệnh dừng, nó nói rõ lý do và trả mọi thứ về như trước khi chạy:

- **"Đang ở nhánh ..., chưa phải nhánh main"**: gộp nhánh đó vào `main` trước (`git checkout main`, rồi `git merge --ff-only <tên nhánh>`) và chạy lại. Chỉ chuyển sang `main` mà không gộp thì bản phát hành sẽ thiếu những gì vừa làm ở nhánh kia.
- **"Còn thay đổi chưa commit"**: commit hoặc bỏ các thay đổi đó rồi chạy lại.
- **"File mới của app chưa được thêm vào git"**: trên máy app vẫn chạy, nhưng bản trên GitHub sẽ thiếu file. `git add` và commit các file được liệt kê rồi chạy lại.
- **"Chưa có remote origin"**: chạy `git remote add origin https://github.com/hypermutekiii/flashcard.git`.
- **"Repo có file có thể là dữ liệu cá nhân"**: có thẻ, ảnh, `.csv` hay file backup trong git. Lệnh ghi rõ từng file và nói nó "đang có trong repo" hay "chỉ nằm trong commit cũ chưa đẩy lên".
  - File chưa từng `git add` thì lệnh không báo gì; chỉ cần đừng thêm nó vào git.
  - File đã nằm trong một commit chưa đẩy lên (kể cả khi sau đó đã xóa, hoặc đã `git rm --cached`): **đừng tự sửa lịch sử git và đừng push**. Hãy nhờ Claude gỡ file khỏi các commit chưa đẩy.
- **"Repo có chữ riêng tư"**: một file, tên file hoặc message của commit có chữ nằm trong danh sách `tu-rieng-tu.local.txt`. Chữ "đang có trong repo" thì sửa file rồi commit; nhưng commit cũ vẫn còn chữ đó, nên cũng **đừng push**, hãy nhờ Claude gỡ khỏi các commit chưa đẩy.
- **"Chưa có danh sách chữ riêng tư"**: tạo file `tu-rieng-tu.local.txt` ở thư mục gốc, mỗi dòng một chữ không được lên GitHub (ví dụ tên trường, tên máy, đường dẫn thư mục cá nhân). Git bỏ qua file này nên máy mới phải tạo lại. Lệnh không đọc được chữ nằm trong ảnh.
- **"js/version.js ghi ... nhưng sw.js ghi ..."** hoặc **"Tìm thấy ... chỗ khai báo APP_VERSION"**: số phiên bản đã bị sửa tay. Sửa cho mỗi file có đúng một số và hai số bằng nhau.
- **"Có ... test hỏng trong ..."**: sửa lỗi ở các test được liệt kê.
- **"Không chạy được ..."**: bộ test chưa chạy được, lý do ghi ngay sau đó. Hay gặp nhất: cổng 8081 đang bận vì cửa sổ khác cũng đang chạy test, hoặc không tìm thấy Edge.
- **"Không commit được"** hoặc **"Không đọc được ... của git"**: lỗi từ git, lý do nằm trong ngoặc.
- **"Chưa đẩy lên được, máy đã trở lại như trước"**: chưa đăng nhập GitHub, mất mạng, hoặc trên GitHub có bản mới hơn (khi đó `git pull --ff-only`). Xử lý xong thì chạy lại.
- **"... không tự gỡ được commit vừa tạo"**: commit "Phát hành phiên bản ..." còn nằm trên máy, chưa lên GitHub. Không mất gì, nhưng hãy nhờ Claude xem `git log` trước khi chạy lại.

## Đổi máy

1. Trên máy cũ: vào Cài đặt, bấm "Backup ngay", chờ Google Drive đồng bộ xong.
2. Trên máy mới: cài Google Drive for desktop bằng tài khoản cá nhân, chờ đồng bộ xong.
3. Mở https://hypermutekiii.github.io/flashcard/ bằng Edge và cài thành app.
4. Chọn thư mục backup cũ. App nhận ra backup, hiện tóm tắt, bạn bấm "Khôi phục".
5. Từ đây máy mới là máy chính. Nếu máy cũ còn mở app, nó sẽ báo "Dữ liệu đã chuyển sang máy khác" và ngừng ghi backup.

Muốn quay lại dùng máy cũ: trên máy cũ chọn "Khôi phục từ backup này" để lấy thẻ mới nhất về, không phải "Dùng dữ liệu của máy này" (lựa chọn đó thay backup bằng thẻ cũ của máy cũ; bản của máy kia vẫn được giữ trong `lich-su\`).

## Cảnh báo để không mất thẻ

- Khi gỡ app khỏi Edge, **đừng** chọn xóa dữ liệu.
- **Đừng** bật tùy chọn "Xóa cookie và dữ liệu trang khi đóng Edge".
- Repo này công khai và không chứa thẻ, ảnh hay file backup. Đừng commit những thứ đó.

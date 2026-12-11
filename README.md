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

Lệnh chạy ở nhánh `main` và tự làm lần lượt: kiểm tra, tăng số phiên bản (ở cả `js/version.js` và `sw.js`), chạy `npm test`, commit "Phát hành phiên bản X.Y.Z", rồi push. Không cần tự sửa số phiên bản.

Lần phát hành đầu tiên, đưa `main` lên bằng nhánh chặng: `git checkout main`, rồi `git merge --ff-only chang-1`. Các lần sau cứ làm việc trên `main`.

Sau khi phát hành, đợi 1-2 phút. App đã cài sẽ hiện "Có bản mới · Cập nhật" ở màn hình chính (không bao giờ hiện lúc đang ôn).

Nếu lệnh từ chối, nó nói rõ lý do và không đổi gì:

- **"Đang ở nhánh ..., chưa phải nhánh main"**: chạy `git checkout main` rồi chạy lại.
- **"Còn thay đổi chưa commit"**: commit hoặc bỏ các thay đổi đó rồi chạy lại.
- **"Chưa có remote origin"**: chạy `git remote add origin https://github.com/hypermutekiii/flashcard.git`.
- **"Repo có file có thể là dữ liệu cá nhân"**: có thẻ, ảnh, `.csv` hay file backup trong git. Lệnh ghi rõ từng file và nói nó "đang có trong repo" hay "chỉ nằm trong commit cũ chưa đẩy lên".
  - File chưa từng `git add` thì lệnh không báo gì; chỉ cần đừng thêm nó vào git.
  - File đã nằm trong một commit chưa đẩy lên (kể cả khi sau đó đã xóa, hoặc đã `git rm --cached`): **đừng tự sửa lịch sử git và đừng push**. Hãy nhờ Claude gỡ file khỏi các commit chưa đẩy.
- **"js/version.js ghi ... nhưng sw.js ghi ..."**: hai số phiên bản lệch nhau, sửa cho bằng nhau.
- **"Test không qua"**: sửa lỗi test; hai file phiên bản đã tự trả về số cũ.
- **"Chưa đẩy lên được, máy đã trở lại như trước"**: chưa đăng nhập GitHub, mất mạng, hoặc trên GitHub có bản mới hơn (khi đó `git pull --ff-only`). Xử lý xong thì chạy lại.

## Đổi máy

1. Trên máy cũ: vào Cài đặt, bấm "Backup ngay", chờ Google Drive đồng bộ xong.
2. Trên máy mới: cài Google Drive for desktop bằng tài khoản cá nhân, chờ đồng bộ xong.
3. Mở https://hypermutekiii.github.io/flashcard/ bằng Edge và cài thành app.
4. Chọn thư mục backup cũ. App nhận ra backup, hiện tóm tắt, bạn bấm "Khôi phục".
5. Từ đây máy mới là máy chính. Nếu máy cũ còn mở app, nó sẽ báo "Dữ liệu đã chuyển sang máy khác" và ngừng ghi backup.

## Cảnh báo để không mất thẻ

- Khi gỡ app khỏi Edge, **đừng** chọn xóa dữ liệu.
- **Đừng** bật tùy chọn "Xóa cookie và dữ liệu trang khi đóng Edge".
- Repo này công khai và không chứa thẻ, ảnh hay file backup. Đừng commit những thứ đó.

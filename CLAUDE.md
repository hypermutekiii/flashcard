# CLAUDE.md

App flashcard ôn tập lặp lại ngắt quãng (FSRS) cho riêng chủ dự án, dùng mỗi ngày trong nhiều năm, kể cả sau khi ra trường.

**Đọc `docs/design.md` trước khi lập kế hoạch hay viết code.** Mọi quyết định thiết kế nằm ở đó. Muốn đổi quyết định nào thì sửa tài liệu đó trước, rồi mới sửa code.

## Về người dùng

- Người dùng là sinh viên, mới học lập trình. Thông tin riêng (và đường dẫn trên máy) nằm ở `CLAUDE.local.md`, git bỏ qua: **không bao giờ chép sang file khác trong repo, message commit hay ảnh chụp.**
- Muốn học cách dùng Claude Code qua dự án này, nên: **giải thích bằng tiếng Việt, đơn giản**; nói rõ đang làm gì và vì sao.
- Khi cần hỏi: hỏi **từng câu một**.
- Thiết bị chính: Windows 11 + Edge. Điện thoại là phụ, để sau.
- GitHub: `hypermutekiii`. Git đã cài sẵn (global): tên `miyamoto_musashi`, email noreply của GitHub.

## App làm gì (chi tiết ở `docs/design.md`)

- Ôn mọi môn: công thức (KaTeX offline, gõ `$...$`), ảnh (sơ đồ mạch, đồ thị, ảnh chụp sách), code C ngắn. Tiếng Nhật (furigana, phát âm) ở Bản 2.
- Thư mục lồng nhau (ví dụ "Kỳ 20261 > Trường điện từ"), tag, lưu trữ môn cũ (ẩn và ngừng ôn, mở lại được).
- Mô hình dữ liệu: **ghi chú (`note`) chứa nội dung, thẻ (`card`) chứa lịch ôn**; mỗi kiểu thẻ là một file trong `js/card-types/`.
- Bản 1 chia 3 chặng (mục 2 và 15 của design.md); Bản 2 làm sau.

## Quy tắc kỹ thuật (bắt buộc)

- HTML, CSS, JavaScript thuần, ES modules (`import`/`export`). Không framework, không bước build.
- Chạy offline hoàn toàn, không CDN. Thư viện: chép bản build sẵn vào `lib/`, ghi nguồn, phiên bản, license trong `lib/README.md`.
- Không import theo tên gói; mọi import là đường dẫn tương đối.
- `js/core/` và `js/card-types/` là logic thuần (không DOM, không IndexedDB) và phải có test chạy bằng `node --test`.
- Phát triển: `npm start` → `http://localhost:8080` (cổng cố định). Test: `npm test` (logic) và `npm run test:browser` (trong Edge, cổng 8081).
- Dùng thật: GitHub Pages `https://hypermutekiii.github.io/flashcard/`, cài thành app (PWA) trong Edge. **Thẻ thật chỉ nằm ở bản này.**
- **Mỗi lần chủ dự án bảo "đẩy lên GitHub": luôn dùng `npm run phat-hanh`, không push tay.** Lệnh này tự tăng số phiên bản (cả `js/version.js` và `sw.js`), chạy **cả** `npm test` và `npm run test:browser`, rồi mới commit và push (design.md mục 6.6). Một bộ test hỏng là lệnh dừng hẳn, không commit, không push, và ghi rõ test nào hỏng: sửa lỗi rồi chạy lại, không tìm cách đi vòng.
- Bản localhost luôn hiện nhãn "BẢN THỬ - localhost".

## Dữ liệu: không bao giờ được làm mất

- IndexedDB tên `flashcard-app`, có `SCHEMA_VERSION`. Mỗi khi đổi hình dạng dữ liệu (kể cả thêm kiểu thẻ): tăng `SCHEMA_VERSION`, viết bước nâng cấp dạng hàm thuần, thêm file backup mẫu vào `tests/fixtures/`, viết test.
- Không bao giờ sửa hay xóa bước nâng cấp đã phát hành, đổi `id` của kiểu thẻ, hay đổi tên kho.
- Backup tự động vào thư mục Google Drive: bản thật ghi `ban-that/`, bản thử ghi `ban-thu/`. **Bản thử không bao giờ ghi vào `ban-that/`.**
- Khôi phục: kiểm tra file trước, hiện tóm tắt để xác nhận. File hỏng hoặc sai định dạng thì từ chối và không đụng tới dữ liệu đang có.
- Không bao giờ commit thẻ, ảnh, file backup hay thông tin riêng về người dùng vào repo (repo công khai). `npm run phat-hanh` chặn các chữ trong `tu-rieng-tu.local.txt`.
- App không bao giờ tự tải lại khi người dùng đang ôn.

## Cách viết code

- Chia nhiều file nhỏ theo chức năng. Đặt tên rõ ràng: `deck`, `note`, `card`, `reviewLog`, `media`.
- Chú thích tiếng Việt ở chỗ quan trọng: vì sao làm vậy, quy tắc nào đang được giữ.
- Logic thuần (FSRS, đọc CSV, chuyển đổi dữ liệu, backup) thì viết test trước.
- Người dùng tự test giao diện bằng Edge: sau mỗi bước, ghi rõ các bước cần thử.

## Giao diện

- Dùng skill `taste-skill:design-taste-frontend`, nhưng **chỉ phần nguyên tắc chung**: một hệ thống khoảng cách, chữ và màu; chữ đọc từ 16 px; độ tương phản; hiệu ứng nhỏ khi rê chuột và bấm; tôn trọng "giảm chuyển động"; chữ viết thật, rõ ràng. **Bỏ** phần dành cho trang giới thiệu công ty: hero, mỗi màn hình một mục, ảnh lớn, moment, shader, gate. Chi tiết ở mục 13 của design.md.
- Phong cách iOS theo tinh thần Apple HIG, có chế độ sáng và tối ngay từ chặng 1 (mục 13.2). Font Inter, biểu tượng Phosphor, chép vào `lib/`. **Không dùng font SF Pro và biểu tượng SF Symbols** (giấy phép Apple). Hiệu ứng kính chỉ ở thanh điều hướng và bảng nổi, không bao giờ nằm sau nội dung thẻ.
- Giao diện phải đẹp, có cá tính, không giống template. Bàn phím trước, chuột sau.

## Skill và git

- **Không dùng skill caveman** trong dự án này.
- Commit git sau mỗi bước hoàn thành, **message bằng tiếng Việt**.
- **Sau mỗi task xong** (đã qua review): cập nhật `docs/tien-do.md` (task vừa xong, quyết định mới tự đưa ra, lỗi còn tồn đọng, bước tiếp theo) rồi commit.
- Bắt đầu phiên mới: đọc `docs/tien-do.md` để biết đang ở đâu và đang làm theo quy trình nào.

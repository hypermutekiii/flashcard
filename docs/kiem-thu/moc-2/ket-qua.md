# Mốc 2: kết quả tự thử bằng Playwright (11/12/2026)

Claude tự thử trên `http://localhost:8080` (bản thử, hồ sơ trình duyệt tạm, không có dữ liệu thật), bằng Playwright điều khiển Edge không cửa sổ. Sáng/tối và "giảm chuyển động" được giả lập thay cho cài đặt Windows. Script: `moc2.mjs`; kết quả chi tiết: `ket-qua.json`.

Chủ dự án đã tự thử tay hai mục mà Playwright chỉ giả lập được: dán ảnh chụp bằng Win+Shift+S (**được**) và kéo ảnh từ File Explorer (**được**).

| Mục | Kết quả |
|---|---|
| 1. Trang chính lúc chưa có thẻ: "Tạo thẻ đầu tiên" và "Nhập CSV"; Enter không đi đâu | Đạt |
| 2. N, thư mục `Kỳ 20261 > Mạch điện tử`, mặt sau có công thức, xem trước hiện công thức (~0,2 giây), Ctrl+Enter lưu | **Lỗi lần đầu**, đã sửa, thử lại đạt (xem dưới) |
| 3. Dán ảnh vào Mặt sau (giả lập sự kiện dán có file PNG): chèn `![](media:…)`, xem trước hiện ảnh | Đạt |
| 4. Thẻ "2 chiều" (chọn bằng mũi tên); Ctrl+M chèn `$ $` và bôi đen khoảng giữa, gõ tiếp ra `$U = IR$`; xem trước chiều ngược | Đạt |
| 5. Trang chính: tổng 4 (4 mới); Kỳ 20261 = 4, Mạch điện tử = 3, Trường điện từ = 1; thẻ 2 chiều chỉ tính 1 | Đạt |
| 5b. Nội dung đã lưu đúng từng chữ đã gõ (mục mới, thêm sau khi tìm ra lỗi ở mục 2) | Đạt |
| 6. D, gõ `mach dien` ra thẻ "Định luật Ohm cho một đoạn mạch điện"; `/` đưa con trỏ vào ô tìm; Esc xóa chữ, Esc rời ô, Esc về trang chính | Đạt |
| 7. Enter để ôn; thanh trên "Đang học 0 · Ôn lại 0 · Mới 4"; bấm 3 khi chưa lật không làm gì; Space lật; 1–4 chấm | Đạt |
| 7b. Thẻ 2 chiều chỉ hiện chiều xuôi (cả phiên gặp đúng 4 mặt hỏi) | Đạt |
| 8. Ctrl+Z hai lần: hai thẻ cuối hiện lại theo thứ tự ngược, ở mặt hỏi; `reviewLogs` giảm 2 | Đạt |
| 9. E khi đang ôn: sửa mặt sau, Ctrl+Enter thì thẻ hiện nội dung mới; gõ dở rồi Esc thì hỏi đúng một lần, "Ở lại" giữ chữ | Đạt |
| 10. Chấm 4 tới hết: "Đã ôn 4 thẻ trong 1 phút"; ở tóm tắt Ctrl+Z vẫn hoàn tác, chấm lại thì tóm tắt hiện lại | Đạt |
| 11. Trang chính hiện "Hôm nay xong rồi", các thư mục không còn số | Đạt |
| 12. Cửa sổ 390 px không tràn ngang (trang chính, soạn thẻ, ôn); thanh ôn một dòng, nút quay lại chỉ còn mũi tên; giảm chuyển động: thẻ và bảng không trượt | Đạt |
| 13. Thông báo nhỏ không đè thanh nút chấm; xem trước trong bảng Sửa thẻ thẳng hàng với form (mục mới, thêm sau khi xem ảnh) | **Lỗi lần đầu**, đã sửa, thử lại đạt |

## Lỗi tìm thấy và đã sửa

1. **Mất chữ khi gõ ngay sau khi đóng hộp thoại** (commit "Sửa lỗi mất chữ khi gõ ngay sau khi đóng hộp thoại").
   Gõ đường dẫn ở hộp "Thư mục mới", Enter, rồi gõ mặt trước: thẻ lưu thành "ần số cắt…". Phím chữ không dấu không vào ô.
   Nguyên nhân: Chromium đóng hộp thoại thì trả focus về ô cũ nhưng không đưa con trỏ gõ của trang về ô đó, và còn đưa con trỏ của ô về đầu ô. Lỗi này xảy ra sau mọi hộp thoại, không riêng hộp "Thư mục mới".
   Cách sửa: đọc vị trí con trỏ của ô trước khi đóng hộp, rồi đặt lại sau khi đóng. Có 3 test trình duyệt mới (`tests/browser/dialog.browser.js`).
2. **Thông báo nhỏ đè lên bốn nút chấm** (commit "Thông báo nhỏ ở màn ôn nổi lên trên thanh nút chấm").
   Ví dụ "Đã lưu thẻ" sau khi sửa thẻ: bấm chuột vào nút chấm thì trúng thông báo. Giờ thông báo nổi lên trên thanh nút.
3. **Khung xem trước trong bảng "Sửa thẻ" bị đẩy xuống khoảng 90 px** (commit "Khung xem trước trong bảng Sửa thẻ thẳng hàng với form"). Giờ thẳng hàng với form.

## Ghi chú (không phải lỗi)

- "Tạo thẻ có công thức dưới 30 giây" là thời gian người gõ. Máy gõ mất 1,7 giây; phần của app (xem trước ~0,2 giây, lưu tức thì) không làm chậm.
- Script gõ quá nhanh (lưu chỉ ~40 ms sau khi đóng hộp "Thư mục mới", lúc thư mục chưa ghi xong) thì app báo "Hãy chọn thư mục trước khi lưu." và giữ nguyên chữ. Người gõ tay không nhanh vậy được.
- Phân số viết trong `$...$` (công thức nằm trong dòng) hiện nhỏ, ví dụ `$f_c = \frac{1}{2\pi RC}$` trong ảnh `08`. Muốn to hơn thì viết `$$...$$` (công thức đứng riêng một dòng). Chủ dự án xem ảnh rồi quyết.
  - **Đã sửa sau Mốc 2** (theo quyết định của chủ dự án, design.md mục 9.3): ô chỉ có đúng một công thức `$...$` thì hiện như `$$...$$` (căn giữa, phân số cỡ đủ); công thức trong dòng giữ cỡ mặc định của KaTeX (1,21 lần chữ). Ảnh `08` đã chụp lại; ảnh `08b` cho thấy công thức nằm giữa câu và chú thích chỉ có một công thức. Script chụp: `chup-lai-08.mjs`.
- Trình duyệt vẫn báo thiếu `favicon.ico` (biểu tượng tab). Task 29 sẽ thêm.

## Ảnh chụp

Mỗi ảnh có hai bản: `-sang.png` (chế độ sáng) và `-toi.png` (chế độ tối). Cửa sổ 1280×800, trừ nhóm `12-hep-…` (390 px).

- `01-trang-chinh-chua-co-the`: trang chính lúc chưa có thẻ
- `02-soan-the-cong-thuc`: soạn thẻ, mặt sau là công thức
- `03-soan-the-anh`: soạn thẻ, đã dán sơ đồ mạch
- `04-soan-the-2-chieu`: thẻ 2 chiều, xem trước chiều ngược
- `05-trang-chinh`: trang chính có 4 thẻ cần ôn, cây thư mục
- `06-danh-sach-tim`: danh sách thẻ, tìm "mach dien"
- `07-on-tap-mat-hoi`, `08-on-tap-mat-dap`: màn ôn, trước và sau khi lật (`08` chụp lại sau khi sửa cỡ công thức)
- `08b-on-tap-cong-thuc-trong-dong`: mặt đáp có công thức nằm giữa câu, chú thích chỉ có một công thức (chụp sau khi sửa)
- `09-on-tap-sua-the`: bảng "Sửa thẻ" khi đang ôn
- `09b-on-tap-sau-khi-sua`: thẻ sau khi sửa, thông báo "Đã lưu thẻ" nằm trên thanh nút
- `10-on-tap-tom-tat`: màn tóm tắt cuối phiên
- `11-trang-chinh-xong`: "Hôm nay xong rồi"
- `12-hep-trang-chinh`, `12-hep-soan-the`, `12-hep-on-tap-mat-hoi`, `12-hep-on-tap-mat-dap`, `12-hep-on-tap-sua-the`: cửa sổ hẹp 390 px

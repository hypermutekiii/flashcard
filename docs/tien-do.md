# Tiến độ chặng 1

Cập nhật: 12/12/2026, đang ở đợt sửa cuối sau review toàn nhánh (tạm dừng vì sắp hết lượt). File này dành cho chủ dự án và cho phiên Claude kế tiếp. **Đầu phiên mới: đọc file này, rồi `docs/design.md`, rồi `docs/plan-chang-1.md` (chỉ phần task đang làm).**

## 1. Đang ở đâu

- Nhánh `chang-1` (tách từ `main` ở `55c4864`). Chưa push gì lên GitHub. Theo kế hoạch, chỉ push ở Mốc 3.
- Task 1–30 của `docs/plan-chang-1.md` đã xong, qua review. **Mốc 2 đã thử xong** (Playwright, 15/15 mục đạt sau khi sửa 3 lỗi; kết quả ở `docs/kiem-thu/moc-2/ket-qua.md`).
- Test: `npm test` 254 đạt, `npm run test:browser` 82 đạt (cả hai ở `fcb7943`).
- **Sửa cỡ công thức (yêu cầu sau Mốc 2): đã làm xong** ở `6b446df`. Ô chỉ có một công thức `$...$` hiện như `$$...$$` (`render.js`, có test). Mẫu lệnh AI đã đổi: `$$` cho công thức đứng riêng, `$` cho công thức giữa câu. Ảnh 08 đã chụp lại, có thêm 08b (`27100f2`). Công thức trong dòng giữ cỡ của KaTeX (F51). Chủ dự án xem ảnh 08b để quyết có cần phóng thêm không.
- Máy chủ cổng 8080: Claude tự bật để thử Mốc 2 và chụp lại ảnh 08, rồi đã tắt. Nó trả `Cache-Control: no-store` nên luôn phục vụ code mới nhất.

## 2. Bước tiếp theo

Review toàn nhánh đã xong (kết luận: gộp được sau khi sửa). Đợt sửa cuối bắt đầu từ `04401c9` (design.md sửa trước).

**4 lỗi quan trọng: code đã sửa và commit cả 4, chưa review lại, chưa diễn tập lại.**

| Lỗi | Trạng thái | Commit |
|---|---|---|
| C1. Backup ghi đè bản mới nhất của máy khác mà không giữ bản sao | đã sửa | `76d23d3` |
| I1. Dán ảnh rồi Ctrl+Enter ngay thì thẻ mất ảnh | đã sửa | `262580b` |
| I3. Đóng cửa sổ lúc đang gõ dở thì mất chữ, không hỏi | đã sửa | `262580b` |
| I2. Service worker có thể lưu trộn hai phiên bản | đã sửa | `7b7684a` |

<!-- LOI-NHO -->
**Khoảng 20 lỗi nhỏ (phần B của `final-fix-brief.md`): đang làm.** Nhóm nào xong thì có commit riêng sau `7b7684a` (xem `git log 7b7684a..HEAD`); nhóm chưa có commit là chưa xong.
<!-- /LOI-NHO -->

**Các bước còn lại, theo đúng thứ tự:**

1. Làm nốt lỗi nhỏ còn dở (nếu có) theo phần B của `.superpowers/sdd/plan-chang-1/final-fix-brief.md`, rồi chạy cả `npm test` và `npm run test:browser`.
2. **Review lại đúng một lượt**, phạm vi `0c5946f..HEAD` (gồm cả lệnh `phat-hanh` và đợt sửa này). Danh sách lỗi: `final-review.md` cùng thư mục. Không có đợt sửa thứ hai.
3. **Diễn tập toàn bộ** trên GitHub Pages giả: dựng lại bằng `chuan-bi.sh`, rồi chạy `dien-tap.mjs` (24 mục), `dien-tap-2.mjs` (5 mục), `dien-tap-3.mjs` (5 mục, đúng 4 lỗi trên; trên code cũ cả 5 đều báo lỗi). Các file này nằm ở thư mục nháp `scratchpad/moc3`, có thể bị Windows dọn mất; khi đó phải viết lại.
4. **Dừng ở Mốc 3** cho chủ dự án thử (bước 1–6 trong kế hoạch).
5. **Đưa lên GitHub** bằng `npm run phat-hanh` (bản đầu là `1.0.1`), sau khi chủ dự án tạo repo. Trước khi đẩy, báo cho họ biết những gì thành công khai: trường, ngành, năm học trong CLAUDE.md và design.md; đường dẫn máy có mã tài khoản trong các commit cũ của file này.

Ghi chú cho Mốc 3:
   - Ở Mốc 3, chủ dự án thử tay Task 25 với thư mục Google Drive thật (5 bước ở `docs/kiem-thu/chang-1.md`). Lịch chạy backup (2 phút sau thay đổi, khi ẩn app, lúc mở app) chưa có test tự động, chỉ thử tay. Xem mục 5.4 (ghi chú cho từng task sau).
   - Cách thử Mốc 2 (để làm lại ở Mốc 3 nếu cần): script `docs/kiem-thu/moc-2/moc2.mjs` (cả danh sách) và `chup-lai-08.mjs` (chỉ ảnh 08, 08b). Playwright 1.66 nằm trong npx cache (đường dẫn: `CLAUDE.local.md`); nạp bằng `createRequire`, rồi `chromium.launch({ channel: 'msedge', headless: true })`.

## 3. Đã xong

| Task | Nội dung | Commit |
|---|---|---|
| 1 | Máy chủ localhost 8080, npm, .gitignore | `e3ecb12` |
| 2 | 3 mẫu giao diện; chủ dự án chọn **mẫu A "iOS cổ điển"** | `63f98b3`, `55c4864` |
| — | Không ghi chồng file `truoc-…` (sửa design 9.7 trước) | `5f38738` |
| 3 | Thư viện vào `lib/` | `3986ac5` |
| 4 | Trang app, nhãn môi trường, sáng/tối, token | `5e44bd1` |
| 5 | Router, phím tắt, biểu tượng, bảng trượt, khóa một cửa sổ | `2347d2f`, `443c9d5` |
| 6 | Trang thử ghi Google Drive | `8588d18` |
| Mốc 1 | Tự thử bằng Playwright 13/13 đạt; ảnh ở `docs/kiem-thu/moc-1/` | `71a297c` |
| 7 | Schema v1, bước nâng cấp, backup mẫu v1 | `b3c3dc0` |
| 8 | Chữ tiếng Việt, cây thư mục | `0adb6bd` |
| 9 | Hai kiểu thẻ, sinh thẻ từ ghi chú | `4076d98` |
| 10 | Lớp dữ liệu IndexedDB, test trong Edge | `a2646a7`, `04db2a9` |
| — | Kết quả thử Google Drive ghi vào design.md mục 16 | `2a0bc3f`, `46b6fac` |
| 11 | Markdown, KaTeX, code C, quy tắc ảnh | `d0781ca` |
| 12 | Màn hình soạn thẻ có xem trước | `d510781` |
| 13 | Dán, kéo-thả, chọn ảnh | `98bb81b`, `6a6d774` |
| 14 | Danh sách thẻ, quản lý thư mục | `4a78a9a` |
| 15 | Bộ xếp lịch FSRS, ngày học bắt đầu 04:00 | `ef8a125` |
| 16 | Hàng đợi hôm nay | `923e52e`, `22867fb` |
| 17 | Phiên ôn có hoàn tác (+ sửa lớp dữ liệu F42) | `01c59b9`, `6e83f80` |
| 18 | Màn hình ôn | `70ecaaa`, `2353d0e` |
| 19 | Màn hình chính | `e2e5921`, `77665a1` |
| Mốc 2 | Tự thử bằng Playwright 15/15 đạt sau khi sửa 3 lỗi; chủ dự án tự thử dán ảnh Win+Shift+S và kéo ảnh từ File Explorer: được. Ảnh ở `docs/kiem-thu/moc-2/` | `6744796`, `5522d90`, `6f0c87e` |
| 20 | Đọc và ghi CSV (`js/core/csv.js`) | `8dcf8c7`, `385e1ec` |
| 21 | CSV thành ghi chú, tìm trùng, mẫu lệnh cho AI (`csv-import.js`, `ai-prompt.js`, `docs/mau-lenh-ai.md`) | `63bf5d1` |
| — | Chủ dự án xem ảnh 08, quyết: ô chỉ có một công thức `$...$` thì hiện như `$$...$$`; mẫu lệnh AI dùng `$$` cho công thức đứng riêng (design.md 9.3, Phụ lục A). Chụp lại ảnh 08, thêm 08b | `6b446df` |
| 22 | Màn hình nhập CSV: xem trước, nhập trong một giao dịch, hoàn tác (`js/data/import.js`, `js/ui/screens/import.js`) | `ab7941a` |
| 23 | Định dạng file backup: tạo, kiểm tra, tóm tắt (`js/core/backup-format.js`). Sửa 1 vòng: giá trị `null` bị từ chối rõ ràng; ảnh không có dữ liệu chỉ cảnh báo (design 9.7 sửa trước) | `6f5fa1b`, `34a9aa6`, `609d04f` |
| 24 | Quy tắc backup (`js/core/backup-policy.js`): chặn ghi sai môi trường, máy chính, tên file, dọn lịch sử, trạng thái; thêm `uniqueFileName` (F11). Review opus đạt ngay, không lỗi nặng | `acc2c63` |
| 25 | Backup tự động vào thư mục Google Drive (`js/data/backup.js`, `backup-folder.js`, `dump.js`, dòng trạng thái, phần Backup của Cài đặt). Sửa 1 vòng: file 0 byte do lần ghi bị ngắt coi như chưa có; `thong-tin.json` rỗng hoặc hỏng thì xem `moi-nhat.json` (design 9.7 sửa trước) | `80dabbf`, `5367439`, `3777376`, `3e78928` |
| 26 | Xuất file backup (.json) và màn hình khôi phục có kiểm tra trước (`js/data/restore.js`, `js/ui/screens/restore.js`): một giao dịch, lưu dữ liệu hiện tại trước khi khôi phục. Sửa 1 vòng: danh sách lịch sử xếp mới nhất trước (`sortHistoryNames`) | `f751b5e`, `27c8db8`, `9bfefb5` |
| 27 | Máy chính, thư mục của bộ dữ liệu khác (3 lựa chọn, "Ghi đè" phải gõ `GHI ĐÈ`), bảng lần đầu mở bản thật (`js/ui/components/first-run.js`). Sửa 1 vòng: quyền ghi đè gắn với đúng mã bộ dữ liệu đã đồng ý, đổi thư mục thì mất (design quyết định 20 sửa trước) | `bd933a3`, `d74bbee`, `1dd5a3d` |
| 28 | Màn hình Cài đặt đầy đủ: Ôn tập, Giao diện, Backup, Lưu trữ bền vững, Nâng cao (thu gọn), Thông tin; kiểm tra cài đặt trước khi lưu (`validateSettings`, `parseSteps` trong `js/core/schema.js`); nút nào lỗi cũng báo bằng thông báo nhỏ. Sửa 1 vòng: không đọc được cài đặt thì màn vẫn mở, ẩn các mục cài đặt và không cho lưu | `015b244`, `329ea76` |
| 29 | Cài thành app và chạy offline: `sw.js` (lưu sẵn từng file, lấy từ bộ nhớ đệm trước), `manifest.webmanifest`, 3 icon tự vẽ bằng `tools/make-icons.mjs`, `js/ui/sw-register.js`, thông báo "Có bản mới · Cập nhật" ở trang chính. Review opus đạt ngay, không lỗi nặng | `bdb8523` |
| — | Chủ dự án yêu cầu: không phải tự nhớ tăng số phiên bản. Sửa design.md 6.6 và CLAUDE.md: đưa lên GitHub chỉ bằng `npm run phat-hanh` | `bba6e9a` |
| 30 | `README.md`, `.nojekyll`, gộp `docs/kiem-thu/chang-1.md` theo 3 mốc; lệnh `npm run phat-hanh` (`tools/phat-hanh.mjs`, hàm thuần ở `tools/phat-hanh-core.mjs`): kiểm nhánh `main`, cây sạch, remote, dữ liệu cá nhân; tăng số vá ở cả hai file; `npm test`; commit; push; push lỗi thì gỡ commit. Sửa 1 vòng: đọc đúng tên file có dấu tiếng Việt, kiểm cả các commit sắp đẩy lên (design 6.6 sửa trước) | `0ea7821`, `b21004d`, `4113231`, `397451c` |
| — | Chủ dự án yêu cầu: `npm run phat-hanh` chạy **cả** `npm test` và `npm run test:browser`; một bộ hỏng là dừng hẳn (không commit, không push, hai file phiên bản về số cũ) và kể rõ tên test hỏng (`tools/test-output.mjs`, có test). Tính là hỏng cả khi bộ test không chạy được hoặc chạy 0 test. Ctrl+C hay đóng cửa sổ giữa chừng cũng trả hai file về. Claude thêm: chặn file mới của app quên `git add`. Đã thử 19 tình huống trong repo vứt đi; phần này nằm trong lượt review lại cuối cùng | `3f73700`, `fcb7943` |

Kết quả thử Google Drive (chủ dự án tự thử): ghi được vào thư mục Google Drive ở chế độ "Truyền trực tuyến". Quyền vẫn `granted` sau khi đóng hẳn Edge. Chi tiết ở design.md mục 16. Đến Mốc 3 phải kiểm tra lại trên địa chỉ GitHub Pages, ở bản cài thành app.

## 4. Quy trình đang dùng

- **Skill `superpowers:subagent-driven-development`.** Chủ dự án chọn cách này và chấp nhận tốn thời gian, lượt dùng hơn. Mỗi task đi qua các bước sau:
  1. Ghi BASE (`git rev-parse HEAD`).
  2. Tách yêu cầu của task bằng `bash "$S/scripts/task-brief" "docs/plan-chang-1.md" N`. Lệnh này ghi ra `task-N-brief.md`.
  3. Giao cho một subagent làm, thường là sonnet. Nếu kế hoạch đã có sẵn đủ mã thì dùng haiku. Lời giao gồm:
     - đường dẫn brief;
     - giao diện lập trình của các task trước;
     - các ruling cho task này;
     - bước tự kiểm trong Edge không cửa sổ: cổng khác 8080 và 8081, hồ sơ tạm, CDP, dọn sạch theo PID;
     - ghi mục kiểm thử vào `docs/kiem-thu/chang-1.md`;
     - một commit, message tiếng Việt kèm `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
     
     Subagent ghi báo cáo vào `task-N-report.md`.
  4. Tạo gói diff bằng `bash "$S/scripts/review-package" "docs/plan-chang-1.md" BASE HEAD`.
  5. Giao một reviewer mới kiểm hai phần: **đúng yêu cầu (spec)** và **chất lượng (quality)**. Reviewer thường dùng sonnet. Dùng opus cho phần rủi ro: dữ liệu, hàng đợi, phiên ôn, màn hình ôn. Reviewer ghi kết quả vào `task-N-review.md`.
  6. Nếu có lỗi Critical hoặc Important: đọc lại `references/fix-loop.md`. Gửi lỗi nguyên văn cho chính subagent đã làm (SendMessage). Nó sửa xong thì review lại phần sửa (haiku hoặc sonnet), tối đa 5 vòng. Lỗi Minor thì ghi vào sổ, để dành cho lần review cuối.
  7. Ghi vào sổ theo dõi, rồi chuyển task kế.
- `$S` là thư mục của skill `superpowers:subagent-driven-development` trên máy này. Đường dẫn đầy đủ hiện ra khi gọi skill, và được ghi trong sổ `progress.md` (không ghi ở đây vì repo sẽ công khai).
- **Ghi chú làm việc** nằm ở `.superpowers/sdd/plan-chang-1/`. Thư mục này git bỏ qua, nên không lên GitHub.
  - `progress.md` là sổ theo dõi: từng task, ruling, lỗi để sau.
  - `preflight-scan.md`: bảng soát xung đột giữa các task, với khuyến nghị F1–F31.
  - `global-constraints.md`: ràng buộc chung, chép từ kế hoạch.
  - Các file `task-N-*.md` và `review-*.diff`.
  - `git clean -fdx` sẽ xóa thư mục này. Các quyết định quan trọng vì vậy được chép vào mục 5 và 6 dưới đây.
- **Hết Task 30:** review toàn nhánh bằng mô hình mạnh nhất, theo `references/final-review.md`. Danh sách lỗi để sau (mục 7) phải được đưa vào review này.
- **Bài học đã rút ra:**
  - Test có thứ tự phải dùng id cố định, không dùng UUID ngẫu nhiên. Ở Task 16, reviewer cố tình làm hỏng code (đột biến) mà 4 test vẫn qua khoảng 50% số lần chạy.
  - Router không gọi `unmount` nếu `mount` ném lỗi. Vì vậy màn hình không được để `mount` ném lỗi: bắt lỗi, hiện thông báo, nút "Thử lại".
  - Subagent dùng hết lượt (lỗi 429) thì chờ hết hạn rồi gửi SendMessage để nó làm tiếp; không giao lại từ đầu.
  - Thử giao diện bằng Playwright: luôn so nội dung đã lưu với chữ đã gõ. Lỗi mất chữ ở Mốc 2 chỉ lộ ra nhờ đọc lại IndexedDB, các bước khác đều "đạt".
  - Công cụ ghi file của subagent đổi chuỗi `\uXXXX` thành ký tự thật (Task 20: BOM thành ký tự ẩn). Cần ký tự đặc biệt thì viết `String.fromCharCode(0x…)` và kiểm byte sau khi ghi.
  - Script gõ ngay sau khi đóng hộp "Thư mục mới" phải chờ ô Thư mục có giá trị (thư mục ghi vào IndexedDB sau khi hộp đóng).
- **Điểm dừng cho chủ dự án thử:** Mốc 2 (đã xong) và Mốc 3 (sau Task 30). Giữa hai mốc thì cứ làm tiếp, không hỏi, trừ khi gặp quyết định quan trọng về dữ liệu.
- **Mốc 3:**
  - Kiểm tra repo không có thẻ, ảnh, file backup hay CSV nào.
  - Đưa `main` lên bằng `chang-1` (chỉ fast-forward), rồi push `main`. Không bao giờ force-push. Chủ dự án tự đăng nhập GitHub.
  - Kiểm tra lại quyền Google Drive trên Pages, ở bản cài thành app.

## 5. Các quyết định đã tự đưa ra (chưa có trong design.md hay plan)

Mỗi quyết định ghi rõ đã làm hay sẽ làm ở task nào. Muốn đổi thì sửa design.md trước (theo CLAUDE.md).

### 5.1. Dữ liệu (quan trọng nhất)

- **F1. Dòng đầu là tiêu đề khi có ít nhất một tên cột quen thuộc** (đã làm, Task 21; test dùng `R tính bằng Ω` thay cho `ghi chú`, vì `ghi chú` là tên khác của cột chú thích).
- **F18. Thiếu cột:** tiêu đề không có `mat_sau` thì mọi dòng lỗi "Thiếu mặt sau."; dòng ít ô hơn tiêu đề thì ô thiếu coi là rỗng (đã làm, Task 21).
- **Thứ tự thẻ nhập từ CSV:** ghi chú thứ i có `createdAt` = lúc nhập + i mili giây, thẻ của nó cũng vậy, để thẻ mới ra đúng thứ tự trong file (đã làm, Task 21).
- **F25. BOM viết bằng `String.fromCharCode(0xfeff)`** trong `js/core/csv.js` và test (đã làm, Task 20), không dán ký tự ẩn.

- **F34. Cờ "chưa backup" bật trong cùng giao dịch với dữ liệu** (đã làm, `db.js`). `writeTransaction` luôn gồm kho `local` và bật `backupState.dirty = true` trước khi ghi. Lỗi thì hủy cả hai. `markChanged()` chỉ tăng số đếm trong bộ nhớ và phát `data-changed`.
- **F4. Giao dịch ghi nhiều bản ghi: lỗi giữa chừng thì hủy toàn bộ** (đã làm: `writeTransaction` là hàm chung). Task 22 và 26 phải dùng nó.
- **F42. Chấm và hoàn tác chỉ ghi lịch ôn (`fsrs`) lên thẻ đang lưu** (đã làm, `review-logs.js`).
  - `recordReview` đọc thẻ trong cùng giao dịch. Nếu thẻ không còn: báo "Không tìm thấy thẻ này. Có thể nó vừa bị xóa.", không ghi gì.
  - `undoReview` không bao giờ tạo lại thẻ đã xóa.
  - Lý do: sửa thẻ lúc đang ôn (đổi thư mục) không bị ghi đè ngược.
  - Quyết định này thay cho `session.replaceCards` trong khuyến nghị F5 ban đầu (không làm hàm đó).
- **F5a. Xóa thư mục:** chỉ xóa thẻ của các ghi chú bị xóa, cộng thẻ "mồ côi" (ghi chú không còn). Thẻ mà ghi chú vẫn còn ở thư mục khác thì không xóa. Lịch sử ôn luôn được giữ.
- **`moveDeck`** từ chối thư mục cha không tồn tại ("Không tìm thấy thư mục cha.").
- **F32. Trang test trình duyệt xóa dữ liệu trước mỗi test**, nên chỉ chạy ở `localhost`/`127.0.0.1` cổng 8081. Ở nơi khác nó từ chối và không đụng gì. Có test Node kiểm điều kiện này. Task 29: cân nhắc không đưa `tests/` lên Pages.
- **F33.** Mất khóa cửa sổ thì đóng kết nối DB ngay.
- **F52. Không đọc được cài đặt thì không bao giờ lưu cài đặt mặc định đè lên** (đã làm, Task 28): màn Cài đặt vẫn mở phần Backup, Lưu trữ, Thông tin; ẩn Ôn tập, Giao diện, Nâng cao và hiện "Không đọc được cài đặt…"; hàm lưu từ chối ghi.
- **F53. Service worker tải thẳng từ máy chủ khi cài bản mới** (`cache: 'reload'`, đã làm, Task 29). Lý do: GitHub Pages cho giữ file 10 phút; không làm vậy thì bản mới có thể lưu file cũ, trộn hai phiên bản.
- **F54. Bản thử không có `?sw=1`:** gỡ service worker VÀ xóa bộ nhớ đệm `flashcard-*`, không tự tải lại (đã làm, Task 29). `tests/` vẫn nằm trên Pages (không có bước build để loại), trang test tự từ chối ngoài `localhost:8081` (F32); service worker không lưu `tests/`.
- **F11. Không bao giờ ghi chồng file `truoc-…`.** Trùng tên thì thêm `-2`, `-3`… (đã sửa design 9.7). Đã làm hàm `uniqueFileName(relPath, existingNames)` ở Task 24; Task 25 và 26 phải dùng nó.

### 5.2. Ôn tập

- **F39. Hàng đợi** (`queue.js`):
  - Ghi chú "thuộc về" thẻ đã có lần ôn hôm nay, xác định qua `log.cardId → card.noteId`. Log của thẻ đã xóa không tạo chủ, nhưng vẫn tính vào giới hạn thẻ mới.
  - Nhóm thẻ mới của thư mục không còn thì xếp cuối.
  - Một nhóm gặp thẻ anh em bị bỏ thì lấy thẻ kế trong cùng lượt.
  - Hòa thì xếp theo id.
- **F40. Phiên ôn:**
  - `next()` khi đang có thẻ thì trả lại đúng thẻ đó.
  - Mức chấm ngoài 1–4 thì báo "Mức chấm không hợp lệ.".
  - Không sửa dữ liệu đầu vào.
  - `dropCards` không trừ số đã ôn.
- **F41.** `session.remaining → { learning, review, new }`, tính cả thẻ đang hiện.
- **F44. Ở màn tóm tắt vẫn hoàn tác được lần chấm cuối** (Ctrl+Z hoặc nút). `appState.isReviewing` bật lại. Sự kiện `review-ended` vẫn chỉ phát một lần mỗi phiên.
- **F43. Màn ôn:**
  - Ghi lần ôn lỗi: báo lỗi, hoàn tác trong bộ nhớ, thẻ không còn thì bỏ khỏi phiên.
  - Hoàn tác lỗi: báo lỗi, dựng lại phiên từ IndexedDB.
  - `durationMs` không âm.
  - `#/on-tap/<id>` sai thì báo "Không tìm thấy thư mục này." và về `#/on-tap`.
  - `isReviewing` tắt khi tới màn tóm tắt.
- Khoảng "Dễ" của thẻ mới hiện 6–8 ngày, không phải đúng 8, vì `enableFuzz` bật mặc định (đúng thiết kế).

### 5.3. Giao diện và phím

- **F35. Esc:** router chỉ bắt Esc khi không ở trong ô nhập; màn hình tự xử lý Esc trong ô. Rời màn hình luôn đi qua `beforeLeave`, nên chỉ hỏi "Bỏ thay đổi chưa lưu?" một lần. `mountEditor` không gắn Esc.
- **F43. `openSheet` có thêm `beforeCancel`:** Esc hoặc bấm nền thì hỏi trước, trả `false` thì giữ bảng mở. Bảng sửa thẻ ở màn ôn dùng nó.
- **F12.** Enter/Space trên nút đang được focus để trình duyệt tự bấm; phím tắt không bấm lần hai.
- **F36.** Ctrl+M chèn `$ $` và bôi đen khoảng trắng giữa, gõ đè ra `$x$`. Lý do: `$ x $` không hiển thị (quy tắc Pandoc).
- **F37. Trình soạn thẻ:**
  - Ctrl+Enter/Ctrl+M chỉ chạy khi phím nằm trong chính trình soạn (không dùng kiểm `dialog[open]`).
  - Chữ gõ trong lúc đang lưu không bị xóa.
  - Lỗi tải ảnh xem trước thì vẫn vẽ.
  - Lưu nhiều lần dựa trên bản mới nhất.
  - Câu hỏi "Bỏ thẻ chiều ngược?" dựa trên thẻ đang lưu lúc bấm lưu.
- **Ảnh (Task 13):**
  - Nhiều ảnh xử lý lần lượt, chèn ở con trỏ.
  - Một ảnh lỗi thì báo lỗi, các ảnh khác vẫn chèn.
  - Chỉ ô nội dung nhận ảnh.
  - Thả file không phải ảnh thì không làm gì, trang không chuyển sang file đó.
- **F38. Danh sách thẻ:**
  - Nút Đổi tên/Chuyển vào/Xóa chỉ bật khi đang chọn một thư mục.
  - Id thư mục sai thì báo lỗi và về `#/danh-sach`.
  - Sau mỗi thao tác đọc lại từ IndexedDB.
  - Tìm kiếm không gồm tên thư mục, đúng design 9.6.
- **F45, F46. Màn hình chính:**
  - Chỉ đọc toàn bộ lịch sử ôn khi chưa có ghi chú nào.
  - Tự làm mới lúc 04:00 (theo `dayStartHour`) và khi cửa sổ hiện lại.
  - Các lần tải không chồng nhau.
  - Lần tải đầu lỗi thì hiện "Không đọc được dữ liệu: …" kèm nút "Thử lại", không để phím tắt dính lại.
- **F47. Đóng hộp thoại trả con trỏ gõ về đúng chỗ cũ** (đã làm, `dialog.js`): đọc vị trí con trỏ của ô trước `dialog.close()`, đặt lại bằng `setSelectionRange` sau khi đóng. Lý do: Chromium trả focus nhưng không trả con trỏ gõ, phím chữ không vào ô. Có test trong `tests/browser/dialog.browser.js`.
- **F48. Thông báo nhỏ nổi lên trên thanh nút chấm** khi thanh đang hiện (`css/review.css`, biến `--grade-h`, `--review-bar-h`).
- **F49. Xem trước trong bảng trượt dính sát mép trên** (`.sheet .editor__preview { top: 0 }`).
- **F50. Màn hình nhập CSV** (Task 22):
  - Esc trong ô dán chỉ rời ô; Esc lần nữa về trang chính, không hỏi (nội dung dán chép lại được từ AI).
  - Ctrl+Enter nhập, kể cả khi đang ở trong ô (trừ khi có hộp thoại).
  - Hoàn tác xong quay về form nhập, chữ đã dán còn nguyên.
  - Hoàn tác xóa thư mục mới theo vòng lặp tới khi hết (thư mục con mới trước, cha mới sau); thư mục đã có thêm thẻ khác thì giữ.
  - Thư mục mặc định là thư mục dùng lần trước (`sessionStorage` `flashcard-last-deck`), không có thì thư mục đầu cây; không tự mở hộp "Thư mục mới".
- **F51. Công thức trong dòng giữ cỡ mặc định của KaTeX** (1,21 lần chữ; đo trong Edge: chữ 17 px, công thức 20,6 px, dòng không cao thêm). Chủ dự án xin 1,15–1,2 lần, KaTeX đã ở mức này nên không thêm CSS. Phân số có căn ở mẫu làm dòng cao thêm khoảng 3 px, là cách KaTeX xếp chữ.
- **F7.** Cần biểu tượng mới thì chép `regular/<tên>.svg` và `fill/<tên>-fill.svg` của Phosphor 2.1.1 vào `lib/phosphor/{regular,fill}/<tên>.svg` (bỏ đuôi `-fill`), rồi thêm vào `lib/README.md`.
- **F13.** Kính chỉ dùng ở thanh điều hướng và bảng nổi (gồm thanh nút chấm); không bao giờ ở sau nội dung thẻ.
- **F15.** Test tương phản:
  - chữ chính trên kính ≥ 7 (trên nền trắng và đen);
  - chữ phụ và chữ màu nhấn trên kính phủ lên nền app ≥ 4,5.
- **Thang chữ:** chữ phụ `--text-sub` là 15 px, theo đúng mẫu A. Chữ để đọc từ 16 px trở lên.

### 5.4. Ghi chú cho các task sắp làm

- **Task 24:** hàm thuần đặt tên file `truoc-…` nhận danh sách tên đã có, không ghi chồng (F11).
- **Task 25 (backup):** đã làm (F3 hook `afterDump` + `dirtyAfterBackup`; tắt cờ dirty trong một giao dịch; F11; `assertCanWrite` ở dòng đầu mọi lệnh ghi). Thêm: `thong-tin.json` không đọc được thì không bao giờ coi là thư mục mới khi `moi-nhat.json` thuộc bộ dữ liệu khác.
- **Task 26 (khôi phục):** đã làm (F9: `replaceAllData` trả settings, màn hình gọi `applyTheme`; F10; F11; một giao dịch, cờ backup ghi trong cùng giao dịch).
- **Task 27:** đã làm (F23: `first-run.js` ở `js/ui/components/`; nút ở dòng trạng thái đã bắt lỗi và báo bằng thông báo nhỏ). `backupState.overwriteOnce` giờ là mã bộ dữ liệu được phép ghi đè (hoặc `false`), không còn là `true`/`false`.
- **Task 28:** đã làm (F28 giữ phần backup và xuất/khôi phục; nút nào trong Cài đặt lỗi cũng báo bằng thông báo nhỏ; F52).
- **Task 29 (PWA):** đã làm (F24; favicon; không tự tải lại khi đang ôn; F53, F54).
- **Task 30:** đã làm. Lần đẩy đầu ở Mốc 3 đi qua `npm run phat-hanh`, nên bản đầu trên Pages là `1.0.1`; lần thử "Có bản mới" là `1.0.2`. Kiểm tra dữ liệu cá nhân ở Mốc 3 dùng `git -c core.quotepath=off ls-files` (mẫu grep trong kế hoạch không thấy tên file có dấu).

## 6. Ruling nhỏ khác

- Làm thẳng trên nhánh `chang-1` trong thư mục dự án (không dùng worktree), để `npm start` luôn chạy đúng bản đang làm.
- Không thêm `.gitattributes`. Test Task 23 đã đổi `\r\n` thành `\n` trước khi so.
- Dòng `Co-Authored-By` của commit Task 15 ghi Haiku 5.5, đúng mô hình đã làm. Không sửa lịch sử.

## 7. Lỗi nhỏ còn tồn đọng (để review cuối xử lý)

Danh sách này ghi trước review toàn nhánh. Review đã phân loại: 1 mục phải sửa và 16 mục nên sửa nằm trong đợt sửa cuối (mục 2); các mục còn lại được phép để nguyên. Danh sách sẽ được dọn lại sau khi đợt sửa được review.

- **Router và màn hình:**
  - Router không gọi `unmount` khi `mount` ném lỗi. Màn ôn còn đường lỗi ở lần vẽ đầu làm `isReviewing` kẹt `true`.
  - Điều hướng nhanh lúc đang tải có thể để lại thanh điều hướng của màn trước.
  - `beforeLeave` thừa một mục lịch sử.
  - Mount cũ có thể chèn DOM sau khi đã chuyển màn hình.
- **Màn ôn:**
  - `undoReview` lỗi làm số đã ôn đếm thiếu 1, nên có thể không phát `review-ended`.
  - Enter ở màn tóm tắt không bị khóa khi đang ghi hoàn tác.
  - `unmount` không đóng bảng sửa thẻ đang mở.
  - Focus có thể kẹt ở nút Sửa/Hoàn tác trên thanh điều hướng.
  - Không cuộn về đầu giữa các thẻ.
  - Vài giá trị CSS lệch thang khoảng cách.
  - Chưa có test cho `beforeCancel`.
  - `review.js` dài 431 dòng.
- **Mất khóa cửa sổ khi đang sửa thẻ trong bảng:** hộp hỏi chồng lên thông báo "App đang mở ở cửa sổ khác". Không mất gì, chỉ rối mắt. Tạm chấp nhận.
- **Soạn thẻ:**
  - Thông báo "Kiểu thẻ lạ" hiện 2 lần.
  - `history.length > 1` là cách kiểm yếu.
  - Selector `kbd` khai báo toàn cục trong `editor.css`.
  - Chữ gõ trong lúc lưu bị coi là "đã lưu", nên rời đi không bị hỏi.
  - Chặn mọi thao tác thả, kể cả kéo-thả chữ thường.
  - Lỗi đọc thẻ lúc lưu không có thông báo.
- **Nhập CSV (Task 22)**, bốn mục đầu nên sửa trước:
  - `undoImport(undefined)` khớp mọi ghi chú tạo bằng tay (chúng không có `importId`), có thể xóa hết thẻ chưa ôn. Cần chặn mã rỗng và có test.
  - Dán rồi bấm Ctrl+Enter trong vòng 300 ms thì dùng kết quả phân tích cũ (có thể không làm gì).
  - Chọn file lỗi (không phải UTF-8) vẫn giữ tên file, xem trước và nút "Nhập N thẻ" của nội dung cũ; Ctrl+Enter nhập nội dung cũ.
  - Ctrl+Enter khi màn hình đang báo lỗi tải ("Thử lại") gây lỗi JS.
  - Rời màn hình khi đang nhập thì không có thông báo đã nhập; hoàn tác xong mà tải lại lỗi thì nút hoàn tác bật lại sai; không kiểm lại thư mục mặc định còn tồn tại.
  - Test còn thiếu: không ghi đè bản ghi đã có, lịch sử ôn còn nguyên sau hoàn tác, thư mục mới dưới cha có sẵn; có `ok(true)` vô nghĩa.
  - CSS: ô dán 15 px; khoảng đệm 2 px lệch thang; class `.chip`, `.prow` không có tiền tố; dòng trùng mờ 0,7 giảm tương phản. Lấy nhãn nút bằng `firstChild.nextSibling` dễ gãy. Xem trước vẽ lại mọi dòng mỗi lần dừng gõ. Sau hoàn tác ở chế độ "Chọn file" focus rơi mất; Esc không chạy khi focus ở ô chọn.
- **Danh sách thẻ:**
  - Xóa thư mục lỗi vẫn rời màn hình.
  - Tag cũ không ghi lại vào `sessionStorage`.
  - "Chuyển thẻ" cho chọn chính thư mục hiện tại.
- **Màn hình chính:**
  - Hẹn giờ thử lại ghi đè mà không `clearTimeout`.
  - Lần tải sau mà lỗi thì vẫn giữ số cũ.
- **Logic thuần:**
  - Cài thành app (Task 29): vùng an toàn của icon maskable tính theo hình tròn 40% (góc thẻ bị cắt khi mặt nạ tròn), thẻ sau xanh nhạt thay vì trắng; nút "Cập nhật" chép lại style nút chính, cao 40 px (< 44 px), không có trạng thái "đang cập nhật"; `?sw=0` cũng được coi như `?sw=1`; câu báo "dữ liệu mới hơn app" nên bảo "đóng mọi cửa sổ app rồi mở lại" (quan trọng ở chặng 2); màu chép tay vào `index.html`, manifest, `make-icons.mjs`; chưa có test cho các hàm xử lý của service worker; `start()` lỗi thì không đăng ký service worker; `role="status"` đặt sai chỗ; mục thử bước 3 nên bảo tải lại thêm một lần; ghi chú "không bao giờ đổi" cho tin `SKIP_WAITING`.
  - Cài đặt (Task 28): `css/settings.css` viết cứng `#fff`, bóng, 150 ms, px thay vì biến trong `tokens.css`; bấm nhanh công tắc "Xáo trộn nhẹ" có thể chạy đua (khôi phục bằng `!on`); xin lưu trữ bền vững bị từ chối thì không báo gì; chưa có test cho `checkSetting`, `settingsField`, `toggle`; một dòng `if (!alive)` thừa; câu "Không đọc được cài đặt" hiện hai lần (khung và thông báo nhỏ).
  - Máy chính và lần đầu (Task 27): **ưu tiên:** hộp gõ `GHI ĐÈ` so từng mã ký tự, bộ gõ Unikey kiểu "Unicode tổ hợp" sẽ không bao giờ bật được nút Xác nhận (nên so sau `normalize('NFC')`, `dialog.js`); bấm hai lần nút "Chọn thư mục backup" ở bảng lần đầu có thể mở hai hộp chọn; "Xử lý…" dựa vào loại lỗi cũ thay vì đọc lại thư mục; test chưa kiểm cổng đồng ý ở giao diện; `first-run.js` chép lại vài hàm nhỏ của `dialog.js`.
  - Xuất và khôi phục (Task 26): khôi phục không chờ lần backup tự động đang chạy (cửa sổ hẹp, không mất dữ liệu); `applyTheme`/`showToast`/`navigate` nằm chung `try` với `replaceAllData` (nếu chúng lỗi sau khi đã ghi thì báo sai "không bị đụng tới"); không chặn điều hướng khi đang khôi phục; tải file dự phòng không xác nhận được người dùng đã lưu; xuất cực lớn (~350 MB ảnh) chạm giới hạn chuỗi (thất bại an toàn); `khong-ro` hiện thô; lịch sử còn hiện file 0 byte; chữ cảnh báo 15 px, nút đang bận mờ, không chuyển focus, thiếu `scope="col"`; thiếu test cho bước lưu trước khi khôi phục; `placeholder` thừa trong `screens/index.js`.
  - Backup tự động (Task 25): sự kiện `visibilitychange` không bắt lỗi (DB đóng thì báo lỗi trên console); hàng đợi `queued` không có nhánh lỗi; chép `moi-nhat.json` khi ghi đè dùng `readText`/`writeText` (mất BOM, nên dùng blob); `removeFile` nhận cả tên `truoc-…` trong `lich-su/` (chỉ dựa vào `planHistoryPrune`); ảnh không có blob bị bỏ qua lặng lẽ; bấm nút ở dòng trạng thái mà lỗi thì không có thông báo; vài chú thích sai; test chưa ghim câu báo lỗi, test ghi đè một lần có thể bỏ qua khi đổi phút, OPFS còn rác sau test cuối, lịch chạy chưa có test; giao diện: chữ gợi ý 15 px, nút 40 px (< 44 px), `role="status"` trên cả dòng.
  - Quy tắc backup (Task 24): `lastSuccessAt` hỏng thì báo "ok · NaN ngày trước" và không đòi backup lúc mở (nên coi như chưa backup lần nào); `lastError` không có `message` ra "Backup lỗi: undefined"; đường dẫn trần `ban-thu` vẫn qua `assertCanWrite` (nên đòi có tên file); test chưa ghim câu báo lỗi và chưa thử đúng biên 24 giờ, 7 ngày.
  - Định dạng backup (Task 23): `counts`, `settings` chỉ kiểm khác `null` (nên kiểm là object; `settings: 'abc'` sẽ thành khóa "0","1","2"); bước kiểm tra cấu trúc chạy trên file chưa nâng cấp, khi có schema v2 phải nâng cấp trước; test cứng `schemaVersion: 2` (nên dùng `SCHEMA_VERSION + 1`); `file: null` không bị cảnh báo thiếu dữ liệu; còn thiếu vài test biên.
  - Nhập CSV (Task 21): số thứ tự dòng (`index`) đếm sau khi bỏ dòng trống nên có thể lệch số dòng trong file; còn thiếu vài test biên (file chỉ có tiêu đề, trùng ở thư mục chưa có, thời điểm tạo của thẻ).
  - CSV (Task 20): `detectDelimiter` đảo trạng thái ngoặc kép ở mọi dấu `"` (đúng với `""` chỉ do trùng hợp); `parseCsv` nhận `"a"b` thành `ab`, không báo lỗi.
  - `formatInterval(NaN)` ra "NaN năm".
  - `durationMs` âm hoặc NaN lọt qua phiên (màn ôn đã tự chặn).
  - Thiếu một số test biên: `dayStartHour ≠ 4`, biên ≤ hoặc <, DST, nhóm thư mục lạ.
  - `buildDeckTree` thiếu so theo id khi hai tên được coi là bằng nhau ("Chương 02" và "Chương 2").
  - `buildDeckTree` làm mất thư mục nằm trong vòng cha lặp (dữ liệu hỏng).
  - `planEnsurePath`/`ensureDeckPath` nhận tên rỗng hoặc có `>`.
  - `truncate` có thể cắt đôi emoji.
  - `planNoteSave` chưa sửa thẻ lệch thư mục khi `oldNote` rỗng.
- **Hiển thị (Task 11):**
  - Khối code thụt 4 dấu cách vẫn bị tìm `$`.
  - Ký tự U+E000/E001 bị bỏ cả trong code.
  - `fitWithin` có thể làm tròn về 0.
- **Dữ liệu và khởi động (Task 10):**
  - Hai khe đua lúc khởi động `main.js`.
  - `showNotice` không đóng bảng đang mở.
  - Chưa xử lý `terminated` của IndexedDB.
  - URL ảnh không được thu hồi.
  - `browser-test.mjs`: lệnh CDP không có hạn giờ, `spawn` thiếu xử lý `error`.
  - Thiếu `backupState` thì không bật được dirty.
- **Test:**
  - Vài test thiếu ca âm hoặc test không-sửa-đầu-vào còn hẹp.
  - `tests/review-session.test.js` dùng `import { test }` khác quy ước.
- **Task 5 và 6:**
  - Chưa có test tự động cho khóa một cửa sổ.
  - Màn hình khóa để lại thanh điều hướng trống.
  - Lời gợi ý lỗi ở trang thử Drive chưa rõ.
  - `indexedDB.open` thiếu `onblocked`.

Chi tiết từng lỗi (file và dòng) nằm trong `.superpowers/sdd/plan-chang-1/progress.md` và các file `task-N-review.md`.

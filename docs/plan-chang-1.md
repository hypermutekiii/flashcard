# Kế hoạch triển khai chặng 1: app Flashcard dùng được thật

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu:** làm xong chặng 1 của `docs/design.md`: tạo thẻ (công thức, ảnh, code), nhập CSV, ôn bằng FSRS, backup tự động vào Google Drive, và chạy offline như một app trên GitHub Pages. Xong chặng 1 là bắt đầu dùng thật.

**Kiến trúc:** một trang `index.html`, đổi màn hình bằng phần sau dấu `#`. Code chia ba lớp, phụ thuộc chỉ đi một chiều `ui → data → core`. `js/core/` và `js/card-types/` là logic thuần, có test Node. `js/data/` là lớp mỏng làm việc với IndexedDB và thư mục backup. Mọi phép tính khó (hàng đợi ôn, đọc CSV, kiểm tra backup) nằm ở `core`, nên test được.

**Công nghệ:** HTML, CSS, JavaScript thuần (ES modules), không build. Thư viện chép sẵn vào `lib/`: ts-fsrs 6.0.1, KaTeX 0.19.1, marked 18.4.1, highlight.js 11.12.0, idb 8.0.4, font Inter 5.3.1, biểu tượng Phosphor 2.1.1. Node v26 chỉ dùng để chạy máy chủ thử và test.

**Thiết kế gốc:** `docs/design.md` (đã duyệt 2026-12-10). Người thực hiện đọc cả hai tài liệu. Chỗ nào kế hoạch này không nói thì làm theo design.md.

---

## Cách đọc kế hoạch này

- Kế hoạch đi đúng thứ tự mục 15 của design.md: **Bước 0 đến Bước 8**. Mỗi bước gồm vài **task**. Mỗi task kết thúc bằng một commit.
- Mỗi task có:
  - **File:** file tạo mới (Tạo) hoặc sửa (Sửa);
  - **Giao diện lập trình:** task dùng gì của task trước (Dùng) và để lại gì cho task sau (Cung cấp). Tên hàm ở đây là tên chính thức; task sau gọi đúng tên này;
  - các bước có ô `- [ ]` để đánh dấu khi xong.

### Cách làm (người dùng đã chọn)

- Làm xong kế hoạch thì làm luôn Bước 0 (Task 1, Task 2), rồi dừng cho người dùng chọn mẫu giao diện.
- Sau đó thực hiện từ Task 3 bằng skill `superpowers:subagent-driven-development`: mỗi task một subagent làm, một subagent kiểm tra.
- **Chỉ dừng ở 4 chỗ:**
  1. **Chọn mẫu giao diện** (cuối Task 2).
  2. **Mốc 1: có khung app theo mẫu đã chọn** (sau Task 6), kèm thử ghi file vào Google Drive.
  3. **Mốc 2: tạo thẻ và ôn được** (sau Task 19).
  4. **Mốc 3: backup chạy và app đã lên GitHub Pages** (sau Task 30).

  Ở mỗi mốc, đưa người dùng **một danh sách thử gộp, ngắn gọn**, rút từ `docs/kiem-thu/chang-1.md`.
- Giữa các mốc thì làm tiếp, không hỏi người dùng, **trừ khi gặp quyết định quan trọng về dữ liệu** (cách lưu, nâng cấp dữ liệu, backup, khôi phục, xóa dữ liệu).
- Task nào có giao diện thì vẫn ghi việc cần thử vào `docs/kiem-thu/chang-1.md`, để gộp lại ở mốc.
- **Khi người dùng nói "dừng":**
  1. Commit phần đang có, kể cả khi đang dở. Message bắt đầu bằng "Tạm dừng:".
  2. Ghi `docs/tien-do.md`: đã xong tới task nào; task đang làm dừng ở bước nào; test nào đang đỏ (nếu có); bước tiếp theo là gì.
  3. Commit file đó.

---

## Ràng buộc chung

Mọi task đều phải giữ các điều sau. Giá trị chép đúng từ design.md.

- HTML, CSS, JavaScript thuần, ES modules. Không framework, không bước build. Mọi `import` là đường dẫn tương đối (`./`, `../`), không import theo tên gói.
- Chạy offline hoàn toàn, không CDN. Thư viện nằm trong `lib/`, ghi nguồn, phiên bản, license trong `lib/README.md`. File JS luôn có đuôi `.js`.
- `js/core/`, `js/card-types/`, `js/env.js` không đụng DOM, IndexedDB hay thư mục backup, và có test chạy bằng `node --test`.
- `package.json` có `"type": "module"`, không có dependency. `npm start` mở `http://localhost:8080` (cổng **8080** cố định). `npm test` chạy mọi `tests/**/*.test.js`.
- IndexedDB tên `flashcard-app`, `SCHEMA_VERSION = 1`. Không bao giờ đổi `id` kiểu thẻ (`"basic"`, `"basic-reverse"`), tên kho, hay bước nâng cấp đã phát hành.
- Ngày giờ lưu dạng chuỗi ISO 8601 giờ UTC (`"2026-12-10T13:00:00.000Z"`). ID tạo bằng `crypto.randomUUID()`. ID ảnh là mã SHA-256 (chữ hex thường, 64 ký tự) của file WebP.
- Một "ngày" bắt đầu lúc **04:00 giờ máy**. Mọi tên file theo ngày dùng **giờ máy**, không dùng giờ UTC.
- Bản thử **không bao giờ** ghi vào `ban-that/`. Mọi lệnh ghi thư mục backup đi qua một hàm kiểm tra duy nhất.
- Không commit thẻ, ảnh, file backup hay CSV cá nhân. Repo là công khai.
- App không bao giờ tự tải lại trang khi người dùng đang ôn.
- Giao diện theo mục 13: thang khoảng cách 4/8/12/16/24/32/48/64; chữ để đọc từ 16 px, giãn dòng 1,5–1,8; không chữ nào dưới 13 px; tương phản chữ chính từ 7:1, chữ phụ từ 4,5:1, ở cả chế độ sáng lẫn tối; hiệu ứng nhỏ vào 150 ms, ra 120 ms, nhấn 90 ms, một đường cong ease-out, chỉ đổi `transform`/`opacity`; chuyển động lớn dùng lò xo 300–450 ms bằng CSS `linear()`; tôn trọng `prefers-reduced-motion`; viết hoa kiểu câu; chữ tiếng Việt viết thật, rõ ràng.
- Phong cách iOS theo mục 13.2. Font Inter, biểu tượng Phosphor. **Không dùng** font SF Pro, biểu tượng SF Symbols hay hình ảnh của Apple.
- Có đủ chế độ sáng và tối. Mọi màu khai báo một lần trong `css/tokens.css`.
- Hiệu ứng kính (`backdrop-filter`) chỉ dùng ở thanh điều hướng và bảng nổi. Mặt hỏi, mặt đáp, công thức, code và khung xem trước luôn nằm trên nền đặc.
- Tên trong code: `deck`, `note`, `card`, `reviewLog`, `media`. Chú thích tiếng Việt ở chỗ quan trọng: vì sao làm vậy, quy tắc nào đang được giữ.
- Commit sau mỗi task, message tiếng Việt, cuối message có dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Không dùng skill caveman.
- **Không cắt bớt test** của phần dữ liệu, nâng cấp dữ liệu và backup. Mọi test ghi trong Task 7–10, 13, 20–27 đều phải viết đủ, kể cả test chạy trong trình duyệt.
- Test trong trình duyệt chạy bằng `npm run test:browser`: Edge không cửa sổ, cổng **8081**, hồ sơ Edge tạm. Nhờ vậy test không bao giờ đụng dữ liệu của `localhost:8080`. Task nào sửa `js/data/` thì phải chạy cả `npm test` lẫn `npm run test:browser`.

---

## Quyết định nhỏ khi lập kế hoạch (Claude chọn)

design.md chưa nói tới các điểm dưới đây. Task 1 chép danh sách này vào mục 17 của design.md, để design.md vẫn là nơi giữ mọi quyết định.

1. **Thứ tự chép thư viện:** KaTeX, highlight.js, font Inter và biểu tượng Phosphor được chép ngay ở Bước 0, vì mẫu giao diện cần hiện công thức, code, chữ và biểu tượng thật. Các thư viện còn lại chép ở Bước 1, đúng như mục 15.
2. **Xuống dòng:** trong nội dung thẻ, xuống dòng một lần là xuống dòng thật (marked `breaks: true`), giống cách gõ thông thường.
3. **Khi nào `$` là công thức** (theo quy tắc của Pandoc): ngay sau `$` mở không phải dấu cách; ngay trước `$` đóng không phải dấu cách; ngay sau `$` đóng không phải chữ số. Công thức trong dòng không được xuống dòng. Nhờ vậy "giá $5 và $10" vẫn là chữ thường.
4. **Ảnh trong Markdown** chỉ nhận địa chỉ `media:`. Ảnh lấy từ link ngoài hiện như chữ thường, vì app chạy offline.
5. **Tên thư mục** không được trống, không chứa dấu `>`, và không trùng tên (không phân biệt hoa thường) với thư mục cùng cấp. Nhờ vậy đường dẫn trong CSV luôn chỉ tới đúng một thư mục.
6. **Dán:** nếu clipboard có chữ thì dán chữ. Chỉ khi không có chữ mà có ảnh thì mới dán ảnh. Lý do: copy ô Excel hay đoạn Word sẽ mang theo cả ảnh.
7. **Danh sách thẻ** hiện mặt trước dạng chữ thô, tối đa 120 ký tự, và hiện tối đa 500 dòng; gõ tìm để lọc thêm.
8. **Phím tắt:** màn hình chính có Enter (ôn), N (tạo thẻ), I (nhập CSV), D (danh sách thẻ), C (cài đặt). Soạn thẻ có Ctrl+M (chèn công thức). Danh sách thẻ có `/` (tìm). Khi đang soạn chữ thì các phím một chữ cái không có tác dụng.
9. **Chấm điểm chỉ bằng phím 1–4.** Space/Enter chỉ dùng để lật thẻ. Phím bị giữ lâu (tự lặp) không được tính.
10. **Backup trước khi nâng cấp dữ liệu** (mục 7.2) làm ở chặng 2, cùng lần nâng cấp v1 → v2 đầu tiên. Chặng 1 chưa có dữ liệu cũ nào để nâng cấp. Chặng 1 vẫn làm sẵn file backup mẫu v1 và test chuỗi nâng cấp.
11. **Khôi phục khi chưa có thư mục backup** mà app đang có dữ liệu: app tải file backup của dữ liệu hiện tại về thư mục Tải xuống trước, giống cách làm ở mục 7.2.
12. **File backup có `card.deckId` lệch với ghi chú:** sửa theo ghi chú và chỉ cảnh báo, không từ chối file (đây là dữ liệu sao chép, tính lại được).
13. **Nhãn bản thử ghi đúng tên máy:** "BẢN THỬ - localhost" hoặc "BẢN THỬ - 127.0.0.1". Hai địa chỉ này là hai địa chỉ gốc khác nhau, dữ liệu riêng; nhãn giúp không nhầm. Địa chỉ dùng hằng ngày là `http://localhost:8080`.
14. **Icon app** được vẽ bằng một script Node nhỏ (`tools/make-icons.mjs`), không cần phần mềm vẽ.
15. **manifest `id`** là `"/flashcard/"` và không bao giờ đổi.
16. **`.gitignore`** chặn `*.csv`, `*.webp`, `*.apkg`, `flashcard-backup-*.json`, `ban-that/`, `ban-thu/`.
17. **Biểu tượng Phosphor** được chép nguyên file `.svg`, rồi tô màu bằng CSS `mask-image` (nền `currentColor`). Nhờ vậy biểu tượng tự đổi màu theo chế độ sáng/tối mà không phải sửa file của thư viện. Mỗi biểu tượng dùng tới đều chép cả bản `regular` lẫn bản `fill`.
18. **Màu sáng/tối** viết bằng hàm CSS `light-dark()` cùng thuộc tính `color-scheme`, nên mỗi màu chỉ khai báo một lần. Cài đặt "Giao diện" lưu trong `meta.settings.theme` (`'auto'`, `'light'` hoặc `'dark'`, mặc định `'auto'`). App chép thêm giá trị này vào `localStorage`, để lúc mở app có màu đúng ngay, không bị nháy màu.
19. **File backup có thêm trường `collectionCreatedAt`** (ngay sau `collectionId`). Mục 9.7 chưa có chỗ lưu ngày tạo bộ dữ liệu; thiếu nó thì khôi phục xong sẽ mất ngày này. Task 1 thêm trường này vào ví dụ ở mục 9.7.
20. **"Ghi đè" thư mục backup của bộ dữ liệu khác:** trước khi ghi, app chép `moi-nhat.json` cũ sang `lich-su/truoc-ghi-de-YYYY-MM-DD-HHmm.json` (giữ mãi, như các file `truoc-…` khác). Ghi đè có hiệu lực đúng một lần.
21. **Giành quyền máy chính** (sau khi khôi phục, hoặc khi người dùng xác nhận "Dùng máy này làm máy chính") chỉ bỏ qua kiểm tra `deviceId`. Nó không bao giờ cho ghi vào thư mục của **bộ dữ liệu khác**; việc đó chỉ làm được bằng "Ghi đè" có gõ `GHI ĐÈ`.
22. **Nhập CSV:** thẻ nhập vào có `createdAt` tăng dần 1 ms theo thứ tự dòng, để thẻ mới ra đúng thứ tự trong file. Tên cột so sau khi bỏ dấu, nên "Mặt trước" cũng được nhận như `mat_truoc`. Dòng không ghi thư mục mà cũng chưa chọn thư mục mặc định thì là lỗi.
23. **Danh sách thẻ** xếp theo lần sửa gần nhất (mới sửa lên trước).
24. **Số của mỗi thư mục trên màn hình chính** là số thẻ bạn nhận được khi bấm "Ôn thư mục này": tính cả thư mục con, theo đúng giới hạn thẻ mới chung.
25. **Thẻ đang học còn hơn 20 phút nữa mới tới giờ:** phiên ôn kết thúc và báo "Còn K thẻ đang học, tới giờ lúc HH:mm"; app không bắt người dùng ngồi chờ.
26. **Dòng trạng thái backup** ghi rõ vấn đề, kèm "lần cuối …". Thư mục backup bị xóa, đổi tên hay Google Drive chưa chạy thì báo vàng "Không tìm thấy thư mục backup" (đỏ nếu đã quá 7 ngày).
27. **Lần đầu mở bản thật** hiện dạng bảng trượt, không phải một màn hình riêng. File xuất bằng tay ở địa chỉ lạ (không phải bản thử, không phải bản thật) ghi `environment: "khong-ro"`.
28. **Test tự động trong trình duyệt** (`npm run test:browser`): Edge không cửa sổ, cổng 8081, hồ sơ Edge tạm; thư mục OPFS của trình duyệt đóng vai thư mục Google Drive. Nhờ vậy lớp dữ liệu, backup và khôi phục có test chạy thật mà không cần cài gói npm nào.

---

## Cần để ý khi duyệt (Review Focus)

Năm tình huống design.md không nói thẳng, nhưng dễ làm hỏng việc dùng hằng ngày nhất. Mỗi dòng đã có test ở task phụ trách.

1. **Phím chấm bị giữ lâu hoặc bấm hai lần liền:** chỉ thẻ đang hiện được chấm, một lần. Thẻ sau phải lật ra mới chấm được. → test `chấm khi chưa lật thì bị từ chối` (Task 17) và test `giữ phím lâu (tự lặp) thì bỏ qua, trừ khi cho phép` (Task 5).
2. **Sáng sớm trước 7 giờ:** giờ Việt Nam là UTC+7, nên lúc 06:30 sáng thì ngày UTC vẫn là hôm trước. Ngày ôn, đếm thẻ mới hôm nay, tên file lịch sử backup đều phải theo giờ máy. → test với `process.env.TZ = 'Asia/Ho_Chi_Minh'` ở Task 15 (`dayStart`) và Task 24 (`dailyFileName`).
3. **Thư mục backup bị xóa, đổi tên, hoặc Google Drive chưa chạy:** app không lỗi, trạng thái chuyển vàng "Không tìm thấy thư mục backup", thay đổi vẫn được đánh dấu "chưa backup". → test `backupStatus` với lỗi `not-found` (Task 24).
4. **Clipboard có cả chữ lẫn ảnh** (copy ô Excel, đoạn Word, OneNote): dán ra chữ, không biến thành ảnh. → test `pickPasteAction` (Task 11).
5. **Chữ khó đọc ở chế độ tối hoặc trên kính:** mọi cặp màu chữ/nền trong `css/tokens.css` phải đạt 7:1 (chữ chính) và 4,5:1 (chữ phụ) ở cả sáng lẫn tối. Chữ trên kính được đo trong trường hợp xấu nhất: màu kính phủ lên nền trắng và lên nền đen. → test `tests/contrast.test.js` (Task 4).

---

## Quy ước dùng chung

### Vòng làm việc của mỗi task

Logic thuần: viết test → `npm test` thấy FAIL đúng chỗ → viết code → `npm test` thấy PASS toàn bộ → (nếu có giao diện) thử trên Edge → commit.

### Kiểu dữ liệu (dùng cho mọi task)

```js
/**
 * Deck      { id, name, parentId: string|null, archived: false, createdAt, updatedAt }
 * Note      { id, type: 'basic'|'basic-reverse', deckId, tags: string[],
 *             fields: { front, back, extra }, source, createdAt, updatedAt }
 *             source = { kind: 'manual' } | { kind: 'csv', importId, importedAt }
 * Card      { id, noteId, template: 'forward'|'reverse', deckId, fsrs: FsrsState, createdAt }
 * FsrsState { due, stability, difficulty, scheduled_days, reps, lapses, learning_steps,
 *             state: 0|1|2|3, last_review: string|null }      // 0 mới, 1 đang học, 2 ôn lại, 3 học lại
 * FsrsLog   { state, due, stability, difficulty, scheduled_days, learning_steps }
 *             // state = trạng thái TRƯỚC lần chấm (đã chạy thử ts-fsrs 6.0.1: thẻ mới cho state 0)
 * ReviewLog { id, cardId, noteId, reviewedAt, rating: 1|2|3|4, durationMs, fsrsLog: FsrsLog }
 * MediaMeta { id, mime, width, height, bytes, createdAt }   // trong DB có thêm `blob`
 * Settings  = hình dạng DEFAULT_SETTINGS (Task 7)
 * Dump      { collection: { collectionId, createdAt }, settings: Settings,
 *             decks, notes, cards, reviewLogs, media: MediaMeta[] }   // không chứa blob ảnh
 * Env       { kind: 'test'|'real'|'unknown', label: string|null, titlePrefix: string,
 *             backupSubfolder: 'ban-thu'|'ban-that'|null }
 * Mọi ngày giờ là chuỗi ISO UTC. Chỉ đổi sang Date ở chỗ gọi ts-fsrs hay tính giờ máy.
 */
```

### Test

- Mỗi file test mở đầu bằng:
  ```js
  import test from 'node:test';
  import assert from 'node:assert/strict';
  ```
- Test nào dính tới giờ máy thì đặt `process.env.TZ = 'Asia/Ho_Chi_Minh';` ngay sau các dòng `import` (đã thử: đổi TZ lúc chạy có tác dụng trong Node 26 trên Windows).
- `tests/helpers/factories.js` (tạo ở Task 7) có `makeDeck`, `makeNote`, `makeCard`, `makeLog` để test ngắn gọn. File này không có đuôi `.test.js` nên không bị chạy như test.

### Màn hình

- Mỗi màn hình là một file trong `js/ui/screens/`, xuất `mount(root, params)`. Hàm này trả về `{ unmount?(), beforeLeave?() }` (có thể là Promise). `beforeLeave()` trả `false` thì ở lại màn hình.
- Mỗi màn hình có file CSS riêng trong `css/`, được nạp trong `index.html`.

---

## Bản đồ file

```
package.json  .gitignore  index.html  manifest.webmanifest (T29)  sw.js (T29)  .nojekyll (T30)  README.md (T30)
css/   tokens.css fonts.css base.css (T4) · components.css (T5) · code.css (T11) · editor.css card.css (T12)
       browse.css (T14) · review.css (T18) · home.css (T19) · import.css (T22) · settings.css (T25, T28) · restore.css (T26)
js/    main.js env.js (T4) · app-state.js (T5) · version.js (T25)
  core/   schema.js migrations.js (T7, T28) · text.js deck-tree.js (T8) · notes.js (T9) · scheduler.js (T9, T15)
          render.js media.js (T11) · browse.js (T14) · queue.js (T16) · review-session.js (T17) · csv.js (T20)
          csv-import.js ai-prompt.js (T21) · backup-format.js (T23) · backup-policy.js (T24)
  card-types/ basic.js basic-reverse.js index.js (T9)
  data/   db.js meta.js local.js changes.js decks.js notes.js cards.js review-logs.js media.js (T10)
          images.js (T13) · import.js (T22) · dump.js backup-folder.js backup.js (T25) · restore.js (T26)
  ui/     theme.js (T4) · router.js keys.js single-window.js icons.js (T5) · sw-register.js (T29)
          components/ dialog.js toast.js (T5) · card-view.js segmented.js tag-input.js deck-picker.js (T12)
                      deck-chooser.js (T14) · download.js (T22) · backup-status.js backup-folder-flow.js (T25, T27)
                      toggle.js (T28)
          screens/ index.js placeholder.js (T5) · editor.js (T12) · browse.js (T14) · review.js (T18)
                   home.js (T19) · import.js (T22) · settings.js (T25, T26, T28) · restore.js (T26) · first-run.js (T27)
lib/   katex/ highlight/ fonts/inter/ phosphor/ (T2) · ts-fsrs/ marked/ idb/ README.md (T3)
icons/ icon-192.png icon-512.png icon-maskable-512.png (T29)
tests/ *.test.js · contrast.test.js (T4) · icons.test.js keys.test.js (T5) · helpers/factories.js (T7) · fixtures/backup-v1.json (T7)
       browser/ index.html runner.js assert.js all.js data.browser.js (T10) · images.browser.js (T13)
                import.browser.js (T22) · backup.browser.js (T25, T27) · restore.browser.js (T26)
tools/ serve.mjs static-paths.mjs (T1) · thu-thu-muc.html (T6) · browser-test.mjs (T10) · make-icons.mjs (T29)
docs/  plan-chang-1.md · mockups/ (T2) · kiem-thu/chang-1.md (T4 trở đi) · mau-lenh-ai.md (T21) · tien-do.md (khi dừng)
```

---

## Bước 0 — Máy chủ localhost và mẫu giao diện

### Task 1: Cấu hình npm, `.gitignore`, máy chủ localhost

**File:**
- Tạo: `package.json`, `.gitignore`, `tools/static-paths.mjs`, `tools/serve.mjs`, `tests/serve.test.js`
- Sửa: `docs/design.md` (mục 17)

**Giao diện lập trình:**
- Cung cấp: `npm start` (máy chủ ở `http://localhost:8080`), `npm test`.
- Cung cấp (`tools/static-paths.mjs`): `contentTypeFor(filePath: string) → string`; `resolveSafePath(rootDir: string, urlPathname: string) → string | null`.

- [ ] **Bước 1: Ghi quyết định vào design.md.** Chép 28 mục "Quyết định nhỏ khi lập kế hoạch" của file này vào cuối mục 17 của `docs/design.md`, dưới dòng mới "**Thêm khi lập kế hoạch chặng 1:**". Theo quyết định 19, thêm dòng `"collectionCreatedAt": "2026-12-01T08:00:00.000Z",` ngay sau dòng `"collectionId"` trong ví dụ định dạng ở mục 9.7.
- [ ] **Bước 2: Tạo `package.json` đúng như sau.** Không có trường `version`, để khỏi lẫn với `APP_VERSION`. (Đã thử trên máy này: lệnh `test` dạng này chạy đúng qua npm trên Windows.)
  ```json
  {
    "name": "flashcard",
    "private": true,
    "type": "module",
    "description": "App flashcard ôn tập lặp lại ngắt quãng (FSRS), chạy offline",
    "scripts": {
      "start": "node tools/serve.mjs",
      "test": "node --test \"tests/**/*.test.js\""
    }
  }
  ```
- [ ] **Bước 3: Tạo `.gitignore`:**
  ```
  node_modules/
  *.csv
  *.webp
  *.apkg
  flashcard-backup-*.json
  ban-that/
  ban-thu/
  .env
  ```
- [ ] **Bước 4: Viết test `tests/serve.test.js`:**
  ```js
  import path from 'node:path';
  import { contentTypeFor, resolveSafePath } from '../tools/static-paths.mjs';

  test('trả đúng kiểu file', () => {
    assert.equal(contentTypeFor('index.html'), 'text/html; charset=utf-8');
    assert.equal(contentTypeFor('js/main.js'), 'text/javascript; charset=utf-8');
    assert.equal(contentTypeFor('tools/serve.mjs'), 'text/javascript; charset=utf-8');
    assert.equal(contentTypeFor('css/base.css'), 'text/css; charset=utf-8');
    assert.equal(contentTypeFor('a.json'), 'application/json; charset=utf-8');
    assert.equal(contentTypeFor('manifest.webmanifest'), 'application/manifest+json');
    assert.equal(contentTypeFor('f.woff2'), 'font/woff2');
    assert.equal(contentTypeFor('i.png'), 'image/png');
    assert.equal(contentTypeFor('i.svg'), 'image/svg+xml');
    assert.equal(contentTypeFor('i.webp'), 'image/webp');
    assert.equal(contentTypeFor('x.la'), 'application/octet-stream');
  });

  test('đường dẫn an toàn; đường dẫn kết thúc bằng / thì lấy index.html', () => {
    const root = path.resolve('thu-muc-goc');
    assert.equal(resolveSafePath(root, '/'), path.join(root, 'index.html'));
    assert.equal(resolveSafePath(root, '/docs/mockups/'), path.join(root, 'docs', 'mockups', 'index.html'));
    assert.equal(resolveSafePath(root, '/js/main.js'), path.join(root, 'js', 'main.js'));
    assert.equal(resolveSafePath(root, '/%E1%BA%A3nh.png'), path.join(root, 'ảnh.png'));
    assert.equal(resolveSafePath(root, '/../bi-mat.txt'), null);
    assert.equal(resolveSafePath(root, '/..%2Fbi-mat.txt'), null);
    assert.equal(resolveSafePath(root, '/.git/config'), null);
  });
  ```
- [ ] **Bước 5:** `npm test` → FAIL: không tìm thấy `tools/static-paths.mjs`.
- [ ] **Bước 6: Viết `tools/static-paths.mjs` và `tools/serve.mjs`.**
  - `resolveSafePath`: giải mã `%xx`; kết thúc bằng `/` thì thêm `index.html`; trả `null` nếu đường dẫn ra ngoài `rootDir`, hoặc có đoạn nào bắt đầu bằng `.` (chặn `..` và `.git`).
  - `serve.mjs`: dùng `node:http` và `node:fs`, phục vụ thư mục gốc của repo; nghe ở `127.0.0.1`, cổng `8080`; mọi phản hồi có `Cache-Control: no-store`; nếu đường dẫn là thư mục mà thiếu `/` ở cuối thì chuyển hướng 301 sang có `/`; không có file thì trả 404 kèm chữ "Không tìm thấy".
  - Cổng bận (`EADDRINUSE`): in "Cổng 8080 đang bận. Có thể npm start đang chạy ở cửa sổ khác. Hãy tắt nó rồi chạy lại." rồi thoát với mã 1. **Không** tự đổi sang cổng khác, vì đổi cổng là sang địa chỉ gốc khác và mất dữ liệu thử.
  - Chạy được thì in: "Đang chạy: http://localhost:8080  (Ctrl+C để dừng)".
- [ ] **Bước 7:** `npm test` → PASS.
- [ ] **Bước 8: Thử máy chủ.** Chạy `npm start` ở chế độ nền, rồi `curl -sI http://localhost:8080/package.json`. Mong đợi: mã `200`, `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`. Tắt máy chủ.
- [ ] **Bước 9: Commit** `Thêm máy chủ localhost cổng 8080, cấu hình npm và .gitignore`.

### Task 2: Mẫu giao diện iOS (3 biến thể × 3 màn hình, sáng và tối) — ĐIỂM DỪNG 1

**File:**
- Tạo trong `lib/`: `katex/` (`katex.esm.js`, `katex.min.css`, `fonts/` gồm 20 file `.woff2`, `LICENSE`); `highlight/` (`core.min.js`, `languages/c.min.js`, `languages/cpp.min.js`, `LICENSE`); `fonts/inter/` (`inter-latin-wght-normal.woff2`, `inter-vietnamese-wght-normal.woff2`, `inter-greek-wght-normal.woff2`, `LICENSE`); `phosphor/` (`regular/*.svg`, `fill/*.svg` của các biểu tượng mẫu dùng, `LICENSE`)
- Tạo trong `docs/mockups/`: `index.html`, `shared/mockup.js`, `shared/mach-rc.svg`, và ba thư mục `a-co-dien/`, `b-liquid-glass/`, `c-ghi-chu/`, mỗi thư mục có `home.html`, `review.html`, `editor.html`, `style.css`
- Sửa (sau khi người dùng chọn): `docs/design.md` mục 13.3

**Giao diện lập trình:**
- Cung cấp: các file trong `lib/` ở trên. Task 3, 4, 5, 11 dùng đúng các đường dẫn này.

- [ ] **Bước 1: Tải gói vào một thư mục tạm** (không bao giờ tải vào repo):
  ```
  npm pack katex@0.19.1 @highlightjs/cdn-assets@11.12.0 @fontsource-variable/inter@5.3.1 @phosphor-icons/core@2.1.1 --pack-destination <thư mục tạm>
  ```
  Giải nén mỗi gói vào một thư mục riêng: `tar -xzf <gói>.tgz -C <thư mục riêng>`.
- [ ] **Bước 2: Chép file vào `lib/`:**
  - KaTeX: `dist/katex.mjs` → `lib/katex/katex.esm.js`; `dist/katex.min.css`; `dist/fonts/*.woff2` (20 file); `LICENSE`.
  - highlight.js: `es/core.min.js` → `lib/highlight/core.min.js`; `es/languages/c.min.js` và `cpp.min.js` → `lib/highlight/languages/`; `LICENSE`.
  - Inter: `files/inter-latin-wght-normal.woff2`, `files/inter-vietnamese-wght-normal.woff2`, `files/inter-greek-wght-normal.woff2`, `LICENSE` → `lib/fonts/inter/`. Ghi lại dải `unicode-range` của ba bộ chữ này (lấy trong file CSS của gói) để dùng cho `@font-face`.
  - Phosphor: với mỗi biểu tượng mẫu dùng, chép `assets/regular/<tên>.svg` và `assets/fill/<tên>.svg` vào `lib/phosphor/regular/` và `lib/phosphor/fill/`; chép `LICENSE`.
- [ ] **Bước 3: Gọi skill `taste-skill:design-taste-frontend`.** Chỉ áp dụng phần ghi ở design.md mục 13.4; bỏ hero, moment, shader và gate.
- [ ] **Bước 4: Làm mẫu.** Ba biến thể theo bảng ở design.md mục 13.3. Mỗi biến thể có 3 trang:
  - `home.html`: "Hôm nay cần ôn · 63 thẻ (43 ôn lại · 20 mới)"; nút "Ôn ngay" kèm gợi ý phím Enter; "Backup: 5 phút trước"; cây thư mục như mục 9.1 (Kỳ 20261 › Trường điện từ › Chương 1, Chương 2; Xử lý tín hiệu số; Tiếng Nhật › N5), mỗi thư mục có số thẻ đến hạn; các nút Tạo thẻ (N), Nhập CSV (I), Danh sách thẻ (D), Cài đặt (C).
  - `review.html`: mặt hỏi "Tần số cắt của mạch lọc RC thông thấp?"; mặt đáp `$f_c = \frac{1}{2\pi RC}$`, chú thích "R tính bằng Ω, C tính bằng F", ảnh `shared/mach-rc.svg`; bốn nút "Quên · 1 phút", "Khó · 6 phút", "Nhớ · 10 phút", "Dễ · 8 ngày" (số thật của ts-fsrs 6.0.1 cho thẻ mới); gợi ý phím 1–4 và Space; bấm Space để lật.
  - `editor.html`: bố cục mục 9.3; segmented control "Cơ bản | 2 chiều" và "Chiều xuôi | Chiều ngược"; có ví dụ code C:
    ```c
    // Bật LED ở chân PA5 (STM32)
    GPIOA->ODR |= (1 << 5);
    ```
    và công thức `$\nabla \times \mathbf{E} = -\frac{\partial \mathbf{B}}{\partial t}$`.
  - Mỗi trang có segmented control "Sáng | Tối" ở góc, để đổi chế độ ngay trên trang.
  - `shared/mach-rc.svg`: sơ đồ mạch lọc RC thông thấp tự vẽ (nguồn vào, R nối tiếp, C xuống đất, điểm ra), nét vẽ dùng `currentColor` để đổi màu theo chế độ.
  - `shared/mockup.js`: hiển thị mọi phần tử có `data-tex` bằng KaTeX (`../../lib/katex/katex.esm.js`), tô màu mọi `pre code` bằng highlight.js, và đổi chế độ sáng/tối.
  - `index.html`: liệt kê 9 trang; mỗi biến thể có một dòng tả cảm giác.
- [ ] **Bước 5: Tự kiểm** từng trang qua `npm start`: chữ có dấu hiện đúng font Inter (không lẫn font dự phòng); không chữ nào dưới 13 px; kính chỉ có ở thanh điều hướng và bảng nổi; cả sáng lẫn tối đều dễ đọc.
- [ ] **Bước 6: Commit** `Thêm ba biến thể mẫu giao diện phong cách iOS để chọn` (gồm cả các thư mục mới trong `lib/`).
- [ ] **Bước 7: ĐIỂM DỪNG 1.** Nhờ người dùng mở `http://localhost:8080/docs/mockups/` trên Edge, xem 9 trang ở cả sáng và tối. Hỏi **một câu**: chọn biến thể nào, hoặc trộn phần nào của biến thể nào. Chờ trả lời.
- [ ] **Bước 8:** Ghi lựa chọn vào design.md mục 13.3 (thêm dòng "**Biến thể đã chọn:** …"). Commit `Ghi biến thể giao diện đã chọn`.

---

## Bước 1 — Khung

### Task 3: Chép thư viện còn lại, `lib/README.md`, test thư viện và đường dẫn import

**File:**
- Tạo: `lib/ts-fsrs/index.umd.js`, `lib/ts-fsrs/fsrs.js`, `lib/ts-fsrs/LICENSE`, `lib/marked/marked.esm.js`, `lib/marked/LICENSE.md`, `lib/idb/idb.js`, `lib/idb/LICENSE`, `lib/README.md`, `tests/lib.test.js`, `tests/imports.test.js`

**Giao diện lập trình:**
- Cung cấp: `lib/ts-fsrs/fsrs.js` xuất mặc định object `FSRS` (có `fsrs`, `generatorParameters`, `createEmptyCard`, `Rating`, `State`); `lib/marked/marked.esm.js` xuất `Marked`; `lib/idb/idb.js` xuất `openDB`, `deleteDB`; `lib/katex/katex.esm.js` xuất mặc định `katex`; `lib/highlight/core.min.js` xuất mặc định `hljs`.

- [ ] **Bước 1: Viết test `tests/lib.test.js`:**
  ```js
  test('ts-fsrs nạp qua file bọc', async () => {
    const FSRS = (await import('../lib/ts-fsrs/fsrs.js')).default;
    for (const name of ['fsrs', 'generatorParameters', 'createEmptyCard']) assert.equal(typeof FSRS[name], 'function');
    assert.equal(FSRS.Rating.Good, 3);
  });
  test('KaTeX hiển thị công thức', async () => {
    const katex = (await import('../lib/katex/katex.esm.js')).default;
    assert.match(katex.renderToString('f_c = \\frac{1}{2\\pi RC}'), /class="katex"/);
  });
  test('marked chuyển Markdown', async () => {
    const { Marked } = await import('../lib/marked/marked.esm.js');
    assert.equal(new Marked().parse('**a**').trim(), '<p><strong>a</strong></p>');
  });
  test('highlight.js tô màu C', async () => {
    const hljs = (await import('../lib/highlight/core.min.js')).default;
    hljs.registerLanguage('c', (await import('../lib/highlight/languages/c.min.js')).default);
    assert.match(hljs.highlight('int main(void) { return 0; }', { language: 'c' }).value, /hljs-type/);
  });
  test('idb nạp được', async () => {
    const idb = await import('../lib/idb/idb.js');
    assert.equal(typeof idb.openDB, 'function');
  });
  ```
- [ ] **Bước 2: Viết test `tests/imports.test.js`:** đọc mọi file `.js` trong `js/` (cả thư mục con) và `lib/ts-fsrs/fsrs.js`. Với mọi `import … from '<x>'`, `import '<x>'` và `import('<x>')`, khẳng định `<x>` bắt đầu bằng `./` hoặc `../`. Khi `js/` chưa có file nào, test vẫn PASS.
- [ ] **Bước 3:** `npm test` → FAIL ở `lib.test.js` (chưa có file thư viện).
- [ ] **Bước 4: Chép thư viện.** Tải bằng `npm pack ts-fsrs@6.0.1 marked@18.4.1 idb@8.0.4` vào thư mục tạm, giải nén, rồi:
  - ts-fsrs: `dist/index.umd.js`, `LICENSE` → `lib/ts-fsrs/`; viết `lib/ts-fsrs/fsrs.js` (bản này đã chạy thử trong Node 26):
    ```js
    // File bọc (tự viết). Bản .mjs của ts-fsrs 6.0.1 import gói khác bằng tên gói,
    // nên không chạy được khi không có bước build. Bản UMD đã gộp đủ và tự gắn vào
    // globalThis.FSRS; file này chỉ xuất lại object đó dưới dạng ES module.
    import './index.umd.js';
    const FSRS = globalThis.FSRS;
    export default FSRS;
    ```
  - marked: `lib/marked.esm.js` → `lib/marked/marked.esm.js`; `LICENSE.md`.
  - idb: `build/index.js` → `lib/idb/idb.js`; `LICENSE`.
- [ ] **Bước 5: Viết `lib/README.md`:** bảng gồm thư viện, phiên bản, license, gói npm, file đã chép (và tên mới nếu đổi tên); ghi chú về file bọc của ts-fsrs; danh sách biểu tượng Phosphor đã chép; mục "Cập nhật thư viện": tải bằng `npm pack` vào thư mục tạm → chép file → `npm test` → thử trên Edge → commit. Ghi cả KaTeX, highlight.js, Inter, Phosphor đã chép ở Task 2.
- [ ] **Bước 6:** `npm test` → PASS.
- [ ] **Bước 7: Commit** `Chép ts-fsrs, marked, idb vào lib/ và ghi nguồn, license`.

### Task 4: Trang app, môi trường, thanh nhãn, màu sáng/tối

**File:**
- Tạo: `js/env.js`, `tests/env.test.js`, `index.html`, `css/tokens.css`, `css/fonts.css`, `css/base.css`, `js/ui/theme.js`, `js/main.js`, `tests/contrast.test.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Cung cấp: `detectEnvironment({ hostname }) → Env`.
- Cung cấp (`js/ui/theme.js`): `applyTheme(theme: 'auto'|'light'|'dark') → void`. Hàm này đặt `data-theme` trên `<html>` (bỏ thuộc tính nếu là `'auto'`) và chép giá trị vào `localStorage['flashcard-theme']`.
- Cung cấp: `index.html` có `<div id="env-bar" hidden>`, `<header id="nav-bar">`, `<main id="app">`.
- Cung cấp: tên biến CSS chính thức trong `tokens.css`. Các task sau chỉ dùng biến, không viết mã màu hay số đo trực tiếp:
  `--space-1` … `--space-8` (4/8/12/16/24/32/48/64 px), `--radius-s`, `--radius-m`, `--radius-l`, `--font-ui`, `--font-code`, `--text-body` (≥ 16 px), `--text-small` (≥ 13 px), `--text-title`, `--text-large-title`, `--color-bg`, `--color-surface`, `--color-surface-grouped`, `--color-text`, `--color-text-secondary`, `--color-separator`, `--color-accent`, `--color-danger`, `--color-warning`, `--color-success`, `--glass-bg`, `--glass-border`, `--glass-blur`, `--dur-in` (150ms), `--dur-out` (120ms), `--dur-press` (90ms), `--ease-out`, `--dur-spring`, `--ease-spring`. Thêm biến mới thì ghi chú ở đầu `tokens.css`.

- [ ] **Bước 1: Viết test `tests/env.test.js`:**
  ```js
  import { detectEnvironment } from '../js/env.js';

  test('localhost là bản thử', () => {
    assert.deepEqual(detectEnvironment({ hostname: 'localhost' }),
      { kind: 'test', label: 'BẢN THỬ - localhost', titlePrefix: '[THỬ] ', backupSubfolder: 'ban-thu' });
  });
  test('127.0.0.1 là bản thử, nhãn ghi đúng tên máy', () => {
    const env = detectEnvironment({ hostname: '127.0.0.1' });
    assert.equal(env.label, 'BẢN THỬ - 127.0.0.1');
    assert.equal(env.backupSubfolder, 'ban-thu');
  });
  test('hypermutekiii.github.io là bản thật, không phân biệt hoa thường', () => {
    const real = { kind: 'real', label: null, titlePrefix: '', backupSubfolder: 'ban-that' };
    assert.deepEqual(detectEnvironment({ hostname: 'hypermutekiii.github.io' }), real);
    assert.deepEqual(detectEnvironment({ hostname: 'HyperMutekiii.GitHub.io' }), real);
  });
  test('địa chỉ lạ thì không rõ môi trường, không backup tự động', () => {
    assert.deepEqual(detectEnvironment({ hostname: 'example.com' }),
      { kind: 'unknown', label: 'KHÔNG RÕ MÔI TRƯỜNG', titlePrefix: '[?] ', backupSubfolder: null });
  });
  ```
- [ ] **Bước 2: Viết test `tests/contrast.test.js`.** Đọc `css/tokens.css`; với mỗi biến viết dạng `light-dark(<màu sáng>, <màu tối>)` (màu dạng `#rrggbb`, `rgb()` hoặc `rgba()`), tính tỉ lệ tương phản theo công thức WCAG 2.x. Khẳng định, ở cả sáng lẫn tối:
  - `--color-text` trên `--color-bg`, `--color-surface`, `--color-surface-grouped`: ≥ 7;
  - `--color-text-secondary` trên ba nền đó: ≥ 4,5;
  - `--color-text` trên `--glass-bg` đã phủ lên nền trắng `#ffffff`, và đã phủ lên nền đen `#000000` (trộn theo alpha): cả hai ≥ 4,5;
  - chữ trắng `#ffffff` trên `--color-accent` (nút chính): ≥ 4,5.
- [ ] **Bước 3:** `npm test` → FAIL (chưa có `js/env.js` và `css/tokens.css`).
- [ ] **Bước 4: Viết `js/env.js`** theo test. So sánh `hostname` sau khi đổi về chữ thường.
- [ ] **Bước 5: Viết `css/tokens.css`** từ biến thể đã chọn ở Task 2:
  - `:root { color-scheme: light dark; }`, `:root[data-theme="light"] { color-scheme: light; }`, `:root[data-theme="dark"] { color-scheme: dark; }`; mọi màu viết dạng `light-dark(…, …)`;
  - `--ease-spring` là một hàm `linear()` mô phỏng lò xo tắt dần nhanh (gần như không nảy), tính sẵn bằng một script Node nhỏ chạy trong thư mục tạm;
  - `@media (prefers-reduced-motion: reduce)` đặt mọi thời gian chuyển động về `0.01ms`;
  - `@media (prefers-reduced-transparency: reduce)` đặt `--glass-bg` thành màu đặc và `--glass-blur: 0px`.
- [ ] **Bước 6: Viết `css/fonts.css` và `css/base.css`.** `fonts.css` khai báo `@font-face` cho Inter: `font-weight: 100 900`, ba bộ chữ `latin`, `vietnamese` và `greek` với `unicode-range` lấy từ gói, `font-display: swap`. `base.css` gồm: đặt lại mặc định, kiểu chữ, nút, ô nhập, vòng sáng khi focus bằng bàn phím, thanh nhãn môi trường.
- [ ] **Bước 7: Viết `index.html`, `js/ui/theme.js`, `js/main.js`.**
  - `index.html`: `lang="vi"`; nạp `lib/katex/katex.min.css`, `css/tokens.css`, `css/fonts.css`, `css/base.css`; một đoạn script nhỏ ngay trong `<head>` đọc `localStorage['flashcard-theme']` và đặt `data-theme` trước khi trang hiện (để không nháy màu); `<script type="module" src="js/main.js">`.
  - `js/main.js`: gọi `detectEnvironment(location)`, hiện `#env-bar` với `label` (bản thử: thanh màu cam; không rõ môi trường: thanh đỏ); đặt `document.title = titlePrefix + 'Flashcard'`; tạm hiện "Đang khởi động…" trong `#app`.
- [ ] **Bước 8:** `npm test` → PASS.
- [ ] **Bước 9: Tạo `docs/kiem-thu/chang-1.md`** với tiêu đề "Việc cần thử trên Edge, chặng 1" (mỗi task có giao diện thêm một mục), và mục Task 4:
  1. `npm start`, mở `http://localhost:8080`: thanh "BẢN THỬ - localhost" ở trên cùng; tab ghi "[THỬ] Flashcard".
  2. Mở `http://127.0.0.1:8080`: thanh ghi "BẢN THỬ - 127.0.0.1".
  3. Cài đặt Windows → Cá nhân hóa → Màu → đổi giữa Sáng và Tối: trang đổi màu theo.
  4. Cài đặt Windows → Trợ năng → Hiệu ứng hình ảnh → tắt "Hiệu ứng hoạt ảnh": trang không còn chuyển động trượt.
- [ ] **Bước 10: Commit** `Thêm trang app, nhãn môi trường, màu sáng/tối và hệ thống token giao diện`.

### Task 5: Điều hướng, phím tắt, biểu tượng, bảng trượt, khóa một cửa sổ

**File:**
- Tạo: `js/app-state.js`, `js/ui/router.js`, `tests/router.test.js`, `js/ui/screens/index.js`, `js/ui/screens/placeholder.js`, `js/ui/keys.js`, `tests/keys.test.js`, `js/ui/icons.js`, `tests/icons.test.js`, `js/ui/components/dialog.js`, `js/ui/components/toast.js`, `js/ui/single-window.js`, `css/components.css`
- Sửa: `js/main.js`, `index.html` (nạp `css/components.css`), `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Cung cấp (`router.js`): `parseRoute(hash: string) → { name, params }`; `routeHref(name, params = {}) → string`; `startRouter(root: HTMLElement) → void`; `navigate(name, params = {}) → void`; `setNavBar({ title, back?: { label, href }, actions?: HTMLElement[] }) → void` (thanh điều hướng mờ kính; tiêu đề lớn thu nhỏ khi cuộn, làm bằng CSS scroll-driven animation; khi giảm chuyển động thì đổi ngay).
- Cung cấp (`screens/index.js`): `SCREENS = { home, review, editor, browse, import, settings, restore }`, mỗi giá trị là một hàm `() => import('./<file>.js')`. Màn hình chưa làm thì trỏ tới `placeholder.js` (chữ "Màn hình này sẽ có ở bước sau").
- Cung cấp (`keys.js`): `bindKeys(bindings: Array<{ key, ctrl?, shift?, allowInInput?, allowRepeat?, handler }>) → () => void`. Quy tắc: bỏ qua khi `e.isComposing`; bỏ qua khi focus đang ở `input`, `textarea`, `select` hay `[contenteditable]`, trừ khi `allowInInput`; bỏ qua phím tự lặp (`e.repeat`), trừ khi `allowRepeat`; chữ cái so không phân biệt hoa thường; `ctrl` phải khớp đúng (Ctrl hoặc Cmd); `shift` chỉ xét khi binding có ghi. Các quy tắc này nằm trong hàm thuần `matchBinding(binding, { key, ctrlKey, metaKey, shiftKey, repeat, isComposing, targetTag, targetEditable }) → boolean` (cũng được xuất ra), để test được bằng Node; `bindKeys` chỉ đọc sự kiện rồi gọi hàm này.
- Cung cấp (`icons.js`): `icon(name: string, { fill = false, label = null } = {}) → HTMLSpanElement`. Trả về `<span class="icon">` tô bằng `mask-image` trỏ tới `lib/phosphor/<regular|fill>/<name>.svg`; đường dẫn tính bằng `new URL(…, import.meta.url)`; không có `label` thì đặt `aria-hidden="true"`.
- Cung cấp (`components/dialog.js`). Mọi hộp thoại là bảng trượt dùng `<dialog>`, nổi giữa khi màn hình rộng; Esc là hủy:
  - `confirmDialog({ title, message, confirmLabel = 'Đồng ý', cancelLabel = 'Hủy', danger = false }) → Promise<boolean>`
  - `choiceDialog({ title, message, choices: Array<{ id, label, danger? }> }) → Promise<string | null>`
  - `typedConfirmDialog({ title, message, phrase }) → Promise<boolean>` (nút xác nhận chỉ bật khi gõ đúng `phrase`)
  - `promptDialog({ title, label, value = '', placeholder = '', validate = null }) → Promise<string | null>` (nếu có `validate(value) → string | null`, câu lỗi nó trả về hiện ngay dưới ô và hộp thoại chưa đóng)
- Cung cấp (`components/toast.js`): `showToast(message, { kind = 'info', timeoutMs = 4000 } = {}) → void`, với `kind` là `'info' | 'success' | 'warning' | 'danger'`.
- Cung cấp (`js/app-state.js`, nằm ngoài `ui/` vì cả lớp `data` lẫn `ui` dùng; không đụng DOM): `appState = { env: null, isReviewing: false }`; `appEvents` (một `EventTarget`) với các sự kiện `data-changed`, `review-ended`, `backup-status`.
- Cung cấp (`single-window.js`): `acquireWindowLock({ onLost }) → Promise<boolean>`; `takeOverWindowLock({ onLost }) → Promise<void>`. Tên khóa: `flashcard-app-cua-so`.

- [ ] **Bước 1: Viết test `tests/router.test.js`:**
  ```js
  import { parseRoute, routeHref } from '../js/ui/router.js';

  test('đọc địa chỉ', () => {
    const cases = [
      ['', 'home', {}], ['#', 'home', {}], ['#/', 'home', {}],
      ['#/on-tap', 'review', { deckId: null }], ['#/on-tap/d1', 'review', { deckId: 'd1' }],
      ['#/the/moi', 'editor', { noteId: null }], ['#/the/n1', 'editor', { noteId: 'n1' }],
      ['#/danh-sach', 'browse', { deckId: null }], ['#/danh-sach/d1', 'browse', { deckId: 'd1' }],
      ['#/nhap-csv', 'import', {}], ['#/cai-dat', 'settings', {}], ['#/khoi-phuc', 'restore', {}],
    ];
    for (const [hash, name, params] of cases) assert.deepEqual(parseRoute(hash), { name, params }, hash);
  });
  test('địa chỉ lạ', () => {
    assert.deepEqual(parseRoute('#/khong-co'), { name: 'not-found', params: { path: '/khong-co' } });
  });
  test('routeHref là chiều ngược của parseRoute', () => {
    assert.equal(routeHref('review', { deckId: 'd1' }), '#/on-tap/d1');
    assert.equal(routeHref('editor', { noteId: null }), '#/the/moi');
    assert.equal(routeHref('home'), '#/');
    assert.deepEqual(parseRoute(routeHref('browse', { deckId: 'd 1' })), { name: 'browse', params: { deckId: 'd 1' } });
  });
  ```
- [ ] **Bước 2: Viết test `tests/icons.test.js`:** quét mọi file `.js` trong `js/ui/` tìm `icon('<tên>'`; khẳng định có cả `lib/phosphor/regular/<tên>.svg` lẫn `lib/phosphor/fill/<tên>.svg`.
- [ ] **Bước 3: Viết test `tests/keys.test.js`:**
  ```js
  import { matchBinding } from '../js/ui/keys.js';
  const ev = (over) => ({ key: '3', ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, isComposing: false,
    targetTag: 'BODY', targetEditable: false, ...over });

  test('giữ phím lâu (tự lặp) thì bỏ qua, trừ khi cho phép', () => {
    assert.equal(matchBinding({ key: '3' }, ev({ repeat: true })), false);
    assert.equal(matchBinding({ key: '3', allowRepeat: true }, ev({ repeat: true })), true);
  });
  test('đang gõ trong ô nhập thì phím một chữ cái không có tác dụng', () => {
    assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', targetTag: 'TEXTAREA' })), false);
    assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', targetEditable: true })), false);
    assert.equal(matchBinding({ key: 'Enter', ctrl: true, allowInInput: true }, ev({ key: 'Enter', ctrlKey: true, targetTag: 'TEXTAREA' })), true);
  });
  test('bộ gõ tiếng Việt đang ghép chữ thì bỏ qua', () => {
    assert.equal(matchBinding({ key: 'd' }, ev({ key: 'd', isComposing: true })), false);
  });
  test('chữ cái không phân biệt hoa thường; Ctrl phải khớp đúng', () => {
    assert.equal(matchBinding({ key: 'n' }, ev({ key: 'N' })), true);
    assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', ctrlKey: true })), false);
    assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'z' })), false);
    assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'Z', ctrlKey: true })), true);
  });
  ```
- [ ] **Bước 4:** `npm test` → FAIL (chưa có `router.js`, `keys.js`).
- [ ] **Bước 5: Viết code** theo phần Giao diện lập trình:
  - `startRouter`: nghe sự kiện `hashchange`. Trước khi rời màn hình, gọi `beforeLeave()` của màn hình hiện tại; nếu nhận `false` thì đặt lại địa chỉ cũ (có cờ để không chạy lại vòng đổi màn hình). Sau đó gọi `unmount()`, xóa `#app`, `await SCREENS[name]()`, rồi `mount(root, params)`. Màn hình con có nút quay lại "‹ Trang chính". Ở màn hình con, Esc (khi không có bảng trượt nào đang mở) là quay lại.
  - `single-window.js`: gọi `navigator.locks.request(tên, { ifAvailable: true }, …)` và giữ khóa bằng một Promise không bao giờ xong. Khi cửa sổ khác giành khóa (`steal: true`), Promise của `request` báo lỗi `AbortError`; lúc đó gọi `onLost()`.
  - `main.js`: không lấy được khóa thì `#app` hiện "App đang mở ở cửa sổ khác" và nút "Dùng ở đây" (gọi `takeOverWindowLock` rồi tải lại trang). Khi `onLost` chạy: dừng router và hiện đúng màn hình đó. Lấy được khóa thì `startRouter(#app)`.
  - Bảng trượt và chuyển màn hình dùng `--ease-spring` và `--dur-spring`. Kính (`--glass-bg`, `backdrop-filter`) chỉ dùng ở thanh điều hướng và bảng trượt.
- [ ] **Bước 6:** `npm test` → PASS.
- [ ] **Bước 7: Ghi `docs/kiem-thu/chang-1.md` mục Task 5:**
  1. Gõ địa chỉ `#/cai-dat`, rồi `#/danh-sach`: thấy màn hình tạm có tiêu đề lớn; cuộn xuống thì tiêu đề thu vào thanh trên. Esc quay về trang chính.
  2. Mở tab thứ hai cùng địa chỉ: tab đó báo "App đang mở ở cửa sổ khác". Bấm "Dùng ở đây": tab đầu chuyển sang báo như vậy, tab thứ hai chạy bình thường.
- [ ] **Bước 8: Commit** `Thêm điều hướng, phím tắt, biểu tượng, bảng trượt và khóa một cửa sổ`.

### Task 6: Trang thử ghi file vào Google Drive

**File:**
- Tạo: `tools/thu-thu-muc.html` (một file; script module viết ngay trong trang)
- Sửa (sau khi có kết quả): `docs/design.md` mục 16

**Giao diện lập trình:** không có. Đây là trang thử, không dùng lại.

- [ ] **Bước 1: Viết `tools/thu-thu-muc.html`.** Trang có 4 nút và một khung nhật ký (tiếng Việt):
  1. "Chọn thư mục": `showDirectoryPicker({ id: 'thu-thu-muc', mode: 'readwrite' })`; lưu handle vào IndexedDB tên **`thu-thu-muc`** (không bao giờ đụng tới `flashcard-app`).
  2. "Ghi file thử": trong thư mục con `thu-ghi/`, ghi `lan-<HHmmss>.json` khoảng 1 MB, rồi ghi đè `moi-nhat.json` bằng `createWritable()`; in thời gian ghi (ms).
  3. "Đọc lại": đọc `thu-ghi/moi-nhat.json`, in kích thước và 80 ký tự đầu.
  4. "Kiểm tra quyền": lấy handle từ IndexedDB, in kết quả `queryPermission({ mode: 'readwrite' })`. Nếu kết quả là `prompt`, hiện nút "Xin quyền" gọi `requestPermission`.
- [ ] **Bước 2: Tự kiểm** với một thư mục thường (không phải Google Drive): 4 nút đều chạy, nhật ký không báo lỗi.
- [ ] **Bước 3: Commit** `Thêm trang thử ghi file vào thư mục Google Drive`.
- [ ] **Bước 4: Ghi `docs/kiem-thu/chang-1.md` mục Task 6** (người dùng thử ở Mốc 1), tại `http://localhost:8080/tools/thu-thu-muc.html`:
  1. Chọn một thư mục trong Google Drive (ổ `G:` nếu Drive đang để chế độ "Truyền trực tuyến"), bấm Ghi, rồi Đọc lại.
  2. Mở drive.google.com: đã thấy `thu-ghi/` và các file chưa?
  3. Tải lại trang, bấm "Kiểm tra quyền" rồi "Xin quyền": Edge có hiện lựa chọn "Cho phép mỗi lần truy cập" không? Đóng hẳn Edge, mở lại, kiểm tra quyền lần nữa.
  4. Nếu bước 1 lỗi: chuyển Google Drive sang chế độ "Phản chiếu tệp" rồi thử lại.
  5. Thử xong thì xóa thư mục `thu-ghi/` trong Drive.

### MỐC 1: có khung app theo mẫu đã chọn

- [ ] **Bước 1:** `npm test` → PASS. Gộp các mục Task 4, 5, 6 trong `docs/kiem-thu/chang-1.md` thành **một danh sách thử ngắn** (không quá 10 dòng), đưa người dùng. Hỏi **một câu**: kết quả thế nào, nhất là phần ghi file vào Google Drive. Chờ trả lời.
- [ ] **Bước 2:** Sửa những gì người dùng báo lỗi (mỗi lỗi một commit). Ghi kết quả thử Google Drive vào design.md mục 16 (dòng "Kết quả thử ngày …"), commit `Ghi kết quả thử ghi Google Drive`.
- [ ] **Bước 3:** Nếu ghi file thất bại ở cả hai chế độ của Drive: **không làm tiếp Bước 7 (backup)** mà bàn lại với người dùng cách backup (dự phòng: chỉ xuất file bằng tay). Các bước 2–6 không phụ thuộc kết quả này nên vẫn làm tiếp.

---

## Bước 2 — Dữ liệu

### Task 7: Schema v1, bước nâng cấp, file backup mẫu v1

**File:**
- Tạo: `js/core/schema.js`, `js/core/migrations.js`, `tests/fixtures/backup-v1.json`, `tests/helpers/factories.js`, `tests/schema.test.js`, `tests/migrations.test.js`

**Giao diện lập trình:**
- Cung cấp (`schema.js`): `SCHEMA_VERSION = 1`; `DB_NAME = 'flashcard-app'`; `STORE_NAMES = ['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media', 'local']`; `DEFAULT_SETTINGS`; `normalizeSettings(raw?: object) → Settings` (lấy mặc định, đè bằng `raw`, giữ cả khóa lạ, chép mảng ra bản mới).
- Cung cấp (`migrations.js`): `MIGRATIONS: Array<{ version, createStores: StoreSpec[], migrateDump(dump) → dump }>`, với `StoreSpec = { name, keyPath?, indexes?: Array<[indexName, keyPath, options?]> }`; `migrateDump(dump: Dump, fromVersion: number) → Dump` chạy lần lượt `migrateDump` của các bản có `version > fromVersion`; nếu `fromVersion > SCHEMA_VERSION` thì ném lỗi có chữ "mới hơn".
- Cung cấp (`tests/helpers/factories.js`): `makeDeck(over)`, `makeNote(over)`, `makeCard(over)`, `makeLog(over)`. Mỗi hàm trả một bản ghi đủ trường theo "Kiểu dữ liệu", rồi đè bằng `over`. Ngày mặc định `'2026-12-10T13:00:00.000Z'`. `makeCard` mặc định là thẻ mới (`state: 0`, `due = createdAt`). Nếu `over.fsrs` có thì dùng nguyên `fsrs` đó; các khóa FSRS viết lẻ (`state`, `due`, `stability`, `difficulty`, `last_review`, `learning_steps`, `scheduled_days`, `reps`, `lapses`) thì đè vào `fsrs`. `makeLog({ prevState })` đặt `fsrsLog.state = prevState`.

- [ ] **Bước 1: Viết test `tests/schema.test.js`:**
  ```js
  import { SCHEMA_VERSION, DB_NAME, STORE_NAMES, DEFAULT_SETTINGS, normalizeSettings } from '../js/core/schema.js';

  test('hằng số không đổi', () => {
    assert.equal(SCHEMA_VERSION, 1);
    assert.equal(DB_NAME, 'flashcard-app');
    assert.deepEqual(STORE_NAMES, ['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media', 'local']);
  });
  test('cài đặt mặc định đúng mục 7.3', () => {
    assert.deepEqual(normalizeSettings(), {
      newCardsPerDay: 20, desiredRetention: 0.9, dayStartHour: 4,
      learningSteps: ['1m', '10m'], relearningSteps: ['10m'], maximumInterval: 36500,
      enableFuzz: true, theme: 'auto', reminderEnabled: false, reminderTime: '20:00',
    });
  });
  test('giữ giá trị đã có, thêm giá trị thiếu, không làm mất khóa lạ', () => {
    const s = normalizeSettings({ newCardsPerDay: 30, khoaLa: 1 });
    assert.equal(s.newCardsPerDay, 30);
    assert.equal(s.dayStartHour, 4);
    assert.equal(s.khoaLa, 1);
  });
  test('không dùng chung mảng với DEFAULT_SETTINGS', () => {
    normalizeSettings().learningSteps.push('1h');
    assert.deepEqual(DEFAULT_SETTINGS.learningSteps, ['1m', '10m']);
  });
  ```
- [ ] **Bước 2: Tạo `tests/fixtures/backup-v1.json`** theo định dạng mục 9.7. Tạo bằng một script Node nhỏ chạy một lần trong thư mục tạm, ghi `JSON.stringify(obj, null, 2) + '\n'`, để file có đúng định dạng app sẽ ghi (Task 23 so sánh từng ký tự). Nội dung:
  - `format: "flashcard-backup"`, `about` (chép đúng câu ở mục 9.7), `schemaVersion: 1`, `appVersion: "1.0.0"`, `collectionId: "00000000-0000-4000-8000-000000000001"`, `collectionCreatedAt: "2026-12-01T08:00:00.000Z"`, `environment: "ban-thu"`, `exportedAt: "2026-12-10T13:05:00.000Z"`, `counts`, `settings` (bằng mặc định), rồi `decks`, `notes`, `cards`, `reviewLogs`, `media`;
  - 2 thư mục: "Kỳ 20261" (ở gốc) và "Trường điện từ" (con của nó);
  - 2 ghi chú trong "Trường điện từ": một ghi chú `basic` có công thức ở mặt sau; một ghi chú `basic-reverse` có tag `["công thức", "thi cuối kỳ"]`, có chú thích, mặt sau chứa `![](media:<id ảnh>)`;
  - 3 thẻ: thẻ xuôi của ghi chú 1 (`state: 2`, đã ôn); thẻ xuôi của ghi chú 2 (`state: 1`); thẻ ngược của ghi chú 2 (`state: 0`, `last_review: null`);
  - 3 lần ôn: 2 lần cho thẻ của ghi chú 1 (`fsrsLog.state` lần lượt 0 và 1); 1 lần "mồ côi" có `cardId` không tồn tại (thẻ đã bị xóa; lịch sử ôn vẫn giữ);
  - 1 ảnh WebP 1×1: `dataBase64: "UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=="`; `id` là SHA-256 (hex) của các byte đó, tính bằng `node:crypto`; `mime: "image/webp"`, `width: 1`, `height: 1`, `bytes` là số byte thật;
  - `counts`: `decks 2, notes 2, cards 3, reviewLogs 3, media 1`.
  - khóa của mỗi bản ghi theo đúng thứ tự ở phần "Kiểu dữ liệu"; khóa của ảnh theo thứ tự `id, mime, width, height, bytes, createdAt, dataBase64`; `settings` lấy đúng `normalizeSettings()`.

  Mục 9.7 chưa có chỗ lưu `createdAt` của bộ dữ liệu, nên file backup thêm trường `collectionCreatedAt` ngay sau `collectionId`. Task 23 cũng dùng trường này.
- [ ] **Bước 3: Viết test `tests/migrations.test.js`:**
  ```js
  import { readdirSync, readFileSync } from 'node:fs';
  import { MIGRATIONS, migrateDump } from '../js/core/migrations.js';
  import { SCHEMA_VERSION, STORE_NAMES } from '../js/core/schema.js';
  const FIXTURES = new URL('./fixtures/', import.meta.url);
  const DATA_STORES = ['decks', 'notes', 'cards', 'reviewLogs', 'media'];

  test('bản v1 tạo đủ 7 kho và đúng các chỉ mục', () => {
    const v1 = MIGRATIONS.find((m) => m.version === 1);
    assert.deepEqual(v1.createStores.map((s) => s.name), STORE_NAMES);
    const indexNames = (name) => v1.createStores.find((s) => s.name === name).indexes.map((i) => i[0]);
    assert.deepEqual(indexNames('cards'), ['noteId', 'deckId', 'fsrs.due', 'fsrs.state']);
    assert.deepEqual(indexNames('notes'), ['deckId', 'tags', 'updatedAt']);
    assert.deepEqual(v1.createStores.find((s) => s.name === 'notes').indexes[1][2], { multiEntry: true });
  });
  test('các bản nâng cấp đánh số liên tiếp, bản cuối bằng SCHEMA_VERSION', () => {
    assert.deepEqual(MIGRATIONS.map((m) => m.version), Array.from({ length: SCHEMA_VERSION }, (_, i) => i + 1));
  });
  test('nâng cấp mọi file backup mẫu lên bản mới nhất không mất bản ghi nào', () => {
    const files = readdirSync(FIXTURES).filter((f) => /^backup-v\d+\.json$/.test(f));
    assert.ok(files.length >= 1);
    for (const f of files) {
      const b = JSON.parse(readFileSync(new URL(f, FIXTURES), 'utf8'));
      const dump = { collection: { collectionId: b.collectionId, createdAt: b.collectionCreatedAt }, settings: b.settings };
      for (const s of DATA_STORES) dump[s] = b[s];
      const out = migrateDump(dump, b.schemaVersion);
      for (const s of DATA_STORES) assert.equal(out[s].length, b.counts[s], `${f}: ${s}`);
    }
  });
  test('dữ liệu từ bản mới hơn thì từ chối', () => {
    assert.throws(() => migrateDump({ decks: [] }, SCHEMA_VERSION + 1), /mới hơn/);
  });
  ```
- [ ] **Bước 4:** `npm test` → FAIL (chưa có `schema.js`, `migrations.js`).
- [ ] **Bước 5: Viết `js/core/schema.js`** theo test, và `js/core/migrations.js` với bản v1 chép đúng như sau:
  ```js
  export const MIGRATIONS = [
    {
      version: 1,
      // Bản đầu tiên: tạo mọi kho. Tên kho và tên chỉ mục KHÔNG BAO GIỜ được đổi.
      createStores: [
        { name: 'meta' },  // khóa viết ngoài: 'collection', 'settings'
        { name: 'decks', keyPath: 'id', indexes: [['parentId', 'parentId']] },
        { name: 'notes', keyPath: 'id', indexes: [['deckId', 'deckId'], ['tags', 'tags', { multiEntry: true }], ['updatedAt', 'updatedAt']] },
        { name: 'cards', keyPath: 'id', indexes: [['noteId', 'noteId'], ['deckId', 'deckId'], ['fsrs.due', 'fsrs.due'], ['fsrs.state', 'fsrs.state']] },
        { name: 'reviewLogs', keyPath: 'id', indexes: [['cardId', 'cardId'], ['reviewedAt', 'reviewedAt']] },
        { name: 'media', keyPath: 'id' },
        { name: 'local' }, // khóa viết ngoài; kho này KHÔNG đưa vào backup
      ],
      migrateDump: (dump) => dump, // chưa có dữ liệu cũ hơn để chuyển đổi
    },
  ];
  ```
- [ ] **Bước 6: Viết `tests/helpers/factories.js`** theo phần Giao diện lập trình.
- [ ] **Bước 7:** `npm test` → PASS.
- [ ] **Bước 8: Commit** `Thêm schema dữ liệu v1, bước nâng cấp và file backup mẫu v1`.

### Task 8: Chữ tiếng Việt và cây thư mục

**File:**
- Tạo: `js/core/text.js`, `js/core/deck-tree.js`, `tests/text.test.js`, `tests/deck-tree.test.js`

**Giao diện lập trình:**
- Cung cấp (`text.js`):
  - `nfc(s) → string` (chuỗi rỗng nếu `null`/`undefined`).
  - `cleanText(s) → string`: NFC, gộp khoảng trắng liên tiếp thành một dấu cách, bỏ khoảng trắng đầu và cuối. Dùng cho tag và tên thư mục; **không** dùng cho nội dung thẻ (nội dung giữ nguyên xuống dòng).
  - `textKey(s) → string` = `cleanText(s).toLocaleLowerCase('vi')`. Dùng để so tag, tên thư mục, và mặt trước khi tìm thẻ trùng.
  - `fold(s) → string`: bỏ dấu để tìm (NFC → chữ thường → NFD → bỏ dấu → `đ` thành `d` → gộp khoảng trắng).
  - `matchesQuery(texts: string[], query: string) → boolean`: mọi từ của `fold(query)` đều có trong `fold(texts.join(' '))`; `query` rỗng thì `true`.
  - `parseTags(input: string | string[]) → string[]`: chuỗi thì tách theo dấu phẩy; `cleanText` từng tag; bỏ tag rỗng; bỏ trùng theo `textKey`, giữ cách viết gặp đầu tiên.
  - `collectTags(notes: Note[]) → string[]`: mọi tag, bỏ trùng theo `textKey`, xếp bằng `Intl.Collator('vi', { numeric: true })`.
  - `truncate(s, max) → string`: gộp khoảng trắng; dài hơn `max` thì cắt và thêm `…`.
- Cung cấp (`deck-tree.js`):
  - `compareNames(a, b) → number`, dùng `new Intl.Collator('vi', { numeric: true })`.
  - `buildDeckTree(decks) → TreeNode[]`, với `TreeNode = { deck, children: TreeNode[] }`; mọi cấp xếp bằng `compareNames`.
  - `flattenTree(tree) → Array<{ deck, depth }>`: cha trước con; thư mục gốc có `depth: 0`.
  - `subtreeIds(decks, deckId) → Set<string>`: gồm cả chính nó.
  - `deckPath(decks, deckId) → string`, ví dụ `'Kỳ 20261 > Trường điện từ'`.
  - `parseDeckPath(text) → string[]`: tách theo `>`, `cleanText` từng phần, bỏ phần rỗng.
  - `findChild(decks, parentId, name) → Deck | undefined`: so tên bằng `textKey`.
  - `planEnsurePath(decks, parts, nowIso) → { deckId, created: Deck[] }`: dùng thư mục đã có, tạo phần còn thiếu với đúng cách viết trong `parts`; `parts` rỗng thì ném lỗi.
  - `validateDeckName(decks, { name, parentId, exceptId = null }) → string | null`. Các câu báo lỗi: `'Tên thư mục không được để trống.'`, `'Tên thư mục không được chứa dấu >.'`, `'Đã có thư mục cùng tên ở đây.'`.
  - `canMoveDeck(decks, deckId, newParentId) → boolean`: không cho chuyển vào chính nó hay vào thư mục con của nó.
  - `planDeckDelete({ decks, notes, cards }, deckId) → { deckIds, noteIds, cardIds }`: cả cây con; không đụng `reviewLogs`.

- [ ] **Bước 1: Viết test `tests/text.test.js`:**
  ```js
  import { fold, matchesQuery, parseTags, textKey, collectTags, truncate } from '../js/core/text.js';

  test('tìm không dấu', () => {
    assert.equal(fold('Trường Điện Từ'), 'truong dien tu');
    assert.equal(fold('ĐỒ THỊ  Bode'), 'do thi bode');
    assert.equal(fold('Trường'.normalize('NFD')), 'truong');
    assert.ok(matchesQuery(['Trường điện từ', 'chương 2'], 'truong dien'));
    assert.ok(matchesQuery(['Trường điện từ'], ''));
    assert.ok(!matchesQuery(['Trường điện từ'], 'mach loc'));
  });
  test('tag: tách dấu phẩy, bỏ trùng không phân biệt hoa thường, giữ cách viết đầu tiên', () => {
    assert.deepEqual(parseTags('công thức, Công Thức ,thi  cuối kỳ,'), ['công thức', 'thi cuối kỳ']);
    assert.deepEqual(parseTags(['a', ' A ', 'b']), ['a', 'b']);
    assert.equal(textKey(' Thi Giữa Kỳ '), 'thi giữa kỳ');
  });
  test('collectTags bỏ trùng và xếp hiểu số', () => {
    assert.deepEqual(collectTags([{ tags: ['chương 10', 'Chương 2'] }, { tags: ['chương 2'] }]), ['Chương 2', 'chương 10']);
  });
  test('truncate', () => {
    assert.equal(truncate('a\n\nb   c', 120), 'a b c');
    assert.equal(truncate('x'.repeat(130), 120), 'x'.repeat(120) + '…');
  });
  ```
- [ ] **Bước 2: Viết test `tests/deck-tree.test.js`:**
  ```js
  import { makeDeck, makeNote, makeCard } from './helpers/factories.js';
  import { buildDeckTree, flattenTree, deckPath, parseDeckPath, planEnsurePath,
    validateDeckName, canMoveDeck, planDeckDelete } from '../js/core/deck-tree.js';
  const NOW = '2026-12-10T13:00:00.000Z';
  const decks = [
    makeDeck({ id: 'k', name: 'Kỳ 20261' }),
    makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' }),
    makeDeck({ id: 'c10', name: 'Chương 10', parentId: 't' }),
    makeDeck({ id: 'c2', name: 'Chương 2', parentId: 't' }),
    makeDeck({ id: 'n', name: 'Tiếng Nhật' }),
  ];

  test('cây xếp theo tên hiểu số', () => {
    assert.deepEqual(flattenTree(buildDeckTree(decks)).map(({ deck, depth }) => `${depth}:${deck.name}`),
      ['0:Kỳ 20261', '1:Trường điện từ', '2:Chương 2', '2:Chương 10', '0:Tiếng Nhật']);
  });
  test('đường dẫn thư mục', () => {
    assert.equal(deckPath(decks, 'c2'), 'Kỳ 20261 > Trường điện từ > Chương 2');
    assert.deepEqual(parseDeckPath('  Kỳ 20261 >Trường điện từ>  '), ['Kỳ 20261', 'Trường điện từ']);
  });
  test('planEnsurePath dùng thư mục có sẵn (không phân biệt hoa thường), chỉ tạo phần thiếu', () => {
    const r = planEnsurePath(decks, ['kỳ 20261', 'TRƯỜNG ĐIỆN TỪ', 'Chương 3'], NOW);
    assert.equal(r.created.length, 1);
    assert.deepEqual([r.created[0].name, r.created[0].parentId], ['Chương 3', 't']);
    assert.equal(r.deckId, r.created[0].id);
    assert.equal(planEnsurePath(decks, ['Kỳ 20261'], NOW).created.length, 0);
  });
  test('kiểm tra tên thư mục', () => {
    assert.equal(validateDeckName(decks, { name: '  ', parentId: null }), 'Tên thư mục không được để trống.');
    assert.equal(validateDeckName(decks, { name: 'A > B', parentId: null }), 'Tên thư mục không được chứa dấu >.');
    assert.equal(validateDeckName(decks, { name: 'chương 2', parentId: 't' }), 'Đã có thư mục cùng tên ở đây.');
    assert.equal(validateDeckName(decks, { name: 'Chương 2', parentId: 't', exceptId: 'c2' }), null);
    assert.equal(validateDeckName(decks, { name: 'Chương 2', parentId: 'k' }), null);
  });
  test('không chuyển thư mục vào chính nó hay thư mục con của nó', () => {
    assert.equal(canMoveDeck(decks, 't', 'c2'), false);
    assert.equal(canMoveDeck(decks, 't', 't'), false);
    assert.equal(canMoveDeck(decks, 'c2', 'n'), true);
    assert.equal(canMoveDeck(decks, 'c2', null), true);
  });
  test('xóa thư mục xóa cả cây con, không đụng lịch sử ôn', () => {
    const notes = [makeNote({ id: 'n1', deckId: 'c2' }), makeNote({ id: 'n2', deckId: 'n' })];
    const cards = [makeCard({ id: 'x1', noteId: 'n1', deckId: 'c2' }), makeCard({ id: 'x2', noteId: 'n2', deckId: 'n' })];
    const plan = planDeckDelete({ decks, notes, cards }, 't');
    assert.deepEqual(new Set(plan.deckIds), new Set(['t', 'c2', 'c10']));
    assert.deepEqual(plan.noteIds, ['n1']);
    assert.deepEqual(plan.cardIds, ['x1']);
    assert.deepEqual(Object.keys(plan).sort(), ['cardIds', 'deckIds', 'noteIds']);
  });
  ```
- [ ] **Bước 3:** `npm test` → FAIL.
- [ ] **Bước 4: Viết `js/core/text.js` và `js/core/deck-tree.js`** theo phần Giao diện lập trình.
- [ ] **Bước 5:** `npm test` → PASS.
- [ ] **Bước 6: Commit** `Thêm xử lý chữ tiếng Việt và cây thư mục`.

### Task 9: Kiểu thẻ, thẻ mới FSRS, quy tắc ghi chú sinh thẻ

**File:**
- Tạo: `js/card-types/basic.js`, `js/card-types/basic-reverse.js`, `js/card-types/index.js`, `js/core/scheduler.js` (phần 1), `js/core/notes.js`, `tests/card-types.test.js`, `tests/scheduler.test.js`, `tests/notes.test.js`

**Giao diện lập trình:**
- Dùng: `nfc`, `parseTags` (Task 8); `FSRS` (Task 3).
- Cung cấp (mỗi kiểu thẻ): `{ id, name, fields: Array<{ key, label, required? }>, templates: string[], question(note, template) → string, answer(note, template) → { main: string, extra: string } }`. Cả hai kiểu có cùng `fields`: `front` "Mặt trước" (bắt buộc), `back` "Mặt sau" (bắt buộc), `extra` "Chú thích".
- Cung cấp (`card-types/index.js`): `CARD_TYPES` (thứ tự `basic`, `basic-reverse`); `getCardType(id) → CardType | undefined`; `missingRequiredFields(type, fields) → string[]` (các `key` bắt buộc mà rỗng sau khi bỏ khoảng trắng).
- Cung cấp (`scheduler.js`, phần 1):
  - `newCardFsrs(now: Date) → FsrsState`.
  - `toFsrsInput(fsrs: FsrsState) → object`: ts-fsrs nhận thẳng chuỗi ISO (đã chạy thử), nên chỉ cần đổi `last_review: null` thành `undefined`.
  - `fromTsCard(card) → FsrsState`: Date thành chuỗi ISO; thiếu `last_review` thì ghi `null`.
  - `fromTsLog(log) → FsrsLog`: giữ `state, due, stability, difficulty, scheduled_days, learning_steps`; bỏ `rating` và `review`, vì đã lưu ở `reviewLog.rating` và `reviewLog.reviewedAt`.
- Cung cấp (`notes.js`):
  - `newNote({ type, deckId, tags, fields, source = { kind: 'manual' } }, nowIso) → Note`: ID mới; `fields` đủ 3 khóa, chuẩn hóa NFC, giữ nguyên xuống dòng; `tags` qua `parseTags`.
  - `planNoteSave({ oldNote, note, existingCards, nowIso }) → { note, create: Card[], update: Card[], remove: Card[] }`. `oldNote` là `null` khi tạo mới. Kết quả có `note.updatedAt = nowIso`; `createdAt` giữ nguyên.
  - Quy tắc: thẻ cần có là `getCardType(note.type).templates`. Thiếu chiều nào thì `create` thẻ mới (`fsrs = newCardFsrs(new Date(nowIso))`, `deckId = note.deckId`, `createdAt = nowIso`). Thẻ có chiều không còn trong danh sách thì `remove`. Nếu `note.deckId` khác `oldNote.deckId` thì mọi thẻ còn lại vào `update` với `deckId` mới. Kiểu lạ thì ném lỗi `'Kiểu thẻ lạ: <id>'`.

- [ ] **Bước 1: Viết test `tests/card-types.test.js`:**
  ```js
  import { CARD_TYPES, getCardType, missingRequiredFields } from '../js/card-types/index.js';
  const note = { fields: { front: 'Tần số cắt của mạch lọc RC', back: '$f_c = \\frac{1}{2\\pi RC}$', extra: 'R tính bằng Ω' } };

  test('id kiểu thẻ không bao giờ đổi', () => {
    assert.deepEqual(CARD_TYPES.map((t) => t.id), ['basic', 'basic-reverse']);
    assert.deepEqual(getCardType('basic').templates, ['forward']);
    assert.deepEqual(getCardType('basic-reverse').templates, ['forward', 'reverse']);
    assert.equal(getCardType('la'), undefined);
  });
  test('chiều xuôi và chiều ngược; chú thích hiện ở mặt đáp của cả hai chiều', () => {
    const t = getCardType('basic-reverse');
    assert.equal(t.question(note, 'forward'), note.fields.front);
    assert.deepEqual(t.answer(note, 'forward'), { main: note.fields.back, extra: 'R tính bằng Ω' });
    assert.equal(t.question(note, 'reverse'), note.fields.back);
    assert.deepEqual(t.answer(note, 'reverse'), { main: note.fields.front, extra: 'R tính bằng Ω' });
  });
  test('ô bắt buộc', () => {
    assert.deepEqual(missingRequiredFields(getCardType('basic'), { front: '  ', back: 'x', extra: '' }), ['front']);
    assert.deepEqual(missingRequiredFields(getCardType('basic'), { front: 'a', back: 'b' }), []);
  });
  ```
- [ ] **Bước 2: Viết test `tests/scheduler.test.js`** (phần 1; Task 15 viết tiếp vào file này):
  ```js
  import { newCardFsrs, toFsrsInput, fromTsCard } from '../js/core/scheduler.js';

  test('thẻ mới', () => {
    assert.deepEqual(newCardFsrs(new Date('2026-12-10T13:00:00.000Z')), {
      due: '2026-12-10T13:00:00.000Z', stability: 0, difficulty: 0, scheduled_days: 0,
      reps: 0, lapses: 0, learning_steps: 0, state: 0, last_review: null,
    });
  });
  test('đổi qua lại với ts-fsrs không mất gì', () => {
    const f = newCardFsrs(new Date('2026-12-10T13:00:00.000Z'));
    assert.deepEqual(fromTsCard({ ...toFsrsInput(f), due: new Date(f.due) }), f);
  });
  ```
- [ ] **Bước 3: Viết test `tests/notes.test.js`:**
  ```js
  import { newNote, planNoteSave } from '../js/core/notes.js';
  import { makeCard } from './helpers/factories.js';
  const NOW = '2026-12-10T13:00:00.000Z', LATER = '2026-12-11T09:00:00.000Z';
  const make = (type, deckId = 'd1') => newNote({ type, deckId, tags: [], fields: { front: 'a', back: 'b' } }, NOW);

  test('tạo ghi chú: NFC, giữ xuống dòng, tag sạch', () => {
    const n = newNote({ type: 'basic', deckId: 'd1', tags: 'Công thức, công thức',
      fields: { front: 'Trường'.normalize('NFD'), back: 'b\nc' } }, NOW);
    assert.equal(n.fields.front, 'Trường');
    assert.equal(n.fields.back, 'b\nc');
    assert.equal(n.fields.extra, '');
    assert.deepEqual(n.tags, ['Công thức']);
    assert.deepEqual(n.source, { kind: 'manual' });
    assert.equal(n.createdAt, NOW);
  });
  test('ghi chú 2 chiều mới sinh 2 thẻ mới cùng thư mục', () => {
    const note = make('basic-reverse');
    const plan = planNoteSave({ oldNote: null, note, existingCards: [], nowIso: NOW });
    assert.deepEqual(plan.create.map((c) => [c.template, c.deckId, c.noteId, c.fsrs.state]),
      [['forward', 'd1', note.id, 0], ['reverse', 'd1', note.id, 0]]);
    assert.deepEqual([plan.update.length, plan.remove.length], [0, 0]);
  });
  test('chuyển thư mục: mọi thẻ của ghi chú đổi deckId theo', () => {
    const old = make('basic-reverse');
    const cards = [makeCard({ id: 'c1', noteId: old.id, template: 'forward', deckId: 'd1' }),
                   makeCard({ id: 'c2', noteId: old.id, template: 'reverse', deckId: 'd1' })];
    const plan = planNoteSave({ oldNote: old, note: { ...old, deckId: 'd2' }, existingCards: cards, nowIso: LATER });
    assert.deepEqual(plan.update.map((c) => [c.id, c.deckId]), [['c1', 'd2'], ['c2', 'd2']]);
    assert.deepEqual([plan.note.updatedAt, plan.note.createdAt], [LATER, NOW]);
  });
  test('2 chiều thành 1 chiều chỉ bỏ thẻ ngược; 1 chiều thành 2 chiều thêm thẻ ngược mới', () => {
    const old = make('basic-reverse');
    const cards = [makeCard({ id: 'c1', noteId: old.id, template: 'forward' }), makeCard({ id: 'c2', noteId: old.id, template: 'reverse' })];
    const toOne = planNoteSave({ oldNote: old, note: { ...old, type: 'basic' }, existingCards: cards, nowIso: LATER });
    assert.deepEqual(toOne.remove.map((c) => c.id), ['c2']);
    const one = make('basic');
    const toTwo = planNoteSave({ oldNote: one, note: { ...one, type: 'basic-reverse' }, existingCards: [makeCard({ noteId: one.id })], nowIso: LATER });
    assert.deepEqual(toTwo.create.map((c) => [c.template, c.fsrs.state]), [['reverse', 0]]);
  });
  test('chỉ sửa nội dung thì không tạo, không đổi, không xóa thẻ', () => {
    const old = make('basic');
    const plan = planNoteSave({ oldNote: old, note: { ...old, fields: { ...old.fields, back: 'mới' } },
      existingCards: [makeCard({ noteId: old.id })], nowIso: LATER });
    assert.deepEqual([plan.create.length, plan.update.length, plan.remove.length], [0, 0, 0]);
  });
  test('kiểu lạ thì báo lỗi', () => {
    assert.throws(() => planNoteSave({ oldNote: null, note: { ...make('basic'), type: 'la' }, existingCards: [], nowIso: NOW }), /Kiểu thẻ lạ: la/);
  });
  ```
- [ ] **Bước 4:** `npm test` → FAIL.
- [ ] **Bước 5: Viết code** theo phần Giao diện lập trình. Mỗi kiểu thẻ là một file; đầu file có chú thích "`id` lưu trong `note.type`, KHÔNG BAO GIỜ đổi".
- [ ] **Bước 6:** `npm test` → PASS.
- [ ] **Bước 7: Commit** `Thêm hai kiểu thẻ và quy tắc sinh thẻ từ ghi chú`.

### Task 10: Lớp dữ liệu IndexedDB, kèm test chạy trong trình duyệt

**File:**
- Tạo: `js/data/db.js`, `js/data/meta.js`, `js/data/local.js`, `js/data/changes.js`, `js/data/decks.js`, `js/data/notes.js`, `js/data/cards.js`, `js/data/review-logs.js`, `js/data/media.js`
- Tạo (bộ test trình duyệt): `tools/browser-test.mjs`, `tests/browser/index.html`, `tests/browser/runner.js`, `tests/browser/assert.js`, `tests/browser/all.js`, `tests/browser/data.browser.js`
- Sửa: `package.json` (thêm `"test:browser": "node tools/browser-test.mjs"`), `js/main.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `DB_NAME`, `SCHEMA_VERSION`, `STORE_NAMES`, `normalizeSettings`, `MIGRATIONS` (Task 7); `validateDeckName`, `planEnsurePath`, `planDeckDelete`, `canMoveDeck`, `subtreeIds` (Task 8); `newNote`, `planNoteSave` (Task 9); `appState`, `appEvents` (Task 5); `applyTheme` (Task 4); `openDB`, `deleteDB` (Task 3); `contentTypeFor`, `resolveSafePath` (Task 1).
- Cung cấp (`db.js`): `openDatabase({ onVersionChange }) → Promise<IDBPDatabase>`; `getDb() → IDBPDatabase`; `closeDatabase() → void`; lớp lỗi `DatabaseNewerError`.
- Cung cấp (`meta.js`): `getSettings() → Promise<Settings>`; `saveSettings(partial) → Promise<Settings>`; `getCollection() → Promise<{ collectionId, createdAt }>`.
- Cung cấp (`local.js`): `getLocal(key) → Promise<any>`; `setLocal(key, value) → Promise<void>`. Các khóa của chặng 1: `'deviceId'`; `'backupFolder'` (handle thư mục); `'backupState'` = `{ dirty, lastSuccessAt, lastError: { kind, message, at } | null, claimPending, overwriteOnce }` (`claimPending`: được giành quyền máy chính ở lần ghi tới; `overwriteOnce`: được ghi đè thư mục của bộ dữ liệu khác đúng một lần, Task 25 và 27); `'firstRunDone'`.
- Cung cấp (`changes.js`): `markChanged() → Promise<void>` (tăng số đếm thay đổi trong bộ nhớ; nếu `backupState.dirty` chưa bật thì bật; phát sự kiện `data-changed`); `getChangeSeq() → number`.
- Cung cấp (`decks.js`): `listDecks() → Promise<Deck[]>`; `createDeck({ name, parentId }) → Promise<Deck>`; `renameDeck(id, name) → Promise<void>`; `moveDeck(id, newParentId) → Promise<void>`; `ensureDeckPath(parts: string[]) → Promise<string>` (trả `deckId`); `countDeckContents(id) → Promise<{ subdecks, notes, cards }>` (cả cây con; `subdecks` không tính chính nó); `deleteDeck(id) → Promise<void>`. Tên không hợp lệ (kể cả trùng tên ở chỗ mới khi chuyển) thì ném `Error` mang câu của `validateDeckName`, và không ghi gì. `moveDeck` vào chính nó hay thư mục con của nó thì ném `Error('Không chuyển được thư mục vào chính nó hay thư mục con của nó.')`.
- Cung cấp (`notes.js`): `getNote(id)`; `listNotes()`; `saveNote(note: Note) → Promise<{ note, created: Card[], removed: Card[] }>` (tạo hoặc sửa; dùng `planNoteSave`; ghi ghi chú và mọi thẻ trong **một** giao dịch); `deleteNote(id) → Promise<void>` (xóa ghi chú và các thẻ của nó trong một giao dịch, giữ `reviewLogs`).
- Cung cấp (`cards.js`): `listCards() → Promise<Card[]>`; `getCard(id)`; `getCardsByNote(noteId) → Promise<Card[]>`.
- Cung cấp (`review-logs.js`): `listReviewLogs() → Promise<ReviewLog[]>`; `listReviewLogsSince(iso) → Promise<ReviewLog[]>` (dùng chỉ mục `reviewedAt`); `recordReview(card: Card, log: ReviewLog) → Promise<void>` (ghi thẻ và thêm lần ôn trong một giao dịch); `undoReview(cardBefore: Card, logId: string) → Promise<void>` (ghi lại thẻ cũ và xóa lần ôn trong một giao dịch).
- Cung cấp (`media.js`): `saveMedia({ id, blob, mime, width, height, bytes, createdAt }) → Promise<void>` (đã có thì bỏ qua); `listMediaMeta() → Promise<MediaMeta[]>`; `getMediaBlob(id) → Promise<Blob | undefined>`; `preloadMediaUrls(ids: string[]) → Promise<void>`; `mediaUrl(id) → string | null` (đọc từ bộ nhớ đệm các URL đã nạp).
- Cung cấp (bộ test trình duyệt): `npm run test:browser`. Trong `tests/browser/runner.js`: `test(name, fn)`. Trong `tests/browser/assert.js`: `equal`, `deepEqual`, `ok`, `match`, `throws`, `rejects(promise, matcher)`. Mỗi file `tests/browser/<tên>.browser.js` được nạp bằng một dòng `import` trong `tests/browser/all.js`. (Đuôi `.browser.js` không khớp `*.test.js`, nên `npm test` của Node không chạy nhầm chúng.)

- [ ] **Bước 1: Viết bộ chạy test trình duyệt.**
  - `tests/browser/runner.js`: chạy lần lượt từng test. Trước mỗi test: `closeDatabase()`, xóa DB `flashcard-app` bằng `deleteDB`, xóa mọi thứ trong thư mục gốc OPFS (`navigator.storage.getDirectory()`). Hết test thì đặt `window.__testResult = { passed: number, failed: Array<{ name, message }> }` và in kết quả ra trang (mở tay bằng Edge cũng xem được).
  - `tools/browser-test.mjs` (đã chạy thử cách này trên máy người dùng: Edge không cửa sổ chạy được IndexedDB, OPFS và Web Locks):
    1. Chạy máy chủ tĩnh (dùng `tools/static-paths.mjs`) ở `127.0.0.1:8081`.
    2. Tạo thư mục hồ sơ Edge tạm (`fs.mkdtemp`). Tìm Edge theo biến môi trường `EDGE_PATH`, rồi `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, rồi `C:\Program Files\Microsoft\Edge\Application\msedge.exe`.
    3. Chạy Edge với `--headless=new --disable-gpu --no-first-run --remote-debugging-port=0 --user-data-dir=<thư mục tạm> about:blank`. Đọc cổng gỡ lỗi từ file `DevToolsActivePort` trong thư mục hồ sơ.
    4. Lấy danh sách tab qua `http://127.0.0.1:<cổng>/json`, nối WebSocket (có sẵn trong Node 26) tới tab, gửi `Page.navigate` tới `http://localhost:8081/tests/browser/index.html`.
    5. Cứ 250 ms hỏi `window.__testResult` bằng `Runtime.evaluate` (`returnByValue: true`), tối đa 120 giây.
    6. In từng dòng `✔ tên` hoặc `✖ tên: lỗi`, rồi dòng tổng. Thoát với mã 1 nếu có test hỏng hoặc hết giờ. Luôn tắt Edge, tắt máy chủ, xóa thư mục hồ sơ tạm.
    7. Tắt Edge bằng lệnh CDP `Browser.close` (qua `webSocketDebuggerUrl` lấy ở `/json/version`). Nếu sau 3 giây vẫn còn thì chạy `taskkill /pid <pid> /T /F`. Chỉ gọi `kill()` tiến trình chính là không đủ: đã thử trên máy này, các tiến trình con của Edge vẫn chạy và giữ thư mục hồ sơ, nên không xóa được.
- [ ] **Bước 2: Viết test `tests/browser/data.browser.js`** (mỗi dòng là một test, với các khẳng định chính):
  - `mở DB lần đầu: đủ 7 kho, có collection, settings, deviceId` → tên các kho bằng `STORE_NAMES`; `collectionId` và `deviceId` có dạng UUID; `getSettings()` bằng `normalizeSettings()`.
  - `mở lại DB không đổi collectionId và deviceId` → đóng, mở lại, so bằng nhau.
  - `DB do bản app mới hơn tạo thì báo lỗi và không sửa gì` → dùng `indexedDB.open('flashcard-app', SCHEMA_VERSION + 1)` thô để tạo DB; `openDatabase` bị từ chối với `DatabaseNewerError`; version DB vẫn là `SCHEMA_VERSION + 1`.
  - `nơi khác xóa DB thì gọi onVersionChange và nhả kết nối` → mở với hàm theo dõi; `indexedDB.deleteDatabase('flashcard-app')` chạy xong; hàm theo dõi được gọi đúng 1 lần.
  - `saveNote 2 chiều tạo ghi chú và 2 thẻ` → `listCards()` có 2 thẻ `forward` và `reverse`, cùng `noteId`, cùng `deckId`.
  - `chuyển ghi chú sang thư mục khác thì mọi thẻ đổi deckId` → cả 2 thẻ có `deckId` mới.
  - `đổi 2 chiều thành Cơ bản: xóa thẻ ngược, giữ lịch sử ôn của nó` → ghi một lần ôn cho thẻ ngược rồi lưu kiểu `basic`; còn 1 thẻ; `listReviewLogs()` vẫn có lần ôn đó.
  - `deleteNote xóa ghi chú và thẻ, giữ lịch sử ôn` → số ghi chú, số thẻ về 0; số lần ôn không đổi.
  - `deleteDeck xóa cả cây con, giữ lịch sử ôn` → tạo `A > B`, mỗi thư mục 1 ghi chú; xóa `A`; không còn thư mục, ghi chú, thẻ nào; lần ôn vẫn còn.
  - `createDeck tên trùng thì báo lỗi, không ghi gì` → `rejects(…, /Đã có thư mục cùng tên ở đây/)`; số thư mục không đổi.
  - `ensureDeckPath gọi hai lần không tạo trùng` → cùng `deckId`; số thư mục là 2.
  - `recordReview rồi undoReview: thẻ và số lần ôn y như trước` → `deepEqual(thẻ sau hoàn tác, thẻ trước khi chấm)`; số lần ôn bằng lúc đầu.
  - `saveMedia cùng id hai lần chỉ lưu một bản ghi` → `listMediaMeta().length === 1`.
  - `mọi lần ghi bật cờ chưa backup và tăng số đếm thay đổi` → sau `createDeck`: `getLocal('backupState').dirty === true`; `getChangeSeq()` tăng.
- [ ] **Bước 3:** `npm run test:browser` → FAIL (chưa có `js/data/`).
- [ ] **Bước 4: Viết `js/data/db.js`.**
  - Đọc version của DB trên máy bằng `indexedDB.databases()`. Không mở DB khi chưa biết version, vì mở mà không ghi version sẽ tạo ra một DB rỗng. Version lớn hơn `SCHEMA_VERSION` thì ném `DatabaseNewerError`. (Version cũ hơn mà khác 0 chỉ có từ chặng 2; chặng 2 thêm bước backup-trước-nâng-cấp vào đúng chỗ này.)
  - `openDB(DB_NAME, SCHEMA_VERSION, { upgrade, blocking })`. Trong `upgrade(db, oldVersion, newVersion, tx)`: chạy `createStores` của mọi bản trong `MIGRATIONS` có `version > oldVersion`. Nếu `oldVersion === 0` (DB mới), trong cùng giao dịch ghi: `meta['collection'] = { collectionId: crypto.randomUUID(), createdAt }`, `meta['settings'] = normalizeSettings()`, `local['deviceId'] = crypto.randomUUID()`, `local['backupState'] = { dirty: false, lastSuccessAt: null, lastError: null, claimPending: false, overwriteOnce: false }`.
  - `blocking` (sự kiện `versionchange`: nơi khác muốn nâng cấp hay xóa DB): đóng kết nối, rồi gọi `onVersionChange()`.
- [ ] **Bước 5: Viết các file còn lại trong `js/data/`** theo phần Giao diện lập trình. Mọi hàm ghi gọi `markChanged()` sau khi giao dịch xong (`await tx.done`). Mọi phép tính gọi hàm thuần ở `core`; lớp này chỉ đọc và ghi.
- [ ] **Bước 6:** `npm test` → PASS. `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 7: Sửa `js/main.js`.** Sau khi lấy được khóa cửa sổ: `await openDatabase({ onVersionChange })`, đặt `appState.env`, đọc cài đặt rồi `applyTheme(settings.theme)`, cuối cùng mới `startRouter`.
  - `onVersionChange`: `#app` hiện "Dữ liệu vừa bị thay đổi ở nơi khác. Hãy tải lại trang." kèm nút "Tải lại".
  - `DatabaseNewerError`: hiện "Dữ liệu trên máy này do bản app mới hơn tạo ra. Hãy mở bản app mới nhất." rồi dừng.
- [ ] **Bước 8: Ghi `docs/kiem-thu/chang-1.md` mục Task 10:** F12 → Application → IndexedDB → `flashcard-app`: version 1, đủ 7 kho; `meta` có `collection` và `settings`; `local` có `deviceId`.
- [ ] **Bước 9: Commit** `Thêm lớp dữ liệu IndexedDB và bộ test chạy trong Edge`.

---

## Bước 3 — Hiển thị và soạn thẻ

### Task 11: Hiển thị nội dung thẻ và quy tắc ảnh

**File:**
- Tạo: `js/core/render.js`, `js/core/media.js`, `css/code.css`, `tests/render.test.js`, `tests/media.test.js`
- Sửa: `index.html` (nạp `css/code.css`), `css/tokens.css` (thêm màu cho code, dạng `light-dark()`)

**Giao diện lập trình:**
- Dùng: `katex`, `Marked`, `hljs` cùng hai ngôn ngữ `c`, `cpp` (Task 2, 3).
- Cung cấp (`render.js`): `renderMarkdown(src: string, { mediaUrl = () => null } = {}) → string` (HTML); `extractMath(src) → { text: string, math: Array<{ tex: string, display: boolean }> }`; `findMathErrors(src) → Array<{ tex, message }>`; `escapeHtml(s) → string`.
- Cung cấp (`media.js`): `mediaMarkdown(id) → string` (bằng `'![](media:' + id + ')'`); `findMediaIds(markdown) → string[]` (không trùng, theo thứ tự xuất hiện; id gồm đúng 64 ký tự hex); `fitWithin(width, height, maxEdge = 1600) → { width, height }` (giữ tỉ lệ, làm tròn, không phóng to); `pickPasteAction({ types: string[], hasImageFile: boolean }) → 'image' | 'text'`; `bytesToHex(bytes: Uint8Array) → string`.

Thứ tự hiển thị của `renderMarkdown` (đúng mục 9.3):
1. `extractMath`: quét chuỗi một lần, thay mỗi công thức bằng chỗ giữ `\uE000<số thứ tự>\uE001` (ký tự vùng riêng của Unicode; đã thử: marked 18 giữ nguyên chúng trong tiêu đề, danh sách và bảng). Bỏ qua:
   - khối code rào: từ dòng bắt đầu bằng ```` ``` ```` hay `~~~` tới dòng rào đóng cùng loại;
   - code trong dòng: từ một cụm dấu backtick tới cụm có cùng số dấu;
   - `\$`: để nguyên cho marked đổi thành `$`.

   `$$…$$` là công thức riêng dòng và được xuống dòng bên trong. `$…$` là công thức trong dòng theo quy tắc Pandoc: ngay sau `$` mở không phải khoảng trắng; ngay trước `$` đóng không phải khoảng trắng; ngay sau `$` đóng không phải chữ số; không có xuống dòng bên trong. Không tìm được `$` đóng thì `$` là chữ thường.
2. marked: `new Marked({ gfm: true, breaks: true })`, ghi đè các hàm hiển thị:
   - `html`: trả về chữ đã escape (HTML thô hiện như chữ thường);
   - `link`: chỉ `http:` và `https:` mới thành `<a href="…" target="_blank" rel="noopener noreferrer">`; link khác chỉ còn phần chữ;
   - `image`: chỉ `media:<id>` mới thành `<img src="…" alt="…">` với `src = mediaUrl(id)`; nếu `mediaUrl` trả `null` thì thành `<span class="media-missing">[thiếu ảnh]</span>`; ảnh khác hiện nguyên chữ gốc;
   - `code`: xem bước 4.
3. Thay mỗi chỗ giữ bằng `katex.renderToString(tex, { displayMode, throwOnError: false })`. Công thức lỗi tự hiện chữ đỏ kèm công thức gốc.
4. Khối code: nếu `hljs.getLanguage(lang)` có (đã đăng ký `c`, `cpp` và tên gọi khác của chúng) thì tô màu, không thì chỉ escape. Kết quả là `<pre><code class="hljs language-…">`.
5. Ảnh: đã làm ở bước 2, qua `mediaUrl` do lớp `ui` truyền vào.

`findMathErrors`: chạy `extractMath`, thử `katex.renderToString(tex, { throwOnError: true })` với từng công thức, gom các lỗi `ParseError`. `pickPasteAction`: trong `types` có `'text/plain'` thì `'text'`; không có chữ mà `hasImageFile` thì `'image'`; còn lại `'text'`.

- [ ] **Bước 1: Viết test `tests/render.test.js`:**
  ```js
  import { renderMarkdown, extractMath, findMathErrors } from '../js/core/render.js';
  const ID = 'a'.repeat(64);

  test('công thức trong dòng và riêng dòng', () => {
    const inline = renderMarkdown('Tần số $f_c = \\frac{1}{2\\pi RC}$ nhé');
    assert.match(inline, /class="katex"/);
    assert.doesNotMatch(inline, /katex-display/);
    assert.match(renderMarkdown('$$\\int_0^1 x\\,dx$$'), /katex-display/);
  });
  test('dấu _ trong công thức không thành chữ nghiêng', () => {
    assert.doesNotMatch(renderMarkdown('$a_1 + b_1$ và $c_2$'), /<em>/);
  });
  test('$ nằm trong code thì giữ nguyên', () => {
    const span = renderMarkdown('Dùng `$x$` trong shell');
    assert.match(span, /<code>\$x\$<\/code>/);
    assert.doesNotMatch(span, /katex/);
    assert.doesNotMatch(renderMarkdown('```c\nprintf("$a$");\n```'), /katex/);
  });
  test('\\$ là dấu đô la thường; $ không phải công thức thì giữ nguyên', () => {
    const a = renderMarkdown('giá \\$5');
    assert.match(a, /giá \$5/);
    assert.doesNotMatch(a, /katex/);
    assert.doesNotMatch(renderMarkdown('giá $5 và $10'), /katex/);
  });
  test('HTML thô bị vô hiệu', () => {
    const out = renderMarkdown('<script>alert(1)</script> <b>đậm</b>');
    assert.doesNotMatch(out, /<script>/);
    assert.match(out, /&lt;script&gt;/);
    assert.doesNotMatch(out, /<b>/);
  });
  test('công thức lỗi hiện chữ đỏ kèm công thức gốc, phần còn lại vẫn hiện', () => {
    const out = renderMarkdown('Trước $\\frac{1$ sau');
    assert.match(out, /katex-error/);
    assert.match(out, /\\frac\{1/);
    assert.match(out, /sau/);
    assert.equal(findMathErrors('$\\frac{1$ và $x$').length, 1);
  });
  test('link chỉ nhận http và https', () => {
    assert.match(renderMarkdown('[web](https://example.com)'),
      /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">web<\/a>/);
    assert.doesNotMatch(renderMarkdown('[x](javascript:alert(1))'), /href/);
  });
  test('ảnh media, ảnh thiếu, ảnh từ link ngoài', () => {
    assert.match(renderMarkdown(`![](media:${ID})`, { mediaUrl: () => 'blob:abc' }), /<img src="blob:abc"/);
    assert.match(renderMarkdown(`![](media:${ID})`), /\[thiếu ảnh\]/);
    assert.doesNotMatch(renderMarkdown('![](https://x.vn/a.png)'), /<img/);
  });
  test('xuống dòng một lần là xuống dòng thật', () => {
    assert.match(renderMarkdown('dòng 1\ndòng 2'), /dòng 1<br>/);
  });
  test('code C được tô màu', () => {
    assert.match(renderMarkdown('```c\nint main(void) { return 0; }\n```'), /hljs-type/);
  });
  test('extractMath bỏ qua khối code rào', () => {
    assert.deepEqual(extractMath('```\n$a$\n```\n$b$').math, [{ tex: 'b', display: false }]);
  });
  ```
- [ ] **Bước 2: Viết test `tests/media.test.js`:**
  ```js
  import { mediaMarkdown, findMediaIds, fitWithin, pickPasteAction, bytesToHex } from '../js/core/media.js';
  const A = 'a'.repeat(64), B = 'b'.repeat(64);

  test('chèn và tìm ảnh', () => {
    assert.equal(mediaMarkdown(A), `![](media:${A})`);
    assert.deepEqual(findMediaIds(`x ![](media:${A}) y ![](media:${B}) ![](media:${A})`), [A, B]);
    assert.deepEqual(findMediaIds('![](media:ngan)'), []);
  });
  test('thu nhỏ cạnh dài nhất về 1600, không phóng to', () => {
    assert.deepEqual(fitWithin(3840, 2160), { width: 1600, height: 900 });
    assert.deepEqual(fitWithin(1000, 3000), { width: 533, height: 1600 });
    assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
  });
  test('clipboard có chữ thì dán chữ, kể cả khi có cả ảnh (Excel, Word)', () => {
    assert.equal(pickPasteAction({ types: ['text/plain', 'text/html', 'Files'], hasImageFile: true }), 'text');
    assert.equal(pickPasteAction({ types: ['Files'], hasImageFile: true }), 'image');
    assert.equal(pickPasteAction({ types: ['text/html', 'Files'], hasImageFile: true }), 'image');
    assert.equal(pickPasteAction({ types: ['text/plain'], hasImageFile: false }), 'text');
  });
  test('bytesToHex', () => {
    assert.equal(bytesToHex(new Uint8Array([0, 15, 255])), '000fff');
  });
  ```
- [ ] **Bước 3:** `npm test` → FAIL.
- [ ] **Bước 4: Viết `js/core/render.js`, `js/core/media.js`, `css/code.css`.** `code.css` tô các lớp `.hljs-*` bằng biến màu code trong `tokens.css` (có cả sáng lẫn tối); khối code nằm trên nền đặc, không có kính.
- [ ] **Bước 5:** `npm test` → PASS.
- [ ] **Bước 6: Commit** `Thêm hiển thị Markdown, công thức, code và quy tắc ảnh`.

### Task 12: Màn hình soạn thẻ

**File:**
- Tạo: `js/ui/screens/editor.js`, `js/ui/components/card-view.js`, `js/ui/components/segmented.js`, `js/ui/components/deck-picker.js`, `js/ui/components/tag-input.js`, `css/editor.css`, `css/card.css`
- Sửa: `js/ui/screens/index.js` (`editor` trỏ tới `editor.js`), `index.html`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `CARD_TYPES`, `getCardType`, `missingRequiredFields`, `newNote` (Task 9); `getNote`, `saveNote`, `listNotes`, `getCardsByNote`, `listDecks`, `ensureDeckPath`, `preloadMediaUrls`, `mediaUrl` (Task 10); `buildDeckTree`, `flattenTree`, `deckPath`, `parseDeckPath`, `collectTags` (Task 8); `renderMarkdown`, `findMediaIds` (Task 11); các hộp thoại, `showToast`, `bindKeys`, `setNavBar`, `icon` (Task 5).
- Cung cấp (`editor.js`): `mount(root, { noteId })` cho `#/the/moi` và `#/the/<id>`; `mountEditor(root, { noteId, onDone }) → { unmount, beforeLeave }` để màn hình ôn dùng lại (Task 18), với `onDone(savedNote | null)`.
- Cung cấp (`card-view.js`): `renderCardView(el, { note, template, showAnswer }) → void`. Vẽ mặt hỏi (`question`), rồi nếu `showAnswer` thì vẽ đường kẻ, mặt đáp (`main`) và chú thích (`extra`, chữ nhỏ hơn); ảnh lấy qua `mediaUrl`. Ghi chú có kiểu lạ thì hiện nội dung thô kèm dòng "Kiểu thẻ lạ: <id>". Kiểu chữ của thẻ nằm trong `css/card.css`, luôn trên nền đặc. Màn hình ôn (Task 18) dùng lại đúng hàm này, nên xem trước giống hệt lúc ôn.
- Cung cấp (`segmented.js`): `segmentedControl({ options: Array<{ value, label }>, value, onChange, label }) → HTMLElement` (đi được bằng phím mũi tên trái/phải).
- Cung cấp (`deck-picker.js`): `deckPicker({ decks, value, onChange }) → HTMLElement`. Liệt kê thư mục theo cây, ghi đường dẫn đầy đủ. Mục cuối là "＋ Thư mục mới…": mở `promptDialog` nhận đường dẫn dạng `Kỳ 20261 > Mạch điện tử`, rồi gọi `ensureDeckPath`.
- Cung cấp (`tag-input.js`): `tagInput({ value: string[], suggestions: string[], onChange }) → HTMLElement`. Enter hoặc dấu phẩy thì thêm tag; Backspace ở ô trống thì xóa tag cuối; gợi ý bằng `<datalist>`.

- [ ] **Bước 1: Bố cục theo mục 9.3.** Cột trái là form, cột phải là xem trước; màn hình hẹp thì xếp dọc. Thứ tự focus: Mặt trước → Mặt sau → Chú thích → Tag → Thư mục → Kiểu. Mở màn hình thì con trỏ ở Mặt trước. Ô "Chú thích" thu gọn khi đang trống (bấm "Chú thích ▸" để mở).
- [ ] **Bước 2: Kiểu thẻ** là segmented control "Cơ bản | 2 chiều". Nếu ghi chú đang có thẻ ngược mà đổi sang "Cơ bản", lúc lưu hỏi `confirmDialog` "Bỏ thẻ chiều ngược? Lịch sử ôn của nó vẫn được giữ." Không đồng ý thì không lưu.
- [ ] **Bước 3: Xem trước** bằng `renderCardView(el, { note, template, showAnswer: true })`, cập nhật sau khi ngừng gõ 150 ms. Kiểu 2 chiều có thêm segmented control "Chiều xuôi | Chiều ngược".
- [ ] **Bước 4: Thanh công cụ.** "Công thức" (cũng là Ctrl+M) chèn `$ $` và đặt con trỏ vào giữa. "Code" chèn một khối ```` ```c ```` có một dòng trống ở giữa và đặt con trỏ vào đó. Nút "Ảnh" để Task 13 làm.
- [ ] **Bước 5: Lưu và phím tắt.**
  - Ctrl+Enter khi tạo mới: kiểm tra `missingRequiredFields` (thiếu thì báo ngay dưới ô: "Cần nhập mặt trước." / "Cần nhập mặt sau."); gọi `saveNote(newNote(…))`; `showToast('Đã lưu thẻ')`; xóa ba ô nội dung, giữ thư mục, kiểu và tag; con trỏ về Mặt trước.
  - Ctrl+Enter khi sửa: lưu rồi quay về màn hình trước (`history.back()`; nếu mở thẳng địa chỉ thì về trang chính).
  - Esc: có thay đổi chưa lưu thì hỏi `confirmDialog` "Bỏ thay đổi chưa lưu?"; `beforeLeave` hỏi cùng câu.
  - Thư mục mặc định khi tạo mới: thư mục dùng lần trước (nhớ trong `sessionStorage`). Chưa có thư mục nào thì mở ngay hộp "Thư mục mới…".
- [ ] **Bước 6: Ghi chú có kiểu lạ:** hiện nội dung thô (chữ thường, không hiển thị Markdown) và dòng "Kiểu thẻ lạ: <id>. Chỉ xem, không sửa được."; không có nút lưu.
- [ ] **Bước 7:** Sửa `screens/index.js`, `index.html`. `npm test` → PASS.
- [ ] **Bước 8: Ghi `docs/kiem-thu/chang-1.md` mục Task 12:**
  1. Vào `#/the/moi`: con trỏ ở Mặt trước. Chọn "＋ Thư mục mới…", gõ `Kỳ 20261 > Mạch điện tử`.
  2. Gõ mặt trước "Tần số cắt của mạch lọc RC", mặt sau `$f_c = \frac{1}{2\pi RC}$`: xem trước hiện công thức sau khoảng 0,15 giây.
  3. Gõ `$\frac{1$`: chỗ lỗi hiện chữ đỏ, phần còn lại vẫn hiện. Gõ `<b>x</b>`: hiện nguyên chữ, không in đậm.
  4. Chọn "2 chiều", chuyển xem trước sang "Chiều ngược": mặt hỏi là công thức.
  5. Ctrl+Enter: báo "Đã lưu thẻ"; form trống; thư mục và kiểu giữ nguyên. Bấm giờ: tạo một thẻ có công thức mất dưới 30 giây.
  6. Gõ dở rồi bấm Esc: app hỏi "Bỏ thay đổi chưa lưu?". Ctrl+M chèn `$ $`; nút Code chèn khối C.
- [ ] **Bước 9: Commit** `Thêm màn hình soạn thẻ có xem trước`.

### Task 13: Dán, kéo-thả và chọn ảnh

**File:**
- Tạo: `js/data/images.js`, `tests/browser/images.browser.js`
- Sửa: `js/ui/screens/editor.js`, `tests/browser/all.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `fitWithin`, `bytesToHex`, `mediaMarkdown`, `pickPasteAction`, `findMediaIds` (Task 11); `saveMedia`, `preloadMediaUrls`, `mediaUrl` (Task 10).
- Cung cấp (`images.js`): `prepareImage(blob: Blob) → Promise<{ id, blob, mime: 'image/webp', width, height, bytes }>`.

- [ ] **Bước 1: Viết test `tests/browser/images.browser.js`:**
  - `ảnh lớn thu về cạnh dài 1600, ra WebP, id là SHA-256 hex` → vẽ một `OffscreenCanvas` 3000×2000 có vài hình, xuất PNG, đưa vào `prepareImage`: `mime === 'image/webp'`; `[width, height]` là `[1600, 1067]`; `id` khớp `/^[0-9a-f]{64}$/`; `bytes === blob.size`.
  - `cùng một ảnh cho cùng id` → gọi hai lần với cùng file PNG, hai `id` bằng nhau.
  - `ảnh nhỏ không bị phóng to` → 800×600 ra đúng 800×600.
  - `file không phải ảnh thì báo lỗi rõ ràng` → `rejects(prepareImage(new Blob(['abc'])), /Không đọc được ảnh này/)`.
- [ ] **Bước 2:** `npm run test:browser` → FAIL ở 4 test mới.
- [ ] **Bước 3: Viết `prepareImage`:** `createImageBitmap(blob)` → `fitWithin(w, h, 1600)` → vẽ lên `OffscreenCanvas` → `convertToBlob({ type: 'image/webp', quality: 0.85 })` → `crypto.subtle.digest('SHA-256', bytes)` → `bytesToHex`. Không đọc được ảnh thì ném `Error('Không đọc được ảnh này.')`.
- [ ] **Bước 4:** `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 5: Nối vào màn hình soạn thẻ:**
  - Sự kiện `paste` ở ô nội dung: gọi `pickPasteAction({ types: [...e.clipboardData.types], hasImageFile })`. Nếu là `'image'`: `preventDefault()`, rồi `prepareImage` → `saveMedia` → chèn `mediaMarkdown(id)` tại con trỏ (thêm xuống dòng trước/sau nếu cần) → `preloadMediaUrls([id])` → cập nhật xem trước.
  - Kéo-thả file ảnh vào ô nội dung: làm như trên, chèn ở chỗ thả (hoặc cuối ô).
  - Nút "Ảnh": `<input type="file" accept="image/*" multiple>`, chèn vào ô nội dung được focus gần nhất.
  - Trong lúc xử lý hiện "Đang xử lý ảnh…"; lỗi thì `showToast(message, { kind: 'danger' })`.
  - Mở ghi chú có ảnh: gọi `preloadMediaUrls(findMediaIds(…))` trước khi hiện xem trước.
- [ ] **Bước 6: Ghi `docs/kiem-thu/chang-1.md` mục Task 13:**
  1. Win+Shift+S chụp một vùng bài giảng, bấm vào ô Mặt sau, Ctrl+V: xem trước hiện ảnh.
  2. Copy vài ô trong Excel rồi dán vào Mặt trước: ra chữ, không ra ảnh.
  3. Kéo một file `.png` từ File Explorer thả vào Mặt sau: ảnh được chèn. Lưu, mở lại để sửa: ảnh vẫn hiện.
- [ ] **Bước 7: Commit** `Thêm dán, kéo-thả và chọn ảnh khi soạn thẻ`.

---

## Bước 4 — Thư mục và danh sách thẻ

### Task 14: Màn hình danh sách thẻ và quản lý thư mục

**File:**
- Tạo: `js/core/browse.js`, `tests/browse.test.js`, `js/ui/screens/browse.js`, `js/ui/components/deck-chooser.js`, `css/browse.css`
- Sửa: `js/ui/screens/index.js` (`browse` trỏ tới `browse.js`), `index.html` (nạp `css/browse.css`), `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `matchesQuery`, `truncate`, `textKey`, `collectTags` (Task 8); `deckPath`, `subtreeIds`, `buildDeckTree`, `flattenTree`, `validateDeckName` (Task 8); `listDecks`, `createDeck`, `renameDeck`, `moveDeck`, `countDeckContents`, `deleteDeck`, `listNotes`, `listCards`, `saveNote`, `deleteNote` (Task 10); `confirmDialog`, `promptDialog`, `showToast`, `bindKeys`, `setNavBar`, `navigate`, `routeHref`, `icon` (Task 5).
- Cung cấp (`core/browse.js`): `filterNotes({ notes, cards, decks, deckId = null, tag = null, query = '', limit = 500 }) → { rows: Array<{ note, deckPath, preview, isReverse }>, noteCount, cardCount, truncated }`.
  - `deckId`: chỉ lấy ghi chú có `deckId` thuộc `subtreeIds(decks, deckId)`.
  - `tag`: so bằng `textKey`.
  - `query`: `matchesQuery([front, back, extra, ...tags], query)`.
  - Xếp theo `updatedAt` giảm dần (mới sửa lên trước), rồi theo `id`.
  - `noteCount`, `cardCount` đếm **mọi** ghi chú khớp và thẻ của chúng, không chỉ `limit` dòng đầu. `truncated = noteCount > limit`.
  - `preview = truncate(note.fields.front, 120)`; `isReverse = note.type === 'basic-reverse'`.
- Cung cấp (`deck-chooser.js`): `chooseDeck({ decks, title, allowRoot = false, disabledIds = new Set() }) → Promise<{ deckId: string | null } | null>`. Trả `null` khi hủy. Trả `{ deckId: null }` khi chọn dòng "Ngoài cùng (không nằm trong thư mục nào)".

- [ ] **Bước 1: Viết test `tests/browse.test.js`:**
  ```js
  import { filterNotes } from '../js/core/browse.js';
  import { makeDeck, makeNote, makeCard } from './helpers/factories.js';
  const decks = [makeDeck({ id: 'k', name: 'Kỳ 20261' }), makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' }),
                 makeDeck({ id: 'n', name: 'Tiếng Nhật' })];
  const notes = [
    makeNote({ id: 'a', deckId: 't', type: 'basic-reverse', tags: ['công thức'], updatedAt: '2026-12-10T10:00:00.000Z',
      fields: { front: 'Định luật Gauss', back: '$\\oint E\\,dA = Q/\\varepsilon_0$', extra: '' } }),
    makeNote({ id: 'b', deckId: 'k', tags: ['thi cuối kỳ'], updatedAt: '2026-12-10T11:00:00.000Z',
      fields: { front: 'Trở kháng của tụ điện', back: '$Z_C = \\frac{1}{j\\omega C}$', extra: 'đơn vị Ω' } }),
    makeNote({ id: 'c', deckId: 'n', updatedAt: '2026-12-10T09:00:00.000Z', fields: { front: '水', back: 'nước', extra: '' } }),
  ];
  const cards = [makeCard({ noteId: 'a', template: 'forward' }), makeCard({ noteId: 'a', template: 'reverse' }),
                 makeCard({ noteId: 'b' }), makeCard({ noteId: 'c' })];
  const ids = (r) => r.rows.map((x) => x.note.id);

  test('lọc theo thư mục gồm cả thư mục con; mới sửa lên trước', () => {
    const r = filterNotes({ notes, cards, decks, deckId: 'k' });
    assert.deepEqual(ids(r), ['b', 'a']);
    assert.deepEqual([r.noteCount, r.cardCount], [2, 3]);
    assert.equal(r.rows[1].deckPath, 'Kỳ 20261 > Trường điện từ');
    assert.equal(r.rows[1].isReverse, true);
  });
  test('tìm không dấu trong mọi ô và trong tag', () => {
    assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'dinh luat' })), ['a']);
    assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'don vi' })), ['b']);
    assert.deepEqual(ids(filterNotes({ notes, cards, decks, query: 'cong thuc' })), ['a']);
  });
  test('lọc theo tag không phân biệt hoa thường', () => {
    assert.deepEqual(ids(filterNotes({ notes, cards, decks, tag: 'Thi Cuối Kỳ' })), ['b']);
  });
  test('chỉ hiện limit dòng nhưng vẫn đếm đủ', () => {
    const r = filterNotes({ notes, cards, decks, limit: 2 });
    assert.deepEqual(ids(r), ['b', 'a']);
    assert.deepEqual([r.noteCount, r.cardCount, r.truncated], [3, 4, true]);
  });
  test('mặt trước rút gọn còn 120 ký tự', () => {
    const long = makeNote({ deckId: 'n', fields: { front: 'x'.repeat(200), back: 'y', extra: '' } });
    assert.equal(filterNotes({ notes: [long], cards: [], decks }).rows[0].preview, 'x'.repeat(120) + '…');
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/browse.js`** theo phần Giao diện lập trình.
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Viết `components/deck-chooser.js`:** bảng trượt có danh sách gom nhóm. Dòng đầu là "Ngoài cùng" (chỉ khi `allowRoot`), sau đó là cây thư mục thụt lề theo `depth`. Dòng trong `disabledIds` thì mờ và không chọn được. Mũi tên lên/xuống để đi, Enter để chọn, Esc để hủy.
- [ ] **Bước 6: Viết `screens/browse.js`** cho `#/danh-sach` và `#/danh-sach/<deckId>`.
  - **Thanh điều hướng:** tiêu đề "Danh sách thẻ", nút quay về trang chính, nút "Tạo thẻ".
  - **Cột trái "Thư mục"** (màn hình hẹp thì thành nút mở bảng trượt): dòng "Tất cả thư mục", rồi cây thư mục. Bấm một dòng thì đi tới `#/danh-sach/<id>`. Dưới cây có các nút:
    - "Thư mục mới": `promptDialog` có `validate: (v) => validateDeckName(decks, { name: v, parentId })`, với `parentId` là thư mục đang chọn (hoặc `null`), rồi `createDeck`.
    - "Đổi tên": `promptDialog` có sẵn tên cũ, `validate` với `exceptId`, rồi `renameDeck`.
    - "Chuyển vào…": `chooseDeck({ allowRoot: true, disabledIds: subtreeIds(decks, id) })`, rồi `moveDeck`. Lỗi thì `showToast(err.message, { kind: 'danger' })`.
    - "Xóa": gọi `countDeckContents`. Nếu cả ba số đều bằng 0 thì xóa ngay và báo "Đã xóa thư mục". Nếu không thì hỏi `confirmDialog({ title: 'Xóa thư mục “<tên>”?', message: 'Sẽ xóa <a> thư mục con, <b> ghi chú và <c> thẻ. Lịch sử ôn vẫn được giữ.', confirmLabel: 'Xóa', danger: true })`. Phần nào bằng 0 thì bỏ khỏi câu. Xóa xong thì về `#/danh-sach`.
  - **Cột phải:**
    - Ô tìm (chữ gợi ý "Tìm, gõ không dấu cũng được"); phím `/` đưa con trỏ vào ô; Esc trong ô thì xóa chữ. Danh sách cập nhật sau khi ngừng gõ 150 ms.
    - Chọn tag (`<select>` liệt kê `collectTags`, dòng đầu "Mọi tag").
    - Dòng đếm: "<noteCount> ghi chú · <cardCount> thẻ" (đúng mẫu ở mục 9.6).
    - Danh sách gom nhóm. Mỗi dòng có mặt trước rút gọn, đường dẫn thư mục (chữ nhỏ), các tag, nhãn "2 chiều" nếu có. Bấm dòng thì mở `#/the/<id>`. Cuối dòng có hai nút nhỏ: "Chuyển thư mục" (`chooseDeck`, rồi `saveNote({ ...note, deckId })`) và "Xóa" (hỏi "Xóa thẻ này? Lịch sử ôn vẫn được giữ."; kiểu 2 chiều thì hỏi "Xóa thẻ này (cả 2 chiều)? Lịch sử ôn vẫn được giữ.", rồi `deleteNote`).
    - Nếu `truncated`: dòng "Đang hiện 500 thẻ đầu. Gõ để tìm thêm."
    - Không có ghi chú nào khớp: "Không có thẻ nào ở đây." kèm nút "Tạo thẻ".
  - Chữ đang tìm và tag đang chọn được nhớ trong `sessionStorage['flashcard-browse']`, để sửa thẻ xong quay lại vẫn còn.
- [ ] **Bước 7:** Sửa `screens/index.js`, `index.html`. `npm test` → PASS.
- [ ] **Bước 8: Ghi `docs/kiem-thu/chang-1.md` mục Task 14:**
  1. Tạo "Chương 2" và "Chương 10" trong "Trường điện từ": "Chương 2" đứng trước. Tạo thêm "chương 2" cùng chỗ: báo "Đã có thư mục cùng tên ở đây."
  2. Đổi tên một thư mục; chuyển nó vào thư mục khác; thử chuyển một thư mục vào chính thư mục con của nó: dòng đó mờ, không chọn được.
  3. Gõ "truong dien tu" vào ô tìm: ra các thẻ có "Trường điện từ". Bấm `/` từ bất cứ đâu trong màn hình: con trỏ nhảy vào ô tìm.
  4. Xóa một thư mục còn thẻ: hộp hỏi nói rõ số thư mục con, ghi chú, thẻ. Xóa một thư mục trống: xóa ngay.
  5. Sửa một thẻ từ danh sách, lưu: quay lại vẫn còn chữ đang tìm.
- [ ] **Bước 9: Commit** `Thêm màn hình danh sách thẻ và quản lý thư mục`.

---

## Bước 5 — Ôn tập và màn hình chính

### Task 15: Bộ xếp lịch FSRS và ngày học bắt đầu lúc 04:00

**File:**
- Sửa: `js/core/scheduler.js`, `tests/scheduler.test.js`

**Giao diện lập trình:**
- Dùng: `FSRS` (`fsrs`, `generatorParameters`) (Task 3); `toFsrsInput`, `fromTsCard`, `fromTsLog` (Task 9).
- Cung cấp:
  - `createScheduler(settings: Settings) → { preview, rate, retrievability }`:
    - `preview(card: Card, now: Date) → { 1: { fsrs, intervalMs }, 2: …, 3: …, 4: … }`, với `intervalMs = Date.parse(fsrs.due) − now.getTime()`.
    - `rate(card: Card, rating: 1|2|3|4, now: Date) → { fsrs: FsrsState, fsrsLog: FsrsLog }`.
    - `retrievability(card: Card, now: Date) → number` (thẻ mới trả 0).

    Tham số FSRS: `generatorParameters({ request_retention: desiredRetention, maximum_interval: maximumInterval, enable_fuzz: enableFuzz, learning_steps: learningSteps, relearning_steps: relearningSteps })`. `preview` gọi `f.repeat(input, now)`, `rate` gọi `f.next(input, now, rating)`, `retrievability` gọi `f.retrievability(input, now)`, với `input = toFsrsInput(card.fsrs)`. ts-fsrs 6.0.1 ghi `repeat` và `next` là "deprecated" nhưng chúng vẫn chạy đúng (đã thử). Thư viện được ghim phiên bản nên cứ dùng; khi nào nâng cấp ts-fsrs thì xem lại.
  - `dayStart(now: Date, dayStartHour = 4) → Date`: lúc bắt đầu "ngày học" chứa `now`, theo **giờ máy**. Trước 04:00 thì vẫn thuộc ngày hôm trước.
  - `nextDayStart(now: Date, dayStartHour = 4) → Date`: `dayStart` cộng một ngày theo lịch (dùng `setDate(+1)`, không cộng 24 giờ).
  - `formatInterval(ms: number) → string`: làm tròn tới phút; dưới 60 phút ghi "N phút"; làm tròn tới giờ, dưới 24 giờ ghi "N giờ"; làm tròn tới ngày, dưới 30 ngày ghi "N ngày"; dưới 12 tháng (tháng = 30 ngày) ghi số tháng có một chữ số thập phân, dấu phẩy, bỏ ",0"; còn lại ghi số năm (năm = 365 ngày) theo cùng cách. Dưới 1 phút ghi "dưới 1 phút".

- [ ] **Bước 1: Viết thêm vào `tests/scheduler.test.js`.** Thêm `process.env.TZ = 'Asia/Ho_Chi_Minh';` ngay sau các dòng `import`. Mọi con số dưới đây đã chạy thử với ts-fsrs 6.0.1:
  ```js
  import { createScheduler, dayStart, nextDayStart, formatInterval, newCardFsrs } from '../js/core/scheduler.js';
  import { normalizeSettings } from '../js/core/schema.js';
  import { makeCard } from './helpers/factories.js';
  const T0 = new Date('2026-12-10T13:00:00.000Z');
  const S = createScheduler(normalizeSettings({ enableFuzz: false }));
  const fresh = () => makeCard({ fsrs: newCardFsrs(T0) });
  const KEYS = ['due', 'stability', 'difficulty', 'scheduled_days', 'reps', 'lapses', 'learning_steps', 'state', 'last_review'];

  test('xem trước 4 mức cho thẻ mới: 1 phút, 5,5 phút, 10 phút, 8 ngày', () => {
    const p = S.preview(fresh(), T0);
    assert.deepEqual([1, 2, 3, 4].map((r) => p[r].intervalMs), [60000, 330000, 600000, 691200000]);
    assert.deepEqual(Object.keys(p[4].fsrs), KEYS);
    assert.equal(typeof p[4].fsrs.due, 'string');
  });
  test('chấm Nhớ hai lần: đang học, rồi lên lịch 2 ngày', () => {
    const a = S.rate(fresh(), 3, T0);
    assert.deepEqual([a.fsrs.state, a.fsrs.learning_steps, a.fsrs.due], [1, 1, '2026-12-10T13:10:00.000Z']);
    assert.equal(a.fsrsLog.state, 0); // trạng thái TRƯỚC khi chấm
    const b = S.rate(makeCard({ fsrs: a.fsrs }), 3, new Date('2026-12-10T13:10:00.000Z'));
    assert.deepEqual([b.fsrs.state, b.fsrs.scheduled_days, b.fsrs.due], [2, 2, '2026-12-12T13:10:00.000Z']);
    assert.deepEqual(Object.keys(b.fsrsLog), ['state', 'due', 'stability', 'difficulty', 'scheduled_days', 'learning_steps']);
  });
  test('thẻ ôn lại chấm Quên: học lại, sau 10 phút, tính một lần quên', () => {
    const easy = S.rate(fresh(), 4, T0).fsrs;
    const later = new Date(easy.due);
    const r = S.rate(makeCard({ fsrs: easy }), 1, later);
    assert.deepEqual([r.fsrs.state, r.fsrs.lapses, r.fsrsLog.state], [3, 1, 2]);
    assert.equal(Date.parse(r.fsrs.due) - later.getTime(), 600000);
  });
  test('xác suất còn nhớ: gần 0,9 đúng ngày đến hạn, giảm dần sau đó; thẻ mới là 0', () => {
    const easy = makeCard({ fsrs: S.rate(fresh(), 4, T0).fsrs });
    const due = new Date(easy.fsrs.due);
    assert.ok(Math.abs(S.retrievability(easy, due) - 0.9) < 0.01);
    assert.ok(S.retrievability(easy, new Date(due.getTime() + 10 * 86400000)) < S.retrievability(easy, due));
    assert.equal(S.retrievability(fresh(), T0), 0);
  });
  test('bước học đổi được trong cài đặt', () => {
    const S30 = createScheduler(normalizeSettings({ enableFuzz: false, learningSteps: ['1m', '30m'] }));
    assert.equal(S30.preview(fresh(), T0)[3].intervalMs, 30 * 60000);
  });
  test('ngày học bắt đầu lúc 04:00 giờ máy (Việt Nam là UTC+7)', () => {
    const cases = [
      ['2026-12-09T18:00:00.000Z', '2026-12-08T21:00:00.000Z'], // 01:00 ngày 10 → vẫn là ngày 9
      ['2026-12-09T20:59:00.000Z', '2026-12-08T21:00:00.000Z'], // 03:59 ngày 10 → vẫn là ngày 9
      ['2026-12-09T21:00:00.000Z', '2026-12-09T21:00:00.000Z'], // 04:00 ngày 10 → ngày 10
      ['2026-12-09T23:30:00.000Z', '2026-12-09T21:00:00.000Z'], // 06:30 ngày 10: giờ UTC còn ngày 9, ngày học là ngày 10
    ];
    for (const [now, start] of cases) assert.equal(dayStart(new Date(now)).toISOString(), start, now);
    assert.equal(nextDayStart(new Date('2026-12-09T23:30:00.000Z')).toISOString(), '2026-12-10T21:00:00.000Z');
  });
  test('khoảng thời gian dưới nút chấm', () => {
    const DAY = 86400000;
    const cases = [[30000, 'dưới 1 phút'], [60000, '1 phút'], [330000, '6 phút'], [600000, '10 phút'],
      [3 * 3600000, '3 giờ'], [8 * DAY, '8 ngày'], [30 * DAY, '1 tháng'], [45 * DAY, '1,5 tháng'],
      [365 * DAY, '1 năm'], [400 * DAY, '1,1 năm']];
    for (const [ms, text] of cases) assert.equal(formatInterval(ms), text, String(ms));
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết phần 2 của `js/core/scheduler.js`** theo phần Giao diện lập trình. Đầu file chú thích: "Ngày học tính theo giờ máy, bắt đầu lúc `dayStartHour`; mọi ngày giờ lưu trữ vẫn là chuỗi ISO UTC."
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm bộ xếp lịch FSRS và ngày học bắt đầu lúc 4 giờ sáng`.

### Task 16: Hàng đợi hôm nay

**File:**
- Tạo: `js/core/queue.js`, `tests/queue.test.js`

**Giao diện lập trình:**
- Dùng: `dayStart`, `nextDayStart`, `createScheduler` (Task 15); `subtreeIds`, `buildDeckTree`, `flattenTree` (Task 8); `getCardType` (Task 9).
- Cung cấp:
  - `buildQueue({ cards, notes, decks, todayLogs, settings, now, deckId = null, scheduler = createScheduler(settings) }) → { learning: Card[], review: Card[], newCards: Card[], counts: { learning, review, new, total } }`. `todayLogs` là các lần ôn có `reviewedAt ≥ dayStart(now)`.
  - `computeHomeData({ cards, notes, decks, todayLogs, settings, now }) → { counts, perDeck: Map<deckId, counts> }`. `perDeck.get(id)` bằng đúng `buildQueue({ …, deckId: id }).counts`, tức là số thẻ người dùng nhận được khi bấm "Ôn thư mục này".

Quy tắc của `buildQueue` (mục 9.5). Gọi `end = nextDayStart(now, settings.dayStartHour)`:
1. **Bỏ qua** thẻ không có ghi chú, thẻ có ghi chú mang kiểu lạ, và thẻ có `template` không thuộc kiểu của ghi chú. Nếu có `deckId`: chỉ lấy thẻ có `deckId` thuộc `subtreeIds(decks, deckId)`.
2. **Ứng viên:**
   - đang học: `state` là 1 hoặc 3, `due < end`, xếp theo `due` tăng dần (cả thẻ chưa tới giờ; phiên ôn ở Task 17 lo chuyện giờ giấc);
   - ôn lại: `state` là 2, `due < end`, xếp theo `retrievability(card, now)` tăng dần, rồi theo `due`, rồi theo `id`;
   - mới: `state` là 0.
3. **Thẻ anh em** (mỗi ghi chú tối đa một thẻ mỗi ngày):
   - đầu tiên, mỗi ghi chú "thuộc về" những thẻ của nó đã có lần ôn trong `todayLogs`;
   - rồi duyệt lần lượt đang học → ôn lại → mới. Thẻ của một ghi chú đã thuộc về **thẻ khác** thì bị bỏ (để hôm sau). Thẻ được nhận thì ghi chú của nó thuộc về thẻ đó;
   - nhờ vậy thẻ đang học đã ôn hôm nay vẫn được ôn tiếp, còn thẻ anh em của nó phải chờ.
4. **Thẻ mới:**
   - giới hạn = `max(0, settings.newCardsPerDay − số lần ôn trong todayLogs có fsrsLog.state === 0)`. Giới hạn này tính chung cho mọi thư mục, kể cả khi ôn một thư mục;
   - nhóm thẻ mới theo `card.deckId`. Thứ tự nhóm là thứ tự thư mục trong cây (`flattenTree`). Trong nhóm, xếp theo `createdAt`, rồi theo thứ tự chiều (`forward` trước `reverse`), rồi theo `id`;
   - lấy xoay vòng: mỗi lượt lấy một thẻ từ mỗi nhóm, theo thứ tự nhóm. Thẻ bị bỏ vì quy tắc anh em không tính vào lượt. Dừng khi đủ giới hạn hoặc hết thẻ.
5. `counts = { learning, review, new, total }`, với `total` là tổng ba số.

- [ ] **Bước 1: Viết test `tests/queue.test.js`.** Đặt `process.env.TZ = 'Asia/Ho_Chi_Minh'`. Dùng `NOW = new Date('2026-12-10T03:00:00.000Z')` (10:00 sáng ngày 10; ngày học kết thúc lúc `2026-12-10T21:00:00.000Z`). Dùng `settings = normalizeSettings({ enableFuzz: false, newCardsPerDay: 20 })`. Mỗi test tự dựng thư mục, ghi chú, thẻ bằng factories. Các test:
  ```js
  test('thứ tự: đang học → ôn lại → mới', …);
  // 1 thẻ state 1, 1 thẻ state 2 đến hạn, 1 thẻ mới, mỗi thẻ một ghi chú → learning, review, newCards mỗi danh sách 1 thẻ đúng id; counts.total 3.

  test('ôn lại: thẻ có xác suất còn nhớ thấp nhất lên trước', …);
  // hai thẻ state 2 cùng due; thẻ A stability 2, thẻ B stability 50, cùng last_review → A trước B.

  test('thẻ đến hạn trước 04:00 sáng mai thì tính hôm nay, từ 04:00 thì không', …);
  // thẻ state 2 due '2026-12-10T20:59:00.000Z' có; due '2026-12-10T21:00:00.000Z' không có.

  test('thẻ học lại đến hạn sau giờ bắt đầu ngày mai thì không tính hôm nay', …);

  test('giới hạn thẻ mới trừ đi số thẻ mới đã học hôm nay', …);
  // 25 thẻ mới; todayLogs có 5 lần ôn fsrsLog.state 0 và 3 lần fsrsLog.state 1 → newCards.length 15.

  test('newCardsPerDay đã học đủ thì không còn thẻ mới, không ra số âm', …);

  test('xoay vòng thẻ mới giữa các thư mục theo thứ tự cây', …);
  // thư mục "Chương 2" có a1, a2, a3; "Chương 10" có b1, b2 (createdAt tăng dần) → a1, b1, a2, b2, a3.

  test('thư mục cha có thẻ riêng thì là một nhóm, đứng trước thư mục con', …);

  test('trong một thư mục, thẻ mới theo thứ tự tạo', …);

  test('ghi chú 2 chiều mới: hôm nay chỉ học chiều xuôi', …);
  // newCards chỉ có thẻ forward; counts.new 1.

  test('chiều ngược đã ôn hôm nay thì chiều xuôi đến hạn để mai', …);
  // todayLogs có lần ôn của thẻ reverse; thẻ forward state 2 đến hạn → không có trong review.

  test('thẻ đang học đã ôn hôm nay vẫn được ôn tiếp', …);

  test('ôn một thư mục: chỉ thẻ trong thư mục và thư mục con; giới hạn thẻ mới vẫn tính chung', …);
  // newCardsPerDay 3; todayLogs có 2 thẻ mới (ở thư mục khác) → ôn thư mục X chỉ còn 1 thẻ mới.

  test('thẻ của ghi chú có kiểu lạ, hoặc không còn ghi chú, không vào hàng đợi', …);

  test('lần ôn lúc 03:59 sáng nay tính cho hôm qua', …);
  // todayLogs do test tự lọc bằng dayStart; log reviewedAt '2026-12-09T20:59:00.000Z' không được đưa vào → giới hạn thẻ mới đủ 20.

  test('computeHomeData: số của mỗi thư mục bằng số khi ôn thư mục đó', …);
  // perDeck.get(id) deepEqual buildQueue({ …, deckId: id }).counts với mọi thư mục; counts tổng deepEqual buildQueue không deckId.
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/queue.js`** theo các quy tắc trên. Đầu file chú thích lại 5 quy tắc, vì đây là chỗ design.md (mục 16) dặn dễ viết sai.
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm hàng đợi ôn hôm nay: thứ tự, giới hạn thẻ mới, thẻ anh em`.

### Task 17: Phiên ôn (logic thuần, có hoàn tác)

**File:**
- Tạo: `js/core/review-session.js`, `tests/review-session.test.js`

**Giao diện lập trình:**
- Dùng: kết quả của `buildQueue` (Task 16); `createScheduler` (Task 15).
- Cung cấp: `createReviewSession({ learning, review, newCards, scheduler, dayEnd: Date, learnAheadMs = 20 * 60000 }) → session`, với:
  - `session.next(now: Date) → { card, phase: 'question' } | { done: true, laterCount: number, nextDue: string | null }`. Chọn thẻ theo thứ tự: thẻ đang học có `due ≤ now` (sớm nhất trước) → ôn lại → mới → thẻ đang học có `due ≤ now + learnAheadMs` (cho ôn sớm). Không còn thẻ nào chọn được thì `done`; `laterCount` là số thẻ đang học còn lại (tới giờ muộn hơn 20 phút), `nextDue` là `due` sớm nhất của chúng.
  - `session.current → { card, phase: 'question' | 'answer' } | null`.
  - `session.flip() → void`: chuyển `question` thành `answer`.
  - `session.rate(rating, now: Date, durationMs: number) → { cardBefore: Card, cardAfter: Card, log: ReviewLog }`. Chỉ chấm được khi đang ở `answer`; nếu không thì ném `Error('Chưa lật thẻ.')`. `log = { id: crypto.randomUUID(), cardId, noteId, reviewedAt: now.toISOString(), rating, durationMs: min(durationMs, 60000), fsrsLog }`. Nếu thẻ sau khi chấm có `state` 1 hoặc 3 và `due < dayEnd` thì thẻ quay lại danh sách đang học; nếu không thì thẻ rời hàng đợi hôm nay. Chấm xong `current = null`.
  - `session.undo() → { cardBefore: Card, logId: string } | null`: bỏ lần chấm gần nhất. Thẻ đang hiện (nếu có) quay về đầu danh sách nó được lấy ra; `cardAfter` được gỡ khỏi hàng đợi; `cardBefore` thành thẻ đang hiện, ở `question`. Hoàn tác được nhiều lần liên tiếp. Không còn gì để hoàn tác thì trả `null`.
  - `session.dropCards(cardIds: Set<string>) → void`: bỏ các thẻ vừa bị xóa (sửa thẻ ở giữa phiên ôn) khỏi hàng đợi, khỏi thẻ đang hiện và khỏi ngăn hoàn tác.
  - `session.stats → { reviewed: number }` (hoàn tác thì trừ đi).

- [ ] **Bước 1: Viết test `tests/review-session.test.js`.** Dùng `createScheduler(normalizeSettings({ enableFuzz: false }))`, `T0 = new Date('2026-12-10T03:00:00.000Z')`, `dayEnd = new Date('2026-12-10T21:00:00.000Z')`. Thẻ đang học và thẻ ôn lại trong test được tạo bằng cách chấm thẻ mới bằng chính scheduler, để FSRS nhận trạng thái hợp lệ. Ví dụ: chấm Nhớ thẻ mới lúc T0 − 11 phút thì được thẻ đang học đến hạn lúc T0 − 1 phút; chấm Dễ lúc T0 − 8 ngày thì được thẻ ôn lại đến hạn lúc T0. Các test:
  ```js
  test('lấy thẻ: đang học đã tới giờ → ôn lại → mới → đang học trong 20 phút tới', …);
  // learning có L1 due T0−1m và L2 due T0+15m; review R1; new N1 → next() lần lượt L1, R1, N1, L2 (mỗi lần flip + rate 4 để thẻ rời hàng đợi).

  test('chấm khi chưa lật thì bị từ chối', () => {
    // next(T0) → current phase 'question'; assert.throws(() => s.rate(3, T0, 1000), /Chưa lật thẻ/);
    // flip(); rate(3, …) chạy; chấm thêm lần nữa ngay sau đó → throws /Chưa lật thẻ/ (current đã là null)
  });

  test('chấm Quên thẻ mới: thẻ quay lại sau 1 phút', …);
  // chỉ có N1 → rate 1 → next(T0) cho lại N1 nhờ ôn sớm (due T0+1m ≤ T0+20m); log.fsrsLog.state 0.

  test('chấm Nhớ ở bước học cuối: thẻ rời hàng đợi hôm nay', …);
  // thẻ state 1, learning_steps 1 → rate 3 → state 2, due +2 ngày ≥ dayEnd → next() là done, laterCount 0.

  test('hoàn tác: thẻ về y như trước, lần ôn bị bỏ, thẻ hiện lại ngay', () => {
    // next, flip, r = rate(3, T0, 4000); u = undo();
    // assert.deepEqual(u.cardBefore, thẻ ban đầu); assert.equal(u.logId, r.log.id);
    // assert.deepEqual(s.current, { card: thẻ ban đầu, phase: 'question' }); assert.equal(s.stats.reviewed, 0)
  });

  test('hoàn tác nhiều lần liên tiếp, đúng thứ tự ngược', …);
  // chấm A rồi B; undo() trả B; undo() trả A; undo() trả null.

  test('hoàn tác khi đang hiện thẻ khác: thẻ đó quay về hàng đợi, không mất', …);

  test('thời gian trả lời tối đa 60 giây', …);
  // rate(3, T0, 95000).log.durationMs === 60000

  test('thẻ bị xóa giữa phiên: bỏ khỏi hàng đợi và khỏi ngăn hoàn tác', …);

  test('hết thẻ: done; còn thẻ đang học quá 20 phút thì báo laterCount và nextDue', …);
  // scheduler với learningSteps ['1m', '30m']; N1 rate 3 → due T0+30m → next(T0) là { done: true, laterCount: 1, nextDue: '2026-12-10T03:30:00.000Z' }.
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/review-session.js`.** Phiên ôn giữ hàng đợi trong bộ nhớ, không tự ghi DB: màn hình ôn (Task 18) ghi bằng `recordReview` / `undoReview` theo kết quả trả về.
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm phiên ôn có hoàn tác nhiều bước`.

### Task 18: Màn hình ôn

**File:**
- Tạo: `js/ui/screens/review.js`, `css/review.css`
- Sửa: `js/ui/screens/index.js` (`review` trỏ tới `review.js`), `index.html`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `buildQueue` (Task 16); `createReviewSession` (Task 17); `createScheduler`, `dayStart`, `nextDayStart`, `formatInterval` (Task 15); `findMediaIds` (Task 11); `renderCardView`, `mountEditor` (Task 12); `listCards`, `listNotes`, `listDecks`, `listReviewLogsSince`, `recordReview`, `undoReview`, `getSettings`, `getNote`, `getCardsByNote`, `preloadMediaUrls` (Task 10); `appState`, `appEvents`, `bindKeys`, `setNavBar`, `navigate`, `showToast` (Task 5).
- Cung cấp: sự kiện `review-ended` (trên `appEvents`) với `detail = { reviewed: number }`, phát **một lần** khi phiên ôn kết thúc (hết thẻ hoặc rời màn hình) và đã chấm ít nhất một thẻ. Task 25 dùng sự kiện này để backup.

- [ ] **Bước 1: Viết `screens/review.js`** cho `#/on-tap` và `#/on-tap/<deckId>`:
  - **Mở màn hình:** đọc cài đặt, thẻ, ghi chú, thư mục, và lần ôn từ `dayStart(now, settings.dayStartHour)`; `buildQueue`, rồi `createReviewSession({ …, dayEnd: nextDayStart(now, settings.dayStartHour) })`. Đặt `appState.isReviewing = true`. Thanh trên cùng ghi còn lại bao nhiêu thẻ "Đang học · Ôn lại · Mới", và tên thư mục nếu ôn một thư mục.
  - **Hiện thẻ:** trước khi vẽ, `preloadMediaUrls(findMediaIds(nội dung ghi chú))`, rồi `renderCardView(el, { note, template, showAnswer: false })`. Mặt hỏi nằm giữa, chữ lớn. Nút "Lật thẻ" kèm gợi ý phím "Space".
  - **Lật** (Space hoặc Enter): mặt đáp hiện ngay dưới mặt hỏi. Bốn nút "Quên", "Khó", "Nhớ", "Dễ". Dưới mỗi nút là `formatInterval(preview[r].intervalMs)` (tính lúc lật) và gợi ý phím 1–4. Rê chuột vào nút thì hiện tên tiếng Anh (`title="Again"`…).
  - **Chấm** (phím 1–4, không nhận phím tự lặp, hoặc bấm nút): `session.rate(rating, new Date(), Date.now() − lúcHiệnMặtHỏi)` → `await recordReview(cardAfter, log)` → thẻ tiếp theo. Trong lúc đang ghi thì khóa bốn nút và phím chấm, để không chấm hai lần.
  - **Ctrl+Z:** `session.undo()`; có kết quả thì `await undoReview(cardBefore, logId)` và hiện lại thẻ đó; không có thì `showToast('Không còn gì để hoàn tác')`.
  - **E:** mở `mountEditor` trong một bảng trượt lớn cho ghi chú đang ôn. Trong lúc mở, phím của màn hình ôn tạm tắt. Lưu xong: đọc lại ghi chú (`getNote`) và thẻ của nó (`getCardsByNote`); thẻ nào của ghi chú này không còn (đổi 2 chiều thành Cơ bản) thì `session.dropCards`; vẽ lại thẻ đang hiện ở mặt hỏi.
  - **Esc:** về trang chính (các lần chấm đã được ghi ngay, không cần hỏi).
  - **Hết thẻ:** hiện tóm tắt "Đã ôn N thẻ trong M phút". Nếu `laterCount > 0` thì thêm "Còn K thẻ đang học, tới giờ lúc HH:mm". Nút "Về trang chính" (Enter).
  - **Rời màn hình** (`unmount`): `appState.isReviewing = false`; phát `review-ended` nếu chưa phát và `stats.reviewed > 0`.
  - Thẻ, công thức, code luôn nằm trên nền đặc. Chuyển thẻ dùng hiệu ứng lò xo nhẹ; khi giảm chuyển động thì đổi ngay.
- [ ] **Bước 2:** Sửa `screens/index.js`, `index.html`. `npm test` → PASS.
- [ ] **Bước 3: Ghi `docs/kiem-thu/chang-1.md` mục Task 18:**
  1. Tạo 3 thẻ (một thẻ 2 chiều), vào `#/on-tap`: thẻ 2 chiều chỉ hiện chiều xuôi.
  2. Space lật thẻ; dưới bốn nút ghi "1 phút", "6 phút", "10 phút", "8 ngày" (thẻ mới).
  3. Bấm 3 khi chưa lật: không có gì xảy ra. Giữ phím 3 thật lâu sau khi lật: chỉ một thẻ được chấm.
  4. Chấm vài thẻ, Ctrl+Z hai lần: hai thẻ cuối hiện lại theo thứ tự ngược.
  5. Bấm E, sửa mặt sau, Ctrl+Enter: thẻ hiện lại với nội dung mới.
  6. Chấm "Quên" một thẻ: khoảng 1 phút sau thẻ đó quay lại. Hết thẻ: hiện tóm tắt.
- [ ] **Bước 4: Commit** `Thêm màn hình ôn: lật, chấm bằng phím, hoàn tác, sửa khi đang ôn`.

### Task 19: Màn hình chính

**File:**
- Tạo: `js/ui/screens/home.js`, `css/home.css`
- Sửa: `js/ui/screens/index.js` (`home` trỏ tới `home.js`), `index.html`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `computeHomeData` (Task 16); `nextDayStart`, `dayStart` (Task 15); `buildDeckTree`, `flattenTree` (Task 8); `listCards`, `listNotes`, `listDecks`, `listReviewLogsSince`, `getSettings` (Task 10); `choiceDialog`, `bindKeys`, `setNavBar`, `navigate`, `icon` (Task 5).
- Cung cấp: trong trang có hai chỗ trống để task sau điền vào: `<div data-slot="backup-status">` (Task 25) và `<div data-slot="update-banner">` (Task 29).

- [ ] **Bước 1: Viết `screens/home.js`** theo mục 9.1 và mẫu đã chọn:
  - Tiêu đề lớn "Hôm nay".
  - Khối "Hôm nay cần ôn": số `counts.total` thật lớn; dòng chi tiết chỉ ghi phần khác 0, ví dụ "(3 đang học · 40 ôn lại · 20 mới)"; nút chính "Ôn ngay" kèm gợi ý phím Enter.
  - Chỗ trống `backup-status` ngay dưới khối này.
  - Cây thư mục dạng danh sách gom nhóm. Mỗi dòng ghi tên, số thẻ cần ôn của cả cây con (`perDeck`), dấu `›`. Bấm một dòng thì hỏi `choiceDialog` với hai lựa chọn "Ôn thư mục này" và "Xem thẻ".
  - Hàng nút: "Tạo thẻ" (N), "Nhập CSV" (I), "Danh sách thẻ" (D), "Cài đặt" (C). Phím Enter thì bắt đầu ôn, khi còn thẻ.
  - **App đang trống** (không có ghi chú nào và không có lần ôn nào): thay khối "Hôm nay cần ôn" bằng lời mời, hai nút "Tạo thẻ đầu tiên" và "Nhập CSV".
  - **Ôn hết rồi** (`total = 0` nhưng đã có ghi chú): "Hôm nay xong rồi".
  - **Tự làm mới:** hẹn giờ tới `nextDayStart(now)`; làm mới khi cửa sổ được focus lại (`visibilitychange` sang `visible`). `unmount` thì hủy hẹn giờ và các sự kiện.
- [ ] **Bước 2:** Sửa `screens/index.js`, `index.html`. `npm test` → PASS.
- [ ] **Bước 3: Ghi `docs/kiem-thu/chang-1.md` mục Task 19:**
  1. Lần đầu mở (chưa có thẻ): thấy "Tạo thẻ đầu tiên" và "Nhập CSV".
  2. Tạo 2 thẻ ở 2 thư mục: số tổng và số của từng thư mục đúng.
  3. Bấm một thư mục → "Ôn thư mục này": chỉ ôn thẻ của thư mục đó. Ôn hết: trang chính ghi "Hôm nay xong rồi".
  4. Thử các phím Enter, N, I, D, C trên trang chính. Đang gõ trong ô chữ thì các phím chữ cái không có tác dụng.
  5. Để app mở qua 4 giờ sáng (hoặc đổi giờ Windows): số thẻ tự làm mới.
- [ ] **Bước 4: Commit** `Thêm màn hình chính: số thẻ hôm nay, cây thư mục, phím tắt`.

### MỐC 2: tạo thẻ và ôn được

- [ ] **Bước 1:** `npm test` và `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 2:** Gộp các mục Task 10–19 trong `docs/kiem-thu/chang-1.md` thành **một danh sách thử ngắn** (không quá 12 dòng, ưu tiên: tạo thẻ có công thức, dán ảnh Win+Shift+S, thẻ 2 chiều, danh sách và tìm không dấu, ôn bằng phím, hoàn tác, sửa khi đang ôn, màn hình chính). Đưa người dùng, hỏi **một câu**: có gì sai hay khó dùng không. Chờ trả lời.
- [ ] **Bước 3:** Sửa những gì người dùng báo (mỗi lỗi một commit), rồi làm tiếp Bước 6.

---

## Bước 6 — Nhập CSV và mẫu lệnh cho AI

### Task 20: Đọc và ghi CSV

**File:**
- Tạo: `js/core/csv.js`, `tests/csv.test.js`

**Giao diện lập trình:**
- Cung cấp:
  - `CSV_NOT_UTF8 = "File không phải UTF-8. Trong Excel hãy chọn Lưu dạng 'CSV UTF-8'."` (câu đúng như mục 9.4).
  - `decodeUtf8(bytes: Uint8Array | ArrayBuffer) → string`: `new TextDecoder('utf-8', { fatal: true })` (tự bỏ BOM); lỗi thì ném `Error(CSV_NOT_UTF8)`.
  - `stripBom(text) → string`.
  - `stripFences(text) → string`: nếu dòng không rỗng đầu tiên là một rào (3 dấu backtick trở lên, có thể kèm tên như `csv`) thì bỏ dòng đó. Nếu đã bỏ rào mở và dòng không rỗng cuối cùng là rào đóng (chỉ có 3 dấu backtick trở lên) thì bỏ nó và mọi thứ sau nó. Kết quả là phần chữ nằm giữa hai rào. Không có rào mở thì trả nguyên văn, nên khối code nằm trong ô không bị đụng tới.
  - `detectDelimiter(text) → ',' | ';' | '\t'`: đếm từng dấu trên dòng đầu (bỏ qua phần trong ngoặc kép), lấy dấu nhiều nhất; hòa hoặc không có dấu nào thì lấy `,`.
  - `parseCsv(text, delimiter) → string[][]`: theo RFC 4180: ô trong ngoặc kép; `""` là một dấu ngoặc kép; được xuống dòng trong ô; nhận cả `\r\n` lẫn `\n`; bỏ dòng trống. Ngoặc kép chưa đóng thì ném `Error('Dấu ngoặc kép chưa đóng ở dòng <N>.')`, với N là dòng mở ngoặc.
  - `toCsv(rows: string[][], { bom = false } = {}) → string`: mọi ô đặt trong ngoặc kép, `"` viết thành `""`, các ô cách nhau bằng dấu phẩy, mỗi dòng kết thúc bằng `\r\n`; `bom` thì thêm `﻿` ở đầu (để Excel đọc đúng tiếng Việt).

- [ ] **Bước 1: Viết test `tests/csv.test.js`:**
  ```js
  import { decodeUtf8, stripBom, stripFences, detectDelimiter, parseCsv, toCsv, CSV_NOT_UTF8 } from '../js/core/csv.js';

  test('đọc UTF-8 và bỏ BOM; mã khác thì báo đúng câu', () => {
    assert.equal(decodeUtf8(new TextEncoder().encode('﻿mat_truoc\nTrường')), 'mat_truoc\nTrường');
    // "Tên" lưu bằng bảng mã Windows (ê = 0xEA) không phải UTF-8 hợp lệ
    assert.throws(() => decodeUtf8(new Uint8Array([0x54, 0xea, 0x6e])), { message: CSV_NOT_UTF8 });
    assert.equal(CSV_NOT_UTF8, "File không phải UTF-8. Trong Excel hãy chọn Lưu dạng 'CSV UTF-8'.");
    assert.equal(stripBom('﻿a'), 'a');
  });
  test('nhận dấu phân cách từ dòng đầu, bỏ qua dấu nằm trong ngoặc kép', () => {
    assert.equal(detectDelimiter('mat_truoc,mat_sau\n1;2;3;4'), ',');
    assert.equal(detectDelimiter('mat_truoc;mat_sau;tag'), ';');
    assert.equal(detectDelimiter('mat_truoc\tmat_sau'), '\t');
    assert.equal(detectDelimiter('"a;b;c",d'), ',');
    assert.equal(detectDelimiter('chi_mot_cot'), ',');
  });
  test('ngoặc kép, "" và xuống dòng trong ô; CRLF', () => {
    assert.deepEqual(parseCsv('a,b\r\n"x, y","Anh ấy nói ""chào"""\r\n', ','), [['a', 'b'], ['x, y', 'Anh ấy nói "chào"']]);
    assert.deepEqual(parseCsv('"dòng 1\ndòng 2",b', ','), [['dòng 1\ndòng 2', 'b']]);
  });
  test('LaTeX có dấu \\ và dấu phẩy nằm trong ô', () => {
    assert.deepEqual(parseCsv('"$\\frac{a,b}{c}$","$x_1, x_2$"', ','), [['$\\frac{a,b}{c}$', '$x_1, x_2$']]);
  });
  test('dấu ; và Tab', () => {
    assert.deepEqual(parseCsv('a;"b;c"\n1;2', ';'), [['a', 'b;c'], ['1', '2']]);
    assert.deepEqual(parseCsv('a\tb\n1\t2', '\t'), [['a', 'b'], ['1', '2']]);
  });
  test('bỏ dòng trống, giữ ô trống', () => {
    assert.deepEqual(parseCsv('a,b\n\n1,\n', ','), [['a', 'b'], ['1', '']]);
  });
  test('ngoặc kép chưa đóng thì báo lỗi kèm số dòng', () => {
    assert.throws(() => parseCsv('a,b\n"x,y\n', ','), /ngoặc kép chưa đóng ở dòng 2/);
  });
  test('bỏ rào ``` mà AI bọc quanh CSV, không đụng khối code nằm trong ô', () => {
    assert.equal(stripFences('```csv\na,b\n1,2\n```\n'), 'a,b\n1,2\n');
    assert.equal(stripFences('```\na,b\n```'), 'a,b\n');
    const inCell = 'a,b\n"x","```c\nint x;\n```"\n';
    assert.equal(stripFences(inCell), inCell);
  });
  test('toCsv: mọi ô trong ngoặc kép, CRLF; đọc lại ra y như cũ', () => {
    assert.equal(toCsv([['a', 'b"c']]), '"a","b""c"\r\n');
    const rows = [['mat_truoc', 'mat_sau'], ['a, b', 'Anh ấy nói "chào"'], ['dòng 1\ndòng 2', '  có khoảng trắng  ']];
    assert.deepEqual(parseCsv(toCsv(rows), ','), rows);
    assert.ok(toCsv(rows, { bom: true }).startsWith('﻿"mat_truoc"'));
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/csv.js`** theo phần Giao diện lập trình. `parseCsv` là một vòng lặp đọc từng ký tự với hai trạng thái "trong ngoặc kép" và "ngoài ngoặc kép"; không dùng biểu thức chính quy để tách ô.
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm đọc và ghi CSV theo chuẩn RFC 4180`.

### Task 21: Từ CSV thành ghi chú; mẫu lệnh cho AI

**File:**
- Tạo: `js/core/csv-import.js`, `tests/csv-import.test.js`, `js/core/ai-prompt.js`, `tests/ai-prompt.test.js`, `docs/mau-lenh-ai.md`

**Giao diện lập trình:**
- Dùng: `stripBom`, `stripFences`, `detectDelimiter`, `parseCsv`, `toCsv` (Task 20); `nfc`, `fold`, `textKey`, `parseTags` (Task 8); `parseDeckPath`, `findChild`, `planEnsurePath` (Task 8); `newNote`, `planNoteSave` (Task 9); `findMathErrors` (Task 11).
- Cung cấp (`csv-import.js`):
  - `COLUMN_ALIASES = { front: ['mat_truoc', 'front'], back: ['mat_sau', 'back'], extra: ['chu_thich', 'extra', 'ghi_chu'], tags: ['tag', 'tags'], deck: ['thu_muc', 'deck'], type: ['kieu', 'type'] }`.
  - `mapHeader(row: string[]) → { columns: { front?, back?, extra?, tags?, deck?, type? }, hasHeader: boolean }` (giá trị là số thứ tự cột). Tên cột so sau khi `fold` và đổi khoảng trắng, dấu `-` thành `_`, nên "Mặt trước" cũng được nhận. Dòng đầu không có tên cột nào quen thì `hasHeader: false` và `columns = { front: 0, back: 1, extra: 2, tags: 3 }`.
  - `parseTypeValue(value) → 'basic' | 'basic-reverse' | null | undefined`: ô trống → `null` (dùng kiểu mặc định). Sau khi `fold`: `co ban`, `co-ban`, `basic` → `'basic'`; `2 chieu`, `2-chieu`, `basic-reverse`, `co ban (2 chieu)` → `'basic-reverse'`. Giá trị khác → `undefined` (lỗi).
  - `analyzeCsv({ text, defaultDeckId, defaultType, decks, notes }) → ImportAnalysis`:
    ```
    ImportAnalysis = {
      delimiter, hasHeader, warnings: string[],
      rows: Array<{ index, front, back, extra, tags: string[], deckParts: string[] | null, deckId: string | null,
                    type, status: 'ok' | 'duplicate' | 'error', errors: string[], mathErrors: Array<{ tex, message }> }>,
      summary: { ok, duplicates, errors, mathWarnings }
    }
    ```
    - Các bước: `stripBom` → `stripFences` → `detectDelimiter` → `parseCsv` → `mapHeader`. `index` là số thứ tự dòng dữ liệu, bắt đầu từ 1. Dòng mà mọi ô đều trống thì bỏ qua.
    - Mặt trước, mặt sau, chú thích: `nfc`, bỏ khoảng trắng hai đầu, giữ xuống dòng bên trong. Tag: `parseTags`. Thư mục: `parseDeckPath`; ô trống thì dùng `defaultDeckId`. Đường dẫn đã có đủ thì `deckId` là thư mục đó; chưa có thì `deckId: null`, giữ `deckParts`.
    - **Lỗi** (không nhập): `'Thiếu mặt trước.'`, `'Thiếu mặt sau.'`, `'Kiểu lạ: “<giá trị>”.'`, `'Chưa có thư mục: hãy chọn thư mục mặc định hoặc điền cột thu_muc.'`.
    - **Trùng:** cùng `textKey(front)` với một ghi chú có sẵn trong **đúng** thư mục đó, hoặc với một dòng không lỗi phía trên có cùng thư mục. Thư mục chưa tồn tại thì so theo đường dẫn đã `textKey` từng phần.
    - **Cảnh báo:** `mathErrors = findMathErrors(front + '\n' + back + '\n' + extra)`; dòng vẫn được nhập.
    - `warnings`: khi `hasHeader` là `false` thì có câu "Dòng đầu không có tên cột quen thuộc. App hiểu các cột theo thứ tự: mặt trước, mặt sau, chú thích, tag."
  - `buildImportPlan(analysis, { decks, includeDuplicates = false, importId, nowIso }) → { decksToCreate: Deck[], notes: Note[], cards: Card[] }`. Lấy các dòng `ok` (và cả `duplicate` nếu `includeDuplicates`), theo thứ tự dòng. Thư mục thiếu được tạo một lần bằng `planEnsurePath` (cộng dồn qua các dòng), giữ cách viết của dòng đầu tiên gặp nó. Mỗi ghi chú có `source = { kind: 'csv', importId, importedAt: nowIso }`. `createdAt` của dòng thứ i (đếm từ 0) là `nowIso` cộng i mili giây, để thẻ mới ra đúng thứ tự trong file. Thẻ sinh bằng `planNoteSave`.
  - `formatImportSummary({ toImport, duplicates, includeDuplicates, errors, mathWarnings, newDecks }) → string`. Ví dụ đúng mục 9.4: `'50 thẻ mới · 2 trùng (bỏ qua) · 1 lỗi · sẽ tạo 1 thư mục mới'`. Phần nào bằng 0 thì bỏ, trừ "N thẻ mới". Nhập cả dòng trùng thì ghi "(vẫn nhập)". Có công thức lỗi thì thêm "K dòng có công thức lỗi". Thứ tự: thẻ mới, trùng, lỗi, công thức lỗi, thư mục mới.
- Cung cấp (`ai-prompt.js`): `AI_PROMPT: string` (giống hệt khối lệnh trong `docs/mau-lenh-ai.md`); `SAMPLE_CSV_ROWS: string[][]`: dòng tiêu đề `mat_truoc, mat_sau, chu_thich, tag, thu_muc, kieu` và 3 dòng ví dụ (một công thức, một khối code C nhiều dòng, một thẻ 2 chiều), mọi dòng có `thu_muc` là `Thẻ mẫu`.

- [ ] **Bước 1: Viết test `tests/csv-import.test.js`:**
  ```js
  import { mapHeader, parseTypeValue, analyzeCsv, buildImportPlan, formatImportSummary } from '../js/core/csv-import.js';
  import { makeDeck, makeNote } from './helpers/factories.js';
  const decks = [makeDeck({ id: 'k', name: 'Kỳ 20261' }), makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' })];
  const notes = [makeNote({ deckId: 't', fields: { front: 'Định luật Gauss', back: 'x', extra: '' } })];
  const run = (text) => analyzeCsv({ text, defaultDeckId: 't', defaultType: 'basic', decks, notes });
  const NOW = '2026-12-10T13:00:00.000Z';

  test('tên cột và tên khác, không phân biệt hoa thường, viết có dấu cũng nhận', () => {
    assert.deepEqual(mapHeader(['FRONT', 'back', 'ghi_chu', 'Tags', 'deck', 'type']).columns,
      { front: 0, back: 1, extra: 2, tags: 3, deck: 4, type: 5 });
    assert.deepEqual(mapHeader(['Mặt trước', 'Mặt sau']).columns, { front: 0, back: 1 });
  });
  test('dòng đầu không phải tiêu đề: hiểu theo thứ tự cột và cảnh báo', () => {
    const a = run('Tần số cắt,$f_c$,ghi chú,tag1');
    assert.equal(a.hasHeader, false);
    assert.deepEqual([a.rows[0].front, a.rows[0].back, a.rows[0].extra, a.rows[0].tags], ['Tần số cắt', '$f_c$', 'ghi chú', ['tag1']]);
    assert.match(a.warnings[0], /^Dòng đầu không có tên cột quen thuộc/);
  });
  test('thiếu mặt trước hoặc mặt sau là lỗi', () => {
    const a = run('mat_truoc,mat_sau\n,có mặt sau\ncó mặt trước,');
    assert.deepEqual(a.rows.map((r) => [r.status, r.errors[0]]), [['error', 'Thiếu mặt trước.'], ['error', 'Thiếu mặt sau.']]);
    assert.equal(a.summary.errors, 2);
  });
  test('cột kiểu', () => {
    const cases = [['Cơ bản', 'basic'], ['co-ban', 'basic'], ['2 chiều', 'basic-reverse'], ['2-chieu', 'basic-reverse'],
      ['basic-reverse', 'basic-reverse'], ['', null]];
    for (const [v, t] of cases) assert.equal(parseTypeValue(v), t, v);
    assert.equal(parseTypeValue('cloze'), undefined);
    const a = run('mat_truoc,mat_sau,kieu\na,b,cloze\nc,d,');
    assert.deepEqual([a.rows[0].status, a.rows[0].errors[0]], ['error', 'Kiểu lạ: “cloze”.']);
    assert.equal(a.rows[1].type, 'basic');
  });
  test('trùng: cùng mặt trước trong đúng thư mục, so sau khi chuẩn hóa; trùng với dòng phía trên', () => {
    const a = run('mat_truoc,mat_sau,thu_muc\n"định luật  GAUSS",y,Kỳ 20261 > Trường điện từ\nĐịnh luật Gauss,y,Kỳ 20261\nAmpère,z,\nAmpère,z,');
    assert.deepEqual(a.rows.map((r) => r.status), ['duplicate', 'ok', 'ok', 'duplicate']);
    assert.equal(a.summary.duplicates, 2);
  });
  test('chuẩn hóa NFC, giữ xuống dòng trong ô, bỏ khoảng trắng hai đầu', () => {
    const a = run(`mat_truoc,mat_sau\n"${'Trường'.normalize('NFD')}","  dòng 1\ndòng 2  "`);
    assert.equal(a.rows[0].front, 'Trường');
    assert.equal(a.rows[0].back, 'dòng 1\ndòng 2');
  });
  test('LaTeX có dấu phẩy và dấu \\ trong ô; công thức lỗi chỉ là cảnh báo', () => {
    const a = run('mat_truoc,mat_sau\n"Tổng","$\\sum_{i=1}^{n} a_i, n \\ge 1$"\n"Lỗi","$\\frac{1$"');
    assert.equal(a.rows[0].back, '$\\sum_{i=1}^{n} a_i, n \\ge 1$');
    assert.deepEqual(a.rows.map((r) => [r.status, r.mathErrors.length]), [['ok', 0], ['ok', 1]]);
    assert.equal(a.summary.mathWarnings, 1);
  });
  test('dán từ AI: bỏ rào ```csv, nhận dấu ;', () => {
    const a = run('```csv\nmat_truoc;mat_sau\na;b\n```');
    assert.deepEqual([a.delimiter, a.rows.length, a.rows[0].back], [';', 1, 'b']);
  });
  test('không có thư mục mặc định mà dòng cũng không ghi thư mục thì là lỗi', () => {
    const a = analyzeCsv({ text: 'mat_truoc,mat_sau\na,b', defaultDeckId: null, defaultType: 'basic', decks, notes });
    assert.match(a.rows[0].errors[0], /^Chưa có thư mục/);
  });
  test('kế hoạch nhập: thư mục mới tạo một lần, đúng cách viết; thứ tự tạo theo dòng; bỏ dòng trùng', () => {
    const a = run('mat_truoc,mat_sau,thu_muc,kieu\na,1,Kỳ 20261 > Mạch điện tử,\nb,2,kỳ 20261 > mạch điện tử,2 chiều\nĐịnh luật Gauss,3,,');
    const p = buildImportPlan(a, { decks, includeDuplicates: false, importId: 'imp1', nowIso: NOW });
    assert.deepEqual(p.decksToCreate.map((d) => [d.name, d.parentId]), [['Mạch điện tử', 'k']]);
    assert.deepEqual(p.notes.map((n) => [n.fields.front, n.createdAt]),
      [['a', '2026-12-10T13:00:00.000Z'], ['b', '2026-12-10T13:00:00.001Z']]);
    assert.deepEqual(p.notes[0].source, { kind: 'csv', importId: 'imp1', importedAt: NOW });
    assert.ok(p.notes.every((n) => n.deckId === p.decksToCreate[0].id));
    assert.equal(p.cards.length, 3); // a: 1 thẻ; b (2 chiều): 2 thẻ
    assert.equal(buildImportPlan(a, { decks, includeDuplicates: true, importId: 'imp1', nowIso: NOW }).notes.length, 3);
  });
  test('dòng tóm tắt', () => {
    assert.equal(formatImportSummary({ toImport: 50, duplicates: 2, includeDuplicates: false, errors: 1, mathWarnings: 0, newDecks: 1 }),
      '50 thẻ mới · 2 trùng (bỏ qua) · 1 lỗi · sẽ tạo 1 thư mục mới');
    assert.equal(formatImportSummary({ toImport: 52, duplicates: 2, includeDuplicates: true, errors: 0, mathWarnings: 3, newDecks: 0 }),
      '52 thẻ mới · 2 trùng (vẫn nhập) · 3 dòng có công thức lỗi');
  });
  ```
- [ ] **Bước 2: Viết `docs/mau-lenh-ai.md`:** vài dòng hướng dẫn (chép lệnh → dán vào khung chat của AI cùng bài giảng → AI trả về một khối CSV → bấm nút chép của AI → dán vào màn hình "Nhập CSV"), rồi khối lệnh đặt trong rào 4 dấu backtick (vì bên trong có ```` ``` ````). Nội dung khối lệnh lấy từ Phụ lục A của design.md.
- [ ] **Bước 3: Viết test `tests/ai-prompt.test.js`:**
  ```js
  import { readFileSync } from 'node:fs';
  import { AI_PROMPT, SAMPLE_CSV_ROWS } from '../js/core/ai-prompt.js';
  import { analyzeCsv } from '../js/core/csv-import.js';
  import { toCsv } from '../js/core/csv.js';

  test('mẫu lệnh trong app giống hệt docs/mau-lenh-ai.md', () => {
    const md = readFileSync(new URL('../docs/mau-lenh-ai.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(AI_PROMPT, md.match(/````\n([\s\S]*?)\n````/)[1]);
    assert.match(AI_PROMPT, /mat_truoc,mat_sau,chu_thich,tag/);
  });
  test('file CSV mẫu nhập được hết, không lỗi, không cảnh báo', () => {
    const a = analyzeCsv({ text: toCsv(SAMPLE_CSV_ROWS, { bom: true }), defaultDeckId: null, defaultType: 'basic', decks: [], notes: [] });
    assert.equal(a.hasHeader, true);
    assert.equal(a.rows.length, SAMPLE_CSV_ROWS.length - 1);
    assert.deepEqual([a.summary.errors, a.summary.mathWarnings], [0, 0]);
  });
  ```
- [ ] **Bước 4:** `npm test` → FAIL.
- [ ] **Bước 5: Viết `js/core/csv-import.js` và `js/core/ai-prompt.js`.** Đầu `ai-prompt.js` chú thích: "Sửa mẫu lệnh thì sửa cả `docs/mau-lenh-ai.md`; test kiểm tra hai bản giống nhau."
- [ ] **Bước 6:** `npm test` → PASS.
- [ ] **Bước 7: Commit** `Thêm xử lý CSV thành ghi chú, tìm trùng, mẫu lệnh cho AI`.

### Task 22: Màn hình nhập CSV, nhập trong một giao dịch, hoàn tác

**File:**
- Tạo: `js/data/import.js`, `tests/browser/import.browser.js`, `js/ui/components/download.js`, `js/ui/screens/import.js`, `css/import.css`
- Sửa: `tests/browser/all.js`, `js/ui/screens/index.js` (`import` trỏ tới `import.js`), `index.html`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `decodeUtf8`, `toCsv` (Task 20); `analyzeCsv`, `buildImportPlan`, `formatImportSummary`, `AI_PROMPT`, `SAMPLE_CSV_ROWS` (Task 21); `renderMarkdown` (Task 11); `deckPicker`, `segmentedControl` (Task 12); `listDecks`, `listNotes`, `getDb`, `markChanged` (Task 10); `confirmDialog`, `showToast`, `bindKeys`, `setNavBar`, `navigate` (Task 5).
- Cung cấp (`data/import.js`):
  - `importNotes({ decksToCreate, notes, cards }) → Promise<void>`: **một** giao dịch ghi vào `decks`, `notes`, `cards`, dùng `add` (không dùng `put`), nên không bao giờ ghi đè bản ghi có sẵn. Lỗi ở bất kỳ bản ghi nào thì không có gì được ghi. Xong thì `markChanged()`.
  - `undoImport({ importId, createdDeckIds }) → Promise<void>`: một giao dịch. Tìm ghi chú có `source.importId === importId` và thẻ của chúng. Nếu có lần ôn nào của các thẻ này thì ném `Error('Đã có thẻ được ôn, không hoàn tác được.')` và không xóa gì. Nếu không thì xóa các ghi chú và thẻ đó, rồi xóa những thư mục trong `createdDeckIds` không còn ghi chú hay thư mục con nào. Xong thì `markChanged()`.
- Cung cấp (`components/download.js`): `downloadFile(fileName: string, content: string | Blob, mime = 'application/json') → void` (tạo link tạm có thuộc tính `download`). Task 26 cũng dùng hàm này.

- [ ] **Bước 1: Viết test `tests/browser/import.browser.js`** và thêm dòng `import` vào `tests/browser/all.js`:
  - `nhập: thư mục, ghi chú, thẻ vào hết trong một giao dịch` → kế hoạch có 1 thư mục mới, 3 ghi chú (một ghi chú 2 chiều), 4 thẻ → đếm đúng 1, 3, 4; `backupState.dirty === true`.
  - `một bản ghi lỗi thì không có gì được ghi` → kế hoạch có hai thẻ cùng `id` → `rejects`; số thư mục, ghi chú, thẻ vẫn là 0.
  - `hoàn tác: xóa ghi chú, thẻ và thư mục mới của lần nhập; thư mục có sẵn vẫn còn` → trước khi nhập có 1 thư mục; sau hoàn tác còn đúng thư mục đó, 0 ghi chú, 0 thẻ.
  - `thư mục mới đã có thêm thẻ khác thì hoàn tác không xóa thư mục đó` → sau khi nhập, `saveNote` một ghi chú tay vào thư mục mới → hoàn tác → thư mục và ghi chú tay vẫn còn.
  - `đã ôn một thẻ thì không hoàn tác được` → `recordReview` một thẻ của lần nhập → `rejects(undoImport(…), /không hoàn tác được/)`; số ghi chú, thẻ không đổi.
- [ ] **Bước 2:** `npm run test:browser` → FAIL ở 5 test mới.
- [ ] **Bước 3: Viết `js/data/import.js`.** `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 4: Viết `screens/import.js`** cho `#/nhap-csv`:
  - Segmented control "Dán nội dung | Chọn file". Dán: ô chữ lớn, font code, chữ gợi ý "Dán CSV vào đây". Chọn file: nút "Chọn file .csv" → `file.arrayBuffer()` → `decodeUtf8`; lỗi thì hiện câu báo màu đỏ ngay dưới nút.
  - "Thư mục mặc định" (`deckPicker`, cho các dòng không ghi thư mục) và "Kiểu mặc định" (segmented control "Cơ bản | 2 chiều").
  - Ngừng gõ 300 ms thì phân tích lại: `analyzeCsv` → `buildImportPlan` → dòng tóm tắt `formatImportSummary` (với `toImport = plan.notes.length`, `newDecks = plan.decksToCreate.length`) và các cảnh báo. Toggle "Vẫn nhập các dòng trùng".
  - **Xem trước** mọi dòng: số dòng, nhãn ("Lỗi" đỏ, "Trùng" xám, "Công thức lỗi" vàng), mặt trước và mặt sau đã hiển thị bằng `renderMarkdown` trên nền đặc, thư mục, tag, kiểu. Câu lỗi hiện ngay dưới dòng.
  - Nút "Nhập N thẻ" (nút chính, tắt khi N = 0; phím Ctrl+Enter). Trước khi nhập thì đọc lại thư mục và ghi chú, phân tích lại một lần, rồi `importNotes` với `importId = crypto.randomUUID()`.
  - Nút "Chép mẫu lệnh cho AI" → `navigator.clipboard.writeText(AI_PROMPT)` → báo "Đã chép mẫu lệnh. Dán vào khung chat của AI cùng bài giảng." Nút "Tải file CSV mẫu" → `downloadFile('the-mau.csv', toCsv(SAMPLE_CSV_ROWS, { bom: true }), 'text/csv')`.
  - **Màn hình kết quả:** "Đã nhập N thẻ" (thêm "và tạo K thư mục mới" nếu có). Nút "Hoàn tác lần nhập này" (chỉ có ở đây): hỏi xác nhận → `undoImport` → báo "Đã hoàn tác lần nhập". Nút "Về trang chính" (Enter).
- [ ] **Bước 5:** Sửa `screens/index.js`, `index.html`. `npm test` → PASS.
- [ ] **Bước 6: Ghi `docs/kiem-thu/chang-1.md` mục Task 22:**
  1. Bấm "Chép mẫu lệnh cho AI", dán vào ChatGPT hoặc Claude cùng vài trang bài giảng. AI trả CSV: bấm nút chép của AI, dán vào app. Xem trước hiện công thức đúng.
  2. Bấm giờ: từ lúc dán tới lúc bấm "Nhập" khoảng 50 thẻ mất dưới 1 phút.
  3. Trong Excel, lưu một file kiểu "CSV (phân cách bằng dấu phẩy)" (không phải UTF-8), chọn file đó: app báo đúng câu về UTF-8. Lưu lại kiểu "CSV UTF-8": đọc đúng, kể cả khi Excel dùng dấu `;`.
  4. Dán lại đúng CSV vừa nhập: mọi dòng hiện "Trùng" và được bỏ qua.
  5. Nhập xong bấm "Hoàn tác lần nhập này": thẻ và thư mục mới tạo biến mất.
- [ ] **Bước 7: Commit** `Thêm màn hình nhập CSV có xem trước và hoàn tác`.

---

## Bước 7 — Backup tự động, xuất file, khôi phục

### Task 23: Định dạng file backup

**File:**
- Tạo: `js/core/backup-format.js`, `tests/backup-format.test.js`

**Giao diện lập trình:**
- Dùng: `SCHEMA_VERSION`, `normalizeSettings` (Task 7); `migrateDump` (Task 7); `getCardType` (Task 9); `findMediaIds` (Task 11).
- Cung cấp:
  - `BACKUP_FORMAT = 'flashcard-backup'`; `INFO_FORMAT = 'flashcard-backup-info'`; `BACKUP_ABOUT` (chép đúng câu `about` ở mục 9.7); `STORE_KEYS = ['decks', 'notes', 'cards', 'reviewLogs', 'media']`.
  - `mediaFilePath(media: MediaMeta) → string`, ví dụ `'anh/<id>.webp'` (đuôi lấy theo `mime`: `image/webp` → `webp`, `image/png` → `png`, `image/jpeg` → `jpg`).
  - `buildBackup({ dump, appVersion, environment, exportedAt, mediaData = null }) → object`. Thứ tự khóa: `format, about, schemaVersion, appVersion, collectionId, collectionCreatedAt, environment, exportedAt, counts, settings, decks, notes, cards, reviewLogs, media`. `schemaVersion = SCHEMA_VERSION`; `counts` đếm từ `dump`. Mỗi ảnh là `{ id, mime, width, height, bytes, createdAt }`, cộng thêm `file: mediaFilePath(m)` khi `mediaData` là `null` (backup vào thư mục), hoặc `dataBase64: mediaData.get(id)` khi `mediaData` là một `Map` (file xuất bằng tay).
  - `serializeBackup(backup) → string` = `JSON.stringify(backup, null, 2) + '\n'`.
  - `parseBackupText(text) → { ok: true, backup } | { ok: false, reason }`. JSON hỏng thì `reason = 'File hỏng hoặc không phải JSON (có thể bị cắt dở).'`.
  - `validateBackup(backup) → { ok: true, warnings: string[] } | { ok: false, reason: string }`. Kiểm tra theo thứ tự, gặp lỗi đầu tiên thì dừng:
    1. không phải object hoặc `format` sai → `'Đây không phải file backup của app Flashcard.'`
    2. `schemaVersion` không phải số nguyên ≥ 1 → `'File backup thiếu số phiên bản dữ liệu.'`
    3. `schemaVersion > SCHEMA_VERSION` → `'Backup này từ bản app mới hơn. Hãy cập nhật app trước.'` (đúng câu ở mục 7.2)
    4. thiếu `collectionId`, `exportedAt`, `counts`, `settings` hay một mảng trong `STORE_KEYS` → `'File backup thiếu phần “<tên>”.'`
    5. `counts` khác số bản ghi thật → `'Số <nhãn> trong file không khớp: ghi <a>, thực có <b>. File có thể bị cắt dở.'` (nhãn: thư mục, ghi chú, thẻ, lần ôn, ảnh)
    6. bản ghi thiếu trường bắt buộc → `'Một <nhãn> thiếu trường “<tên trường>” (mã <id>).'`. Trường bắt buộc: thư mục `id, name, parentId, createdAt`; ghi chú `id, type, deckId, tags, fields.front, fields.back, createdAt`; thẻ `id, noteId, template, deckId, fsrs.due, fsrs.state, createdAt`; lần ôn `id, cardId, reviewedAt, rating`; ảnh `id, mime` và một trong hai `file` / `dataBase64`.
    7. trùng mã trong một kho → `'Trùng mã <nhãn>: <id>.'`
    8. tham chiếu gãy: `'Thư mục <id> nằm trong thư mục không có.'`, `'Ghi chú <id> nằm trong thư mục không có.'`, `'Thẻ <id> trỏ tới ghi chú không có.'`. Lần ôn trỏ tới thẻ đã xóa thì **được phép** (lịch sử ôn được giữ khi xóa thẻ).
    9. cây thư mục có vòng lặp → `'Cây thư mục bị vòng lặp.'`

    Cảnh báo (không chặn): `'<n> thẻ có thư mục lệch với ghi chú; app sẽ sửa theo ghi chú.'`; `'<n> ghi chú có kiểu lạ; app sẽ giữ nguyên và chỉ cho xem.'`; `'<n> ảnh được nhắc tới trong thẻ nhưng không có trong backup.'`.
  - `summarizeBackup(backup) → { exportedAt, environment, schemaVersion, appVersion, collectionId, counts }`.
  - `backupToDump(backup) → Dump`: chạy `migrateDump` từ `backup.schemaVersion`; `collection = { collectionId, createdAt: collectionCreatedAt ?? exportedAt }`; `settings = normalizeSettings(backup.settings)`; sửa `card.deckId` theo ghi chú; ảnh chỉ giữ `{ id, mime, width, height, bytes, createdAt }`.
  - `buildInfo({ collectionId, deviceId, environment, appVersion, lastBackupAt, counts }) → object`, thứ tự khóa: `format, collectionId, deviceId, environment, schemaVersion, appVersion, lastBackupAt, counts`.
  - `parseInfo(text) → Info | null` (`null` khi JSON hỏng, sai `format`, hoặc thiếu `collectionId` / `deviceId`).

- [ ] **Bước 1: Viết test `tests/backup-format.test.js`:**
  ```js
  import { readFileSync } from 'node:fs';
  import { buildBackup, serializeBackup, parseBackupText, validateBackup, summarizeBackup, backupToDump,
    buildInfo, parseInfo, mediaFilePath } from '../js/core/backup-format.js';
  const text = readFileSync(new URL('./fixtures/backup-v1.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const fixture = JSON.parse(text);
  const copy = () => structuredClone(fixture);
  const reasonOf = (b) => { const r = validateBackup(b); assert.equal(r.ok, false); return r.reason; };

  test('đọc file mẫu rồi tạo lại: giống hệt từng ký tự', () => {
    const mediaData = new Map(fixture.media.map((m) => [m.id, m.dataBase64]));
    const again = buildBackup({ dump: backupToDump(fixture), appVersion: fixture.appVersion,
      environment: fixture.environment, exportedAt: fixture.exportedAt, mediaData });
    assert.equal(serializeBackup(again), text);
  });
  test('file mẫu hợp lệ, kể cả lần ôn của thẻ đã xóa', () => {
    assert.deepEqual(validateBackup(fixture), { ok: true, warnings: [] });
  });
  test('backup vào thư mục: ảnh ghi tên file, không chứa nội dung ảnh', () => {
    const b = buildBackup({ dump: backupToDump(fixture), appVersion: '1.0.0', environment: 'ban-thu', exportedAt: fixture.exportedAt });
    assert.equal(b.media[0].file, `anh/${fixture.media[0].id}.webp`);
    assert.equal(b.media[0].file, mediaFilePath(fixture.media[0]));
    assert.equal('dataBase64' in b.media[0], false);
  });
  test('tóm tắt đếm đúng', () => {
    assert.deepEqual(summarizeBackup(fixture).counts, { decks: 2, notes: 2, cards: 3, reviewLogs: 3, media: 1 });
    assert.equal(summarizeBackup(fixture).environment, 'ban-thu');
  });
  test('từ chối file hỏng hoặc bị cắt dở', () => {
    assert.equal(parseBackupText(text.slice(0, Math.floor(text.length / 2))).ok, false);
    const cut = copy(); cut.notes.pop();
    assert.match(reasonOf(cut), /không khớp: ghi 2, thực có 1/);
  });
  test('từ chối sai định dạng, quá mới, thiếu phần', () => {
    assert.match(reasonOf({ ...copy(), format: 'abc' }), /không phải file backup/);
    assert.equal(reasonOf({ ...copy(), schemaVersion: 2 }), 'Backup này từ bản app mới hơn. Hãy cập nhật app trước.');
    const noCards = copy(); delete noCards.cards;
    assert.equal(reasonOf(noCards), 'File backup thiếu phần “cards”.');
  });
  test('từ chối tham chiếu gãy, trùng mã, thiếu trường, vòng lặp thư mục', () => {
    const broken = copy(); broken.cards[0].noteId = 'khong-co';
    assert.match(reasonOf(broken), /trỏ tới ghi chú không có/);
    const dup = copy(); dup.decks[1].id = dup.decks[0].id;
    assert.match(reasonOf(dup), /^Trùng mã thư mục/);
    const missing = copy(); delete missing.notes[0].fields.back;
    assert.match(reasonOf(missing), /thiếu trường “fields\.back”/);
    const loop = copy(); loop.decks[0].parentId = loop.decks[1].id;
    assert.equal(reasonOf(loop), 'Cây thư mục bị vòng lặp.');
  });
  test('thẻ lệch thư mục với ghi chú: chỉ cảnh báo, và được sửa theo ghi chú', () => {
    const b = copy(); b.cards[0].deckId = b.decks[0].id; // thẻ đúng nằm ở decks[1]
    assert.deepEqual(validateBackup(b), { ok: true, warnings: ['1 thẻ có thư mục lệch với ghi chú; app sẽ sửa theo ghi chú.'] });
    const note = b.notes.find((n) => n.id === b.cards[0].noteId);
    assert.equal(backupToDump(b).cards[0].deckId, note.deckId);
  });
  test('ảnh được nhắc tới mà không có trong backup: chỉ cảnh báo', () => {
    const b = copy(); b.media = []; b.counts.media = 0;
    assert.deepEqual(validateBackup(b).warnings, ['1 ảnh được nhắc tới trong thẻ nhưng không có trong backup.']);
  });
  test('thong-tin.json', () => {
    const info = buildInfo({ collectionId: 'C', deviceId: 'D', environment: 'ban-thu', appVersion: '1.0.0',
      lastBackupAt: '2026-12-10T13:05:00.000Z', counts: fixture.counts });
    assert.deepEqual(Object.keys(info),
      ['format', 'collectionId', 'deviceId', 'environment', 'schemaVersion', 'appVersion', 'lastBackupAt', 'counts']);
    assert.equal(info.format, 'flashcard-backup-info');
    assert.deepEqual(parseInfo(JSON.stringify(info)), info);
    assert.equal(parseInfo('{hỏng'), null);
    assert.equal(parseInfo('{"format":"khac"}'), null);
  });
  ```
  (File mẫu ở Task 7 có thẻ xuôi của ghi chú 1 nằm trong thư mục "Trường điện từ" = `decks[1]`, và ghi chú 2 nhắc tới ảnh duy nhất. Nếu file mẫu khác đi thì sửa chỉ số trong test cho khớp, không sửa file mẫu.)
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/backup-format.js`** theo phần Giao diện lập trình. Đầu file chú thích: "Định dạng này là lời hứa với dữ liệu nhiều năm sau. Đổi hình dạng thì tăng `SCHEMA_VERSION` và thêm file backup mẫu (CLAUDE.md)."
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm định dạng file backup: tạo, kiểm tra, tóm tắt`.

### Task 24: Quy tắc backup

**File:**
- Tạo: `js/core/backup-policy.js`, `tests/backup-policy.test.js`

**Giao diện lập trình:**
- Dùng: `detectEnvironment` (Task 4, trong test).
- Cung cấp:
  - `assertCanWrite(env: Env, relPath: string) → void`: **hàm kiểm tra duy nhất** cho mọi lệnh ghi (mục 9.7, quy tắc 5). `relPath` tính từ thư mục người dùng chọn, ví dụ `'ban-thu/moi-nhat.json'`. Ném `Error` khi: `env.backupSubfolder` là `null` (`'Môi trường không rõ: không ghi backup.'`); đường dẫn rỗng, bắt đầu bằng `/`, có `\`, hoặc có phần `.` / `..` (`'Đường dẫn backup không hợp lệ.'`); phần đầu đường dẫn khác **đúng từng chữ** `env.backupSubfolder` (`'Không được ghi vào <phần đầu>/ từ <bản thử | bản thật>.'`).
  - `canRead(env, subfolder) → boolean`: bản thử đọc được `ban-thu` và `ban-that`; bản thật chỉ đọc `ban-that`; môi trường không rõ không đọc gì.
  - `checkInfo({ info, collectionId, deviceId, claimPending = false, overwriteOnce = false }) → 'write' | 'collection-mismatch' | 'device-mismatch'`:
    - `info` là `null` (chưa có file) → `'write'`;
    - khác `collectionId` → `overwriteOnce ? 'write' : 'collection-mismatch'`;
    - khác `deviceId` → `claimPending ? 'write' : 'device-mismatch'`;
    - còn lại → `'write'`.

    `claimPending` chỉ cho giành quyền máy chính trong **cùng** bộ dữ liệu. Nó không bao giờ cho ghi đè thư mục của bộ dữ liệu khác; việc đó chỉ làm được bằng "Ghi đè" có gõ `GHI ĐÈ` (Task 27).
  - `decideFolderAction({ folderName, info, collectionId, deviceId, appIsEmpty }) → 'wrong-subfolder' | 'use' | 'offer-restore' | 'collection-mismatch' | 'device-mismatch'`: chọn nhầm thư mục `ban-that` / `ban-thu` → `'wrong-subfolder'`; chưa có `thong-tin.json` → `'use'`; khác `collectionId` → `appIsEmpty ? 'offer-restore' : 'collection-mismatch'` (mục 9.7, quy tắc 11); khác `deviceId` → `'device-mismatch'`; còn lại → `'use'`.
  - Tên file, theo **giờ máy**, tính từ thư mục môi trường: `dailyFileName(now) → 'lich-su/YYYY-MM-DD.json'`; `beforeRestoreFileName(now) → 'lich-su/truoc-khoi-phuc-YYYY-MM-DD-HHmm.json'`; `beforeOverwriteFileName(now) → 'lich-su/truoc-ghi-de-YYYY-MM-DD-HHmm.json'`. Tên file xuất bằng tay: `exportFileName(now) → 'flashcard-backup-YYYY-MM-DD-HHmm.json'`.
  - `planHistoryPrune(fileNames: string[]) → string[]`: trả các file cần xóa trong `lich-su/`. Chỉ xét tên dạng `YYYY-MM-DD.json`. Giữ 30 file mới nhất, cộng file sớm nhất của mỗi tháng (giữ mãi). Không bao giờ trả file `truoc-*` hay file tên lạ.
  - `needsBackupOnOpen({ dirty, lastSuccessAt, now }) → boolean`: `dirty`, hoặc chưa backup lần nào, hoặc lần cuối đã quá 24 giờ.
  - `backupStatus({ env, hasFolder, permission, lastSuccessAt, lastError, now }) → { level: 'ok' | 'warning' | 'danger', text }`:
    - `env.backupSubfolder` là `null` → `{ level: 'warning', text: 'Không backup tự động ở địa chỉ này' }`.
    - Câu báo vấn đề (lấy cái đầu tiên đúng): chưa có thư mục → `'Chưa chọn thư mục backup'`; `permission !== 'granted'` → `'Cần cấp lại quyền ghi thư mục backup'`; `lastError.kind` là `'not-found'` → `'Không tìm thấy thư mục backup'`; `'collection-mismatch'` → `'Thư mục backup đang chứa dữ liệu khác'`; `'device-mismatch'` → `'Dữ liệu đã chuyển sang máy khác'`; lỗi khác → `'Backup lỗi: <message>'`.
    - `text`: có vấn đề thì là câu báo, cộng `' · lần cuối <formatAgo>'` nếu từng backup được; không có vấn đề thì `'Backup: <formatAgo>'`, hoặc `'Chưa backup lần nào'`.
    - `level`: `'danger'` nếu chưa có thư mục, chưa backup lần nào, hoặc lần cuối đã quá 7 ngày (mục 9.7, quy tắc 7); không thì `'warning'` nếu có vấn đề; không thì `'ok'`.
  - `formatAgo(iso, now) → string`: dưới 1 phút `'vừa xong'`; rồi `'N phút trước'`, `'N giờ trước'`, `'N ngày trước'` (làm tròn xuống).
  - `isEnvSubfolderName(name) → boolean` (`'ban-that'` hoặc `'ban-thu'`, không phân biệt hoa thường).

- [ ] **Bước 1: Viết test `tests/backup-policy.test.js`.** Đặt `process.env.TZ = 'Asia/Ho_Chi_Minh'`.
  ```js
  import { assertCanWrite, canRead, checkInfo, decideFolderAction, dailyFileName, beforeRestoreFileName,
    beforeOverwriteFileName, exportFileName, planHistoryPrune, needsBackupOnOpen, backupStatus, formatAgo,
    isEnvSubfolderName } from '../js/core/backup-policy.js';
  import { detectEnvironment } from '../js/env.js';
  const TEST = detectEnvironment({ hostname: 'localhost' });
  const REAL = detectEnvironment({ hostname: 'hypermutekiii.github.io' });
  const UNKNOWN = detectEnvironment({ hostname: 'example.com' });

  test('bản thử không bao giờ ghi được vào ban-that/', () => {
    for (const p of ['ban-that/moi-nhat.json', 'ban-that/anh/a.webp', 'ban-that/lich-su/2026-12-10.json', 'ban-that',
      'BAN-THAT/a.json', 'ban-thu/../ban-that/a.json', '../ban-that/a.json', '/ban-that/a.json', 'ban-thu\\..\\ban-that\\a.json'])
      assert.throws(() => assertCanWrite(TEST, p), Error, p);
    assert.doesNotThrow(() => assertCanWrite(TEST, 'ban-thu/moi-nhat.json'));
    assert.doesNotThrow(() => assertCanWrite(TEST, 'ban-thu/lich-su/2026-12-10.json'));
  });
  test('bản thật chỉ ghi ban-that/; địa chỉ lạ không ghi gì', () => {
    assert.throws(() => assertCanWrite(REAL, 'ban-thu/moi-nhat.json'));
    assert.doesNotThrow(() => assertCanWrite(REAL, 'ban-that/moi-nhat.json'));
    assert.throws(() => assertCanWrite(UNKNOWN, 'ban-thu/moi-nhat.json'), /Môi trường không rõ/);
  });
  test('đọc: bản thử đọc được cả hai; bản thật không đọc ban-thu/', () => {
    assert.deepEqual([canRead(TEST, 'ban-thu'), canRead(TEST, 'ban-that'), canRead(REAL, 'ban-that'), canRead(REAL, 'ban-thu'),
      canRead(UNKNOWN, 'ban-that')], [true, true, true, false, false]);
  });
  test('mã bộ dữ liệu và máy chính', () => {
    const info = { collectionId: 'C', deviceId: 'D' };
    assert.equal(checkInfo({ info: null, collectionId: 'C', deviceId: 'D' }), 'write');
    assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'D' }), 'write');
    assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'D' }), 'collection-mismatch');
    assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'E' }), 'device-mismatch');
    assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'E', claimPending: true }), 'write');
    // giành quyền máy chính không bao giờ cho ghi đè thư mục của bộ dữ liệu khác
    assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', claimPending: true }), 'collection-mismatch');
    assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', overwriteOnce: true }), 'write');
  });
  test('chọn thư mục backup', () => {
    const base = { info: null, collectionId: 'C', deviceId: 'D', appIsEmpty: false };
    assert.equal(decideFolderAction({ ...base, folderName: 'ban-that' }), 'wrong-subfolder');
    assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard' }), 'use');
    const other = { collectionId: 'X', deviceId: 'Z' };
    assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: other }), 'collection-mismatch');
    assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: other, appIsEmpty: true }), 'offer-restore');
    assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: { collectionId: 'C', deviceId: 'Z' } }), 'device-mismatch');
    assert.ok(isEnvSubfolderName('Ban-Thu'));
  });
  test('tên file theo giờ máy, kể cả trước 7 giờ sáng', () => {
    const t = new Date('2026-12-09T23:30:00.000Z'); // 06:30 sáng 10/12 giờ Việt Nam
    assert.equal(dailyFileName(t), 'lich-su/2026-12-10.json');
    assert.equal(beforeRestoreFileName(t), 'lich-su/truoc-khoi-phuc-2026-12-10-0630.json');
    assert.equal(beforeOverwriteFileName(t), 'lich-su/truoc-ghi-de-2026-12-10-0630.json');
    assert.equal(exportFileName(t), 'flashcard-backup-2026-12-10-0630.json');
  });
  test('lịch sử: giữ 30 file ngày mới nhất và file đầu tiên của mỗi tháng', () => {
    // các file ngày từ 2026-09-15 đến 2026-12-10, cộng hai file không bao giờ bị xóa
    const days = [];
    for (let d = new Date(Date.UTC(2026, 8, 15)); d <= new Date(Date.UTC(2026, 11, 10)); d.setUTCDate(d.getUTCDate() + 1))
      days.push(d.toISOString().slice(0, 10) + '.json');
    const names = [...days, 'truoc-khoi-phuc-2026-10-01-2100.json', 'ghi-chu.txt'];
    const keep = new Set([...days.slice(-30), '2026-09-15.json', '2026-10-01.json', '2026-11-01.json']);
    assert.deepEqual(new Set(planHistoryPrune(names)), new Set(days.filter((n) => !keep.has(n))));
    assert.equal(days.slice(-30)[0], '2026-11-11.json');
  });
  test('cần backup lúc mở app khi còn thay đổi chưa backup hoặc đã quá 24 giờ', () => {
    const now = new Date('2026-12-10T13:00:00.000Z');
    assert.equal(needsBackupOnOpen({ dirty: true, lastSuccessAt: now.toISOString(), now }), true);
    assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: null, now }), true);
    assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: '2026-12-09T12:59:00.000Z', now }), true);
    assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: '2026-12-10T01:00:00.000Z', now }), false);
  });
  test('trạng thái backup trên màn hình chính', () => {
    const now = new Date('2026-12-10T13:00:00.000Z');
    const ago = (ms) => new Date(now.getTime() - ms).toISOString();
    const base = { env: REAL, hasFolder: true, permission: 'granted', lastError: null, now };
    assert.deepEqual(backupStatus({ ...base, lastSuccessAt: ago(5 * 60000) }), { level: 'ok', text: 'Backup: 5 phút trước' });
    assert.deepEqual(backupStatus({ ...base, lastSuccessAt: ago(8 * 86400000) }), { level: 'danger', text: 'Backup: 8 ngày trước' });
    assert.deepEqual(backupStatus({ ...base, hasFolder: false, lastSuccessAt: null }), { level: 'danger', text: 'Chưa chọn thư mục backup' });
    assert.deepEqual(backupStatus({ ...base, permission: 'prompt', lastSuccessAt: ago(3600000) }),
      { level: 'warning', text: 'Cần cấp lại quyền ghi thư mục backup · lần cuối 1 giờ trước' });
    // thư mục backup bị xóa, đổi tên, hoặc Google Drive chưa chạy
    assert.deepEqual(backupStatus({ ...base, lastError: { kind: 'not-found' }, lastSuccessAt: ago(3600000) }),
      { level: 'warning', text: 'Không tìm thấy thư mục backup · lần cuối 1 giờ trước' });
    assert.equal(backupStatus({ ...base, lastError: { kind: 'not-found' }, lastSuccessAt: ago(8 * 86400000) }).level, 'danger');
    assert.deepEqual(backupStatus({ ...base, lastError: { kind: 'device-mismatch' }, lastSuccessAt: ago(60000) }),
      { level: 'warning', text: 'Dữ liệu đã chuyển sang máy khác · lần cuối 1 phút trước' });
    assert.deepEqual(backupStatus({ ...base, env: UNKNOWN, lastSuccessAt: null }), { level: 'warning', text: 'Không backup tự động ở địa chỉ này' });
  });
  test('formatAgo', () => {
    const now = new Date('2026-12-10T13:00:00.000Z');
    const at = (ms) => new Date(now.getTime() - ms).toISOString();
    assert.deepEqual([formatAgo(at(30000), now), formatAgo(at(5 * 60000), now), formatAgo(at(2 * 3600000 + 59 * 60000), now),
      formatAgo(at(3 * 86400000), now)], ['vừa xong', '5 phút trước', '2 giờ trước', '3 ngày trước']);
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `js/core/backup-policy.js`.** Ngay trên `assertCanWrite` chú thích: "Mọi lệnh ghi vào thư mục backup PHẢI gọi hàm này trước. Bản thử không bao giờ được ghi vào ban-that/ (CLAUDE.md)."
- [ ] **Bước 4:** `npm test` → PASS.
- [ ] **Bước 5: Commit** `Thêm quy tắc backup: chặn ghi sai môi trường, máy chính, lịch sử, trạng thái`.

### Task 25: Backup tự động vào thư mục

**File:**
- Tạo: `js/version.js`, `js/data/dump.js`, `js/data/backup-folder.js`, `js/data/backup.js`, `js/ui/components/backup-status.js`, `js/ui/components/backup-folder-flow.js`, `js/ui/screens/settings.js` (phần backup), `css/settings.css`, `tests/browser/backup.browser.js`
- Sửa: `js/ui/screens/home.js` (điền chỗ trống `backup-status`), `js/ui/screens/index.js` (`settings` trỏ tới `settings.js`), `js/main.js`, `index.html`, `tests/browser/all.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: Task 23 (`buildBackup`, `serializeBackup`, `buildInfo`, `parseInfo`, `mediaFilePath`); Task 24 (mọi hàm); Task 10 (`getDb`, `getLocal`, `setLocal`, `getCollection`, `getChangeSeq`, `getMediaBlob`); `detectEnvironment` (Task 4); `appState`, `appEvents`, `showToast`, `confirmDialog` (Task 5).
- Cung cấp (`version.js`): `APP_VERSION = '1.0.0'`. Tăng mỗi lần đưa lên GitHub Pages; `sw.js` (Task 29) chép cùng số.
- Cung cấp (`dump.js`): `readDump() → Promise<Dump>` (đọc mọi kho trừ `local` trong **một** giao dịch đọc; ảnh không kèm `blob`); `isAppEmpty() → Promise<boolean>` (không có ghi chú nào và không có lần ôn nào).
- Cung cấp (`backup-folder.js`). Mọi `relPath` tính từ thư mục người dùng chọn, ví dụ `'ban-thu/anh/<id>.webp'`:
  - `pickFolder() → Promise<FileSystemDirectoryHandle | null>` (`showDirectoryPicker({ id: 'flashcard-backup', mode: 'readwrite' })`; người dùng bấm Hủy thì `null`).
  - `getSavedFolder() → Promise<handle | null>`; `saveFolder(handle) → Promise<void>` (khóa `local['backupFolder']`).
  - `folderPermission(handle) → Promise<'granted' | 'prompt' | 'denied'>`; `requestFolderPermission(handle) → Promise<…>` (phải gọi trong lúc xử lý một cú bấm).
  - `writeText(root, env, relPath, text)`, `writeBlob(root, env, relPath, blob)`, `removeFile(root, env, relPath)`: **dòng đầu tiên** là `assertCanWrite(env, relPath)`; riêng `removeFile` còn từ chối mọi đường dẫn không nằm trong `<sub>/lich-su/` (app không bao giờ xóa gì trong `anh/`, mục 9.7 quy tắc 3); tạo thư mục con nếu thiếu; ghi bằng `createWritable()` (trình duyệt ghi ra file tạm rồi mới thay file cũ, nên không có file ghi dở).
  - `readText(root, env, relPath) → Promise<string | null>`, `readBlob(root, env, relPath) → Promise<Blob | null>`, `listNames(root, env, relDir) → Promise<string[]>`: kiểm tra `canRead(env, phần đầu)` trước (sai thì ném lỗi); không có file hay thư mục thì trả `null` / `[]`.
  - `classifyFsError(err) → 'not-found' | 'permission' | 'error'` (`NotFoundError` → `'not-found'`; `NotAllowedError`, `SecurityError` → `'permission'`). Đã thử trên Edge: thư mục đã bị xóa thì mọi thao tác ghi, đọc, liệt kê đều ném `NotFoundError`.
- Cung cấp (`backup.js`):
  - `runBackup({ reason, root = null, env = appState.env ?? detectEnvironment(location) } = {}) → Promise<{ ok: true, at } | { ok: false, kind, message }>`, với `kind` là `'unknown-env' | 'no-folder' | 'permission' | 'not-found' | 'collection-mismatch' | 'device-mismatch' | 'error'`. `root` và `env` chỉ truyền vào khi chạy test.
  - `writeSnapshot({ root, env, relPath }) → Promise<void>`: ghi các ảnh còn thiếu vào `<sub>/anh/`, rồi ghi bản đầy đủ (chế độ thư mục) vào `relPath`. Task 26 dùng hàm này cho file `truoc-khoi-phuc-…`.
  - `getBackupState() → Promise<BackupState>`; `setBackupFlags(partial) → Promise<void>` (ghi đè một phần `local['backupState']`).
  - `startBackupScheduler() → void`.
- Cung cấp (`components/backup-status.js`): `mountBackupStatus(el) → () => void`. Một dòng có chấm màu theo `level` và chữ `text` của `backupStatus`. Làm mới khi có sự kiện `backup-status` và mỗi phút. Có nút theo tình huống: chưa có thư mục → "Chọn thư mục backup"; cần quyền → "Bấm để tiếp tục backup" (`requestFolderPermission` rồi `runBackup({ reason: 'manual' })`, chỉ một cú bấm).
- Cung cấp (`components/backup-folder-flow.js`): `chooseBackupFolderFlow() → Promise<void>`. Task này làm hai trường hợp `'wrong-subfolder'` và `'use'` của `decideFolderAction`; ba trường hợp còn lại tạm lưu thư mục rồi để `runBackup` báo trạng thái. Task 27 thêm hộp thoại cho ba trường hợp đó.

Các bước của `runBackup` (mục 9.7), gọi `sub = env.backupSubfolder`:
1. `sub` là `null` → `{ ok: false, kind: 'unknown-env' }`. Không có thư mục → `'no-folder'`. Quyền khác `granted` → `'permission'`.
2. Đọc `<sub>/thong-tin.json` → `parseInfo` → `checkInfo` (với `claimPending`, `overwriteOnce` trong `backupState`). Kết quả khác `'write'` → trả kind đó, **không ghi gì**.
3. `seq = getChangeSeq()` (trước mọi `await` đọc dữ liệu), rồi `dump = await readDump()`.
4. `listNames(<sub>/anh)`; ghi các ảnh chưa có file. Không bao giờ ghi đè hay xóa trong `anh/`.
5. Nếu `overwriteOnce` và đã có `<sub>/moi-nhat.json`: chép nguyên văn file đó sang `<sub>/` + `beforeOverwriteFileName(now)` trước.
6. Ghi `<sub>/moi-nhat.json`. Nếu chưa có `<sub>/` + `dailyFileName(now)` thì ghi cùng nội dung vào đó. Rồi xóa các file mà `planHistoryPrune(listNames(<sub>/lich-su))` trả về.
7. Ghi `<sub>/thong-tin.json` (`buildInfo`, `lastBackupAt = now`).
8. Thành công: `lastSuccessAt = now`, `lastError = null`, `claimPending = false`, `overwriteOnce = false`; `dirty = false` **chỉ khi** `getChangeSeq() === seq` (có thay đổi trong lúc backup thì vẫn còn cờ).
9. Mọi kết quả `ok: false`, trừ `unknown-env` và `no-folder`, được ghi vào `lastError = { kind, message, at }`; cờ `dirty` giữ nguyên.
10. Xong (thành công hay không) thì phát `backup-status`. Mỗi lúc chỉ một lần backup chạy: gọi trong lúc đang chạy thì chờ lần đó xong, rồi chạy thêm đúng một lần.

`startBackupScheduler` (mục 9.7, quy tắc 1): `data-changed` → hẹn 2 phút sau lần thay đổi cuối; `review-ended` → backup ngay; `visibilitychange` sang `hidden` mà `dirty` → backup ngay; lúc mở app, nếu `needsBackupOnOpen` → backup. Nút "Backup ngay" gọi `runBackup({ reason: 'manual' })` và báo kết quả bằng `showToast`.

- [ ] **Bước 1: Viết test `tests/browser/backup.browser.js`** và thêm vào `all.js`. Thư mục "Google Drive" trong test là thư mục gốc OPFS (`navigator.storage.getDirectory()`), có cùng cách dùng như thư mục thật. `TEST`, `REAL` lấy từ `detectEnvironment`. Các test:
  - `bản thử không bao giờ ghi được vào ban-that/` → `rejects(writeText(root, TEST, 'ban-that/a.json', '{}'))`; sau đó trong gốc OPFS không có mục `ban-that`.
  - `bản thật không ghi được vào ban-thu/` → tương tự với `REAL`.
  - `backup ghi đủ các file` → tạo thư mục, ghi chú có ảnh (`saveMedia`), một lần ôn → `runBackup({ reason: 'manual', root, env: TEST })` trả `ok: true`; có `ban-thu/thong-tin.json` (`parseInfo` được, `collectionId` và `deviceId` đúng của máy); `ban-thu/moi-nhat.json` (`parseBackupText` và `validateBackup` được, `counts` đúng); `ban-thu/` + `dailyFileName(new Date())`; `ban-thu/anh/<id>.webp` có đúng các byte của ảnh; `backupState.dirty === false`.
  - `ảnh đã có trong anh/ thì không ghi lại` → backup lần 1; ghi đè file ảnh trong OPFS bằng byte khác; backup lần 2; file ảnh vẫn là byte khác đó.
  - `backup lần hai trong ngày không tạo thêm file lịch sử` → `lich-su/` chỉ có 1 file; `moi-nhat.json` có dữ liệu mới.
  - `dọn lịch sử cũ` → tạo sẵn 40 file ngày liên tiếp, kết thúc hôm qua (tính từ ngày chạy test, tên tạo bằng `dailyFileName`), và một file `truoc-khoi-phuc-…` → backup → các file còn lại đúng bằng `tên ban đầu + file hôm nay − planHistoryPrune(…)`; file `truoc-…` vẫn còn.
  - `thay đổi trong lúc đang backup thì cờ chưa backup vẫn bật` → `const p = runBackup(…)`; `await createDeck(…)`; `await p` → `dirty === true`.
  - `thư mục có bộ dữ liệu khác: dừng, không ghi gì` → tạo sẵn `ban-thu/thong-tin.json` mang `collectionId` khác và `ban-thu/moi-nhat.json` có nội dung `CU` → kết quả `kind: 'collection-mismatch'`; `moi-nhat.json` vẫn là `CU`; `lastError.kind === 'collection-mismatch'`.
  - `máy khác đã thành máy chính: dừng, không ghi gì` → `thong-tin.json` cùng `collectionId`, khác `deviceId` → `'device-mismatch'`; không file nào thay đổi.
  - `giành quyền máy chính: ghi được, thong-tin.json mang deviceId của máy này` → như trên nhưng `setBackupFlags({ claimPending: true })` trước → `ok: true`; sau đó `claimPending === false`.
  - `thư mục backup bị xóa hoặc Drive chưa chạy: báo not-found, giữ cờ chưa backup` → `sub = await root.getDirectoryHandle('drive', { create: true })`; `createDeck`; `root.removeEntry('drive', { recursive: true })`; `runBackup({ root: sub, env: TEST })` → `kind: 'not-found'`; `dirty === true`; `lastError.kind === 'not-found'`.
  - `bản thật ghi vào ban-that/, không đụng ban-thu/` → `runBackup({ root, env: REAL })` → có `ban-that/moi-nhat.json`; không có mục `ban-thu`.
- [ ] **Bước 2:** `npm run test:browser` → FAIL ở các test mới.
- [ ] **Bước 3: Viết `version.js`, `dump.js`, `backup-folder.js`, `backup.js`** theo phần Giao diện lập trình. `npm test` và `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 4: Viết giao diện:**
  - `backup-status.js` và `backup-folder-flow.js` theo phần Giao diện lập trình. Với `'wrong-subfolder'`: báo "Bạn đã chọn thư mục “<tên>”. Hãy chọn thư mục cha chứa nó." và không lưu. Với `'use'`: `saveFolder`, rồi `runBackup({ reason: 'manual' })`.
  - `home.js`: gắn `mountBackupStatus` vào chỗ trống `backup-status`.
  - `settings.js` (phần đầu; Task 26, 28 làm tiếp): nhóm "Backup" gồm tên thư mục đã chọn (`handle.name`) hoặc "Chưa chọn", nút "Chọn thư mục…" / "Đổi thư mục…", nút "Backup ngay", dòng trạng thái. Dưới nhóm ghi: "Khi Edge hỏi quyền, nên chọn “Cho phép mỗi lần truy cập”."
  - `main.js`: gọi `startBackupScheduler()` sau khi mở DB.
- [ ] **Bước 5: Ghi `docs/kiem-thu/chang-1.md` mục Task 25** (thử trên localhost, thư mục Google Drive thật):
  1. Cài đặt → "Chọn thư mục…" → chọn một thư mục trong Google Drive (ví dụ `G:\My Drive\Flashcard`). Edge hỏi quyền: chọn "Cho phép mỗi lần truy cập". Trong thư mục xuất hiện `ban-thu\` có `thong-tin.json`, `moi-nhat.json`, `lich-su\`, `anh\`. **Không** có `ban-that\`.
  2. Thử chọn nhầm thư mục `ban-thu`: app nhắc chọn thư mục cha.
  3. Tạo một thẻ, chờ 2 phút: dòng trạng thái ghi "Backup: vừa xong", `moi-nhat.json` có thẻ mới.
  4. Đóng hẳn Edge, mở lại app: nếu Edge hỏi lại quyền thì trang chính có nút "Bấm để tiếp tục backup"; một cú bấm là xong.
  5. Đổi tên thư mục backup trong File Explorer, bấm "Backup ngay": trạng thái vàng "Không tìm thấy thư mục backup". Đổi tên lại, bấm "Backup ngay": về bình thường.
- [ ] **Bước 6: Commit** `Thêm backup tự động vào thư mục Google Drive`.

### Task 26: Xuất file backup và khôi phục

**File:**
- Tạo: `js/data/restore.js`, `js/ui/screens/restore.js`, `css/restore.css`, `tests/browser/restore.browser.js`
- Sửa: `js/ui/screens/settings.js` (thêm "Xuất backup (.json)" và "Khôi phục…"), `js/ui/screens/index.js` (`restore` trỏ tới `restore.js`), `index.html`, `tests/browser/all.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: Task 23 (`parseBackupText`, `validateBackup`, `summarizeBackup`, `backupToDump`, `buildBackup`, `serializeBackup`, `mediaFilePath`); Task 24 (`beforeRestoreFileName`, `exportFileName`, `canRead`); Task 25 (`readDump`, `isAppEmpty`, `getSavedFolder`, `folderPermission`, `readText`, `readBlob`, `listNames`, `writeSnapshot`, `setBackupFlags`); Task 10 (`getDb`, `getMediaBlob`, `markChanged`); `normalizeSettings` (Task 7); `applyTheme` (Task 4); `downloadFile` (Task 22); `confirmDialog`, `showToast`, `navigate` (Task 5).
- Cung cấp (`data/restore.js`):
  - `exportBackupText({ env = appState.env ?? detectEnvironment(location) } = {}) → Promise<string>`: `readDump()` + nội dung mọi ảnh (base64) → `buildBackup({ …, environment: env.backupSubfolder ?? 'khong-ro', exportedAt: now, mediaData })` → `serializeBackup`.
  - `prepareFromText(text) → Promise<Prepared | { ok: false, reason }>`, với `Prepared = { ok: true, backup, summary, warnings, mediaBlobs: Map<id, Blob> }`: `parseBackupText` → `validateBackup` → giải `dataBase64` thành `Blob` (base64 hỏng thì `{ ok: false, reason: 'Ảnh trong file bị hỏng.' }`).
  - `prepareFromFolder({ root, env, relPath }) → Promise<Prepared | { ok: false, reason }>`: kiểm tra `canRead`; đọc file (`<sub>/moi-nhat.json` hoặc `<sub>/lich-su/<tên>`), kiểm tra như trên, rồi đọc ảnh `<sub>/` + `mediaFilePath(m)`. Thiếu ảnh nào thì thêm cảnh báo `'<n> ảnh không tìm thấy trong thư mục anh/; thẻ sẽ hiện [thiếu ảnh].'` và vẫn cho khôi phục.
  - `replaceAllData({ backup, mediaBlobs }) → Promise<void>`: `dump = backupToDump(backup)`; trong **một** giao dịch: xóa sạch `decks`, `notes`, `cards`, `reviewLogs`, `media`; ghi `meta['collection'] = dump.collection`, `meta['settings'] = dump.settings`; thêm mọi bản ghi (ảnh nào không có blob thì bỏ qua). Không đụng kho `local` (giữ `deviceId`, thư mục backup). Xong thì `setBackupFlags({ dirty: true, claimPending: true, overwriteOnce: false, lastError: null })`, `markChanged()`, `applyTheme(dump.settings.theme)`.
- Cung cấp (`screens/restore.js`): `#/khoi-phuc`. Nếu `sessionStorage['flashcard-restore-source']` là `'folder-latest'` thì mở sẵn nguồn "bản mới nhất trong thư mục backup" (Task 27 dùng).

- [ ] **Bước 1: Viết test `tests/browser/restore.browser.js`** và thêm vào `all.js`:
  - `xuất rồi khôi phục: dữ liệu y như trước` → tạo thư mục, ghi chú 2 chiều có ảnh, vài lần ôn, `saveSettings({ newCardsPerDay: 30 })` → `before = await readDump()`; `text = await exportBackupText()` → xóa một ghi chú, `saveSettings({ newCardsPerDay: 10 })` → `prepareFromText(text)` rồi `replaceAllData` → `deepEqual(await readDump(), before)`; byte của ảnh giống hệt.
  - `file hỏng hoặc từ bản app mới hơn: từ chối, dữ liệu hiện tại còn nguyên` → `prepareFromText(nửa đầu của text)` trả `ok: false`; sửa `schemaVersion` thành 99 → `reason === 'Backup này từ bản app mới hơn. Hãy cập nhật app trước.'`; `readDump()` không đổi.
  - `khôi phục lỗi giữa chừng: dữ liệu cũ còn nguyên` → tạm thay `IDBObjectStore.prototype.add` bằng hàm ném lỗi ở lần gọi thứ 5 (trả lại hàm gốc trong `finally`) → `rejects(replaceAllData(…))`; `deepEqual(await readDump(), before)`.
  - `sau khôi phục: mang collectionId của backup, giữ deviceId, chờ giành quyền máy chính` → `getCollection().collectionId === backup.collectionId`; `getLocal('deviceId')` không đổi; `backupState.claimPending === true`, `dirty === true`.
  - `khôi phục từ thư mục: thiếu ảnh thì cảnh báo, vẫn khôi phục được` → `runBackup({ root, env: TEST })`; xóa một file trong `ban-thu/anh/`; `prepareFromFolder({ root, env: TEST, relPath: 'ban-thu/moi-nhat.json' })` → `ok: true`, cảnh báo khớp `/không tìm thấy trong thư mục anh/`; `replaceAllData` → số ghi chú đúng, số ảnh bớt 1.
  - `dữ liệu hiện tại được ghi vào lich-su/truoc-khoi-phuc-… trước khi khôi phục` → `writeSnapshot({ root, env: TEST, relPath: 'ban-thu/' + beforeRestoreFileName(new Date()) })` → file đó `validateBackup` được, `counts` bằng dữ liệu lúc đó.
  - `bản thử đọc được ban-that/ để thử khôi phục nhưng không ghi gì vào đó` → `runBackup({ root, env: REAL })` tạo `ban-that/`; ghi lại danh sách mọi file trong `ban-that/` kèm kích thước; với `TEST`: `prepareFromFolder({ relPath: 'ban-that/moi-nhat.json' })` → `writeSnapshot` vào `ban-thu/lich-su/…` → `replaceAllData` → danh sách file trong `ban-that/` y như trước.
  - `bản thật không đọc ban-thu/` → `prepareFromFolder({ root, env: REAL, relPath: 'ban-thu/moi-nhat.json' })` trả `ok: false`.
- [ ] **Bước 2:** `npm run test:browser` → FAIL ở các test mới.
- [ ] **Bước 3: Viết `js/data/restore.js`.** `npm test` và `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 4: Viết `screens/restore.js`** (mục 9.7, quy tắc 10):
  - **Chọn nguồn** (danh sách gom nhóm): "Bản mới nhất trong thư mục backup"; "Một bản trong lịch sử" (liệt kê `<sub>/lich-su/`, mới nhất trước); "Chọn file .json…". Trên bản thử có thêm nhóm "Từ bản thật (ban-that, chỉ đọc)" với hai nguồn đầu.
  - **Bị từ chối:** khung đỏ ghi `reason`, kèm câu "Dữ liệu hiện tại không bị đụng tới." Không có nút khôi phục.
  - **Tóm tắt** dạng bảng hai cột "Trong backup" và "Hiện tại": ngày backup (giờ máy), môi trường, thư mục, ghi chú, thẻ, lần ôn, ảnh. Các cảnh báo hiện màu vàng. Nếu `environment` là `ban-thu` thì có khung đỏ "Đây là backup của BẢN THỬ, không phải dữ liệu thật."
  - **Nút "Khôi phục"** (màu đỏ): `confirmDialog` "Thay toàn bộ dữ liệu hiện tại bằng bản backup này?"; backup của bản thử thì hỏi thêm một lần nữa. Sau đó:
    1. Nếu app đang có dữ liệu (`!isAppEmpty()`): có thư mục backup và có quyền → `writeSnapshot` vào `<sub>/` + `beforeRestoreFileName(now)`; không có → `downloadFile(exportFileName(now), await exportBackupText())` và báo "Đã tải bản backup dữ liệu hiện tại về thư mục Tải xuống." Bước này lỗi thì **dừng**, báo lỗi, không khôi phục.
    2. `replaceAllData` → báo "Đã khôi phục" → về trang chính.
  - Trong lúc chạy, các nút bị khóa và hiện "Đang khôi phục…".
- [ ] **Bước 5: Thêm vào `settings.js`:** nút "Xuất backup (.json)" (`downloadFile(exportFileName(now), await exportBackupText())`) và nút "Khôi phục…" (`navigate('restore')`).
- [ ] **Bước 6: Ghi `docs/kiem-thu/chang-1.md` mục Task 26:**
  1. Cài đặt → "Xuất backup (.json)": file `flashcard-backup-….json` về thư mục Tải xuống; mở bằng Notepad thấy phần chữ đọc được ở trên, ảnh ở cuối.
  2. Xóa vài thẻ, rồi Khôi phục → "Chọn file .json…" → chọn file vừa xuất: bảng tóm tắt đúng số; bấm Khôi phục: thẻ quay lại.
  3. Mở file xuất bằng Notepad, xóa một đoạn ở giữa, lưu, rồi chọn file đó để khôi phục: app từ chối, nói rõ lý do, thẻ hiện tại còn nguyên.
  4. Khôi phục → "Một bản trong lịch sử": thấy các file ngày.
  5. Sau khi khôi phục, trong `ban-thu\lich-su\` có file `truoc-khoi-phuc-….json`.
- [ ] **Bước 7: Commit** `Thêm xuất file backup và khôi phục có kiểm tra trước`.

### Task 27: Máy chính, thư mục của bộ dữ liệu khác, lần đầu mở bản thật

**File:**
- Tạo: `js/ui/screens/first-run.js`
- Sửa: `js/ui/components/backup-folder-flow.js`, `js/ui/components/backup-status.js`, `js/main.js`, `tests/browser/backup.browser.js`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `decideFolderAction` (Task 24); Task 25 (`pickFolder`, `saveFolder`, `readText`, `isAppEmpty`, `runBackup`, `setBackupFlags`, `getBackupState`); `parseInfo` (Task 23); `getCollection`, `getLocal`, `setLocal` (Task 10); `choiceDialog`, `typedConfirmDialog`, `confirmDialog`, `navigate` (Task 5).
- Cung cấp (`first-run.js`): `runFirstRunIfNeeded() → Promise<void>`. Bảng trượt, không phải một màn hình riêng.

- [ ] **Bước 1: Thêm test vào `tests/browser/backup.browser.js`:**
  - `ghi đè: bản moi-nhat.json cũ được chép sang lich-su/truoc-ghi-de-… rồi mới ghi` → tạo sẵn `ban-thu/thong-tin.json` mang `collectionId` khác và `ban-thu/moi-nhat.json` có nội dung `CU` → `setBackupFlags({ overwriteOnce: true })` → `runBackup` trả `ok: true`; có đúng một file `lich-su/truoc-ghi-de-*.json` với nội dung `CU`; `moi-nhat.json` mang `collectionId` của máy này; `overwriteOnce === false`.
  - `ghi đè chỉ có hiệu lực một lần` → tiếp theo test trên, ghi lại `thong-tin.json` mang `collectionId` khác → `runBackup` trả `kind: 'collection-mismatch'`.
- [ ] **Bước 2:** `npm run test:browser` → các test mới PASS ngay nếu Task 25 đã làm đúng bước 5 của `runBackup`; nếu FAIL thì sửa `backup.js`. Rồi PASS toàn bộ.
- [ ] **Bước 3: Làm đủ `chooseBackupFolderFlow`.** Sau `pickFolder`: đọc `<sub>/thong-tin.json`, gọi `decideFolderAction({ folderName: handle.name, info, collectionId, deviceId, appIsEmpty: await isAppEmpty() })`:
  - `'offer-restore'` (máy mới, app đang trống): lưu thư mục; hỏi "Thư mục này đã có backup (<n> thẻ, lần cuối <ngày>). Khôi phục dữ liệu từ backup này?". Đồng ý → `sessionStorage['flashcard-restore-source'] = 'folder-latest'`, `navigate('restore')`.
  - `'collection-mismatch'`: `choiceDialog` tiêu đề "Thư mục này chứa backup của một bộ dữ liệu khác", nội dung tóm tắt `info` (số thẻ, lần ghi cuối), ba lựa chọn:
    - "Khôi phục từ backup này": lưu thư mục, mở màn hình khôi phục như trên;
    - "Chọn thư mục khác": gọi lại `chooseBackupFolderFlow()`;
    - "Ghi đè" (màu đỏ): `typedConfirmDialog({ title: 'Ghi đè backup trong thư mục này?', message: 'Backup của bộ dữ liệu kia sẽ bị thay bằng dữ liệu của máy này. Bản mới nhất của nó được chép sang lich-su/ trước khi ghi đè.', phrase: 'GHI ĐÈ' })` → lưu thư mục → `setBackupFlags({ overwriteOnce: true })` → `runBackup`.
  - `'device-mismatch'`: `confirmDialog` "Dữ liệu đã chuyển sang máy khác (lần ghi cuối <ngày>). Dùng máy này làm máy chính? Máy kia sẽ ngừng ghi backup." Đồng ý → lưu thư mục → `setBackupFlags({ claimPending: true })` → `runBackup`. Không đồng ý → không lưu.
- [ ] **Bước 4: Nút trên dòng trạng thái** (`backup-status.js`): khi `lastError.kind` là `'collection-mismatch'` → nút "Xử lý…" mở đúng hộp chọn ba lựa chọn ở trên cho thư mục đang dùng; khi là `'device-mismatch'` → nút "Dùng máy này làm máy chính…" (hỏi như trên).
- [ ] **Bước 5: Viết `first-run.js`** (mục 9.7, quy tắc 8). Chỉ chạy khi `env.kind === 'real'` và chưa có `local['firstRunDone']`:
  - gọi `navigator.storage.persist()` (kết quả hiện trong Cài đặt ở Task 28);
  - bảng trượt: "Thẻ của bạn chỉ nằm trên máy này. App sẽ tự backup vào một thư mục trong Google Drive." Nút chính "Chọn thư mục backup" (`chooseBackupFolderFlow`), nút phụ "Để sau" (trạng thái backup chuyển đỏ ngay); câu nhắc "Khi Edge hỏi quyền, hãy chọn “Cho phép mỗi lần truy cập”."
  - Đóng bảng bằng cách nào cũng đặt `firstRunDone = true`.
  - `main.js` gọi `runFirstRunIfNeeded()` sau khi bộ điều hướng đã chạy.
- [ ] **Bước 6: Ghi `docs/kiem-thu/chang-1.md` mục Task 27** (thử ở Mốc 3, trên bản thật):
  1. Lần đầu mở bản thật: hiện bảng chọn thư mục backup. Bấm "Để sau": trạng thái đỏ. Vào Cài đặt chọn thư mục: trạng thái về bình thường.
  2. Trên localhost, chọn đúng thư mục cha mà bản thật đang dùng: bản thử chỉ ghi vào `ban-thu\`, không đụng `ban-that\`.
- [ ] **Bước 7: Commit** `Thêm xử lý máy chính, thư mục của bộ dữ liệu khác và lần đầu mở bản thật`.

### Task 28: Màn hình cài đặt đầy đủ

**File:**
- Tạo: `js/ui/components/toggle.js`
- Sửa: `js/core/schema.js`, `tests/schema.test.js`, `js/ui/screens/settings.js`, `css/settings.css`, `docs/kiem-thu/chang-1.md`

**Giao diện lập trình:**
- Dùng: `getSettings`, `saveSettings`, `getCollection` (Task 10); `applyTheme` (Task 4); `segmentedControl` (Task 12); `APP_VERSION` (Task 25); `SCHEMA_VERSION`, `normalizeSettings` (Task 7).
- Cung cấp (`schema.js`): `validateSettings(settings) → Record<string, string>` (khóa là tên cài đặt sai, giá trị là câu báo; rỗng là hợp lệ); `parseSteps(text) → string[] | null` (`'1m, 10m'` → `['1m', '10m']`; chuỗi rỗng → `[]`; sai dạng → `null`). Giới hạn: `newCardsPerDay` số nguyên 0–9999; `desiredRetention` 0,70–0,99; `dayStartHour` số nguyên 0–23; `learningSteps`, `relearningSteps` mỗi bước dạng `^\d+(m|h|d)$`; `maximumInterval` số nguyên 1–36500; `theme` là `'auto'`, `'light'` hoặc `'dark'`; `enableFuzz`, `reminderEnabled` là `true`/`false`; `reminderTime` dạng `HH:MM`.
- Cung cấp (`toggle.js`): `toggle({ checked, onChange, label }) → HTMLElement` (`role="switch"`, `aria-checked`, phím Space để gạt).

- [ ] **Bước 1: Viết thêm vào `tests/schema.test.js`:**
  ```js
  import { validateSettings, parseSteps } from '../js/core/schema.js';

  test('cài đặt mặc định hợp lệ; giá trị sai bị bắt', () => {
    assert.deepEqual(validateSettings(normalizeSettings()), {});
    const e = validateSettings(normalizeSettings({ newCardsPerDay: -1, desiredRetention: 1.2, dayStartHour: 24,
      learningSteps: ['10x'], maximumInterval: 0, theme: 'xanh' }));
    assert.deepEqual(Object.keys(e).sort(),
      ['dayStartHour', 'desiredRetention', 'learningSteps', 'maximumInterval', 'newCardsPerDay', 'theme']);
  });
  test('đọc bước học', () => {
    assert.deepEqual(parseSteps('1m, 10m'), ['1m', '10m']);
    assert.deepEqual(parseSteps(' 1h '), ['1h']);
    assert.deepEqual(parseSteps(''), []);
    assert.equal(parseSteps('10 phút'), null);
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL. Viết `validateSettings`, `parseSteps`. `npm test` → PASS.
- [ ] **Bước 3: Viết đủ `settings.js`** (mục 9.9), các nhóm theo thứ tự:
  1. **Ôn tập:** "Thẻ mới mỗi ngày" (ô số).
  2. **Giao diện:** segmented control "Tự động | Sáng | Tối" → `saveSettings({ theme })` và `applyTheme(theme)` ngay.
  3. **Backup** (đã có từ Task 25, 26).
  4. **Lưu trữ:** "Lưu trữ bền vững: Đã bật" hoặc "Chưa bật: Edge có thể xóa dữ liệu khi máy thiếu chỗ. Hãy cài app và giữ backup." (`navigator.storage.persisted()`); nút "Xin lưu trữ bền vững" khi chưa bật.
  5. **Nâng cao** (thu gọn sẵn): mức nhớ mong muốn, giờ bắt đầu ngày mới, bước học, bước học lại, khoảng ôn tối đa (ngày), xáo trộn nhẹ ngày ôn (`toggle`).
  6. **Thông tin:** phiên bản app (`APP_VERSION`), phiên bản dữ liệu (`SCHEMA_VERSION`), mã bộ dữ liệu (8 ký tự đầu của `collectionId`).

  Mỗi ô lưu khi rời ô hoặc bấm Enter: kiểm tra bằng `validateSettings`; sai thì hiện câu báo ngay dưới ô và không lưu; đúng thì `saveSettings` và báo nhỏ "Đã lưu".
- [ ] **Bước 4: Ghi `docs/kiem-thu/chang-1.md` mục Task 28:**
  1. Đổi "Giao diện" sang Tối rồi Sáng: đổi màu ngay; tải lại trang không bị nháy màu sai.
  2. Đặt "Thẻ mới mỗi ngày" là 5: trang chính chỉ còn tối đa 5 thẻ mới. Gõ `-1`: báo lỗi, không lưu.
  3. Mục "Nâng cao" đang thu gọn; mở ra, gõ bước học `10 phút`: báo lỗi; gõ `1m, 10m`: lưu được.
  4. Mục "Thông tin" ghi phiên bản app, phiên bản dữ liệu 1, mã bộ dữ liệu.
- [ ] **Bước 5: Commit** `Hoàn thiện màn hình cài đặt`.

---

## Bước 8 — Chạy offline, đưa lên GitHub Pages

### Task 29: Cài thành app và chạy offline (PWA)

**File:**
- Tạo: `sw.js`, `manifest.webmanifest`, `tools/make-icons.mjs`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `js/ui/sw-register.js`, `tests/sw.test.js`
- Sửa: `index.html`, `js/main.js`, `js/app-state.js` (thêm `updateReady`), `js/ui/screens/home.js` (điền chỗ trống `update-banner`), `docs/kiem-thu/chang-1.md`
- Xóa: `js/ui/screens/placeholder.js` nếu không còn màn hình nào dùng

**Giao diện lập trình:**
- Dùng: `APP_VERSION` (Task 25); `appState`, `appEvents` (Task 5).
- Cung cấp (`sw.js`): `const APP_VERSION = '1.0.0'` (viết tay, phải bằng `js/version.js`; test kiểm tra); `const CACHE = 'flashcard-' + APP_VERSION`; `const PRECACHE = [...]` liệt kê **từng file** app cần, đường dẫn tương đối, có cả `'./'`.
  - `install`: `caches.open(CACHE)` rồi `addAll(PRECACHE)`. Không gọi `skipWaiting()` ở đây.
  - `activate`: xóa mọi cache tên `flashcard-*` khác `CACHE`, rồi `clients.claim()`.
  - `fetch`: chỉ xử lý yêu cầu GET cùng địa chỉ gốc. Mở trang (`request.mode === 'navigate'`) → trả `'./'` trong cache. File khác → lấy trong cache trước (`ignoreSearch: true`), không có thì lấy qua mạng.
  - `message` có `{ type: 'SKIP_WAITING' }` → `self.skipWaiting()`.
- Cung cấp (`sw-register.js`): `registerServiceWorker({ env, onUpdateReady }) → Promise<void>`:
  - trình duyệt không có service worker thì thôi;
  - bản thử mà địa chỉ không có `?sw=1`: không đăng ký, và gỡ service worker cũ nếu có, để code mới luôn được nạp (mục 6.6);
  - đăng ký `./sw.js`. Đã có worker đang chờ (`reg.waiting`, và trang đang có `controller`), hoặc worker mới cài xong khi đã có `controller` → `onUpdateReady(applyUpdate)`. Khi cửa sổ được focus lại thì `reg.update()`, tối đa mỗi giờ một lần;
  - `applyUpdate()`: gửi `SKIP_WAITING` cho worker đang chờ; khi có sự kiện `controllerchange` thì `location.reload()`. Chỉ nút "Cập nhật" gọi hàm này.
- Cung cấp (`app-state.js`): thêm `appState.updateReady` (hàm `applyUpdate` hoặc `null`) và sự kiện `update-ready`.
- Cung cấp (`manifest.webmanifest`): `id: "/flashcard/"` (không bao giờ đổi), `name` và `short_name` "Flashcard", `lang: "vi"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `background_color` và `theme_color` lấy từ màu sáng của `tokens.css`, ba icon (192 px, 512 px, 512 px `maskable`).

- [ ] **Bước 1: Viết test `tests/sw.test.js`:**
  ```js
  import { readFileSync, readdirSync, existsSync } from 'node:fs';
  import vm from 'node:vm';
  import { APP_VERSION } from '../js/version.js';
  const ROOT = new URL('../', import.meta.url);
  const sw = readFileSync(new URL('sw.js', ROOT), 'utf8');
  const { PRECACHE, SW_VERSION } = vm.runInNewContext(`${sw}\n;({ PRECACHE, SW_VERSION: APP_VERSION })`,
    { self: { addEventListener() {} } });
  const APP_EXT = /\.(html|js|css|woff2|svg|png|webmanifest)$/;
  const walk = (dir) => readdirSync(new URL(dir, ROOT), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}${e.name}/`) : APP_EXT.test(e.name) ? [`${dir}${e.name}`] : []);

  test('APP_VERSION trong sw.js bằng js/version.js', () => assert.equal(SW_VERSION, APP_VERSION));
  test('mọi file trong danh sách đều có thật', () => {
    for (const p of PRECACHE) if (p !== './') assert.ok(existsSync(new URL(p, ROOT)), p);
  });
  test('mọi file app cần đều có trong danh sách, để chạy offline không thiếu file', () => {
    const need = new Set(['index.html', 'manifest.webmanifest', ...walk('css/'), ...walk('js/'), ...walk('lib/'), ...walk('icons/')]);
    assert.deepEqual(new Set(PRECACHE.filter((p) => p !== './')), need);
    assert.ok(PRECACHE.includes('./'));
  });
  test('không lưu docs/, tests/, tools/', () => {
    assert.ok(PRECACHE.every((p) => !/^(docs|tests|tools)\//.test(p)));
  });
  test('manifest: id cố định, chạy như app, đủ icon', () => {
    const m = JSON.parse(readFileSync(new URL('manifest.webmanifest', ROOT), 'utf8'));
    assert.deepEqual([m.id, m.start_url, m.scope, m.display, m.lang], ['/flashcard/', './', './', 'standalone', 'vi']);
    for (const icon of m.icons) assert.ok(existsSync(new URL(icon.src, ROOT)), icon.src);
    assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  });
  ```
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3: Viết `tools/make-icons.mjs`** (chỉ dùng module có sẵn của Node): tự ghi file PNG (khối `IHDR`, `IDAT` nén bằng `node:zlib`, `IEND`, mã CRC32 tự tính). Hình: nền màu nhấn của biến thể đã chọn, hai thẻ bo góc màu trắng xếp lệch nhau. Bản `maskable` để hình nằm trong vùng an toàn 80% ở giữa. Chạy `node tools/make-icons.mjs` để tạo ba file trong `icons/`; mở thử bằng Edge để xem.
- [ ] **Bước 4: Viết `sw.js`, `manifest.webmanifest`, `sw-register.js`.** Sửa `index.html`: `<link rel="manifest" href="manifest.webmanifest">`, `<link rel="icon" href="icons/icon-192.png">`, hai thẻ `<meta name="theme-color">` cho sáng và tối. Sửa `main.js`: `registerServiceWorker({ env, onUpdateReady: (apply) => { appState.updateReady = apply; appEvents.dispatchEvent(new Event('update-ready')); } })`. Sửa `home.js`: chỗ trống `update-banner` hiện "Có bản mới · Cập nhật" khi có `updateReady`. Thông báo này chỉ có ở màn hình chính, nên không bao giờ hiện khi đang ôn; nút bấm cũng kiểm tra `appState.isReviewing === false`.
- [ ] **Bước 5:** `npm test` → PASS.
- [ ] **Bước 6: Ghi `docs/kiem-thu/chang-1.md` mục Task 29:**
  1. Mở `http://localhost:8080/?sw=1`, F12 → Application → Service workers: đã đăng ký; Cache storage có `flashcard-1.0.0`.
  2. Tắt máy chủ (Ctrl+C ở cửa sổ đang chạy `npm start`), tải lại trang: app vẫn mở, vẫn ôn được.
  3. Mở lại `http://localhost:8080/` (không có `?sw=1`): service worker đã bị gỡ.
- [ ] **Bước 7: Commit** `Thêm service worker, manifest và icon để cài thành app, chạy offline`.

### Task 30: README và đưa lên GitHub Pages

**File:**
- Tạo: `README.md`, `.nojekyll` (file rỗng)
- Sửa: `docs/kiem-thu/chang-1.md` (gộp lại theo mốc)

- [ ] **Bước 1: Viết `README.md`** (tiếng Việt, ngắn, cho người dùng đọc lại sau này):
  - App này là gì; địa chỉ dùng thật `https://hypermutekiii.github.io/flashcard/`; cách cài thành app trong Edge.
  - Chạy trên máy để sửa app: cần Node 26 và Edge; `npm start` (bản thử ở `http://localhost:8080`), `npm test`, `npm run test:browser`.
  - Đưa bản mới lên: chỉ dùng `npm run phat-hanh` (tự tăng số vá ở cả `js/version.js` và `sw.js`, chạy cả `npm test` và `npm run test:browser`, commit, push; một bộ test hỏng là dừng; design.md 6.6). Không push tay. *(Sửa theo yêu cầu của chủ dự án sau Task 29.)*
  - Đổi máy: đúng 5 bước ở mục 9.8.
  - Cảnh báo: khi gỡ app khỏi Edge, **đừng** chọn xóa dữ liệu; không bật "xóa cookie và dữ liệu trang khi đóng Edge"; thẻ thật chỉ nằm ở bản GitHub Pages, bản localhost là bản thử.
  - Repo không chứa thẻ, ảnh hay file backup; thư viện và giấy phép xem `lib/README.md`.
- [ ] **Bước 2:** Tạo `.nojekyll`. Gộp `docs/kiem-thu/chang-1.md` thành ba phần theo ba mốc.
- [ ] **Bước 3:** `npm test` và `npm run test:browser` → PASS toàn bộ.
- [ ] **Bước 4: Kiểm tra không có dữ liệu cá nhân trong repo:**
  ```bash
  git ls-files | grep -Ei '\.(csv|webp|apkg)$|flashcard-backup-|(^|/)ban-th(at|u)/'
  ```
  Kết quả phải rỗng. (`tests/fixtures/backup-v1.json` là dữ liệu mẫu tự tạo, được phép.)
- [ ] **Bước 5: Commit** `Thêm README, chuẩn bị đưa lên GitHub Pages`.

### MỐC 3: backup chạy và app đã lên GitHub Pages

Máy này chưa có lệnh `gh`, nên việc tạo repo và bật Pages do người dùng bấm trên trang GitHub (cần đăng nhập).

- [ ] **Bước 1:** Nhờ người dùng (một tin nhắn, các bước đánh số): mở `https://github.com/new`, đặt tên `flashcard`, chọn **Public**, **không** đánh dấu thêm README, .gitignore hay license, bấm "Create repository". Chờ trả lời.
- [ ] **Bước 2:** Chạy `git remote add origin https://github.com/hypermutekiii/flashcard.git`; đưa `main` lên bằng `chang-1` (`git checkout main`, `git merge --ff-only chang-1`); rồi `npm run phat-hanh` (lần phát hành đầu: `1.0.1`). Nếu cửa sổ đăng nhập GitHub hiện ra thì người dùng đăng nhập. Không bao giờ dùng `--force`.
- [ ] **Bước 3:** Gửi người dùng **một** tin nhắn gồm:
  1. cách bật Pages: repo → Settings → Pages → "Deploy from a branch" → nhánh `main`, thư mục `/ (root)` → Save; chờ 1–2 phút;
  2. **danh sách thử gộp** (không quá 12 dòng), rút từ phần Mốc 3 của `docs/kiem-thu/chang-1.md`: cài app từ `https://hypermutekiii.github.io/flashcard/`; lần đầu mở chọn thư mục backup trong Google Drive ("Cho phép mỗi lần truy cập"); tạo vài thẻ, chờ 2 phút, xem `ban-that\` trong Drive; tắt Wi-Fi rồi mở app; "Xuất backup (.json)"; Cài đặt có phiên bản và "Lưu trữ bền vững"; trên localhost, Khôi phục từ "bản thật (ban-that, chỉ đọc)" rồi kiểm tra `ban-that\` không có file mới.

  Chờ trả lời.
- [ ] **Bước 4:** Kiểm tra từ máy này: `curl -sI https://hypermutekiii.github.io/flashcard/` trả 200; `curl -s https://hypermutekiii.github.io/flashcard/sw.js` có đúng `APP_VERSION`.
- [ ] **Bước 5:** Sửa các lỗi người dùng báo (mỗi lỗi một commit). Rồi chạy `npm run phat-hanh` (lên `1.0.2`). Nhờ người dùng mở app đã cài: trang chính hiện "Có bản mới · Cập nhật"; đang ôn thì không hiện; bấm "Cập nhật" thì app tải lại và Cài đặt ghi `1.0.2`.
- [ ] **Bước 6:** Ghi `docs/tien-do.md`: chặng 1 xong, bắt đầu dùng thật; bước tiếp theo là lập kế hoạch chặng 2 (ôn thi). Commit `Xong chặng 1`.

---

## Ngoài phạm vi chặng 1

Những việc dưới đây **không** làm trong kế hoạch này (xem design.md mục 2, 10, 11, 12):

- **Chặng 2:** ôn thi theo môn, lướt nhanh, đếm ngược ngày thi; lần nâng cấp dữ liệu đầu tiên (`SCHEMA_VERSION` 2) kèm backup trước khi nâng cấp và màn hình lỗi nâng cấp có nút "Tải dữ liệu thô" (mục 7.2; quyết định 10 ở trên).
- **Chặng 3:** lưu trữ môn, thông báo nhắc ôn, số thẻ trên biểu tượng ở taskbar, xuất CSV, dọn ảnh không còn dùng.
- **Để sau chặng 1:** thao tác hàng loạt trong danh sách thẻ; nhập ảnh qua CSV.
- **Bản 2:** trắc nghiệm, đúng/sai, chỉ ôn thẻ sai, thẻ tiếng Nhật, thống kê, nhập/xuất `.apkg`, dùng trên điện thoại.
- **Không bao giờ làm** (mục 2.2): tài khoản, máy chủ riêng, đồng bộ nhiều máy, gọi AI từ trong app, mẫu thẻ HTML tự viết.

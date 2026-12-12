# Thiết kế: App Flashcard ôn tập ngắt quãng

> **Trạng thái:** đã duyệt ngày 2026-12-10. Cùng ngày, người dùng đổi hướng giao diện sang phong cách iOS (mục 13.2), kéo chế độ tối lên chặng 1.
>
> **Đọc tài liệu này trước khi lập kế hoạch hay viết code.** Chỗ nào ghi *(Claude chọn)* là quyết định do Claude đề xuất; người dùng đã đồng ý toàn bộ các mục này khi duyệt. Muốn đổi quyết định nào thì sửa ở đây trước, rồi mới sửa code.

---

## 1. App này để làm gì

Đây là app flashcard ôn tập lặp lại ngắt quãng (spaced repetition) cho **đúng một người dùng**: một sinh viên. Người dùng dùng app **mỗi ngày, trong nhiều năm, kể cả sau khi ra trường**, để ôn mọi môn. Đó là các môn ở trường (công thức, sơ đồ mạch, ảnh chụp sách, code C cho vi điều khiển) và tiếng Nhật (Bản 2).

Đây cũng là dự án để người dùng, vốn mới học lập trình, học cách làm phần mềm cùng Claude Code. Vì vậy code phải dễ đọc, chia thành nhiều file nhỏ, và có chú thích tiếng Việt ở chỗ quan trọng.

### 1.1 Vì sao không dùng luôn Anki hay ReCard

| Điều người dùng không hài lòng | Nên app này phải |
|---|---|
| Giao diện Anki cũ, rối, nhiều cài đặt khó hiểu | **Mở ra là ôn được ngay**, không phải mày mò |
| Tạo thẻ trong Anki mất công, nhất là thẻ có công thức và ảnh | **Tạo thẻ nhanh**: dán ảnh chụp bài giảng, gõ công thức thấy kết quả ngay, nhập hàng loạt từ CSV do AI tạo |
| ReCard chỉ có trên iPhone/Mac, phải trả tiền mới dùng được AI, không có tiếng Việt | **Tiếng Việt, chạy trên Windows/Edge, không trả tiền** cho dịch vụ nào |
| Chưa app nào hiểu cách học ở trường | **Theo nhịp học ở trường**: chia theo kỳ và môn, ôn dồn trước kỳ thi, hết kỳ thì lưu trữ môn cũ |
| Phụ thuộc vào dịch vụ của người khác | **Hoàn toàn làm chủ dữ liệu của mình** |

### 1.2 Thế nào là thành công (Bản 1)

- Người dùng dùng app **mỗi ngày trong ít nhất 1 tháng** mà không thấy phiền.
- Tạo 1 thẻ có công thức hoặc ảnh mất **dưới 30 giây**.
- Nhập **50 thẻ từ CSV trong 1 phút**.
- Mở app là biết ngay hôm nay cần ôn bao nhiêu thẻ, và **bấm 1 nút là ôn**.
- **Không bao giờ mất dữ liệu**; backup tự chạy mà người dùng không phải nhớ.
- Ôn được cho kỳ thi cuối kỳ này với ít nhất 1 môn.

---

## 2. Phạm vi

### 2.1 Làm gì, khi nào

| Giai đoạn | Nội dung | Mục tiêu thời gian |
|---|---|---|
| **Chặng 1: dùng được thật** | thư mục và tag; tạo và sửa thẻ (công thức, ảnh, code, xem trước); kiểu "Cơ bản" và "Cơ bản (2 chiều)"; nhập CSV kèm mẫu lệnh cho AI; ôn bằng FSRS (4 mức, hoàn tác, giới hạn thẻ mới); màn hình chính; backup tự động, xuất/nhập .json, khôi phục; nhãn môi trường; giao diện phong cách iOS có chế độ sáng và tối; PWA trên GitHub Pages chạy offline | 1–2 tuần |
| **Chặng 2: ôn thi** | chế độ ôn thi theo môn, lướt nhanh, đếm ngược ngày thi | trước mùa thi |
| **Chặng 3: phần còn lại của Bản 1** | lưu trữ môn, thông báo nhắc ôn, số thẻ trên biểu tượng ở taskbar, xuất CSV, dọn ảnh không còn dùng | sau đó |
| **Bản 2** | trắc nghiệm, đúng/sai, chỉ ôn thẻ sai, thẻ tiếng Nhật (furigana, phát âm), thống kê, nhập/xuất .apkg của Anki | sau Bản 1 |

**Nguyên tắc:** phần nền dữ liệu (cách lưu, số phiên bản, định dạng backup) phải làm đúng ngay từ chặng 1, vì thẻ thật bắt đầu được nhập từ đó. Các chặng sau chỉ được thêm vào, không đập đi làm lại.

### 2.2 Không làm (trong cả Bản 1 và Bản 2)

- Không tài khoản, không đăng nhập, không máy chủ riêng, không dịch vụ trả phí.
- **Không đồng bộ giữa nhiều máy.** Mỗi lúc chỉ có một máy là "máy chính". Đổi máy thì dùng backup (mục 9.8).
- Không gọi AI từ trong app. AI tạo CSV ở bên ngoài, app chỉ nhập vào.
- Không cho người dùng tự viết mẫu thẻ bằng HTML như Anki.
- Chưa có kiểu che ảnh (image occlusion) hay điền khuyết (cloze). Sau này có thể thêm, mỗi thứ là một kiểu thẻ mới.
- Chưa làm giao diện riêng cho điện thoại, nhưng bố cục không được vỡ khi màn hình hẹp.

### 2.3 Điều cấm (vi phạm là thất bại, dù app vẫn chạy)

- Mất thẻ hoặc lịch sử ôn vì bất kỳ lý do gì: cập nhật app, nâng cấp dữ liệu bị lỗi, khôi phục nhầm, bản thử ghi đè bản thật.
- Màn hình cài đặt dài như Anki. Cài đặt nào cũng phải có sẵn giá trị tốt; cài đặt hiếm dùng nằm trong mục "Nâng cao".
- Tạo thẻ chậm, hoặc phải dùng chuột nhiều.
- App tự tải lại giữa lúc đang ôn.
- Cần mạng, CDN hay dịch vụ bên ngoài mới chạy được.
- Giao diện trông như template.

---

## 3. Ràng buộc

### 3.1 Người dùng đã quyết định

- HTML, CSS, JavaScript thuần, dùng ES modules (`import`/`export`). Không framework. Không bước build.
- Chạy offline hoàn toàn, không CDN. Thư viện: chép bản build sẵn vào `lib/`, ghi rõ nguồn, phiên bản, license.
- Lưu bằng IndexedDB. Xếp lịch ôn bằng FSRS. Công thức hiển thị bằng KaTeX bản offline, gõ kiểu `$\frac{1}{2\pi RC}$`.
- Khi phát triển: chạy trên localhost bằng Node.js (máy có Node v26).
- Khi dùng thật: đưa lên GitHub Pages, cài thành app (PWA) trong Edge. **Thẻ thật chỉ nằm ở bản này.**
- Logic thuần (FSRS, đọc CSV, chuyển đổi dữ liệu...) có test chạy bằng `node --test`. Giao diện thì người dùng tự thử bằng Edge.
- Thiết bị chính: một máy Windows 11 dùng Edge. Điện thoại là phụ, để sau.
- Backup tự động vào thư mục người dùng chọn trong **Google Drive for desktop (tài khoản cá nhân)**, dùng File System Access API. Vẫn có nút xuất/nhập file .json bằng tay để dự phòng.
- Git: tên `miyamoto_musashi`, email noreply do GitHub cấp. Commit sau mỗi bước hoàn thành, message tiếng Việt.

### 3.2 Hệ quả của việc chạy trong trình duyệt

- Dữ liệu IndexedDB gắn với **địa chỉ gốc** (origin) `https://hypermutekiii.github.io`, không gắn với tên repo. Đổi tên **tài khoản** GitHub thì địa chỉ gốc đổi theo, app sẽ trống và phải khôi phục từ backup. Đổi tên **repo** thì dữ liệu vẫn còn, nhưng phải cài lại app.
- Mọi trang GitHub Pages khác của tài khoản này dùng chung địa chỉ gốc đó, tức là dùng chung kho IndexedDB. Vì vậy cơ sở dữ liệu phải có tên riêng (`flashcard-app`). Người dùng **không bao giờ** được dùng "Xóa dữ liệu trang web" cho địa chỉ này.
- Xóa "cookie và dữ liệu trang web" trong Edge sẽ xóa sạch thẻ. Không bật tùy chọn xóa dữ liệu mỗi khi đóng Edge.
- localhost và github.io là hai địa chỉ gốc khác nhau, nên dữ liệu bản thử và bản thật tách hẳn nhau. Cổng localhost cố định là **8080**. Đổi cổng là sang một địa chỉ gốc khác và mất dữ liệu thử.
- GitHub Pages miễn phí bắt buộc repo **công khai**. Repo chỉ chứa code. Thẻ, ảnh và file backup **không bao giờ** được commit.
- App chỉ cần chạy trên Edge (hoặc Chrome) bản mới, trên máy tính. File System Access API chỉ có ở các trình duyệt nhân Chromium, nên không cần hỗ trợ Firefox hay Safari. *(Claude chọn)*

### 3.3 Thời gian

Chặng 1 cần xong trong 1–2 tuần.

---

## 4. Các cách đã cân nhắc

| | Cách A: thẻ tự chứa | **Cách B: ghi chú + thẻ (đã chọn)** |
|---|---|---|
| Lưu thế nào | mỗi thẻ chứa cả nội dung lẫn lịch ôn | nội dung nằm trong *ghi chú*; mỗi *thẻ* chỉ giữ lịch ôn và trỏ về ghi chú; mỗi kiểu thẻ là một file JS |
| Được | làm nhanh nhất, code dễ đọc nhất | thêm kiểu thẻ (tiếng Nhật, trắc nghiệm...) mà không phải chuyển đổi dữ liệu; một ghi chú sinh được nhiều thẻ (2 chiều); khớp cách Anki lưu nên xuất .apkg dễ |
| Mất | thẻ 2 chiều phải chép cùng nội dung, sửa bên này thì bên kia không đổi theo; muốn sửa tận gốc phải chuyển đổi toàn bộ dữ liệu thật | chặng 1 tốn thêm chút công; có thêm một khái niệm cần hiểu |

Hai cách đã loại:
- **Mẫu thẻ HTML do người dùng tự viết (như Anki):** linh hoạt nhất, nhưng chính là kiểu cài đặt khó hiểu mà người dùng muốn tránh.
- **Soạn thẻ bằng nút bấm như trong Word (lưu HTML):** làm chậm, dữ liệu rối, AI khó tạo CSV cho đúng.

**Người dùng đã chọn cách B, và soạn thẻ bằng Markdown có khung xem trước bên cạnh.**

---

## 5. "Ghi chú" và "thẻ": giải thích cho người mới

**Ghi chú** là nơi chứa *nội dung* bạn viết. **Thẻ** là *một câu hỏi* được sinh ra từ ghi chú, kèm *lịch ôn riêng* của câu hỏi đó.

Ví dụ một ghi chú kiểu "Cơ bản (2 chiều)":

```
GHI CHÚ  (trong code: note)  ← bạn viết và sửa ở đây
┌─────────────────────────────────────────────────┐
│ kiểu:      Cơ bản (2 chiều)                     │
│ mặt trước: Tần số cắt của mạch lọc RC           │
│ mặt sau:   $f_c = \frac{1}{2\pi RC}$            │
│ chú thích: R tính bằng Ω, C tính bằng F         │
│ thư mục:   Kỳ 20261 > Mạch điện tử              │
│ tag:       công thức, thi cuối kỳ               │
└─────────────────────────────────────────────────┘
          │ tự sinh ra 2 thẻ
          │
          ├─ THẺ chiều xuôi   (trong code: card, template "forward")
          │     hỏi: Tần số cắt của mạch lọc RC?
          │     đáp: f_c = 1/(2πRC)
          │     lịch ôn riêng: ôn lại sau 3 ngày
          │
          └─ THẺ chiều ngược  (trong code: card, template "reverse")
                hỏi: f_c = 1/(2πRC) là gì?
                đáp: Tần số cắt của mạch lọc RC
                lịch ôn riêng: ôn lại sau 9 ngày
```

Bốn điều cần nhớ:
1. Khi **soạn**, bạn sửa **ghi chú**. Khi **ôn**, bạn gặp **thẻ**.
2. Sửa ghi chú thì mọi thẻ của nó hiện nội dung mới ngay, còn lịch ôn của từng thẻ vẫn giữ nguyên.
3. **Kiểu** của ghi chú quyết định nó sinh ra mấy thẻ: "Cơ bản" sinh 1 thẻ, "Cơ bản (2 chiều)" sinh 2 thẻ, "Tiếng Nhật" (Bản 2) sinh 2–3 thẻ.
4. Các thẻ của cùng một ghi chú gọi là **thẻ anh em**. Thẻ anh em không bao giờ hiện trong cùng một ngày, để chiều này không làm lộ đáp án của chiều kia.

Trên giao diện, cho quen tay, app vẫn dùng chữ "Tạo thẻ", "Sửa thẻ", "Danh sách thẻ"; bên dưới thực chất là tạo và sửa ghi chú. *(Claude chọn)*

Ô **"Chú thích"** (trong code: `fields.extra`) là phần giải thích thêm, hiện ở mặt đáp. Ô này đặt tên "Chú thích" để không lẫn với khái niệm "ghi chú". *(Claude chọn)*

Tên dùng trong code:

| Tiếng Việt | Trong code | Là gì |
|---|---|---|
| thư mục | `deck` | một mục trong cây (kỳ, môn, chương); chứa được thẻ và thư mục con |
| ghi chú | `note` | nội dung bạn viết |
| thẻ | `card` | một câu hỏi cộng với lịch ôn FSRS của nó |
| kiểu thẻ | `noteType` (mỗi kiểu một file trong `js/card-types/`) | quy định có ô nào, sinh mấy thẻ, hiển thị ra sao |
| chiều | `template` | `"forward"` (xuôi) hoặc `"reverse"` (ngược) |
| lần ôn | `reviewLog` | một lần bạn chấm một thẻ |
| ảnh | `media` | một file ảnh lưu trong app |

---

## 6. Kiến trúc

### 6.1 Cấu trúc thư mục

```
flashcard/
├─ index.html                  trang duy nhất của app
├─ manifest.webmanifest        khai báo để cài thành app
├─ sw.js                       service worker: chạy offline, nhận bản mới
├─ .nojekyll                   để GitHub Pages phục vụ nguyên file
├─ css/
│  ├─ tokens.css               màu, chữ, khoảng cách (một hệ thống duy nhất)
│  ├─ base.css
│  └─ ...                      mỗi thành phần hoặc màn hình một file
├─ js/
│  ├─ main.js                  khởi động app
│  ├─ env.js                   nhận biết bản thử / bản thật
│  ├─ core/                    LOGIC THUẦN, có test bằng Node
│  │  ├─ schema.js             SCHEMA_VERSION, hình dạng dữ liệu
│  │  ├─ migrations.js         nâng cấp dữ liệu giữa các phiên bản
│  │  ├─ scheduler.js          bọc ts-fsrs; ngày mới bắt đầu lúc 4 giờ sáng
│  │  ├─ queue.js              hàng đợi hôm nay, giới hạn thẻ mới, thẻ anh em
│  │  ├─ render.js             Markdown + công thức + code → HTML
│  │  ├─ csv.js                đọc/ghi CSV
│  │  ├─ csv-import.js         CSV → ghi chú: xem trước, tìm trùng
│  │  ├─ deck-tree.js          cây thư mục, đường dẫn "A > B"
│  │  ├─ text.js               chuẩn hóa tiếng Việt, tìm không dấu
│  │  ├─ backup-format.js      tạo / kiểm tra / tóm tắt file backup
│  │  └─ backup-policy.js      ghi vào đâu, giữ file nào, mã bộ dữ liệu
│  ├─ card-types/
│  │  ├─ index.js              danh sách các kiểu thẻ
│  │  ├─ basic.js              Cơ bản
│  │  └─ basic-reverse.js      Cơ bản (2 chiều)
│  ├─ data/                    làm việc với IndexedDB và thư mục backup
│  │  ├─ db.js                 mở DB, chạy nâng cấp
│  │  ├─ decks.js  notes.js  cards.js  review-logs.js  media.js
│  │  ├─ backup-folder.js      File System Access: chọn thư mục, đọc/ghi file
│  │  └─ images.js             thu nhỏ, nén WebP, băm SHA-256
│  └─ ui/
│     ├─ router.js
│     ├─ components/           nút, hộp thoại, thông báo...
│     └─ screens/              home, review, editor, import, browse, settings, restore
├─ lib/                        thư viện chép sẵn, mỗi cái một thư mục kèm LICENSE
│  ├─ README.md                nguồn, phiên bản, license, cách cập nhật
│  └─ ts-fsrs/  katex/  marked/  highlight/  idb/  fonts/inter/  phosphor/
├─ icons/                      icon app 192, 512, maskable
├─ tests/                      node --test, kèm fixtures/
├─ tools/
│  └─ serve.mjs                máy chủ localhost lúc phát triển
├─ docs/
│  ├─ design.md                tài liệu này
│  ├─ mau-lenh-ai.md           mẫu lệnh để AI tạo CSV
│  ├─ kiem-thu/                việc cần thử bằng tay trên Edge cho từng chặng
│  └─ mockups/                 các mẫu giao diện
├─ README.md                   cách chạy, cách đưa lên GitHub Pages, quy trình đổi máy
├─ CLAUDE.md
└─ package.json                "type": "module", scripts start/test, không có dependency
```

### 6.2 Luật chia lớp

- `js/core/` và `js/card-types/` là **logic thuần**: không đụng DOM, IndexedDB hay thư mục backup. Chúng nhận object thường và trả về object thường. **Mọi thứ ở đây đều có test chạy bằng Node.**
- `js/data/` làm việc với IndexedDB và thư mục backup. Lớp này giữ thật mỏng, việc tính toán giao cho `core`.
- `js/ui/` là các màn hình, gọi tới `data` và `core`.
- Phụ thuộc chỉ đi một chiều: `ui → data → core`. `core` không bao giờ import từ `data` hay `ui`.
- Mọi `import` dùng đường dẫn tương đối (`./`, `../`). Không import theo tên gói, vì không có bước build để dịch tên gói.
- `package.json` có `"type": "module"` để Node hiểu mọi file `.js` là ES module, giống trình duyệt.

### 6.3 Thư viện trong `lib/`

| Thư viện | Phiên bản | License | Chép file nào | Ghi chú |
|---|---|---|---|---|
| ts-fsrs | 6.0.1 | MIT | `dist/index.umd.js`, cộng file bọc tự viết `lib/ts-fsrs/fsrs.js` | Bản `.mjs` của 6.0.1 import gói `@open-spaced-repetition/srs-kit` bằng tên gói, nên không chạy được khi không build. Bản UMD đã gộp đủ mọi thứ. File bọc làm `import './index.umd.js'` rồi xuất lại `globalThis.FSRS`. **Đã chạy thử trong Node 26 ngày 2026-12-10:** `fsrs()`, `createEmptyCard()`, `repeat()`, `next()`, `retrievability()` đều chạy đúng. Lưu ý: bản 6 dùng `retrievability(card, now)`, không còn `get_retrievability`. |
| KaTeX | 0.19.1 | MIT | `dist/katex.mjs` (chép thành `katex.esm.js`), `katex.min.css`, `fonts/*.woff2` (20 file, khoảng 300 KB) | Không import gì khác. Chạy được trong Node (`renderToString`), nên test được phần hiển thị công thức. |
| marked | 18.4.1 | MIT | `lib/marked.esm.js` | Markdown → HTML |
| highlight.js | 11.12.0 (gói `@highlightjs/cdn-assets`) | BSD-3-Clause | `es/core.min.js`, `es/languages/c.min.js`, `cpp.min.js` | Thêm ngôn ngữ = chép 1 file và thêm 1 dòng đăng ký. Gói có sẵn python, matlab, verilog, vhdl. |
| idb | 8.0.4 | ISC | `build/index.js` | Bọc IndexedDB thành `async/await` cho dễ đọc *(Claude chọn)* |
| Inter (font chữ) | 5.3.1 (gói `@fontsource-variable/inter`) | OFL-1.1 | `files/inter-latin-wght-normal.woff2`, `files/inter-vietnamese-wght-normal.woff2`, `files/inter-greek-wght-normal.woff2` | Người dùng chọn. Có đủ dấu tiếng Việt (đã kiểm tra gói có bộ `vietnamese`). Bộ `greek` cho các ký hiệu Ω, μ, π, Δ gõ ngoài công thức. |
| Phosphor (biểu tượng) | 2.1.1 (gói `@phosphor-icons/core`) | MIT | chỉ những file `assets/regular/*.svg` và `assets/fill/*.svg` mà app dùng | Thay cho SF Symbols, vì SF Symbols không được phép dùng *(Claude chọn, mục 13.2)* |

- Mọi file JS dùng đuôi `.js` (vì thế `katex.mjs` được chép thành `katex.esm.js`), để máy chủ nào cũng trả đúng kiểu file. *(Claude chọn)*
- `lib/README.md` ghi nguồn, phiên bản, license, danh sách file đã chép, và cách cập nhật: tải bằng `npm pack` vào một thư mục tạm, chép file, chạy lại toàn bộ test, thử trên Edge. Mỗi thư viện có file LICENSE riêng nằm trong thư mục của nó.
- Cập nhật thư viện là việc hiếm và có chủ đích, không bao giờ tự động.

### 6.4 Một trang, điều hướng bằng dấu `#`

- App chỉ có `index.html`. Màn hình đổi theo phần sau dấu `#`, ví dụ `#/`, `#/on-tap`, `#/the/moi`, `#/nhap-csv`, `#/danh-sach`, `#/cai-dat`. Cách này chạy được trên GitHub Pages mà không cần cấu hình máy chủ.
- Mọi đường dẫn tới file đều là đường dẫn tương đối. Nhờ vậy app chạy được cả ở `http://localhost:8080/` lẫn `https://hypermutekiii.github.io/flashcard/`.

### 6.5 Môi trường (`js/env.js`, logic thuần, có test)

| Địa chỉ | Môi trường | Hiển thị | Thư mục con để backup |
|---|---|---|---|
| `localhost`, `127.0.0.1` | Bản thử | thanh "BẢN THỬ - localhost" luôn nằm ở đầu màn hình; tiêu đề tab bắt đầu bằng "[THỬ]" | `ban-thu/` |
| `hypermutekiii.github.io` | Bản thật | không có thanh nhãn | `ban-that/` |
| địa chỉ khác | Không rõ | thanh đỏ "KHÔNG RÕ MÔI TRƯỜNG" | không backup tự động |

### 6.6 Cài thành app, chạy offline, cập nhật

- Repo `hypermutekiii/flashcard`, công khai. GitHub Pages để chế độ "Deploy from a branch", nhánh `main`, thư mục gốc. Địa chỉ app: `https://hypermutekiii.github.io/flashcard/`. Ở gốc repo có file `.nojekyll`. *(Claude chọn tên repo)*
- `manifest.webmanifest` có:
  - tên app (*tạm gọi "Flashcard", người dùng đổi được*);
  - `lang: "vi"`, `display: "standalone"`;
  - `start_url` và `scope` là `"./"`;
  - `id` cố định, **không bao giờ đổi** (đổi thì Edge coi là một app khác);
  - icon PNG 192 px, 512 px và loại maskable.
- `sw.js` lưu sẵn mọi file của app và thư viện theo một danh sách ghi rõ từng file, kèm hằng số `APP_VERSION`. App lấy file từ bộ nhớ đệm trước (cache-first) nên chạy được khi không có mạng. Không lưu `docs/`, `tests/`, `tools/`.
  - Máy chủ của GitHub có thể còn giữ file cũ tới khoảng 10 phút sau khi đưa bản mới lên. Vì vậy tải xong, service worker mới đối chiếu `js/version.js` vừa tải với `APP_VERSION` của nó; lệch thì **từ chối cài**, app vẫn chạy bản cũ và tự thử lại ở lần mở sau. Mỗi phiên bản chỉ đọc bộ nhớ đệm của chính nó. *(Claude thêm sau review toàn nhánh: trộn file của hai phiên bản làm app hỏng tới tận bản phát hành sau.)*
  - Tin nhắn `SKIP_WAITING` mà nút "Cập nhật" gửi cho service worker **không bao giờ đổi tên**, vì trang của bản cũ phải nói chuyện được với service worker của bản mới.
- Khi có bản mới, service worker mới tải xong thì đứng chờ. App hiện "Có bản mới · Cập nhật" ở màn hình chính. Thông báo này **không bao giờ** hiện trong màn hình ôn, và app không tự tải lại. Bấm "Cập nhật" thì bản mới chạy và trang tải lại.
- Trên localhost, mặc định **không** đăng ký service worker, để code mới luôn được nạp. Thêm `?sw=1` vào cuối địa chỉ để thử chế độ offline. *(Claude chọn)*
- `APP_VERSION` (ví dụ `1.0.0`) hiện trong Cài đặt và tăng mỗi lần đưa lên GitHub Pages. Nó khác `SCHEMA_VERSION` (mục 7.2). Số này nằm ở hai chỗ: `js/version.js` và `sw.js` (trình duyệt chỉ biết có bản mới khi chính file `sw.js` đổi). `npm test` có test kiểm tra hai chỗ luôn bằng nhau.
- **Đưa lên GitHub chỉ bằng một lệnh: `npm run phat-hanh`**, không bao giờ push tay. *(Chủ dự án yêu cầu: không phải tự nhớ tăng số phiên bản.)* Lệnh chạy trên nhánh `main` và làm lần lượt:
  1. kiểm tra đang ở nhánh `main`, không còn thay đổi chưa commit, và đã có remote `origin`. File mới trong `js/`, `css/`, `lib/`, `icons/` mà quên thêm vào git cũng tính là chưa commit: trên máy app vẫn chạy, nhưng bản trên GitHub sẽ thiếu file. *(Claude chọn)*
  2. kiểm tra repo không chứa thẻ, ảnh của thẻ (`.webp`), file `.csv`, `.apkg` hay file backup, kể cả các tên do app tự đặt trong thư mục backup như `moi-nhat.json`, `2026-12-10.json` (repo công khai; cùng mẫu kiểm tra ở Task 30 của kế hoạch chặng 1). Kiểm cả file đang có lẫn mọi file nằm trong các commit sắp đẩy lên (file đã xóa ở commit sau vẫn bị đẩy lên cùng commit cũ), và đọc đúng tên file có dấu tiếng Việt.

     Kiểm thêm **các chữ riêng tư** (tên trường, tên máy, đường dẫn trên máy…) trong nội dung mọi file, tên file, message và tên tác giả của các commit sắp đẩy lên. Danh sách chữ nằm ở `tu-rieng-tu.local.txt`, mỗi dòng một chữ; file này git bỏ qua, vì viết danh sách vào code thì chính code làm lộ nó. Không có file đó, hoặc file rỗng, thì lệnh **dừng** chứ không bỏ qua bước kiểm. So nguyên chữ, không phân biệt hoa thường, coi `\` và `/` như nhau. Không đọc được chữ nằm trong ảnh. *(Chủ dự án yêu cầu.)*
  3. tăng số vá của `APP_VERSION` ở cả `js/version.js` và `sw.js` (ví dụ `1.0.0` → `1.0.1`);
  4. chạy **cả hai bộ test**, lần lượt `npm test` rồi `npm run test:browser`. Chỉ cần một bộ có test hỏng, không chạy được hoặc không có test nào chạy là dừng hẳn: không commit, không push, trả hai file về số cũ, và ghi rõ bộ nào, test nào hỏng. *(Chủ dự án yêu cầu.)* Bấm Ctrl+C hay đóng cửa sổ giữa chừng thì hai file cũng về số cũ;
  5. commit "Phát hành phiên bản X.Y.Z", chỉ gồm hai file phiên bản;
  6. push `main` lên GitHub, không bao giờ `--force`. Push lỗi thì gỡ commit vừa tạo, để máy trở về đúng như trước khi chạy lệnh.

  Bước nào lỗi thì dừng, báo bằng một câu tiếng Việt rõ ràng, và không làm các bước sau.

### 6.7 Máy chủ localhost

- `tools/serve.mjs` là máy chủ file tĩnh tự viết bằng các module có sẵn của Node, không cài gói nào. Cổng 8080. Máy chủ trả đúng kiểu file (`.html`, `.js`, `.css`, `.json`, `.webmanifest`, `.woff2`, `.png`, `.svg`, `.webp`) và tắt bộ nhớ đệm.
- `package.json` có `"type": "module"` và bốn lệnh: `npm start` (chạy máy chủ), `npm test` (`node --test`), `npm run test:browser` (test trong Edge, mục 17 điểm 28) và `npm run phat-hanh` (mục 6.6). Không có dependency.

### 6.8 Mỗi lúc chỉ một cửa sổ app

- App dùng Web Locks API để mỗi lúc chỉ một cửa sổ (hoặc tab) được hoạt động. Cửa sổ thứ hai hiện "App đang mở ở cửa sổ khác" kèm nút "Dùng ở đây".
- Khi phiên bản dữ liệu đổi (sự kiện `versionchange` của IndexedDB), kết nối cũ tự đóng và nhắc tải lại trang.
- Lý do: tránh hai nơi cùng ghi dữ liệu và cùng backup, và tránh việc nâng cấp dữ liệu bị kẹt vì còn kết nối cũ. *(Claude chọn)*

---

## 7. Dữ liệu

### 7.1 Cơ sở dữ liệu IndexedDB `flashcard-app`

- Ngày giờ lưu dạng chuỗi ISO 8601 giờ UTC, ví dụ `"2026-12-10T13:00:00.000Z"`, giống hệt nhau trong DB và trong file backup. Chỉ đổi sang `Date` ở chỗ gọi ts-fsrs. *(Claude chọn)*
- ID tạo bằng `crypto.randomUUID()`. Riêng ảnh thì ID là mã băm SHA-256 của nội dung file, nên một ảnh dán hai lần chỉ lưu một lần.

| Kho (object store) | Một bản ghi gồm | Chỉ mục |
|---|---|---|
| `meta` | bản ghi `collection` gồm `collectionId` và `createdAt`; bản ghi `settings` (mục 7.3) | |
| `decks` | `id, name, parentId` (null nghĩa là nằm ở gốc), `archived, createdAt, updatedAt` | `parentId` |
| `notes` | `id, type, deckId, tags[], fields {front, back, extra}, source, createdAt, updatedAt` | `deckId`, `tags` (multiEntry), `updatedAt` |
| `cards` | `id, noteId, template, deckId` (chép từ ghi chú), `fsrs {…}`, `createdAt` | `noteId`, `deckId`, `fsrs.due`, `fsrs.state` |
| `reviewLogs` | `id, cardId, noteId, reviewedAt, rating` (1–4), `durationMs, fsrsLog {…}` | `cardId`, `reviewedAt` |
| `media` | `id` (SHA-256), `blob, mime, width, height, bytes, createdAt` | |
| `local` | thứ chỉ thuộc máy này và **không** đưa vào backup: handle thư mục backup, `deviceId`, trạng thái backup, cờ "có thay đổi chưa backup" | |

- `card.fsrs` giữ đúng các trường của ts-fsrs 6.0.1: `due, stability, difficulty, scheduled_days, reps, lapses, learning_steps, state, last_review`. Giá trị `state`: 0 là mới, 1 là đang học, 2 là ôn lại, 3 là học lại. Thẻ mới có `fsrs = createEmptyCard()`.
- `reviewLog.fsrsLog` giữ đúng bản ghi ts-fsrs trả về: `state, due, stability, difficulty, scheduled_days, learning_steps`. Như vậy là đủ để sau này làm thống kê, xuất sang Anki, hoặc tối ưu tham số FSRS.
- `card.deckId` là bản sao của `note.deckId`, để đếm thẻ theo thư mục cho nhanh. Khi chuyển ghi chú sang thư mục khác, phải cập nhật mọi thẻ của nó **trong cùng một giao dịch** (có test cho quy tắc này).
- `note.source` là `{kind: "manual"}` (tạo tay) hoặc `{kind: "csv", importId, importedAt}` (nhập từ CSV).
- Thư mục xếp theo tên nhưng **hiểu số**: "Chương 2" đứng trước "Chương 10". So sánh bằng `Intl.Collator('vi', { numeric: true })`, áp dụng ở mọi nơi hiện danh sách thư mục. Bản 1 không có sắp xếp thủ công. *(Người dùng xác nhận)*
- Xóa ghi chú thì xóa ghi chú và các thẻ của nó, nhưng **giữ lại** các `reviewLog`. Ảnh không còn dùng vẫn được giữ, cho tới khi người dùng bấm "Dọn ảnh không còn dùng" (chặng 3, mục 11). *(Claude chọn)*
- "App đang trống" nghĩa là chưa có ghi chú nào và chưa có lần ôn nào.

### 7.2 Phiên bản dữ liệu và nâng cấp

- `SCHEMA_VERSION` nằm trong `js/core/schema.js`, bắt đầu bằng 1, và cũng là số version khi mở IndexedDB. Số này tăng mỗi khi dữ liệu đổi hình dạng: thêm, đổi hay xóa trường; thêm kho; **thêm kiểu thẻ mới**.
- Mỗi lần tăng có một bước nâng cấp trong `js/core/migrations.js`, gồm hai phần:
  - phần **cấu trúc** (tạo kho, tạo chỉ mục) chạy trong hàm `upgrade` của IndexedDB;
  - phần **dữ liệu** là một hàm thuần, biến bản ghi cũ thành bản ghi mới. Cùng hàm này được dùng cho cả nâng cấp IndexedDB lẫn nhập file backup cũ.
- **Test bắt buộc:** mỗi phiên bản có một file backup mẫu `tests/fixtures/backup-v{N}.json`. Test chạy chuỗi nâng cấp từ mọi phiên bản cũ lên phiên bản mới nhất, rồi kiểm tra không mất bản ghi nào: số thư mục, ghi chú, thẻ, lần ôn, ảnh trước và sau phải bằng nhau.
- **An toàn khi nâng cấp:**
  1. Trước khi nâng cấp, app ghi một bản backup đầy đủ vào `lich-su/truoc-nang-cap-v{cũ}-{ngày}.json`. Bản này chép nguyên trạng mọi kho ở phiên bản cũ và mang `schemaVersion` cũ. Nếu Edge cần người dùng bấm để cấp quyền ghi thư mục, app hiện màn hình "Cần nâng cấp dữ liệu · Bấm để backup rồi nâng cấp". Nếu chưa có thư mục backup, app tải file backup về thư mục Tải xuống để thay thế. Chưa có bản backup thì không nâng cấp. *(Claude chọn)*
  2. Việc nâng cấp chạy trong **một** giao dịch IndexedDB. Nếu lỗi giữa chừng, mọi thay đổi tự quay về như cũ (IndexedDB có sẵn tính năng này).
  3. Nếu nâng cấp lỗi, app dừng ở màn hình báo lỗi và không chạy tiếp. Màn hình đó có nút "Tải dữ liệu thô": nút này mở DB ở phiên bản cũ và xuất ra JSON, để dữ liệu không bao giờ bị kẹt.
- **Không bao giờ** sửa hay xóa một bước nâng cấp đã phát hành, đổi `id` của kiểu thẻ (`"basic"`, `"basic-reverse"`), hay đổi tên kho.
- Nếu file backup có `schemaVersion` lớn hơn của app thì app từ chối và báo "Backup này từ bản app mới hơn. Hãy cập nhật app trước."

### 7.3 Cài đặt (`meta.settings`)

| Cài đặt | Mặc định | Nằm ở |
|---|---|---|
| Thẻ mới mỗi ngày | 20 | Cài đặt |
| Thư mục backup | chọn lúc mở app lần đầu | Cài đặt |
| Giao diện: Tự động / Sáng / Tối | Tự động (theo Windows) | Cài đặt |
| Giờ nhắc ôn (chặng 3) | 20:00, mặc định tắt | Cài đặt |
| Mức nhớ mong muốn | 0,9 | Nâng cao |
| Giờ bắt đầu ngày mới | 4 giờ sáng | Nâng cao |
| Bước học / bước học lại | `1m, 10m` / `10m` | Nâng cao |
| Khoảng ôn tối đa | 36500 ngày | Nâng cao |
| Xáo trộn nhẹ ngày ôn (fuzz) | bật | Nâng cao |

*(Claude chọn các giá trị trên theo mặc định của ts-fsrs và Anki. Riêng fuzz được bật để các thẻ không dồn vào cùng một ngày.)*

---

## 8. Kiểu thẻ

### 8.1 Mỗi kiểu thẻ là một file

```js
// js/card-types/basic.js — kiểu "Cơ bản"
export default {
  id: 'basic',                       // lưu trong note.type, KHÔNG BAO GIỜ đổi
  name: 'Cơ bản',
  fields: [                          // các ô nhập, theo thứ tự trên màn hình soạn
    { key: 'front', label: 'Mặt trước', required: true },
    { key: 'back',  label: 'Mặt sau',   required: true },
    { key: 'extra', label: 'Chú thích' },
  ],
  templates: ['forward'],            // ghi chú kiểu này sinh ra những thẻ nào
  // Trả về Markdown cho mặt hỏi và mặt đáp của một thẻ
  question(note, template) { /* … */ },
  answer(note, template) { /* … */ },
};
```

- `js/card-types/index.js` giữ danh sách các kiểu. Thêm một kiểu = thêm một file, thêm một dòng ở đây, và tăng `SCHEMA_VERSION`.
- Các kiểu trong Bản 1:

| `id` | Tên | Thẻ sinh ra |
|---|---|---|
| `basic` | Cơ bản | `forward`: hỏi mặt trước, đáp mặt sau |
| `basic-reverse` | Cơ bản (2 chiều) | `forward` như trên, cộng `reverse`: hỏi mặt sau, đáp mặt trước |

- Chú thích hiện ở mặt đáp, chữ nhỏ hơn, cho cả hai chiều.
- "Cơ bản (2 chiều)" được làm ngay ở chặng 1 vì với cách B nó gần như không tốn thêm công: chỉ thêm một file kiểu thẻ và quy tắc thẻ anh em. *(Claude đánh giá. Nếu thực tế nó làm chậm chặng 1 thì dời sang chặng 2, đúng như người dùng dặn.)*
- Đổi qua lại giữa hai kiểu này:
  - sang 2 chiều: tạo thêm thẻ ngược, và đó là một thẻ mới;
  - sang 1 chiều: xóa thẻ ngược sau khi hỏi xác nhận, nhưng lịch sử ôn của nó vẫn giữ.
- Ghi chú có kiểu lạ (không có file kiểu thẻ tương ứng) thì **không bao giờ bị xóa**: app hiện nội dung thô và chỉ cho đọc.

---

## 9. Chặng 1: chi tiết

### 9.1 Màn hình chính

Đây là phần nội dung; hình thức sẽ chọn ở bước mẫu giao diện (mục 13.3).

```
[ BẢN THỬ - localhost ]                              ← chỉ hiện ở bản thử
Hôm nay cần ôn
  63 thẻ   (43 ôn lại · 20 mới)                    [ Ôn ngay ]  Enter
Backup: 5 phút trước

Thư mục                                            đến hạn
  Kỳ 20261
    Trường điện từ                                      12
      Chương 1
      Chương 2
    Xử lý tín hiệu số                                    8
  Tiếng Nhật
    N5                                                  20

[ Tạo thẻ  N ]   [ Nhập CSV ]   [ Danh sách thẻ ]   [ Cài đặt ]
```

- Số "Hôm nay cần ôn" = thẻ đến hạn (đang học và ôn lại) + thẻ mới còn được học hôm nay.
- Bấm vào một thư mục thì có hai lựa chọn: "Ôn thư mục này" hoặc "Xem thẻ".
- Khi chưa có thẻ nào: hiện lời mời "Tạo thẻ đầu tiên" và "Nhập CSV". Khi ôn hết: hiện "Hôm nay xong rồi".
- Các con số tự làm mới khi qua 04:00 lúc app vẫn mở, và mỗi khi quay lại cửa sổ app.
- Chặng 2 thêm khối "Sắp thi". Chặng 3 thêm "Kho lưu trữ".

### 9.2 Thư mục và tag

- Mỗi thư mục chứa được thẻ và thư mục con. Có thể tạo, đổi tên, chuyển chỗ ("Chuyển vào…") và xóa. Thư mục trống thì xóa ngay. Thư mục còn thẻ thì app hỏi xác nhận và nói rõ bao nhiêu ghi chú, bao nhiêu thẻ sẽ bị xóa.
- Đường dẫn viết dạng `Kỳ 20261 > Trường điện từ`, dùng cả trên màn hình lẫn trong CSV.
- Tag là chữ tự do và có thể có dấu cách (`thi giữa kỳ`). Khi gõ, app gợi ý các tag đã có. So sánh tag không phân biệt hoa thường, sau khi chuẩn hóa Unicode NFC.

### 9.3 Soạn thẻ

```
┌─ Soạn thẻ ────────────────────────────┬─ Xem trước ──────────────────────┐
│ Thư mục  [Kỳ 20261 > Mạch điện tử  ▾] │  Tần số cắt của mạch lọc RC      │
│ Kiểu     [Cơ bản (2 chiều)         ▾] │  ──────────────────────────────  │
│ Mặt trước                             │          f_c = 1 / (2πRC)        │
│ [Tần số cắt của mạch lọc RC        ]  │  R tính bằng Ω, C tính bằng F    │
│ Mặt sau                               │                                  │
│ [$f_c = \frac{1}{2\pi RC}$         ]  │  ‹ chiều xuôi | chiều ngược ›    │
│ Chú thích ▸                           │                                  │
│ Tag  [công thức] [thi cuối kỳ] [+]    │                                  │
│ [ $ Công thức ] [ </> Code ] [ Ảnh ]  │                                  │
│                 Ctrl+Enter: lưu và tạo thẻ tiếp                          │
└───────────────────────────────────────┴──────────────────────────────────┘
```

- Cú pháp là Markdown, thêm vài quy ước:
  - `$...$` là công thức trong dòng, `$$...$$` là công thức đứng riêng một dòng;
  - **một ô chỉ có đúng một công thức `$...$`** (không tính khoảng trắng; ô là mặt trước, mặt sau hoặc chú thích) thì hiện như `$$...$$`: chế độ display, căn giữa, cỡ to. Lý do: công thức đứng một mình mà hiện kiểu trong dòng thì phân số bị thu nhỏ, khó đọc. Ô có chữ khác, có hai công thức trở lên, hoặc công thức nằm trong danh sách hay chữ đậm thì giữ nguyên kiểu trong dòng. Kiểm tra lỗi công thức (`findMathErrors`) dùng đúng quy tắc này. *(người dùng chọn, sau Mốc 2)*
  - công thức trong dòng giữ cỡ mặc định của KaTeX: 1,21 lần chữ xung quanh (chữ thân thẻ 17 px thì công thức 20,6 px). Không phóng thêm, để dòng có phân số không cao hơn các dòng khác. *(người dùng muốn khoảng 1,15–1,2 lần; đo thật thì KaTeX đã ở mức này)*
  - khối code viết trong ```` ```c ... ``` ````;
  - ảnh `![](media:<id>)` do app tự chèn;
  - `\$` là dấu đô la bình thường.
- Khung xem trước cập nhật khi gõ (trễ khoảng 150 ms) và hiện giống hệt lúc ôn. Với kiểu 2 chiều, khung xem trước chuyển qua lại được giữa chiều xuôi và chiều ngược.
- Nút "Công thức" chèn `$ $` và đặt con trỏ vào giữa. Nút "Code" chèn một khối code C. Nút "Ảnh" mở hộp chọn file.
- **Dán ảnh:** bấm Ctrl+V khi clipboard có ảnh (ví dụ sau khi chụp bằng Win+Shift+S), hoặc kéo-thả file ảnh vào. App làm lần lượt các bước:
  1. thu nhỏ để cạnh dài nhất không quá 1600 px;
  2. nén sang WebP chất lượng 0,85;
  3. băm SHA-256;
  4. lưu vào kho `media`;
  5. chèn `![](media:<id>)` tại vị trí con trỏ.
- **Ctrl+Enter:** lưu và mở ngay thẻ mới, giữ nguyên thư mục, kiểu và tag. **Esc:** đóng; nếu chưa lưu thì app hỏi trước. Đóng cửa sổ hay tải lại trang khi còn nội dung chưa lưu thì Edge cũng hỏi trước.
- **Lưu lúc ảnh vừa dán còn đang xử lý:** app chờ ảnh chèn xong rồi mới lưu, và tạm khóa các ô nhập trong lúc chờ. Có ảnh bị lỗi thì không lưu, nội dung đang gõ giữ nguyên. *(Claude thêm sau review toàn nhánh: trước đó thẻ báo "Đã lưu" mà thiếu ảnh.)*
- Công thức lỗi không làm hỏng thẻ: chỗ lỗi hiện chữ đỏ kèm công thức gốc.
- Nội dung không được chứa HTML thô: thẻ `<...>` hiện ra như chữ thường. Nhờ vậy dữ liệu sạch và an toàn.
- Link chỉ chấp nhận `http` và `https`, và mở ra cửa sổ trình duyệt. Link kiểu khác hiện như chữ thường. *(Claude chọn)*
- **Đường hiển thị** (`js/core/render.js`), theo thứ tự:
  1. tách công thức ra trước, bỏ qua `$` nằm trong code và `\$`;
  2. marked chuyển Markdown thành HTML;
  3. KaTeX hiển thị công thức (`throwOnError: false`);
  4. highlight.js tô màu khối code;
  5. thay `media:<id>` bằng địa chỉ ảnh (bước này do `ui` cung cấp).

  Mọi bước trừ bước ảnh đều chạy được trong Node, nên có test.

### 9.4 Nhập CSV

- Có hai cách đưa CSV vào:
  - **dán thẳng nội dung CSV** vào ô chữ (AI thường trả CSV ngay trong khung chat, dán vào nhanh hơn lưu file);
  - chọn file `.csv`.
- Màn hình nhập chọn sẵn **thư mục** và **kiểu** mặc định cho những dòng không ghi rõ.

| Cột | Tên khác được chấp nhận | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `mat_truoc` | `front` | có | |
| `mat_sau` | `back` | có | |
| `chu_thich` | `extra`, `ghi_chu` | không | |
| `tag` | `tags` | không | nhiều tag cách nhau bằng dấu phẩy |
| `thu_muc` | `deck` | không | đường dẫn `Kỳ 20261 > Trường điện từ`; chưa có thì tạo mới |
| `kieu` | `type` | không | `co-ban` hoặc `2-chieu` |

- **Cách đọc:**
  - theo chuẩn CSV (RFC 4180): ô nằm trong ngoặc kép, `""` là một dấu ngoặc kép, ô được phép xuống dòng;
  - tự nhận dấu phân cách `,` `;` hoặc Tab từ dòng tiêu đề (Excel tiếng Việt hay lưu bằng `;`);
  - bỏ BOM, chuẩn hóa NFC, tên cột không phân biệt hoa thường;
  - khi dán, tự bỏ các dòng ```` ``` ```` hoặc ```` ```csv ```` mà AI hay bọc quanh CSV;
  - nếu dòng đầu không có tên cột nào quen thuộc, coi đó là dữ liệu, hiểu các cột theo thứ tự `mat_truoc, mat_sau, chu_thich, tag`, và hiện cảnh báo;
  - đường dẫn thư mục so sánh không phân biệt hoa thường, sau khi chuẩn hóa NFC; thư mục mới lấy đúng cách viết trong CSV;
  - cột `kieu` chấp nhận cả `Cơ bản`, `2 chiều`, `basic`, `basic-reverse`.

  *(Claude chọn các quy tắc dễ tính ở 4 dòng cuối, để dán CSV từ AI ít bị lỗi.)*
- Chỉ nhận UTF-8. File sai mã thì app báo: "File không phải UTF-8. Trong Excel hãy chọn Lưu dạng 'CSV UTF-8'."
- **Xem trước** mọi dòng, công thức đã hiển thị. Mỗi dòng có thể mang một nhãn:
  - **lỗi**: thiếu mặt trước hoặc mặt sau, hay kiểu lạ. Dòng này không được nhập.
  - **cảnh báo**: công thức lỗi. Dòng này vẫn nhập.
  - **trùng**: cùng mặt trước với một thẻ trong cùng thư mục (so sau khi chuẩn hóa), hoặc với một dòng phía trên trong cùng lần nhập. Mặc định bỏ qua, có ô chọn để vẫn nhập.

  Phía trên có dòng tóm tắt, ví dụ: "50 thẻ mới · 2 trùng (bỏ qua) · 1 lỗi · sẽ tạo 1 thư mục mới".
- **Nhập** trong một giao dịch: vào hết hoặc không vào gì. Mỗi lần nhập có mã riêng, ghi vào `note.source`. Màn hình kết quả có nút **"Hoàn tác lần nhập này"**. Nút này chỉ có ở màn hình kết quả, ngay sau khi nhập, lúc chưa thẻ nào được ôn.
- Có nút **"Chép mẫu lệnh cho AI"** và **"Tải file CSV mẫu"**. Mẫu lệnh nằm trong `docs/mau-lenh-ai.md`; bản nháp ở Phụ lục A.
- Bản 1 không nhập ảnh qua CSV. Muốn thêm ảnh thì sửa thẻ sau khi nhập.
- Đích 50 thẻ trong 1 phút: chép mẫu lệnh → AI trả CSV → dán vào → xem trước → bấm Nhập.

### 9.5 Ôn tập

- Xếp lịch bằng FSRS (ts-fsrs 6.0.1) với tham số mặc định; cài đặt ở mục 7.3.
- Một "ngày" tính từ 04:00 giờ máy đến 04:00 hôm sau.
- **Hàng đợi hôm nay** (`js/core/queue.js`), theo thứ tự:
  1. thẻ đang học hoặc học lại đã tới giờ;
  2. thẻ ôn lại đến hạn trước khi hết ngày, **thẻ có xác suất còn nhớ thấp nhất lên trước** (`retrievability`);
  3. thẻ mới. Số thẻ mới tối đa = "Thẻ mới mỗi ngày" − số thẻ mới đã học hôm nay (đếm từ `reviewLogs` có `fsrsLog.state` = 0). Thẻ mới được lấy xoay vòng giữa các thư mục có chứa trực tiếp thẻ mới, theo thứ tự trong cây; trong mỗi thư mục thì theo thứ tự tạo.
- Các quy tắc đi kèm hàng đợi:
  - **Thẻ anh em:** mỗi ghi chú chỉ có tối đa một thẻ được ôn mỗi ngày, thẻ còn lại để hôm sau. Với ghi chú 2 chiều mới tạo, thẻ xuôi được học trước, thẻ ngược từ hôm sau.
  - Không giới hạn số thẻ ôn lại mỗi ngày. Vì thẻ dễ quên nhất ra trước, dừng giữa chừng cũng không sao.
  - Khi hết các thẻ khác mà vẫn còn thẻ đang học sẽ tới giờ trong vòng 20 phút, app cho ôn sớm luôn.
  - Ôn một thư mục dùng đúng các quy tắc trên, chỉ lấy thẻ trong thư mục đó và các thư mục con.
- **Màn hình ôn:** hiện mặt hỏi → bấm Space hoặc Enter để lật → mặt đáp hiện ngay dưới mặt hỏi → chấm điểm:

  | Phím | Nút | FSRS |
  |---|---|---|
  | 1 | Quên | Again |
  | 2 | Khó | Hard |
  | 3 | Nhớ | Good |
  | 4 | Dễ | Easy |

  Dưới mỗi nút ghi sẵn lần ôn tới, ví dụ "1 phút" hay "3 ngày". *(Nhãn tiếng Việt do Claude chọn; rê chuột vào nút sẽ hiện tên tiếng Anh.)*
- **Ctrl+Z** hoàn tác lần chấm gần nhất, bấm được nhiều lần liên tiếp trong một phiên. Hoàn tác đưa thẻ về trạng thái cũ, xóa bản ghi lần ôn, và đưa thẻ trở lại hàng đợi.
- **E** mở phần sửa thẻ ngay trong lúc ôn; lưu xong, thẻ hiện lại với nội dung mới. **Esc** để thoát.
- App ghi thời gian trả lời (`durationMs`, tối đa 60 giây) để làm thống kê sau này.
- Hết phiên ôn, app hiện tóm tắt ngắn (số thẻ đã ôn, số phút) và bắt đầu backup.

### 9.6 Danh sách thẻ

- Xem ghi chú theo thư mục (gồm cả thư mục con), lọc theo tag, và tìm trong mọi ô **không cần gõ dấu**: gõ "truong dien tu" vẫn tìm ra "Trường điện từ".
- Đầu danh sách ghi rõ số lượng, ví dụ "120 ghi chú · 150 thẻ".
- Mỗi dòng hiện mặt trước (dạng rút gọn), thư mục, tag, và nhãn "2 chiều" nếu có. Bấm vào dòng để sửa. Có nút xóa và chuyển thư mục.
- Thao tác hàng loạt (chọn nhiều thẻ để đổi tag hay chuyển thư mục) để sau chặng 1.

### 9.7 Backup và khôi phục

Người dùng chọn **một thư mục cha** trong Google Drive. Bên trong, app tự tạo:

```
<thư mục đã chọn>\
  ban-that\
    thong-tin.json                          ← file nhỏ: mã bộ dữ liệu, máy chính, lần ghi cuối, số lượng
    moi-nhat.json                           ← bản đầy đủ mới nhất (ảnh chỉ được nhắc tên)
    lich-su\2026-12-10.json                 ← bản đầu tiên của mỗi ngày
    lich-su\truoc-nang-cap-v1-2027-02-01.json
    lich-su\truoc-khoi-phuc-2027-03-05-2130.json
    lich-su\truoc-ghi-de-2027-03-06-0915.json
    anh\3f9a1c….webp                        ← mỗi ảnh một file, tên = mã SHA-256, chỉ ghi một lần
  ban-thu\                                  ← cùng cấu trúc; chỉ bản thử ghi vào đây
```

**Định dạng file backup:** JSON thụt lề 2 dấu cách, phần ảnh để cuối để phần đọc được nằm ở trước.

```json
{
  "format": "flashcard-backup",
  "about": "Backup của app Flashcard. Mô tả định dạng: docs/design.md, mục 9.7, trong repo hypermutekiii/flashcard",
  "schemaVersion": 1,
  "appVersion": "1.0.0",
  "collectionId": "8c1d…",
  "collectionCreatedAt": "2026-12-01T08:00:00.000Z",
  "environment": "ban-that",
  "exportedAt": "2026-12-20T13:05:00.000Z",
  "counts": { "decks": 4, "notes": 120, "cards": 150, "reviewLogs": 900, "media": 12 },
  "settings": { "newCardsPerDay": 20, "dayStartHour": 4, "desiredRetention": 0.9 },
  "decks": [
    { "id": "d1…", "name": "Kỳ 20261", "parentId": null, "archived": false,
      "createdAt": "…", "updatedAt": "…" }
  ],
  "notes": [
    { "id": "n1…", "type": "basic-reverse", "deckId": "d2…", "tags": ["công thức"],
      "fields": { "front": "Tần số cắt của mạch lọc RC",
                  "back": "$f_c = \\frac{1}{2\\pi RC}$", "extra": "" },
      "source": { "kind": "manual" }, "createdAt": "…", "updatedAt": "…" }
  ],
  "cards": [
    { "id": "c1…", "noteId": "n1…", "template": "forward", "deckId": "d2…", "createdAt": "…",
      "fsrs": { "due": "…", "stability": 8.3, "difficulty": 4.2, "scheduled_days": 8,
                "reps": 1, "lapses": 0, "learning_steps": 0, "state": 2, "last_review": "…" } }
  ],
  "reviewLogs": [
    { "id": "r1…", "cardId": "c1…", "noteId": "n1…", "reviewedAt": "…", "rating": 4,
      "durationMs": 5200,
      "fsrsLog": { "state": 0, "due": "…", "stability": 0, "difficulty": 0,
                   "scheduled_days": 0, "learning_steps": 0 } }
  ],
  "media": [
    { "id": "3f9a…", "mime": "image/webp", "width": 1600, "height": 900, "bytes": 84213,
      "createdAt": "…", "file": "anh/3f9a….webp" }
  ]
}
```

- Trong file xuất bằng tay, mỗi ảnh có trường `"dataBase64"` (nội dung ảnh) thay cho `"file"`.
- `thong-tin.json` gồm: `format: "flashcard-backup-info"`, `collectionId`, `deviceId`, `environment`, `schemaVersion`, `appVersion`, `lastBackupAt`, `counts`.

**Quy tắc:**

1. **Khi nào ghi:**
   - 2 phút sau lần thay đổi cuối cùng;
   - ngay khi kết thúc một phiên ôn;
   - khi app bị ẩn (chuyển cửa sổ hoặc đóng app) mà còn thay đổi chưa backup;
   - lúc mở app, nếu còn thay đổi chưa backup hoặc lần backup thành công gần nhất đã quá 24 giờ;
   - khi bấm "Backup ngay".

   File được ghi ra một file tạm rồi mới thay thế file cũ (File System Access API vẫn làm như vậy), nên `moi-nhat.json` không bao giờ bị ghi dở.
2. **Lịch sử:** lần ghi đầu tiên mỗi ngày (theo lịch của máy) tạo thêm `lich-su/YYYY-MM-DD.json`. Giữ 30 file ngày gần nhất, cộng file đầu tiên của mỗi tháng (giữ mãi). Các file `truoc-…` cũng giữ mãi và **không bao giờ bị ghi chồng**: nếu tên đã có (ví dụ khôi phục hai lần trong cùng một phút), app thêm `-2`, `-3`… vào cuối tên, như `truoc-khoi-phuc-2027-03-05-2130-2.json`. *(Claude thêm khi rà kế hoạch: tên chỉ chính xác tới phút, nên khôi phục nhầm rồi khôi phục lại ngay sẽ đè mất bản chụp dữ liệu thật.)* File ngày có kích thước 0 byte là dấu hiệu lần ghi trước bị ngắt, nên coi như chưa có và được ghi lại.
3. **Ảnh:** chỉ ghi vào `anh/` khi chưa có file cùng tên. App không bao giờ xóa gì trong `anh/`. Ngoại lệ duy nhất cho việc ghi đè: file ảnh 0 byte (lần ghi trước bị ngắt giữa chừng) coi như chưa có và được ghi lại bằng ảnh thật; file có nội dung thì không bao giờ ghi lại.
4. **Mã bộ dữ liệu và máy chính.** `collectionId` được tạo một lần, khi bộ dữ liệu ra đời. `deviceId` được tạo một lần cho mỗi lần cài trên một máy. Trước mỗi lần ghi, app đọc `thong-tin.json`. Nếu file này **không có**, rỗng hoặc không đọc được, app đọc `moi-nhat.json`:
   - không có hoặc rỗng: thư mục mới, ghi bình thường;
   - đọc được: lấy `collectionId` của nó để kiểm tra như dưới đây, còn máy nào ghi thì coi là **không rõ**;
   - có mà hỏng: nếu `thong-tin.json` cũng hỏng thì **dừng ghi** và báo “File thong-tin.json trong thư mục backup bị hỏng. Hãy xóa file đó rồi bấm “Backup ngay”.”; nếu không có `thong-tin.json` (người dùng đã xóa theo lời báo) thì ghi, sau khi giữ bản sao như dưới đây.

   Các trường hợp khi đã biết `collectionId`:
   - cùng `collectionId` và cùng `deviceId`: ghi bình thường;
   - khác `collectionId`: **dừng ghi** và hỏi người dùng chọn "Khôi phục từ backup này", "Chọn thư mục khác" hoặc "Ghi đè" (muốn ghi đè phải gõ chữ `GHI ĐÈ`);
   - cùng `collectionId` nhưng khác `deviceId`: một máy khác đã thành máy chính. App **dừng ghi** và báo "Dữ liệu đã chuyển sang máy khác". Hộp thoại ghi rõ trong thư mục có gì (số thẻ, lần ghi cuối) và cho chọn: "Khôi phục từ backup này" (lấy dữ liệu của máy kia về), "Dùng dữ liệu của máy này", hoặc không làm gì.

   **Không bao giờ thay `moi-nhat.json` của nơi khác mà không giữ lại.** Chỉ khi `thong-tin.json` ghi đúng bộ dữ liệu này và đúng máy này thì app mới ghi thẳng. Mọi trường hợp còn lại được phép ghi (giành quyền máy chính, sau khi khôi phục, gõ `GHI ĐÈ`, không rõ máy nào ghi) thì app chép nguyên văn `moi-nhat.json` cũ sang `lich-su/truoc-ghi-de-YYYY-MM-DD-HHmm.json` trước. *(Claude sửa sau review toàn nhánh: trước đó giành quyền máy chính làm mất thẻ mới của máy kia khỏi thư mục.)*
5. **Bản thử không bao giờ ghi vào `ban-that/`.** Mọi lệnh ghi đều đi qua một hàm kiểm tra duy nhất trong `js/core/backup-policy.js`. Ghi vào thư mục con không đúng môi trường là lỗi ngay, và có test cho quy tắc này. Bản thử được phép **đọc** `ban-that/` để thử khôi phục. Bản thật không đọc `ban-thu/`. *(Claude chọn phần bản thật không đọc `ban-thu/`.)*
6. **Quyền ghi thư mục:** handle của thư mục được lưu trong kho `local`. Nếu Edge hỏi lại quyền, màn hình chính hiện nút "Bấm để tiếp tục backup" (chỉ một cú bấm). Khi Edge hỏi, nên chọn "Cho phép mỗi lần truy cập". Nếu người dùng chọn nhầm thư mục `ban-that` hay `ban-thu` thay vì thư mục cha, app nhận ra và nhắc chọn lại.
7. **Trạng thái trên màn hình chính:**
   - bình thường: "Backup: 5 phút trước";
   - màu vàng: đang chờ quyền hoặc lần ghi vừa rồi bị lỗi;
   - **màu đỏ: quá 7 ngày chưa backup thành công**.

   Trạng thái này thay cho lời nhắc backup hằng tuần.
8. **Lần đầu mở bản thật:** app gọi `navigator.storage.persist()` (kết quả hiện trong Cài đặt), rồi hướng dẫn chọn thư mục backup. Người dùng có thể bấm "Để sau", nhưng khi đó trạng thái backup chuyển đỏ ngay. *(Claude chọn)*
9. **Xuất bằng tay:** nút "Xuất backup (.json)" tạo một file duy nhất có ảnh nằm bên trong, tên `flashcard-backup-YYYY-MM-DD-HHmm.json`.
10. **Khôi phục.** Nguồn khôi phục là thư mục backup (bản mới nhất, hoặc một bản trong `lich-su/`) hoặc một file .json. Các bước:
    - **Kiểm tra trước:** đúng `format`; `schemaVersion` không lớn hơn của app; đủ các trường bắt buộc; mọi tham chiếu đều hợp lệ (thẻ → ghi chú → thư mục). Một cài đặt có giá trị ngoài giới hạn thì app cảnh báo và dùng giá trị mặc định cho riêng cài đặt đó, không từ chối cả file. Nếu thiếu file của một ảnh được nhắc tới thì app cảnh báo nhưng không chặn. Ảnh trong file mà không có dữ liệu (không có cả `file` lẫn `dataBase64`) cũng chỉ bị cảnh báo; thẻ dùng ảnh đó sẽ hiện [thiếu ảnh]. File hỏng hoặc sai định dạng thì app **từ chối, không đụng tới dữ liệu đang có**, và nói rõ lý do.
    - **Tóm tắt để xác nhận:** ngày backup, môi trường, số thư mục, số ghi chú, số thẻ, số lần ôn, số ảnh, đặt cạnh số liệu hiện tại. File có `environment` là `ban-thu` thì app thêm cảnh báo đỏ và đòi xác nhận thêm một lần.
    - **Sau khi xác nhận:** app backup dữ liệu hiện tại vào `lich-su/truoc-khoi-phuc-YYYY-MM-DD-HHmm.json`. Chưa có thư mục backup thì app tải dữ liệu hiện tại về thành một file và hỏi người dùng đã thấy file trong thư mục Tải xuống chưa; chưa xác nhận thì chưa thay gì. Sau đó app thay toàn bộ dữ liệu, kể cả cài đặt, trong một giao dịch. Từ đó app mang `collectionId` của bản backup, và máy này thành máy chính.
11. **Chọn thư mục đã có backup** (ví dụ khi cài trên máy mới): app đọc `thong-tin.json`. Nếu app đang trống, app đề xuất khôi phục, kèm tóm tắt như ở quy tắc 10. Nếu app đã có dữ liệu và `collectionId` khác, app xử lý như quy tắc 4.

### 9.8 Đổi máy (sẽ ghi vào README.md)

1. Trên máy cũ: vào Cài đặt, bấm "Backup ngay", chờ Google Drive đồng bộ xong.
2. Trên máy mới: cài Google Drive for desktop bằng tài khoản cá nhân, chờ đồng bộ xong.
3. Mở `https://hypermutekiii.github.io/flashcard/` bằng Edge và cài thành app.
4. Chọn thư mục backup cũ. App nhận ra backup, hiện tóm tắt, bạn bấm "Khôi phục".
5. Từ đây máy mới là máy chính. Nếu máy cũ còn mở app, nó sẽ báo "Dữ liệu đã chuyển sang máy khác" và ngừng ghi backup.

README cũng dặn: khi gỡ app khỏi Edge, **đừng** chọn xóa dữ liệu; và không bật tùy chọn xóa cookie khi đóng Edge.

### 9.9 Cài đặt

Màn hình Cài đặt gồm:
- thẻ mới mỗi ngày;
- giao diện: Tự động / Sáng / Tối;
- thư mục backup: chọn, đổi, "Backup ngay", trạng thái;
- "Xuất backup" và "Khôi phục…";
- trạng thái lưu trữ bền vững;
- phiên bản app, phiên bản dữ liệu, mã bộ dữ liệu (rút gọn).

Mục "Nâng cao" chứa các cài đặt còn lại ở mục 7.3.

---

## 10. Chặng 2: ôn thi

- **Kế hoạch ôn thi** gắn với một thư mục (một môn, hoặc vài chương của môn) và một ngày thi, có thể lọc thêm theo tag. Chặng này thêm hai kho `examPlans` và `practiceLogs`, nên `SCHEMA_VERSION` lên 2. Đây là lần nâng cấp dữ liệu thật đầu tiên.
- **Quy tắc với lịch FSRS:**
  - thẻ đã đến hạn, hoặc thẻ mới: chấm như ôn thường, FSRS ghi nhận;
  - thẻ chưa đến hạn: chỉ tính là luyện tập. Kết quả ghi vào `practiceLogs` và không đụng tới lịch FSRS.

  Khi ôn thi, thẻ mới không bị giới hạn thẻ mới mỗi ngày. Sau kỳ thi, lịch ôn cũ vẫn nguyên vẹn.
- **Mục tiêu mỗi thẻ:** 3 lần trả lời đúng kể từ khi bắt đầu kế hoạch (đổi được), tính cả lần ôn thật lẫn lần luyện tập. "Đúng" nghĩa là chấm Nhớ hoặc Dễ. Thẻ "chưa chắc" là thẻ chưa đủ 3 lần đúng. *(Claude chọn: chấm Khó không tính là đúng.)*
- **Thứ tự ưu tiên:** theo xác suất còn nhớ **vào đúng ngày thi** do FSRS tính, thấp nhất lên trước; thẻ chưa học lần nào coi như xác suất bằng 0. Thẻ lần trước trả lời sai được đẩy lên.
- **Chia đều tới ngày thi:**
  - Số thẻ cần ôn hôm nay = số lần đúng còn thiếu ÷ số ngày còn lại, làm tròn lên. "Số ngày còn lại" tính từ hôm nay đến hết ngày trước ngày thi. *(Claude chọn)*
  - Trả lời đúng xong, thẻ được nghỉ ít nhất `max(1, floor(số ngày còn lại / (số lần đúng còn thiếu + 1)))` ngày.
- **Màn hình chính** thêm khối "Sắp thi". Mỗi môn một dòng, xếp theo ngày thi, gồm: còn mấy ngày, hôm nay cần ôn bao nhiêu thẻ, còn bao nhiêu thẻ chưa chắc, và nút "Ôn thi".
- **Lướt nhanh:** mặt hỏi và mặt đáp hiện cùng lúc, cuộn liền một mạch như tờ tóm tắt, lọc được theo tag. Không chấm điểm, không ghi gì. In được bằng Ctrl+P.
- Qua ngày thi, kế hoạch tự kết thúc; dữ liệu của kế hoạch vẫn được giữ.

---

## 11. Chặng 3

- **Lưu trữ môn** (người dùng chọn: ẩn và ngừng ôn hẳn):
  - Lưu trữ một thư mục là lưu trữ luôn mọi thư mục con, ví dụ lưu trữ cả "Kỳ 20261".
  - Thẻ đã lưu trữ không vào hàng đợi, không vào số đếm, không vào thông báo, và không lập được kế hoạch ôn thi.
  - "Kho lưu trữ" nằm ở cuối màn hình chính. Ở đó vẫn xem được thẻ, lướt nhanh, xuất CSV, và bấm "Mở lại".
  - Khi mở lại, các thẻ đã quá hạn được rải đều ra 7 ngày tới, thẻ dễ quên nhất ôn trước. Việc rải chỉ đổi `fsrs.due`, không đổi trạng thái trí nhớ của thẻ.
  - Trường `deck.archived` đã có sẵn từ phiên bản dữ liệu 1, nên không cần nâng cấp dữ liệu.
- **Thông báo nhắc ôn:** khi app đang mở, đến giờ nhắc (mặc định 20:00, bật trong Cài đặt) mà vẫn còn thẻ, Windows hiện một thông báo, mỗi ngày một lần. Bấm vào thông báo thì mở màn hình chính. App chỉ xin quyền thông báo khi người dùng bật tính năng này, không xin ngay lúc mới mở app.
- **Số thẻ trên biểu tượng ở taskbar** (`navigator.setAppBadge`): cập nhật lúc mở app, sau mỗi lần chấm, và mỗi 5 phút; khi về 0 thì xóa. README hướng dẫn bật chế độ tự mở app khi đăng nhập Windows trong `edge://apps`.
- **Xuất CSV:** chọn thư mục và tag. File dùng UTF-8 có BOM để Excel đọc đúng tiếng Việt, ngăn cách bằng dấu phẩy, mọi ô nằm trong ngoặc kép, cùng các cột như khi nhập. Ảnh giữ dạng chữ `![](media:…)`; ảnh thật nằm trong backup.
- **Dọn ảnh không còn dùng** (nút trong Cài đặt; người dùng yêu cầu):
  - "Ảnh không còn dùng" là ảnh trong kho `media` mà không ghi chú nào nhắc tới: chuỗi `media:<id>` không xuất hiện trong ô nào của ghi chú nào. Việc tìm các ảnh này là một hàm thuần trong `js/core/`, có test.
  - Chỉ chạy sau khi đã backup: bấm nút thì app backup ngay trước. Backup thất bại thì dừng, không xóa gì.
  - App hiện danh sách ảnh sẽ xóa (ảnh thu nhỏ, kích thước từng ảnh, tổng dung lượng) và hỏi xác nhận trước khi xóa.
  - Chỉ xóa trong app (kho `media`), trong một giao dịch. Ảnh trong thư mục backup `anh/` vẫn giữ nguyên (quy tắc 3, mục 9.7), nên các bản backup cũ vẫn khôi phục được đủ ảnh.
- *(Chế độ tối đã chuyển lên chặng 1, xem mục 13.2.)*

---

## 12. Bản 2: ghi lại để thiết kế hiện tại không chặn đường

- **Trắc nghiệm, Đúng/Sai:** là các kiểu thẻ mới, mỗi kiểu một file. Cách quy kết quả ra mức chấm (ví dụ chọn đúng là Nhớ, chọn sai là Quên, hay để người dùng tự chấm) sẽ quyết định ở Bản 2.
- **Chỉ ôn thẻ sai:** lấy từ `reviewLogs`.
- **Tiếng Nhật:** kiểu thẻ "Tiếng Nhật" có các ô chữ, cách đọc, nghĩa, ví dụ, âm thanh, và sinh ra 2–3 thẻ.
  - Furigana viết dạng `漢字[かんじ]` như Anki, hiển thị bằng thẻ HTML `<ruby>`.
  - Phát âm bằng giọng đọc tiếng Nhật có sẵn trong Windows (Web Speech API), hoặc bằng file âm thanh lưu trong `media`.
- **Thống kê:** lấy từ `reviewLogs`.
- **Nhập/xuất .apkg:** Anki lưu theo đúng mô hình ghi chú + thẻ nên ánh xạ được thẳng. Cần thêm sql.js (SQLite chạy trong trình duyệt, MIT) và fflate (nén zip, MIT). File .apkg của các bản Anki mới nén bằng zstd, nên cần thêm bộ giải nén zstd.
- **Tối ưu tham số FSRS** từ lịch sử ôn nhiều năm: làm được sau này nhờ `reviewLogs` đầy đủ.
- **Điện thoại:** chuyển dữ liệu bằng backup, không đồng bộ.

---

## 13. Giao diện

### 13.1 Nguyên tắc

- Màn hình ôn là trung tâm: thẻ nằm giữa, chữ to dễ đọc, công thức rõ ràng, xung quanh ít thứ.
- Bàn phím trước, chuột sau: thao tác nào hay dùng cũng có phím tắt, và cạnh nút có gợi ý phím nhỏ.
- Ít cài đặt (mục 7.3).
- Chữ để đọc từ 16 px, độ tương phản cao (mục 13.4), ở cả chế độ sáng lẫn tối.
- Tôn trọng cài đặt "giảm chuyển động" của Windows.
- Màu, cỡ chữ, khoảng cách, bo góc, bóng và chuyển động chỉ khai báo một lần, bằng biến CSS trong `css/tokens.css`, có đủ giá trị cho chế độ sáng và chế độ tối.
- Thiết kế cho màn hình laptop trước (từ 1024 px trở lên), nhưng không vỡ khi màn hình hẹp.
- Nhìn có cá tính riêng, không giống template.

### 13.2 Phong cách iOS (người dùng chọn)

Hướng chính là **phong cách iOS, theo tinh thần Apple Human Interface Guidelines (HIG)**. App lấy cách sắp xếp và cảm giác của iOS, nhưng không dùng tài sản nào của Apple.

- **Danh sách bo góc gom nhóm** như app Cài đặt: dùng cho cây thư mục, danh sách thẻ, Cài đặt và khôi phục. Mỗi nhóm là một khối bo góc. Các dòng cách nhau bằng đường kẻ mảnh thụt vào. Dòng nào bấm vào để đi tiếp thì có dấu `›` ở cuối.
- **Tiêu đề lớn thu nhỏ khi cuộn:** mỗi màn hình có tiêu đề cỡ lớn; cuộn xuống thì tiêu đề thu nhỏ vào giữa thanh điều hướng. Đây là hiệu ứng đi theo thao tác cuộn, không phải hiệu ứng hiện dần.
- **Thanh điều hướng mờ kính**, dính ở trên cùng; nội dung cuộn bên dưới nó.
- **Bảng trượt (sheet):** hộp thoại, chọn thư mục, xác nhận, tóm tắt khôi phục... hiện dạng bảng trượt lên từ dưới. Khi màn hình rộng thì bảng nổi giữa màn hình, như trên iPad. Esc đóng bảng.
- **Toggle (công tắc gạt) và segmented control (nút chọn nhiều đoạn)** thay cho ô đánh dấu và nút tròn. Ví dụ: kiểu thẻ "Cơ bản | 2 chiều"; xem trước "Chiều xuôi | Chiều ngược"; giao diện "Tự động | Sáng | Tối".
- **Chuyển động lò xo nhẹ** khi chuyển màn hình, khi bảng trượt lên/xuống, và khi tiêu đề thu nhỏ: khoảng 300–450 ms, gần như không nảy. Làm bằng CSS (hàm `linear()` mô phỏng lò xo), không thêm thư viện. Hiệu ứng nhỏ khi rê chuột và khi bấm vẫn theo thời gian ở mục 13.4.
- **Chế độ sáng và tối, đẹp ngay từ chặng 1.** Mặc định theo chế độ của Windows. Trong Cài đặt chọn được "Tự động | Sáng | Tối". *(Claude chọn: thêm lựa chọn này)*
- **Hiệu ứng kính kiểu Liquid Glass chỉ dùng cho thanh điều hướng và các bảng nổi** (bảng trượt, menu, thanh nút nổi). **Không bao giờ đặt kính sau nội dung thẻ:** mặt hỏi, mặt đáp, công thức, code và khung xem trước luôn nằm trên nền đặc, để chữ và công thức luôn dễ đọc.
  - Kính làm bằng CSS: `backdrop-filter` (làm mờ, tăng độ đậm màu) và viền sáng mảnh. Không dùng WebGL hay shader.
  - Chữ nằm trên kính vẫn phải đạt độ tương phản ở mục 13.4. Nền kính phải đủ đặc để đạt mức đó.
  - Nếu trình duyệt báo người dùng muốn giảm độ trong suốt (`prefers-reduced-transparency`), app thay kính bằng nền đặc.
- **Không dùng tài sản của Apple:** không dùng font SF Pro và bộ biểu tượng SF Symbols (giấy phép của Apple không cho dùng kiểu này), và không chép hình ảnh của Apple.
  - **Font chữ:** Inter (license OFL, có tiếng Việt), bản biến thiên độ đậm. Chép bộ chữ `latin`, `vietnamese` và `greek` vào `lib/fonts/inter/`. *(Claude chọn thêm `greek`, 19 KB: người dùng hay gõ Ω, μ, π, Δ, λ ngay trong chữ thường, ngoài công thức; thiếu bộ này thì các ký hiệu đó hiện bằng font khác.)* Code dùng font có sẵn của Windows: Cascadia Mono, dự phòng Consolas.
  - **Biểu tượng:** Phosphor (license MIT). Chỉ chép những biểu tượng app dùng vào `lib/phosphor/`. *(Claude chọn Phosphor thay vì Lucide: Phosphor có cả bản nét mảnh lẫn bản tô đặc, giống cách iOS tô đặc biểu tượng của mục đang chọn.)*

### 13.3 Bước chọn mẫu giao diện (đầu chặng 1)

Claude làm **3 biến thể, đều theo phong cách iOS** nhưng khác nhau rõ ràng, cho ba màn hình: màn hình chính, màn hình ôn và màn hình soạn thẻ. Mỗi màn hình có cả chế độ sáng và tối.

| Biến thể | Cảm giác |
|---|---|
| **A. iOS cổ điển, sáng sủa** | giống app Cài đặt: nền xám rất nhạt, nhóm danh sách màu trắng, màu nhấn xanh dương, thanh điều hướng mờ nhẹ |
| **B. iOS 26 Liquid Glass** | thanh điều hướng và thanh nút nổi bằng kính có viền sáng, nền màn hình có sắc màu dịu để thấy rõ kính; thẻ vẫn nằm trên nền đặc |
| **C. iOS tối giản kiểu app Ghi chú** | nền trắng ngà, chữ là chính, màu nhấn vàng hổ phách, gần như không có khung viền |

Các mẫu là HTML tĩnh trong `docs/mockups/`, dùng font Inter, biểu tượng Phosphor và nội dung thật (công thức, ảnh mạch, code C). Người dùng mở bằng Edge qua `npm start` (máy chủ được tạo ngay trước bước này), rồi chọn một biến thể, hoặc trộn vài biến thể. Biến thể được chọn trở thành `css/tokens.css` và cách làm các thành phần.

**Biến thể đã chọn:** A. iOS cổ điển, sáng sủa (người dùng chọn ngày 11/12/2026, không trộn). Mẫu nằm ở `docs/mockups/a-co-dien/`. Khối `:root` trong `style.css` của mẫu này là nguồn cho `css/tokens.css` (giữ nguyên tên biến và giá trị màu đã kiểm độ tương phản); các thành phần (thanh điều hướng, nhóm danh sách, bảng trượt, nút chấm điểm, segmented control) làm theo cách của mẫu A.

### 13.4 Dùng skill `taste-skill:design-taste-frontend` thế nào

Skill này được viết để làm trang web giới thiệu công ty, nên app chỉ dùng phần nguyên tắc chung của nó.

- **Dùng:**
  - một hệ thống duy nhất: một thang khoảng cách (4/8/12/16/24/32/48/64), một bộ bo góc dùng nhất quán (khối nằm trong khối khác thì bo góc nhỏ hơn khối ngoài, như iOS), một kiểu nút, một kiểu khung;
  - chữ để đọc cỡ từ 16 px, giãn dòng 1,5–1,8; không chữ nào nhỏ hơn 13 px;
  - độ tương phản: chữ chính từ 7:1, chữ phụ từ 4,5:1, ở cả chế độ sáng lẫn tối;
  - viết hoa kiểu câu;
  - hiệu ứng nhỏ khi rê chuột và khi bấm: vào 150 ms, ra 120 ms, nhấn 90 ms, một đường cong ease-out, chỉ đổi transform/opacity. Chuyển động lớn dùng lò xo (mục 13.2);
  - khi Windows bật "giảm chuyển động": bỏ trượt và nảy, chỉ đổi độ mờ thật nhanh hoặc đổi ngay;
  - không có hiệu ứng hiện dần khi cuộn (tiêu đề lớn thu nhỏ khi cuộn là ngoại lệ có chủ đích);
  - chữ trong app viết thật, rõ ràng, không văn vẻ.
- **Bỏ:** phần hero, quy tắc "mỗi màn hình một mục", ảnh minh họa lớn, "moment", hiệu ứng shader, và bộ chấm điểm tự động (gate) của skill.

---

## 14. Kiểm thử

**Test Node (`npm test`)** cho mọi thứ trong `js/core/`, `js/card-types/` và `js/env.js`. Tối thiểu gồm:

- `scheduler`: chấm đủ 4 mức; ngày mới bắt đầu lúc 04:00 (ôn lúc 01:00 vẫn tính cho hôm trước); khoảng thời gian hiện dưới nút.
- `queue`: thứ tự hàng đợi; giới hạn thẻ mới; xoay vòng giữa các thư mục; thẻ anh em; ôn sớm 20 phút; ôn theo thư mục.
- Hoàn tác: chấm rồi hoàn tác thì trạng thái thẻ và số lần ôn y như trước.
- `csv` và `csv-import`: dấu `,`, `;` và Tab; BOM; ngoặc kép, `""` và xuống dòng trong ô; LaTeX có dấu `\` và dấu phẩy; NFC; thiếu cột; dòng trùng; thư mục mới; cột kiểu.
- `render`: công thức trong dòng và riêng dòng; ô chỉ có một công thức `$...$` thì hiện như `$$...$$`; `$` trong code; `\$`; dấu `_` trong công thức không biến thành chữ nghiêng; HTML thô bị vô hiệu; công thức lỗi.
- `migrations`: chạy chuỗi nâng cấp từ mọi `tests/fixtures/backup-v*.json` mà không mất bản ghi nào.
- `backup-format`: tạo ra rồi đọc lại phải giống hệt; từ chối file hỏng, sai `format`, `schemaVersion` quá mới, tham chiếu gãy; tóm tắt đếm đúng.
- `backup-policy`: bản thử không bao giờ ghi được vào `ban-that/`; quy tắc `collectionId`/`deviceId`; chọn đúng file lịch sử cần giữ và cần xóa.
- `deck-tree`; `text` (tìm không dấu, `đ` thành `d`); `env`.
- Danh sách file trong `sw.js` khớp với các file thật của app, để không quên file nào khi chạy offline.

**Thử tay trên Edge:** mỗi chặng có một danh sách việc cần thử trong `docs/kiem-thu/`. Ví dụ: dán ảnh chụp bằng Win+Shift+S; tắt mạng rồi mở app; chặn quyền ghi thư mục rồi xem cảnh báo; khôi phục từ `ban-that/` trên bản thử.

---

## 15. Thứ tự làm chặng 1

Mỗi bước đi theo vòng: viết test (nếu là logic thuần) → viết code → chạy `npm test` → người dùng thử trên Edge theo danh sách → commit message tiếng Việt.

0. **Máy chủ localhost và mẫu giao diện:** tạo `package.json` và `tools/serve.mjs`, rồi làm các mẫu (mục 13.3) để người dùng chọn hướng.
1. **Khung:** `index.html`, `env.js` kèm thanh nhãn, router, khóa "một cửa sổ" (mục 6.8), chép thư viện vào `lib/`, chạy được test. Kèm một **trang thử nhỏ** ghi một file vào thư mục Google Drive bằng File System Access API, để kiểm tra rủi ro lớn nhất ngay từ đầu.
2. **Dữ liệu:** schema v1, `db.js`, hai kiểu thẻ, đọc/ghi thư mục, ghi chú và thẻ.
3. **Hiển thị và soạn thẻ:** `render.js`, màn hình soạn, dán ảnh.
4. **Thư mục và danh sách thẻ.**
5. **Ôn tập và màn hình chính.**
6. **Nhập CSV** và mẫu lệnh cho AI.
7. **Backup tự động, xuất/nhập, khôi phục.**
8. **PWA, đưa lên GitHub Pages, viết README** (cách chạy, cách đưa lên, đổi máy). Xong bước này thì bắt đầu dùng thật.

---

## 16. Rủi ro cần kiểm tra sớm

| Rủi ro | Cách xử lý |
|---|---|
| Google Drive for desktop ở chế độ "Truyền trực tuyến" (ổ G:) có thể không giống thư mục thường khi ghi bằng File System Access API | thử ngay ở bước 1; nếu lỗi thì chuyển Google Drive sang chế độ "Phản chiếu tệp" |
| Tùy chọn "Cho phép mỗi lần truy cập" có trên Chrome từ bản 122; Edge dùng chung nhân nhưng cần xác nhận thực tế | nếu không có thì mỗi phiên bấm một lần "Bấm để tiếp tục backup" |
| Edge có thể từ chối `storage.persist()` | hiện trạng thái trong Cài đặt; cài thành app giúp Edge dễ đồng ý hơn; backup vẫn là lưới an toàn |
| File backup lớn dần sau nhiều năm (ước vài chục MB) | theo dõi; nếu vượt khoảng 50 MB thì tách theo năm (đổi định dạng thì tăng phiên bản) |
| Quy tắc thẻ anh em, hoàn tác và giới hạn thẻ mới dễ viết sai | test Node thật kỹ cho `queue` |
| Hiệu ứng kính làm chữ khó đọc, hoặc làm máy chậm | chỉ dùng kính ở thanh điều hướng và bảng nổi; nền kính đủ đặc để đạt độ tương phản; có nền đặc thay thế (mục 13.2) |

**Kết quả thử ngày 11/12/2026** (trang `tools/thu-thu-muc.html`, Edge trên Windows 11, Google Drive for desktop chế độ "Truyền trực tuyến", ổ `G:`):
- Ghi được bằng File System Access API: 2 file khoảng 1 MB (`createWritable()`) vào thư mục `Flashcard Backup\thu-ghi\` trong Google Drive, mất 510 ms cho cả hai; File Explorer thấy đủ 2 file; đọc lại đúng nội dung.
- Quyền `readwrite` trong cùng phiên: `granted`.
- Kết luận: chế độ "Truyền trực tuyến" dùng được, không cần chuyển sang "Phản chiếu tệp". Bước 7 (backup) làm tiếp theo kế hoạch.
- Đóng hẳn Edge rồi mở lại: quyền vẫn là `granted`, không phải hỏi lại. Vậy backup tự động chạy được mỗi phiên mà không cần bấm. Thử ở `localhost`; ở Mốc 3 kiểm tra lại trên địa chỉ GitHub Pages (bản cài thành app).

---

## 17. Những quyết định Claude tự chọn

Người dùng nên đọc lướt danh sách này; muốn đổi điều nào thì sửa trong tài liệu trước khi code.

- **Tên gọi:** repo `flashcard`, tên app tạm "Flashcard". Giao diện gọi mọi mục trong cây là "thư mục", và nói "thẻ" thay cho "ghi chú". Ô giải thích thêm tên là "Chú thích". Nhãn chấm điểm là Quên / Khó / Nhớ / Dễ.
- **Thư viện:** idb, marked, highlight.js (đăng ký C và C++); file JS luôn dùng đuôi `.js`.
- **Dữ liệu:**
  - ngày giờ dạng chuỗi ISO UTC; ID dạng UUID; ảnh đặt tên bằng mã SHA-256 và nén WebP chất lượng 0,85;
  - xóa ghi chú vẫn giữ lịch sử ôn; ảnh không còn dùng vẫn giữ cho tới khi người dùng bấm "Dọn ảnh không còn dùng".
- **Ôn tập:**
  - các giá trị mặc định ở mục 7.3, fuzz bật;
  - thẻ dễ quên nhất ra trước; thẻ mới lấy xoay vòng giữa các thư mục; thẻ anh em cách nhau một ngày; cho ôn sớm 20 phút;
  - không giới hạn số thẻ ôn lại mỗi ngày.
- **Kiểu thẻ:** kiểu "Cơ bản (2 chiều)" làm ngay ở chặng 1.
- **Backup:**
  - thời điểm ghi theo mục 9.7 quy tắc 1; giữ 30 bản ngày gần nhất và mỗi tháng một bản;
  - có file `thong-tin.json` và quy tắc máy chính dựa trên `deviceId`;
  - bản thật không đọc `ban-thu/`; khôi phục file của bản thử phải xác nhận thêm;
  - lần đầu mở app được bấm "Để sau" nhưng trạng thái backup báo đỏ.
- **Nhập CSV:** được dán thẳng nội dung; có hoàn tác lần nhập; "trùng" nghĩa là cùng mặt trước trong cùng thư mục; tag cách nhau bằng dấu phẩy.
- **Ôn thi:** "đúng" là Nhớ hoặc Dễ; công thức chia đều và thời gian nghỉ ở mục 10; mở lại môn đã lưu trữ thì rải thẻ quá hạn ra 7 ngày.
- **Phát triển:** không đăng ký service worker trên localhost; cổng 8080; thao tác hàng loạt để sau chặng 1.
- **Giao diện:** biểu tượng Phosphor (thay vì Lucide); có lựa chọn "Tự động | Sáng | Tối" trong Cài đặt; chuyển động lò xo 300–450 ms làm bằng CSS; bảng trượt nổi giữa màn hình khi màn hình rộng.
- **An toàn thêm:** mỗi lúc chỉ một cửa sổ app hoạt động; chưa có thư mục backup thì tải file backup về máy trước khi nâng cấp dữ liệu; chỉ hỗ trợ Edge/Chrome trên máy tính; link chỉ nhận `http`/`https`.

**Thêm khi lập kế hoạch chặng 1:**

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
16. **`.gitignore`** chặn `*.csv`, `*.webp`, `*.apkg`, `flashcard-backup-*.json`, `ban-that/`, `ban-thu/`, và các tên file app tự đặt trong thư mục backup (`moi-nhat.json`, `thong-tin.json`, `truoc-*.json`, `YYYY-MM-DD.json`). Chặn cả `*.local.md` và `*.local.txt`: thông tin riêng về người dùng nằm ở `CLAUDE.local.md` và `tu-rieng-tu.local.txt`, không bao giờ lên GitHub. *(Chủ dự án yêu cầu.)*
17. **Biểu tượng Phosphor** được chép nguyên file `.svg`, rồi tô màu bằng CSS `mask-image` (nền `currentColor`). Nhờ vậy biểu tượng tự đổi màu theo chế độ sáng/tối mà không phải sửa file của thư viện. Mỗi biểu tượng dùng tới đều chép cả bản `regular` lẫn bản `fill`.
18. **Màu sáng/tối** viết bằng hàm CSS `light-dark()` cùng thuộc tính `color-scheme`, nên mỗi màu chỉ khai báo một lần. Cài đặt "Giao diện" lưu trong `meta.settings.theme` (`'auto'`, `'light'` hoặc `'dark'`, mặc định `'auto'`). App chép thêm giá trị này vào `localStorage`, để lúc mở app có màu đúng ngay, không bị nháy màu.
19. **File backup có thêm trường `collectionCreatedAt`** (ngay sau `collectionId`). Mục 9.7 chưa có chỗ lưu ngày tạo bộ dữ liệu; thiếu nó thì khôi phục xong sẽ mất ngày này. Ví dụ ở mục 9.7 đã có trường này.
20. **"Ghi đè" thư mục backup của bộ dữ liệu khác:** trước khi ghi, app chép `moi-nhat.json` cũ sang `lich-su/truoc-ghi-de-YYYY-MM-DD-HHmm.json` (giữ mãi, như các file `truoc-…` khác). Ghi đè có hiệu lực đúng một lần. Quyền ghi đè chỉ áp dụng cho đúng bộ dữ liệu đang có trong thư mục lúc người dùng gõ `GHI ĐÈ` (app nhớ mã bộ dữ liệu đó); chọn hay đổi thư mục backup thì quyền này mất. Việc giữ bản sao này áp dụng cho **mọi** lần thay bản của nơi khác, không chỉ khi gõ `GHI ĐÈ` (mục 9.7 quy tắc 4).
21. **Giành quyền máy chính** (sau khi khôi phục, hoặc khi người dùng chọn "Dùng dữ liệu của máy này") chỉ bỏ qua kiểm tra `deviceId`. Nó không bao giờ cho ghi vào thư mục của **bộ dữ liệu khác**; việc đó chỉ làm được bằng "Ghi đè" có gõ `GHI ĐÈ`. Bản mới nhất của máy kia luôn được chép sang `lich-su/` trước khi bị thay.
22. **Nhập CSV:** thẻ nhập vào có `createdAt` tăng dần 1 ms theo thứ tự dòng, để thẻ mới ra đúng thứ tự trong file. Tên cột so sau khi bỏ dấu, nên "Mặt trước" cũng được nhận như `mat_truoc`. Dòng không ghi thư mục mà cũng chưa chọn thư mục mặc định thì là lỗi.
23. **Danh sách thẻ** xếp theo lần sửa gần nhất (mới sửa lên trước).
24. **Số của mỗi thư mục trên màn hình chính** là số thẻ bạn nhận được khi bấm "Ôn thư mục này": tính cả thư mục con, theo đúng giới hạn thẻ mới chung.
25. **Thẻ đang học còn hơn 20 phút nữa mới tới giờ:** phiên ôn kết thúc và báo "Còn K thẻ đang học, tới giờ lúc HH:mm"; app không bắt người dùng ngồi chờ.
26. **Dòng trạng thái backup** ghi rõ vấn đề, kèm "lần cuối …". Thư mục backup bị xóa, đổi tên hay Google Drive chưa chạy thì báo vàng "Không tìm thấy thư mục backup" (đỏ nếu đã quá 7 ngày).
27. **Lần đầu mở bản thật** hiện dạng bảng trượt, không phải một màn hình riêng. File xuất bằng tay ở địa chỉ lạ (không phải bản thử, không phải bản thật) ghi `environment: "khong-ro"`.
28. **Test tự động trong trình duyệt** (`npm run test:browser`): Edge không cửa sổ, cổng 8081, hồ sơ Edge tạm; thư mục OPFS của trình duyệt đóng vai thư mục Google Drive. Nhờ vậy lớp dữ liệu, backup và khôi phục có test chạy thật mà không cần cài gói npm nào.

---

## Phụ lục A: Mẫu lệnh cho AI (bản nháp)

````
Hãy tạo khoảng [SỐ THẺ] flashcard từ nội dung bài giảng ở cuối tin nhắn này.
Chỉ trả về MỘT khối CSV, không viết gì thêm.

Quy tắc:
- Dòng đầu tiên viết đúng như sau: mat_truoc,mat_sau,chu_thich,tag
- Mọi ô đều đặt trong dấu ngoặc kép. Nếu trong ô có dấu ngoặc kép thì viết thành hai dấu ("").
- Mỗi thẻ hỏi đúng MỘT ý. Mặt trước là câu hỏi ngắn, mặt sau là câu trả lời ngắn gọn.
- Công thức viết bằng LaTeX:
  + công thức đứng riêng (một mình cả ô, hoặc nằm riêng một dòng) thì đặt trong $$...$$, ví dụ $$f_c = \frac{1}{2\pi RC}$$;
  + công thức nằm giữa câu chữ thì đặt trong $...$, ví dụ: Biên độ giảm 3 dB tại $f = f_c$.
- Code đặt trong khối ```c ... ``` (được xuống dòng bên trong ô).
- Không dùng HTML.
- chu_thich: một câu giải thích ngắn, hoặc để trống.
- tag: các tag cách nhau bằng dấu phẩy, ví dụ "công thức, chương 2".
- Viết bằng tiếng Việt, giữ nguyên thuật ngữ chuyên ngành.

Nội dung bài giảng:
[DÁN NỘI DUNG Ở ĐÂY]
````

## Phụ lục B: Thuật ngữ

| Từ | Nghĩa |
|---|---|
| FSRS | thuật toán tính ngày ôn tiếp theo dựa trên mô hình trí nhớ (độ ổn định, độ khó của từng thẻ) |
| Xác suất còn nhớ (retrievability) | khả năng bạn còn nhớ một thẻ ở một thời điểm, do FSRS ước tính |
| IndexedDB | cơ sở dữ liệu có sẵn trong trình duyệt |
| PWA | trang web cài được thành app trên máy |
| Service worker | đoạn script chạy nền, giúp app mở được khi không có mạng và nhận bản mới |
| Origin (địa chỉ gốc) | giao thức + tên miền + cổng, ví dụ `https://hypermutekiii.github.io`; trình duyệt chia dữ liệu theo địa chỉ gốc |
| ES module | file JavaScript dùng `import`/`export` |
| Markdown | cách viết chữ thường kèm vài ký hiệu, ví dụ `**đậm**`, `# tiêu đề` |
| Nâng cấp dữ liệu (migration) | bước chuyển dữ liệu từ phiên bản cũ sang phiên bản mới |
| File System Access API | cách để trang web đọc/ghi một thư mục trên máy, khi người dùng cho phép |
| Giao dịch (transaction) | một nhóm thay đổi dữ liệu: hoặc thành công hết, hoặc không có thay đổi nào |

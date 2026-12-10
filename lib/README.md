# Thư viện bên thứ ba trong `lib/`

Mọi thư viện ở đây là **bản build sẵn, chép nguyên**, không sửa code. App chạy offline nên không dùng CDN, không có bước build, không import theo tên gói.

## Bảng thư viện

| Thư viện | Phiên bản | License | Gói npm | File đã chép (vào đâu) |
|---|---|---|---|---|
| ts-fsrs | 6.0.1 | MIT | `ts-fsrs` | `dist/index.umd.js` -> `lib/ts-fsrs/index.umd.js`; `LICENSE` -> `lib/ts-fsrs/LICENSE`; `lib/ts-fsrs/fsrs.js` là file tự viết (xem dưới) |
| marked | 18.4.1 | MIT | `marked` | `lib/marked.esm.js` -> `lib/marked/marked.esm.js`; `LICENSE` -> `lib/marked/LICENSE` (gói ship tên `LICENSE`, không phải `LICENSE.md`) |
| idb | 8.0.4 | ISC | `idb` | `build/index.js` -> `lib/idb/idb.js` (đổi tên); `LICENSE` -> `lib/idb/LICENSE` |
| KaTeX | 0.19.1 | MIT | `katex` | `katex.esm.js`, `katex.min.css`, `fonts/` (20 file woff2), `LICENSE` -> `lib/katex/` |
| highlight.js | 11.12.0 | BSD-3-Clause | `@highlightjs/cdn-assets` | `core.min.js`, `languages/c.min.js`, `languages/cpp.min.js`, `LICENSE` -> `lib/highlight/` |
| Inter (font) | 5.3.1 | OFL-1.1 | `@fontsource-variable/inter` | `inter-latin-wght-normal.woff2`, `inter-vietnamese-wght-normal.woff2`, `inter-greek-wght-normal.woff2`, `LICENSE` -> `lib/fonts/inter/` |
| Phosphor Icons | 2.1.1 | MIT | `@phosphor-icons/core` | 17 biểu tượng (danh sách dưới) -> `lib/phosphor/regular/` và `lib/phosphor/fill/`; `LICENSE` -> `lib/phosphor/` |

Ghi chú:
- idb 8.0.4: `build/index.js` tự đủ, không import file nào khác nên chép một file là chạy; chỉ đổi tên thành `idb.js`, không sửa nội dung.
- highlight.js: chỉ chép lõi và hai ngôn ngữ C, C++ (đủ cho code C ngắn).
- Inter: chỉ chép 3 bộ ký tự latin, vietnamese, greek.

## File bọc của ts-fsrs

`lib/ts-fsrs/fsrs.js` do mình viết, không phải của thư viện. Bản `.mjs` của ts-fsrs 6.0.1 import gói khác bằng tên gói (cần bước build), nên không dùng được. Bản UMD (`index.umd.js`) đã gộp đủ và tự gắn vào `globalThis.FSRS`; file bọc chỉ `import './index.umd.js'` rồi xuất `globalThis.FSRS` dạng `export default`. Code trong app luôn import `lib/ts-fsrs/fsrs.js`.

## Biểu tượng Phosphor đã chép (17)

arrow-counter-clockwise, cards, caret-down, caret-left, caret-right, check-circle, code, file-csv, folder, function, gear-six, image, note-pencil, pencil-simple, play, plus, x

**Đổi tên khi chép:** trong gói gốc, bản đặc nằm ở `assets/fill/<tên>-fill.svg`. Khi chép, bỏ hậu tố `-fill`, thành `lib/phosphor/fill/<tên>.svg`. Bản thường: `assets/regular/<tên>.svg` -> `lib/phosphor/regular/<tên>.svg` (giữ nguyên tên).

### Thêm biểu tượng mới

Chép `assets/regular/<tên>.svg` và `assets/fill/<tên>-fill.svg` từ `@phosphor-icons/core` 2.1.1 vào `lib/phosphor/regular/<tên>.svg` và `lib/phosphor/fill/<tên>.svg`, rồi thêm tên vào danh sách ở trên.

## Cập nhật thư viện

1. Tải bằng `npm pack <gói>@<phiên bản>` **vào một thư mục tạm ngoài repo**, giải nén ở đó (không chạy script trong gói).
2. Chép đúng các file như bảng trên vào `lib/`; cập nhật phiên bản trong README này.
3. Chạy `npm test`.
4. Thử trên Edge (`npm start`, mở `http://localhost:8080`).
5. Commit.

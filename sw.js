// Service worker: lưu mọi file của app vào bộ nhớ trình duyệt để mở được khi không có mạng (design.md mục 6.6).
//
// Quy tắc đang giữ:
//  - Ở cấp cao nhất chỉ khai báo hằng và gọi self.addEventListener. Không đụng caches/clients/fetch ngoài các hàm xử lý,
//    vì tests/sw.test.js chạy file này trong vm chỉ có self.addEventListener.
//  - APP_VERSION viết tay, phải bằng js/version.js (test kiểm tra). Mỗi bản phát hành đổi phiên bản thì tên cache đổi theo.
//  - Không gọi skipWaiting() lúc cài: bản mới chờ tới khi người dùng bấm "Cập nhật" (app không bao giờ tự tải lại khi đang ôn).
//  - PRECACHE phải liệt kê TỪNG file app cần (test so với thư mục thật). Thêm file mới vào app thì thêm vào đây.
//  - Không bao giờ trộn file của hai phiên bản: tải xong mà js/version.js không đúng APP_VERSION thì từ chối cài,
//    và mỗi phiên bản chỉ đọc cache của chính nó.
//  - Tin nhắn SKIP_WAITING (nút "Cập nhật" trong js/ui/sw-register.js gửi) KHÔNG BAO GIỜ đổi tên: trang của bản cũ
//    phải nói chuyện được với service worker của bản mới, đổi tên thì nút "Cập nhật" của bản cũ bấm không có tác dụng.
const APP_VERSION = '1.0.0';
const CACHE = 'flashcard-' + APP_VERSION;
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/browse.css',
  'css/card.css',
  'css/code.css',
  'css/components.css',
  'css/editor.css',
  'css/fonts.css',
  'css/home.css',
  'css/import.css',
  'css/restore.css',
  'css/review.css',
  'css/settings.css',
  'css/tokens.css',
  'js/app-state.js',
  'js/card-types/basic-reverse.js',
  'js/card-types/basic.js',
  'js/card-types/index.js',
  'js/core/ai-prompt.js',
  'js/core/backup-format.js',
  'js/core/backup-policy.js',
  'js/core/browse.js',
  'js/core/csv-import.js',
  'js/core/csv.js',
  'js/core/deck-tree.js',
  'js/core/media.js',
  'js/core/migrations.js',
  'js/core/notes.js',
  'js/core/queue.js',
  'js/core/render.js',
  'js/core/review-session.js',
  'js/core/scheduler.js',
  'js/core/schema.js',
  'js/core/text.js',
  'js/data/backup-folder.js',
  'js/data/backup.js',
  'js/data/cards.js',
  'js/data/changes.js',
  'js/data/db.js',
  'js/data/decks.js',
  'js/data/dump.js',
  'js/data/images.js',
  'js/data/import.js',
  'js/data/local.js',
  'js/data/media.js',
  'js/data/meta.js',
  'js/data/notes.js',
  'js/data/restore.js',
  'js/data/review-logs.js',
  'js/env.js',
  'js/main.js',
  'js/ui/components/backup-folder-flow.js',
  'js/ui/components/backup-status.js',
  'js/ui/components/card-view.js',
  'js/ui/components/deck-chooser.js',
  'js/ui/components/deck-picker.js',
  'js/ui/components/dialog.js',
  'js/ui/components/download.js',
  'js/ui/components/first-run.js',
  'js/ui/components/large-title.js',
  'js/ui/components/segmented.js',
  'js/ui/components/settings-field.js',
  'js/ui/components/tag-input.js',
  'js/ui/components/toast.js',
  'js/ui/components/toggle.js',
  'js/ui/components/update-banner.js',
  'js/ui/format-date.js',
  'js/ui/icons.js',
  'js/ui/keys.js',
  'js/ui/router.js',
  'js/ui/screens/browse.js',
  'js/ui/screens/editor.js',
  'js/ui/screens/home.js',
  'js/ui/screens/import.js',
  'js/ui/screens/index.js',
  'js/ui/screens/restore.js',
  'js/ui/screens/review.js',
  'js/ui/screens/settings.js',
  'js/ui/single-window.js',
  'js/ui/sw-register.js',
  'js/ui/theme.js',
  'js/version.js',
  'lib/fonts/inter/inter-greek-wght-normal.woff2',
  'lib/fonts/inter/inter-latin-wght-normal.woff2',
  'lib/fonts/inter/inter-vietnamese-wght-normal.woff2',
  'lib/highlight/core.min.js',
  'lib/highlight/languages/c.min.js',
  'lib/highlight/languages/cpp.min.js',
  'lib/idb/idb.js',
  'lib/katex/fonts/KaTeX_AMS-Regular.woff2',
  'lib/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  'lib/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  'lib/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  'lib/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  'lib/katex/fonts/KaTeX_Main-Bold.woff2',
  'lib/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  'lib/katex/fonts/KaTeX_Main-Italic.woff2',
  'lib/katex/fonts/KaTeX_Main-Regular.woff2',
  'lib/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  'lib/katex/fonts/KaTeX_Math-Italic.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  'lib/katex/fonts/KaTeX_Script-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size1-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size2-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size3-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size4-Regular.woff2',
  'lib/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  'lib/katex/katex.esm.js',
  'lib/katex/katex.min.css',
  'lib/marked/marked.esm.js',
  'lib/phosphor/fill/arrow-counter-clockwise.svg',
  'lib/phosphor/fill/cards.svg',
  'lib/phosphor/fill/caret-down.svg',
  'lib/phosphor/fill/caret-left.svg',
  'lib/phosphor/fill/caret-right.svg',
  'lib/phosphor/fill/check-circle.svg',
  'lib/phosphor/fill/code.svg',
  'lib/phosphor/fill/file-csv.svg',
  'lib/phosphor/fill/folder.svg',
  'lib/phosphor/fill/function.svg',
  'lib/phosphor/fill/gear-six.svg',
  'lib/phosphor/fill/image.svg',
  'lib/phosphor/fill/note-pencil.svg',
  'lib/phosphor/fill/pencil-simple.svg',
  'lib/phosphor/fill/play.svg',
  'lib/phosphor/fill/plus.svg',
  'lib/phosphor/fill/x.svg',
  'lib/phosphor/regular/arrow-counter-clockwise.svg',
  'lib/phosphor/regular/cards.svg',
  'lib/phosphor/regular/caret-down.svg',
  'lib/phosphor/regular/caret-left.svg',
  'lib/phosphor/regular/caret-right.svg',
  'lib/phosphor/regular/check-circle.svg',
  'lib/phosphor/regular/code.svg',
  'lib/phosphor/regular/file-csv.svg',
  'lib/phosphor/regular/folder.svg',
  'lib/phosphor/regular/function.svg',
  'lib/phosphor/regular/gear-six.svg',
  'lib/phosphor/regular/image.svg',
  'lib/phosphor/regular/note-pencil.svg',
  'lib/phosphor/regular/pencil-simple.svg',
  'lib/phosphor/regular/play.svg',
  'lib/phosphor/regular/plus.svg',
  'lib/phosphor/regular/x.svg',
  'lib/ts-fsrs/fsrs.js',
  'lib/ts-fsrs/index.umd.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' bỏ qua bộ nhớ đệm của trình duyệt (GitHub Pages cho phép giữ file 10 phút, max-age=600).
    await cache.addAll(PRECACHE.map((p) => new Request(p, { cache: 'reload' })));
    // Nhưng máy chủ của GitHub cũng có thể còn giữ file cũ tới khoảng 10 phút sau khi phát hành, và thêm ?v= không giúp gì.
    // Lưu lẫn hai phiên bản thì app hỏng tới tận bản sau, nên lệch số là bỏ: app chạy tiếp bản cũ, lần mở sau cài lại.
    const text = await (await cache.match('js/version.js')).text();
    const downloaded = /APP_VERSION\s*=\s*'([^']*)'/.exec(text)?.[1];
    if (downloaded !== APP_VERSION) {
      await caches.delete(CACHE);
      throw new Error(`Máy chủ còn trả file của bản cũ (${downloaded ?? 'không rõ'}), chưa cài bản ${APP_VERSION}. Lần mở sau sẽ thử lại.`);
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('flashcard-') && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return; // để trình duyệt tự xử lý
  if (request.mode === 'navigate') {
    // Mở trang: luôn trả index.html đã lưu (app tự định tuyến bằng #), mất cache thì thử qua mạng
    event.respondWith(caches.match('./', { cacheName: CACHE }).then((hit) => hit || fetch(request)));
    return;
  }
  event.respondWith(caches.match(request, { cacheName: CACHE, ignoreSearch: true }).then((hit) => hit || fetch(request)));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

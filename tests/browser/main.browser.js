// Test khởi động app (js/main.js): mở index.html THẬT trong một khung con (iframe) ở máy chủ test.
// Lỗi lúc khởi động không được để app kẹt ở "Đang khởi động…", và service worker luôn phải được đăng ký
// (không thì bản sửa lỗi không bao giờ tới được máy người dùng).
import { test } from './runner.js';
import { equal, ok } from './assert.js';
import { waitFor } from './ui-helpers.js';
import { openDB } from '../../lib/idb/idb.js';
import { DB_NAME, STORE_NAMES, SCHEMA_VERSION } from '../../js/core/schema.js';

// Mở app trong khung con. `before(win)` (nếu có) chạy TRƯỚC js/main.js, để giả một lỗi của trình duyệt;
// lỡ chạy chậm hơn main.js thì mở lại khung.
async function openApp(before = null) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const frame = document.createElement('iframe');
    frame.src = '/index.html';
    document.body.append(frame);
    if (!before) return frame;
    const win = frame.contentWindow;
    await waitFor(() => win.location.pathname === '/index.html' && win.document.getElementById('app'), 'khung con mở index.html');
    if (win.document.getElementById('app').textContent === '') { before(win); return frame; }
    frame.remove();
  }
  throw new Error('Không kịp chuẩn bị khung con trước khi app chạy.');
}

const appText = (frame) => frame.contentDocument?.getElementById('app')?.textContent ?? '';
const buttons = (frame) => [...frame.contentDocument.querySelectorAll('#app button')].map((b) => b.textContent);

// registerServiceWorker ở bản thử xóa mọi cache flashcard-*: cache này biến mất nghĩa là phần đăng ký đã chạy.
const OLD_CACHE = 'flashcard-thu-dang-ky';
const registered = () => waitFor(async () => !(await caches.has(OLD_CACHE)), 'phần đăng ký service worker chạy');

test('khởi động: đọc cài đặt lỗi thì dùng giao diện mặc định và vẫn vào app', async () => {
  // DB hỏng thật: thiếu kho `meta` (nơi chứa cài đặt)
  const db = await openDB(DB_NAME, SCHEMA_VERSION, {
    upgrade(d) { for (const name of STORE_NAMES) if (name !== 'meta') d.createObjectStore(name); },
  });
  db.close();
  localStorage.setItem('flashcard-theme', 'dark');
  await caches.open(OLD_CACHE);
  const frame = await openApp();
  try {
    await waitFor(() => frame.contentDocument?.querySelector('#nav-bar .nav__title'), 'router chạy, có thanh điều hướng');
    ok(!appText(frame).includes('Đang khởi động'), appText(frame));
    equal(frame.contentDocument.documentElement.dataset.theme, undefined, 'giao diện mặc định: theo Windows');
    await registered();
  } finally {
    frame.remove();
    localStorage.removeItem('flashcard-theme');
    await caches.delete(OLD_CACHE);
  }
});

test('khởi động lỗi bất ngờ: có thông báo và nút Tải lại, service worker vẫn được đăng ký', async () => {
  await caches.open(OLD_CACHE);
  const frame = await openApp((win) => {
    const real = win.addEventListener;
    win.addEventListener = function (type, ...rest) {
      if (type === 'hashchange') throw new Error('lỗi giả lúc khởi động');
      return real.call(this, type, ...rest);
    };
  });
  try {
    await waitFor(() => appText(frame).includes('Không khởi động được app'), 'thông báo lỗi khởi động');
    ok(appText(frame).includes('lỗi giả lúc khởi động'), appText(frame));
    equal(buttons(frame).join('|'), 'Tải lại');
    await registered();
  } finally {
    frame.remove();
    await caches.delete(OLD_CACHE);
  }
});

test('dữ liệu do bản app mới hơn tạo: bảo đóng mọi cửa sổ rồi mở lại, kèm nút Tải lại, không đụng dữ liệu', async () => {
  const db = await openDB(DB_NAME, SCHEMA_VERSION + 1, { upgrade(d) { d.createObjectStore('moi').put('con nguyen', 'x'); } });
  db.close();
  const frame = await openApp();
  try {
    await waitFor(() => appText(frame).includes('Không mở được dữ liệu'), 'thông báo');
    ok(appText(frame).includes('Hãy đóng mọi cửa sổ app rồi mở lại'), appText(frame));
    equal(buttons(frame).join('|'), 'Tải lại');
  } finally {
    frame.remove();
  }
  const again = await openDB(DB_NAME);
  equal(await again.get('moi', 'x'), 'con nguyen');
  again.close();
});

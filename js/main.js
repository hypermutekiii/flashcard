import { detectEnvironment } from './env.js';
import { appState, appEvents } from './app-state.js';
import { startRouter, stopRouter } from './ui/router.js';
import { acquireWindowLock, takeOverWindowLock } from './ui/single-window.js';
import { openDatabase, closeDatabase, DatabaseNewerError } from './data/db.js';
import { getSettings } from './data/meta.js';
import { DEFAULT_SETTINGS } from './core/schema.js';
import { applyTheme } from './ui/theme.js';
import { startBackupScheduler } from './data/backup.js';
import { runFirstRunIfNeeded } from './ui/components/first-run.js';
import { registerServiceWorker } from './ui/sw-register.js';

// Hiện nhãn môi trường: bản thử luôn có thanh cam, môi trường lạ có thanh đỏ, bản thật không có thanh.
const env = detectEnvironment(location);
appState.env = env;
const bar = document.getElementById('env-bar');
if (env.label) {
  bar.textContent = env.label;
  bar.dataset.kind = env.kind;
  bar.hidden = false;
}
document.title = env.titlePrefix + 'Flashcard';

const app = document.getElementById('app');
const navBar = document.getElementById('nav-bar');

// Màn hình "đang mở ở cửa sổ khác": dùng cả khi mở sau (không lấy được khóa) lẫn khi đang chạy mà bị giành khóa.
let lockLost = false;
let stopped = false; // đã hiện một màn hình thông báo thay cho app: phần khởi động còn dở không được vẽ đè lên
function showElsewhere() {
  lockLost = true;
  stopped = true;
  stopRouter();
  closeDatabase(); // cửa sổ cũ không giữ kết nối DB nữa
  // Bảng trượt còn mở thì hủy chúng (để lời hứa của người gọi được giải phóng) rồi mới hiện thông báo
  for (const d of document.querySelectorAll('dialog[open]')) d.dispatchEvent(new Event('cancel', { cancelable: true }));
  navBar.className = 'nav-bar';
  navBar.replaceChildren();
  const box = document.createElement('div');
  box.className = 'notice';
  const h = document.createElement('h1');
  h.textContent = 'App đang mở ở cửa sổ khác';
  const p = document.createElement('p');
  p.textContent = 'Để không làm lẫn dữ liệu, mỗi lúc chỉ dùng app ở một cửa sổ. Bấm nút dưới nếu muốn dùng ở cửa sổ này.';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'primary';
  btn.textContent = 'Dùng ở đây';
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    await takeOverWindowLock({ onLost: showElsewhere });
    location.reload(); // tải lại để mọi thứ khởi động sạch với khóa mới
  });
  box.append(h, p, btn);
  app.replaceChildren(box);
  btn.focus();
}

// Màn hình thông báo một câu (dữ liệu bị đổi ở nơi khác, DB của bản mới hơn...). `reload` thêm nút Tải lại.
function showNotice(title, text, { reload = false } = {}) {
  stopped = true;
  stopRouter();
  navBar.className = 'nav-bar';
  navBar.replaceChildren();
  const box = document.createElement('div');
  box.className = 'notice';
  const h = document.createElement('h1');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = text;
  box.append(h, p);
  if (reload) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'primary';
    btn.textContent = 'Tải lại';
    btn.addEventListener('click', () => location.reload());
    box.append(btn);
  }
  app.replaceChildren(box);
}

// Nơi khác (tab khác, hay xóa dữ liệu trình duyệt) vừa đổi hay xóa DB: kết nối đã được nhả, không dùng tiếp được.
function onVersionChange() {
  showNotice('Cần tải lại trang', 'Dữ liệu vừa bị thay đổi ở nơi khác. Hãy tải lại trang.', { reload: true });
}

async function start() {
  app.textContent = 'Đang khởi động…';
  const gotLock = await acquireWindowLock({ onLost: showElsewhere });
  if (!gotLock) { showElsewhere(); return; }
  try {
    await openDatabase({ onVersionChange });
  } catch (e) {
    if (e instanceof DatabaseNewerError) showNotice('Không mở được dữ liệu', e.message, { reload: true });
    else showNotice('Không mở được dữ liệu', 'Có lỗi khi mở dữ liệu: ' + (e?.message ?? e));
    return;
  }
  if (lockLost) { closeDatabase(); return; } // mất khóa trong lúc mở DB: giữ màn hình "đang mở ở cửa sổ khác"
  // Cài đặt đọc lỗi không được giữ cả app lại: dùng giao diện mặc định, các màn hình tự báo phần dữ liệu đọc không được.
  let theme = DEFAULT_SETTINGS.theme;
  try { theme = (await getSettings()).theme; } catch (e) { console.error('Không đọc được cài đặt lúc khởi động:', e); }
  if (stopped) return; // mất khóa hay DB bị đổi trong lúc đọc cài đặt: giữ màn hình thông báo
  applyTheme(theme);
  startRouter(app);
  startBackupScheduler(); // sau khi mở DB: có lịch tự backup và kiểm tra lúc mở app
  // Lần đầu mở bản thật: bảng chọn thư mục backup. Không chặn khởi động; lỗi ở đây không được làm hỏng app.
  runFirstRunIfNeeded().catch((e) => console.error('Lần đầu mở:', e));
}

try {
  await start();
} catch (e) {
  console.error('Khởi động lỗi:', e);
  if (!stopped) {
    showNotice('Không khởi động được app',
      `Có lỗi lúc khởi động: ${e?.message ?? e}. Hãy tải lại trang; nếu vẫn lỗi, đóng mọi cửa sổ app rồi mở lại.`, { reload: true });
  }
}

// Đăng ký service worker SAU khi app đã chạy (không làm chậm khởi động). Lỗi ở đây không chặn gì.
// Khởi động có lỗi thì vẫn đăng ký: bản sửa lỗi chỉ tới được máy này qua service worker.
// Bản mới chỉ báo qua sự kiện; không bao giờ tự tải lại.
registerServiceWorker({
  env,
  onUpdateReady: (apply) => {
    appState.updateReady = apply;
    appEvents.dispatchEvent(new Event('update-ready'));
  },
});

import { detectEnvironment } from './env.js';
import { appState } from './app-state.js';
import { startRouter, stopRouter } from './ui/router.js';
import { acquireWindowLock, takeOverWindowLock } from './ui/single-window.js';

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
function showElsewhere() {
  stopRouter();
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

app.textContent = 'Đang khởi động…';
const gotLock = await acquireWindowLock({ onLost: showElsewhere });
if (gotLock) startRouter(app);
else showElsewhere();

import { detectEnvironment } from './env.js';

// Hiện nhãn môi trường: bản thử luôn có thanh cam, môi trường lạ có thanh đỏ, bản thật không có thanh.
const env = detectEnvironment(location);
const bar = document.getElementById('env-bar');
if (env.label) {
  bar.textContent = env.label;
  bar.dataset.kind = env.kind;
  bar.hidden = false;
}
document.title = env.titlePrefix + 'Flashcard';

document.getElementById('app').textContent = 'Đang khởi động…';

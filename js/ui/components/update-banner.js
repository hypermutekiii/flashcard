// Dòng "Có bản mới · Cập nhật" ở màn hình chính (design.md mục 6.6).
//
// Quy tắc đang giữ:
//  - Chỉ gắn ở màn hình chính, nên không bao giờ hiện khi đang ôn.
//  - Nút "Cập nhật" mới là thứ tải lại trang, và chỉ gọi khi appState.isReviewing === false. App không tự tải lại.
//  - Báo bản mới tới lúc màn hình chính đang mở thì hiện ngay, không tải lại.
import { appState, appEvents } from '../../app-state.js';
import { icon } from '../icons.js';

/** Gắn vào `host`; trả về hàm gỡ (bỏ lắng nghe sự kiện). */
export function mountUpdateBanner(host) {
  const row = document.createElement('div');
  row.className = 'update-banner';
  row.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.className = 'update-banner__text';
  text.append(icon('arrow-counter-clockwise'), document.createTextNode('Có bản mới'));
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'update-banner__btn';
  button.textContent = 'Cập nhật';
  button.addEventListener('click', () => {
    if (appState.isReviewing === false) appState.updateReady?.();
  });
  row.append(text, button);

  function sync() {
    if (appState.updateReady) host.replaceChildren(row);
    else host.replaceChildren();
  }
  sync();
  appEvents.addEventListener('update-ready', sync);
  return () => appEvents.removeEventListener('update-ready', sync);
}

// Lần đầu mở bản thật (design.md mục 9.7 quy tắc 8): xin Edge giữ dữ liệu bền vững, rồi hướng dẫn chọn thư mục backup.
//
// Quy tắc đang giữ:
//  - Chỉ chạy ở bản thật, và chỉ một lần: đóng bảng bằng cách nào (nút, Esc, bấm nền) cũng ghi firstRunDone.
//  - Không bao giờ chạy trên localhost (bản thử): thẻ thật chỉ nằm ở bản thật.
//  - "Để sau" không lưu gì: không có thư mục thì trạng thái backup tự đỏ.
import { appState } from '../../app-state.js';
import { getLocal, setLocal } from '../../data/local.js';
import { openSheet } from './dialog.js';
import { showToast } from './toast.js';
import { chooseBackupFolderFlow } from './backup-folder-flow.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function actionButton(label, primary) {
  const b = el('button', primary ? 'sheet__action sheet__action--primary' : 'sheet__action', label);
  b.type = 'button';
  return b;
}

/** Dựng và mở bảng. Trả về bảng (openSheet) để kiểm tra bằng tay. */
export function openFirstRunSheet({ onChoose = chooseBackupFolderFlow } = {}) {
  let sheet;
  const wrap = el('div', 'sheet__content');
  wrap.append(
    el('p', 'sheet__message', 'Thẻ của bạn chỉ nằm trên máy này. App sẽ tự backup vào một thư mục trong Google Drive.'),
    el('p', 'sheet__message', 'Khi Edge hỏi quyền, hãy chọn “Cho phép mỗi lần truy cập”.'),
  );
  const choose = actionButton('Chọn thư mục backup', true);
  const later = actionButton('Để sau', false);
  const actions = el('div', 'sheet__actions');
  actions.append(choose, later);
  wrap.append(actions);

  later.addEventListener('click', () => sheet.close(false));
  choose.addEventListener('click', () => {
    sheet.close(true);
    // Gọi ngay trong cú bấm: Edge chỉ mở hộp chọn thư mục khi có thao tác của người dùng
    Promise.resolve(onChoose()).catch((e) => showToast(`Không chọn được thư mục backup: ${e?.message ?? e}`, { kind: 'danger', timeoutMs: 6000 }));
  });

  sheet = openSheet({ title: 'Chào mừng đến với Flashcard', content: wrap });
  choose.focus();
  return sheet;
}

export async function runFirstRunIfNeeded() {
  if (appState.env?.kind !== 'real') return;
  if (await getLocal('firstRunDone')) return;
  // Kết quả hiện trong Cài đặt (Task 28); bị từ chối hay lỗi thì bỏ qua, backup vẫn là lưới an toàn
  try { await navigator.storage?.persist?.(); } catch { /* bỏ qua */ }
  const sheet = openFirstRunSheet();
  await sheet.closed; // đóng kiểu nào cũng tính là đã xem
  await setLocal('firstRunDone', true);
}

// Màn hình Cài đặt (design.md mục 9.9). Task 25 chỉ làm nhóm "Backup"; Task 26 và 28 thêm các nhóm khác.
//
// Quy tắc đang giữ:
//  - Chữ người dùng (tên thư mục) chỉ vào DOM qua textContent.
//  - Mount không bao giờ ném lỗi ra ngoài (router không gọi unmount nếu mount hỏng).
import { setNavBar, routeHref, navigate } from '../router.js';
import { createLargeTitle } from '../components/large-title.js';
import { mountBackupStatus, backupNow } from '../components/backup-status.js';
import { chooseBackupFolderFlow } from '../components/backup-folder-flow.js';
import { downloadFile } from '../components/download.js';
import { showToast } from '../components/toast.js';
import { exportFileName } from '../../core/backup-policy.js';
import { exportBackupText } from '../../data/restore.js';
import { getSavedFolder } from '../../data/backup-folder.js';
import { appState, appEvents } from '../../app-state.js';
import { icon } from '../icons.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function row(label, valueNode) {
  const r = el('li', 'settings__row');
  r.append(el('span', 'settings__label', label), valueNode);
  return r;
}

export async function mount(root) {
  let alive = true;
  setNavBar({ title: 'Cài đặt', back: { label: 'Trang chính', href: routeHref('home') } });

  const page = el('div', 'screen settings');
  page.append(createLargeTitle('Cài đặt'));

  // ---------- Nhóm Backup ----------
  const group = el('section', 'settings__group');
  const headingId = 'settings-backup-heading';
  const heading = el('h2', 'settings__heading', 'Backup');
  heading.id = headingId;
  group.setAttribute('aria-labelledby', headingId);

  const folderName = el('span', 'settings__value', 'Chưa chọn');
  const statusHost = el('div', 'settings__status');
  const list = el('ul', 'settings__list');
  const statusRow = el('li', 'settings__row settings__row--status');
  statusRow.append(statusHost);
  list.append(row('Thư mục', folderName), statusRow);

  const supported = typeof globalThis.showDirectoryPicker === 'function';
  const canBackup = !!appState.env?.backupSubfolder;
  const chooseBtn = el('button', '');
  chooseBtn.type = 'button';
  const nowBtn = el('button', 'primary');
  nowBtn.type = 'button';
  nowBtn.append(icon('arrow-counter-clockwise'), el('span', '', 'Backup ngay'));
  const buttons = el('div', 'settings__buttons');
  buttons.append(chooseBtn, nowBtn);

  const hint = el('p', 'settings__hint', 'Khi Edge hỏi quyền, nên chọn “Cho phép mỗi lần truy cập”.');
  // Xuất file một mình (ảnh nằm trong file) và khôi phục
  const exportBtn = el('button', '');
  exportBtn.type = 'button';
  exportBtn.append(el('span', '', 'Xuất backup (.json)'));
  const restoreBtn = el('button', '');
  restoreBtn.type = 'button';
  restoreBtn.append(el('span', '', 'Khôi phục…'));
  const dataButtons = el('div', 'settings__buttons');
  dataButtons.append(exportBtn, restoreBtn);

  group.append(heading, list, buttons, hint, dataButtons);
  if (!supported) {
    group.append(el('p', 'settings__hint settings__hint--warn', 'Trình duyệt này không cho chọn thư mục. Hãy dùng Microsoft Edge hoặc Chrome trên máy tính.'));
  }
  page.append(group);
  root.append(page);

  async function refreshFolder() {
    let handle = null;
    try { handle = await getSavedFolder(); } catch (e) { console.error(e); }
    if (!alive) return;
    folderName.textContent = handle ? handle.name : 'Chưa chọn';
    chooseBtn.textContent = handle ? 'Đổi thư mục…' : 'Chọn thư mục…';
  }

  async function guarded(button, fn) {
    if (button.disabled) return;
    button.disabled = true;
    try { await fn(); } catch (e) { console.error(e); } finally { button.disabled = false; }
    refreshFolder();
  }
  chooseBtn.addEventListener('click', () => guarded(chooseBtn, chooseBackupFolderFlow));
  nowBtn.addEventListener('click', () => guarded(nowBtn, backupNow));
  exportBtn.addEventListener('click', () => guarded(exportBtn, async () => {
    try {
      downloadFile(exportFileName(new Date()), await exportBackupText());
      showToast('Đã xuất file backup. Xem thư mục Tải xuống.', { kind: 'success' });
    } catch (e) {
      console.error(e);
      showToast(`Không xuất được file backup: ${e?.message || 'lỗi không rõ'}`, { kind: 'danger', timeoutMs: 6000 });
    }
  }));
  restoreBtn.addEventListener('click', () => navigate('restore'));
  chooseBtn.disabled = !supported || !canBackup;
  nowBtn.disabled = !canBackup;

  const unmountStatus = mountBackupStatus(statusHost, { actions: false });
  appEvents.addEventListener('backup-status', refreshFolder);
  await refreshFolder();

  return {
    unmount() {
      alive = false;
      unmountStatus();
      appEvents.removeEventListener('backup-status', refreshFolder);
    },
  };
}

// Dòng trạng thái backup (design.md mục 9.7 quy tắc 7): chấm màu + chữ, kèm nút khi cần người dùng bấm.
// Dùng ở màn hình chính và ở Cài đặt. Chữ và màu do backupStatus() (core) quyết định; file này chỉ vẽ.
import { appState, appEvents } from '../../app-state.js';
import { backupStatus } from '../../core/backup-policy.js';
import { getSavedFolder, folderPermission, requestFolderPermission } from '../../data/backup-folder.js';
import { getBackupState, runBackup } from '../../data/backup.js';
import { showToast } from './toast.js';
import { chooseBackupFolderFlow, resolveBackupMismatch, toastBackupResult } from './backup-folder-flow.js';

const REFRESH_MS = 60_000; // "5 phút trước" phải tự cập nhật

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * "Backup ngay" / "Bấm để tiếp tục backup". Phải gọi thẳng từ một cú bấm: Edge chỉ cho hỏi quyền lúc đó.
 * Quyền chưa có thì xin trước (một cú bấm là xong), rồi backup.
 */
export async function backupNow() {
  const folder = await getSavedFolder();
  if (folder && await folderPermission(folder) !== 'granted') {
    // requestPermission phải được gọi trước mọi await khác trong cú bấm; ở đây chỉ có một await cục bộ ngay trước đó.
    if (await requestFolderPermission(folder) !== 'granted') {
      showToast('Edge chưa cho phép ghi vào thư mục backup.', { kind: 'warning', timeoutMs: 6000 });
      appEvents.dispatchEvent(new CustomEvent('backup-status'));
      return;
    }
  }
  toastBackupResult(await runBackup({ reason: 'manual' }));
}

/**
 * Gắn dòng trạng thái vào `host`. `actions: false` thì không hiện nút (Cài đặt đã có nút riêng).
 * Trả về hàm gỡ.
 */
export function mountBackupStatus(host, { actions = true } = {}) {
  let alive = true;
  let seq = 0;
  const row = el('div', 'backup-status');
  row.setAttribute('role', 'status');
  const dot = el('span', 'backup-status__dot');
  dot.setAttribute('aria-hidden', 'true');
  const text = el('span', 'backup-status__text');
  const button = el('button', 'backup-status__btn');
  button.type = 'button';
  button.hidden = true;
  row.append(dot, text, button);
  host.replaceChildren(row);

  let onClick = null;
  button.addEventListener('click', async () => {
    if (!onClick || button.disabled) return;
    button.disabled = true;
    try { await onClick(); }
    catch (e) { showToast(`Có lỗi: ${e?.message ?? e}`, { kind: 'danger', timeoutMs: 6000 }); } // không để lỗi nuốt im lặng
    finally { button.disabled = false; }
  });

  async function refresh() {
    const mine = ++seq;
    let status, action = null;
    try {
      const env = appState.env;
      const folder = await getSavedFolder();
      const permission = folder ? await folderPermission(folder) : null;
      const state = await getBackupState();
      status = backupStatus({ env, hasFolder: !!folder, permission, lastSuccessAt: state.lastSuccessAt, lastError: state.lastError, now: new Date() });
      if (env?.backupSubfolder) {
        if (!folder) action = { label: 'Chọn thư mục backup', run: chooseBackupFolderFlow };
        else if (permission !== 'granted') action = { label: 'Bấm để tiếp tục backup', run: backupNow };
        else if (state.lastError?.kind === 'collection-mismatch') action = { label: 'Xử lý…', run: () => resolveBackupMismatch('collection-mismatch') };
        else if (state.lastError?.kind === 'device-mismatch') action = { label: 'Dùng máy này làm máy chính…', run: () => resolveBackupMismatch('device-mismatch') };
      }
    } catch (e) {
      status = { level: 'warning', text: 'Không đọc được trạng thái backup' };
      console.error(e);
    }
    if (!alive || mine !== seq) return; // có lần làm mới mới hơn, hoặc đã gỡ
    row.dataset.level = status.level;
    text.textContent = status.text;
    onClick = actions && action ? action.run : null;
    button.hidden = !onClick;
    if (onClick) button.textContent = action.label;
  }

  appEvents.addEventListener('backup-status', refresh);
  const timer = setInterval(refresh, REFRESH_MS);
  refresh();
  return () => {
    alive = false;
    clearInterval(timer);
    appEvents.removeEventListener('backup-status', refresh);
  };
}

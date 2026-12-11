// Chọn thư mục backup (design.md mục 9.7 quy tắc 6 và 11).
// Task 25 làm hai trường hợp 'wrong-subfolder' và 'use'. Ba trường hợp còn lại (offer-restore, collection-mismatch,
// device-mismatch) tạm chỉ lưu thư mục; runBackup sẽ không ghi gì và báo trạng thái. Task 27 thêm hộp thoại cho chúng.
import { appState, appEvents } from '../../app-state.js';
import { parseInfo } from '../../core/backup-format.js';
import { decideFolderAction } from '../../core/backup-policy.js';
import { pickFolder, saveFolder, readText } from '../../data/backup-folder.js';
import { runBackup } from '../../data/backup.js';
import { isAppEmpty } from '../../data/dump.js';
import { getCollection } from '../../data/meta.js';
import { getLocal } from '../../data/local.js';
import { confirmDialog } from './dialog.js';
import { showToast } from './toast.js';

/** Báo kết quả một lần backup bằng thông báo nhỏ. */
export function toastBackupResult(result) {
  if (result.ok) showToast('Đã backup xong.', { kind: 'success' });
  else showToast(result.message, { kind: result.kind === 'no-folder' || result.kind === 'unknown-env' ? 'warning' : 'danger', timeoutMs: 6000 });
}

export async function chooseBackupFolderFlow() {
  const env = appState.env;
  const sub = env?.backupSubfolder;
  if (!sub) {
    showToast('Địa chỉ này không có backup tự động.', { kind: 'warning' });
    return;
  }
  const handle = await pickFolder();
  if (!handle) return; // người dùng bấm Hủy

  let action;
  try {
    const infoText = await readText(handle, env, `${sub}/thong-tin.json`);
    action = decideFolderAction({
      folderName: handle.name,
      info: infoText === null ? null : parseInfo(infoText),
      collectionId: (await getCollection()).collectionId,
      deviceId: await getLocal('deviceId'),
      appIsEmpty: await isAppEmpty(),
    });
  } catch (e) {
    showToast(`Không đọc được thư mục này: ${e?.message ?? e}`, { kind: 'danger', timeoutMs: 6000 });
    return;
  }

  if (action === 'wrong-subfolder') {
    // Không lưu: ghi vào trong ban-that/ hay ban-thu/ sẽ tạo thư mục lồng sai chỗ
    const again = await confirmDialog({
      title: 'Chọn nhầm thư mục',
      message: `Bạn đã chọn thư mục “${handle.name}”. Hãy chọn thư mục cha chứa nó.`,
      confirmLabel: 'Chọn lại',
      cancelLabel: 'Để sau',
    });
    if (again) await chooseBackupFolderFlow();
    return;
  }

  await saveFolder(handle);
  appEvents.dispatchEvent(new CustomEvent('backup-status')); // để màn hình hiện tên thư mục mới ngay
  const result = await runBackup({ reason: 'manual' });
  toastBackupResult(result); // thành công, hoặc lý do dừng (bộ dữ liệu khác, máy khác…)
}

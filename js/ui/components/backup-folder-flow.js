// Chọn thư mục backup (design.md mục 9.7 quy tắc 4, 6, 8 và 11; quyết định 21).
// Năm trường hợp sau khi chọn: wrong-subfolder, use, offer-restore, collection-mismatch, device-mismatch.
//
// Quy tắc đang giữ:
//  - Thư mục của bộ dữ liệu KHÁC không bao giờ bị ghi, trừ khi người dùng chọn "Ghi đè" VÀ gõ đúng "GHI ĐÈ".
//  - "Giành quyền máy chính" chỉ bỏ qua kiểm tra deviceId (cờ claimPending), chỉ đặt sau khi người dùng đồng ý.
//  - "Chọn thư mục khác", "Không", hủy hộp thoại: không lưu gì.
import { appState, appEvents } from '../../app-state.js';
import { decideFolderAction } from '../../core/backup-policy.js';
import { pickFolder, saveFolder, getSavedFolder, folderPermission, requestFolderPermission } from '../../data/backup-folder.js';
import { runBackup, setBackupFlags, readFolderInfo } from '../../data/backup.js';
import { isAppEmpty } from '../../data/dump.js';
import { getCollection } from '../../data/meta.js';
import { getLocal } from '../../data/local.js';
import { confirmDialog, choiceDialog, typedConfirmDialog } from './dialog.js';
import { showToast } from './toast.js';
import { navigate } from '../router.js';
import { formatDateTime } from '../format-date.js';

const RESTORE_SOURCE_KEY = 'flashcard-restore-source'; // màn hình khôi phục đọc khóa này (Task 26)

/** Báo kết quả một lần backup bằng thông báo nhỏ. */
export function toastBackupResult(result) {
  if (result.ok) showToast('Đã backup xong.', { kind: 'success' });
  else showToast(result.message, { kind: result.kind === 'no-folder' || result.kind === 'unknown-env' ? 'warning' : 'danger', timeoutMs: 6000 });
}

function infoSummary(info) {
  if (!info.counts && !info.lastBackupAt) return 'chưa rõ số thẻ và ngày ghi'; // suy ra từ moi-nhat.json mà file đó không ghi
  const cards = info.counts?.cards ?? 0;
  const when = info.lastBackupAt ? `lần cuối ${formatDateTime(info.lastBackupAt)}` : 'chưa rõ ngày ghi';
  return `${cards} thẻ, ${when}`;
}

async function saveAndNotify(handle) {
  await saveFolder(handle);
  appEvents.dispatchEvent(new CustomEvent('backup-status')); // để màn hình hiện tên thư mục mới ngay
}

async function saveAndBackup(handle) {
  await saveAndNotify(handle);
  toastBackupResult(await runBackup({ reason: 'manual' }));
}

async function openRestoreFromFolder(handle) {
  await saveAndNotify(handle);
  sessionStorage.setItem(RESTORE_SOURCE_KEY, 'folder-latest');
  navigate('restore');
}

/** Thư mục chứa backup của bộ dữ liệu khác, app đang có dữ liệu: ba lối đi. */
async function collectionMismatchFlow(handle, info) {
  const choice = await choiceDialog({
    title: 'Thư mục này chứa backup của một bộ dữ liệu khác',
    message: `Backup trong thư mục: ${infoSummary(info)}.`,
    choices: [
      { id: 'restore', label: 'Khôi phục từ backup này' },
      { id: 'other', label: 'Chọn thư mục khác' },
      { id: 'overwrite', label: 'Ghi đè', danger: true },
    ],
  });
  if (choice === 'restore') await openRestoreFromFolder(handle);
  else if (choice === 'other') await chooseBackupFolderFlow();
  else if (choice === 'overwrite') {
    const typed = await typedConfirmDialog({
      title: 'Ghi đè backup trong thư mục này?',
      message: 'Backup của bộ dữ liệu kia sẽ bị thay bằng dữ liệu của máy này. Bản mới nhất của nó được chép sang lich-su/ trước khi ghi đè.',
      phrase: 'GHI ĐÈ',
    });
    if (!typed) return;
    await saveAndNotify(handle); // lưu thư mục xóa mọi quyền ghi đè cũ; quyền mới chỉ cho đúng bộ dữ liệu đang hiện trong hộp thoại
    await setBackupFlags({ overwriteOnce: info.collectionId });
    toastBackupResult(await runBackup({ reason: 'manual' }));
  }
}

/**
 * Dữ liệu đã chuyển sang máy khác: nói rõ trong thư mục có gì rồi cho chọn lấy dữ liệu của máy kia về, hay dùng dữ liệu
 * của máy này (giành quyền máy chính; runBackup chép bản của máy kia sang lich-su/ trước khi thay). Hủy thì không lưu gì.
 */
async function deviceMismatchFlow(handle, info) {
  const choice = await choiceDialog({
    title: 'Dữ liệu đã chuyển sang máy khác',
    message: `Backup trong thư mục: ${infoSummary(info)}. Thẻ mới tạo ở máy kia chưa có trên máy này; muốn lấy về thì chọn “Khôi phục từ backup này”. Nếu dùng dữ liệu của máy này, bản của máy kia được giữ lại trong lich-su/ và máy kia ngừng ghi backup.`,
    choices: [
      { id: 'restore', label: 'Khôi phục từ backup này' },
      { id: 'claim', label: 'Dùng dữ liệu của máy này', danger: true },
    ],
  });
  if (choice === 'restore') await openRestoreFromFolder(handle);
  else if (choice === 'claim') {
    await saveAndNotify(handle);
    await setBackupFlags({ claimPending: true });
    toastBackupResult(await runBackup({ reason: 'manual' }));
  }
}

/** Máy mới, app còn trống, thư mục đã có backup: đề nghị khôi phục. */
async function offerRestoreFlow(handle, info) {
  await saveAndNotify(handle);
  const yes = await confirmDialog({
    title: 'Khôi phục từ backup?',
    message: `Thư mục này đã có backup (${infoSummary(info)}). Khôi phục dữ liệu từ backup này?`,
    confirmLabel: 'Khôi phục',
    cancelLabel: 'Không',
  });
  if (yes) {
    sessionStorage.setItem(RESTORE_SOURCE_KEY, 'folder-latest');
    navigate('restore');
  }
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

  let action, info;
  try {
    const read = await readFolderInfo({ root: handle, env });
    if (!read.ok) {
      showToast(read.message, { kind: 'danger', timeoutMs: 6000 });
      return;
    }
    info = read.info;
    action = decideFolderAction({
      folderName: handle.name,
      info,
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
  if (action === 'offer-restore') return offerRestoreFlow(handle, info);
  if (action === 'collection-mismatch') return collectionMismatchFlow(handle, info);
  if (action === 'device-mismatch') return deviceMismatchFlow(handle, info);
  await saveAndBackup(handle); // 'use'
}

/**
 * Nút "Xử lý…" / "Dùng máy này làm máy chính…" trên dòng trạng thái: cùng các hộp thoại, cho thư mục ĐANG DÙNG.
 * Phải gọi thẳng từ một cú bấm (xin quyền đọc thư mục nếu Edge đã thu hồi).
 */
export async function resolveBackupMismatch(kind) {
  const handle = await getSavedFolder();
  const sub = appState.env?.backupSubfolder;
  if (!handle || !sub) return;
  if (await folderPermission(handle) !== 'granted' && await requestFolderPermission(handle) !== 'granted') {
    showToast('Edge chưa cho phép ghi vào thư mục backup.', { kind: 'warning', timeoutMs: 6000 });
    return;
  }
  const read = await readFolderInfo({ root: handle, env: appState.env });
  if (!read.ok) {
    showToast(read.message, { kind: 'danger', timeoutMs: 6000 });
    return;
  }
  const info = read.info;
  if (!info) {
    // Thư mục đã đổi từ lần báo lỗi (ví dụ file bị xóa): thử backup lại để trạng thái nói đúng tình hình
    toastBackupResult(await runBackup({ reason: 'manual' }));
    return;
  }
  if (kind === 'collection-mismatch') await collectionMismatchFlow(handle, info);
  else await deviceMismatchFlow(handle, info);
}

// Xuất file backup một mình và khôi phục (design.md mục 9.7, quy tắc 9 và 10).
//
// Quy tắc đang giữ:
//  - KIỂM TRA TRƯỚC, GHI SAU: prepareFrom* chỉ đọc, không ghi gì. File hỏng hay sai định dạng thì trả { ok: false, reason }
//    và dữ liệu hiện tại không bị đụng tới.
//  - replaceAllData xóa và ghi lại MỌI kho dữ liệu trong MỘT giao dịch: lỗi ở đâu thì cả giao dịch bị hủy, dữ liệu cũ còn nguyên.
//  - Kho `local` (deviceId, thư mục backup) không bao giờ bị thay; chỉ cờ backup được đặt lại trong cùng giao dịch.
//  - Lớp data không gọi giao diện: đổi giao diện sáng/tối sau khôi phục là việc của màn hình (replaceAllData trả về cài đặt).
import { appState } from '../app-state.js';
import { detectEnvironment } from '../env.js';
import { APP_VERSION } from '../version.js';
import {
  buildBackup, serializeBackup, parseBackupText, validateBackup, summarizeBackup, backupToDump, mediaFilePath,
} from '../core/backup-format.js';
import { canRead } from '../core/backup-policy.js';
import { writeTransaction } from './db.js';
import { getMediaBlob } from './media.js';
import { readDump } from './dump.js';
import { readBlob, readText } from './backup-folder.js';

const CHUNK = 0x8000;

function bytesToBase64(bytes) {
  // Chia khúc: gọi fromCharCode với cả mảng lớn sẽ tràn ngăn xếp.
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

/** File backup một mình: ảnh nằm bên trong (base64). Một ảnh đọc không được thì bỏ qua, không làm hỏng cả file. */
export async function exportBackupText({ env = appState.env ?? detectEnvironment(location) } = {}) {
  const dump = await readDump();
  const mediaData = new Map();
  for (const m of dump.media) {
    try {
      const blob = await getMediaBlob(m.id);
      if (blob) mediaData.set(m.id, bytesToBase64(new Uint8Array(await blob.arrayBuffer())));
    } catch { /* ảnh này không có dữ liệu trong file; validateBackup sẽ cảnh báo lúc khôi phục */ }
  }
  const backup = buildBackup({
    dump, appVersion: APP_VERSION, environment: env.backupSubfolder ?? 'khong-ro',
    exportedAt: new Date().toISOString(), mediaData,
  });
  return serializeBackup(backup);
}

function decodeBase64(text) {
  if (typeof text !== 'string') return null;
  try {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

// Kiểm tra chữ rồi giải ảnh nằm trong file. `loadFileMedia` (chỉ có khi đọc từ thư mục) đọc các ảnh chỉ được nhắc bằng `file`.
async function prepare(text, loadFileMedia) {
  const parsed = parseBackupText(text);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const { backup } = parsed;
  const checked = validateBackup(backup);
  if (!checked.ok) return { ok: false, reason: checked.reason };

  const warnings = [...checked.warnings];
  const mediaBlobs = new Map();
  const fileOnly = [];
  for (const m of backup.media) {
    if (m.dataBase64 !== undefined) {
      const bytes = decodeBase64(m.dataBase64);
      if (bytes === null) return { ok: false, reason: 'Ảnh trong file bị hỏng.' };
      mediaBlobs.set(m.id, new Blob([bytes], { type: m.mime }));
    } else if (m.file !== undefined) {
      fileOnly.push(m);
    } // không có cả hai: validateBackup đã cảnh báo, không đếm lại
  }

  if (fileOnly.length > 0) {
    if (loadFileMedia) {
      let missing = 0;
      for (const m of fileOnly) {
        const blob = await loadFileMedia(m);
        if (blob) mediaBlobs.set(m.id, blob);
        else missing++;
      }
      if (missing) warnings.push(`${missing} ảnh không tìm thấy trong thư mục anh/; thẻ sẽ hiện [thiếu ảnh].`);
    } else {
      warnings.push(`${fileOnly.length} ảnh không có trong file; thẻ sẽ hiện [thiếu ảnh]. Hãy khôi phục từ thư mục backup để có đủ ảnh.`);
    }
  }
  return { ok: true, backup, summary: summarizeBackup(backup), warnings, mediaBlobs };
}

export function prepareFromText(text) {
  return prepare(text, null);
}

/** `relPath` như 'ban-thu/moi-nhat.json' hoặc 'ban-that/lich-su/2026-12-10.json'. Chỉ đọc, không ghi gì. */
export async function prepareFromFolder({ root, env, relPath }) {
  const sub = String(relPath).split('/')[0];
  if (!canRead(env, sub)) return { ok: false, reason: `Bản app này không được đọc thư mục ${sub}/.` };
  let text;
  try {
    text = await readText(root, env, relPath);
  } catch (e) {
    return { ok: false, reason: `Không đọc được file backup: ${e?.message || e?.name || 'lỗi không rõ'}` };
  }
  if (text === null) return { ok: false, reason: 'Không tìm thấy file backup này trong thư mục.' };
  return prepare(text, async (m) => {
    try {
      const file = await readBlob(root, env, `${sub}/${mediaFilePath(m)}`);
      // File 0 byte là lần ghi bị ngắt, coi như không có
      return file && file.size > 0 ? new Blob([file], { type: m.mime }) : null;
    } catch {
      return null;
    }
  });
}

/**
 * Thay TOÀN BỘ dữ liệu bằng bản backup đã qua prepareFrom*. Trả về cài đặt đã khôi phục để màn hình áp dụng giao diện.
 * Một giao dịch duy nhất: dùng `add` (không phải `put`) vì kho đã được xóa sạch, trùng khóa là lỗi thật.
 */
export async function replaceAllData({ backup, mediaBlobs }) {
  const dump = backupToDump(backup); // tính xong trước khi mở giao dịch
  await writeTransaction(['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media'], async (tx) => {
    for (const name of ['decks', 'notes', 'cards', 'reviewLogs', 'media']) await tx.objectStore(name).clear();
    const meta = tx.objectStore('meta');
    await meta.put(dump.collection, 'collection');
    await meta.put(dump.settings, 'settings');
    for (const name of ['decks', 'notes', 'cards', 'reviewLogs']) {
      const store = tx.objectStore(name);
      for (const record of dump[name]) await store.add(record);
    }
    const media = tx.objectStore('media');
    for (const m of dump.media) {
      const blob = mediaBlobs.get(m.id);
      if (blob) await media.add({ ...m, blob }); // ảnh không có dữ liệu thì bỏ qua: thẻ hiện [thiếu ảnh]
    }
    // Máy này thành máy chính của bản backup (quy tắc 10). Ghi cùng giao dịch: dữ liệu và cờ cùng lưu hoặc cùng hủy.
    const local = tx.objectStore('local');
    const state = (await local.get('backupState')) ?? {};
    await local.put({ ...state, dirty: true, claimPending: true, overwriteOnce: false, lastError: null }, 'backupState');
  });
  return dump.settings;
}

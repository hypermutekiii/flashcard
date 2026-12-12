// Backup tự động vào thư mục Google Drive (design.md mục 9.7). Đây là chỗ điều phối; quy tắc nằm ở core/backup-policy.js,
// định dạng file ở core/backup-format.js, việc đọc ghi file ở backup-folder.js.
//
// Quy tắc đang giữ:
//  - Mỗi lúc chỉ MỘT lần backup chạy. Gọi thêm lúc đang chạy thì chờ, rồi chạy đúng một lần nữa (gộp mọi lời gọi chờ).
//  - Gặp bộ dữ liệu khác hay máy chính khác thì dừng TRƯỚC khi ghi bất cứ gì.
//  - Được phép thay moi-nhat.json mà máy này không chắc là do mình ghi: chép nguyên văn nó sang lich-su/truoc-ghi-de-… trước.
//  - Lỗi không bao giờ động tới file đã có và không tắt cờ "chưa backup".
//  - Cờ "chưa backup" chỉ tắt khi không có thay đổi nào xảy ra trong lúc backup (dirtyAfterBackup).
//  - Backup không bao giờ tải lại trang hay đụng tới phiên ôn.
import { appState, appEvents } from '../app-state.js';
import { detectEnvironment } from '../env.js';
import { APP_VERSION } from '../version.js';
import { buildBackup, serializeBackup, buildInfo, parseInfo, parseBackupText, mediaFilePath } from '../core/backup-format.js';
import { checkInfo, dailyFileName, beforeOverwriteFileName, uniqueFileName, planHistoryPrune,
  needsBackupOnOpen, dirtyAfterBackup } from '../core/backup-policy.js';
import { getDb } from './db.js';
import { getLocal } from './local.js';
import { getChangeSeq } from './changes.js';
import { getCollection } from './meta.js';
import { getMediaBlob } from './media.js';
import { readDump } from './dump.js';
import { getSavedFolder, folderPermission, writeText, writeBlob, removeFile, readText, listNames, classifyFsError } from './backup-folder.js';

const DEBOUNCE_MS = 2 * 60 * 1000; // quy tắc 1: 2 phút sau lần thay đổi cuối cùng
const EMPTY_STATE = { dirty: false, lastSuccessAt: null, lastError: null, claimPending: false, overwriteOnce: false };

// ---------- Trạng thái backup (kho local) ----------
export async function getBackupState() {
  return { ...EMPTY_STATE, ...(await getLocal('backupState')) };
}

// Đọc rồi ghi trong CÙNG một giao dịch. `fn(trạng thái hiện tại)` trả về trạng thái mới.
// Không dùng writeTransaction: ghi trạng thái backup không phải "dữ liệu đổi" (không bật cờ, không báo data-changed).
async function updateBackupState(fn) {
  const tx = getDb().transaction('local', 'readwrite');
  const store = tx.objectStore('local');
  const current = { ...EMPTY_STATE, ...(await store.get('backupState')) };
  await store.put(fn(current), 'backupState');
  await tx.done;
}

export function setBackupFlags(partial) {
  return updateBackupState((current) => ({ ...current, ...partial }));
}

// ---------- Ghi ảnh và bản backup ----------
// Ảnh chỉ ghi khi chưa có file cùng tên; không bao giờ ghi đè hay xóa trong anh/ (quy tắc 3).
// Ngoại lệ duy nhất: file 0 byte là lần ghi trước bị ngắt (ảnh thật không bao giờ 0 byte), coi như chưa có.
async function writeMissingImages(root, env, dump) {
  const sub = env.backupSubfolder;
  const existing = new Set(await listNames(root, env, `${sub}/anh`, { skipEmpty: true }));
  for (const media of dump.media) {
    const path = mediaFilePath(media); // 'anh/<id>.webp'
    if (existing.has(path.slice('anh/'.length))) continue;
    const blob = await getMediaBlob(media.id);
    if (blob) await writeBlob(root, env, `${sub}/${path}`, blob);
  }
}

function buildBackupText(dump, env, now) {
  const backup = buildBackup({ dump, appVersion: APP_VERSION, environment: env.backupSubfolder, exportedAt: now.toISOString() });
  return { backup, text: serializeBackup(backup) };
}

/** Ghi các ảnh còn thiếu vào <sub>/anh/, rồi ghi bản đầy đủ (chế độ thư mục) vào `relPath`. Task 26 dùng cho truoc-khoi-phuc-…. */
export async function writeSnapshot({ root, env, relPath }) {
  const dump = await readDump();
  await writeMissingImages(root, env, dump);
  await writeText(root, env, relPath, buildBackupText(dump, env, new Date()).text);
}

/**
 * Thông tin hiệu lực của thư mục backup, dùng chung cho runBackup và các hộp thoại chọn thư mục (để mã bộ dữ liệu
 * người dùng đồng ý ghi đè đúng là mã runBackup sẽ đối chiếu). Đọc `<sub>/thong-tin.json`; KHÔNG CÓ, rỗng hay hỏng thì
 * hỏi moi-nhat.json xem thư mục thuộc bộ dữ liệu nào (design 9.7 quy tắc 4).
 *  - `info`: null là thư mục mới (hoặc moi-nhat.json đọc không được và người dùng đã xóa thong-tin.json theo lời báo).
 *  - `derived: true`: `info` suy ra từ moi-nhat.json, nên KHÔNG RÕ máy nào ghi. `deviceId` trong đó chỉ là giá trị của
 *    máy này để qua bước đối chiếu bộ dữ liệu, không phải bằng chứng; runBackup dựa vào cờ này để giữ bản sao.
 * @returns {Promise<{ok:true, info:object|null, derived:boolean} | {ok:false, kind:string, message:string}>}
 */
export async function readFolderInfo({ root, env }) {
  const sub = env.backupSubfolder;
  const infoText = await readText(root, env, `${sub}/thong-tin.json`);
  let info = infoText === null ? null : parseInfo(infoText);
  let derived = false;
  if (info === null) {
    // Không có thong-tin.json chưa chắc là thư mục mới: có thể Drive chưa đồng bộ xong, file bị xóa, hay lần backup đầu
    // bị ngắt (thứ tự ghi là ảnh → moi-nhat → ngày → thong-tin). Không đoán bừa: moi-nhat.json nói thư mục của bộ nào.
    const latestText = await readText(root, env, `${sub}/moi-nhat.json`);
    if (latestText !== null && latestText.trim() !== '') {
      const parsed = parseBackupText(latestText);
      const other = parsed.ok ? parsed.backup?.collectionId : null;
      if (typeof other !== 'string' || other === '') {
        // Người dùng đã xóa thong-tin.json theo lời báo dưới đây: cho ghi; runBackup chép file hỏng sang lich-su/ trước
        if (infoText === null) return { ok: true, info: null, derived };
        return { ok: false, kind: 'error', message: 'File thong-tin.json trong thư mục backup bị hỏng. Hãy xóa file đó rồi bấm “Backup ngay”.' };
      }
      derived = true;
      info = {
        collectionId: other, deviceId: await getLocal('deviceId'),
        lastBackupAt: parsed.backup.exportedAt, counts: parsed.backup.counts, // cho hộp thoại ghi rõ trong thư mục có gì
      };
    } // không có hoặc rỗng: thư mục mới (info = null)
  }
  return { ok: true, info, derived };
}

// ---------- Một lần backup ----------
const FAIL_TEXT = {
  'collection-mismatch': 'Thư mục backup đang chứa dữ liệu của một bộ dữ liệu khác.',
  'device-mismatch': 'Dữ liệu đã chuyển sang máy khác.',
  permission: 'Edge chưa cho phép ghi vào thư mục backup.',
  'not-found': 'Không tìm thấy thư mục backup.',
};

// Kết quả ok:false. 'unknown-env' và 'no-folder' không phải lỗi của lần ghi nên không vào lastError (bước 9).
async function failure(kind, message) {
  if (kind !== 'unknown-env' && kind !== 'no-folder') {
    try {
      await updateBackupState((s) => ({ ...s, lastError: { kind, message, at: new Date().toISOString() } }));
    } catch { /* DB đã đóng: không che lỗi gốc */ }
  }
  return { ok: false, kind, message };
}

async function attempt({ root, env, afterDump }) {
  const sub = env.backupSubfolder;
  // Bước 1
  if (sub === null || sub === undefined) return failure('unknown-env', 'Địa chỉ này không có backup tự động.');
  root = root ?? await getSavedFolder();
  if (!root) return failure('no-folder', 'Chưa chọn thư mục backup.');
  if (await folderPermission(root) !== 'granted') return failure('permission', FAIL_TEXT.permission);

  // Bước 2: đối chiếu thong-tin.json; khác 'write' thì dừng, chưa ghi gì
  const state = await getBackupState();
  const collectionId = (await getCollection()).collectionId;
  const deviceId = await getLocal('deviceId');
  const read = await readFolderInfo({ root, env });
  if (!read.ok) return failure(read.kind, read.message);
  const info = read.info;
  const verdict = checkInfo({ info, collectionId, deviceId, claimPending: state.claimPending, overwriteOnce: state.overwriteOnce });
  if (verdict !== 'write') return failure(verdict, FAIL_TEXT[verdict]);

  // Bước 3: số đếm thay đổi lấy TRƯỚC khi đọc dữ liệu; thay đổi sau đó chưa nằm trong bản này
  const seq = getChangeSeq();
  const dump = await readDump();
  await afterDump?.(); // chỉ để test chèn thay đổi vào đúng khoảng này

  const now = new Date();
  const { backup, text } = buildBackupText(dump, env, now);

  // Bước 4
  await writeMissingImages(root, env, dump);

  // Bước 5: không bao giờ thay moi-nhat.json của nơi khác mà không giữ lại (design 9.7 quy tắc 4). Chỉ khi thong-tin.json
  // ghi đúng bộ dữ liệu này VÀ đúng máy này mới ghi thẳng; mọi đường khác tới được đây (giành quyền máy chính, sau khi
  // khôi phục, gõ GHI ĐÈ, không rõ máy nào ghi) đều chép nguyên văn bản cũ trước. Chép lỗi thì dừng, bản cũ còn nguyên.
  const mine = info !== null && !read.derived && info.collectionId === collectionId && info.deviceId === deviceId;
  if (!mine) {
    const old = await readText(root, env, `${sub}/moi-nhat.json`);
    if (old !== null && old.trim() !== '') {
      // Tên không bao giờ trùng file truoc-… có sẵn
      const name = uniqueFileName(beforeOverwriteFileName(now), await listNames(root, env, `${sub}/lich-su`));
      await writeText(root, env, `${sub}/${name}`, old);
    }
  }

  // Bước 6: moi-nhat.json, file lịch sử đầu tiên của ngày, rồi dọn lịch sử cũ
  await writeText(root, env, `${sub}/moi-nhat.json`, text);
  const historyNames = await listNames(root, env, `${sub}/lich-su`);
  const dayName = dailyFileName(now).slice('lich-su/'.length);
  // File ngày 0 byte (lần ghi trước bị ngắt) coi như chưa có
  if (!(await listNames(root, env, `${sub}/lich-su`, { skipEmpty: true })).includes(dayName)) {
    await writeText(root, env, `${sub}/${dailyFileName(now)}`, text);
    if (!historyNames.includes(dayName)) historyNames.push(dayName);
  }
  for (const name of planHistoryPrune(historyNames)) await removeFile(root, env, `${sub}/lich-su/${name}`);

  // Bước 7
  const nowIso = now.toISOString();
  const infoOut = buildInfo({ collectionId, deviceId, environment: sub, appVersion: APP_VERSION, lastBackupAt: nowIso, counts: backup.counts });
  await writeText(root, env, `${sub}/thong-tin.json`, JSON.stringify(infoOut, null, 2) + '\n');

  // Bước 8: so số đếm TRONG giao dịch, sau khi đã đọc trạng thái (xem ghi chú ở dirtyAfterBackup)
  await updateBackupState((s) => ({
    ...s,
    lastSuccessAt: nowIso,
    lastError: null,
    claimPending: false,
    overwriteOnce: false,
    dirty: dirtyAfterBackup({ seqAtStart: seq, seqNow: getChangeSeq() }),
  }));
  return { ok: true, at: nowIso };
}

async function execute(options) {
  const { reason, root = null, env = appState.env ?? detectEnvironment(location), afterDump } = options;
  let result;
  try {
    result = await attempt({ root, env, afterDump });
  } catch (e) {
    const kind = classifyFsError(e);
    result = await failure(kind, FAIL_TEXT[kind] ?? (e?.message || 'Lỗi không rõ khi ghi backup.'));
  }
  // Bước 10 (phần phát tin)
  appEvents.dispatchEvent(new CustomEvent('backup-status', { detail: { reason, result } }));
  return result;
}

// Bước 10: một lần chạy, một lần chờ. Mọi lời gọi trong lúc đang chạy dùng chung MỘT lần chạy tiếp theo.
let current = null;
let queued = null;

function start(options) {
  const run = execute(options).finally(() => { if (current === run) current = null; });
  current = run;
  return run;
}

/**
 * `root` và `env` chỉ truyền khi chạy test; `afterDump` cũng chỉ dành cho test.
 * @returns {Promise<{ok:true, at:string} | {ok:false, kind:string, message:string}>}
 */
export function runBackup(options = {}) {
  if (queued !== null) return queued;
  if (current === null) return start(options);
  const next = () => { queued = null; return start(options); };
  queued = current.then(next, next); // lần trước ném lỗi thì lần chờ vẫn phải chạy, không thì mọi backup sau đó kẹt luôn
  return queued;
}

// ---------- Khi nào backup (quy tắc 1) ----------
let schedulerStarted = false;

export function startBackupScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;
  const fire = (reason) => { runBackup({ reason }).catch((e) => console.error('Backup lỗi:', e)); };

  // 2 phút sau lần thay đổi cuối. Luôn bật, kể cả lúc đang ôn: hoàn tác ở màn tóm tắt cũng ghi dữ liệu.
  let timer = null;
  appEvents.addEventListener('data-changed', () => {
    clearTimeout(timer);
    timer = setTimeout(() => fire('debounce'), DEBOUNCE_MS);
  });
  appEvents.addEventListener('review-ended', () => fire('review-ended'));
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'hidden') return;
    if ((await getBackupState()).dirty) fire('hidden');
  });

  // Lúc mở app
  getBackupState().then((s) => {
    if (needsBackupOnOpen({ dirty: s.dirty, lastSuccessAt: s.lastSuccessAt, now: new Date() })) fire('open');
  }).catch((e) => console.error('Backup lỗi:', e));
}

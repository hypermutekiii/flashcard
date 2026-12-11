// Quy tắc backup (design.md mục 9.7). Logic thuần: không DOM, không IndexedDB, không File System API.
// Phần ghi file thật nằm ở nơi khác, nhưng mọi lệnh ghi đều phải đi qua assertCanWrite.

const ENV_SUBFOLDERS = ['ban-that', 'ban-thu'];
const DAY_FILE = /^(\d{4})-(\d{2})-(\d{2})\.json$/;
const KEEP_RECENT_DAYS = 30;       // quy tắc 2: giữ 30 file ngày gần nhất
const DAY_MS = 86400000;
const OPEN_BACKUP_MAX_AGE_MS = DAY_MS;      // quy tắc 1: quá 24 giờ thì backup lúc mở app
const DANGER_AGE_MS = 7 * DAY_MS;           // quy tắc 7: quá 7 ngày thì báo đỏ

/**
 * Mọi lệnh ghi vào thư mục backup PHẢI gọi hàm này trước. Bản thử không bao giờ được ghi vào ban-that/ (CLAUDE.md).
 * `relPath` tính từ thư mục người dùng chọn, ví dụ 'ban-thu/moi-nhat.json'.
 * Phần đầu đường dẫn phải bằng ĐÚNG `env.backupSubfolder`, phân biệt hoa thường: không đoán, không sửa giúp.
 */
export function assertCanWrite(env, relPath) {
  if (env.backupSubfolder === null || env.backupSubfolder === undefined) {
    throw new Error('Môi trường không rõ: không ghi backup.');
  }
  if (typeof relPath !== 'string' || relPath === '' || relPath.startsWith('/') || relPath.includes('\\')) {
    throw new Error('Đường dẫn backup không hợp lệ.');
  }
  const parts = relPath.split('/');
  // '.', '..' và phần rỗng ('a//b', 'a/') đều bị từ chối để không ai lách ra khỏi thư mục con của mình.
  if (parts.some((p) => p === '' || p === '.' || p === '..')) {
    throw new Error('Đường dẫn backup không hợp lệ.');
  }
  if (parts[0] !== env.backupSubfolder) {
    const from = env.kind === 'real' ? 'bản thật' : 'bản thử';
    throw new Error(`Không được ghi vào ${parts[0]}/ từ ${from}.`);
  }
}

/** Bản thử đọc được ban-thu và ban-that (để thử khôi phục); bản thật chỉ đọc ban-that; môi trường không rõ không đọc gì. */
export function canRead(env, subfolder) {
  if (env.backupSubfolder === null || env.backupSubfolder === undefined) return false;
  if (subfolder === env.backupSubfolder) return true;
  return env.kind === 'test' && subfolder === 'ban-that';
}

/**
 * Đối chiếu `thong-tin.json` hiện có với app này (quy tắc 4).
 * `claimPending` chỉ giành quyền máy chính trong CÙNG bộ dữ liệu; không bao giờ cho ghi đè bộ dữ liệu khác.
 * `overwriteOnce` là mã bộ dữ liệu mà người dùng đã đồng ý ghi đè (hoặc false): chỉ đúng bộ dữ liệu đó mới được ghi đè.
 */
export function checkInfo({ info, collectionId, deviceId, claimPending = false, overwriteOnce = false }) {
  if (info === null || info === undefined) return 'write';
  if (info.collectionId !== collectionId) return overwriteOnce === info.collectionId ? 'write' : 'collection-mismatch';
  if (info.deviceId !== deviceId) return claimPending ? 'write' : 'device-mismatch';
  return 'write';
}

export function isEnvSubfolderName(name) {
  return ENV_SUBFOLDERS.includes(String(name).toLowerCase());
}

/** Quyết định khi người dùng chọn một thư mục backup (quy tắc 6 và 11). */
export function decideFolderAction({ folderName, info, collectionId, deviceId, appIsEmpty }) {
  if (isEnvSubfolderName(folderName)) return 'wrong-subfolder';
  if (info === null || info === undefined) return 'use';
  if (info.collectionId !== collectionId) return appIsEmpty ? 'offer-restore' : 'collection-mismatch';
  if (info.deviceId !== deviceId) return 'device-mismatch';
  return 'use';
}

// ---- Tên file (theo giờ máy, không phải UTC) ----

const p2 = (n) => String(n).padStart(2, '0');
const dateStr = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dateTimeStr = (d) => `${dateStr(d)}-${p2(d.getHours())}${p2(d.getMinutes())}`;

export const dailyFileName = (now) => `lich-su/${dateStr(now)}.json`;
export const beforeRestoreFileName = (now) => `lich-su/truoc-khoi-phuc-${dateTimeStr(now)}.json`;
export const beforeOverwriteFileName = (now) => `lich-su/truoc-ghi-de-${dateTimeStr(now)}.json`;
export const exportFileName = (now) => `flashcard-backup-${dateTimeStr(now)}.json`;

/**
 * File `truoc-…` giữ mãi và KHÔNG BAO GIỜ bị ghi chồng (quy tắc 2): nếu tên đã có trong thư mục
 * thì thêm -2, -3… trước `.json`. `existingNames` là tên file trần trong cùng thư mục. So khớp đúng từng chữ.
 */
export function uniqueFileName(relPath, existingNames) {
  const taken = new Set(existingNames);
  const slash = relPath.lastIndexOf('/');
  const dir = relPath.slice(0, slash + 1);
  const name = relPath.slice(slash + 1);
  if (!taken.has(name)) return relPath;
  const stem = name.endsWith('.json') ? name.slice(0, -'.json'.length) : name;
  const ext = name.endsWith('.json') ? '.json' : '';
  for (let n = 2; ; n++) {
    const candidate = `${stem}-${n}${ext}`;
    if (!taken.has(candidate)) return dir + candidate;
  }
}

/**
 * Các file cần xóa trong `lich-su/` (quy tắc 2). Chỉ xét tên dạng YYYY-MM-DD.json.
 * Giữ 30 file mới nhất + file sớm nhất của mỗi tháng. File `truoc-*` và tên lạ không bao giờ bị trả về.
 */
export function planHistoryPrune(fileNames) {
  const days = fileNames.filter((n) => DAY_FILE.test(n)).sort(); // YYYY-MM-DD nên xếp chữ cũng là xếp ngày
  const keep = new Set(days.slice(-KEEP_RECENT_DAYS));
  const seenMonths = new Set();
  for (const n of days) {
    const month = n.slice(0, 7);
    if (!seenMonths.has(month)) {
      seenMonths.add(month);
      keep.add(n);
    }
  }
  return days.filter((n) => !keep.has(n));
}

// ---- Khi nào backup, và trạng thái hiện cho người dùng ----

/**
 * Sau một lần backup thành công, cờ "chưa backup" có còn bật không? Còn, nếu có thay đổi trong lúc backup:
 * bản vừa ghi được đọc từ DB lúc đầu nên chưa chứa thay đổi đó. `seq` là số đếm thay đổi (data/changes.js).
 */
export function dirtyAfterBackup({ seqAtStart, seqNow }) {
  return seqNow !== seqAtStart;
}

export function needsBackupOnOpen({ dirty, lastSuccessAt, now }) {
  if (dirty) return true;
  if (!lastSuccessAt) return true;
  return now.getTime() - new Date(lastSuccessAt).getTime() > OPEN_BACKUP_MAX_AGE_MS;
}

/** Cách nói "bao lâu trước", làm tròn xuống. */
export function formatAgo(iso, now) {
  const ms = now.getTime() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return 'vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

function problemText({ hasFolder, permission, lastError }) {
  if (!hasFolder) return 'Chưa chọn thư mục backup';
  if (permission !== 'granted') return 'Cần cấp lại quyền ghi thư mục backup';
  if (lastError) {
    if (lastError.kind === 'not-found') return 'Không tìm thấy thư mục backup';
    if (lastError.kind === 'collection-mismatch') return 'Thư mục backup đang chứa dữ liệu khác';
    if (lastError.kind === 'device-mismatch') return 'Dữ liệu đã chuyển sang máy khác';
    return `Backup lỗi: ${lastError.message}`;
  }
  return null;
}

/** Trạng thái trên màn hình chính (quy tắc 7). Đỏ: chưa có thư mục, chưa backup lần nào, hoặc quá 7 ngày. */
export function backupStatus({ env, hasFolder, permission, lastSuccessAt, lastError, now }) {
  if (env.backupSubfolder === null || env.backupSubfolder === undefined) {
    return { level: 'warning', text: 'Không backup tự động ở địa chỉ này' };
  }
  const problem = problemText({ hasFolder, permission, lastError });
  const ago = lastSuccessAt ? formatAgo(lastSuccessAt, now) : null;
  let text;
  if (problem) text = ago ? `${problem} · lần cuối ${ago}` : problem;
  else text = ago ? `Backup: ${ago}` : 'Chưa backup lần nào';

  const tooOld = lastSuccessAt && now.getTime() - new Date(lastSuccessAt).getTime() > DANGER_AGE_MS;
  const level = (!hasFolder || !lastSuccessAt || tooOld) ? 'danger' : (problem ? 'warning' : 'ok');
  return { level, text };
}

// ---- Sắp xếp danh sách lịch sử để chọn khôi phục ----
const HISTORY_DAY = /^(\d{4}-\d{2}-\d{2})\.json$/;
const HISTORY_BEFORE = /^truoc-[a-z]+(?:-[a-z]+)*-(\d{4}-\d{2}-\d{2})-(\d{4})(?:-(\d+))?\.json$/;

function historyKey(name) {
  let m = HISTORY_DAY.exec(name);
  if (m) return { date: m[1], time: '0000', n: 1 };
  m = HISTORY_BEFORE.exec(name);
  if (m) return { date: m[1], time: m[2], n: m[3] ? Number(m[3]) : 1 };
  return null;
}

/**
 * Mới nhất trước: theo ngày, rồi giờ phút (file ngày tính 0000), rồi hậu tố -N (không có = 1); hòa thì tên giảm dần.
 * Tên không nhận ra (kể cả truoc-nang-cap-v1-… không có giờ phút) đứng sau cùng, theo tên tăng dần.
 * Trả về mảng mới, không sửa mảng vào.
 */
export function sortHistoryNames(names) {
  const known = [];
  const unknown = [];
  for (const name of names) {
    const key = historyKey(name);
    if (key) known.push({ name, key }); else unknown.push(name);
  }
  known.sort((a, b) => (
    (a.key.date < b.key.date ? 1 : a.key.date > b.key.date ? -1 : 0)
    || (a.key.time < b.key.time ? 1 : a.key.time > b.key.time ? -1 : 0)
    || b.key.n - a.key.n
    || (a.name < b.name ? 1 : a.name > b.name ? -1 : 0)
  ));
  return [...known.map((k) => k.name), ...unknown.sort()];
}

// Đọc và ghi thư mục backup (File System Access API). Mọi đường dẫn `relPath` tính từ thư mục người dùng chọn,
// ví dụ 'ban-thu/anh/<id>.webp'. Chỉ cắt đường dẫn theo '/', không đổi hoa thường, không chuẩn hóa.
//
// Quy tắc đang giữ:
//  - Mọi lệnh GHI gọi assertCanWrite(env, relPath) ở dòng đầu tiên, trước khi đụng tới bất kỳ handle nào:
//    bản thử không bao giờ ghi vào ban-that/ (CLAUDE.md).
//  - App chỉ xóa file trong <thư mục môi trường>/lich-su/; không bao giờ xóa hay ghi đè trong anh/ (design 9.7 quy tắc 3).
//  - createWritable() ghi ra file tạm rồi mới thay file cũ khi close(): chỉ NGUYÊN TỬ khi thay một file đã có.
//    File MỚI thì được tạo rỗng ngay từ đầu, nên ghi hỏng hay trang bị tắt giữa chừng có thể để lại file 0 byte.
//    Vì vậy file 0 byte được coi là CHƯA CÓ (ảnh trong anh/, file lịch sử của ngày, thong-tin.json): xem backup.js.
import { assertCanWrite, canRead } from '../core/backup-policy.js';
import { getDb } from './db.js';
import { getLocal } from './local.js';

const FOLDER_KEY = 'backupFolder';

// ---------- Chọn và nhớ thư mục ----------
export async function pickFolder() {
  try {
    return await showDirectoryPicker({ id: 'flashcard-backup', mode: 'readwrite' });
  } catch (e) {
    if (e?.name === 'AbortError') return null; // người dùng bấm Hủy
    throw e;
  }
}

export async function getSavedFolder() {
  return (await getLocal(FOLDER_KEY)) ?? null;
}

// Chọn hay đổi thư mục thì quyền ghi đè (đã gắn với bộ dữ liệu trong thư mục cũ) mất ngay (design.md quyết định 20).
// Lưu thư mục và xóa quyền trong CÙNG một giao dịch (đọc-rồi-ghi trạng thái backup, giữ nguyên các cờ khác).
export async function saveFolder(handle) {
  const tx = getDb().transaction('local', 'readwrite');
  const store = tx.objectStore('local');
  const state = await store.get('backupState');
  if (state) await store.put({ ...state, overwriteOnce: false }, 'backupState');
  await store.put(handle, FOLDER_KEY);
  await tx.done;
}

// ---------- Quyền ----------
export async function folderPermission(handle) {
  if (typeof handle.queryPermission !== 'function') return 'granted'; // thư mục OPFS (trong test) không cần hỏi
  return handle.queryPermission({ mode: 'readwrite' });
}

/** Phải gọi trong lúc xử lý một cú bấm của người dùng, nếu không Edge từ chối. */
export async function requestFolderPermission(handle) {
  if (typeof handle.requestPermission !== 'function') return 'granted';
  return handle.requestPermission({ mode: 'readwrite' });
}

export function classifyFsError(err) {
  if (err?.name === 'NotFoundError') return 'not-found';
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') return 'permission';
  return 'error';
}

// ---------- Đường dẫn ----------
function splitPath(relPath) {
  return relPath.split('/');
}

function assertReadable(env, relPath) {
  const parts = typeof relPath === 'string' ? splitPath(relPath) : [''];
  if (parts.some((p) => p === '' || p === '.' || p === '..')) {
    throw new Error('Đường dẫn backup không hợp lệ.');
  }
  if (!canRead(env, parts[0])) throw new Error(`Không được đọc ${parts[0]}/ từ ${env.kind === 'real' ? 'bản thật' : 'bản thử'}.`);
  return parts;
}

async function walkDir(root, names, create) {
  let dir = root;
  for (const name of names) dir = await dir.getDirectoryHandle(name, { create });
  return dir;
}

// Thư mục đã chọn bị xóa (hoặc Drive chưa chạy) thì mọi thao tác ném NotFoundError, giống hệt khi chỉ thiếu một
// thư mục con. Để phân biệt: khi tra cứu thấy "không có", thử liệt kê chính thư mục gốc. Gốc còn thì "không có" là thật
// (trả null / []); gốc mất thì ném lại NotFoundError để backup báo 'not-found' thay vì tưởng thư mục còn trống.
async function assertRootAlive(root) {
  for await (const _name of root.keys()) break; // eslint-disable-line no-unused-vars
}

async function lookupDir(root, names) {
  try {
    return await walkDir(root, names, false);
  } catch (e) {
    if (e?.name !== 'NotFoundError') throw e;
    await assertRootAlive(root);
    return null;
  }
}

async function lookupFile(root, parts) {
  const dir = await lookupDir(root, parts.slice(0, -1));
  if (dir === null) return null;
  try {
    return await (await dir.getFileHandle(parts.at(-1))).getFile();
  } catch (e) {
    if (e?.name !== 'NotFoundError') throw e;
    await assertRootAlive(root);
    return null;
  }
}

// ---------- Ghi ----------
async function writeData(root, relPath, data) {
  const parts = splitPath(relPath);
  const dir = await walkDir(root, parts.slice(0, -1), true); // tạo thư mục con nếu thiếu
  const handle = await dir.getFileHandle(parts.at(-1), { create: true });
  const writable = await handle.createWritable();
  try {
    await writable.write(data);
    await writable.close();
  } catch (e) {
    try { await writable.abort(); } catch { /* đã hủy */ }
    throw e;
  }
}

export async function writeText(root, env, relPath, text) {
  assertCanWrite(env, relPath);
  await writeData(root, relPath, text);
}

export async function writeBlob(root, env, relPath, blob) {
  assertCanWrite(env, relPath);
  await writeData(root, relPath, blob);
}

/** Chỉ xóa file nằm ngay trong <thư mục môi trường>/lich-su/. Mọi nơi khác (nhất là anh/) bị từ chối. */
export async function removeFile(root, env, relPath) {
  assertCanWrite(env, relPath);
  const parts = splitPath(relPath);
  if (parts.length !== 3 || parts[1] !== 'lich-su') {
    throw new Error('App chỉ được xóa file trong lich-su/.');
  }
  const dir = await walkDir(root, parts.slice(0, 2), false);
  await dir.removeEntry(parts[2]);
}

// ---------- Đọc ----------
export async function readText(root, env, relPath) {
  const file = await lookupFile(root, assertReadable(env, relPath));
  return file === null ? null : file.text();
}

export async function readBlob(root, env, relPath) {
  return lookupFile(root, assertReadable(env, relPath));
}

/** Tên các file (không tính thư mục con) trong `relDir`; thư mục chưa có thì []. `skipEmpty`: bỏ qua file 0 byte (coi như chưa có). */
export async function listNames(root, env, relDir, { skipEmpty = false } = {}) {
  const dir = await lookupDir(root, assertReadable(env, relDir));
  if (dir === null) return [];
  const names = [];
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind !== 'file') continue;
    if (skipEmpty && (await handle.getFile()).size === 0) continue;
    names.push(name);
  }
  return names.sort();
}

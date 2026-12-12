// Mở và giữ kết nối IndexedDB. Đây là chỗ DUY NHẤT mở DB; các file khác trong js/data/ dùng getDb().
import { openDB } from '../../lib/idb/idb.js';
import { DB_NAME, SCHEMA_VERSION, normalizeSettings } from '../core/schema.js';
import { MIGRATIONS } from '../core/migrations.js';
import { markChanged } from './changes.js';

export class DatabaseNewerError extends Error {
  constructor() {
    super('Dữ liệu trên máy này do bản app mới hơn tạo ra. Hãy đóng mọi cửa sổ app rồi mở lại.');
    this.name = 'DatabaseNewerError';
  }
}

let db = null;

export function getDb() {
  if (!db) throw new Error('Cơ sở dữ liệu chưa được mở.');
  return db;
}

export function closeDatabase() {
  if (db) { db.close(); db = null; }
}

// Tạo kho theo MIGRATIONS (chỉ các bước mới hơn bản đang có). DB mới thì ghi luôn dữ liệu khởi tạo
// trong CÙNG giao dịch nâng cấp, để không bao giờ có DB nửa vời.
function upgrade(database, oldVersion, _newVersion, tx) {
  for (const m of MIGRATIONS) {
    if (m.version <= oldVersion) continue;
    for (const s of m.createStores) {
      const store = database.createObjectStore(s.name, s.keyPath ? { keyPath: s.keyPath } : undefined);
      for (const [name, keyPath, options] of s.indexes ?? []) store.createIndex(name, keyPath, options);
    }
  }
  if (oldVersion === 0) {
    const nowIso = new Date().toISOString();
    tx.objectStore('meta').put({ collectionId: crypto.randomUUID(), createdAt: nowIso }, 'collection');
    tx.objectStore('meta').put(normalizeSettings(), 'settings');
    tx.objectStore('local').put(crypto.randomUUID(), 'deviceId');
    tx.objectStore('local').put(
      { dirty: false, lastSuccessAt: null, lastError: null, claimPending: false, overwriteOnce: false },
      'backupState',
    );
  }
}

export async function openDatabase({ onVersionChange } = {}) {
  closeDatabase();
  // Đọc version trên máy TRƯỚC khi mở. Mở mà không biết version thì có thể tạo một DB rỗng,
  // và DB của bản app mới hơn (version lớn hơn) thì tuyệt đối không được đụng vào.
  // (Chặng 2 sẽ thêm bước backup-trước-nâng-cấp vào đúng chỗ này khi version cũ hơn mà khác 0.)
  const existing = (await indexedDB.databases()).find((d) => d.name === DB_NAME);
  if (existing && existing.version > SCHEMA_VERSION) throw new DatabaseNewerError();

  let conn;
  try {
    conn = await openDB(DB_NAME, SCHEMA_VERSION, {
      upgrade,
      // Nơi khác muốn nâng cấp hay xóa DB: nhả kết nối ngay để không chặn họ.
      blocking() {
        conn?.close();
        if (db === conn) db = null;
        onVersionChange?.();
      },
    });
  } catch (e) {
    // DB vừa được bản mới hơn nâng cấp giữa lúc ta kiểm tra và mở
    if (e?.name === 'VersionError') throw new DatabaseNewerError();
    throw e;
  }
  db = conn;
  return db;
}

// Mọi lần ghi từ một bản ghi trở lên đều đi qua hàm này, để không bao giờ có dữ liệu ghi dở:
// - store.put/add/delete ném lỗi ĐỒNG BỘ (DataError, DataCloneError) thì giao dịch không tự hủy,
//   các lệnh ghi trước đó vẫn sẽ được lưu. Vì vậy ta tự gọi abort() khi có lỗi.
// - Cờ "chưa backup" (local.backupState.dirty) được bật TRONG CÙNG giao dịch, trước khi chạy fn:
//   dữ liệu và cờ cùng lưu hoặc cùng hủy. Nếu bật ở giao dịch riêng, app tắt giữa hai lần ghi
//   sẽ làm backup bỏ sót thay đổi.
// Chỉ sau khi giao dịch lưu xong (tx.done) mới tăng số đếm và báo "dữ liệu đã đổi".
export async function writeTransaction(storeNames, fn) {
  const tx = getDb().transaction([...new Set([...storeNames, 'local'])], 'readwrite');
  const done = tx.done;
  done.catch(() => {}); // tránh báo "lỗi chưa được xử lý" khi ta đã tự hủy
  let result;
  try {
    const local = tx.objectStore('local');
    const state = await local.get('backupState');
    if (state && !state.dirty) await local.put({ ...state, dirty: true }, 'backupState');
    result = await fn(tx);
  } catch (e) {
    try { tx.abort(); } catch { /* giao dịch đã kết thúc */ }
    throw e;
  }
  await done;
  await markChanged();
  return result;
}

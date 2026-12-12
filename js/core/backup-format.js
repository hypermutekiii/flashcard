// Định dạng này là lời hứa với dữ liệu nhiều năm sau. Đổi hình dạng thì tăng `SCHEMA_VERSION`
// và thêm file backup mẫu (CLAUDE.md). Logic thuần: không DOM, không IndexedDB.
// Mô tả đầy đủ: docs/design.md mục 9.7.
import { SCHEMA_VERSION, normalizeSettings, validateSettings } from './schema.js';
import { migrateDump } from './migrations.js';
import { getCardType } from '../card-types/index.js';
import { findMediaIds } from './media.js';

export const BACKUP_FORMAT = 'flashcard-backup';
export const INFO_FORMAT = 'flashcard-backup-info';
export const BACKUP_ABOUT = 'Backup của app Flashcard. Mô tả định dạng: docs/design.md, mục 9.7, trong repo hypermutekiii/flashcard';
export const STORE_KEYS = ['decks', 'notes', 'cards', 'reviewLogs', 'media'];

const LABELS = { decks: 'thư mục', notes: 'ghi chú', cards: 'thẻ', reviewLogs: 'lần ôn', media: 'ảnh' };

// Trường bắt buộc của từng kho (đường dẫn dạng "a.b").
const REQUIRED = {
  decks: ['id', 'name', 'parentId', 'createdAt'],
  notes: ['id', 'type', 'deckId', 'tags', 'fields.front', 'fields.back', 'createdAt'],
  cards: ['id', 'noteId', 'template', 'deckId', 'fsrs.due', 'fsrs.state', 'createdAt'],
  reviewLogs: ['id', 'cardId', 'reviewedAt', 'rating'],
  media: ['id', 'mime'],
};

const MIME_EXT = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };

export function mediaFilePath(media) {
  return `anh/${media.id}.${MIME_EXT[media.mime] ?? 'bin'}`;
}

// Thứ tự khóa là cố định để file backup đọc được và so sánh được từng ký tự.
export function buildBackup({ dump, appVersion, environment, exportedAt, mediaData = null }) {
  const counts = {};
  for (const k of STORE_KEYS) counts[k] = dump[k].length;
  return {
    format: BACKUP_FORMAT,
    about: BACKUP_ABOUT,
    schemaVersion: SCHEMA_VERSION,
    appVersion,
    collectionId: dump.collection.collectionId,
    collectionCreatedAt: dump.collection.createdAt,
    environment,
    exportedAt,
    counts,
    settings: dump.settings,
    decks: dump.decks,
    notes: dump.notes,
    cards: dump.cards,
    reviewLogs: dump.reviewLogs,
    // Ảnh để cuối cùng để phần đọc được nằm ở trước.
    media: dump.media.map((m) => {
      const out = { id: m.id, mime: m.mime, width: m.width, height: m.height, bytes: m.bytes, createdAt: m.createdAt };
      if (mediaData) out.dataBase64 = mediaData.get(m.id);
      else out.file = mediaFilePath(m);
      return out;
    }),
  };
}

export function serializeBackup(backup) {
  return JSON.stringify(backup, null, 2) + '\n';
}

export function parseBackupText(text) {
  try {
    return { ok: true, backup: JSON.parse(text) };
  } catch {
    return { ok: false, reason: 'File hỏng hoặc không phải JSON (có thể bị cắt dở).' };
  }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

const isValidId = (v) => typeof v === 'string' && v !== '';

// null cũng tính là thiếu (IndexedDB sẽ lỗi DataError khi ghi), trừ parentId của thư mục:
// thư mục gốc có parentId = null, nhưng khóa này vẫn phải có mặt.
function isMissing(store, rec, path) {
  if (!isObject(rec)) return true;
  const value = getPath(rec, path);
  if (path === 'id') return !isValidId(value);
  if (path === 'tags') return !Array.isArray(value);
  if (store === 'decks' && path === 'parentId') return value === undefined;
  return value === undefined || value === null;
}

// Cài đặt để khôi phục (design 9.7 quy tắc 10): cài đặt nào sai giới hạn thì RIÊNG cài đặt đó lấy mặc định;
// cài đặt đúng và khóa lạ (của bản app sau) giữ nguyên. `replaced` là tên các cài đặt bị thay.
function settingsForRestore(raw) {
  const settings = normalizeSettings(raw);
  const replaced = Object.keys(validateSettings(settings));
  const defaults = normalizeSettings(); // bản chép, không dùng chung mảng với DEFAULT_SETTINGS
  for (const key of replaced) settings[key] = defaults[key];
  return { settings, replaced };
}

// Kiểm tra theo thứ tự, gặp lỗi đầu tiên thì dừng. Lỗi thì từ chối cả file, không đụng dữ liệu đang có.
export function validateBackup(backup) {
  const fail = (reason) => ({ ok: false, reason });

  if (!isObject(backup) || backup.format !== BACKUP_FORMAT) return fail('Đây không phải file backup của app Flashcard.');
  const v = backup.schemaVersion;
  if (!Number.isInteger(v) || v < 1) return fail('File backup thiếu số phiên bản dữ liệu.');
  if (v > SCHEMA_VERSION) return fail('Backup này từ bản app mới hơn. Hãy cập nhật app trước.');

  for (const name of ['collectionId', 'exportedAt', 'counts', 'settings']) {
    if (backup[name] === undefined || backup[name] === null) return fail(`File backup thiếu phần “${name}”.`);
  }
  for (const name of ['counts', 'settings']) {
    if (!isObject(backup[name])) return fail(`Phần “${name}” trong file backup bị hỏng.`);
  }
  for (const k of STORE_KEYS) {
    if (!Array.isArray(backup[k])) return fail(`File backup thiếu phần “${k}”.`);
  }

  // Số lượng ghi trong counts phải khớp số thật: cách phát hiện file bị cắt dở.
  for (const k of STORE_KEYS) {
    if (backup.counts[k] !== backup[k].length) {
      return fail(`Số ${LABELS[k]} trong file không khớp: ghi ${backup.counts[k]}, thực có ${backup[k].length}. File có thể bị cắt dở.`);
    }
  }

  for (const k of STORE_KEYS) {
    for (const rec of backup[k]) {
      const missing = REQUIRED[k].find((p) => isMissing(k, rec, p));
      if (missing) {
        const id = isObject(rec) && isValidId(rec.id) ? rec.id : 'không rõ';
        return fail(`Một ${LABELS[k]} thiếu trường “${missing}” (mã ${id}).`);
      }
    }
  }

  for (const k of STORE_KEYS) {
    const seen = new Set();
    for (const rec of backup[k]) {
      if (seen.has(rec.id)) return fail(`Trùng mã ${LABELS[k]}: ${rec.id}.`);
      seen.add(rec.id);
    }
  }

  // Tham chiếu gãy bị từ chối, TRỪ lần ôn trỏ tới thẻ đã xóa: lịch sử ôn được giữ khi xóa thẻ.
  const deckIds = new Set(backup.decks.map((d) => d.id));
  const noteIds = new Set(backup.notes.map((n) => n.id));
  for (const d of backup.decks) {
    if (d.parentId !== null && !deckIds.has(d.parentId)) return fail(`Thư mục ${d.id} nằm trong thư mục không có.`);
  }
  for (const n of backup.notes) {
    if (!deckIds.has(n.deckId)) return fail(`Ghi chú ${n.id} nằm trong thư mục không có.`);
  }
  for (const c of backup.cards) {
    if (!noteIds.has(c.noteId)) return fail(`Thẻ ${c.id} trỏ tới ghi chú không có.`);
  }

  const parentOf = new Map(backup.decks.map((d) => [d.id, d.parentId]));
  for (const d of backup.decks) {
    const path = new Set();
    for (let id = d.id; id !== null; id = parentOf.get(id)) {
      if (path.has(id)) return fail('Cây thư mục bị vòng lặp.');
      path.add(id);
    }
  }

  // Cảnh báo: không chặn khôi phục.
  const warnings = [];
  const noteById = new Map(backup.notes.map((n) => [n.id, n]));
  const skewed = backup.cards.filter((c) => c.deckId !== noteById.get(c.noteId).deckId).length;
  if (skewed) warnings.push(`${skewed} thẻ có thư mục lệch với ghi chú; app sẽ sửa theo ghi chú.`);
  const unknownType = backup.notes.filter((n) => !getCardType(n.type)).length;
  if (unknownType) warnings.push(`${unknownType} ghi chú có kiểu lạ; app sẽ giữ nguyên và chỉ cho xem.`);
  // Ảnh không có dữ liệu (không có cả file lẫn dataBase64) chỉ cảnh báo: một ảnh lỗi không được chặn cả file (design 9.7).
  const noData = backup.media.filter((m) => m.file === undefined && m.dataBase64 === undefined).length;
  if (noData) warnings.push(`${noData} ảnh không có dữ liệu trong file; thẻ sẽ hiện [thiếu ảnh].`);
  const mediaIds = new Set(backup.media.map((m) => m.id));
  const missingMedia = new Set();
  for (const n of backup.notes) {
    for (const text of Object.values(n.fields)) {
      for (const id of findMediaIds(text)) if (!mediaIds.has(id)) missingMedia.add(id);
    }
  }
  if (missingMedia.size) warnings.push(`${missingMedia.size} ảnh được nhắc tới trong thẻ nhưng không có trong backup.`);
  // Cài đặt sai không đáng để từ chối cả bộ thẻ: thay bằng mặc định và nói cho người dùng biết.
  const replaced = settingsForRestore(backup.settings).replaced.length;
  if (replaced) warnings.push(`${replaced} cài đặt có giá trị ngoài giới hạn; app sẽ dùng giá trị mặc định cho các cài đặt đó.`);
  return { ok: true, warnings };
}

export function summarizeBackup(backup) {
  const { exportedAt, environment, schemaVersion, appVersion, collectionId, counts } = backup;
  return { exportedAt, environment, schemaVersion, appVersion, collectionId, counts };
}

// Chuyển file backup (đã qua validateBackup) thành dump để ghi vào DB.
export function backupToDump(backup) {
  const migrated = migrateDump({
    collection: { collectionId: backup.collectionId, createdAt: backup.collectionCreatedAt ?? backup.exportedAt },
    settings: backup.settings,
    decks: backup.decks,
    notes: backup.notes,
    cards: backup.cards,
    reviewLogs: backup.reviewLogs,
    media: backup.media,
  }, backup.schemaVersion);
  const noteById = new Map(migrated.notes.map((n) => [n.id, n]));
  return {
    ...migrated,
    settings: settingsForRestore(migrated.settings).settings,
    // Ghi chú là nguồn đúng về thư mục của thẻ.
    cards: migrated.cards.map((c) => ({ ...c, deckId: noteById.get(c.noteId)?.deckId ?? c.deckId })),
    media: migrated.media.map((m) => ({ id: m.id, mime: m.mime, width: m.width, height: m.height, bytes: m.bytes, createdAt: m.createdAt })),
  };
}

export function buildInfo({ collectionId, deviceId, environment, appVersion, lastBackupAt, counts }) {
  return { format: INFO_FORMAT, collectionId, deviceId, environment, schemaVersion: SCHEMA_VERSION, appVersion, lastBackupAt, counts };
}

export function parseInfo(text) {
  try {
    const info = JSON.parse(text);
    if (!isObject(info) || info.format !== INFO_FORMAT || !info.collectionId || !info.deviceId) return null;
    return info;
  } catch {
    return null;
  }
}

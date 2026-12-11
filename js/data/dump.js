// Đọc toàn bộ dữ liệu của bộ dữ liệu để backup. Kho `local` (dữ liệu riêng của máy) không nằm trong dump.
import { getDb } from './db.js';
import { normalizeSettings } from '../core/schema.js';

/**
 * Đọc mọi kho trong MỘT giao dịch đọc, nên dump luôn là ảnh chụp nhất quán tại một thời điểm
 * (không có chuyện ghi chú mới mà thẻ chưa có). Ảnh chỉ lấy thông tin, KHÔNG kèm `blob`: không giữ
 * cả thư viện ảnh trong bộ nhớ; backup đọc từng ảnh khi cần.
 */
export async function readDump() {
  const tx = getDb().transaction(['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media'], 'readonly');
  const [collection, settings, decks, notes, cards, reviewLogs] = await Promise.all([
    tx.objectStore('meta').get('collection'),
    tx.objectStore('meta').get('settings'),
    tx.objectStore('decks').getAll(),
    tx.objectStore('notes').getAll(),
    tx.objectStore('cards').getAll(),
    tx.objectStore('reviewLogs').getAll(),
  ]);
  const media = [];
  let cursor = await tx.objectStore('media').openCursor();
  while (cursor) {
    const { blob, ...meta } = cursor.value;
    media.push(meta);
    cursor = await cursor.continue();
  }
  await tx.done;
  return { collection, settings: normalizeSettings(settings), decks, notes, cards, reviewLogs, media };
}

/** App "trống" = không có ghi chú nào và không có lần ôn nào (design 9.7 quy tắc 11). */
export async function isAppEmpty() {
  const db = getDb();
  const [notes, logs] = await Promise.all([db.count('notes'), db.count('reviewLogs')]);
  return notes === 0 && logs === 0;
}

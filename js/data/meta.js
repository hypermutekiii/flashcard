// Kho `meta`: thông tin bộ dữ liệu (collection) và cài đặt (settings).
import { getDb, writeTransaction } from './db.js';
import { normalizeSettings } from '../core/schema.js';

export async function getSettings() {
  return normalizeSettings(await getDb().get('meta', 'settings'));
}

// Gộp phần đổi vào cài đặt đang có (đọc và ghi trong cùng một giao dịch).
export function saveSettings(partial) {
  return writeTransaction(['meta'], async (tx) => {
    const store = tx.objectStore('meta');
    const next = normalizeSettings({ ...(await store.get('settings')), ...partial });
    await store.put(next, 'settings');
    return next;
  });
}

export function getCollection() {
  return getDb().get('meta', 'collection');
}

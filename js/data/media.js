// Ảnh. id là mã SHA-256 của file WebP nên cùng id là cùng nội dung: đã có thì bỏ qua.
import { getDb, writeTransaction } from './db.js';

const urls = new Map(); // id -> blob URL đã nạp

export function saveMedia({ id, blob, mime, width, height, bytes, createdAt }) {
  return writeTransaction(['media'], async (tx) => {
    const store = tx.objectStore('media');
    if (await store.getKey(id)) return;
    await store.put({ id, mime, width, height, bytes, createdAt, blob });
  });
}

// Chỉ thông tin ảnh, không kèm blob (không giữ cả thư viện ảnh trong bộ nhớ).
export async function listMediaMeta() {
  const out = [];
  let cursor = await getDb().transaction('media').store.openCursor();
  while (cursor) {
    const { blob, ...meta } = cursor.value;
    out.push(meta);
    cursor = await cursor.continue();
  }
  return out;
}

export async function getMediaBlob(id) {
  return (await getDb().get('media', id))?.blob;
}

// Nạp trước URL của các ảnh sắp hiện, để phần vẽ giao diện đọc đồng bộ bằng mediaUrl().
export async function preloadMediaUrls(ids) {
  for (const id of ids) {
    if (urls.has(id)) continue;
    const blob = await getMediaBlob(id);
    if (blob) urls.set(id, URL.createObjectURL(blob));
  }
}

export function mediaUrl(id) {
  return urls.get(id) ?? null;
}

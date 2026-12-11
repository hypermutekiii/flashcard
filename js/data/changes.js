// Theo dõi "dữ liệu đã đổi" để backup biết cần chạy. Mọi lần ghi dữ liệu thật gọi markChanged() sau khi lưu xong.
import { appEvents } from '../app-state.js';
import { getDb } from './db.js';

let changeSeq = 0;

export function getChangeSeq() {
  return changeSeq;
}

export async function markChanged() {
  changeSeq++;
  try {
    const store = getDb().transaction('local', 'readwrite').objectStore('local');
    const state = await store.get('backupState');
    // Chỉ ghi khi cờ chưa bật, để các lần ghi sau không tốn thêm một giao dịch
    if (state && !state.dirty) await store.put({ ...state, dirty: true }, 'backupState');
  } catch (e) {
    // DB đã đóng (cửa sổ mất quyền): dữ liệu đã lưu xong từ trước, chỉ không đánh dấu được
    if (e?.message !== 'Cơ sở dữ liệu chưa được mở.') throw e;
  }
  appEvents.dispatchEvent(new Event('data-changed'));
}

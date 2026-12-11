// Theo dõi "dữ liệu đã đổi". Cờ dirty của backup do writeTransaction() (db.js) bật trong CÙNG giao dịch với dữ liệu;
// ở đây chỉ tăng số đếm trong bộ nhớ và báo cho giao diện sau khi dữ liệu đã lưu xong. Không đụng DB.
import { appEvents } from '../app-state.js';

let changeSeq = 0;

export function getChangeSeq() {
  return changeSeq;
}

export async function markChanged() {
  changeSeq++;
  appEvents.dispatchEvent(new Event('data-changed'));
}

// Kho `local`: dữ liệu riêng của máy (mã máy, thư mục backup, trạng thái backup). KHÔNG đưa vào backup,
// nên ghi ở đây không gọi markChanged() (nếu gọi, ghi trạng thái backup sẽ lại đòi backup mãi).
// Khóa: 'deviceId'; 'backupFolder'; 'backupState' = { dirty, lastSuccessAt, lastError: { kind, message, at } | null,
// claimPending, overwriteOnce: false | mã bộ dữ liệu người dùng đã gõ GHI ĐÈ cho nó }; 'firstRunDone'.
import { getDb } from './db.js';

export function getLocal(key) {
  return getDb().get('local', key);
}

export async function setLocal(key, value) {
  await getDb().put('local', value, key);
}

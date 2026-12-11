// Lịch sử ôn (reviewLog). Không bao giờ bị xóa theo thẻ, ghi chú hay thư mục; chỉ undoReview mới xóa đúng một dòng.
import { getDb, writeTransaction } from './db.js';

export function listReviewLogs() {
  return getDb().getAll('reviewLogs');
}

// Từ mốc iso (tính cả mốc) trở đi.
export function listReviewLogsSince(iso) {
  return getDb().getAllFromIndex('reviewLogs', 'reviewedAt', IDBKeyRange.lowerBound(iso));
}

// Chấm một thẻ: ghi thẻ mới và thêm lần ôn trong cùng một giao dịch (không bao giờ chỉ ghi một nửa).
export function recordReview(card, log) {
  return writeTransaction(['cards', 'reviewLogs'], async (tx) => {
    await tx.objectStore('cards').put(card);
    await tx.objectStore('reviewLogs').add(log);
  });
}

// Hoàn tác: ghi lại thẻ cũ và xóa lần ôn, cùng một giao dịch.
export function undoReview(cardBefore, logId) {
  return writeTransaction(['cards', 'reviewLogs'], async (tx) => {
    await tx.objectStore('cards').put(cardBefore);
    await tx.objectStore('reviewLogs').delete(logId);
  });
}

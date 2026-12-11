// Lịch sử ôn (reviewLog). Không bao giờ bị xóa theo thẻ, ghi chú hay thư mục; chỉ undoReview mới xóa đúng một dòng.
import { getDb, writeTransaction } from './db.js';

export function listReviewLogs() {
  return getDb().getAll('reviewLogs');
}

// Từ mốc iso (tính cả mốc) trở đi.
export function listReviewLogsSince(iso) {
  return getDb().getAllFromIndex('reviewLogs', 'reviewedAt', IDBKeyRange.lowerBound(iso));
}

// Chấm một thẻ: phiên ôn chỉ sở hữu LỊCH ÔN (fsrs); mọi trường khác lấy từ thẻ đang lưu.
// Lý do: phiên giữ bản chụp thẻ, nếu ghi cả bản chụp thì sửa ghi chú giữa phiên (đổi thư mục...) sẽ bị ghi đè ngược.
// Thẻ không còn (vừa bị xóa) thì báo lỗi và hủy giao dịch: không ghi lần ôn, không tạo lại thẻ.
// Thẻ mới và lần ôn được ghi trong cùng một giao dịch (không bao giờ chỉ ghi một nửa).
export function recordReview(card, log) {
  return writeTransaction(['cards', 'reviewLogs'], async (tx) => {
    const stored = await tx.objectStore('cards').get(card.id);
    if (!stored) throw new Error('Không tìm thấy thẻ này. Có thể nó vừa bị xóa.');
    await tx.objectStore('cards').put({ ...stored, fsrs: card.fsrs });
    await tx.objectStore('reviewLogs').add(log);
  });
}

// Hoàn tác: chỉ trả lại lịch ôn (fsrs) cũ lên thẻ đang lưu, rồi xóa lần ôn, cùng một giao dịch.
// Chỉnh sửa làm giữa lúc ôn không bao giờ bị hoàn tác; thẻ đã bị xóa thì không bao giờ được tạo lại
// (chỉ xóa dòng lần ôn).
export function undoReview(cardBefore, logId) {
  return writeTransaction(['cards', 'reviewLogs'], async (tx) => {
    const stored = await tx.objectStore('cards').get(cardBefore.id);
    if (stored) await tx.objectStore('cards').put({ ...stored, fsrs: cardBefore.fsrs });
    await tx.objectStore('reviewLogs').delete(logId);
  });
}

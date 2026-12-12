// Nhập CSV vào kho và hoàn tác lần nhập. Cả hai đều chạy trong MỘT giao dịch (writeTransaction):
// vào hết hoặc không vào gì; writeTransaction tự bật cờ "chưa backup" và báo "dữ liệu đã đổi" sau khi lưu.
import { writeTransaction } from './db.js';

// Dùng `add` (không bao giờ `put`): trùng id thì giao dịch hỏng và hủy hết, nên không ghi đè bản ghi có sẵn.
export function importNotes({ decksToCreate, notes, cards }) {
  return writeTransaction(['decks', 'notes', 'cards'], async (tx) => {
    for (const deck of decksToCreate) await tx.objectStore('decks').add(deck);
    for (const note of notes) await tx.objectStore('notes').add(note);
    for (const card of cards) await tx.objectStore('cards').add(card);
  });
}

// Quy tắc: thẻ đã được ôn thì KHÔNG hoàn tác (sẽ mất lịch sử ôn). reviewLogs không bao giờ bị động tới.
// Thư mục chỉ xóa khi nằm trong createdDeckIds (do lần nhập này tạo) và không còn ghi chú hay thư mục con.
// Thiếu mã lần nhập thì từ chối: ghi chú tạo tay không có importId, so với undefined là khớp hết và xóa sạch.
export async function undoImport({ importId, createdDeckIds }) {
  if (typeof importId !== 'string' || importId.trim() === '') {
    throw new Error('Thiếu mã lần nhập nên không hoàn tác được. Chưa xóa gì.');
  }
  return writeTransaction(['decks', 'notes', 'cards', 'reviewLogs'], async (tx) => {
    const notesStore = tx.objectStore('notes');
    const cardsStore = tx.objectStore('cards');
    const decksStore = tx.objectStore('decks');
    const mine = (await notesStore.getAll()).filter((n) => n.source?.importId === importId);

    const cardIds = [];
    for (const note of mine) cardIds.push(...await cardsStore.index('noteId').getAllKeys(note.id));
    // Kiểm tra TẤT CẢ trước khi xóa gì
    for (const cardId of cardIds) {
      if (await tx.objectStore('reviewLogs').index('cardId').count(cardId) > 0) {
        throw new Error('Đã có thẻ được ôn, không hoàn tác được.');
      }
    }
    for (const cardId of cardIds) await cardsStore.delete(cardId);
    for (const note of mine) await notesStore.delete(note.id);

    // Thư mục mới: xóa lá trước, rồi cha của nó (lặp đến khi không xóa thêm được nữa)
    let pending = [...createdDeckIds];
    for (let progress = true; progress && pending.length > 0;) {
      progress = false;
      for (const id of [...pending]) {
        const hasNote = (await notesStore.index('deckId').count(id)) > 0;
        const hasChild = (await decksStore.index('parentId').count(id)) > 0;
        if (hasNote || hasChild) continue;
        await decksStore.delete(id);
        pending = pending.filter((x) => x !== id);
        progress = true;
      }
    }
  });
}

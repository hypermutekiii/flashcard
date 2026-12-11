// Ghi chú (note): chứa nội dung. Thẻ của nó sinh theo core/notes.js; ghi chú và mọi thẻ luôn ghi trong MỘT giao dịch.
import { getDb, writeTransaction } from './db.js';
import { planNoteSave } from '../core/notes.js';

export function getNote(id) {
  return getDb().get('notes', id);
}

export function listNotes() {
  return getDb().getAll('notes');
}

// Tạo hoặc sửa. Trả về { note, created, removed }.
export function saveNote(note) {
  return writeTransaction(['decks', 'notes', 'cards'], async (tx) => {
    if (!(await tx.objectStore('decks').getKey(note.deckId))) throw new Error('Không tìm thấy thư mục của ghi chú.');
    const notes = tx.objectStore('notes');
    const cards = tx.objectStore('cards');
    const oldNote = await notes.get(note.id);
    const existingCards = await cards.index('noteId').getAll(note.id);
    const plan = planNoteSave({ oldNote, note, existingCards, nowIso: new Date().toISOString() });
    await notes.put(plan.note);
    for (const card of [...plan.create, ...plan.update]) await cards.put(card);
    // Xóa thẻ không còn chiều trong kiểu mới; reviewLogs của chúng được giữ nguyên
    for (const card of plan.remove) await cards.delete(card.id);
    return { note: plan.note, created: plan.create, removed: plan.remove };
  });
}

// Xóa ghi chú và các thẻ của nó; giữ reviewLogs.
export function deleteNote(id) {
  return writeTransaction(['notes', 'cards'], async (tx) => {
    const cards = tx.objectStore('cards');
    for (const cardId of await cards.index('noteId').getAllKeys(id)) await cards.delete(cardId);
    await tx.objectStore('notes').delete(id);
  });
}

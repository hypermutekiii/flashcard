// Thẻ (card): chứa lịch ôn. Việc tạo và xóa thẻ do saveNote/deleteNote lo; file này chỉ đọc.
import { getDb } from './db.js';

export function listCards() {
  return getDb().getAll('cards');
}

export function getCard(id) {
  return getDb().get('cards', id);
}

export function getCardsByNote(noteId) {
  return getDb().getAllFromIndex('cards', 'noteId', noteId);
}

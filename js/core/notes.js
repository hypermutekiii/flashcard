// Quy tắc ghi chú: ghi chú chứa nội dung, thẻ chứa lịch ôn. Logic thuần, không DOM/IndexedDB.
import { nfc, parseTags } from './text.js';
import { getCardType } from '../card-types/index.js';
import { newCardFsrs } from './scheduler.js';

// Nội dung giữ nguyên xuống dòng (chỉ NFC, không cleanText).
function normalizeFields(fields = {}) {
  return { front: nfc(fields.front), back: nfc(fields.back), extra: nfc(fields.extra) };
}

export function newNote({ type, deckId, tags, fields, source = { kind: 'manual' } }, nowIso) {
  return {
    id: crypto.randomUUID(), type, deckId, tags: parseTags(tags),
    fields: normalizeFields(fields), source, createdAt: nowIso, updatedAt: nowIso,
  };
}

export function planNoteSave({ oldNote, note, existingCards, nowIso }) {
  const type = getCardType(note.type);
  if (!type) throw new Error(`Kiểu thẻ lạ: ${note.type}`);

  const saved = {
    ...note,
    tags: parseTags(note.tags),
    fields: normalizeFields(note.fields),
    updatedAt: nowIso,
  };
  const deckChanged = oldNote != null && note.deckId !== oldNote.deckId;

  const create = [], update = [], remove = [];
  const seen = new Set();
  for (const card of existingCards) {
    if (!type.templates.includes(card.template)) {
      remove.push(card); // chiều không còn trong kiểu thẻ mới
      continue;
    }
    // Dữ liệu hỏng: hai thẻ cùng chiều thì giữ thẻ đầu, KHÔNG xóa thẻ trùng
    // (không tự xóa thẻ khi quy tắc chưa đòi rõ ràng).
    if (seen.has(card.template)) continue;
    seen.add(card.template);
    if (deckChanged) update.push({ ...card, deckId: note.deckId });
  }
  for (const template of type.templates) {
    if (seen.has(template)) continue;
    create.push({
      id: crypto.randomUUID(), noteId: note.id, template, deckId: note.deckId,
      fsrs: newCardFsrs(new Date(nowIso)), createdAt: nowIso,
    });
  }
  return { note: saved, create, update, remove };
}

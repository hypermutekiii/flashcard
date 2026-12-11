// Test nhập CSV (js/data/import.js) trên IndexedDB thật. Chạy bằng: npm run test:browser
import { test } from './runner.js';
import { equal, deepEqual, ok, rejects } from './assert.js';
import { newNote } from '../../js/core/notes.js';
import { analyzeCsv, buildImportPlan } from '../../js/core/csv-import.js';
import { openDatabase, getDb } from '../../js/data/db.js';
import { getLocal } from '../../js/data/local.js';
import { listDecks, createDeck } from '../../js/data/decks.js';
import { listNotes, saveNote } from '../../js/data/notes.js';
import { listCards } from '../../js/data/cards.js';
import { recordReview } from '../../js/data/review-logs.js';
import { importNotes, undoImport } from '../../js/data/import.js';

const NOW = '2026-12-10T13:00:00.000Z';
const CSV = [
  'mat_truoc,mat_sau,thu_muc,kieu',
  'Một,Đáp án 1,Kỳ mới > Môn mới,co-ban',
  'Hai,Đáp án 2,Kỳ mới > Môn mới,2-chieu',
  'Ba,Đáp án 3,Kỳ mới > Môn mới,co-ban',
].join('\n');

// Dựng kế hoạch giống màn hình nhập: phân tích rồi lập kế hoạch với danh sách thư mục/ghi chú đang có.
async function planFromCsv(importId = crypto.randomUUID()) {
  const decks = await listDecks();
  const notes = await listNotes();
  const analysis = analyzeCsv({ text: CSV, defaultDeckId: null, defaultType: 'basic', decks, notes });
  return buildImportPlan(analysis, { decks, importId, nowIso: NOW });
}

const count = (store) => getDb().count(store);

test('nhập: thư mục, ghi chú, thẻ vào hết trong một giao dịch', async () => {
  await openDatabase();
  const plan = await planFromCsv();
  equal(plan.decksToCreate.length, 2); // "Kỳ mới" và "Môn mới"
  equal(plan.notes.length, 3);
  equal(plan.cards.length, 4);
  await importNotes(plan);
  equal(await count('decks'), 2);
  equal(await count('notes'), 3);
  equal(await count('cards'), 4);
  equal((await getLocal('backupState')).dirty, true);
});

test('một bản ghi lỗi thì không có gì được ghi', async () => {
  await openDatabase();
  const plan = await planFromCsv();
  const bad = { ...plan, cards: [...plan.cards, { ...plan.cards[0] }] }; // hai thẻ cùng id
  await rejects(importNotes(bad), /./);
  equal(await count('decks'), 0);
  equal(await count('notes'), 0);
  equal(await count('cards'), 0);
});

test('hoàn tác: xóa ghi chú, thẻ và thư mục mới của lần nhập; thư mục có sẵn vẫn còn', async () => {
  await openDatabase();
  const existing = await createDeck({ name: 'Có sẵn' });
  const importId = crypto.randomUUID();
  const plan = await planFromCsv(importId);
  await importNotes(plan);
  equal(await count('decks'), 3);
  await undoImport({ importId, createdDeckIds: plan.decksToCreate.map((d) => d.id) });
  const decks = await listDecks();
  equal(decks.length, 1);
  equal(decks[0].id, existing.id);
  equal(await count('notes'), 0);
  equal(await count('cards'), 0);
});

test('thư mục mới đã có thêm thẻ khác thì hoàn tác không xóa thư mục đó', async () => {
  await openDatabase();
  const importId = crypto.randomUUID();
  const plan = await planFromCsv(importId);
  await importNotes(plan);
  const leaf = plan.decksToCreate.find((d) => d.name === 'Môn mới');
  const hand = newNote({ type: 'basic', deckId: leaf.id, tags: '', fields: { front: 'Tay', back: 'Tay', extra: '' } }, NOW);
  await saveNote(hand);
  await undoImport({ importId, createdDeckIds: plan.decksToCreate.map((d) => d.id) });
  equal((await listDecks()).length, 2); // cả thư mục cha lẫn thư mục con còn
  const notes = await listNotes();
  equal(notes.length, 1);
  equal(notes[0].id, hand.id);
});

test('đã ôn một thẻ thì không hoàn tác được', async () => {
  await openDatabase();
  const importId = crypto.randomUUID();
  const plan = await planFromCsv(importId);
  await importNotes(plan);
  const card = plan.cards[0];
  await recordReview(card, {
    id: crypto.randomUUID(), cardId: card.id, noteId: card.noteId, reviewedAt: NOW, rating: 3, durationMs: 1000,
    fsrsLog: { state: 0, due: NOW, stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0 },
  });
  await rejects(undoImport({ importId, createdDeckIds: plan.decksToCreate.map((d) => d.id) }), /không hoàn tác được/);
  equal(await count('notes'), 3);
  equal((await listCards()).length, 4);
  ok(true);
  deepEqual((await listDecks()).length, 2);
});

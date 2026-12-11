// Test lớp dữ liệu (js/data/) trên IndexedDB thật. Chạy bằng: npm run test:browser
import { test } from './runner.js';
import { equal, deepEqual, ok, match, rejects } from './assert.js';
import { DB_NAME, SCHEMA_VERSION, STORE_NAMES, normalizeSettings } from '../../js/core/schema.js';
import { newNote } from '../../js/core/notes.js';
import { openDatabase, getDb, closeDatabase, writeTransaction, DatabaseNewerError } from '../../js/data/db.js';
import { getSettings, saveSettings, getCollection } from '../../js/data/meta.js';
import { getLocal } from '../../js/data/local.js';
import { getChangeSeq } from '../../js/data/changes.js';
import { listDecks, createDeck, renameDeck, moveDeck, ensureDeckPath, countDeckContents, deleteDeck } from '../../js/data/decks.js';
import { getNote, listNotes, saveNote, deleteNote } from '../../js/data/notes.js';
import { listCards, getCard, getCardsByNote } from '../../js/data/cards.js';
import { listReviewLogs, listReviewLogsSince, recordReview, undoReview } from '../../js/data/review-logs.js';
import { saveMedia, listMediaMeta, getMediaBlob, preloadMediaUrls, mediaUrl } from '../../js/data/media.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const NOW = '2026-12-10T13:00:00.000Z';

function noteIn(deckId, type = 'basic') {
  return newNote({ type, deckId, tags: '', fields: { front: 'Câu hỏi', back: 'Đáp án', extra: '' } }, NOW);
}

function logFor(card, over = {}) {
  return {
    id: crypto.randomUUID(), cardId: card.id, noteId: card.noteId, reviewedAt: NOW, rating: 3, durationMs: 4000,
    fsrsLog: { state: 0, due: NOW, stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0 },
    ...over,
  };
}

test('mở DB lần đầu: đủ 7 kho, có collection, settings, deviceId', async () => {
  const db = await openDatabase();
  deepEqual([...db.objectStoreNames].sort(), [...STORE_NAMES].sort());
  equal(db.version, SCHEMA_VERSION);
  const collection = await getCollection();
  match(collection.collectionId, UUID);
  ok(typeof collection.createdAt === 'string');
  match(await getLocal('deviceId'), UUID);
  deepEqual(await getSettings(), normalizeSettings());
  deepEqual(await getLocal('backupState'), { dirty: false, lastSuccessAt: null, lastError: null, claimPending: false, overwriteOnce: false });
});

test('mở lại DB không đổi collectionId và deviceId', async () => {
  await openDatabase();
  const c1 = await getCollection();
  const d1 = await getLocal('deviceId');
  closeDatabase();
  await openDatabase();
  deepEqual(await getCollection(), c1);
  equal(await getLocal('deviceId'), d1);
});

test('DB do bản app mới hơn tạo thì báo lỗi và không sửa gì', async () => {
  const raw = await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, SCHEMA_VERSION + 1);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  raw.close();
  await rejects(openDatabase(), DatabaseNewerError);
  const info = (await indexedDB.databases()).find((d) => d.name === DB_NAME);
  equal(info.version, SCHEMA_VERSION + 1);
  // Không được tạo kho hay ghi gì vào DB của bản mới hơn
  const again = await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  equal(again.version, SCHEMA_VERSION + 1);
  equal(again.objectStoreNames.length, 0);
  again.close();
});

test('nơi khác xóa DB thì gọi onVersionChange và nhả kết nối', async () => {
  let calls = 0;
  await openDatabase({ onVersionChange: () => { calls++; } });
  await new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('xóa bị chặn: kết nối chưa được nhả'));
  });
  equal(calls, 1);
});

test('saveNote 2 chiều tạo ghi chú và 2 thẻ', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'Môn A', parentId: null });
  const { note, created, removed } = await saveNote(noteIn(deck.id, 'basic-reverse'));
  equal(created.length, 2);
  equal(removed.length, 0);
  const cards = await listCards();
  equal(cards.length, 2);
  deepEqual(cards.map((c) => c.template).sort(), ['forward', 'reverse']);
  ok(cards.every((c) => c.noteId === note.id && c.deckId === deck.id));
  deepEqual(await getNote(note.id), note);
  equal((await getCardsByNote(note.id)).length, 2);
});

test('chuyển ghi chú sang thư mục khác thì mọi thẻ đổi deckId', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: null });
  const { note } = await saveNote(noteIn(a.id, 'basic-reverse'));
  await saveNote({ ...note, deckId: b.id });
  const cards = await listCards();
  equal(cards.length, 2);
  ok(cards.every((c) => c.deckId === b.id));
  equal((await getNote(note.id)).deckId, b.id);
});

test('đổi 2 chiều thành Cơ bản: xóa thẻ ngược, giữ lịch sử ôn của nó', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { note, created } = await saveNote(noteIn(deck.id, 'basic-reverse'));
  const reverse = created.find((c) => c.template === 'reverse');
  await recordReview(reverse, logFor(reverse));
  const { removed } = await saveNote({ ...note, type: 'basic' });
  equal(removed.length, 1);
  const cards = await listCards();
  equal(cards.length, 1);
  equal(cards[0].template, 'forward');
  const logs = await listReviewLogs();
  equal(logs.length, 1);
  equal(logs[0].cardId, reverse.id);
});

test('deleteNote xóa ghi chú và thẻ, giữ lịch sử ôn', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { note, created } = await saveNote(noteIn(deck.id, 'basic-reverse'));
  await recordReview(created[0], logFor(created[0]));
  await deleteNote(note.id);
  equal((await listNotes()).length, 0);
  equal((await listCards()).length, 0);
  equal((await listReviewLogs()).length, 1);
});

test('deleteDeck xóa cả cây con, giữ lịch sử ôn', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: a.id });
  const n1 = await saveNote(noteIn(a.id));
  const n2 = await saveNote(noteIn(b.id));
  await recordReview(n1.created[0], logFor(n1.created[0]));
  await recordReview(n2.created[0], logFor(n2.created[0]));
  deepEqual(await countDeckContents(a.id), { subdecks: 1, notes: 2, cards: 2 });
  await deleteDeck(a.id);
  equal((await listDecks()).length, 0);
  equal((await listNotes()).length, 0);
  equal((await listCards()).length, 0);
  equal((await listReviewLogs()).length, 2);
});

test('deleteDeck giữ thẻ của ghi chú còn sống ở thư mục ngoài cây', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const other = await createDeck({ name: 'Khác', parentId: null });
  const { note, created } = await saveNote(noteIn(other.id));
  // Dữ liệu lệch: thẻ mang deckId nằm trong cây bị xóa nhưng ghi chú ở ngoài
  await getDb().put('cards', { ...created[0], deckId: a.id });
  await deleteDeck(a.id);
  equal((await getCardsByNote(note.id)).length, 1);
  equal((await listNotes()).length, 1);
});

test('createDeck tên trùng thì báo lỗi, không ghi gì', async () => {
  await openDatabase();
  await createDeck({ name: 'Giải tích', parentId: null });
  const seq = getChangeSeq();
  await rejects(createDeck({ name: ' giải tích ', parentId: null }), /Đã có thư mục cùng tên ở đây/);
  equal((await listDecks()).length, 1);
  equal(getChangeSeq(), seq);
});

test('ensureDeckPath gọi hai lần không tạo trùng', async () => {
  await openDatabase();
  const id1 = await ensureDeckPath(['Kỳ 20261', 'Trường điện từ']);
  const id2 = await ensureDeckPath(['Kỳ 20261', 'Trường điện từ']);
  equal(id1, id2);
  equal((await listDecks()).length, 2);
});

test('đổi tên và chuyển thư mục: kiểm tra tên, chặn chuyển vào con cháu', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: a.id });
  await createDeck({ name: 'A2', parentId: null });
  await rejects(renameDeck(b.id, ''), /không được để trống/);
  await rejects(renameDeck(a.id, 'a2'), /Đã có thư mục cùng tên ở đây/);
  await rejects(moveDeck(a.id, b.id), /Không chuyển được thư mục vào chính nó hay thư mục con của nó/);
  await rejects(moveDeck(a.id, a.id), /Không chuyển được thư mục vào chính nó/);
  const before = await listDecks();
  await renameDeck(b.id, 'B mới');
  await moveDeck(b.id, null);
  const moved = (await listDecks()).find((d) => d.id === b.id);
  equal(moved.name, 'B mới');
  equal(moved.parentId, null);
  equal(before.length, (await listDecks()).length);
  // Chuyển ra chỗ đã có thư mục cùng tên thì báo lỗi, không ghi gì
  await createDeck({ name: 'B mới', parentId: a.id });
  await rejects(moveDeck((await listDecks()).find((d) => d.name === 'B mới' && d.parentId === a.id).id, null), /Đã có thư mục cùng tên ở đây/);
});

test('recordReview rồi undoReview: thẻ và số lần ôn y như trước', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { created } = await saveNote(noteIn(deck.id));
  const before = await getCard(created[0].id);
  const after = { ...before, fsrs: { ...before.fsrs, state: 1, reps: 1, stability: 2.5, last_review: NOW } };
  const log = logFor(before);
  const logsAtStart = (await listReviewLogs()).length;
  await recordReview(after, log);
  deepEqual(await getCard(before.id), after);
  equal((await listReviewLogs()).length, logsAtStart + 1);
  await undoReview(before, log.id);
  deepEqual(await getCard(before.id), before);
  equal((await listReviewLogs()).length, logsAtStart);
});

test('recordReview sau khi thẻ bị chuyển thư mục: giữ deckId mới, ghi fsrs mới và lần ôn', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: null });
  const { note, created } = await saveNote(noteIn(a.id));
  const stale = await getCard(created[0].id); // bản chụp của phiên ôn, deckId cũ
  await saveNote({ ...note, deckId: b.id });
  const after = { ...stale, fsrs: { ...stale.fsrs, state: 1, reps: 1, last_review: NOW } };
  const log = logFor(stale);
  const logs0 = (await listReviewLogs()).length;
  await recordReview(after, log);
  const stored = await getCard(stale.id);
  equal(stored.deckId, b.id);
  deepEqual(stored.fsrs, after.fsrs);
  equal((await listReviewLogs()).length, logs0 + 1);
});

test('recordReview cho thẻ không còn lưu: báo lỗi, không ghi lần ôn, không tạo thẻ', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { note, created } = await saveNote(noteIn(deck.id));
  const card = await getCard(created[0].id);
  await deleteNote(note.id);
  const logs0 = (await listReviewLogs()).length;
  const cards0 = (await listCards()).length;
  await rejects(recordReview({ ...card, fsrs: { ...card.fsrs, reps: 1 } }, logFor(card)), /Không tìm thấy thẻ này/);
  equal((await listReviewLogs()).length, logs0);
  equal((await listCards()).length, cards0);
});

test('undoReview sau khi chuyển thư mục: giữ deckId mới, trả fsrs cũ, xóa lần ôn', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: null });
  const { note, created } = await saveNote(noteIn(a.id));
  const before = await getCard(created[0].id);
  const after = { ...before, fsrs: { ...before.fsrs, state: 1, reps: 1, last_review: NOW } };
  const log = logFor(before);
  const logs0 = (await listReviewLogs()).length;
  await recordReview(after, log);
  await saveNote({ ...note, deckId: b.id });
  await undoReview(before, log.id);
  const stored = await getCard(before.id);
  equal(stored.deckId, b.id);
  deepEqual(stored.fsrs, before.fsrs);
  equal((await listReviewLogs()).length, logs0);
});

test('undoReview cho thẻ đã bị xóa: xóa lần ôn, không tạo lại thẻ', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { note, created } = await saveNote(noteIn(deck.id));
  const before = await getCard(created[0].id);
  const log = logFor(before);
  const logs0 = (await listReviewLogs()).length;
  await recordReview({ ...before, fsrs: { ...before.fsrs, reps: 1 } }, log);
  await deleteNote(note.id);
  await undoReview(before, log.id);
  equal(await getCard(before.id), undefined);
  equal((await listCards()).length, 0);
  equal((await listReviewLogs()).length, logs0);
});

test('listReviewLogsSince lấy các lần ôn từ mốc đó trở đi', async () => {
  await openDatabase();
  const deck = await createDeck({ name: 'A', parentId: null });
  const { created } = await saveNote(noteIn(deck.id));
  const c = created[0];
  await recordReview(c, logFor(c, { reviewedAt: '2026-12-01T00:00:00.000Z' }));
  await recordReview(c, logFor(c, { reviewedAt: '2026-12-05T00:00:00.000Z' }));
  await recordReview(c, logFor(c, { reviewedAt: '2026-12-09T00:00:00.000Z' }));
  const since = await listReviewLogsSince('2026-12-05T00:00:00.000Z');
  deepEqual(since.map((l) => l.reviewedAt).sort(), ['2026-12-05T00:00:00.000Z', '2026-12-09T00:00:00.000Z']);
});

test('saveMedia cùng id hai lần chỉ lưu một bản ghi', async () => {
  await openDatabase();
  const blob = new Blob(['abc'], { type: 'image/webp' });
  const rec = { id: 'a'.repeat(64), blob, mime: 'image/webp', width: 10, height: 20, bytes: 3, createdAt: NOW };
  await saveMedia(rec);
  await saveMedia(rec);
  const metas = await listMediaMeta();
  equal(metas.length, 1);
  deepEqual(metas[0], { id: rec.id, mime: 'image/webp', width: 10, height: 20, bytes: 3, createdAt: NOW });
  equal(await (await getMediaBlob(rec.id)).text(), 'abc');
  equal(await getMediaBlob('b'.repeat(64)), undefined);
});

test('preloadMediaUrls nạp URL vào bộ nhớ đệm, mediaUrl đọc ra', async () => {
  await openDatabase();
  const id = 'c'.repeat(64);
  await saveMedia({ id, blob: new Blob(['x'], { type: 'image/webp' }), mime: 'image/webp', width: 1, height: 1, bytes: 1, createdAt: NOW });
  equal(mediaUrl(id), null);
  await preloadMediaUrls([id, 'd'.repeat(64)]);
  match(mediaUrl(id), /^blob:/);
  equal(mediaUrl('d'.repeat(64)), null);
});

test('saveSettings gộp phần đổi vào cài đặt đang có', async () => {
  await openDatabase();
  const saved = await saveSettings({ theme: 'dark', newCardsPerDay: 5 });
  equal(saved.theme, 'dark');
  equal(saved.desiredRetention, 0.9);
  deepEqual(await getSettings(), saved);
});

test('mọi lần ghi bật cờ chưa backup và tăng số đếm thay đổi', async () => {
  await openDatabase();
  equal((await getLocal('backupState')).dirty, false);
  const seq = getChangeSeq();
  await createDeck({ name: 'A', parentId: null });
  equal((await getLocal('backupState')).dirty, true);
  ok(getChangeSeq() > seq, 'số đếm phải tăng');
});

test('giao dịch ghi: một bản ghi sau hỏng thì không còn gì của giao dịch đó', async () => {
  await openDatabase();
  const good = { id: crypto.randomUUID(), name: 'Tốt', parentId: null, archived: false, createdAt: NOW, updatedAt: NOW };
  // Bản ghi thiếu khóa `id`: put ném DataError ngay, nhưng KHÔNG tự hủy giao dịch
  await rejects(writeTransaction(['decks'], async (tx) => {
    tx.objectStore('decks').put(good);
    tx.objectStore('decks').put({ name: 'Không có id' });
  }));
  equal((await listDecks()).length, 0);
  // Bản ghi không chép được (có hàm): DataCloneError
  const seq = getChangeSeq();
  await rejects(writeTransaction(['decks'], async (tx) => {
    tx.objectStore('decks').put(good);
    tx.objectStore('decks').put({ id: crypto.randomUUID(), bad: () => 1 });
  }));
  equal((await listDecks()).length, 0);
  equal(getChangeSeq(), seq, 'ghi hỏng thì không đánh dấu đã đổi');
  // Sau lỗi, DB vẫn dùng bình thường
  await createDeck({ name: 'Sau lỗi', parentId: null });
  equal((await listDecks()).length, 1);
});

test('saveNote vào thư mục không tồn tại thì từ chối, không ghi gì', async () => {
  await openDatabase();
  await rejects(saveNote(noteIn(crypto.randomUUID())), /Không tìm thấy thư mục/);
  equal((await listNotes()).length, 0);
  equal((await listCards()).length, 0);
});

test('ghi hỏng giữa chừng thì cờ chưa backup cũng quay về false cùng dữ liệu', async () => {
  await openDatabase();
  equal((await getLocal('backupState')).dirty, false);
  const seq = getChangeSeq();
  await rejects(writeTransaction(['decks'], async (tx) => {
    tx.objectStore('decks').put({ id: crypto.randomUUID(), name: 'Dở', parentId: null, archived: false, createdAt: NOW, updatedAt: NOW });
    tx.objectStore('decks').put({ name: 'Không có id' });
  }));
  equal((await listDecks()).length, 0);
  equal((await getLocal('backupState')).dirty, false);
  equal(getChangeSeq(), seq);
});

test('ghi thành công: cờ dirty đã là true khi lời hứa vừa xong (đọc ở giao dịch riêng)', async () => {
  await openDatabase();
  await createDeck({ name: 'A', parentId: null });
  const state = await getDb().transaction('local').objectStore('local').get('backupState');
  equal(state.dirty, true);
  equal(state.lastSuccessAt, null);
});

test('moveDeck vào thư mục cha không tồn tại thì từ chối, không ghi gì', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const before = await listDecks();
  await rejects(moveDeck(a.id, crypto.randomUUID()), /Không tìm thấy thư mục cha/);
  deepEqual(await listDecks(), before);
});

test('moveDeck với parent undefined lưu parentId là null', async () => {
  await openDatabase();
  const a = await createDeck({ name: 'A', parentId: null });
  const b = await createDeck({ name: 'B', parentId: a.id });
  await moveDeck(b.id, undefined);
  equal((await listDecks()).find((d) => d.id === b.id).parentId, null);
});

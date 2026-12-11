// Test backup tự động (js/data/backup.js, backup-folder.js, dump.js) trên IndexedDB và OPFS thật.
// Thư mục "Google Drive" trong test là thư mục gốc OPFS: dùng giống thư mục thật (cùng FileSystemDirectoryHandle).
// Runner xóa IndexedDB trước mỗi test nhưng KHÔNG xóa OPFS, nên mỗi test tự dọn OPFS ở đầu (cleanRoot).
import { test } from './runner.js';
import { equal, deepEqual, ok, match, rejects } from './assert.js';
import { newNote } from '../../js/core/notes.js';
import { detectEnvironment } from '../../js/env.js';
import { appEvents } from '../../js/app-state.js';
import { buildInfo, parseInfo, parseBackupText, validateBackup, mediaFilePath } from '../../js/core/backup-format.js';
import { dailyFileName, planHistoryPrune, beforeOverwriteFileName } from '../../js/core/backup-policy.js';
import { openDatabase, getDb } from '../../js/data/db.js';
import { getLocal } from '../../js/data/local.js';
import { getCollection } from '../../js/data/meta.js';
import { createDeck } from '../../js/data/decks.js';
import { saveNote } from '../../js/data/notes.js';
import { recordReview } from '../../js/data/review-logs.js';
import { saveMedia } from '../../js/data/media.js';
import { saveFolder, writeText, writeBlob, removeFile, readText, listNames, classifyFsError } from '../../js/data/backup-folder.js';
import { runBackup, getBackupState, setBackupFlags } from '../../js/data/backup.js';

const TEST = detectEnvironment({ hostname: 'localhost' });
const REAL = detectEnvironment({ hostname: 'hypermutekiii.github.io' });
const NOW = '2026-12-10T13:00:00.000Z';
const IMAGE_ID = 'a'.repeat(64);
const IMAGE_BYTES = [1, 2, 3, 4, 5, 250, 251];

// ---------- Công cụ cho test (đọc/ghi OPFS thẳng, không qua code đang được test) ----------
async function cleanRoot() {
  const root = await navigator.storage.getDirectory();
  for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  return root;
}

async function dirAt(root, relDir, create = false) {
  let dir = root;
  for (const part of relDir.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part, { create });
  return dir;
}

async function rawWrite(root, relPath, content) {
  const parts = relPath.split('/');
  const dir = await dirAt(root, parts.slice(0, -1).join('/'), true);
  const handle = await dir.getFileHandle(parts.at(-1), { create: true });
  const w = await handle.createWritable();
  await w.write(content);
  await w.close();
}

async function rawRead(root, relPath) {
  const parts = relPath.split('/');
  try {
    const dir = await dirAt(root, parts.slice(0, -1).join('/'));
    return await (await (await dir.getFileHandle(parts.at(-1))).getFile()).text();
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    throw e;
  }
}

async function rawBytes(root, relPath) {
  const parts = relPath.split('/');
  const dir = await dirAt(root, parts.slice(0, -1).join('/'));
  return [...new Uint8Array(await (await (await dir.getFileHandle(parts.at(-1))).getFile()).arrayBuffer())];
}

async function rawNames(root, relDir) {
  try {
    const out = [];
    for await (const name of (await dirAt(root, relDir)).keys()) out.push(name);
    return out.sort();
  } catch (e) {
    if (e.name === 'NotFoundError') return [];
    throw e;
  }
}

// Chụp mọi file trong ban-thu/ (tên → nội dung) để so sánh "không ghi gì".
async function snapshot(root, relDir = 'ban-thu') {
  const out = {};
  const dir = await dirAt(root, relDir);
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind === 'directory') Object.assign(out, await snapshot(root, `${relDir}/${name}`));
    else out[`${relDir}/${name}`] = await (await handle.getFile()).text();
  }
  return out;
}

// Mở DB, tạo 1 thư mục, 1 ghi chú có ảnh, 1 lần ôn. Trả về { root }.
async function seed() {
  const root = await cleanRoot();
  await openDatabase();
  const deck = await createDeck({ name: 'Trường điện từ', parentId: null });
  const note = newNote({
    type: 'basic', deckId: deck.id, tags: '',
    fields: { front: `Sơ đồ ![](media:${IMAGE_ID})`, back: 'Đáp án', extra: '' },
  }, NOW);
  const { created } = await saveNote(note);
  await recordReview(created[0], {
    id: crypto.randomUUID(), cardId: created[0].id, noteId: created[0].noteId, reviewedAt: NOW, rating: 3, durationMs: 4000,
    fsrsLog: { state: 0, due: NOW, stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0 },
  });
  await saveMedia({
    id: IMAGE_ID, blob: new Blob([new Uint8Array(IMAGE_BYTES)], { type: 'image/webp' }),
    mime: 'image/webp', width: 10, height: 20, bytes: IMAGE_BYTES.length, createdAt: NOW,
  });
  return { root };
}

async function otherInfo(over) {
  const collection = await getCollection();
  return JSON.stringify(buildInfo({
    collectionId: collection.collectionId, deviceId: await getLocal('deviceId'), environment: 'ban-thu',
    appVersion: '0.0.1', lastBackupAt: NOW, counts: { decks: 0, notes: 0, cards: 0, reviewLogs: 0, media: 0 }, ...over,
  }), null, 2);
}

// ---------- Quy tắc quan trọng nhất: đúng môi trường, đúng thư mục ----------
test('bản thử không bao giờ ghi được vào ban-that/', async () => {
  const root = await cleanRoot();
  await rejects(writeText(root, TEST, 'ban-that/a.json', '{}'), /Không được ghi vào ban-that\/ từ bản thử/);
  await rejects(writeBlob(root, TEST, 'ban-that/anh/x.webp', new Blob(['x'])), /Không được ghi vào ban-that\/ từ bản thử/);
  await rejects(removeFile(root, TEST, 'ban-that/lich-su/2026-01-01.json'), /Không được ghi vào ban-that\/ từ bản thử/);
  deepEqual(await rawNames(root, ''), []); // không tạo cả thư mục ban-that
});

test('bản thật không ghi được vào ban-thu/', async () => {
  const root = await cleanRoot();
  await rejects(writeText(root, REAL, 'ban-thu/a.json', '{}'), /Không được ghi vào ban-thu\/ từ bản thật/);
  deepEqual(await rawNames(root, ''), []);
});

test('removeFile chỉ xóa trong lich-su/, không bao giờ động tới anh/ hay file khác', async () => {
  const root = await cleanRoot();
  await rawWrite(root, 'ban-thu/anh/x.webp', 'IMG');
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'MOI');
  await rawWrite(root, 'ban-thu/lich-su/2026-01-01.json', 'H');
  await rejects(removeFile(root, TEST, 'ban-thu/anh/x.webp'), /lich-su/);
  await rejects(removeFile(root, TEST, 'ban-thu/moi-nhat.json'), /lich-su/);
  equal(await rawRead(root, 'ban-thu/anh/x.webp'), 'IMG');
  equal(await rawRead(root, 'ban-thu/moi-nhat.json'), 'MOI');
  await removeFile(root, TEST, 'ban-thu/lich-su/2026-01-01.json');
  equal(await rawRead(root, 'ban-thu/lich-su/2026-01-01.json'), null);
});

test('đọc: không có file hay thư mục thì trả null và []; bản thật không đọc ban-thu/', async () => {
  const root = await cleanRoot();
  equal(await readText(root, TEST, 'ban-thu/thong-tin.json'), null);
  deepEqual(await listNames(root, TEST, 'ban-thu/anh'), []);
  await rawWrite(root, 'ban-thu/thong-tin.json', 'X');
  equal(await readText(root, TEST, 'ban-thu/thong-tin.json'), 'X');
  await rejects(readText(root, REAL, 'ban-thu/thong-tin.json'), /ban-thu/);
  await rejects(listNames(root, REAL, 'ban-thu/anh'), /ban-thu/);
});

test('classifyFsError phân loại lỗi', () => {
  equal(classifyFsError({ name: 'NotFoundError' }), 'not-found');
  equal(classifyFsError({ name: 'NotAllowedError' }), 'permission');
  equal(classifyFsError({ name: 'SecurityError' }), 'permission');
  equal(classifyFsError(new Error('lạ')), 'error');
});

// ---------- runBackup ----------
test('backup ghi đủ các file', async () => {
  const { root } = await seed();
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, true);
  match(result.at, /^\d{4}-\d{2}-\d{2}T/);

  const collection = await getCollection();
  const info = parseInfo(await rawRead(root, 'ban-thu/thong-tin.json'));
  ok(info, 'thong-tin.json đọc được');
  equal(info.collectionId, collection.collectionId);
  equal(info.deviceId, await getLocal('deviceId'));
  equal(info.environment, 'ban-thu');
  deepEqual(info.counts, { decks: 1, notes: 1, cards: 1, reviewLogs: 1, media: 1 });

  const parsed = parseBackupText(await rawRead(root, 'ban-thu/moi-nhat.json'));
  ok(parsed.ok);
  equal(validateBackup(parsed.backup).ok, true);
  deepEqual(parsed.backup.counts, { decks: 1, notes: 1, cards: 1, reviewLogs: 1, media: 1 });
  equal(parsed.backup.environment, 'ban-thu');
  equal(parsed.backup.media[0].file, mediaFilePath({ id: IMAGE_ID, mime: 'image/webp' }));

  ok((await rawRead(root, 'ban-thu/' + dailyFileName(new Date()))) !== null, 'có file lịch sử của hôm nay');
  deepEqual(await rawBytes(root, `ban-thu/anh/${IMAGE_ID}.webp`), IMAGE_BYTES);
  equal((await getBackupState()).dirty, false);
  equal((await getBackupState()).lastError, null);
  ok((await getBackupState()).lastSuccessAt);
});

test('ảnh đã có trong anh/ thì không ghi lại', async () => {
  const { root } = await seed();
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  await rawWrite(root, `ban-thu/anh/${IMAGE_ID}.webp`, new Uint8Array([9, 9, 9]));
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  deepEqual(await rawBytes(root, `ban-thu/anh/${IMAGE_ID}.webp`), [9, 9, 9]);
});

test('backup lần hai trong ngày không tạo thêm file lịch sử', async () => {
  const { root } = await seed();
  await runBackup({ reason: 'manual', root, env: TEST });
  const daily = 'ban-thu/' + dailyFileName(new Date());
  const firstDaily = await rawRead(root, daily);
  await createDeck({ name: 'Môn mới', parentId: null });
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  equal((await rawNames(root, 'ban-thu/lich-su')).length, 1);
  equal(await rawRead(root, daily), firstDaily); // file ngày giữ bản đầu tiên
  equal(parseBackupText(await rawRead(root, 'ban-thu/moi-nhat.json')).backup.counts.decks, 2);
});

test('dọn lịch sử cũ', async () => {
  const { root } = await seed();
  const initial = [];
  for (let back = 40; back >= 1; back--) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    const name = dailyFileName(d).replace('lich-su/', '');
    initial.push(name);
    await rawWrite(root, `ban-thu/lich-su/${name}`, '{}');
  }
  const truoc = 'truoc-khoi-phuc-2020-01-01-0900.json';
  await rawWrite(root, `ban-thu/lich-su/${truoc}`, 'GIU');
  initial.push(truoc);

  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  const today = dailyFileName(new Date()).replace('lich-su/', '');
  const all = [...initial, today];
  const pruned = new Set(planHistoryPrune(all));
  ok(pruned.size > 0, 'phải có file bị dọn');
  deepEqual(await rawNames(root, 'ban-thu/lich-su'), all.filter((n) => !pruned.has(n)).sort());
  equal(await rawRead(root, `ban-thu/lich-su/${truoc}`), 'GIU');
});

test('thay đổi trong lúc đang backup thì cờ chưa backup vẫn bật', async () => {
  const { root } = await seed();
  const result = await runBackup({
    reason: 'manual', root, env: TEST,
    // Thay đổi xảy ra đúng lúc sau khi đọc dữ liệu, trước khi ghi file (không phụ thuộc thời gian).
    afterDump: async () => { await createDeck({ name: 'Thêm giữa chừng', parentId: null }); },
  });
  equal(result.ok, true);
  const state = await getBackupState();
  equal(state.dirty, true);
  ok(state.lastSuccessAt, 'lần ghi vẫn tính là thành công');
  // Bản vừa ghi là bản đã đọc từ trước thay đổi, nên chưa có thư mục mới
  equal(parseBackupText(await rawRead(root, 'ban-thu/moi-nhat.json')).backup.counts.decks, 1);
  equal((await getDb().getAll('decks')).length, 2);
});

test('gọi runBackup nhiều lần cùng lúc: chạy lần đầu, rồi đúng một lần nữa', async () => {
  const { root } = await seed();
  let statusEvents = 0;
  const onStatus = () => { statusEvents++; };
  appEvents.addEventListener('backup-status', onStatus);
  try {
    const results = await Promise.all([1, 2, 3, 4].map(() => runBackup({ reason: 'manual', root, env: TEST })));
    for (const r of results) equal(r.ok, true);
    equal(statusEvents, 2);
  } finally {
    appEvents.removeEventListener('backup-status', onStatus);
  }
});

test('thư mục có bộ dữ liệu khác: dừng, không ghi gì', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-khac' }));
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'CU');
  const before = await snapshot(root);
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'collection-mismatch');
  equal(await rawRead(root, 'ban-thu/moi-nhat.json'), 'CU');
  deepEqual(await snapshot(root), before);
  const state = await getBackupState();
  equal(state.lastError.kind, 'collection-mismatch');
  equal(state.dirty, true);
});

test('máy khác đã thành máy chính: dừng, không ghi gì', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ deviceId: 'may-khac' }));
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'CU');
  const before = await snapshot(root);
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'device-mismatch');
  deepEqual(await snapshot(root), before);
  equal((await getBackupState()).lastError.kind, 'device-mismatch');
});

test('giành quyền máy chính: ghi được, thong-tin.json mang deviceId của máy này', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ deviceId: 'may-khac' }));
  await setBackupFlags({ claimPending: true });
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, true);
  equal(parseInfo(await rawRead(root, 'ban-thu/thong-tin.json')).deviceId, await getLocal('deviceId'));
  equal((await getBackupState()).claimPending, false);
});

test('ghi đè một lần: chép moi-nhat.json cũ sang truoc-ghi-de-…, không đè file truoc-… có sẵn', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-khac' }));
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'CU');
  const existing = 'ban-thu/' + beforeOverwriteFileName(new Date());
  await rawWrite(root, existing, 'DA-CO');
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-khac' });
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, true);
  equal(await rawRead(root, existing), 'DA-CO');
  const copies = [];
  for (const name of await rawNames(root, 'ban-thu/lich-su')) {
    if (name.startsWith('truoc-ghi-de-') && (await rawRead(root, `ban-thu/lich-su/${name}`)) === 'CU') copies.push(name);
  }
  equal(copies.length, 1, 'bản CU được giữ nguyên văn trong một file truoc-ghi-de-…');
  equal((await getBackupState()).overwriteOnce, false);
  equal(parseInfo(await rawRead(root, 'ban-thu/thong-tin.json')).collectionId, (await getCollection()).collectionId);
});

test('ghi đè: bản moi-nhat.json cũ được chép sang lich-su/truoc-ghi-de-… rồi mới ghi', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-khac' }));
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'CU');
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-khac' });
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, true);
  const copies = (await rawNames(root, 'ban-thu/lich-su')).filter((n) => /^truoc-ghi-de-.*\.json$/.test(n));
  equal(copies.length, 1);
  equal(await rawRead(root, `ban-thu/lich-su/${copies[0]}`), 'CU');
  equal(parseInfo(await rawRead(root, 'ban-thu/thong-tin.json')).collectionId, (await getCollection()).collectionId);
  equal(parseBackupText(await rawRead(root, 'ban-thu/moi-nhat.json')).backup.collectionId, (await getCollection()).collectionId);
  equal((await getBackupState()).overwriteOnce, false);
});

test('ghi đè chỉ có hiệu lực một lần', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-khac' }));
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-khac' });
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-khac' }));
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'collection-mismatch');
});

test('quyền ghi đè của bộ dữ liệu X không áp dụng cho bộ dữ liệu Y', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', await otherInfo({ collectionId: 'bo-du-lieu-Y' }));
  await rawWrite(root, 'ban-thu/moi-nhat.json', 'CU');
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-X' });
  const before = await snapshot(root);
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'collection-mismatch');
  deepEqual(await snapshot(root), before);
});

test('chọn (lưu) thư mục backup làm mất quyền ghi đè', async () => {
  const { root } = await seed();
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-X', claimPending: true });
  await saveFolder(root);
  const state = await getBackupState();
  equal(state.overwriteOnce, false);
  equal(state.claimPending, true, 'chỉ đổi quyền ghi đè');
});

test('thong-tin.json rỗng, moi-nhat.json của bộ dữ liệu X, được phép ghi đè X: ghi được, bản cũ được chép', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', '');
  const old = JSON.stringify({ format: 'flashcard-backup', collectionId: 'bo-du-lieu-X' });
  await rawWrite(root, 'ban-thu/moi-nhat.json', old);
  await setBackupFlags({ overwriteOnce: 'bo-du-lieu-X' });
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  const copies = (await rawNames(root, 'ban-thu/lich-su')).filter((n) => n.startsWith('truoc-ghi-de-'));
  equal(copies.length, 1);
  equal(await rawRead(root, `ban-thu/lich-su/${copies[0]}`), old);
});

test('thư mục backup bị xóa hoặc Drive chưa chạy: báo not-found, giữ cờ chưa backup', async () => {
  const root = await cleanRoot();
  await openDatabase();
  const sub = await root.getDirectoryHandle('drive', { create: true });
  await createDeck({ name: 'A', parentId: null });
  await root.removeEntry('drive', { recursive: true });
  const result = await runBackup({ reason: 'manual', root: sub, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'not-found');
  const state = await getBackupState();
  equal(state.dirty, true);
  equal(state.lastError.kind, 'not-found');
  deepEqual(await rawNames(root, ''), []); // không tạo lại thư mục đã bị xóa
});

test('bản thật ghi vào ban-that/, không đụng ban-thu/', async () => {
  const { root } = await seed();
  const result = await runBackup({ reason: 'manual', root, env: REAL });
  equal(result.ok, true);
  ok((await rawRead(root, 'ban-that/moi-nhat.json')) !== null);
  equal(parseBackupText(await rawRead(root, 'ban-that/moi-nhat.json')).backup.environment, 'ban-that');
  deepEqual(await rawNames(root, ''), ['ban-that']);
});

test('môi trường không rõ: unknown-env, không ghi gì và không ghi vào lastError', async () => {
  const { root } = await seed();
  const result = await runBackup({ reason: 'manual', root, env: detectEnvironment({ hostname: 'example.com' }) });
  equal(result.ok, false);
  equal(result.kind, 'unknown-env');
  deepEqual(await rawNames(root, ''), []);
  equal((await getBackupState()).lastError, null);
});

test('chưa chọn thư mục: no-folder, không ghi vào lastError', async () => {
  await cleanRoot();
  await openDatabase();
  await createDeck({ name: 'A', parentId: null });
  const result = await runBackup({ reason: 'manual', env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'no-folder');
  equal((await getBackupState()).lastError, null);
  equal((await getBackupState()).dirty, true);
});

test('setBackupFlags chỉ đổi phần được nêu', async () => {
  await cleanRoot();
  await openDatabase();
  await setBackupFlags({ claimPending: true });
  deepEqual(await getBackupState(), { dirty: false, lastSuccessAt: null, lastError: null, claimPending: true, overwriteOnce: false });
});

// ---------- File 0 byte: lần ghi trước bị ngắt, coi như chưa có (design 9.7 quy tắc 2, 3, 4) ----------
test('ảnh 0 byte trong anh/ được ghi lại bằng ảnh thật', async () => {
  const { root } = await seed();
  await rawWrite(root, `ban-thu/anh/${IMAGE_ID}.webp`, '');
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  deepEqual(await rawBytes(root, `ban-thu/anh/${IMAGE_ID}.webp`), IMAGE_BYTES);
});

test('file lịch sử của ngày 0 byte được ghi lại', async () => {
  const { root } = await seed();
  const daily = 'ban-thu/' + dailyFileName(new Date());
  await rawWrite(root, daily, '');
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  const parsed = parseBackupText(await rawRead(root, daily));
  ok(parsed.ok && validateBackup(parsed.backup).ok, 'file ngày là một backup hợp lệ');
});

test('thong-tin.json rỗng và chưa có moi-nhat.json: coi là thư mục mới, ghi bình thường', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', '');
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  ok(parseInfo(await rawRead(root, 'ban-thu/thong-tin.json')), 'thong-tin.json giờ hợp lệ');
});

test('thong-tin.json rỗng, moi-nhat.json cùng bộ dữ liệu: ghi được', async () => {
  const { root } = await seed();
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  await rawWrite(root, 'ban-thu/thong-tin.json', '   \n');
  equal((await runBackup({ reason: 'manual', root, env: TEST })).ok, true);
  ok(parseInfo(await rawRead(root, 'ban-thu/thong-tin.json')));
});

test('thong-tin.json rỗng, moi-nhat.json của bộ dữ liệu khác: dừng, không ghi gì', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', '');
  await rawWrite(root, 'ban-thu/moi-nhat.json', JSON.stringify({ format: 'flashcard-backup', collectionId: 'bo-du-lieu-khac' }));
  const before = await snapshot(root);
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'collection-mismatch');
  deepEqual(await snapshot(root), before);
});

test('thong-tin.json hỏng và moi-nhat.json hỏng: dừng với kind error, không ghi gì', async () => {
  const { root } = await seed();
  await rawWrite(root, 'ban-thu/thong-tin.json', 'khong phai json');
  await rawWrite(root, 'ban-thu/moi-nhat.json', '{ cắt dở');
  const before = await snapshot(root);
  const result = await runBackup({ reason: 'manual', root, env: TEST });
  equal(result.ok, false);
  equal(result.kind, 'error');
  equal(result.message, 'File thong-tin.json trong thư mục backup bị hỏng. Hãy xóa file đó rồi bấm “Backup ngay”.');
  deepEqual(await snapshot(root), before);
  equal((await getBackupState()).dirty, true);
});

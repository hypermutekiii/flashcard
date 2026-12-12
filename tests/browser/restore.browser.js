// Test xuất file backup và khôi phục (js/data/restore.js) trên IndexedDB và OPFS thật.
// Runner xóa IndexedDB trước mỗi test nhưng KHÔNG xóa OPFS, nên mỗi test dùng OPFS tự dọn ở đầu (cleanRoot).
import { test } from './runner.js';
import { equal, deepEqual, ok, match, rejects } from './assert.js';
import { newNote } from '../../js/core/notes.js';
import { detectEnvironment } from '../../js/env.js';
import { parseBackupText, validateBackup } from '../../js/core/backup-format.js';
import { beforeRestoreFileName } from '../../js/core/backup-policy.js';
import { openDatabase, getDb } from '../../js/data/db.js';
import { getLocal } from '../../js/data/local.js';
import { getCollection, saveSettings } from '../../js/data/meta.js';
import { createDeck } from '../../js/data/decks.js';
import { saveNote, deleteNote } from '../../js/data/notes.js';
import { recordReview } from '../../js/data/review-logs.js';
import { saveMedia, getMediaBlob } from '../../js/data/media.js';
import { readDump } from '../../js/data/dump.js';
import { readText } from '../../js/data/backup-folder.js';
import { runBackup, getBackupState, writeSnapshot } from '../../js/data/backup.js';
import { exportBackupText, prepareFromText, prepareFromFolder, replaceAllData } from '../../js/data/restore.js';
import { mount as mountRestore } from '../../js/ui/screens/restore.js';
import { appState } from '../../js/app-state.js';
import { withPage, waitFor, waitDialog, clickText } from './ui-helpers.js';

const TEST = detectEnvironment({ hostname: 'localhost' });
const REAL = detectEnvironment({ hostname: 'hypermutekiii.github.io' });
const NOW = '2026-12-10T13:00:00.000Z';
const IMAGES = [
  { id: 'a'.repeat(64), bytes: [1, 2, 3, 4, 5, 250, 251] },
  { id: 'b'.repeat(64), bytes: [9, 8, 7, 0, 255, 128] },
];

async function cleanRoot() {
  const root = await navigator.storage.getDirectory();
  for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  return root;
}

async function dirAt(root, relDir) {
  let dir = root;
  for (const part of relDir.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part);
  return dir;
}

// Mọi file trong một thư mục (đệ quy): đường dẫn → kích thước.
async function listSizes(root, relDir) {
  const out = {};
  for await (const [name, handle] of (await dirAt(root, relDir)).entries()) {
    if (handle.kind === 'directory') Object.assign(out, await listSizes(root, `${relDir}/${name}`));
    else out[`${relDir}/${name}`] = (await handle.getFile()).size;
  }
  return out;
}

// Mở DB; 1 thư mục, 2 ghi chú 2 chiều (mỗi ghi chú 1 ảnh), vài lần ôn, cài đặt riêng.
async function seed() {
  const root = await cleanRoot();
  await openDatabase();
  const deck = await createDeck({ name: 'Trường điện từ', parentId: null });
  const created = [];
  for (const [i, img] of IMAGES.entries()) {
    const note = newNote({
      type: 'basic-reverse', deckId: deck.id, tags: '',
      fields: { front: `Sơ đồ ${i} ![](media:${img.id})`, back: 'Đáp án', extra: '' },
    }, NOW);
    const res = await saveNote(note);
    created.push(...res.created);
    await saveMedia({
      id: img.id, blob: new Blob([new Uint8Array(img.bytes)], { type: 'image/webp' }),
      mime: 'image/webp', width: 10, height: 20, bytes: img.bytes.length, createdAt: NOW,
    });
  }
  for (const card of created.slice(0, 3)) {
    await recordReview(card, {
      id: crypto.randomUUID(), cardId: card.id, noteId: card.noteId, reviewedAt: NOW, rating: 3, durationMs: 4000,
      fsrsLog: { state: 0, due: NOW, stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0 },
    });
  }
  await saveSettings({ newCardsPerDay: 30 });
  return { root, deck, notes: await getDb().getAll('notes') };
}

async function bytesOf(id) {
  return [...new Uint8Array(await (await getMediaBlob(id)).arrayBuffer())];
}

test('xuất rồi khôi phục: dữ liệu y như trước', async () => {
  const { notes } = await seed();
  const before = await readDump();
  const text = await exportBackupText();
  await deleteNote(notes[0].id);
  await saveSettings({ newCardsPerDay: 10 });
  const prepared = await prepareFromText(text);
  ok(prepared.ok, 'file xuất ra phải qua kiểm tra');
  await replaceAllData(prepared);
  deepEqual(await readDump(), before);
  for (const img of IMAGES) deepEqual(await bytesOf(img.id), img.bytes);
});

test('file hỏng hoặc từ bản app mới hơn: từ chối, dữ liệu hiện tại còn nguyên', async () => {
  await seed();
  const before = await readDump();
  const text = await exportBackupText();
  const cut = await prepareFromText(text.slice(0, Math.floor(text.length / 2)));
  equal(cut.ok, false);
  const newer = JSON.parse(text);
  newer.schemaVersion = 99;
  const refused = await prepareFromText(JSON.stringify(newer));
  equal(refused.ok, false);
  equal(refused.reason, 'Backup này từ bản app mới hơn. Hãy cập nhật app trước.');
  deepEqual(await readDump(), before);
});

test('khôi phục lỗi giữa chừng: dữ liệu cũ còn nguyên', async () => {
  const { notes } = await seed();
  const text = await exportBackupText();
  await deleteNote(notes[0].id); // dữ liệu hiện tại khác bản backup, để thấy rõ nó không bị thay
  const before = await readDump();
  const prepared = await prepareFromText(text);
  ok(prepared.ok);
  const realAdd = IDBObjectStore.prototype.add;
  let calls = 0;
  IDBObjectStore.prototype.add = function (...args) {
    calls++;
    if (calls === 5) throw new Error('Lỗi giả lập ở lần ghi thứ 5');
    return realAdd.apply(this, args);
  };
  try {
    await rejects(replaceAllData(prepared), /Lỗi giả lập/);
  } finally {
    IDBObjectStore.prototype.add = realAdd;
  }
  ok(calls >= 5, 'phải ghi tới lần thứ 5');
  deepEqual(await readDump(), before);
});

test('sau khôi phục: mang collectionId của backup, giữ deviceId, chờ giành quyền máy chính', async () => {
  await seed();
  const text = await exportBackupText();
  const backup = JSON.parse(text);
  backup.collectionId = crypto.randomUUID();
  const prepared = await prepareFromText(JSON.stringify(backup));
  ok(prepared.ok);
  const deviceId = await getLocal('deviceId');
  await replaceAllData(prepared);
  equal((await getCollection()).collectionId, backup.collectionId);
  equal(await getLocal('deviceId'), deviceId);
  const state = await getBackupState();
  equal(state.claimPending, true);
  equal(state.dirty, true);
});

test('khôi phục từ thư mục: thiếu ảnh thì cảnh báo, vẫn khôi phục được', async () => {
  const { root } = await seed();
  const result = await runBackup({ root, env: TEST });
  ok(result.ok, result.message);
  const before = await readDump();
  const anh = await (await dirAt(root, 'ban-thu')).getDirectoryHandle('anh');
  const files = [];
  for await (const name of anh.keys()) files.push(name);
  await anh.removeEntry(files[0]);

  const prepared = await prepareFromFolder({ root, env: TEST, relPath: 'ban-thu/moi-nhat.json' });
  ok(prepared.ok, prepared.reason);
  ok(prepared.warnings.some((w) => /không tìm thấy trong thư mục anh/.test(w)), 'cần cảnh báo thiếu ảnh');
  equal(prepared.mediaBlobs.size, IMAGES.length - 1);
  await replaceAllData(prepared);
  const after = await readDump();
  equal(after.notes.length, before.notes.length);
  equal(after.media.length, IMAGES.length - 1);
});

test('dữ liệu hiện tại được ghi vào lich-su/truoc-khoi-phuc-… trước khi khôi phục', async () => {
  const { root } = await seed();
  const rel = 'ban-thu/' + beforeRestoreFileName(new Date());
  await writeSnapshot({ root, env: TEST, relPath: rel });
  const text = await readText(root, TEST, rel);
  const parsed = parseBackupText(text);
  ok(parsed.ok);
  ok(validateBackup(parsed.backup).ok);
  const dump = await readDump();
  deepEqual(parsed.backup.counts, {
    decks: dump.decks.length, notes: dump.notes.length, cards: dump.cards.length,
    reviewLogs: dump.reviewLogs.length, media: dump.media.length,
  });
});

test('bản thử đọc được ban-that/ để thử khôi phục nhưng không ghi gì vào đó', async () => {
  const { root } = await seed();
  const real = await runBackup({ root, env: REAL });
  ok(real.ok, real.message);
  const before = await listSizes(root, 'ban-that');
  ok(Object.keys(before).length >= 4, 'ban-that/ phải có file');

  const prepared = await prepareFromFolder({ root, env: TEST, relPath: 'ban-that/moi-nhat.json' });
  ok(prepared.ok, prepared.reason);
  await writeSnapshot({ root, env: TEST, relPath: 'ban-thu/' + beforeRestoreFileName(new Date()) });
  await replaceAllData(prepared);
  deepEqual(await listSizes(root, 'ban-that'), before);
});

test('bản thật không đọc ban-thu/', async () => {
  const { root } = await seed();
  ok((await runBackup({ root, env: TEST })).ok);
  const prepared = await prepareFromFolder({ root, env: REAL, relPath: 'ban-thu/moi-nhat.json' });
  equal(prepared.ok, false);
  match(prepared.reason, /./);
});

test('file một mình (không có ảnh bên trong): cảnh báo riêng, vẫn khôi phục', async () => {
  const { root } = await seed();
  ok((await runBackup({ root, env: TEST })).ok);
  const text = await readText(root, TEST, 'ban-thu/moi-nhat.json');
  const prepared = await prepareFromText(text);
  ok(prepared.ok, prepared.reason);
  ok(prepared.warnings.includes(`${IMAGES.length} ảnh không có trong file; thẻ sẽ hiện [thiếu ảnh]. Hãy khôi phục từ thư mục backup để có đủ ảnh.`));
  equal(prepared.mediaBlobs.size, 0);
});

// ---------- Màn hình khôi phục thật, chưa có thư mục backup (design 9.7 quy tắc 10) ----------
// Mở màn hình, chọn file backup (có 2 ghi chú) trong khi app chỉ còn 1, bấm Khôi phục và đồng ý.
// Không để test tải file thật về máy: bấm link tải chỉ được ghi lại tên file.
async function withRestoreScreen(fn) {
  const { notes } = await seed();
  const text = await exportBackupText();
  await deleteNote(notes[0].id);
  const realClick = HTMLAnchorElement.prototype.click;
  const realEnv = appState.env;
  const downloads = [];
  HTMLAnchorElement.prototype.click = function () { if (this.download) downloads.push(this.download); else realClick.call(this); };
  appState.env = TEST;
  try {
    await withPage(async (root) => {
      const screen = await mountRestore(root);
      try {
        const input = root.querySelector('input[type=file]');
        const data = new DataTransfer();
        data.items.add(new File([text], 'backup.json', { type: 'application/json' }));
        input.files = data.files;
        input.dispatchEvent(new Event('change'));
        const go = await waitFor(() => root.querySelector('.restore__go'), 'bảng tóm tắt');
        go.click();
        clickText(await waitDialog('Khôi phục'), 'Khôi phục');
        clickText(await waitDialog('Backup của bản thử'), 'Vẫn khôi phục');
        await fn({ root, go, downloads });
      } finally { screen.unmount(); }
    });
  } finally {
    HTMLAnchorElement.prototype.click = realClick;
    appState.env = realEnv;
  }
}
const ASK_DOWNLOADED = 'Đã thấy file trong thư mục Tải xuống chưa?';

test('khôi phục khi chưa có thư mục backup: hỏi đã thấy file tải về chưa; “Dừng lại” thì chưa thay gì', async () => {
  await withRestoreScreen(async ({ root, go, downloads }) => {
    const before = await readDump();
    const dialog = await waitDialog(ASK_DOWNLOADED);
    equal(downloads.length, 1);
    ok(dialog.textContent.includes(downloads[0]), 'hộp thoại nêu tên file');
    equal((await readDump()).notes.length, 1, 'chưa xác nhận thì chưa thay');
    clickText(dialog, 'Dừng lại');
    await waitFor(() => !go.disabled, 'màn hình bấm lại được');
    deepEqual(await readDump(), before);
    equal(go.textContent, 'Khôi phục');
    ok(root.textContent.includes('Chưa khôi phục gì'), 'nói rõ là chưa thay gì');
  });
});

test('khôi phục khi chưa có thư mục backup: “Đã có file, tiếp tục” thì thay dữ liệu', async () => {
  await withRestoreScreen(async () => {
    clickText(await waitDialog(ASK_DOWNLOADED), 'Đã có file, tiếp tục');
    await waitFor(async () => (await readDump()).notes.length === 2, 'khôi phục xong');
    await waitFor(() => location.hash === '#/', 'về trang chính');
  });
});

test('thay dữ liệu xong mà bước sau lỗi: không được nói “Dữ liệu hiện tại không bị đụng tới”', async () => {
  await withRestoreScreen(async ({ root }) => {
    const realAppend = Element.prototype.append;
    Element.prototype.append = function (...nodes) {
      if (nodes[0]?.textContent === 'Đã khôi phục' && nodes[0].classList?.contains('toast')) throw new Error('lỗi giả sau khi thay');
      return realAppend.apply(this, nodes);
    };
    try {
      clickText(await waitDialog(ASK_DOWNLOADED), 'Đã có file, tiếp tục');
      const error = await waitFor(() => [...root.querySelectorAll('.restore__error')].find((e) => !e.hidden), 'câu báo');
      equal((await readDump()).notes.length, 2, 'dữ liệu đã được thay');
      ok(!error.textContent.includes('không bị đụng tới'), error.textContent);
      ok(error.textContent.includes('Đã khôi phục xong'), error.textContent);
    } finally { Element.prototype.append = realAppend; }
  });
});

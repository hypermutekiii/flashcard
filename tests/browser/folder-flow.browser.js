// Test các hộp thoại chọn thư mục backup (js/ui/components/backup-folder-flow.js) với thư mục OPFS thật:
// bấm nút thật trong hộp thoại, rồi xem thư mục và trạng thái backup.
import { test } from './runner.js';
import { equal, deepEqual, ok } from './assert.js';
import { withPage, waitDialog, waitFor, clickText } from './ui-helpers.js';
import { appState } from '../../js/app-state.js';
import { detectEnvironment } from '../../js/env.js';
import { newNote } from '../../js/core/notes.js';
import { buildInfo } from '../../js/core/backup-format.js';
import { openDatabase } from '../../js/data/db.js';
import { getLocal } from '../../js/data/local.js';
import { getCollection } from '../../js/data/meta.js';
import { createDeck } from '../../js/data/decks.js';
import { saveNote } from '../../js/data/notes.js';
import { getSavedFolder, saveFolder } from '../../js/data/backup-folder.js';
import { runBackup, getBackupState } from '../../js/data/backup.js';
import { chooseBackupFolderFlow, resolveBackupMismatch } from '../../js/ui/components/backup-folder-flow.js';

const TEST = detectEnvironment({ hostname: 'localhost' });
const NOW = '2026-12-10T13:00:00.000Z';
const OTHER_LATEST = 'BAN CUA MAY KIA';
const MOVED = 'Dữ liệu đã chuyển sang máy khác';

async function rawWrite(dir, relPath, text) {
  const parts = relPath.split('/');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
  const w = await (await dir.getFileHandle(parts.at(-1), { create: true })).createWritable();
  await w.write(text);
  await w.close();
}

// Mọi file trong thư mục: đường dẫn → nội dung.
async function files(dir, prefix = '') {
  const out = {};
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind === 'directory') Object.assign(out, await files(handle, `${prefix}${name}/`));
    else out[prefix + name] = await (await handle.getFile()).text();
  }
  return out;
}

// DB có một thẻ (trừ khi `empty`), thư mục "drive" trong OPFS đóng vai thư mục Google Drive mà người dùng chọn.
async function setup({ empty = false } = {}) {
  await openDatabase();
  if (!empty) {
    const deck = await createDeck({ name: 'Trường điện từ', parentId: null });
    await saveNote(newNote({ type: 'basic', deckId: deck.id, tags: '', fields: { front: 'Hỏi', back: 'Đáp', extra: '' } }, NOW));
  }
  return (await navigator.storage.getDirectory()).getDirectoryHandle('drive', { create: true });
}

// Thư mục mà MÁY KHÁC của cùng bộ dữ liệu đang ghi.
async function writtenByOtherMachine(drive) {
  await rawWrite(drive, 'ban-thu/thong-tin.json', JSON.stringify(buildInfo({
    collectionId: (await getCollection()).collectionId, deviceId: 'may-khac', environment: 'ban-thu', appVersion: '1.0.0',
    lastBackupAt: '2026-12-11T09:30:00.000Z', counts: { decks: 1, notes: 4, cards: 4, reviewLogs: 0, media: 0 },
  })));
  await rawWrite(drive, 'ban-thu/moi-nhat.json', OTHER_LATEST);
}

async function withFolderPicked(drive, fn) {
  const realPicker = globalThis.showDirectoryPicker;
  const realEnv = appState.env;
  globalThis.showDirectoryPicker = async () => drive;
  appState.env = TEST;
  try { await withPage(fn); } finally {
    globalThis.showDirectoryPicker = realPicker;
    appState.env = realEnv;
  }
}

test('dữ liệu ở máy khác: hộp thoại nói rõ trong thư mục có gì; Hủy thì không lưu, không ghi gì', async () => {
  const drive = await setup();
  await writtenByOtherMachine(drive);
  const before = await files(drive);
  await withFolderPicked(drive, async () => {
    const flow = chooseBackupFolderFlow();
    const dialog = await waitDialog(MOVED);
    const message = dialog.querySelector('.sheet__message').textContent;
    ok(message.startsWith('Backup trong thư mục: 4 thẻ, lần cuối '), message);
    ok(message.includes('Thẻ mới tạo ở máy kia chưa có trên máy này'), message);
    ok(message.includes('bản của máy kia được giữ lại trong lich-su/'), message);
    deepEqual([...dialog.querySelectorAll('button')].map((b) => b.textContent),
      ['Khôi phục từ backup này', 'Dùng dữ liệu của máy này', 'Hủy']);
    clickText(dialog, 'Hủy');
    await flow;
  });
  deepEqual(await files(drive), before);
  equal(await getSavedFolder(), null, 'chưa lưu thư mục');
  equal((await getBackupState()).claimPending, false, 'không giành quyền máy chính');
});

test('dữ liệu ở máy khác, chọn “Dùng dữ liệu của máy này”: backup được, bản của máy kia còn trong lich-su/', async () => {
  const drive = await setup();
  await writtenByOtherMachine(drive);
  await withFolderPicked(drive, async () => {
    const flow = chooseBackupFolderFlow();
    clickText(await waitDialog(MOVED), 'Dùng dữ liệu của máy này');
    await flow;
  });
  const after = await files(drive);
  const copies = Object.keys(after).filter((name) => name.startsWith('ban-thu/lich-su/truoc-ghi-de-'));
  deepEqual(copies.map((name) => after[name]), [OTHER_LATEST]);
  equal(JSON.parse(after['ban-thu/moi-nhat.json']).counts.cards, 1);
  equal(JSON.parse(after['ban-thu/thong-tin.json']).deviceId, await getLocal('deviceId'));
});

test('nút ở dòng trạng thái, chọn “Khôi phục từ backup này”: mở màn hình khôi phục, không ghi gì', async () => {
  const drive = await setup();
  await writtenByOtherMachine(drive);
  await saveFolder(drive);
  equal((await runBackup({ reason: 'manual', env: TEST })).kind, 'device-mismatch');
  const before = await files(drive);
  await withFolderPicked(drive, async () => {
    const flow = resolveBackupMismatch('device-mismatch');
    clickText(await waitDialog(MOVED), 'Khôi phục từ backup này');
    await flow;
    equal(location.hash, '#/khoi-phuc');
    equal(sessionStorage.getItem('flashcard-restore-source'), 'folder-latest');
  });
  deepEqual(await files(drive), before);
  equal((await getBackupState()).claimPending, false);
});

test('app trống chọn thư mục thiếu thong-tin.json nhưng có backup của bộ khác: mời khôi phục, không ghi đè', async () => {
  const drive = await setup({ empty: true });
  await rawWrite(drive, 'ban-thu/moi-nhat.json', JSON.stringify({
    format: 'flashcard-backup', schemaVersion: 1, collectionId: 'bo-khac', exportedAt: '2026-12-11T09:30:00.000Z', counts: { cards: 3 },
  }));
  const before = await files(drive);
  await withFolderPicked(drive, async () => {
    const flow = chooseBackupFolderFlow();
    const dialog = await waitDialog('Khôi phục từ backup?');
    ok(dialog.textContent.includes('3 thẻ'), dialog.textContent);
    clickText(dialog, 'Không');
    await flow;
    await waitFor(() => !document.querySelector('dialog'), 'hộp thoại đóng');
  });
  deepEqual(await files(drive), before);
});

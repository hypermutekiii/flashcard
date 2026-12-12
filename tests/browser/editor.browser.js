// Test trình soạn thẻ thật (mountEditor trong js/ui/screens/editor.js): dán ảnh rồi lưu ngay, rời màn hình khi chưa lưu.
//
// Lỗi gốc: lưu không chờ ảnh đang xử lý, nên thẻ báo "Đã lưu" mà thiếu ảnh, còn ảnh rơi vào thẻ kế tiếp.
import { test } from './runner.js';
import { equal, deepEqual, ok } from './assert.js';
import { withPage, waitFor, waitDialog, clickText, press, toasts } from './ui-helpers.js';
import { newNote } from '../../js/core/notes.js';
import { findMediaIds } from '../../js/core/media.js';
import { openDatabase, getDb } from '../../js/data/db.js';
import { createDeck } from '../../js/data/decks.js';
import { saveNote, listNotes, getNote } from '../../js/data/notes.js';
import { listMediaMeta } from '../../js/data/media.js';
import { mountEditor } from '../../js/ui/screens/editor.js';

const NOW = '2026-12-10T13:00:00.000Z';

// Ảnh chụp màn hình giả: mỗi `seed` một hình khác nhau. Đủ lớn để việc thu nhỏ và nén mất một lúc như ảnh thật.
async function screenshot(seed = 1, width = 2400, height = 1600) {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `hsl(${(seed * 67 + i * 31) % 360} 70% 50%)`;
    ctx.fillRect((i * 137 * seed) % width, (i * 89) % height, 160, 90);
  }
  return new File([await canvas.convertToBlob({ type: 'image/png' })], `anh-${seed}.png`, { type: 'image/png' });
}
const brokenImage = () => new File(['không phải ảnh'], 'hong.png', { type: 'image/png' });

// Dán như Ctrl+V: sự kiện paste thật, clipboard chỉ có file ảnh.
function paste(textarea, ...files) {
  const data = new DataTransfer();
  for (const f of files) data.items.add(f);
  textarea.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}
function type(textarea, text) {
  textarea.focus();
  textarea.value = text;
  textarea.setSelectionRange(text.length, text.length);
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}
const boxes = (root) => ['front', 'back', 'extra'].map((key) => root.querySelector(`#editor-field-${key}`));
const imagesIdle = (root) => waitFor(() => root.querySelector('.insert-bar__hint').hidden, 'xử lý ảnh xong', 20000);

// Mở trình soạn thẻ thật trên DB có một thư mục (và một ghi chú khi `edit`).
async function withEditor(fn, { edit = false, type: noteType = 'basic' } = {}) {
  await openDatabase();
  const deck = await createDeck({ name: 'Mạch điện tử', parentId: null });
  let noteId = null;
  if (edit) {
    noteId = (await saveNote(newNote({ type: noteType, deckId: deck.id, tags: '', fields: { front: 'Cũ', back: 'Đáp cũ', extra: '' } }, NOW))).note.id;
  }
  await withPage(async (root) => {
    const done = [];
    const editor = await mountEditor(root, { noteId, onDone: (note) => done.push(note) });
    try { await fn({ root, editor, noteId, done }); } finally { editor.unmount(); }
  });
}

test('dán ảnh rồi Ctrl+Enter ngay: thẻ lưu có ảnh, ô của thẻ kế trống', async () => {
  const image = await screenshot();
  await withEditor(async ({ root, done }) => {
    const [front, back] = boxes(root);
    type(front, 'Sơ đồ mạch lọc RC');
    type(back, 'Xem hình');
    paste(back, image);
    press('Enter', { ctrl: true, target: back });
    await waitFor(() => done.length === 1, 'lưu xong');
    await imagesIdle(root);
    const notes = await listNotes();
    equal(notes.length, 1);
    ok(notes[0].fields.back.includes('](media:'), `thẻ đã lưu phải có ảnh, nhận: ${notes[0].fields.back}`);
    equal(notes[0].fields.front, 'Sơ đồ mạch lọc RC');
    deepEqual(boxes(root).map((b) => b.value), ['', '', ''], 'ảnh không được rơi vào thẻ kế');
    deepEqual(boxes(root).map((b) => b.readOnly), [false, false, false], 'lưu xong thì gõ tiếp được');
  });
});

test('ba ảnh, thêm một ảnh nữa trong lúc đang chờ lưu: cả bốn vào đúng thẻ, ô nhập khóa trong lúc chờ', async () => {
  const images = await Promise.all([1, 2, 3, 4].map((n) => screenshot(n)));
  await withEditor(async ({ root, editor }) => {
    const [front, back] = boxes(root);
    type(front, 'Bốn hình');
    type(back, 'Hình:');
    paste(back, ...images.slice(0, 3));
    const saving = editor.save();
    deepEqual(boxes(root).map((b) => b.readOnly), [true, true, true], 'khóa ô nhập: chữ của thẻ kế không lọt vào thẻ này');
    paste(back, images[3]);
    const note = await saving;
    equal(findMediaIds(note.fields.back).length, 4);
    equal((await listMediaMeta()).length, 4);
    deepEqual(boxes(root).map((b) => b.value), ['', '', '']);
  });
});

test('sửa thẻ: dán ảnh rồi lưu ngay thì bản sửa có ảnh', async () => {
  const image = await screenshot(5);
  await withEditor(async ({ root, editor, noteId, done }) => {
    paste(boxes(root)[1], image);
    await editor.save();
    equal(done.length, 1);
    equal(findMediaIds((await getNote(noteId)).fields.back).length, 1);
  }, { edit: true });
});

test('ảnh lỗi trong lúc chờ lưu: không lưu, giữ nguyên chữ; bấm lưu lần nữa thì được', async () => {
  const good = await screenshot(6);
  await withEditor(async ({ root, editor, done }) => {
    const [front, back] = boxes(root);
    type(front, 'Câu hỏi');
    type(back, 'Đáp án');
    paste(back, brokenImage(), good);
    equal(await editor.save(), null);
    equal(done.length, 0);
    equal((await listNotes()).length, 0, 'không lưu thẻ thiếu ảnh');
    equal(front.value, 'Câu hỏi');
    ok(back.value.startsWith('Đáp án') && findMediaIds(back.value).length === 1, 'chữ và ảnh đọc được vẫn còn trong ô');
    equal(front.readOnly, false);
    ok(toasts().some((t) => t.includes('Không đọc được ảnh')), 'có báo ảnh lỗi');
    ok(await editor.save(), 'người dùng xem lại rồi lưu tiếp');
    equal((await listNotes()).length, 1);
  });
});

test('ảnh đang xử lý tính là chưa lưu: rời màn hình thì hỏi', async () => {
  const image = await screenshot(7);
  await withEditor(async ({ root, editor }) => {
    equal(editor.isDirty(), false);
    paste(boxes(root)[1], image);
    equal(editor.isDirty(), true, 'ảnh chưa chèn xong mà rời đi là mất ảnh');
    const leaving = editor.beforeLeave();
    clickText(await waitDialog('Bỏ thay đổi chưa lưu?'), 'Ở lại');
    equal(await leaving, false);
    await imagesIdle(root);
    equal(findMediaIds(boxes(root)[1].value).length, 1);
  });
});

test('bỏ màn hình trong lúc đang chờ ảnh để lưu: không lưu thẻ thiếu ảnh', async () => {
  const image = await screenshot(8);
  await withEditor(async ({ root, editor, done }) => {
    const [front, back] = boxes(root);
    type(front, 'Câu hỏi');
    type(back, 'Đáp án');
    paste(back, image);
    const saving = editor.save();
    editor.unmount();
    root.replaceChildren();
    equal(await saving, null);
    equal(done.length, 0);
    equal((await listNotes()).length, 0);
  });
});

test('đọc thẻ lỗi lúc lưu: có thông báo, chữ còn nguyên', async () => {
  await withEditor(async ({ root, editor, noteId }) => {
    type(boxes(root)[0], 'Mới');
    const db = getDb();
    const real = db.getAllFromIndex;
    db.getAllFromIndex = () => Promise.reject(new Error('lỗi giả khi đọc thẻ'));
    let result;
    try { result = await editor.save().catch((e) => e); } finally { delete db.getAllFromIndex; }
    equal(db.getAllFromIndex, real);
    equal(result, null, 'không ném lỗi ra ngoài');
    ok(toasts().some((t) => t.includes('lỗi giả khi đọc thẻ')), 'phải báo cho người dùng');
    equal(boxes(root)[0].value, 'Mới');
    equal((await getNote(noteId)).fields.front, 'Cũ');
    ok(await editor.save(), 'hết lỗi thì lưu được');
  }, { edit: true });
});

// ---------- Đóng cửa sổ hay tải lại trang khi chưa lưu (design 9.3) ----------
// Trả về true nếu trang xin Edge hỏi lại trước khi đóng.
function closingIsBlocked() {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

test('đóng cửa sổ khi đang gõ dở hay đang xử lý ảnh thì Edge hỏi; đã lưu hoặc đã rời màn hình thì không', async () => {
  const image = await screenshot(9);
  await withEditor(async ({ root, editor }) => {
    const [front, back] = boxes(root);
    equal(closingIsBlocked(), false, 'chưa gõ gì thì không hỏi');
    type(front, 'Đang gõ dở');
    equal(closingIsBlocked(), true);
    type(front, '');
    equal(closingIsBlocked(), false);
    paste(back, image);
    equal(closingIsBlocked(), true, 'ảnh còn đang xử lý');
    await imagesIdle(root);
    type(front, 'Câu hỏi');
    await editor.save();
    equal(closingIsBlocked(), false, 'lưu xong thì không hỏi nữa');
    type(front, 'Thẻ kế');
    editor.unmount(); // nút "Cập nhật" và "Dùng ở đây" tải lại trang sau khi router đã gỡ màn hình soạn thẻ
    equal(closingIsBlocked(), false, 'đã rời màn hình soạn thẻ thì không được chặn tải lại trang');
  });
});

// Test màn hình ôn thật (js/ui/screens/review.js): lỗi hiển thị không làm hỏng phiên, sửa thẻ xong phím vẫn đúng.
import { test } from './runner.js';
import { equal, deepEqual, ok } from './assert.js';
import { withPage, waitFor, waitDialog, topDialog, press } from './ui-helpers.js';
import { appState } from '../../js/app-state.js';
import { newNote } from '../../js/core/notes.js';
import { openDatabase } from '../../js/data/db.js';
import { createDeck } from '../../js/data/decks.js';
import { saveNote } from '../../js/data/notes.js';
import { listReviewLogs } from '../../js/data/review-logs.js';
import { renderCardView } from '../../js/ui/components/card-view.js';
import { mount } from '../../js/ui/screens/review.js';

// Ngoặc lồng nhau quá sâu: KaTeX tràn ngăn xếp và ném RangeError, không phải ParseError nên throwOnError không che được.
const DEPTH = 50000;
const TOO_DEEP = '$' + '{'.repeat(DEPTH) + 'x' + '}'.repeat(DEPTH) + '$';
const question = (root) => root.querySelector('.card-view__question').textContent;

async function seed(...fronts) {
  await openDatabase();
  const deck = await createDeck({ name: 'Trường điện từ', parentId: null });
  for (const [i, front] of fronts.entries()) {
    const createdAt = new Date(Date.UTC(2026, 11, 1, 0, 0, i)).toISOString();
    await saveNote(newNote({ type: 'basic', deckId: deck.id, tags: '', fields: { front, back: 'Đáp ' + i, extra: '' } }, createdAt));
  }
}

test('lỗi hiển thị bất kỳ: ô đó hiện nguyên văn, ô khác vẫn vẽ bình thường', () => {
  const host = document.createElement('div');
  const note = { type: 'basic', fields: { front: TOO_DEEP, back: '**đậm**', extra: '' } };
  renderCardView(host, { note, template: 'forward', showAnswer: true });
  ok(host.querySelector('.card-view__question').textContent === TOO_DEEP, 'hiện nguyên văn chữ của ô');
  equal(host.querySelector('.card-view__main strong').textContent, 'đậm');
});

test('phiên ôn có thẻ không hiển thị được: vẫn lật, chấm và sang thẻ kế', async () => {
  await seed(TOO_DEEP, 'Thẻ thường');
  await withPage(async (root) => {
    const screen = await mount(root);
    try {
      ok(question(root) === TOO_DEEP || question(root) === 'Thẻ thường');
      for (const left of [1, 2]) {
        press(' ');
        press('3');
        await waitFor(async () => (await listReviewLogs()).length === left, 'ghi lần ôn ' + left);
        if (left === 1) await waitFor(() => !root.querySelector('.review__flip').disabled, 'sang thẻ kế');
      }
    } finally { await screen.unmount(); }
  });
});

test('lần vẽ đầu lỗi: isReviewing không kẹt true, phím đã gỡ, có màn hình báo lỗi', async () => {
  await seed('Câu hỏi');
  await withPage(async (root) => {
    const realFocus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function (...args) {
      if (this.classList.contains('review__card')) throw new Error('lỗi vẽ giả');
      return realFocus.apply(this, args);
    };
    let screen = null;
    let thrown = null;
    try { screen = await mount(root); } catch (e) { thrown = e; } finally { HTMLElement.prototype.focus = realFocus; }
    const stuck = appState.isReviewing;
    appState.isReviewing = false; // không để test này hỏng kéo theo test khác
    equal(stuck, false, 'isReviewing kẹt true thì không bao giờ thấy nút "Cập nhật"');
    equal(thrown, null, 'mount không ném lỗi ra ngoài');
    press('e', { target: document.body });
    equal(topDialog(), null, 'phím của màn hình ôn đã gỡ');
    ok(root.textContent.includes('Không hiện được thẻ để ôn'), root.textContent);
    await screen.unmount();
  });
});

test('hủy sửa thẻ xong: Space lật thẻ, không mở lại bảng sửa', async () => {
  await seed('Câu hỏi');
  await withPage(async (root) => {
    const screen = await mount(root);
    try {
      const edit = document.querySelector('#nav-bar [aria-label="Sửa thẻ"]');
      edit.focus();
      edit.click();
      const dialog = await waitDialog('Sửa thẻ');
      await waitFor(() => dialog.querySelector('#editor-field-front'), 'trình soạn thẻ');
      dialog.dispatchEvent(new Event('cancel', { cancelable: true })); // như bấm Esc
      await waitFor(() => !document.querySelector('dialog'), 'bảng sửa đóng');
      await waitFor(() => document.activeElement === root.querySelector('.review__card'), 'focus về thẻ', 1000);
      press(' ');
      ok(root.querySelector('.card-view__main'), 'đã lật sang mặt đáp');
      equal(topDialog(), null);
    } finally { await screen.unmount(); }
  });
});

test('sang thẻ mới thì cuộn về đầu trang', async () => {
  const long = (word) => Array.from({ length: 200 }, (_, i) => word + ' ' + i).join('\n\n');
  await seed(long('Dòng'), long('Dòng'));
  await withPage(async (root) => {
    const screen = await mount(root);
    try {
      press(' ');
      window.scrollTo(0, 1500);
      ok(window.scrollY > 1000, 'trang phải cuộn được');
      press('3');
      await waitFor(() => !root.querySelector('.card-view__main') && !root.querySelector('.review__flip').disabled, 'thẻ kế');
      deepEqual([window.scrollX, window.scrollY], [0, 0]);
    } finally { await screen.unmount(); window.scrollTo(0, 0); }
  });
});

// Test bảng trượt (js/ui/components/dialog.js) trong trình duyệt thật: focus và con trỏ gõ sau khi đóng hộp.
//
// Lỗi gốc (thử Mốc 2): mở trình soạn thẻ lần đầu, hộp "Thư mục mới" tự mở; gõ đường dẫn, Enter, rồi gõ mặt trước
// thì các phím chữ không vào ô (mất chữ đầu). Ô có focus nhưng con trỏ gõ của trang vẫn ở chỗ khác.
// document.execCommand('insertText') chèn chữ vào đúng chỗ phím thật chèn (con trỏ gõ của trang), nên dùng nó để thử.
import { test } from './runner.js';
import { equal, ok } from './assert.js';
import { promptDialog } from '../../js/ui/components/dialog.js';

// Mở hộp nhập chữ từ một ô đang có focus, bấm Đồng ý, chờ hộp đóng hẳn.
async function openAndSubmitPrompt() {
  const answer = promptDialog({ title: 'Thư mục mới', label: 'Đường dẫn', value: 'A > B' });
  document.querySelector('dialog[open] .sheet__input').form.requestSubmit();
  return answer;
}

for (const tag of ['textarea', 'input']) {
  test(`đóng hộp nhập chữ xong, gõ tiếp vào lại đúng ô ${tag} cũ`, async () => {
    const field = document.createElement(tag);
    document.body.append(field);
    try {
      field.focus();
      equal(await openAndSubmitPrompt(), 'A > B');
      ok(document.activeElement === field, 'focus phải về ô cũ');
      document.execCommand('insertText', false, 'Tan');
      equal(field.value, 'Tan', 'chữ gõ sau khi đóng hộp phải vào ô cũ');
    } finally {
      field.remove();
    }
  });
}

test('đóng hộp xong, con trỏ gõ ở đúng vị trí cũ trong ô', async () => {
  const field = document.createElement('textarea');
  field.value = 'xy';
  document.body.append(field);
  try {
    field.focus();
    field.setSelectionRange(1, 1);
    await openAndSubmitPrompt();
    document.execCommand('insertText', false, 'Z');
    equal(field.value, 'xZy');
  } finally {
    field.remove();
  }
});

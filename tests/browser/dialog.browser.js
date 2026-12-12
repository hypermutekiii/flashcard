// Test bảng trượt (js/ui/components/dialog.js) trong trình duyệt thật: focus và con trỏ gõ sau khi đóng hộp.
//
// Lỗi gốc (thử Mốc 2): mở trình soạn thẻ lần đầu, hộp "Thư mục mới" tự mở; gõ đường dẫn, Enter, rồi gõ mặt trước
// thì các phím chữ không vào ô (mất chữ đầu). Ô có focus nhưng con trỏ gõ của trang vẫn ở chỗ khác.
// document.execCommand('insertText') chèn chữ vào đúng chỗ phím thật chèn (con trỏ gõ của trang), nên dùng nó để thử.
import { test } from './runner.js';
import { equal, ok } from './assert.js';
import { promptDialog, typedConfirmDialog } from '../../js/ui/components/dialog.js';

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

// Vài bộ gõ tiếng Việt (và chữ dán từ nơi khác) cho ra dạng NFD: dấu là ký tự riêng. Nhìn giống hệt nhau nhưng so === thì khác.
for (const form of ['NFC', 'NFD']) {
  test(`gõ đúng câu xác nhận ở dạng ${form}: nút Xác nhận bật và bấm được`, async () => {
    const answer = typedConfirmDialog({ title: 'Ghi đè', message: 'Thử', phrase: 'GHI ĐÈ' });
    const dialog = document.querySelector('dialog[open]');
    try {
      const input = dialog.querySelector('.sheet__input');
      const ok1 = [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Xác nhận');
      input.value = 'GHI DE';
      input.dispatchEvent(new Event('input'));
      equal(ok1.disabled, true, 'thiếu dấu thì chưa được');
      input.value = 'GHI ĐÈ'.normalize(form);
      input.dispatchEvent(new Event('input'));
      equal(ok1.disabled, false);
      ok1.click();
      equal(await answer, true);
    } finally {
      if (dialog.open) [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Hủy').click();
    }
  });
}

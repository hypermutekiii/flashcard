import test from 'node:test';
import assert from 'node:assert/strict';
import { matchBinding } from '../js/ui/keys.js';

const ev = (over) => ({ key: '3', ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, isComposing: false,
  targetTag: 'BODY', targetEditable: false, targetIsControl: false, ...over });

test('giữ phím lâu (tự lặp) thì bỏ qua, trừ khi cho phép', () => {
  assert.equal(matchBinding({ key: '3' }, ev({ repeat: true })), false);
  assert.equal(matchBinding({ key: '3', allowRepeat: true }, ev({ repeat: true })), true);
});
test('đang gõ trong ô nhập thì phím một chữ cái không có tác dụng', () => {
  assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', targetTag: 'TEXTAREA' })), false);
  assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', targetEditable: true })), false);
  assert.equal(matchBinding({ key: 'Enter', ctrl: true, allowInInput: true }, ev({ key: 'Enter', ctrlKey: true, targetTag: 'TEXTAREA' })), true);
});
test('bộ gõ tiếng Việt đang ghép chữ thì bỏ qua', () => {
  assert.equal(matchBinding({ key: 'd' }, ev({ key: 'd', isComposing: true })), false);
});
test('chữ cái không phân biệt hoa thường; Ctrl phải khớp đúng', () => {
  assert.equal(matchBinding({ key: 'n' }, ev({ key: 'N' })), true);
  assert.equal(matchBinding({ key: 'n' }, ev({ key: 'n', ctrlKey: true })), false);
  assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'z' })), false);
  assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'Z', ctrlKey: true })), true);
});
test('Cmd (metaKey) tính như Ctrl', () => {
  assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'z', metaKey: true })), true);
});
test('shift chỉ xét khi binding có ghi', () => {
  assert.equal(matchBinding({ key: 'z', ctrl: true }, ev({ key: 'z', ctrlKey: true, shiftKey: true })), true);
  assert.equal(matchBinding({ key: 'z', ctrl: true, shift: true }, ev({ key: 'z', ctrlKey: true })), false);
  assert.equal(matchBinding({ key: 'z', ctrl: true, shift: true }, ev({ key: 'z', ctrlKey: true, shiftKey: true })), true);
});
test('Enter và Space khi đang ở nút hay liên kết thì để trình duyệt tự bấm, trừ khi allowOnControls', () => {
  assert.equal(matchBinding({ key: 'Enter' }, ev({ key: 'Enter', targetTag: 'BUTTON' })), false);
  assert.equal(matchBinding({ key: 'Enter' }, ev({ key: 'Enter', targetTag: 'A' })), false);
  assert.equal(matchBinding({ key: ' ' }, ev({ key: ' ', targetIsControl: true })), false);
  assert.equal(matchBinding({ key: 'Enter', allowOnControls: true }, ev({ key: 'Enter', targetTag: 'BUTTON' })), true);
  assert.equal(matchBinding({ key: 'Enter' }, ev({ key: 'Enter', targetTag: 'BODY' })), true);
  // Phím khác Enter/Space không bị ảnh hưởng
  assert.equal(matchBinding({ key: '3' }, ev({ targetTag: 'BUTTON', targetIsControl: true })), true);
});

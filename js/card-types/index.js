// Danh sách kiểu thẻ. Thứ tự là thứ tự hiện trong giao diện.
import basic from './basic.js';
import basicReverse from './basic-reverse.js';

export const CARD_TYPES = [basic, basicReverse];

export function getCardType(id) {
  return CARD_TYPES.find((t) => t.id === id);
}

// Các `key` bắt buộc mà rỗng sau khi bỏ khoảng trắng.
export function missingRequiredFields(type, fields) {
  return type.fields
    .filter((f) => f.required && String(fields?.[f.key] ?? '').trim() === '')
    .map((f) => f.key);
}

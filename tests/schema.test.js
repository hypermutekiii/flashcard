import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHEMA_VERSION, DB_NAME, STORE_NAMES, DEFAULT_SETTINGS, normalizeSettings } from '../js/core/schema.js';

test('hằng số không đổi', () => {
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(DB_NAME, 'flashcard-app');
  assert.deepEqual(STORE_NAMES, ['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media', 'local']);
});
test('cài đặt mặc định đúng mục 7.3', () => {
  assert.deepEqual(normalizeSettings(), {
    newCardsPerDay: 20, desiredRetention: 0.9, dayStartHour: 4,
    learningSteps: ['1m', '10m'], relearningSteps: ['10m'], maximumInterval: 36500,
    enableFuzz: true, theme: 'auto', reminderEnabled: false, reminderTime: '20:00',
  });
});
test('giữ giá trị đã có, thêm giá trị thiếu, không làm mất khóa lạ', () => {
  const s = normalizeSettings({ newCardsPerDay: 30, khoaLa: 1 });
  assert.equal(s.newCardsPerDay, 30);
  assert.equal(s.dayStartHour, 4);
  assert.equal(s.khoaLa, 1);
});
test('không dùng chung mảng với DEFAULT_SETTINGS', () => {
  normalizeSettings().learningSteps.push('1h');
  assert.deepEqual(DEFAULT_SETTINGS.learningSteps, ['1m', '10m']);
});

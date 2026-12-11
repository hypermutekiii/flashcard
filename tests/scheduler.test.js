import test from 'node:test';
import assert from 'node:assert/strict';
import FSRS from '../lib/ts-fsrs/fsrs.js';
import { newCardFsrs, toFsrsInput, fromTsCard, fromTsLog } from '../js/core/scheduler.js';

test('thẻ mới', () => {
  assert.deepEqual(newCardFsrs(new Date('2026-12-10T13:00:00.000Z')), {
    due: '2026-12-10T13:00:00.000Z', stability: 0, difficulty: 0, scheduled_days: 0,
    reps: 0, lapses: 0, learning_steps: 0, state: 0, last_review: null,
  });
});
test('đổi qua lại với ts-fsrs không mất gì', () => {
  const f = newCardFsrs(new Date('2026-12-10T13:00:00.000Z'));
  assert.deepEqual(fromTsCard({ ...toFsrsInput(f), due: new Date(f.due) }), f);
});
test('sau một lần ôn thật: không còn Date trong bản ghi lưu', () => {
  const now = new Date('2026-12-10T13:00:00.000Z');
  const f = newCardFsrs(now);
  const result = FSRS.fsrs().next(toFsrsInput(f), now, FSRS.Rating.Good);
  const log = fromTsLog(result.log);
  assert.equal(typeof log.due, 'string');
  assert.deepEqual(Object.keys(log).sort(),
    ['difficulty', 'due', 'learning_steps', 'scheduled_days', 'stability', 'state']);
  const saved = fromTsCard(result.card);
  assert.equal(typeof saved.due, 'string');
  assert.equal(saved.last_review, now.toISOString());
  assert.match(saved.due, /^\d{4}-\d\d-\d\dT.*Z$/);
});

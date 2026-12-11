import test from 'node:test';
import assert from 'node:assert/strict';
import FSRS from '../lib/ts-fsrs/fsrs.js';
import { newCardFsrs, toFsrsInput, fromTsCard, fromTsLog, createScheduler, dayStart, nextDayStart, formatInterval } from '../js/core/scheduler.js';
import { normalizeSettings } from '../js/core/schema.js';
import { makeCard } from './helpers/factories.js';
process.env.TZ = 'Asia/Ho_Chi_Minh';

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
const T0 = new Date('2026-12-10T13:00:00.000Z');
const S = createScheduler(normalizeSettings({ enableFuzz: false }));
const fresh = () => makeCard({ fsrs: newCardFsrs(T0) });
const KEYS = ['due', 'stability', 'difficulty', 'scheduled_days', 'reps', 'lapses', 'learning_steps', 'state', 'last_review'];

test('xem trước 4 mức cho thẻ mới: 1 phút, 5,5 phút, 10 phút, 8 ngày', () => {
  const p = S.preview(fresh(), T0);
  assert.deepEqual([1, 2, 3, 4].map((r) => p[r].intervalMs), [60000, 330000, 600000, 691200000]);
  assert.deepEqual(Object.keys(p[4].fsrs), KEYS);
  assert.equal(typeof p[4].fsrs.due, 'string');
});
test('chấm Nhớ hai lần: đang học, rồi lên lịch 2 ngày', () => {
  const a = S.rate(fresh(), 3, T0);
  assert.deepEqual([a.fsrs.state, a.fsrs.learning_steps, a.fsrs.due], [1, 1, '2026-12-10T13:10:00.000Z']);
  assert.equal(a.fsrsLog.state, 0); // trạng thái TRƯỚC khi chấm
  const b = S.rate(makeCard({ fsrs: a.fsrs }), 3, new Date('2026-12-10T13:10:00.000Z'));
  assert.deepEqual([b.fsrs.state, b.fsrs.scheduled_days, b.fsrs.due], [2, 2, '2026-12-12T13:10:00.000Z']);
  assert.deepEqual(Object.keys(b.fsrsLog), ['state', 'due', 'stability', 'difficulty', 'scheduled_days', 'learning_steps']);
});
test('thẻ ôn lại chấm Quên: học lại, sau 10 phút, tính một lần quên', () => {
  const easy = S.rate(fresh(), 4, T0).fsrs;
  const later = new Date(easy.due);
  const r = S.rate(makeCard({ fsrs: easy }), 1, later);
  assert.deepEqual([r.fsrs.state, r.fsrs.lapses, r.fsrsLog.state], [3, 1, 2]);
  assert.equal(Date.parse(r.fsrs.due) - later.getTime(), 600000);
});
test('xác suất còn nhớ: gần 0,9 đúng ngày đến hạn, giảm dần sau đó; thẻ mới là 0', () => {
  const easy = makeCard({ fsrs: S.rate(fresh(), 4, T0).fsrs });
  const due = new Date(easy.fsrs.due);
  assert.ok(Math.abs(S.retrievability(easy, due) - 0.9) < 0.01);
  assert.ok(S.retrievability(easy, new Date(due.getTime() + 10 * 86400000)) < S.retrievability(easy, due));
  assert.equal(S.retrievability(fresh(), T0), 0);
});
test('bước học đổi được trong cài đặt', () => {
  const S30 = createScheduler(normalizeSettings({ enableFuzz: false, learningSteps: ['1m', '30m'] }));
  assert.equal(S30.preview(fresh(), T0)[3].intervalMs, 30 * 60000);
});
test('ngày học bắt đầu lúc 04:00 giờ máy (Việt Nam là UTC+7)', () => {
  const cases = [
    ['2026-12-09T18:00:00.000Z', '2026-12-08T21:00:00.000Z'], // 01:00 ngày 10 → vẫn là ngày 9
    ['2026-12-09T20:59:00.000Z', '2026-12-08T21:00:00.000Z'], // 03:59 ngày 10 → vẫn là ngày 9
    ['2026-12-09T21:00:00.000Z', '2026-12-09T21:00:00.000Z'], // 04:00 ngày 10 → ngày 10
    ['2026-12-09T23:30:00.000Z', '2026-12-09T21:00:00.000Z'], // 06:30 ngày 10: giờ UTC còn ngày 9, ngày học là ngày 10
  ];
  for (const [now, start] of cases) assert.equal(dayStart(new Date(now)).toISOString(), start, now);
  assert.equal(nextDayStart(new Date('2026-12-09T23:30:00.000Z')).toISOString(), '2026-12-10T21:00:00.000Z');
});
test('khoảng thời gian dưới nút chấm', () => {
  const DAY = 86400000;
  const cases = [[30000, 'dưới 1 phút'], [60000, '1 phút'], [330000, '6 phút'], [600000, '10 phút'],
    [3 * 3600000, '3 giờ'], [8 * DAY, '8 ngày'], [30 * DAY, '1 tháng'], [45 * DAY, '1,5 tháng'],
    [365 * DAY, '1 năm'], [400 * DAY, '1,1 năm']];
  for (const [ms, text] of cases) assert.equal(formatInterval(ms), text, String(ms));
});

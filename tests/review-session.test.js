import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReviewSession } from '../js/core/review-session.js';
import { createScheduler } from '../js/core/scheduler.js';
import { normalizeSettings } from '../js/core/schema.js';
import { makeCard } from './helpers/factories.js';

const T0 = new Date('2026-12-10T03:00:00.000Z');
const dayEnd = new Date('2026-12-10T21:00:00.000Z');
const MIN = 60000;
const at = (offsetMs) => new Date(T0.getTime() + offsetMs);

const scheduler = createScheduler(normalizeSettings({ enableFuzz: false }));

// Id cố định để thứ tự không phụ thuộc UUID ngẫu nhiên.
const newCard = (id) => makeCard({ id, noteId: `note-${id}`, deckId: 'deck-1' });

// Thẻ được tạo bằng cách chấm thẻ mới bằng chính scheduler, để FSRS có trạng thái hợp lệ.
function rated(id, rating, when, sch = scheduler) {
  const c = newCard(id);
  return { ...c, fsrs: sch.rate(c, rating, when).fsrs };
}
const learningCard = (id, dueOffsetMs) => rated(id, 3, at(dueOffsetMs - 10 * MIN)); // due = T0 + dueOffset
const reviewCard = (id) => rated(id, 4, at(-8 * 24 * 60 * MIN)); // due T0

function make(over = {}) {
  return createReviewSession({
    learning: [], review: [], newCards: [], scheduler, dayEnd, ...over,
  });
}
function flipRate(s, rating = 4, now = T0, ms = 1000) {
  s.flip();
  return s.rate(rating, now, ms);
}

test('thẻ dựng bằng scheduler đúng như brief', () => {
  assert.equal(learningCard('L1', -MIN).fsrs.due, at(-MIN).toISOString());
  assert.equal(learningCard('L1', -MIN).fsrs.state, 1);
  assert.equal(reviewCard('R1').fsrs.due, T0.toISOString());
  assert.equal(reviewCard('R1').fsrs.state, 2);
});

test('lấy thẻ: đang học đã tới giờ → ôn lại → mới → đang học trong 20 phút tới', () => {
  const s = make({
    learning: [learningCard('L2', 15 * MIN), learningCard('L1', -MIN)],
    review: [reviewCard('R1')],
    newCards: [newCard('N1')],
  });
  const order = [];
  for (let i = 0; i < 4; i++) {
    const r = s.next(T0);
    order.push(r.card.id);
    flipRate(s, 4);
  }
  assert.deepEqual(order, ['L1', 'R1', 'N1', 'L2']);
  assert.equal(s.next(T0).done, true);
});

test('đang học chưa tới giờ và quá 20 phút thì không lấy sớm', () => {
  const s = make({ learning: [learningCard('L1', 21 * MIN)], newCards: [newCard('N1')] });
  assert.equal(s.next(T0).card.id, 'N1');
});

test('next() khi đang có thẻ: trả lại đúng thẻ đó, không đổi gì', () => {
  const s = make({ newCards: [newCard('N1'), newCard('N2')] });
  const a = s.next(T0);
  assert.equal(a.card.id, 'N1');
  s.flip();
  const b = s.next(T0);
  assert.equal(b.card.id, 'N1');
  assert.equal(b.phase, 'answer');
  assert.equal(s.current.phase, 'answer');
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'N2');
});

test('chấm khi chưa lật thì bị từ chối', () => {
  const s = make({ newCards: [newCard('N1'), newCard('N2')] });
  assert.equal(s.next(T0).phase, 'question');
  assert.throws(() => s.rate(3, T0, 1000), /Chưa lật thẻ/);
  s.flip();
  s.rate(3, T0, 1000);
  assert.throws(() => s.rate(3, T0, 1000), /Chưa lật thẻ/);
});

test('mức chấm không hợp lệ bị từ chối, sau khi kiểm tra đã lật', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  assert.throws(() => s.rate(9, T0, 1000), /Chưa lật thẻ/);
  s.flip();
  for (const bad of [0, 5, 2.5, '3', undefined, null]) {
    assert.throws(() => s.rate(bad, T0, 1000), { message: 'Mức chấm không hợp lệ.' });
  }
  assert.equal(s.current.phase, 'answer'); // lỗi không làm mất thẻ
  assert.equal(s.stats.reviewed, 0);
});

test('chấm Quên thẻ mới: thẻ quay lại sau 1 phút', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  const r = flipRate(s, 1);
  assert.equal(r.log.fsrsLog.state, 0);
  assert.equal(r.cardAfter.fsrs.due, at(MIN).toISOString());
  const n = s.next(T0);
  assert.equal(n.card.id, 'N1');
  assert.equal(n.card.fsrs.state, 1);
});

test('chấm Nhớ ở bước học cuối: thẻ rời hàng đợi hôm nay', () => {
  const c = learningCard('L1', -MIN);
  assert.equal(c.fsrs.learning_steps, 1);
  const s = make({ learning: [c] });
  s.next(T0);
  const r = flipRate(s, 3);
  assert.equal(r.cardAfter.fsrs.state, 2);
  assert.ok(Date.parse(r.cardAfter.fsrs.due) >= dayEnd.getTime());
  assert.deepEqual(s.next(T0), { done: true, laterCount: 0, nextDue: null });
});

test('thẻ ôn lại chấm Quên: thành đang học lại và quay lại danh sách đang học', () => {
  const s = make({ review: [reviewCard('R1')], newCards: [newCard('N1')] });
  s.next(T0);
  const r = flipRate(s, 1);
  assert.equal(r.cardAfter.fsrs.state, 3);
  assert.ok(Date.parse(r.cardAfter.fsrs.due) < dayEnd.getTime());
  assert.equal(s.next(T0).card.id, 'N1'); // chưa tới giờ nên thẻ mới trước
  flipRate(s, 4);
  const back = s.next(T0); // ôn sớm: due +10 phút ≤ +20 phút
  assert.equal(back.card.id, 'R1');
  assert.equal(back.card.fsrs.state, 3);
});

test('hoàn tác: thẻ về y như trước, lần ôn bị bỏ, thẻ hiện lại ngay', () => {
  const original = newCard('N1');
  const snapshot = structuredClone(original);
  const s = make({ newCards: [original] });
  s.next(T0);
  s.flip();
  const r = s.rate(3, T0, 4000);
  const u = s.undo();
  assert.deepEqual(u.cardBefore, snapshot);
  assert.equal(u.logId, r.log.id);
  assert.deepEqual(s.current, { card: snapshot, phase: 'question' });
  assert.equal(s.stats.reviewed, 0);
  assert.deepEqual(original, snapshot); // đầu vào không bị sửa
  // cardAfter đã bị gỡ: chấm lại xong sẽ chỉ có đúng một bản trong danh sách
  flipRate(s, 4);
  assert.equal(s.next(T0).done, true);
});

test('hoàn tác gỡ cardAfter khỏi danh sách đang học', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  flipRate(s, 1); // N1 quay lại danh sách đang học
  assert.equal(s.remaining.learning, 1);
  s.undo();
  assert.deepEqual(s.remaining, { learning: 0, review: 0, new: 1 });
  flipRate(s, 4);
  assert.equal(s.next(T0).done, true);
});

test('hoàn tác nhiều lần liên tiếp, đúng thứ tự ngược', () => {
  const s = make({ newCards: [newCard('A'), newCard('B')] });
  s.next(T0);
  flipRate(s, 4);
  s.next(T0);
  flipRate(s, 4);
  assert.equal(s.stats.reviewed, 2);
  assert.equal(s.undo().cardBefore.id, 'B');
  assert.equal(s.undo().cardBefore.id, 'A');
  assert.equal(s.undo(), null);
  assert.equal(s.stats.reviewed, 0);
});

test('hoàn tác khi đang hiện thẻ khác: thẻ đó quay về đầu hàng đợi của nó, không mất', () => {
  const s = make({ newCards: [newCard('A'), newCard('B'), newCard('C')] });
  s.next(T0);
  flipRate(s, 4); // A
  assert.equal(s.next(T0).card.id, 'B'); // B đang hiện
  const u = s.undo();
  assert.equal(u.cardBefore.id, 'A');
  assert.equal(s.current.card.id, 'A');
  // B về đầu danh sách mới, trước C
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'B');
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'C');
});

test('hoàn tác khi đang hiện thẻ đang học: thẻ đó về đúng chỗ theo thứ tự due', () => {
  const s = make({
    learning: [learningCard('L1', -3 * MIN), learningCard('L2', -2 * MIN), learningCard('L3', -MIN)],
    newCards: [newCard('N1')],
  });
  s.next(T0);
  flipRate(s, 4); // L1 rời
  assert.equal(s.next(T0).card.id, 'L2'); // L2 đang hiện
  s.undo(); // L1 hiện lại, L2 về danh sách
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'L2');
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'L3');
});

test('thời gian trả lời tối đa 60 giây', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  assert.equal(flipRate(s, 3, T0, 95000).log.durationMs, 60000);
});

test('log có đủ trường', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  const { log, cardBefore, cardAfter } = flipRate(s, 3, at(5 * MIN), 2500);
  assert.equal(log.cardId, 'N1');
  assert.equal(log.noteId, 'note-N1');
  assert.equal(log.reviewedAt, at(5 * MIN).toISOString());
  assert.equal(log.rating, 3);
  assert.equal(log.durationMs, 2500);
  assert.equal(log.fsrsLog.state, 0);
  assert.ok(typeof log.id === 'string' && log.id.length > 0);
  assert.notEqual(cardAfter, cardBefore);
  assert.equal(cardBefore.fsrs.state, 0); // không bị sửa
});

test('thẻ bị xóa giữa phiên: bỏ khỏi hàng đợi và khỏi ngăn hoàn tác', () => {
  const s = make({ newCards: [newCard('A'), newCard('B'), newCard('C'), newCard('D')] });
  s.next(T0);
  flipRate(s, 4); // A
  s.next(T0);
  flipRate(s, 4); // B
  s.next(T0); // C đang hiện
  s.dropCards(new Set(['C', 'D']));
  assert.equal(s.current, null);
  assert.deepEqual(s.remaining, { learning: 0, review: 0, new: 0 });
  assert.equal(s.stats.reviewed, 2); // dropCards không đổi số đã ôn
  assert.equal(s.next(T0).done, true);
  assert.equal(s.undo().cardBefore.id, 'B');
});

test('hoàn tác sau dropCards bỏ qua mục đã bị xóa', () => {
  const s = make({ newCards: [newCard('A'), newCard('B')] });
  s.next(T0);
  flipRate(s, 4); // A
  s.next(T0);
  flipRate(s, 4); // B
  s.dropCards(new Set(['B']));
  assert.equal(s.undo().cardBefore.id, 'A'); // B đã mất, sang A
  assert.equal(s.undo(), null);
  const s2 = make({ newCards: [newCard('A')] });
  s2.next(T0);
  flipRate(s2, 4);
  s2.dropCards(new Set(['A']));
  assert.equal(s2.undo(), null);
});

test('hết thẻ: done; còn thẻ đang học quá 20 phút thì báo laterCount và nextDue', () => {
  const sch = createScheduler(normalizeSettings({ enableFuzz: false, learningSteps: ['1m', '30m'] }));
  const s = make({ scheduler: sch, newCards: [newCard('N1')] });
  s.next(T0);
  flipRate(s, 3);
  assert.deepEqual(s.next(T0), { done: true, laterCount: 1, nextDue: '2026-12-10T03:30:00.000Z' });
});

test('remaining: đếm cả thẻ đang hiện, theo danh sách nó được lấy ra', () => {
  const s = make({
    learning: [learningCard('L1', 30 * MIN)], // quá 20 phút: vẫn tính vào đang học
    review: [reviewCard('R1')],
    newCards: [newCard('N1'), newCard('N2')],
  });
  assert.deepEqual(s.remaining, { learning: 1, review: 1, new: 2 });
  s.next(T0); // R1
  assert.deepEqual(s.remaining, { learning: 1, review: 1, new: 2 });
  flipRate(s, 4); // R1 rời hàng đợi
  assert.deepEqual(s.remaining, { learning: 1, review: 0, new: 2 });
  s.next(T0); // N1
  assert.deepEqual(s.remaining, { learning: 1, review: 0, new: 2 });
  flipRate(s, 1); // N1 quay lại đang học
  assert.deepEqual(s.remaining, { learning: 2, review: 0, new: 1 });
  s.undo(); // N1 về danh sách mới
  assert.deepEqual(s.remaining, { learning: 1, review: 0, new: 2 });
  s.dropCards(new Set(['N1', 'L1']));
  assert.deepEqual(s.remaining, { learning: 0, review: 0, new: 1 });
});

test('không sửa mảng đầu vào', () => {
  const learning = [learningCard('L2', -MIN), learningCard('L1', -2 * MIN)];
  const ids = learning.map((c) => c.id);
  const s = make({ learning });
  s.next(T0);
  flipRate(s, 4);
  assert.deepEqual(learning.map((c) => c.id), ids);
});

test('hoàn tác khi chính cardAfter đang hiện (lấy lại nhờ ôn sớm): không nhân đôi thẻ', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  flipRate(s, 1);
  assert.equal(s.next(T0).card.id, 'N1'); // bản đang học đang hiện
  s.undo();
  assert.equal(s.current.card.fsrs.state, 0);
  assert.deepEqual(s.remaining, { learning: 0, review: 0, new: 1 });
  flipRate(s, 4);
  assert.equal(s.next(T0).done, true);
});

test('rời hàng đợi khi due ≥ dayEnd: chấm Nhớ thẻ mới lúc dayEnd − 5 phút', () => {
  const s = make({ newCards: [newCard('N1')] });
  s.next(T0);
  s.flip();
  const r = s.rate(3, new Date(dayEnd.getTime() - 5 * MIN), 1000);
  assert.equal(r.cardAfter.fsrs.state, 1);
  assert.equal(r.cardAfter.fsrs.due, '2026-12-10T21:05:00.000Z');
  assert.deepEqual(s.next(T0), { done: true, laterCount: 0, nextDue: null });
  assert.deepEqual(s.remaining, { learning: 0, review: 0, new: 0 });
});

test('thẻ quay lại đang học được chèn đúng thứ tự due, không dồn cuối', () => {
  const s = make({ learning: [learningCard('L1', 5 * MIN)], newCards: [newCard('N1')] });
  s.next(T0); // L1 chưa tới giờ, nên lấy N1
  assert.equal(s.current.card.id, 'N1');
  flipRate(s, 1, T0); // N1 due T0 + 1 phút
  assert.equal(s.next(at(6 * MIN)).card.id, 'N1');
});

test('hoàn tác đưa thẻ về đúng danh sách gốc: ôn lại và đang học', () => {
  const s = make({ review: [reviewCard('R1')], learning: [learningCard('L1', -MIN)], newCards: [newCard('N1')] });
  s.next(T0); // L1
  flipRate(s, 4);
  s.next(T0); // R1
  flipRate(s, 4);
  s.next(T0); // N1 đang hiện
  s.undo(); // R1 hiện lại, N1 về danh sách mới
  assert.deepEqual(s.remaining, { learning: 0, review: 1, new: 1 });
  s.undo(); // L1 hiện lại; R1 (đang hiện) về danh sách ôn lại
  assert.deepEqual(s.remaining, { learning: 1, review: 1, new: 1 });
  assert.equal(s.current.card.id, 'L1');
  // R1 phải về danh sách ôn lại, không phải danh sách mới
  flipRate(s, 4);
  assert.equal(s.next(T0).card.id, 'R1');
});

test('hoàn tác thẻ ôn lại một mình: remaining về lại danh sách ôn lại', () => {
  const s = make({ review: [reviewCard('R1')] });
  s.next(T0);
  flipRate(s, 4);
  s.undo();
  assert.deepEqual(s.remaining, { learning: 0, review: 1, new: 0 });
});

test('dropCards bỏ thẻ trong danh sách ôn lại', () => {
  const s = make({ review: [reviewCard('R1'), reviewCard('R2')], newCards: [newCard('N1')] });
  s.dropCards(new Set(['R1']));
  assert.deepEqual(s.remaining, { learning: 0, review: 1, new: 1 });
  assert.equal(s.next(T0).card.id, 'R2');
});

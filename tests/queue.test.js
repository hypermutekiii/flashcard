import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQueue, computeHomeData } from '../js/core/queue.js';
import { dayStart } from '../js/core/scheduler.js';
import { normalizeSettings } from '../js/core/schema.js';
import { makeDeck, makeNote, makeCard, makeLog } from './helpers/factories.js';
process.env.TZ = 'Asia/Ho_Chi_Minh';

// 10:00 sáng ngày 10; ngày học kết thúc lúc 2026-12-10T21:00:00.000Z (04:00 ngày 11).
const NOW = new Date('2026-12-10T03:00:00.000Z');
const settings = normalizeSettings({ enableFuzz: false, newCardsPerDay: 20 });
const DUE_OK = '2026-12-10T02:00:00.000Z';
const ids = (list) => list.map((c) => c.id);

// Dựng một ghi chú + các thẻ của nó trong thư mục `deckId`. `over` đè lên mọi thẻ.
function mk(deckId, over = {}, type = 'basic') {
  const note = makeNote({ id: crypto.randomUUID(), type, deckId });
  const templates = type === 'basic-reverse' ? ['forward', 'reverse'] : ['forward'];
  const cards = templates.map((template) => makeCard({ noteId: note.id, deckId, template, ...over }));
  return { note, cards };
}
function world(parts) {
  return { notes: parts.map((p) => p.note), cards: parts.flatMap((p) => p.cards) };
}
const q = (w, extra = {}) => buildQueue({
  cards: w.cards, notes: w.notes, decks: w.decks, todayLogs: [], settings, now: NOW, ...extra,
});
// Thẻ đã học: state 2, đến hạn, đã ôn cách đây 10 ngày.
const REVIEW = { state: 2, due: DUE_OK, stability: 5, last_review: '2026-11-30T03:00:00.000Z' };

test('thứ tự: đang học → ôn lại → mới', () => {
  const d = makeDeck();
  const l = mk(d.id, { state: 1, due: DUE_OK });
  const r = mk(d.id, REVIEW);
  const n = mk(d.id);
  const w = { decks: [d], ...world([n, r, l]) };
  const res = q(w);
  assert.deepEqual(ids(res.learning), [l.cards[0].id]);
  assert.deepEqual(ids(res.review), [r.cards[0].id]);
  assert.deepEqual(ids(res.newCards), [n.cards[0].id]);
  assert.deepEqual(res.counts, { learning: 1, review: 1, new: 1, total: 3 });
});

test('thẻ đang học: sắp theo due tăng dần, trùng due thì theo id', () => {
  const d = makeDeck();
  const a = mk(d.id, { state: 1, due: '2026-12-10T05:00:00.000Z' });
  const b = mk(d.id, { state: 3, due: '2026-12-10T01:00:00.000Z' });
  const c1 = mk(d.id, { state: 1, due: '2026-12-10T05:00:00.000Z' });
  const res = q({ decks: [d], ...world([a, b, c1]) });
  const tie = [a.cards[0].id, c1.cards[0].id].sort();
  assert.deepEqual(ids(res.learning), [b.cards[0].id, ...tie]);
});

test('ôn lại: thẻ có xác suất còn nhớ thấp nhất lên trước', () => {
  const d = makeDeck();
  const base = { state: 2, due: DUE_OK, last_review: '2026-11-30T03:00:00.000Z' };
  const a = mk(d.id, { ...base, stability: 2 });
  const b = mk(d.id, { ...base, stability: 50 });
  // Id cố định: nếu bỏ sắp theo xác suất thì thứ tự id ('card-a' < 'card-z') cho B trước A -> test hỏng.
  a.cards[0].id = 'card-z';
  b.cards[0].id = 'card-a';
  const res = q({ decks: [d], ...world([b, a]) });
  assert.deepEqual(ids(res.review), [a.cards[0].id, b.cards[0].id]);
});

test('thẻ đến hạn trước 04:00 sáng mai thì tính hôm nay, từ 04:00 thì không', () => {
  const d = makeDeck();
  const yes = mk(d.id, { ...REVIEW, due: '2026-12-10T20:59:00.000Z' });
  const no = mk(d.id, { ...REVIEW, due: '2026-12-10T21:00:00.000Z' });
  const res = q({ decks: [d], ...world([yes, no]) });
  assert.deepEqual(ids(res.review), [yes.cards[0].id]);
});

test('thẻ học lại đến hạn sau giờ bắt đầu ngày mai thì không tính hôm nay', () => {
  const d = makeDeck();
  const yes = mk(d.id, { state: 3, due: '2026-12-10T20:59:00.000Z' });
  const no = mk(d.id, { state: 3, due: '2026-12-10T21:00:00.000Z' });
  const res = q({ decks: [d], ...world([yes, no]) });
  assert.deepEqual(ids(res.learning), [yes.cards[0].id]);
});

test('giới hạn thẻ mới trừ đi số thẻ mới đã học hôm nay', () => {
  const d = makeDeck();
  const parts = Array.from({ length: 25 }, () => mk(d.id));
  const w = { decks: [d], ...world(parts) };
  const todayLogs = [
    ...Array.from({ length: 5 }, () => makeLog({ prevState: 0 })),
    ...Array.from({ length: 3 }, () => makeLog({ prevState: 1 })),
  ];
  const res = q(w, { todayLogs });
  assert.equal(res.newCards.length, 15);
  assert.equal(res.counts.new, 15);
});

test('newCardsPerDay đã học đủ thì không còn thẻ mới, không ra số âm', () => {
  const d = makeDeck();
  const w = { decks: [d], ...world(Array.from({ length: 5 }, () => mk(d.id))) };
  const exact = Array.from({ length: 20 }, () => makeLog({ prevState: 0 }));
  assert.equal(q(w, { todayLogs: exact }).newCards.length, 0);
  const over = Array.from({ length: 23 }, () => makeLog({ prevState: 0 }));
  const res = q(w, { todayLogs: over });
  assert.equal(res.newCards.length, 0);
  assert.equal(res.counts.new, 0);
});

test('xoay vòng thẻ mới giữa các thư mục theo thứ tự cây', () => {
  // "Chương 2" đứng trước "Chương 10" (so sánh số tự nhiên), dù tạo sau.
  const d10 = makeDeck({ name: 'Chương 10' });
  const d2 = makeDeck({ name: 'Chương 2' });
  const t = (i) => `2026-12-01T00:00:0${i}.000Z`;
  const a = [1, 2, 3].map((i) => mk(d2.id, { createdAt: t(i) }));
  const b = [1, 2].map((i) => mk(d10.id, { createdAt: t(i) }));
  const res = q({ decks: [d10, d2], ...world([...b, ...a]) });
  assert.deepEqual(ids(res.newCards), [
    a[0].cards[0].id, b[0].cards[0].id, a[1].cards[0].id, b[1].cards[0].id, a[2].cards[0].id,
  ]);
});

test('thư mục cha có thẻ riêng thì là một nhóm, đứng trước thư mục con', () => {
  const parent = makeDeck({ name: 'Cha' });
  const child = makeDeck({ name: 'Con', parentId: parent.id });
  const c1 = mk(child.id, { createdAt: '2026-12-01T00:00:01.000Z' });
  const p1 = mk(parent.id, { createdAt: '2026-12-01T00:00:09.000Z' });
  const p2 = mk(parent.id, { createdAt: '2026-12-01T00:00:10.000Z' });
  const res = q({ decks: [child, parent], ...world([c1, p2, p1]) });
  assert.deepEqual(ids(res.newCards), [p1.cards[0].id, c1.cards[0].id, p2.cards[0].id]);
});

test('trong một thư mục, thẻ mới theo thứ tự tạo', () => {
  const d = makeDeck();
  const parts = [3, 1, 2].map((i) => mk(d.id, { createdAt: `2026-12-01T00:00:0${i}.000Z` }));
  const res = q({ decks: [d], ...world(parts) });
  assert.deepEqual(ids(res.newCards), [parts[1], parts[2], parts[0]].map((p) => p.cards[0].id));
});

test('ghi chú 2 chiều mới: hôm nay chỉ học chiều xuôi', () => {
  const d = makeDeck();
  const p = mk(d.id, {}, 'basic-reverse');
  // Id cố định: thẻ ngược có id nhỏ hơn, nên chỉ thứ tự chiều (xuôi trước) mới cho thẻ xuôi lên đầu.
  p.cards[0].id = 'card-z';
  p.cards[1].id = 'card-a';
  const res = q({ decks: [d], ...world([p]) });
  assert.deepEqual(ids(res.newCards), [p.cards[0].id]);
  assert.equal(p.cards[0].template, 'forward');
  assert.equal(res.counts.new, 1);
});

test('chiều ngược đã ôn hôm nay thì chiều xuôi đến hạn để mai', () => {
  const d = makeDeck();
  const p = mk(d.id, REVIEW, 'basic-reverse');
  const [fwd, rev] = p.cards;
  // Chiều xuôi nhớ kém hơn (stability thấp) nên nếu bỏ quy tắc anh em, nó sẽ lên trước chiều ngược.
  fwd.fsrs.stability = 2;
  rev.fsrs.stability = 50;
  fwd.id = 'card-a';
  rev.id = 'card-z';
  const todayLogs = [makeLog({ cardId: rev.id, noteId: p.note.id, prevState: 2 })];
  const res = q({ decks: [d], ...world([p]) }, { todayLogs });
  // Chiều ngược cũng đến hạn và là thẻ "chủ" của ghi chú nên vẫn được ôn tiếp; chiều xuôi thì không.
  assert.ok(!ids(res.review).includes(fwd.id));
  assert.deepEqual(ids(res.review), [rev.id]);
});

test('anh em giữa các danh sách, không có log hôm nay: chiều ngược chờ', () => {
  // Ngày thứ 2 của ghi chú 2 chiều: chiều xuôi đang học/ôn lại, chiều ngược còn mới.
  const d = makeDeck();
  const cases = [
    { name: 'học + mới', f: { state: 1, due: DUE_OK }, r: {}, list: 'learning' },
    { name: 'ôn lại + mới', f: REVIEW, r: {}, list: 'review' },
    { name: 'học + ôn lại', f: { state: 1, due: DUE_OK }, r: REVIEW, list: 'learning' },
  ];
  for (const c of cases) {
    const p = mk(d.id, {}, 'basic-reverse');
    const [fwd, rev] = p.cards;
    Object.assign(fwd.fsrs, c.f);
    Object.assign(rev.fsrs, c.r);
    const res = q({ decks: [d], ...world([p]) });
    assert.deepEqual(ids(res[c.list]), [fwd.id], c.name);
    assert.equal(res.counts.total, 1, c.name);
    assert.equal(res.counts.new, 0, c.name);
    assert.ok(![...res.learning, ...res.review, ...res.newCards].some((x) => x.id === rev.id), c.name);
  }
});

test('thẻ đang học đã ôn hôm nay vẫn được ôn tiếp', () => {
  const d = makeDeck();
  const p = mk(d.id, { state: 1, due: DUE_OK }, 'basic-reverse');
  const [fwd, rev] = p.cards;
  rev.fsrs.due = '2026-12-10T01:00:00.000Z'; // chiều ngược đến hạn sớm hơn: bỏ quy tắc thì nó lên trước
  const todayLogs = [makeLog({ cardId: fwd.id, noteId: p.note.id, prevState: 0 })];
  const res = q({ decks: [d], ...world([p]) }, { todayLogs });
  assert.deepEqual(ids(res.learning), [fwd.id]); // thẻ chủ vẫn ở lại, thẻ anh em chờ
});

test('ôn một thư mục: chỉ thẻ trong thư mục và thư mục con; giới hạn thẻ mới vẫn tính chung', () => {
  const x = makeDeck({ name: 'X' });
  const xc = makeDeck({ name: 'XC', parentId: x.id });
  const other = makeDeck({ name: 'Y' });
  const a = mk(x.id), b = mk(xc.id), c = mk(other.id), e = mk(x.id);
  const w = { decks: [x, xc, other], ...world([a, b, c, e]) };
  const s3 = normalizeSettings({ enableFuzz: false, newCardsPerDay: 3 });
  const todayLogs = [makeLog({ prevState: 0 }), makeLog({ prevState: 0 })]; // 2 thẻ mới ở thư mục khác
  const res = q(w, { deckId: x.id, settings: s3, todayLogs });
  assert.equal(res.newCards.length, 1);
  assert.ok(!ids(res.newCards).includes(c.cards[0].id));
  // Không có log: ôn thư mục X lấy đủ 3 thẻ của X và con, không lấy thẻ thư mục Y.
  const all = q(w, { deckId: x.id, settings: s3 });
  assert.deepEqual(new Set(ids(all.newCards)),
    new Set([a, b, e].map((p) => p.cards[0].id)));
});

test('thẻ của ghi chú có kiểu lạ, hoặc không còn ghi chú, không vào hàng đợi', () => {
  const d = makeDeck();
  const ok = mk(d.id);
  const strange = mk(d.id, {}, 'basic');
  strange.note.type = 'kieu-la';
  const orphan = mk(d.id);
  const badTemplate = mk(d.id); // ghi chú 1 chiều nhưng thẻ lại là 'reverse'
  badTemplate.cards[0].template = 'reverse';
  const w = { decks: [d], notes: [ok.note, strange.note, badTemplate.note],
    cards: [...ok.cards, ...strange.cards, ...orphan.cards, ...badTemplate.cards] };
  const res = q(w);
  assert.deepEqual(ids(res.newCards), [ok.cards[0].id]);
});

test('lần ôn lúc 03:59 sáng nay tính cho hôm qua', () => {
  const d = makeDeck();
  const w = { decks: [d], ...world(Array.from({ length: 25 }, () => mk(d.id))) };
  const logs = [
    makeLog({ prevState: 0, reviewedAt: '2026-12-09T20:59:00.000Z' }), // 03:59 ngày 10: hôm qua
  ];
  // Test tự lọc đúng như app: chỉ giữ log từ dayStart(now) trở đi.
  const todayLogs = logs.filter((l) => Date.parse(l.reviewedAt) >= dayStart(NOW, 4).getTime());
  assert.equal(todayLogs.length, 0);
  assert.equal(q(w, { todayLogs }).newCards.length, 20);
});

test('quy tắc anh em trong xoay vòng: thẻ ngược bị bỏ thì nhóm lấy thẻ kế tiếp trong cùng lượt', () => {
  const a = makeDeck({ name: 'A' });
  const b = makeDeck({ name: 'B' });
  const t = (i) => `2026-12-01T00:00:0${i}.000Z`;
  // Ghi chú 2 chiều: thẻ xuôi đã học ở lượt trước (có log hôm nay, đã qua state 1), thẻ ngược còn mới.
  const two = mk(a.id, { createdAt: t(1) }, 'basic-reverse');
  const [fwd, rev] = two.cards;
  fwd.fsrs.state = 1; fwd.fsrs.due = '2026-12-11T10:00:00.000Z'; // không đến hạn hôm nay
  const a2 = mk(a.id, { createdAt: t(5) });
  const b1 = mk(b.id, { createdAt: t(1) });
  const b2 = mk(b.id, { createdAt: t(2) });
  const todayLogs = [makeLog({ cardId: fwd.id, noteId: two.note.id, prevState: 0 })];
  // Giới hạn: 20 - 1 = 19, đủ cho tất cả; kiểm thứ tự: rev bị bỏ, A lấy a2 ngay trong lượt 1.
  const res = q({ decks: [a, b], ...world([two, a2, b1, b2]) }, { todayLogs });
  assert.ok(!ids(res.newCards).includes(rev.id));
  assert.deepEqual(ids(res.newCards), [a2.cards[0].id, b1.cards[0].id, b2.cards[0].id]);
  // Với giới hạn 2, bỏ qua không tốn lượt: vẫn nhận a2 rồi b1.
  const s = normalizeSettings({ enableFuzz: false, newCardsPerDay: 3 }); // 3 - 1 = 2
  const lim = q({ decks: [a, b], ...world([two, a2, b1, b2]) }, { todayLogs, settings: s });
  assert.deepEqual(ids(lim.newCards), [a2.cards[0].id, b1.cards[0].id]);
});

test('log của thẻ đã bị xóa vẫn tính vào giới hạn thẻ mới nhưng không tạo chủ ghi chú', () => {
  const d = makeDeck();
  const p = mk(d.id, { createdAt: '2026-12-01T00:00:00.000Z' }, 'basic-reverse'); // tạo sớm nhất
  const parts = [p,...Array.from({ length: 3 }, () => mk(d.id))];
  // Log của một thẻ không còn trong `cards`, trỏ tới ghi chú p.note.id: không được chặn p.
  const ghost = makeLog({ cardId: crypto.randomUUID(), noteId: p.note.id, prevState: 0 });
  const s = normalizeSettings({ enableFuzz: false, newCardsPerDay: 3 });
  const res = q({ decks: [d], ...world(parts) }, { todayLogs: [ghost], settings: s });
  assert.equal(res.newCards.length, 2); // 3 - 1 (log ma tính vào giới hạn)
  assert.ok(ids(res.newCards).includes(p.cards[0].id)); // ghi chú p không bị coi là có chủ
});

test('không sửa dữ liệu vào và trả đúng đối tượng thẻ gốc', () => {
  const d = makeDeck();
  const p = mk(d.id);
  const w = { decks: [d], ...world([p]) };
  const before = JSON.stringify(w);
  const res = q(w);
  assert.equal(JSON.stringify(w), before);
  assert.equal(res.newCards[0], p.cards[0]);
});

test('computeHomeData: số của mỗi thư mục bằng số khi ôn thư mục đó', () => {
  const root = makeDeck({ name: 'Kỳ' });
  const sub = makeDeck({ name: 'Điện từ', parentId: root.id });
  const sub2 = makeDeck({ name: 'Mạch', parentId: root.id });
  const lone = makeDeck({ name: 'Nhật' });
  const decks = [root, sub, sub2, lone];
  const parts = [
    mk(root.id), mk(sub.id), mk(sub.id, {}, 'basic-reverse'), mk(sub2.id), mk(lone.id),
    mk(sub.id, REVIEW), mk(sub2.id, REVIEW), mk(lone.id, { state: 1, due: DUE_OK }),
    mk(lone.id, REVIEW, 'basic-reverse'),
  ];
  const w = world(parts);
  const rev = parts[8].cards[1];
  const todayLogs = [
    makeLog({ cardId: rev.id, noteId: parts[8].note.id, prevState: 2 }),
    makeLog({ cardId: parts[1].cards[0].id, noteId: parts[1].note.id, prevState: 0 }),
  ];
  const args = { ...w, decks, todayLogs, settings, now: NOW };
  const home = computeHomeData(args);
  assert.deepEqual(home.counts, buildQueue(args).counts);
  assert.ok(home.counts.total > 0);
  assert.equal(home.perDeck.size, decks.length);
  for (const d of decks) {
    assert.deepEqual(home.perDeck.get(d.id), buildQueue({ ...args, deckId: d.id }).counts, d.name);
  }
});

test('computeHomeData: giới hạn thẻ mới chung, mỗi thư mục vẫn bằng khi ôn riêng', () => {
  const A = makeDeck({ name: 'A' }), B = makeDeck({ name: 'B' }), C = makeDeck({ name: 'C' });
  const decks = [A, B, C];
  const parts = [];
  for (const d of decks) for (let i = 0; i < 4; i++) parts.push(mk(d.id, { createdAt: `2026-12-01T00:00:0${i}.000Z` }));
  const w = world(parts);
  const s = normalizeSettings({ enableFuzz: false, newCardsPerDay: 5 });
  // Một thẻ mới đã học hôm nay (ở A) -> còn 4 thẻ mới cho 12 thẻ.
  const todayLogs = [makeLog({ prevState: 0 })];
  const args = { ...w, decks, todayLogs, settings: s, now: NOW };
  const home = computeHomeData(args);
  assert.equal(home.counts.new, 4);
  for (const d of decks) {
    // Ôn riêng một thư mục: lấy đủ 4 thẻ của chính nó (giới hạn chung vẫn còn 4), không phải phần chia từ danh sách toàn cục.
    assert.equal(home.perDeck.get(d.id).new, 4, d.name);
    assert.deepEqual(home.perDeck.get(d.id), buildQueue({ ...args, deckId: d.id }).counts, d.name);
  }
});

test('computeHomeData đủ nhanh với 10.000 thẻ và 100 thư mục', () => {
  const decks = Array.from({ length: 100 }, (_, i) => makeDeck({ name: `T${i}` }));
  const parts = [];
  for (let i = 0; i < 10000; i++) {
    const over = i % 3 === 0 ? REVIEW : {};
    parts.push(mk(decks[i % 100].id, over));
  }
  const t0 = Date.now();
  const home = computeHomeData({ ...world(parts), decks, todayLogs: [], settings, now: NOW });
  assert.ok(Date.now() - t0 < 5000, 'quá chậm');
  assert.equal(home.perDeck.size, 100);
});

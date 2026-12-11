// Hàng đợi ôn hôm nay. Logic thuần (không DOM, không IndexedDB). Đây là chỗ design.md mục 16 dặn dễ viết sai.
//
// Gọi end = nextDayStart(now, dayStartHour). Năm quy tắc của buildQueue (mục 9.5):
// 1. BỎ QUA thẻ không có ghi chú, thẻ có ghi chú mang kiểu lạ, thẻ có `template` không thuộc kiểu của ghi chú.
//    Nếu có deckId: chỉ lấy thẻ có deckId nằm trong subtreeIds(decks, deckId).
// 2. ỨNG VIÊN:
//    - đang học: state 1 hoặc 3, due < end, xếp theo due (kể cả thẻ chưa tới giờ; Task 17 lo giờ giấc);
//    - ôn lại: state 2, due < end, xếp theo retrievability tăng dần (nhớ kém nhất trước), rồi due, rồi id;
//    - mới: state 0.
// 3. THẺ ANH EM (mỗi ghi chú tối đa một thẻ mỗi ngày):
//    - trước hết, mỗi ghi chú "thuộc về" những thẻ của nó đã có lần ôn trong todayLogs;
//    - rồi duyệt đang học -> ôn lại -> mới: thẻ của ghi chú đã thuộc về THẺ KHÁC thì bị bỏ (để hôm sau);
//      thẻ được nhận thì ghi chú thuộc về nó. Nhờ vậy thẻ đang học đã ôn hôm nay vẫn được ôn tiếp.
// 4. THẺ MỚI:
//    - giới hạn = max(0, newCardsPerDay - số log hôm nay có fsrsLog.state === 0), tính chung mọi thư mục;
//    - nhóm theo card.deckId, thứ tự nhóm = thứ tự cây (flattenTree); trong nhóm: createdAt, chiều, id;
//    - lấy xoay vòng, mỗi lượt một thẻ mỗi nhóm; thẻ bị bỏ vì quy tắc anh em KHÔNG tính vào lượt
//      (nhóm lấy luôn thẻ kế tiếp trong cùng lượt). Dừng khi đủ giới hạn hoặc hết thẻ.
// 5. counts = { learning, review, new, total } với total là tổng ba số.
//
// computeHomeData dùng chung phần tính trước (prepare) cho mọi thư mục cho nhanh, nhưng mỗi thư mục
// vẫn đi qua đúng hàm select như buildQueue nên số luôn khớp với "Ôn thư mục này".
import { createScheduler, nextDayStart } from './scheduler.js';
import { buildDeckTree, flattenTree, subtreeIds } from './deck-tree.js';
import { getCardType } from '../card-types/index.js';

const byIdAsc = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// Tính một lần cho mọi lần chọn: thẻ hợp lệ, xác suất còn nhớ, chủ ghi chú, giới hạn thẻ mới, thứ tự nhóm.
function prepare({ cards, notes, decks, todayLogs, settings, now, scheduler = createScheduler(settings) }) {
  const end = nextDayStart(now, settings.dayStartHour).getTime();
  const noteById = new Map(notes.map((n) => [n.id, n]));
  const cardById = new Map(cards.map((c) => [c.id, c]));

  const learning = [];
  const review = [];
  const fresh = [];
  const typeOf = new Map(); // card.id -> kiểu thẻ (để lấy thứ tự chiều)
  for (const card of cards) {
    const note = noteById.get(card.noteId);
    if (!note) continue;
    const type = getCardType(note.type);
    if (!type || !type.templates.includes(card.template)) continue;
    typeOf.set(card.id, type);
    const { state } = card.fsrs;
    if (state === 0) fresh.push(card);
    else if ((state === 1 || state === 3) && Date.parse(card.fsrs.due) < end) learning.push(card);
    else if (state === 2 && Date.parse(card.fsrs.due) < end) review.push(card);
  }

  learning.sort((a, b) => Date.parse(a.fsrs.due) - Date.parse(b.fsrs.due) || byIdAsc(a, b));

  // Mỗi thẻ ôn lại tính xác suất đúng một lần.
  const retr = new Map();
  for (const c of review) retr.set(c.id, scheduler.retrievability(c, now));
  review.sort((a, b) => retr.get(a.id) - retr.get(b.id)
    || Date.parse(a.fsrs.due) - Date.parse(b.fsrs.due) || byIdAsc(a, b));

  // Chủ ghi chú: thẻ có log hôm nay. Log của thẻ đã xóa không tạo chủ nhưng vẫn tính giới hạn thẻ mới.
  const owners = new Map(); // noteId -> Set(cardId)
  let newDone = 0;
  for (const log of todayLogs) {
    if (log.fsrsLog?.state === 0) newDone++;
    const card = cardById.get(log.cardId);
    if (!card) continue;
    if (!owners.has(card.noteId)) owners.set(card.noteId, new Set());
    owners.get(card.noteId).add(card.id);
  }
  const newLimit = Math.max(0, settings.newCardsPerDay - newDone);

  const order = new Map(); // deckId -> vị trí trong cây
  flattenTree(buildDeckTree(decks)).forEach((row, i) => order.set(row.deck.id, i));

  // Nhóm thẻ mới theo thư mục, đã sắp sẵn trong nhóm.
  const groupMap = new Map();
  for (const c of fresh) {
    if (!groupMap.has(c.deckId)) groupMap.set(c.deckId, []);
    groupMap.get(c.deckId).push(c);
  }
  const tpl = (c) => typeOf.get(c.id).templates.indexOf(c.template);
  for (const list of groupMap.values()) {
    list.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || tpl(a) - tpl(b) || byIdAsc(a, b));
  }
  const groups = [...groupMap.entries()].map(([deckId, list]) => ({ deckId, list }));
  groups.sort((a, b) => {
    const ia = order.has(a.deckId), ib = order.has(b.deckId);
    if (ia && ib) return order.get(a.deckId) - order.get(b.deckId);
    if (ia !== ib) return ia ? -1 : 1; // thư mục lạ đứng sau mọi thư mục có trong cây
    return a.deckId < b.deckId ? -1 : a.deckId > b.deckId ? 1 : 0;
  });

  return { decks, learning, review, groups, owners, newLimit };
}

// Chọn hàng đợi từ dữ liệu đã tính trước; `deckId` null = tất cả. Không sửa `prep`.
function select(prep, deckId) {
  const inScope = deckId == null ? null : subtreeIds(prep.decks, deckId);
  const keep = (c) => inScope === null || inScope.has(c.deckId);
  const { owners } = prep;
  const claimed = new Map(); // noteId -> cardId đã nhận trong lần chọn này
  const canTake = (card) => {
    const own = owners.get(card.noteId);
    if (own && own.size > 0) return own.has(card.id);
    const by = claimed.get(card.noteId);
    return by === undefined || by === card.id;
  };
  const take = (card) => {
    if (!canTake(card)) return false;
    if (!owners.get(card.noteId)?.has(card.id)) claimed.set(card.noteId, card.id);
    return true;
  };

  const learning = prep.learning.filter((c) => keep(c) && take(c));
  const review = prep.review.filter((c) => keep(c) && take(c));

  const newCards = [];
  const queues = prep.groups.map((g) => ({ list: g.list.filter(keep), i: 0 })).filter((g) => g.list.length > 0);
  while (newCards.length < prep.newLimit && queues.some((g) => g.i < g.list.length)) {
    for (const g of queues) {
      // Thẻ bị bỏ vì quy tắc anh em không tính vào lượt: lấy thẻ kế tiếp của nhóm.
      while (g.i < g.list.length && newCards.length < prep.newLimit) {
        const card = g.list[g.i++];
        if (take(card)) { newCards.push(card); break; }
      }
      if (newCards.length >= prep.newLimit) break;
    }
  }

  const counts = { learning: learning.length, review: review.length, new: newCards.length };
  counts.total = counts.learning + counts.review + counts.new;
  return { learning, review, newCards, counts };
}

export function buildQueue({ cards, notes, decks, todayLogs, settings, now, deckId = null, scheduler = createScheduler(settings) }) {
  return select(prepare({ cards, notes, decks, todayLogs, settings, now, scheduler }), deckId);
}

// Số trên màn hình chính: tổng và từng thư mục. Dùng chung `prepare`, mỗi thư mục chạy đúng `select`.
export function computeHomeData({ cards, notes, decks, todayLogs, settings, now }) {
  const prep = prepare({ cards, notes, decks, todayLogs, settings, now });
  const perDeck = new Map();
  for (const d of decks) perDeck.set(d.id, select(prep, d.id).counts);
  return { counts: select(prep, null).counts, perDeck };
}

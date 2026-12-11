// Phiên ôn: máy trạng thái trong bộ nhớ cho MỘT lượt ôn. Logic thuần (không DOM, không IndexedDB).
// Phiên KHÔNG BAO GIỜ ghi cơ sở dữ liệu: màn hình ôn (Task 18) ghi bằng recordReview / undoReview
// theo kết quả mà rate() và undo() trả về.
//
// Quy tắc đang giữ:
// - Danh sách "đang học" luôn xếp theo due rồi id; thẻ nào cũng được chèn đúng chỗ, không bao giờ dồn cuối.
// - Không sửa thẻ hay mảng đầu vào: cardAfter là đối tượng mới { ...cardBefore, fsrs }.
// - Hoàn tác nhiều bước: mỗi lần chấm đẩy một mục vào ngăn xếp; undo lấy mục trên cùng.
// - Thẻ bị xóa giữa phiên (dropCards) biến mất khỏi mọi nơi, kể cả ngăn hoàn tác.

const MAX_DURATION_MS = 60000;

const byDueThenId = (a, b) => Date.parse(a.fsrs.due) - Date.parse(b.fsrs.due)
  || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function createReviewSession({ learning, review, newCards, scheduler, dayEnd, learnAheadMs = 20 * 60000 }) {
  // Bản sao: không bao giờ đụng vào mảng của người gọi.
  const lists = {
    learning: [...learning].sort(byDueThenId),
    review: [...review],
    new: [...newCards],
  };
  let current = null; // { card, phase, source }
  const undoStack = []; // { cardBefore, cardAfter, logId, source }
  let reviewed = 0;

  // Chèn thẻ vào danh sách đang học, giữ thứ tự due rồi id.
  function insertLearning(card) {
    const list = lists.learning;
    let i = 0;
    while (i < list.length && byDueThenId(list[i], card) <= 0) i++;
    list.splice(i, 0, card);
  }

  // Trả thẻ về ĐẦU danh sách nó được lấy ra (đang học thì chèn đúng thứ tự).
  function putBack(card, source) {
    if (source === 'learning') insertLearning(card);
    else lists[source].unshift(card);
  }

  function removeFromLearning(id) {
    const i = lists.learning.findIndex((c) => c.id === id);
    if (i >= 0) lists.learning.splice(i, 1);
  }

  function take(source, now) {
    const card = lists[source].shift();
    current = { card, phase: 'question', source };
    return { card, phase: 'question' };
  }

  return {
    next(now) {
      // Đang có thẻ hiện thì trả đúng thẻ đó, không đổi gì.
      if (current) return { card: current.card, phase: current.phase };
      const l = lists.learning;
      if (l.length > 0 && Date.parse(l[0].fsrs.due) <= now.getTime()) return take('learning', now);
      if (lists.review.length > 0) return take('review', now);
      if (lists.new.length > 0) return take('new', now);
      // Ôn sớm: thẻ đang học tới hạn trong learnAheadMs tới.
      if (l.length > 0 && Date.parse(l[0].fsrs.due) <= now.getTime() + learnAheadMs) return take('learning', now);
      return { done: true, laterCount: l.length, nextDue: l.length > 0 ? l[0].fsrs.due : null };
    },

    get current() {
      return current ? { card: current.card, phase: current.phase } : null;
    },

    flip() {
      if (current && current.phase === 'question') current.phase = 'answer';
    },

    rate(rating, now, durationMs) {
      if (!current || current.phase !== 'answer') throw new Error('Chưa lật thẻ.');
      if (![1, 2, 3, 4].includes(rating)) throw new Error('Mức chấm không hợp lệ.');
      const cardBefore = current.card;
      const { fsrs, fsrsLog } = scheduler.rate(cardBefore, rating, now);
      const cardAfter = { ...cardBefore, fsrs };
      const log = {
        id: crypto.randomUUID(),
        cardId: cardBefore.id,
        noteId: cardBefore.noteId,
        reviewedAt: now.toISOString(),
        rating,
        durationMs: Math.min(durationMs, MAX_DURATION_MS),
        fsrsLog,
      };
      if ((fsrs.state === 1 || fsrs.state === 3) && Date.parse(fsrs.due) < dayEnd.getTime()) {
        insertLearning(cardAfter);
      }
      undoStack.push({ cardBefore, cardAfter, logId: log.id, source: current.source });
      current = null;
      reviewed++;
      return { cardBefore, cardAfter, log };
    },

    undo() {
      const entry = undoStack.pop();
      if (!entry) return null;
      // Gỡ cardAfter khỏi danh sách đang học. Nếu chính nó đang hiện (vừa lấy lại nhờ ôn sớm) thì bỏ luôn.
      removeFromLearning(entry.cardAfter.id);
      // Thẻ khác đang hiện (nếu có) quay về đầu danh sách của nó, dữ liệu giữ nguyên.
      if (current && current.card.id !== entry.cardAfter.id) putBack(current.card, current.source);
      current = { card: entry.cardBefore, phase: 'question', source: entry.source };
      reviewed--;
      return { cardBefore: entry.cardBefore, logId: entry.logId };
    },

    dropCards(cardIds) {
      for (const key of Object.keys(lists)) lists[key] = lists[key].filter((c) => !cardIds.has(c.id));
      if (current && cardIds.has(current.card.id)) current = null;
      for (let i = undoStack.length - 1; i >= 0; i--) {
        if (cardIds.has(undoStack[i].cardBefore.id)) undoStack.splice(i, 1);
      }
    },

    // Số thẻ còn lại cho "Đang học · Ôn lại · Mới": gồm cả thẻ đang hiện, tính vào danh sách nó được lấy ra.
    get remaining() {
      const n = (key) => lists[key].length + (current && current.source === key ? 1 : 0);
      return { learning: n('learning'), review: n('review'), new: n('new') };
    },

    get stats() {
      return { reviewed };
    },
  };
}

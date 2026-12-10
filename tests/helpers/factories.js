// Hàm dựng bản ghi mẫu cho test. Mặc định (đè bằng `over`):
// - Mọi hàm: id mới `crypto.randomUUID()` mỗi lần gọi (trừ khi `over.id` có); ngày '2026-12-10T13:00:00.000Z'.
// - makeDeck: name 'Thư mục', parentId null, archived false.
// - makeNote: type 'basic', deckId mới, tags [], fields { front, back, extra }, source { kind: 'manual' }.
// - makeCard: thẻ MỚI của ghi chú xuôi: template 'forward', fsrs.state 0, due = createdAt, các số bằng 0,
//   last_review null. `over.fsrs` (nếu có) dùng nguyên; khóa FSRS viết lẻ (state, due, ...) đè vào fsrs.
// - makeLog: rating 3, durationMs 5000, fsrsLog của thẻ mới (state 0); `prevState` đặt fsrsLog.state.
const NOW = '2026-12-10T13:00:00.000Z';
const FSRS_KEYS = ['state', 'due', 'stability', 'difficulty', 'last_review', 'learning_steps', 'scheduled_days', 'reps', 'lapses'];

export function makeDeck(over = {}) {
  return {
    id: crypto.randomUUID(), name: 'Thư mục', parentId: null, archived: false,
    createdAt: NOW, updatedAt: NOW,
    ...over,
  };
}

export function makeNote(over = {}) {
  return {
    id: crypto.randomUUID(), type: 'basic', deckId: crypto.randomUUID(), tags: [],
    fields: { front: 'Mặt trước', back: 'Mặt sau', extra: '' },
    source: { kind: 'manual' }, createdAt: NOW, updatedAt: NOW,
    ...over,
  };
}

export function makeCard(over = {}) {
  const { fsrs: whole, ...rest } = over;
  const createdAt = rest.createdAt ?? NOW;
  let fsrs;
  if (whole) {
    fsrs = whole;
  } else {
    fsrs = {
      due: createdAt, stability: 0, difficulty: 0, scheduled_days: 0,
      reps: 0, lapses: 0, learning_steps: 0, state: 0, last_review: null,
    };
    for (const k of FSRS_KEYS) {
      if (k in rest) fsrs[k] = rest[k];
    }
  }
  for (const k of FSRS_KEYS) delete rest[k];
  return {
    id: crypto.randomUUID(), noteId: crypto.randomUUID(), template: 'forward',
    deckId: crypto.randomUUID(), fsrs, createdAt,
    ...rest,
  };
}

export function makeLog(over = {}) {
  const { prevState, fsrsLog, ...rest } = over;
  const log = fsrsLog ?? {
    state: 0, due: NOW, stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0,
  };
  if (prevState !== undefined) log.state = prevState;
  return {
    id: crypto.randomUUID(), cardId: crypto.randomUUID(), noteId: crypto.randomUUID(),
    reviewedAt: NOW, rating: 3, durationMs: 5000, fsrsLog: log,
    ...rest,
  };
}

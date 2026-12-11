// Cầu nối giữa dữ liệu lưu (ngày là chuỗi ISO UTC) và ts-fsrs (ngày là Date).
// Quy tắc: bản ghi lưu không bao giờ chứa Date; chỉ đổi sang Date khi gọi ts-fsrs.
import FSRS from '../../lib/ts-fsrs/fsrs.js';

export function newCardFsrs(now) {
  const c = FSRS.createEmptyCard(now);
  return fromTsCard(c);
}

// ts-fsrs nhận thẳng chuỗi ISO; chỉ cần đổi last_review null thành undefined.
export function toFsrsInput(fsrs) {
  return { ...fsrs, last_review: fsrs.last_review ?? undefined };
}

const iso = (d) => (d instanceof Date ? d.toISOString() : new Date(d).toISOString());

export function fromTsCard(card) {
  return {
    due: iso(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    learning_steps: card.learning_steps,
    state: card.state,
    last_review: card.last_review ? iso(card.last_review) : null,
  };
}

// Bỏ `rating` và `review`: đã lưu ở reviewLog.rating và reviewLog.reviewedAt.
export function fromTsLog(log) {
  return {
    state: log.state,
    due: iso(log.due),
    stability: log.stability,
    difficulty: log.difficulty,
    scheduled_days: log.scheduled_days,
    learning_steps: log.learning_steps,
  };
}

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

// --- Phần 2: xếp lịch, xem trước, ngày học, định dạng khoảng thời gian ---
// Ngày học tính theo giờ máy, bắt đầu lúc `dayStartHour`; mọi ngày giờ lưu trữ vẫn là chuỗi ISO UTC.

// Tạo bộ xếp lịch từ cài đặt (đã qua normalizeSettings).
// Dùng `repeat`/`next` của ts-fsrs 6.0.1: đã đánh dấu deprecated nhưng vẫn chạy đúng; thư viện được ghim phiên bản.
export function createScheduler(settings) {
  const params = FSRS.generatorParameters({
    request_retention: settings.desiredRetention,
    maximum_interval: settings.maximumInterval,
    enable_fuzz: settings.enableFuzz,
    learning_steps: settings.learningSteps,
    relearning_steps: settings.relearningSteps,
  });
  const f = FSRS.fsrs(params);

  return {
    // Trả về kết quả cho 4 mức chấm 1..4, kèm khoảng thời gian tới lần ôn kế tiếp (ms).
    preview(card, now) {
      const result = f.repeat(toFsrsInput(card.fsrs), now);
      const out = {};
      for (const rating of [1, 2, 3, 4]) {
        const fsrs = fromTsCard(result[rating].card);
        out[rating] = { fsrs, intervalMs: Date.parse(fsrs.due) - now.getTime() };
      }
      return out;
    },
    // Áp dụng một lần chấm; trả về trạng thái thẻ mới và nhật ký (trạng thái TRƯỚC khi chấm).
    rate(card, rating, now) {
      const r = f.next(toFsrsInput(card.fsrs), now, rating);
      return { fsrs: fromTsCard(r.card), fsrsLog: fromTsLog(r.log) };
    },
    // Xác suất còn nhớ (số thực). Thẻ mới trả 0.
    retrievability(card, now) {
      return f.retrievability(toFsrsInput(card.fsrs), now);
    },
  };
}

// Lúc bắt đầu "ngày học" chứa `now`, theo giờ máy. Không sửa đối số `now`.
// Trước `dayStartHour` (ví dụ 03:59) thì vẫn thuộc ngày hôm trước.
export function dayStart(now, dayStartHour = 4) {
  const d = new Date(now.getTime());
  d.setHours(dayStartHour, 0, 0, 0);
  if (now.getHours() < dayStartHour) d.setDate(d.getDate() - 1);
  return d;
}

// Ngày học kế tiếp: cộng một ngày theo lịch (setDate), không cộng 24 giờ.
// Khác biệt quan trọng khi có chuyển giờ mùa hè: 24 giờ có thể lệch một tiếng.
export function nextDayStart(now, dayStartHour = 4) {
  const d = dayStart(now, dayStartHour);
  d.setDate(d.getDate() + 1);
  return d;
}

// Định dạng khoảng thời gian cho nút chấm. Làm tròn theo từng mức, tháng = 30 ngày, năm = 365 ngày.
// Dấu phẩy thập phân kiểu tiếng Việt; bỏ ",0" để "1 tháng" chứ không "1,0 tháng".
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function formatDecimalVi(x) {
  return Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ',');
}

export function formatInterval(ms) {
  if (ms < MINUTE) return 'dưới 1 phút';
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(ms / HOUR);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${days} ngày`;
  const months = Math.round((ms / (30 * DAY)) * 10) / 10;
  if (months < 12) return `${formatDecimalVi(months)} tháng`;
  const years = Math.round((ms / (365 * DAY)) * 10) / 10;
  return `${formatDecimalVi(years)} năm`;
}

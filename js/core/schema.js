// Hằng số và cài đặt mặc định của dữ liệu. Logic thuần: không DOM, không IndexedDB.

// Tăng số này mỗi khi đổi hình dạng dữ liệu (kể cả thêm kiểu thẻ), kèm bước nâng cấp
// trong migrations.js, file backup mẫu trong tests/fixtures/ và test.
export const SCHEMA_VERSION = 1;

// Tên IndexedDB. KHÔNG BAO GIỜ đổi.
export const DB_NAME = 'flashcard-app';

// Tên các kho. KHÔNG BAO GIỜ đổi. Kho 'local' chỉ chứa dữ liệu riêng của máy
// (ví dụ tay cầm thư mục backup) nên KHÔNG đưa vào backup.
export const STORE_NAMES = ['meta', 'decks', 'notes', 'cards', 'reviewLogs', 'media', 'local'];

// Cài đặt mặc định, đúng bảng ở design.md mục 7.3.
export const DEFAULT_SETTINGS = {
  newCardsPerDay: 20,
  desiredRetention: 0.9,
  dayStartHour: 4,
  learningSteps: ['1m', '10m'],
  relearningSteps: ['10m'],
  maximumInterval: 36500,
  enableFuzz: true,
  theme: 'auto',
  reminderEnabled: false,
  reminderTime: '20:00',
};

// Lấy mặc định, đè bằng giá trị đã lưu. Giữ cả khóa lạ (để bản app mới hơn
// thêm cài đặt thì bản cũ không làm mất). Mảng được chép ra bản mới để
// sửa kết quả không làm hỏng DEFAULT_SETTINGS.
export function normalizeSettings(raw = {}) {
  const out = { ...DEFAULT_SETTINGS, ...raw };
  for (const key of Object.keys(out)) {
    if (Array.isArray(out[key])) out[key] = [...out[key]];
  }
  return out;
}

// ---------- Kiểm tra cài đặt (màn hình Cài đặt dùng trước khi lưu) ----------
const STEP_RE = /^\d+(m|h|d)$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const STEPS_ERROR = 'Mỗi bước gồm số và đơn vị m, h hoặc d, ví dụ: 1m, 10m.';

function isIntIn(v, min, max) {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}
function stepsOk(v) {
  return Array.isArray(v) && v.every((s) => typeof s === 'string' && STEP_RE.test(s));
}

// Trả về { tênCàiĐặt: câuBáo } cho từng giá trị sai; rỗng nghĩa là hợp lệ.
export function validateSettings(s) {
  const e = {};
  if (!isIntIn(s.newCardsPerDay, 0, 9999)) e.newCardsPerDay = 'Nhập số nguyên từ 0 đến 9999.';
  if (typeof s.desiredRetention !== 'number' || !(s.desiredRetention >= 0.7 && s.desiredRetention <= 0.99)) {
    e.desiredRetention = 'Nhập số từ 0,70 đến 0,99.';
  }
  if (!isIntIn(s.dayStartHour, 0, 23)) e.dayStartHour = 'Nhập số nguyên từ 0 đến 23.';
  if (!stepsOk(s.learningSteps)) e.learningSteps = STEPS_ERROR;
  if (!stepsOk(s.relearningSteps)) e.relearningSteps = STEPS_ERROR;
  if (!isIntIn(s.maximumInterval, 1, 36500)) e.maximumInterval = 'Nhập số nguyên từ 1 đến 36500.';
  if (!['auto', 'light', 'dark'].includes(s.theme)) e.theme = 'Chọn Tự động, Sáng hoặc Tối.';
  if (typeof s.enableFuzz !== 'boolean') e.enableFuzz = 'Chỉ nhận bật hoặc tắt.';
  if (typeof s.reminderEnabled !== 'boolean') e.reminderEnabled = 'Chỉ nhận bật hoặc tắt.';
  if (typeof s.reminderTime !== 'string' || !TIME_RE.test(s.reminderTime)) e.reminderTime = 'Nhập giờ dạng HH:MM, ví dụ 20:00.';
  return e;
}

// '1m, 10m' -> ['1m','10m']; chuỗi rỗng -> []; sai dạng -> null.
export function parseSteps(text) {
  const t = String(text).trim();
  if (t === '') return [];
  const parts = t.split(',').map((p) => p.trim());
  return parts.every((p) => STEP_RE.test(p)) ? parts : null;
}

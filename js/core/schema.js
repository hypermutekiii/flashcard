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

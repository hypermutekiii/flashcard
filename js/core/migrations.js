// Các bước nâng cấp dữ liệu. Logic thuần: không DOM, không IndexedDB.
// QUY TẮC: không bao giờ sửa hay xóa một bước đã phát hành; muốn đổi thì thêm bước mới.
import { SCHEMA_VERSION } from './schema.js';

export const MIGRATIONS = [
  {
    version: 1,
    // Bản đầu tiên: tạo mọi kho. Tên kho và tên chỉ mục KHÔNG BAO GIỜ được đổi.
    createStores: [
      { name: 'meta' },  // khóa viết ngoài: 'collection', 'settings'
      { name: 'decks', keyPath: 'id', indexes: [['parentId', 'parentId']] },
      { name: 'notes', keyPath: 'id', indexes: [['deckId', 'deckId'], ['tags', 'tags', { multiEntry: true }], ['updatedAt', 'updatedAt']] },
      { name: 'cards', keyPath: 'id', indexes: [['noteId', 'noteId'], ['deckId', 'deckId'], ['fsrs.due', 'fsrs.due'], ['fsrs.state', 'fsrs.state']] },
      { name: 'reviewLogs', keyPath: 'id', indexes: [['cardId', 'cardId'], ['reviewedAt', 'reviewedAt']] },
      { name: 'media', keyPath: 'id' },
      { name: 'local' }, // khóa viết ngoài; kho này KHÔNG đưa vào backup
    ],
    migrateDump: (dump) => dump, // chưa có dữ liệu cũ hơn để chuyển đổi
  },
];

// Đưa một bản dữ liệu (dump) từ phiên bản fromVersion lên bản mới nhất,
// chạy lần lượt các bước có version > fromVersion.
export function migrateDump(dump, fromVersion) {
  if (fromVersion > SCHEMA_VERSION) {
    throw new Error('Dữ liệu này từ bản app mới hơn. Hãy cập nhật app trước.');
  }
  let out = dump;
  for (const m of MIGRATIONS) {
    if (m.version > fromVersion) out = m.migrateDump(out);
  }
  return out;
}

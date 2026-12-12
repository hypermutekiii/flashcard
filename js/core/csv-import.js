// Từ văn bản CSV thành ghi chú: đọc cột, kiểm tra từng dòng, tìm dòng trùng, lập kế hoạch nhập.
// Logic thuần: không DOM, không IndexedDB. Việc ghi vào kho là của tầng trên.
import { stripBom, stripFences, detectDelimiter, parseCsv } from './csv.js';
import { nfc, fold, textKey, parseTags } from './text.js';
import { parseDeckPath, findChild, planEnsurePath } from './deck-tree.js';
import { newNote, planNoteSave } from './notes.js';
import { findMathErrors } from './render.js';

export const COLUMN_ALIASES = {
  front: ['mat_truoc', 'front'],
  back: ['mat_sau', 'back'],
  extra: ['chu_thich', 'extra', 'ghi_chu'],
  tags: ['tag', 'tags'],
  deck: ['thu_muc', 'deck'],
  type: ['kieu', 'type'],
};

const NO_HEADER_COLUMNS = { front: 0, back: 1, extra: 2, tags: 3 };
const NO_HEADER_WARNING = 'Dòng đầu không có tên cột quen thuộc. App hiểu các cột theo thứ tự: mặt trước, mặt sau, chú thích, tag.';

// "Mặt trước", "mat-truoc", "MAT TRUOC" đều thành "mat_truoc".
function columnKey(cell) {
  return fold(cell).replace(/[\s-]+/g, '_');
}

// Chỉ cần MỘT tên cột quen là coi dòng đầu là tiêu đề. Cột trùng tên: lấy cột đầu tiên.
export function mapHeader(row) {
  const columns = {};
  row.forEach((cell, i) => {
    const key = columnKey(cell);
    for (const [name, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (aliases.includes(key) && columns[name] === undefined) columns[name] = i;
    }
  });
  if (Object.keys(columns).length === 0) return { columns: { ...NO_HEADER_COLUMNS }, hasHeader: false };
  return { columns, hasHeader: true };
}

// Ô trống → null (dùng kiểu mặc định); không nhận ra → undefined (lỗi).
export function parseTypeValue(value) {
  const v = fold(value);
  if (v === '') return null;
  if (['co ban', 'co-ban', 'basic'].includes(v)) return 'basic';
  if (['2 chieu', '2-chieu', 'basic-reverse', 'co ban (2 chieu)'].includes(v)) return 'basic-reverse';
  return undefined;
}

// Nội dung: NFC + bỏ khoảng trắng hai đầu, GIỮ xuống dòng bên trong (khối code, công thức nhiều dòng).
const cellText = (row, col) => nfc(col === undefined ? '' : (row[col] ?? '')).trim();

// Đi theo đường dẫn trong cây thư mục hiện có; thiếu một đoạn thì trả null.
function findDeckByPath(decks, parts) {
  let parentId = null;
  for (const name of parts) {
    const found = findChild(decks, parentId, name);
    if (!found) return null;
    parentId = found.id;
  }
  return parentId;
}

export function analyzeCsv({ text, defaultDeckId, defaultType, decks, notes }) {
  const cleaned = stripFences(stripBom(text));
  const delimiter = detectDelimiter(cleaned);
  const table = parseCsv(cleaned, delimiter);
  const { columns, hasHeader } = table.length > 0 ? mapHeader(table[0]) : { columns: NO_HEADER_COLUMNS, hasHeader: true };
  const warnings = hasHeader ? [] : [NO_HEADER_WARNING];
  const dataRows = hasHeader ? table.slice(1) : table;

  // Khóa trùng: "tên ghi chú đã chuẩn hóa" trong từng thư mục.
  const existing = new Set(notes.map((n) => `${n.deckId}\u0000${textKey(n.fields.front)}`));
  const seenAbove = new Set();

  const rows = [];
  for (const cells of dataRows) {
    if (cells.every((c) => c.trim() === '')) continue; // dòng toàn ô trống
    const front = cellText(cells, columns.front);
    const back = cellText(cells, columns.back);
    const extra = cellText(cells, columns.extra);
    const tags = parseTags(cellText(cells, columns.tags));
    const errors = [];

    if (front === '') errors.push('Thiếu mặt trước.');
    if (back === '') errors.push('Thiếu mặt sau.');

    const typeCell = cellText(cells, columns.type);
    let type = defaultType;
    const parsedType = parseTypeValue(typeCell);
    if (parsedType === undefined) errors.push(`Kiểu lạ: “${typeCell}”.`);
    else if (parsedType !== null) type = parsedType;

    // Thư mục: ô trống thì dùng thư mục mặc định.
    const deckParts = parseDeckPath(cellText(cells, columns.deck));
    let deckId = null;
    let rowParts = null;
    let deckKey = null;
    if (deckParts.length === 0) {
      deckId = defaultDeckId ?? null;
      if (deckId === null) errors.push('Chưa có thư mục: hãy chọn thư mục mặc định hoặc điền cột thu_muc.');
      else deckKey = `id:${deckId}`;
    } else {
      deckId = findDeckByPath(decks, deckParts);
      if (deckId !== null) deckKey = `id:${deckId}`;
      else {
        rowParts = deckParts; // chưa có đủ: để bước lập kế hoạch tạo
        deckKey = `path:${deckParts.map(textKey).join('>')}`;
      }
    }

    let status = errors.length > 0 ? 'error' : 'ok';
    if (status === 'ok') {
      const key = `${deckKey}\u0000${textKey(front)}`;
      // Chỉ ghi chú có sẵn trong ĐÚNG thư mục này mới tính là trùng (thư mục chưa có thì chưa thể có ghi chú).
      const dupExisting = deckId !== null && existing.has(`${deckId}\u0000${textKey(front)}`);
      if (dupExisting || seenAbove.has(key)) status = 'duplicate';
      seenAbove.add(key);
    }

    // Công thức lỗi chỉ cảnh báo, dòng vẫn được nhập.
    // Kiểm từng ô RIÊNG như lúc hiển thị: ô chỉ có một công thức hiện kiểu riêng dòng, gộp ba ô lại là báo lỗi oan.
    const mathErrors = [front, back, extra].flatMap((cell) => findMathErrors(cell));
    rows.push({
      index: rows.length + 1, front, back, extra, tags, deckParts: rowParts, deckId,
      type, status, errors, mathErrors,
    });
  }

  const count = (s) => rows.filter((r) => r.status === s).length;
  return {
    delimiter, hasHeader, warnings, rows,
    summary: {
      ok: count('ok'), duplicates: count('duplicate'), errors: count('error'),
      mathWarnings: rows.filter((r) => r.mathErrors.length > 0).length,
    },
  };
}

// Thư mục thiếu tạo MỘT lần (cộng dồn qua các dòng, giữ cách viết của dòng gặp đầu tiên).
// createdAt tăng 1 mili giây mỗi ghi chú: thẻ mới xếp hàng theo thời điểm tạo,
// nên ra đúng thứ tự trong file.
export function buildImportPlan(analysis, { decks, includeDuplicates = false, importId, nowIso }) {
  const decksToCreate = [];
  const notes = [];
  const cards = [];
  const base = Date.parse(nowIso);
  for (const row of analysis.rows) {
    if (row.status === 'error' || (row.status === 'duplicate' && !includeDuplicates)) continue;
    let deckId = row.deckId;
    if (deckId === null) {
      const plan = planEnsurePath([...decks, ...decksToCreate], row.deckParts, nowIso);
      decksToCreate.push(...plan.created);
      deckId = plan.deckId;
    }
    const at = new Date(base + notes.length).toISOString();
    const note = newNote({
      type: row.type, deckId, tags: row.tags,
      fields: { front: row.front, back: row.back, extra: row.extra },
      source: { kind: 'csv', importId, importedAt: nowIso },
    }, at);
    const saved = planNoteSave({ oldNote: null, note, existingCards: [], nowIso: at });
    notes.push(saved.note);
    cards.push(...saved.create);
  }
  return { decksToCreate, notes, cards };
}

// Ví dụ: '50 thẻ mới · 2 trùng (bỏ qua) · 1 lỗi · sẽ tạo 1 thư mục mới'. Phần bằng 0 thì bỏ (trừ "thẻ mới").
export function formatImportSummary({ toImport, duplicates, includeDuplicates, errors, mathWarnings, newDecks }) {
  const parts = [`${toImport} thẻ mới`];
  if (duplicates > 0) parts.push(`${duplicates} trùng (${includeDuplicates ? 'vẫn nhập' : 'bỏ qua'})`);
  if (errors > 0) parts.push(`${errors} lỗi`);
  if (mathWarnings > 0) parts.push(`${mathWarnings} dòng có công thức lỗi`);
  if (newDecks > 0) parts.push(`sẽ tạo ${newDecks} thư mục mới`);
  return parts.join(' · ');
}

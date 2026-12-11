// Đọc và ghi CSV theo RFC 4180. Logic thuần: không DOM, không IndexedDB.

export const CSV_NOT_UTF8 = "File không phải UTF-8. Trong Excel hãy chọn Lưu dạng 'CSV UTF-8'.";

const BOM = String.fromCharCode(0xfeff); // BOM (U+FEFF) viết bằng mã số để không thành ký tự ẩn

// fatal: true để file bảng mã Windows bị từ chối, không đọc ra chữ sai âm thầm.
// TextDecoder tự bỏ BOM ở đầu.
export function decodeUtf8(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error(CSV_NOT_UTF8);
  }
}

export function stripBom(text) {
  return text.startsWith(BOM) ? text.slice(1) : text;
}

const OPEN_FENCE = /^\s*`{3,}[^`]*$/;
const CLOSE_FENCE = /^\s*`{3,}\s*$/;

// Bỏ rào ``` mà AI hay bọc quanh CSV. Chỉ xét dòng không rỗng đầu tiên:
// không có rào mở thì trả nguyên văn, để khối code nằm trong ô không bị đụng tới.
export function stripFences(text) {
  const lines = text.split('\n');
  const first = lines.findIndex((l) => l.trim() !== '');
  if (first < 0 || !OPEN_FENCE.test(lines[first].replace(/\r$/, ''))) return text;
  let body = lines.slice(first + 1);
  let last = body.length - 1;
  while (last >= 0 && body[last].trim() === '') last--;
  if (last >= 0 && CLOSE_FENCE.test(body[last].replace(/\r$/, ''))) {
    // Bỏ rào đóng và mọi thứ sau nó; giữ xuống dòng cuối của phần chữ.
    body = body.slice(0, last);
    body.push('');
  }
  return body.join('\n');
}

// Đếm từng dấu trên dòng đầu, bỏ qua phần trong ngoặc kép. Hòa hoặc không có thì dùng dấu phẩy.
export function detectDelimiter(text) {
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let inQuotes = false;
  for (const ch of text) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === '\n' || ch === '\r') break;
      if (ch in counts) counts[ch]++;
    }
  }
  let best = ',';
  for (const d of [';', '\t']) {
    if (counts[d] > counts[best]) best = d;
  }
  return best;
}

// Vòng lặp từng ký tự, hai trạng thái: trong / ngoài ngoặc kép (không dùng regex tách ô).
export function parseCsv(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  let wasQuoted = false; // ô hiện tại có ngoặc kép
  let rowQuoted = false; // dòng hiện tại có ô nào dùng ngoặc kép (để phân biệt "" với dòng trống)
  let line = 1;          // dòng hiện tại trong file
  let quoteLine = 0;     // dòng nơi ngoặc kép đang mở

  const endCell = () => {
    row.push(cell);
    cell = '';
    rowQuoted = rowQuoted || wasQuoted;
    wasQuoted = false;
  };
  const endRow = () => {
    endCell();
    // Bỏ dòng trống (một ô rỗng không có ngoặc kép); ô trống trong dòng có chữ thì giữ.
    if (!(row.length === 1 && row[0] === '' && !rowQuoted)) rows.push(row);
    row = [];
    rowQuoted = false;
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else {
        if (ch === '\n') line++;
        cell += ch;
      }
    } else if (ch === '"' && cell === '' && !wasQuoted) {
      inQuotes = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (ch === delimiter) {
      endCell();
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRow();
      line++;
    } else {
      cell += ch;
    }
  }
  if (inQuotes) throw new Error(`Dấu ngoặc kép chưa đóng ở dòng ${quoteLine}.`);
  if (cell !== '' || row.length > 0 || wasQuoted) endRow();
  return rows;
}

// Mọi ô đều đặt trong ngoặc kép để giữ nguyên dấu phẩy, xuống dòng, khoảng trắng.
// BOM giúp Excel đọc đúng tiếng Việt.
export function toCsv(rows, { bom = false } = {}) {
  const body = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',') + '\r\n')
    .join('');
  return (bom ? BOM : '') + body;
}

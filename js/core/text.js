// Xử lý chữ tiếng Việt: chuẩn hóa, so sánh, tìm không dấu, tag. Logic thuần.

const collator = new Intl.Collator('vi', { numeric: true });

export function nfc(s) {
  return s == null ? '' : String(s).normalize('NFC');
}

// Dùng cho tag và tên thư mục. KHÔNG dùng cho nội dung thẻ (nội dung phải giữ nguyên xuống dòng).
export function cleanText(s) {
  return nfc(s).replace(/\s+/g, ' ').trim();
}

// Khóa so sánh tag, tên thư mục, mặt trước: không phân biệt hoa thường.
export function textKey(s) {
  return cleanText(s).toLocaleLowerCase('vi');
}

// Bỏ dấu để tìm kiếm: "Trường Điện Từ" -> "truong dien tu".
export function fold(s) {
  return nfc(s).toLocaleLowerCase('vi').normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
    .replace(/\s+/g, ' ').trim();
}

export function matchesQuery(texts, query) {
  const words = fold(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const hay = fold(texts.join(' '));
  return words.every((w) => hay.includes(w));
}

export function parseTags(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(',');
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const tag = cleanText(raw);
    if (!tag) continue;
    const key = textKey(tag);
    if (seen.has(key)) continue; // giữ cách viết gặp đầu tiên
    seen.add(key);
    out.push(tag);
  }
  return out;
}

export function collectTags(notes) {
  return parseTags(notes.flatMap((n) => n.tags ?? [])).sort(collator.compare);
}

export function truncate(s, max) {
  const t = nfc(s).replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max) + '…' : t;
}

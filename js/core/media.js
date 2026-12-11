// Quy tắc về ảnh: logic thuần, không đụng DOM hay IndexedDB.
// ID ảnh là mã SHA-256 (hex thường, đúng 64 ký tự) của file WebP.

/** Dòng Markdown chèn ảnh vào nội dung thẻ. */
export function mediaMarkdown(id) {
  return '![](media:' + id + ')';
}

/** Mọi id ảnh trong Markdown: không trùng, theo thứ tự xuất hiện. */
export function findMediaIds(markdown) {
  const ids = [];
  for (const m of String(markdown).matchAll(/!\[[^\]]*\]\(media:([0-9a-f]{64})\)/g)) {
    if (!ids.includes(m[1])) ids.push(m[1]);
  }
  return ids;
}

/** Thu nhỏ cho cạnh dài nhất không quá maxEdge, giữ tỉ lệ; không bao giờ phóng to. */
export function fitWithin(width, height, maxEdge = 1600) {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const k = maxEdge / longest;
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

/**
 * Dán gì? Có chữ thì luôn dán chữ: Excel, Word chép cả chữ lẫn ảnh,
 * mà người dùng muốn chữ. Chỉ khi không có chữ mà có file ảnh mới dán ảnh.
 */
export function pickPasteAction({ types, hasImageFile }) {
  if (types.includes('text/plain')) return 'text';
  return hasImageFile ? 'image' : 'text';
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

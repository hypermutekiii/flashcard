// Phần dùng chung của máy chủ tĩnh: kiểu file, đường dẫn an toàn, xử lý một yêu cầu.
// Dùng bởi tools/serve.mjs (cổng 8080) và tools/browser-test.mjs (cổng 8081).
import fs from 'node:fs';
import path from 'node:path';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

/** Kiểu nội dung (Content-Type) theo đuôi file; đuôi lạ thì trả kiểu nhị phân chung. */
export function contentTypeFor(filePath) {
  return CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * Đổi phần đường dẫn của URL thành đường dẫn file trong rootDir.
 * Trả null nếu đường dẫn không an toàn:
 * - đi ra ngoài rootDir (kể cả khi viết `..` dạng mã hóa `%2F`);
 * - có đoạn bắt đầu bằng `.` (chặn `..` và thư mục ẩn như `.git`);
 * - có dấu `:` (trên Windows, `C:` hay `file:stream` trỏ ra chỗ khác).
 * Đường dẫn kết thúc bằng `/` thì lấy `index.html` trong thư mục đó.
 */
export function resolveSafePath(rootDir, urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null; // mã %xx hỏng
  }
  if (decoded.includes('\0')) return null;
  if (decoded.endsWith('/')) decoded += 'index.html';

  const segments = decoded.split(/[\\/]+/).filter((s) => s !== '');
  if (segments.some((s) => s.startsWith('.') || s.includes(':'))) return null;

  const root = path.resolve(rootDir);
  const full = path.resolve(root, ...segments);
  const rel = path.relative(root, full);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return full;
}

function sendText(res, status, text) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

/**
 * Trả lời một yêu cầu HTTP bằng file trong rootDir.
 * Mọi phản hồi có `Cache-Control: no-store`, để Edge luôn lấy bản mới nhất khi đang sửa code.
 */
export function serveStatic(rootDir, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Chỉ nhận GET và HEAD');
    return;
  }

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    sendText(res, 400, 'Địa chỉ không hợp lệ');
    return;
  }

  const filePath = resolveSafePath(rootDir, url.pathname);
  if (!filePath) {
    sendText(res, 404, 'Không tìm thấy');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err) {
      sendText(res, 404, 'Không tìm thấy');
      return;
    }
    if (stat.isDirectory()) {
      // Thiếu `/` ở cuối: chuyển sang có `/`, để đường dẫn tương đối trong trang trỏ đúng chỗ.
      res.writeHead(301, { Location: url.pathname + '/' + url.search, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentTypeFor(filePath),
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
}

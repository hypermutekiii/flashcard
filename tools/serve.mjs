// Máy chủ thử khi phát triển: `npm start` → http://localhost:8080
// - Chỉ nghe ở 127.0.0.1, nên máy khác trong mạng không vào được.
// - Cổng 8080 cố định. Trình duyệt giữ dữ liệu (IndexedDB) theo địa chỉ gốc gồm cả cổng;
//   đổi cổng là sang địa chỉ gốc khác và không thấy dữ liệu thử cũ nữa. Vì vậy cổng bận
//   thì báo lỗi và dừng, không tự đổi sang cổng khác.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveStatic } from './static-paths.mjs';

const PORT = 8080;
const HOST = '127.0.0.1';
// Thư mục gốc của repo (thư mục cha của tools/)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const server = http.createServer((req, res) => serveStatic(ROOT, req, res));

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('Cổng 8080 đang bận. Có thể npm start đang chạy ở cửa sổ khác. Hãy tắt nó rồi chạy lại.');
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, HOST, () => {
  console.log('Đang chạy: http://localhost:8080  (Ctrl+C để dừng)');
});

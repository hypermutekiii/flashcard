// Phần logic thuần của `npm run phat-hanh` (không đụng file, không chạy lệnh) để test được.
// Phần có tác dụng phụ nằm ở tools/phat-hanh.mjs.

// Khai báo phiên bản: `APP_VERSION = '1.2.3'` (có thể có `export const` hoặc `const` đứng trước).
const KHAI_BAO = /\bAPP_VERSION(\s*=\s*')(\d+\.\d+\.\d+)(')/g;
const DANG_PHIEN_BAN = /^\d+\.\d+\.\d+$/;

// Mẫu file dữ liệu cá nhân không được có trong repo công khai (design 6.6; giữ khớp với .gitignore).
// Dòng cuối là tên file app tự đặt trong thư mục backup (js/core/backup-policy.js), bắt ở mọi thư mục
// vì file có thể bị chép ra ngoài ban-that/. File mẫu tests/fixtures/backup-v1.json vẫn được phép.
const MAU_RIENG_TU = new RegExp([
  /\.(csv|webp|apkg)$/,
  /flashcard-backup-/,
  /(^|\/)ban-th(at|u)\//,
  /(^|\/)(moi-nhat|thong-tin|truoc-[^/]*|\d{4}-\d{2}-\d{2})\.json$/,
].map((m) => m.source).join('|'), 'i');

// Đọc số phiên bản. Phải có đúng một khai báo, nếu không thì báo lỗi.
export function readAppVersion(source) {
  const found = [...source.matchAll(KHAI_BAO)];
  if (found.length !== 1) {
    throw new Error(`Tìm thấy ${found.length} chỗ khai báo APP_VERSION, cần đúng 1 chỗ.`);
  }
  return found[0][2];
}

// Đổi số phiên bản, giữ nguyên mọi thứ khác (kể cả kiểu xuống dòng CRLF/LF).
export function setAppVersion(source, version) {
  if (!DANG_PHIEN_BAN.test(version)) {
    throw new Error(`Số phiên bản "${version}" sai dạng, cần dạng X.Y.Z.`);
  }
  readAppVersion(source); // báo lỗi nếu không đúng một khai báo
  return source.replace(KHAI_BAO, (_m, a, _v, c) => `APP_VERSION${a}${version}${c}`);
}

// '1.0.9' -> '1.0.10'. Chỉ nhận ba số nguyên không âm.
export function bumpPatch(version) {
  if (!DANG_PHIEN_BAN.test(version)) {
    throw new Error(`Số phiên bản "${version}" sai dạng, cần dạng X.Y.Z.`);
  }
  const [major, minor, patch] = version.split('.');
  return `${major}.${minor}.${Number(patch) + 1}`;
}

// Trả về các đường dẫn trông như dữ liệu cá nhân (thẻ, ảnh, backup).
export function findPrivateFiles(paths) {
  return paths.filter((p) => MAU_RIENG_TU.test(p));
}

// Đọc đầu ra của git khi dùng -z: các đường dẫn cách nhau bằng ký tự NUL.
// Dùng -z (kèm core.quotepath=off) để tên file có dấu tiếng Việt không bị git bọc dấu ngoặc kép.
export function parseNulList(output) {
  return output.split('\0').filter((s) => s !== '');
}

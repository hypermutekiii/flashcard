// Phần logic thuần của `npm run phat-hanh` (không đụng file, không chạy lệnh) để test được.
// Phần có tác dụng phụ nằm ở tools/phat-hanh.mjs.

// Khai báo phiên bản: `APP_VERSION = '1.2.3'` (có thể có `export const` hoặc `const` đứng trước).
const KHAI_BAO = /\bAPP_VERSION(\s*=\s*')(\d+\.\d+\.\d+)(')/g;
const DANG_PHIEN_BAN = /^\d+\.\d+\.\d+$/;

// Mẫu file dữ liệu cá nhân không được có trong repo công khai (design 6.6; giữ khớp với .gitignore).
// Dòng thứ tư là tên file app tự đặt trong thư mục backup (js/core/backup-policy.js), bắt ở mọi thư mục
// vì file có thể bị chép ra ngoài ban-that/. File mẫu tests/fixtures/backup-v1.json vẫn được phép.
// Dòng cuối là file thông tin riêng về người dùng (CLAUDE.local.md, tu-rieng-tu.local.txt).
const MAU_RIENG_TU = new RegExp([
  /\.(csv|webp|apkg)$/,
  /flashcard-backup-/,
  /(^|\/)ban-th(at|u)\//,
  /(^|\/)(moi-nhat|thong-tin|truoc-[^/]*|\d{4}-\d{2}-\d{2})\.json$/,
  /\.local\.(md|txt)$/,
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

// ---------- Chữ riêng tư ----------
// Danh sách chữ nằm ở tu-rieng-tu.local.txt (git bỏ qua). KHÔNG BAO GIỜ viết chữ thật vào đây hay vào test:
// file này cũng công khai.

// Mỗi dòng một chữ; bỏ dòng trống và dòng bắt đầu bằng #.
export function parseWordList(text) {
  return text.split(/\r?\n/).map((d) => d.trim()).filter((d) => d !== '' && !d.startsWith('#'));
}

// Cùng một chữ có dấu có hai cách lưu (NFC, NFD); đường dẫn Windows có thể viết \, \\ (trong code) hay /.
const chuanHoa = (s) => s.normalize('NFC').replace(/\\+/g, '/');

// Trả về các chữ trong `words` có mặt trong `text`. So nguyên chữ (nằm trong chữ dài hơn thì không tính),
// không phân biệt hoa thường; khoảng trắng trong chữ khớp cả chỗ xuống dòng.
export function findPrivateWords(text, words) {
  const t = chuanHoa(text);
  return words.filter((w) => {
    const mau = chuanHoa(w).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp(`(?<![\\p{L}\\p{N}])${mau}(?![\\p{L}\\p{N}])`, 'iu').test(t);
  });
}

// Đọc đầu ra của `git cat-file --batch`: "<mã> <loại> <số byte>\n<nội dung>\n" lặp lại.
export function parseCatFile(buffer) {
  const ds = [];
  for (let i = 0; i < buffer.length;) {
    const j = buffer.indexOf(10, i);
    const dong = buffer.subarray(i, j < 0 ? buffer.length : j).toString('utf8');
    const m = /^(\S+) (\w+) (\d+)$/.exec(dong);
    if (!m || j < 0) throw new Error(`Không đọc được object của git: ${dong}`);
    const het = j + 1 + Number(m[3]);
    ds.push({ oid: m[1], type: m[2], content: buffer.subarray(j + 1, het) });
    i = het + 1;
  }
  return ds;
}

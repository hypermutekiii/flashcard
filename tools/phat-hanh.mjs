// `npm run phat-hanh`: đưa bản mới lên GitHub bằng một lệnh (design.md 6.6).
// Đây là CÁCH DUY NHẤT để push. Không bao giờ dùng --force.
// Bước nào lỗi thì in đúng một câu tiếng Việt, thoát mã 1 và không làm tiếp.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAppVersion, setAppVersion, bumpPatch, findPrivateFiles } from './phat-hanh-core.mjs';

// Thư mục gốc của repo (thư mục cha của tools/); mọi lệnh chạy ở đây.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE_PHIEN_BAN = path.join(ROOT, 'js', 'version.js');
const FILE_SW = path.join(ROOT, 'sw.js');
const URL_PAGES = 'https://hypermutekiii.github.io/flashcard/';

// Chạy git không qua shell. Trả về { ok, out, err }.
function git(...args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

function dung(cauThongBao) {
  console.error('\n' + cauThongBao);
  process.exit(1);
}

// Đọc bằng utf8 không đổi gì, nên kiểu xuống dòng (CRLF/LF) của file được giữ nguyên.
const docFile = (p) => readFileSync(p, 'utf8');

// 1. Phải đang ở nhánh main.
const nhanh = git('rev-parse', '--abbrev-ref', 'HEAD');
if (!nhanh.ok || nhanh.out !== 'main') {
  dung(`Đang ở nhánh "${nhanh.out}", chưa phải nhánh main. Hãy chuyển sang main (git checkout main) rồi chạy lại.`);
}

// 2. Không còn thay đổi chưa commit ở file đang theo dõi (file mới chưa add thì bỏ qua,
//    vì lệnh này chỉ add đúng hai file phiên bản).
const trangThai = git('status', '--porcelain', '--untracked-files=no');
if (!trangThai.ok || trangThai.out !== '') {
  dung('Còn thay đổi chưa commit. Hãy commit (hoặc bỏ) các thay đổi đó rồi chạy lại.');
}

// 3. Phải có remote origin.
if (!git('remote', 'get-url', 'origin').ok) {
  dung('Chưa có remote "origin". Hãy chạy: git remote add origin https://github.com/hypermutekiii/flashcard.git rồi chạy lại.');
}

// 4. Repo công khai: không được chứa thẻ, ảnh, csv, backup.
const dsFile = git('ls-files');
if (!dsFile.ok) dung('Không đọc được danh sách file của git.');
const rieng = findPrivateFiles(dsFile.out.split('\n').filter(Boolean));
if (rieng.length > 0) {
  dung('Repo đang chứa file có thể là dữ liệu cá nhân, không được đưa lên GitHub công khai:\n  '
    + rieng.join('\n  ') + '\nHãy gỡ chúng khỏi git (git rm --cached) rồi chạy lại.');
}

// 5. Hai file phải đang cùng một phiên bản.
const goc = { phienBan: docFile(FILE_PHIEN_BAN), sw: docFile(FILE_SW) };
let cu;
try {
  cu = readAppVersion(goc.phienBan);
  const cuSw = readAppVersion(goc.sw);
  if (cu !== cuSw) {
    dung(`js/version.js ghi ${cu} nhưng sw.js ghi ${cuSw}. Hai số phải bằng nhau; hãy sửa cho khớp rồi chạy lại.`);
  }
} catch (e) {
  dung(e.message);
}

// 6. Tăng số vá ở cả hai file.
const moi = bumpPatch(cu);
writeFileSync(FILE_PHIEN_BAN, setAppVersion(goc.phienBan, moi));
writeFileSync(FILE_SW, setAppVersion(goc.sw, moi));
console.log(`Phiên bản ${cu} -> ${moi}. Đang chạy test...\n`);

// 7. Chạy đúng thứ `npm test` chạy (một chuỗi cố định, không có tham số lạ nên dùng shell an toàn). Hỏng thì trả hai file về NGUYÊN VĂN ban đầu.
const test = spawnSync('npm test', { cwd: ROOT, stdio: 'inherit', shell: true });
if (test.status !== 0) {
  writeFileSync(FILE_PHIEN_BAN, goc.phienBan);
  writeFileSync(FILE_SW, goc.sw);
  dung('Test không qua nên chưa phát hành, hai file phiên bản đã trả về số cũ. Hãy sửa lỗi test rồi chạy lại.');
}

// 8. Commit. Không có dòng Co-Authored-By vì đây là lệnh của chính chủ dự án.
const loiKhiHuy = () => {
  // Dùng khi commit lỗi: trả hai file về như cũ.
  writeFileSync(FILE_PHIEN_BAN, goc.phienBan);
  writeFileSync(FILE_SW, goc.sw);
};
const them = git('add', 'js/version.js', 'sw.js');
const commit = them.ok ? git('commit', '-m', `Phát hành phiên bản ${moi}`) : them;
if (!commit.ok) {
  git('reset', 'HEAD', '--', 'js/version.js', 'sw.js');
  loiKhiHuy();
  dung(`Không commit được (${commit.err || commit.out}). Hai file phiên bản đã trả về số cũ.`);
}
const commitVuaTao = git('rev-parse', 'HEAD').out;

// 9. Push. KHÔNG BAO GIỜ --force.
const push = spawnSync('git', ['push', '-u', 'origin', 'main'], { cwd: ROOT, encoding: 'utf8' });
if (push.status !== 0) {
  console.error((push.stderr ?? '').trim());
  // 10. Chỉ gỡ khi HEAD vẫn đúng là commit vừa tạo; --keep không đụng thay đổi nào khác.
  const dau = git('rev-parse', 'HEAD').out;
  if (dau === commitVuaTao && git('reset', '--keep', 'HEAD~1').ok) {
    dung('Chưa đẩy lên được, máy đã trở lại như trước khi chạy lệnh. '
      + 'Có thể do: chưa đăng nhập GitHub, mất mạng, hoặc trên GitHub đã có bản mới hơn '
      + '(khi đó chạy git pull --ff-only rồi chạy lại lệnh).');
  }
  dung('Chưa đẩy lên được, và không tự gỡ được commit vừa tạo (HEAD đã khác). '
    + 'Hãy xem git log để kiểm tra trước khi làm tiếp.');
}

// 11. Xong.
console.log(`\nĐã phát hành phiên bản ${moi}.`);
console.log(`Địa chỉ: ${URL_PAGES}`);
console.log('Sau 1-2 phút GitHub Pages cập nhật; app đã cài sẽ hiện "Có bản mới · Cập nhật" ở màn hình chính.');

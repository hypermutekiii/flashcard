// `npm run phat-hanh`: đưa bản mới lên GitHub bằng một lệnh (design.md 6.6).
// Đây là CÁCH DUY NHẤT để push. Không bao giờ dùng --force.
// Bước nào lỗi thì nói rõ lý do bằng tiếng Việt, thoát mã 1 và không làm tiếp.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  readAppVersion, setAppVersion, bumpPatch, findPrivateFiles, parseNulList, parseWordList, findPrivateWords, parseCatFile,
} from './phat-hanh-core.mjs';
import { suiteProblem } from './test-output.mjs';

// Thư mục gốc của repo (thư mục cha của tools/); mọi lệnh chạy ở đây.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE_PHIEN_BAN = path.join(ROOT, 'js', 'version.js');
const FILE_SW = path.join(ROOT, 'sw.js');
const TEN_FILE_CHU = 'tu-rieng-tu.local.txt'; // các chữ không được lên GitHub; git bỏ qua file này
const URL_PAGES = 'https://hypermutekiii.github.io/flashcard/';

// Phải đạt HẾT mới được commit và push. Chạy lần lượt, bộ nào có vấn đề thì dừng ngay ở đó.
const BO_TEST = ['npm test', 'npm run test:browser'];

// Chạy git không qua shell. Trả về { ok, out, err }.
function git(...args) {
  // Tham số cuối là { raw: true } thì giữ nguyên đầu ra (cần cho -z, không cắt khoảng trắng).
  const opt = typeof args[args.length - 1] === "object" ? args.pop() : {};
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 2 ** 30 });
  return { ok: r.status === 0, out: opt.raw ? (r.stdout ?? '') : (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

// Nội dung ban đầu của hai file phiên bản, chỉ có trong lúc hai file đang mang số mới mà chưa commit.
let canTraLai = null;

// Dừng lệnh. Đang ở giữa chừng thì trả hai file về NGUYÊN VĂN ban đầu trước khi thoát.
function dung(cauThongBao) {
  if (canTraLai) {
    try {
      writeFileSync(FILE_PHIEN_BAN, canTraLai.phienBan);
      writeFileSync(FILE_SW, canTraLai.sw);
      cauThongBao += '\nChưa phát hành: không commit, không push, hai file phiên bản đã trả về số cũ.';
    } catch (e) {
      cauThongBao += `\nChưa phát hành: không commit, không push. Nhưng không trả lại được hai file phiên bản (${e.message}); hãy chạy: git checkout -- js/version.js sw.js`;
    }
  }
  console.error('\n' + cauThongBao);
  process.exit(1);
}

// Chạy một bộ test: in ra màn hình như bình thường, đồng thời giữ lại để đọc tên test hỏng.
// Lệnh là chuỗi cố định trong BO_TEST, không ghép gì từ ngoài vào, nên dùng shell an toàn (npm trên Windows cần shell).
function chayTest(lenh) {
  return new Promise((xong) => {
    const con = spawn(lenh, { cwd: ROOT, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const stdout = [];
    const stderr = [];
    con.stdout.on('data', (d) => { process.stdout.write(d); stdout.push(d); });
    con.stderr.on('data', (d) => { process.stderr.write(d); stderr.push(d); });
    con.on('error', (e) => xong({ ok: false, stdout: '', stderr: e.message }));
    con.on('close', (ma) => xong({
      ok: ma === 0,
      stdout: Buffer.concat(stdout).toString('utf8'),
      stderr: Buffer.concat(stderr).toString('utf8'),
    }));
  });
}

// Đọc bằng utf8 không đổi gì, nên kiểu xuống dòng (CRLF/LF) của file được giữ nguyên.
const docFile = (p) => readFileSync(p, 'utf8');

// 1. Phải đang ở nhánh main.
const nhanh = git('rev-parse', '--abbrev-ref', 'HEAD');
if (!nhanh.ok) dung(`Không đọc được nhánh git đang dùng (${nhanh.err || 'không chạy được lệnh git'}).`);
if (nhanh.out !== 'main') {
  dung(`Đang ở nhánh "${nhanh.out}", chưa phải nhánh main. Hãy gộp nhánh này vào main trước (xem README, mục "Đưa bản mới lên") rồi chạy lại.`);
}

// 2. Không còn thay đổi chưa commit ở file đang theo dõi.
const trangThai = git('status', '--porcelain', '--untracked-files=no');
if (!trangThai.ok) dung(`Không đọc được trạng thái của git (${trangThai.err}).`);
if (trangThai.out !== '') {
  dung('Còn thay đổi chưa commit. Hãy commit (hoặc bỏ) các thay đổi đó rồi chạy lại.');
}
//    File mới của app mà quên thêm vào git: trên máy app vẫn chạy và test vẫn đạt, nhưng bản trên GitHub sẽ thiếu file.
//    (File mới ở chỗ khác thì bỏ qua, vì lệnh này chỉ commit đúng hai file phiên bản.)
const fileMoi = git('-c', 'core.quotepath=off', 'ls-files', '-z', '--others', '--exclude-standard', '--', 'js', 'css', 'lib', 'icons', { raw: true });
if (!fileMoi.ok) dung('Không đọc được danh sách file của git.');
if (fileMoi.out !== '') {
  dung('File mới của app chưa được thêm vào git, nên bản trên GitHub sẽ thiếu file:\n  '
    + parseNulList(fileMoi.out).join('\n  ') + '\nHãy git add và commit các file đó (hoặc xóa nếu không dùng) rồi chạy lại.');
}

// 3. Phải có remote origin.
if (!git('remote', 'get-url', 'origin').ok) {
  dung('Chưa có remote "origin". Hãy chạy: git remote add origin https://github.com/hypermutekiii/flashcard.git rồi chạy lại.');
}

// 4. Repo công khai: không được chứa thẻ, ảnh, csv, backup. Kiểm CẢ file đang có LẪN mọi file
//    nằm trong các commit sắp đẩy lên (file đã xóa ở commit sau vẫn bị đẩy lên cùng commit cũ).
//    -z và core.quotepath=off để tên file có dấu tiếng Việt không bị git bọc ngoặc kép.
//    Chưa có nhánh theo dõi của origin (lần push đầu) thì cả lịch sử được kiểm: thà kiểm thừa còn hơn thiếu.
const dsHienTai = git('-c', 'core.quotepath=off', 'ls-files', '-z', { raw: true });
const dsLichSu = git('-c', 'core.quotepath=off', 'log', '--format=', '--name-only', '-z', 'HEAD', '--not', '--remotes=origin', { raw: true });
if (!dsHienTai.ok || !dsLichSu.ok) dung('Không đọc được danh sách file của git.');
const hienTai = new Set(parseNulList(dsHienTai.out));
const rieng = findPrivateFiles([...new Set([...hienTai, ...parseNulList(dsLichSu.out)])]);
if (rieng.length > 0) {
  dung('Repo có file có thể là dữ liệu cá nhân, không được đưa lên GitHub công khai:\n  '
    + rieng.map((p) => p + (hienTai.has(p) ? '  (đang có trong repo)' : '  (chỉ nằm trong commit cũ chưa đẩy lên)')).join('\n  ')
    + '\nĐừng push. Xem README, mục "Đưa bản mới lên".');
}

//    Các chữ riêng tư: tìm trong nội dung mọi file, tên file, message và tác giả của các commit sắp đẩy lên.
//    Thiếu danh sách thì DỪNG: bỏ qua lặng lẽ thì tới lúc biết là chữ đã lên GitHub rồi.
const fileChu = path.join(ROOT, TEN_FILE_CHU);
const chuRieng = existsSync(fileChu) ? parseWordList(docFile(fileChu)) : [];
if (chuRieng.length === 0) {
  dung(`Chưa có danh sách chữ riêng tư (file ${TEN_FILE_CHU} ở thư mục gốc), nên không kiểm được repo có lộ thông tin cá nhân không. Xem README, mục "Đưa bản mới lên".`);
}
const tenCua = new Map(); // mã object của git → đường dẫn; commit thì không có đường dẫn
const dsObject = git('-c', 'core.quotepath=off', 'rev-list', '--objects', 'HEAD', '--not', '--remotes=origin', { raw: true });
const dsBlob = git('ls-files', '-s', '-z', { raw: true });
if (!dsObject.ok || !dsBlob.ok) dung('Không đọc được danh sách nội dung của git.');
for (const d of dsObject.out.split('\n').filter(Boolean)) {
  const cach = d.indexOf(' ');
  if (cach < 0) tenCua.set(d, ''); else tenCua.set(d.slice(0, cach), d.slice(cach + 1));
}
const blobHienTai = new Set();
for (const d of parseNulList(dsBlob.out)) { // "<quyền> <mã> <tầng>\t<đường dẫn>"
  const [dau, ten] = [d.slice(0, d.indexOf('\t')), d.slice(d.indexOf('\t') + 1)];
  const ma = dau.split(' ')[1];
  tenCua.set(ma, ten);
  blobHienTai.add(ma);
}
const noiDung = spawnSync('git', ['cat-file', '--batch'], { cwd: ROOT, input: [...tenCua.keys()].join('\n') + '\n', maxBuffer: 2 ** 31 - 1 });
if (noiDung.status !== 0) dung('Không đọc được nội dung các commit để kiểm chữ riêng tư.');
const lo = new Set();
for (const p of new Set([...hienTai, ...parseNulList(dsLichSu.out)])) {
  for (const chu of findPrivateWords(p, chuRieng)) lo.add(`tên file ${p}: "${chu}"`);
}
for (const { oid, type, content } of parseCatFile(noiDung.stdout)) {
  if (type === 'tree' || content.includes(0)) continue; // tên file đã kiểm ở trên; file nhị phân (ảnh, font) không đọc được chữ
  const noi = type === 'commit' ? `message hoặc tác giả của commit ${oid.slice(0, 7)}`
    : `${tenCua.get(oid)}  (${blobHienTai.has(oid) ? 'đang có trong repo' : 'chỉ nằm trong commit cũ chưa đẩy lên'})`;
  for (const chu of findPrivateWords(content.toString('utf8'), chuRieng)) lo.add(`${noi}: "${chu}"`);
}
if (lo.size > 0) {
  dung('Repo có chữ riêng tư, không được đưa lên GitHub công khai:\n  ' + [...lo].join('\n  ')
    + '\nĐừng push. Xem README, mục "Đưa bản mới lên".');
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

// 6. Tăng số vá ở cả hai file. Từ đây tới lúc commit xong, dừng ở đâu cũng phải trả hai file về số cũ,
//    kể cả khi bấm Ctrl+C hay đóng cửa sổ. (Commit xong thì bỏ qua: git push tự dừng theo Ctrl+C và bước 10 gỡ commit.)
const moi = bumpPatch(cu);
for (const tinHieu of ['SIGINT', 'SIGBREAK', 'SIGHUP']) {
  process.on(tinHieu, () => { if (canTraLai) dung('Đã hủy giữa chừng.'); });
}
canTraLai = goc;
try {
  writeFileSync(FILE_PHIEN_BAN, setAppVersion(goc.phienBan, moi));
  writeFileSync(FILE_SW, setAppVersion(goc.sw, moi));
} catch (e) {
  dung(`Không ghi được file phiên bản (${e.message}).`);
}
console.log(`Phiên bản ${cu} -> ${moi}. Chạy ${BO_TEST.length} bộ test, đạt hết mới đưa lên.`);

// 7. Chạy cả hai bộ test với đúng những gì sắp commit. Một bộ có vấn đề là dừng hẳn và kể rõ test nào hỏng.
for (const lenh of BO_TEST) {
  const vanDe = suiteProblem(lenh, await chayTest(lenh));
  if (vanDe) dung(vanDe);
}

// 8. Commit, ghi rõ tên hai file để không kéo theo thay đổi nào khác (có thể có người sửa file trong lúc test chạy).
//    Không có dòng Co-Authored-By vì đây là lệnh của chính chủ dự án.
const commit = git('commit', '-m', `Phát hành phiên bản ${moi}`, '--', 'js/version.js', 'sw.js');
if (!commit.ok) dung(`Không commit được (${commit.err || commit.out}).`);
canTraLai = null; // hai file đã nằm trong commit
const commitVuaTao = git('rev-parse', 'HEAD').out;

// 9. Push. KHÔNG BAO GIỜ --force.
console.log('\nCả hai bộ test đều đạt. Đang đẩy lên GitHub (nếu hiện cửa sổ đăng nhập GitHub thì hãy đăng nhập)...');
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
console.log('Sau vài phút, có khi tới 10 phút, GitHub Pages cập nhật; app đã cài sẽ hiện "Có bản mới · Cập nhật" ở màn hình chính.');

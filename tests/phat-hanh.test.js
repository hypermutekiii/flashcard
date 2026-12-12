// Test phần logic thuần của lệnh `npm run phat-hanh` (tools/phat-hanh-core.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  readAppVersion, setAppVersion, bumpPatch, findPrivateFiles, parseNulList, parseWordList, findPrivateWords, parseCatFile,
} from '../tools/phat-hanh-core.mjs';

test('bumpPatch: tăng số vá', () => {
  assert.equal(bumpPatch('1.0.0'), '1.0.1');
  assert.equal(bumpPatch('2.3.4'), '2.3.5');
});

test('bumpPatch: số vá hai chữ số', () => {
  assert.equal(bumpPatch('1.0.9'), '1.0.10');
  assert.equal(bumpPatch('1.0.99'), '1.0.100');
});

test('bumpPatch: từ chối chuỗi không phải ba số nguyên không âm', () => {
  for (const bad of ['1.0', '1.0.0.0', '1.0.x', '1.0.-1', 'v1.0.0', '', '1.0.1-beta', '1..0']) {
    assert.throws(() => bumpPatch(bad), /phiên bản/i, bad);
  }
});

test('readAppVersion: đọc đúng khai báo (cả export const lẫn const)', () => {
  assert.equal(readAppVersion("export const APP_VERSION = '1.2.3';\n"), '1.2.3');
  assert.equal(readAppVersion("// APP_VERSION ghi chú\nconst APP_VERSION = '1.0.0';\nconst CACHE = 'a' + APP_VERSION;"), '1.0.0');
});

test('readAppVersion: không có hoặc có nhiều khai báo thì báo lỗi rõ ràng', () => {
  assert.throws(() => readAppVersion('const x = 1;'), /APP_VERSION/);
  assert.throws(
    () => readAppVersion("const APP_VERSION = '1.0.0';\nconst APP_VERSION = '1.0.1';"),
    /APP_VERSION/,
  );
});

test('setAppVersion: chỉ đổi đúng một chỗ, giữ nguyên phần còn lại', () => {
  const src = "// ghi chú\nexport const APP_VERSION = '1.0.0';\nexport const X = 1;\n";
  assert.equal(setAppVersion(src, '1.0.1'), "// ghi chú\nexport const APP_VERSION = '1.0.1';\nexport const X = 1;\n");
});

test('setAppVersion: giữ nguyên xuống dòng CRLF', () => {
  const src = "a\r\nconst APP_VERSION = '1.0.9';\r\nb\r\n";
  const out = setAppVersion(src, '1.0.10');
  assert.equal(out, "a\r\nconst APP_VERSION = '1.0.10';\r\nb\r\n");
  assert.equal(readAppVersion(out), '1.0.10');
});

test('setAppVersion: không có khai báo thì báo lỗi, không đổi gì', () => {
  assert.throws(() => setAppVersion('const x = 1;', '1.0.1'), /APP_VERSION/);
});

test('setAppVersion: từ chối số phiên bản sai dạng', () => {
  assert.throws(() => setAppVersion("const APP_VERSION = '1.0.0';", "1.0.1';evil('"), /phiên bản/i);
});

test('findPrivateFiles: bắt file dữ liệu cá nhân', () => {
  assert.deepEqual(
    findPrivateFiles(['ban-that/x.json', 'a.CSV', 'x/anh.webp', 'de.apkg', 'flashcard-backup-2026.json', 'ban-thu/y.json']),
    ['ban-that/x.json', 'a.CSV', 'x/anh.webp', 'de.apkg', 'flashcard-backup-2026.json', 'ban-thu/y.json'],
  );
});

test('findPrivateFiles: cho phép file thường và file mẫu của test', () => {
  assert.deepEqual(
    findPrivateFiles(['tests/fixtures/backup-v1.json', 'js/version.js', 'sw.js', 'icons/icon-192.png', 'README.md']),
    [],
  );
});

// Tên file app tự đặt trong thư mục backup (js/core/backup-policy.js). Chúng không có chữ "flashcard-backup",
// nên chép một file ra ngoài ban-that/ rồi lỡ git add thì hai mẫu cũ không bắt được.
const TEN_FILE_BACKUP = ['moi-nhat.json', 'thong-tin.json', '2026-10-05.json', 'truoc-khoi-phuc-2026-10-05-2015.json', 'truoc-ghi-de-2026-10-05-2015-2.json'];
const FILE_BACKUP = TEN_FILE_BACKUP.flatMap((ten) => [ten, `docs/${ten}`, `tests/fixtures/${ten}`]);
const FILE_THUONG = ['tests/fixtures/backup-v1.json', 'package.json', 'manifest.json', 'docs/ban-moi-nhat.json', 'docs/2026-10-05-ghi-chu.json'];

test('findPrivateFiles: bắt file backup do app đặt tên, ở mọi thư mục', () => {
  assert.deepEqual(findPrivateFiles([...FILE_BACKUP, ...FILE_THUONG]), FILE_BACKUP);
});

// Chỉ hỏi git về TÊN (check-ignore --no-index), không tạo file nào trong repo.
test('.gitignore cũng chặn các file backup đó, và không chặn file mẫu của test', () => {
  const r = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)), input: [...FILE_BACKUP, ...FILE_THUONG].join('\n'), encoding: 'utf8',
  });
  assert.deepEqual(r.stdout.trim().split('\n').filter(Boolean), FILE_BACKUP);
});

test('findPrivateFiles: bắt file có dấu tiếng Việt', () => {
  assert.deepEqual(
    findPrivateFiles(['Kỳ 20261/Trường điện từ.csv', 'ảnh.webp', 'Kỳ 20261/ghi chú.md']),
    ['Kỳ 20261/Trường điện từ.csv', 'ảnh.webp'],
  );
});

test('parseNulList: tách theo NUL, bỏ NUL cuối và mục rỗng', () => {
  assert.deepEqual(parseNulList('a.js\0b/c.csv\0'), ['a.js', 'b/c.csv']);
  assert.deepEqual(parseNulList('a\0\0b'), ['a', 'b']);
  assert.deepEqual(parseNulList(''), []);
});

// Các chữ dưới đây là chữ bịa. Danh sách thật nằm ở tu-rieng-tu.local.txt, không bao giờ viết vào repo.
test('parseWordList: mỗi dòng một chữ, bỏ dòng trống và dòng ghi chú #', () => {
  assert.deepEqual(parseWordList('# ghi chú\r\n  Trường Thử \r\n\r\nMAYTHU\nX:/Nha\n'), ['Trường Thử', 'MAYTHU', 'X:/Nha']);
  assert.deepEqual(parseWordList('# chỉ có ghi chú\n\n'), []);
});

test('findPrivateWords: so nguyên chữ, không phân biệt hoa thường, tính cả chữ tách dấu và xuống dòng giữa chữ', () => {
  const words = ['Trường Thử', 'MAYTHU', 'X:/Nha'];
  assert.deepEqual(findPrivateWords('học ở TRƯỜNG THỬ.', words), ['Trường Thử']);
  assert.deepEqual(findPrivateWords('học ở trường thử.'.normalize('NFD'), words), ['Trường Thử']);
  assert.deepEqual(findPrivateWords('học ở trường\n  thử', words), ['Trường Thử']);
  assert.deepEqual(findPrivateWords('www.maythu.vn và ten_maythu_1', words), ['MAYTHU']);
  assert.deepEqual(findPrivateWords('maythuat, amaythu, trường thửa', words), [], 'nằm trong chữ dài hơn thì không tính');
  assert.deepEqual(findPrivateWords('', words), []);
});

test('findPrivateWords: đường dẫn viết bằng \\, \\\\ hay / đều bắt được', () => {
  const g = String.fromCharCode(92);
  for (const p of ['x:/nha/a', `X:${g}Nha${g}a`, `X:${g}${g}Nha${g}${g}a`]) assert.deepEqual(findPrivateWords(p, ['X:/Nha']), ['X:/Nha'], p);
  assert.deepEqual(findPrivateWords('x:/nha', [`X:${g}Nha`]), [`X:${g}Nha`], 'danh sách viết bằng \\ cũng được');
});

test('parseCatFile: đọc đầu ra git cat-file --batch, nội dung có xuống dòng và chữ có dấu', () => {
  const than = Buffer.from('dòng 1\ndòng 2\n', 'utf8');
  const out = Buffer.concat([Buffer.from(`aa blob ${than.length}\n`), than, Buffer.from('\nbb commit 0\n\n')]);
  assert.deepEqual(parseCatFile(out).map((o) => [o.oid, o.type, o.content.toString('utf8')]), [['aa', 'blob', 'dòng 1\ndòng 2\n'], ['bb', 'commit', '']]);
  assert.throws(() => parseCatFile(Buffer.from('cc missing\n')), /cc/);
});

test('file thông tin riêng (.local.md, .local.txt) không được nằm trong repo', () => {
  const rieng = ['CLAUDE.local.md', 'tu-rieng-tu.local.txt', 'docs/ghi-chu.local.md'];
  assert.deepEqual(findPrivateFiles([...rieng, 'CLAUDE.md']), rieng);
  const r = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)), input: [...rieng, 'CLAUDE.md'].join('\n'), encoding: 'utf8',
  });
  assert.deepEqual(r.stdout.trim().split('\n').filter(Boolean), rieng);
});

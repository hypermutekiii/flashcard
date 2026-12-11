// Test phần logic thuần của lệnh `npm run phat-hanh` (tools/phat-hanh-core.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readAppVersion, setAppVersion, bumpPatch, findPrivateFiles, parseNulList,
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

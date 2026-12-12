// Test cách in và cách đọc kết quả test (tools/test-output.mjs). Lệnh `npm run phat-hanh` dựa vào đây
// để biết bộ test có thật sự đạt không, và kể đúng tên test hỏng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { formatBrowserResult, readTestOutput, suiteProblem } from '../tools/test-output.mjs';

// Đầu ra thật của `npm test` (Node 26), rút gọn: một test hỏng, một test hỏng nằm trong nhóm, một file sập lúc nạp.
const NODE_HONG = String.raw`
> test
> node --test "tests/**/*.test.js"

✔ idb nạp được (5.6337ms)
✖ thẻ mới: hạn ôn phải là hôm nay (2.6734ms)
▶ nhóm lớn
  ✖ con bên trong (0.4654ms)
  ✔ con đạt (0.1499ms)
✖ nhóm lớn (0.9993ms)
✖ tests\mau-sap.test.js (97.1147ms)
ℹ tests 247
ℹ suites 1
ℹ pass 243
ℹ fail 3
ℹ duration_ms 871.9195

✖ failing tests:

test at tests\mau-hong.test.js:3:1
✖ thẻ mới: hạn ôn phải là hôm nay (2.6734ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

  1 !== 2

test at tests\mau-hong.test.js:5:30
✖ con bên trong (0.4654ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

test at tests\mau-sap.test.js:1:1
✖ tests\mau-sap.test.js (97.1147ms)
  'test failed'
`;
const TEN_HONG = [
  'thẻ mới: hạn ôn phải là hôm nay (tests/mau-hong.test.js:3)',
  'con bên trong (tests/mau-hong.test.js:5)',
  'tests/mau-sap.test.js (cả file không chạy được)',
];
const NODE_DAT = '✔ a (1ms)\nℹ tests 242\nℹ pass 242\nℹ fail 0\n';

test('readTestOutput: npm test hỏng thì kể từng test một lần, kèm file và dòng', () => {
  assert.deepEqual(readTestOutput(NODE_HONG), { passed: 243, failed: TEN_HONG });
});

test('readTestOutput: npm test đạt hết', () => {
  assert.deepEqual(readTestOutput(NODE_DAT), { passed: 242, failed: [] });
});

test('readTestOutput: chữ có màu và xuống dòng CRLF vẫn đọc được', () => {
  const esc = String.fromCharCode(27);
  const mau = NODE_HONG.replaceAll('✖ ', `${esc}[31m✖ `).replaceAll('\n', `${esc}[39m\r\n`);
  assert.deepEqual(readTestOutput(mau).failed, TEN_HONG);
});

// Nếu bản Node sau này đổi cách in, test này hỏng ngay, thay vì lệnh phát hành im lặng không kể được tên test.
test('readTestOutput: khớp với đầu ra thật của bản Node đang dùng', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'flashcard-mau-'));
  try {
    writeFileSync(path.join(dir, 'mau.test.mjs'),
      "import test from 'node:test';\ntest('thẻ đạt', () => {});\ntest('thẻ hỏng', () => { throw new Error('x'); });\n");
    const { NODE_TEST_CONTEXT, ...env } = process.env; // còn biến này thì Node không chịu chạy test lồng trong test
    const r = spawnSync(process.execPath, ['--test', 'mau.test.mjs'], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.deepEqual(readTestOutput(r.stdout), { passed: 1, failed: ['thẻ hỏng (mau.test.mjs:3)'] });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('formatBrowserResult: in ra gì thì readTestOutput đọc lại đúng thế', () => {
  const { text, ok } = formatBrowserResult({
    passed: 1,
    failed: [{ name: 'xuất rồi khôi phục', message: 'không bằng nhau (nhận 1, cần 2)\n✖ dòng hai của câu lỗi' }],
    log: [
      { name: 'mở DB lần đầu', ok: true },
      { name: 'xuất rồi khôi phục', ok: false, message: 'không bằng nhau (nhận 1, cần 2)\n✖ dòng hai của câu lỗi' },
    ],
  });
  assert.equal(ok, false);
  assert.match(text, /^✔ mở DB lần đầu$/m);
  assert.deepEqual(readTestOutput(text), { passed: 1, failed: ['xuất rồi khôi phục: không bằng nhau (nhận 1, cần 2)'] });
});

test('formatBrowserResult: không nạp được test thì vẫn kể lý do', () => {
  const { text, ok } = formatBrowserResult({ passed: 0, failed: [{ name: 'nạp test', message: 'thiếu file' }], log: [] });
  assert.equal(ok, false);
  assert.deepEqual(readTestOutput(text).failed, ['nạp test: thiếu file']);
});

test('formatBrowserResult: đạt hết thì ok; không có test nào chạy thì KHÔNG ok', () => {
  assert.equal(formatBrowserResult({ passed: 1, failed: [], log: [{ name: 'a', ok: true }] }).ok, true);
  const trong = formatBrowserResult({ passed: 0, failed: [], log: [] });
  assert.equal(trong.ok, false);
  assert.match(trong.text, /Không có test nào chạy/);
});

test('suiteProblem: bộ test đạt thì không có vấn đề', () => {
  assert.equal(suiteProblem('npm test', { ok: true, stdout: NODE_DAT, stderr: '' }), null);
  // Cảnh báo ở stderr không làm hỏng một bộ test đã đạt.
  assert.equal(suiteProblem('npm test', { ok: true, stdout: NODE_DAT, stderr: 'npm notice có bản npm mới\n' }), null);
});

test('suiteProblem: test hỏng thì ghi rõ bộ nào và từng test', () => {
  const cau = suiteProblem('npm test', { ok: false, stdout: NODE_HONG, stderr: '' });
  assert.match(cau, /"npm test"/);
  for (const ten of TEN_HONG) assert.ok(cau.includes(`✖ ${ten}`), ten);
});

test('suiteProblem: bộ test không chạy được thì nêu lý do nó báo', () => {
  const cau = suiteProblem('npm run test:browser', {
    ok: false,
    stdout: '\n> test:browser\n> node tools/browser-test.mjs\n\n',
    stderr: 'npm error code 1\nCổng 8081 đang bận.\nKhông xóa được thư mục hồ sơ tạm\n',
  });
  assert.match(cau, /"npm run test:browser".*Cổng 8081 đang bận\./);
});

test('suiteProblem: hỏng mà không rõ lý do thì chỉ chỗ xem', () => {
  assert.match(suiteProblem('npm test', { ok: false, stdout: '', stderr: '' }), /"npm test".*ở trên/);
});

// node --test không tìm thấy file nào vẫn thoát mã 0, nên chỉ nhìn mã thoát là chưa đủ.
test('suiteProblem: không có test nào chạy thì không được tính là đạt', () => {
  assert.match(suiteProblem('npm test', { ok: true, stdout: 'ℹ tests 0\nℹ pass 0\nℹ fail 0\n', stderr: '' }),
    /"npm test" không chạy được test nào/);
  const { text, ok } = formatBrowserResult({ passed: 0, failed: [], log: [] });
  assert.match(suiteProblem('npm run test:browser', { ok, stdout: text, stderr: '' }), /"npm run test:browser" không chạy được test nào/);
});

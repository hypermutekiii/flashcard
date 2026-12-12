// Cách IN và cách ĐỌC kết quả test, để chung một file cho luôn khớp nhau (logic thuần, không đụng file, không chạy lệnh).
//   - tools/browser-test.mjs dùng formatBrowserResult để in kết quả;
//   - tools/phat-hanh.mjs dùng suiteProblem để biết một bộ test có đạt không và kể tên test hỏng.
import { stripVTControlCharacters } from 'node:util';

// Kết quả bộ test trình duyệt thành chữ để in ra. Không có test nào chạy (ví dụ quên đăng ký file test) thì KHÔNG tính là đạt.
export function formatBrowserResult({ passed, failed, log }) {
  const tests = log.length > 0 ? log : failed; // không nạp được test thì chỉ có danh sách hỏng
  // Câu lỗi nhiều dòng: thụt các dòng sau vào, để chỉ dòng có tên test mới đứng sát lề.
  const lines = tests.map((t) => (t.ok ? `✔ ${t.name}` : `✖ ${t.name}: ${t.message.replaceAll('\n', '\n  ')}`));
  lines.push('', `Đạt: ${passed}, hỏng: ${failed.length}`);
  if (passed + failed.length === 0) lines.push('Không có test nào chạy.');
  return { text: lines.join('\n'), ok: failed.length === 0 && passed > 0 };
}

// Đọc số test đạt và tên các test hỏng từ những gì bộ test in ra. Hiểu cả hai kiểu:
//   - `npm test` (Node): dòng "ℹ pass 242"; cuối cùng là mục "✖ failing tests:", mỗi test hỏng gồm
//     dòng "test at tests\x.test.js:12:1" rồi tới dòng "✖ tên test (1.2ms)";
//   - `npm run test:browser`: dòng "Đạt: 82, hỏng: 0"; mỗi test hỏng là một dòng "✖ tên test: câu lỗi".
export function readTestOutput(output) {
  const lines = stripVTControlCharacters(output).split(/\r?\n/);
  const passed = Number(lines.map((l) => l.match(/^(?:ℹ pass |Đạt: )(\d+)/)?.[1]).find(Boolean) ?? 0);
  const start = lines.lastIndexOf('✖ failing tests:');
  if (start === -1) {
    return { passed, failed: lines.filter((l) => l.startsWith('✖ ')).map((l) => l.slice(2)) };
  }
  const failed = [];
  for (let i = start + 1; i < lines.length - 1; i++) {
    const at = lines[i].match(/^test at (.+):(\d+):\d+$/);
    if (!at) continue;
    const file = at[1].replaceAll('\\', '/');
    const name = lines[i + 1].replace(/^✖ /, '').replace(/ \([\d.]+ms\).*$/, '');
    failed.push(name === at[1] ? `${file} (cả file không chạy được)` : `${name} (${file}:${at[2]})`);
  }
  return { passed, failed };
}

// Một bộ test có vấn đề gì không? Trả về câu cho người dùng đọc, hoặc null nếu bộ test đạt.
// ok = lệnh thoát mã 0. Chỉ nhìn mã thoát là chưa đủ: `node --test` không tìm thấy file test nào vẫn thoát mã 0.
export function suiteProblem(command, { ok, stdout, stderr }) {
  const { passed, failed } = readTestOutput(stdout);
  if (ok && passed > 0) return null;
  if (!ok && failed.length > 0) {
    return `Có ${failed.length} test hỏng trong "${command}":\n${failed.map((t) => `  ✖ ${t}`).join('\n')}`;
  }
  // Không có tên test nào: bộ test chưa chạy được. Lý do là dòng đầu tiên ở stderr không phải của npm hay cảnh báo của Node.
  const reason = stripVTControlCharacters(stderr).split(/\r?\n/).find((l) => l.trim() !== '' && !/^(npm |\(node:|\(Use )/.test(l));
  if (!ok && reason) return `Không chạy được "${command}": ${reason}`;
  return `"${command}" không chạy được test nào (xem phần in ra ở trên), nên không được tính là đạt.`;
}

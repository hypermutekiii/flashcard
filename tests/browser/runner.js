// Bộ chạy test trong trình duyệt. Chạy lần lượt từng test; trước mỗi test xóa sạch DB và OPFS.
import { isTestServer } from './guard.js';
import { closeDatabase } from '../../js/data/db.js';
import { deleteDB } from '../../lib/idb/idb.js';
import { DB_NAME } from '../../js/core/schema.js';

const tests = [];
export function test(name, fn) {
  tests.push({ name, fn });
}

async function wipe() {
  closeDatabase();
  await deleteDB(DB_NAME);
  const root = await navigator.storage.getDirectory();
  for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
}

function render(result) {
  const out = document.getElementById('out');
  const lines = [`Đạt: ${result.passed}, hỏng: ${result.failed.length}`];
  for (const f of result.failed) lines.push(`✖ ${f.name}: ${f.message}`);
  out.textContent = lines.join('\n');
}

export async function runAll() {
  // Cửa chặn dữ liệu thật: ở địa chỉ lạ thì thoát NGAY, chưa đụng tới DB hay OPFS nào.
  if (!isTestServer({ hostname: location.hostname, port: location.port })) {
    document.getElementById('out').textContent =
      'Trang test chỉ chạy ở máy chủ test (npm run test:browser, cổng 8081). Ở địa chỉ khác nó sẽ xóa dữ liệu thật, nên không chạy.';
    return;
  }
  const result = { passed: 0, failed: [], log: [] };
  for (const t of tests) {
    try {
      await wipe();
      await t.fn();
      result.passed++;
      result.log.push({ name: t.name, ok: true });
    } catch (e) {
      result.failed.push({ name: t.name, message: String(e?.message ?? e) });
      result.log.push({ name: t.name, ok: false, message: String(e?.message ?? e) });
    }
  }
  try { await wipe(); } catch { /* dọn lần cuối: lỗi ở đây không đổi kết quả */ }
  render(result);
  window.__testResult = result;
}

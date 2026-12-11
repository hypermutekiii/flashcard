// Chạy test trong trình duyệt: `npm run test:browser`.
// Máy chủ tĩnh ở 127.0.0.1:8081 + Edge không cửa sổ với hồ sơ tạm. Vì vậy test không bao giờ
// đụng dữ liệu của localhost:8080 (bản thử) hay GitHub Pages (bản thật).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serveStatic } from './static-paths.mjs';

const PORT = 8081;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIMEOUT_MS = 120_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findEdge() {
  const candidates = [
    process.env.EDGE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

// Gửi lệnh CDP qua WebSocket và chờ trả lời theo id.
function connectCdp(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    let nextId = 1;
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message)); else res(msg.result);
      }
    };
    ws.onerror = () => reject(new Error('Không nối được WebSocket tới Edge'));
    ws.onclose = () => { for (const { rej } of pending.values()) rej(new Error('Edge đã đóng kết nối')); pending.clear(); };
    ws.onopen = () => resolve({
      send: (method, params = {}) => new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      }),
      close: () => { try { ws.close(); } catch { /* đã đóng */ } },
    });
  });
}

async function waitForPort(profileDir) {
  const file = path.join(profileDir, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (fs.existsSync(file)) {
      const port = fs.readFileSync(file, 'utf8').split('\n')[0].trim();
      if (port) return port;
    }
    await sleep(100);
  }
  throw new Error('Edge không mở cổng gỡ lỗi');
}

// Tắt Edge: lệnh CDP Browser.close trước; sau 3 giây còn sống thì taskkill cả cây tiến trình.
// Chỉ gọi kill() tiến trình chính là không đủ: tiến trình con vẫn giữ thư mục hồ sơ.
async function stopEdge(child, port) {
  if (child.exitCode === null) {
    try {
      const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      const cdp = await connectCdp(v.webSocketDebuggerUrl);
      cdp.send('Browser.close').catch(() => {});
      cdp.close();
    } catch { /* Edge có thể đã tắt */ }
    for (let i = 0; i < 30 && child.exitCode === null; i++) await sleep(100);
  }
  if (child.exitCode === null) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    for (let i = 0; i < 30 && child.exitCode === null; i++) await sleep(100);
  }
}

async function removeProfile(dir) {
  for (let i = 0; i < 20; i++) {
    try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch { await sleep(250); }
  }
  console.error(`Không xóa được thư mục hồ sơ tạm: ${dir}`);
}

async function main() {
  const edge = findEdge();
  if (!edge) { console.error('Không tìm thấy Edge. Đặt biến môi trường EDGE_PATH trỏ tới msedge.exe.'); return 1; }

  const server = http.createServer((req, res) => serveStatic(ROOT, req, res));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', resolve);
  }).catch((err) => { throw err.code === 'EADDRINUSE' ? new Error('Cổng 8081 đang bận. Có thể test trình duyệt đang chạy ở cửa sổ khác.') : err; });

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flashcard-edge-'));
  let child = null;
  let debugPort = null;
  let code = 1;
  try {
    child = spawn(edge, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`, 'about:blank',
    ], { stdio: 'ignore' });
    debugPort = await waitForPort(profileDir);

    const tabs = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
    const tab = tabs.find((t) => t.type === 'page');
    const cdp = await connectCdp(tab.webSocketDebuggerUrl);
    await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/tests/browser/index.html` });

    let result = null;
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
      await sleep(250);
      const r = await cdp.send('Runtime.evaluate', { expression: 'window.__testResult', returnByValue: true });
      if (r.result?.value) { result = r.result.value; break; }
    }
    cdp.close();

    if (!result) {
      console.error(`Hết giờ sau ${TIMEOUT_MS / 1000} giây, test chưa xong.`);
    } else {
      for (const t of result.log ?? []) console.log(t.ok ? `✔ ${t.name}` : `✖ ${t.name}: ${t.message}`);
      if (!(result.log?.length)) for (const f of result.failed) console.log(`✖ ${f.name}: ${f.message}`);
      console.log(`\nĐạt: ${result.passed}, hỏng: ${result.failed.length}`);
      code = result.failed.length === 0 ? 0 : 1;
    }
  } catch (err) {
    console.error(err.message);
  } finally {
    if (child) await stopEdge(child, debugPort);
    await new Promise((r) => server.close(r));
    await removeProfile(profileDir);
  }
  return code;
}

process.exitCode = await main();

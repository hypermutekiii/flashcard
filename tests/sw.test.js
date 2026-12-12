// Kiểm tra service worker (sw.js) và manifest: danh sách file lưu offline phải đủ và đúng, nếu không app offline sẽ thiếu file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { APP_VERSION } from '../js/version.js';

const ROOT = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', ROOT), 'utf8');
// Chạy sw.js trong vm chỉ có self.addEventListener: sw.js không được đụng caches/clients/fetch ở cấp cao nhất.
const { PRECACHE, SW_VERSION } = vm.runInNewContext(`${sw}\n;({ PRECACHE, SW_VERSION: APP_VERSION })`,
  { self: { addEventListener() {} } });
const APP_EXT = /\.(html|js|css|woff2|svg|png|webmanifest)$/;
const walk = (dir) => readdirSync(new URL(dir, ROOT), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(`${dir}${e.name}/`) : APP_EXT.test(e.name) ? [`${dir}${e.name}`] : []);

test('APP_VERSION trong sw.js bằng js/version.js', () => assert.equal(SW_VERSION, APP_VERSION));
test('mọi file trong danh sách đều có thật', () => {
  for (const p of PRECACHE) if (p !== './') assert.ok(existsSync(new URL(p, ROOT)), p);
});
test('mọi file app cần đều có trong danh sách, để chạy offline không thiếu file', () => {
  const need = new Set(['index.html', 'manifest.webmanifest', ...walk('css/'), ...walk('js/'), ...walk('lib/'), ...walk('icons/')]);
  assert.deepEqual(new Set(PRECACHE.filter((p) => p !== './')), need);
  assert.ok(PRECACHE.includes('./'));
});
test('không lưu docs/, tests/, tools/', () => {
  assert.ok(PRECACHE.every((p) => !/^(docs|tests|tools)\//.test(p)));
});
test('manifest: id cố định, chạy như app, đủ icon', () => {
  const m = JSON.parse(readFileSync(new URL('manifest.webmanifest', ROOT), 'utf8'));
  assert.deepEqual([m.id, m.start_url, m.scope, m.display, m.lang], ['/flashcard/', './', './', 'standalone', 'vi']);
  for (const icon of m.icons) assert.ok(existsSync(new URL(icon.src, ROOT)), icon.src);
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
});

// ---------- Cài và trả file (design 6.6): mỗi phiên bản chỉ lưu và chỉ đọc file của chính nó ----------
const BASE = 'https://hypermutekiii.github.io/flashcard/';
const CACHE = `flashcard-${APP_VERSION}`;
const abs = (request) => new URL(typeof request === 'string' ? request : request.url, BASE).href;

// Máy chủ giả: đường dẫn → nội dung. Trả `caches` giả đúng phần sw.js dùng (open, delete, keys, match có cacheName).
function fakeCaches(server, stores = new Map()) {
  const matchIn = (store, request) => {
    const body = store?.get(abs(request).split('?')[0]);
    return body === undefined ? undefined : { text: async () => body };
  };
  return {
    stores,
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async addAll(requests) { for (const r of requests) store.set(abs(r), server(abs(r).slice(BASE.length))); },
        async match(request) { return matchIn(store, request); },
      };
    },
    async delete(name) { return stores.delete(name); },
    async keys() { return [...stores.keys()]; },
    // Như trình duyệt: không có cacheName thì tìm ở MỌI cache, cache tạo trước được tìm trước.
    async match(request, { cacheName } = {}) {
      for (const [name, store] of stores) {
        if (cacheName !== undefined && name !== cacheName) continue;
        const hit = matchIn(store, request);
        if (hit) return hit;
      }
      return undefined;
    },
  };
}

// Chạy sw.js thật với các món giả; trả về hàm phát một sự kiện và chờ waitUntil / respondWith của nó.
function runWorker(caches, { network = async () => ({ text: async () => 'từ mạng' }) } = {}) {
  const handlers = {};
  vm.runInNewContext(sw, {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, location: new URL(BASE), clients: { claim: async () => {} } },
    caches, fetch: network, URL,
    Request: class { constructor(url, init) { this.url = url; Object.assign(this, init); } },
  });
  return (type, event = {}) => {
    let work;
    handlers[type]({ ...event, waitUntil: (p) => { work = p; }, respondWith: (p) => { work = p; } });
    return work;
  };
}

const versionFile = (v) => `// ghi chú\nexport const APP_VERSION = '${v}';\n`;
const serverOf = (v) => (path) => (path === 'js/version.js' ? versionFile(v) : `file ${path} của ${v}`);

test('cài: js/version.js vừa tải đúng phiên bản thì lưu đủ mọi file', async () => {
  const caches = fakeCaches(serverOf(APP_VERSION));
  await runWorker(caches)('install');
  assert.equal(caches.stores.get(CACHE).size, new Set(PRECACHE.map(abs)).size);
});

test('cài: máy chủ còn trả file bản cũ thì từ chối cài, xóa cache của mình, không đụng cache của bản đang chạy', async () => {
  const [major, minor, patch] = APP_VERSION.split('.');
  // Bản khác hẳn, bản có số là phần đầu của nhau (1.0.1 và 1.0.10), và file không đọc ra số phiên bản
  const stale = ['0.9.9', `${major}.${minor}.${patch}0`, `${major}.${minor}.${Number(patch) + 1}`].map(serverOf);
  stale.push((path) => (path === 'js/version.js' ? `// nhắc tới '${APP_VERSION}' nhưng không khai báo` : 'x'));
  for (const server of stale) {
    const running = new Map([[`${BASE}index.html`, 'bản đang chạy']]);
    const caches = fakeCaches(server, new Map([['flashcard-0.0.1', running]]));
    await assert.rejects(runWorker(caches)('install'), /bản cũ/);
    assert.deepEqual([...caches.stores.keys()], ['flashcard-0.0.1'], server('js/version.js'));
    assert.equal(running.size, 1);
  }
});

test('trả file: chỉ đọc cache của chính phiên bản này, kể cả khi cache của bản khác có file đó', async () => {
  const other = new Map([[BASE, 'trang của bản khác'], [`${BASE}js/main.js`, 'main của bản khác'], [`${BASE}js/moi.js`, 'chỉ bản khác có']]);
  const own = new Map([[BASE, 'trang của mình'], [`${BASE}js/main.js`, 'main của mình']]);
  const dispatch = runWorker(fakeCaches(null, new Map([['flashcard-0.0.1', other], [CACHE, own]])));
  const get = async (path, mode = 'cors') => (await dispatch('fetch', { request: { method: 'GET', url: BASE + path, mode } })).text();
  assert.equal(await get('', 'navigate'), 'trang của mình');
  assert.equal(await get('js/main.js?x=1'), 'main của mình');
  assert.equal(await get('js/moi.js'), 'từ mạng', 'không lấy file của bản khác');
});

test('nhận tin nhắn SKIP_WAITING: tên này không bao giờ đổi, và sw-register.js gửi đúng tên đó', () => {
  const register = readFileSync(new URL('js/ui/sw-register.js', ROOT), 'utf8');
  assert.match(register, /postMessage\(\{ type: 'SKIP_WAITING' \}\)/);
  let skipped = 0;
  const handlers = {};
  vm.runInNewContext(sw, { self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting: () => { skipped++; } } });
  handlers.message({ data: { type: 'KHAC' } });
  assert.equal(skipped, 0);
  handlers.message({ data: { type: 'SKIP_WAITING' } });
  assert.equal(skipped, 1);
});

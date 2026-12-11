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

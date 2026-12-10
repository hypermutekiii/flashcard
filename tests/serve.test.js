import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { contentTypeFor, resolveSafePath } from '../tools/static-paths.mjs';

test('trả đúng kiểu file', () => {
  assert.equal(contentTypeFor('index.html'), 'text/html; charset=utf-8');
  assert.equal(contentTypeFor('js/main.js'), 'text/javascript; charset=utf-8');
  assert.equal(contentTypeFor('tools/serve.mjs'), 'text/javascript; charset=utf-8');
  assert.equal(contentTypeFor('css/base.css'), 'text/css; charset=utf-8');
  assert.equal(contentTypeFor('a.json'), 'application/json; charset=utf-8');
  assert.equal(contentTypeFor('manifest.webmanifest'), 'application/manifest+json');
  assert.equal(contentTypeFor('f.woff2'), 'font/woff2');
  assert.equal(contentTypeFor('i.png'), 'image/png');
  assert.equal(contentTypeFor('i.svg'), 'image/svg+xml');
  assert.equal(contentTypeFor('i.webp'), 'image/webp');
  assert.equal(contentTypeFor('x.la'), 'application/octet-stream');
});

test('đường dẫn an toàn; đường dẫn kết thúc bằng / thì lấy index.html', () => {
  const root = path.resolve('thu-muc-goc');
  assert.equal(resolveSafePath(root, '/'), path.join(root, 'index.html'));
  assert.equal(resolveSafePath(root, '/docs/mockups/'), path.join(root, 'docs', 'mockups', 'index.html'));
  assert.equal(resolveSafePath(root, '/js/main.js'), path.join(root, 'js', 'main.js'));
  assert.equal(resolveSafePath(root, '/%E1%BA%A3nh.png'), path.join(root, 'ảnh.png'));
  assert.equal(resolveSafePath(root, '/../bi-mat.txt'), null);
  assert.equal(resolveSafePath(root, '/..%2Fbi-mat.txt'), null);
  assert.equal(resolveSafePath(root, '/.git/config'), null);
});

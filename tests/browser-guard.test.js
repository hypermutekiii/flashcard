import test from 'node:test';
import assert from 'node:assert/strict';
import { isTestServer } from './browser/guard.js';

test('chỉ localhost và 127.0.0.1 ở cổng 8081 được chạy test trình duyệt', () => {
  assert.equal(isTestServer({ hostname: 'localhost', port: '8081' }), true);
  assert.equal(isTestServer({ hostname: '127.0.0.1', port: '8081' }), true);
});

test('cổng 8080 (bản thử đang dùng) bị từ chối', () => {
  assert.equal(isTestServer({ hostname: 'localhost', port: '8080' }), false);
  assert.equal(isTestServer({ hostname: '127.0.0.1', port: '8080' }), false);
});

test('GitHub Pages (bản thật, port rỗng) bị từ chối', () => {
  assert.equal(isTestServer({ hostname: 'hypermutekiii.github.io', port: '' }), false);
  assert.equal(isTestServer({ hostname: 'hypermutekiii.github.io', port: '8081' }), false);
  assert.equal(isTestServer({ hostname: 'localhost', port: '' }), false);
});

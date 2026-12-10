import test from 'node:test';
import assert from 'node:assert/strict';
import { detectEnvironment } from '../js/env.js';

test('localhost là bản thử', () => {
  assert.deepEqual(detectEnvironment({ hostname: 'localhost' }),
    { kind: 'test', label: 'BẢN THỬ - localhost', titlePrefix: '[THỬ] ', backupSubfolder: 'ban-thu' });
});
test('127.0.0.1 là bản thử, nhãn ghi đúng tên máy', () => {
  const env = detectEnvironment({ hostname: '127.0.0.1' });
  assert.equal(env.label, 'BẢN THỬ - 127.0.0.1');
  assert.equal(env.backupSubfolder, 'ban-thu');
});
test('hypermutekiii.github.io là bản thật, không phân biệt hoa thường', () => {
  const real = { kind: 'real', label: null, titlePrefix: '', backupSubfolder: 'ban-that' };
  assert.deepEqual(detectEnvironment({ hostname: 'hypermutekiii.github.io' }), real);
  assert.deepEqual(detectEnvironment({ hostname: 'HyperMutekiii.GitHub.io' }), real);
});
test('địa chỉ lạ thì không rõ môi trường, không backup tự động', () => {
  assert.deepEqual(detectEnvironment({ hostname: 'example.com' }),
    { kind: 'unknown', label: 'KHÔNG RÕ MÔI TRƯỜNG', titlePrefix: '[?] ', backupSubfolder: null });
});

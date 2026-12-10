import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routeHref } from '../js/ui/router.js';

test('đọc địa chỉ', () => {
  const cases = [
    ['', 'home', {}], ['#', 'home', {}], ['#/', 'home', {}],
    ['#/on-tap', 'review', { deckId: null }], ['#/on-tap/d1', 'review', { deckId: 'd1' }],
    ['#/the/moi', 'editor', { noteId: null }], ['#/the/n1', 'editor', { noteId: 'n1' }],
    ['#/danh-sach', 'browse', { deckId: null }], ['#/danh-sach/d1', 'browse', { deckId: 'd1' }],
    ['#/nhap-csv', 'import', {}], ['#/cai-dat', 'settings', {}], ['#/khoi-phuc', 'restore', {}],
  ];
  for (const [hash, name, params] of cases) assert.deepEqual(parseRoute(hash), { name, params }, hash);
});
test('địa chỉ lạ', () => {
  assert.deepEqual(parseRoute('#/khong-co'), { name: 'not-found', params: { path: '/khong-co' } });
});
test('routeHref là chiều ngược của parseRoute', () => {
  assert.equal(routeHref('review', { deckId: 'd1' }), '#/on-tap/d1');
  assert.equal(routeHref('editor', { noteId: null }), '#/the/moi');
  assert.equal(routeHref('home'), '#/');
  assert.deepEqual(parseRoute(routeHref('browse', { deckId: 'd 1' })), { name: 'browse', params: { deckId: 'd 1' } });
});
test('dấu / cuối và mã % hỏng không làm sập', () => {
  assert.deepEqual(parseRoute('#/cai-dat/'), { name: 'settings', params: {} });
  assert.equal(parseRoute('#/on-tap/%E0%A4%A').name, 'not-found');
});

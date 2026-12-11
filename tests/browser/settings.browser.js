// Màn hình Cài đặt khi đọc cài đặt bị lỗi: vẫn mở được, vẫn có Backup, và không cho lưu cài đặt.
import { test } from './runner.js';
import { equal, ok } from './assert.js';
import { openDatabase, getDb } from '../../js/data/db.js';
import { getSettings, saveSettings } from '../../js/data/meta.js';
import { mount } from '../../js/ui/screens/settings.js';

test('Cài đặt: đọc cài đặt hỏng thì vẫn mở, giữ Backup, khóa các ô cài đặt và không ghi đè', async () => {
  await openDatabase();
  await saveSettings({ newCardsPerDay: 7 });
  const db = getDb();
  const realGet = db.get.bind(db);
  db.get = (store, key) => (store === 'meta' && key === 'settings'
    ? Promise.reject(new Error('lỗi giả')) : realGet(store, key));
  const root = document.createElement('div');
  const nav = document.createElement('header'); // setNavBar cần phần tử #nav-bar
  nav.id = 'nav-bar';
  document.body.append(nav, root);
  let screen;
  try {
    screen = await mount(root);
    ok(root.querySelector('#settings-backup-heading'), 'phải có nhóm Backup');
    equal(root.querySelectorAll('.settings__input').length, 0, 'không có ô cài đặt');
    equal(root.querySelectorAll('.toggle').length, 0, 'không có công tắc');
    equal(root.querySelector('.segmented'), null, 'không có thanh chọn giao diện');
    ok(root.textContent.includes('Không đọc được cài đặt'), 'có câu báo');
  } finally {
    screen?.unmount?.();
    root.remove();
    nav.remove();
    delete db.get; // bỏ bản giả, dùng lại hàm gốc của đối tượng
  }
  equal((await getSettings()).newCardsPerDay, 7, 'cài đặt thật còn nguyên');
});

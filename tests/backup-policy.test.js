import test from 'node:test';
import assert from 'node:assert/strict';
import { assertCanWrite, canRead, checkInfo, decideFolderAction, dailyFileName, beforeRestoreFileName,
  beforeOverwriteFileName, exportFileName, planHistoryPrune, needsBackupOnOpen, backupStatus, formatAgo,
  isEnvSubfolderName, uniqueFileName, dirtyAfterBackup, sortHistoryNames } from '../js/core/backup-policy.js';
import { detectEnvironment } from '../js/env.js';

process.env.TZ = 'Asia/Ho_Chi_Minh';

const TEST = detectEnvironment({ hostname: 'localhost' });
const REAL = detectEnvironment({ hostname: 'hypermutekiii.github.io' });
const UNKNOWN = detectEnvironment({ hostname: 'example.com' });

test('bản thử không bao giờ ghi được vào ban-that/', () => {
  for (const p of ['ban-that/moi-nhat.json', 'ban-that/anh/a.webp', 'ban-that/lich-su/2026-12-10.json', 'ban-that',
    'BAN-THAT/a.json', 'ban-thu/../ban-that/a.json', '../ban-that/a.json', '/ban-that/a.json', 'ban-thu\\..\\ban-that\\a.json'])
    assert.throws(() => assertCanWrite(TEST, p), Error, p);
  assert.doesNotThrow(() => assertCanWrite(TEST, 'ban-thu/moi-nhat.json'));
  assert.doesNotThrow(() => assertCanWrite(TEST, 'ban-thu/lich-su/2026-12-10.json'));
});
test('bản thật chỉ ghi ban-that/; địa chỉ lạ không ghi gì', () => {
  assert.throws(() => assertCanWrite(REAL, 'ban-thu/moi-nhat.json'));
  assert.doesNotThrow(() => assertCanWrite(REAL, 'ban-that/moi-nhat.json'));
  assert.throws(() => assertCanWrite(UNKNOWN, 'ban-thu/moi-nhat.json'), /Môi trường không rõ/);
});
test('đọc: bản thử đọc được cả hai; bản thật không đọc ban-thu/', () => {
  assert.deepEqual([canRead(TEST, 'ban-thu'), canRead(TEST, 'ban-that'), canRead(REAL, 'ban-that'), canRead(REAL, 'ban-thu'),
    canRead(UNKNOWN, 'ban-that')], [true, true, true, false, false]);
});
test('mã bộ dữ liệu và máy chính', () => {
  const info = { collectionId: 'C', deviceId: 'D' };
  assert.equal(checkInfo({ info: null, collectionId: 'C', deviceId: 'D' }), 'write');
  assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'D' }), 'write');
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'D' }), 'collection-mismatch');
  assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'E' }), 'device-mismatch');
  assert.equal(checkInfo({ info, collectionId: 'C', deviceId: 'E', claimPending: true }), 'write');
  // giành quyền máy chính không bao giờ cho ghi đè thư mục của bộ dữ liệu khác
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', claimPending: true }), 'collection-mismatch');
  // quyền ghi đè gắn với đúng mã bộ dữ liệu đã được người dùng đồng ý
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', overwriteOnce: 'C' }), 'write');
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', overwriteOnce: true }), 'collection-mismatch');
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', overwriteOnce: 'Y' }), 'collection-mismatch');
  assert.equal(checkInfo({ info, collectionId: 'X', deviceId: 'E', overwriteOnce: false }), 'collection-mismatch');
});
test('chọn thư mục backup', () => {
  const base = { info: null, collectionId: 'C', deviceId: 'D', appIsEmpty: false };
  assert.equal(decideFolderAction({ ...base, folderName: 'ban-that' }), 'wrong-subfolder');
  assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard' }), 'use');
  const other = { collectionId: 'X', deviceId: 'Z' };
  assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: other }), 'collection-mismatch');
  assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: other, appIsEmpty: true }), 'offer-restore');
  assert.equal(decideFolderAction({ ...base, folderName: 'Flashcard', info: { collectionId: 'C', deviceId: 'Z' } }), 'device-mismatch');
  assert.ok(isEnvSubfolderName('Ban-Thu'));
});
test('tên file theo giờ máy, kể cả trước 7 giờ sáng', () => {
  const t = new Date('2026-12-09T23:30:00.000Z'); // 06:30 sáng 10/12 giờ Việt Nam
  assert.equal(dailyFileName(t), 'lich-su/2026-12-10.json');
  assert.equal(beforeRestoreFileName(t), 'lich-su/truoc-khoi-phuc-2026-12-10-0630.json');
  assert.equal(beforeOverwriteFileName(t), 'lich-su/truoc-ghi-de-2026-12-10-0630.json');
  assert.equal(exportFileName(t), 'flashcard-backup-2026-12-10-0630.json');
});
test('lịch sử: giữ 30 file ngày mới nhất và file đầu tiên của mỗi tháng', () => {
  // các file ngày từ 2026-09-15 đến 2026-12-10, cộng hai file không bao giờ bị xóa
  const days = [];
  for (let d = new Date(Date.UTC(2026, 8, 15)); d <= new Date(Date.UTC(2026, 11, 10)); d.setUTCDate(d.getUTCDate() + 1))
    days.push(d.toISOString().slice(0, 10) + '.json');
  const names = [...days, 'truoc-khoi-phuc-2026-10-01-2100.json', 'ghi-chu.txt'];
  const keep = new Set([...days.slice(-30), '2026-09-15.json', '2026-10-01.json', '2026-11-01.json']);
  assert.deepEqual(new Set(planHistoryPrune(names)), new Set(days.filter((n) => !keep.has(n))));
  assert.equal(days.slice(-30)[0], '2026-11-11.json');
});
test('cần backup lúc mở app khi còn thay đổi chưa backup hoặc đã quá 24 giờ', () => {
  const now = new Date('2026-12-10T13:00:00.000Z');
  assert.equal(needsBackupOnOpen({ dirty: true, lastSuccessAt: now.toISOString(), now }), true);
  assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: null, now }), true);
  assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: '2026-12-09T12:59:00.000Z', now }), true);
  assert.equal(needsBackupOnOpen({ dirty: false, lastSuccessAt: '2026-12-10T01:00:00.000Z', now }), false);
});
test('trạng thái backup trên màn hình chính', () => {
  const now = new Date('2026-12-10T13:00:00.000Z');
  const ago = (ms) => new Date(now.getTime() - ms).toISOString();
  const base = { env: REAL, hasFolder: true, permission: 'granted', lastError: null, now };
  assert.deepEqual(backupStatus({ ...base, lastSuccessAt: ago(5 * 60000) }), { level: 'ok', text: 'Backup: 5 phút trước' });
  assert.deepEqual(backupStatus({ ...base, lastSuccessAt: ago(8 * 86400000) }), { level: 'danger', text: 'Backup: 8 ngày trước' });
  assert.deepEqual(backupStatus({ ...base, hasFolder: false, lastSuccessAt: null }), { level: 'danger', text: 'Chưa chọn thư mục backup' });
  assert.deepEqual(backupStatus({ ...base, permission: 'prompt', lastSuccessAt: ago(3600000) }),
    { level: 'warning', text: 'Cần cấp lại quyền ghi thư mục backup · lần cuối 1 giờ trước' });
  // thư mục backup bị xóa, đổi tên, hoặc Google Drive chưa chạy
  assert.deepEqual(backupStatus({ ...base, lastError: { kind: 'not-found' }, lastSuccessAt: ago(3600000) }),
    { level: 'warning', text: 'Không tìm thấy thư mục backup · lần cuối 1 giờ trước' });
  assert.equal(backupStatus({ ...base, lastError: { kind: 'not-found' }, lastSuccessAt: ago(8 * 86400000) }).level, 'danger');
  assert.deepEqual(backupStatus({ ...base, lastError: { kind: 'device-mismatch' }, lastSuccessAt: ago(60000) }),
    { level: 'warning', text: 'Dữ liệu đã chuyển sang máy khác · lần cuối 1 phút trước' });
  assert.deepEqual(backupStatus({ ...base, env: UNKNOWN, lastSuccessAt: null }), { level: 'warning', text: 'Không backup tự động ở địa chỉ này' });
});
test('formatAgo', () => {
  const now = new Date('2026-12-10T13:00:00.000Z');
  const at = (ms) => new Date(now.getTime() - ms).toISOString();
  assert.deepEqual([formatAgo(at(30000), now), formatAgo(at(5 * 60000), now), formatAgo(at(2 * 3600000 + 59 * 60000), now),
    formatAgo(at(3 * 86400000), now)], ['vừa xong', '5 phút trước', '2 giờ trước', '3 ngày trước']);
});

// Bổ sung ngoài brief (design.md 9.7 quy tắc 2): file truoc-… không bao giờ bị ghi chồng.
test('uniqueFileName: tên chưa có thì giữ nguyên', () => {
  const p = 'lich-su/truoc-khoi-phuc-2027-03-05-2130.json';
  assert.equal(uniqueFileName(p, []), p);
  assert.equal(uniqueFileName(p, ['2027-03-05.json']), p);
});
test('uniqueFileName: trùng thì thêm -2, -3 trước .json', () => {
  const p = 'lich-su/truoc-khoi-phuc-2027-03-05-2130.json';
  const base = 'truoc-khoi-phuc-2027-03-05-2130';
  assert.equal(uniqueFileName(p, [`${base}.json`, '2027-03-05.json']), `lich-su/${base}-2.json`);
  assert.equal(uniqueFileName(p, [`${base}.json`, `${base}-2.json`]), `lich-su/${base}-3.json`);
  // chỉ -2 đã có (còn bản gốc đã bị xóa tay): vẫn không ghi chồng lên -2
  assert.equal(uniqueFileName(p, [`${base}-2.json`, `${base}.json`, `${base}-3.json`]), `lich-su/${base}-4.json`);
});
test('uniqueFileName: tên không có phần thư mục; so khớp đúng từng chữ', () => {
  assert.equal(uniqueFileName('a.json', ['a.json']), 'a-2.json');
  assert.equal(uniqueFileName('a.json', ['A.json']), 'a.json');
});
test('planHistoryPrune không bao giờ trả file truoc-…-2.json', () => {
  const days = [];
  for (let d = new Date(Date.UTC(2026, 9, 1)); d <= new Date(Date.UTC(2026, 11, 10)); d.setUTCDate(d.getUTCDate() + 1))
    days.push(d.toISOString().slice(0, 10) + '.json');
  const strange = ['truoc-khoi-phuc-2027-03-05-2130-2.json', 'truoc-ghi-de-2027-03-05-2130-3.json'];
  const out = planHistoryPrune([...days, ...strange]);
  assert.ok(out.length > 0);
  for (const s of strange) assert.ok(!out.includes(s));
});

// Ruling F3: cờ "chưa backup" chỉ được tắt khi KHÔNG có thay đổi nào xảy ra trong lúc backup.
test('dirtyAfterBackup: số đếm không đổi thì tắt cờ, đổi thì giữ cờ', () => {
  assert.equal(dirtyAfterBackup({ seqAtStart: 5, seqNow: 5 }), false);
  assert.equal(dirtyAfterBackup({ seqAtStart: 5, seqNow: 6 }), true);
  assert.equal(dirtyAfterBackup({ seqAtStart: 0, seqNow: 3 }), true);
});

test('sortHistoryNames: mới nhất trước, trộn file ngày và file truoc-…', () => {
  const input = [
    '2026-12-08.json', 'truoc-ghi-de-2026-12-09-0900.json', '2026-12-10.json',
    'truoc-khoi-phuc-2026-12-08-2130.json', '2026-12-09.json', 'truoc-khoi-phuc-2026-12-10-1000.json',
  ];
  assert.deepEqual(sortHistoryNames(input), [
    'truoc-khoi-phuc-2026-12-10-1000.json', '2026-12-10.json',
    'truoc-ghi-de-2026-12-09-0900.json', '2026-12-09.json',
    'truoc-khoi-phuc-2026-12-08-2130.json', '2026-12-08.json',
  ]);
});

test('sortHistoryNames: hậu tố -2 mới hơn bản không hậu tố cùng phút', () => {
  assert.deepEqual(
    sortHistoryNames(['truoc-khoi-phuc-2026-12-10-1300.json', 'truoc-khoi-phuc-2026-12-10-1300-3.json', 'truoc-khoi-phuc-2026-12-10-1300-2.json']),
    ['truoc-khoi-phuc-2026-12-10-1300-3.json', 'truoc-khoi-phuc-2026-12-10-1300-2.json', 'truoc-khoi-phuc-2026-12-10-1300.json'],
  );
});

test('sortHistoryNames: tên lạ (kể cả truoc-nang-cap-v1-…) nằm cuối, theo tên tăng dần; không sửa mảng vào', () => {
  const input = ['ghi-chu.txt', '2026-12-01.json', 'truoc-nang-cap-v1-2027-02-01.json', 'a.json'];
  const copy = [...input];
  assert.deepEqual(sortHistoryNames(input), ['2026-12-01.json', 'a.json', 'ghi-chu.txt', 'truoc-nang-cap-v1-2027-02-01.json']);
  assert.deepEqual(input, copy);
});

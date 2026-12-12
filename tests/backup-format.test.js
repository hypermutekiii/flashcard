import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBackup, serializeBackup, parseBackupText, validateBackup, summarizeBackup, backupToDump,
  buildInfo, parseInfo, mediaFilePath } from '../js/core/backup-format.js';
import { DEFAULT_SETTINGS } from '../js/core/schema.js';
const text = readFileSync(new URL('./fixtures/backup-v1.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const fixture = JSON.parse(text);
const copy = () => structuredClone(fixture);
const reasonOf = (b) => { const r = validateBackup(b); assert.equal(r.ok, false); return r.reason; };

test('đọc file mẫu rồi tạo lại: giống hệt từng ký tự', () => {
  const mediaData = new Map(fixture.media.map((m) => [m.id, m.dataBase64]));
  const again = buildBackup({ dump: backupToDump(fixture), appVersion: fixture.appVersion,
    environment: fixture.environment, exportedAt: fixture.exportedAt, mediaData });
  assert.equal(serializeBackup(again), text);
});
test('file mẫu hợp lệ, kể cả lần ôn của thẻ đã xóa', () => {
  assert.deepEqual(validateBackup(fixture), { ok: true, warnings: [] });
});
test('backup vào thư mục: ảnh ghi tên file, không chứa nội dung ảnh', () => {
  const b = buildBackup({ dump: backupToDump(fixture), appVersion: '1.0.0', environment: 'ban-thu', exportedAt: fixture.exportedAt });
  assert.equal(b.media[0].file, `anh/${fixture.media[0].id}.webp`);
  assert.equal(b.media[0].file, mediaFilePath(fixture.media[0]));
  assert.equal('dataBase64' in b.media[0], false);
});
test('tóm tắt đếm đúng', () => {
  assert.deepEqual(summarizeBackup(fixture).counts, { decks: 2, notes: 2, cards: 3, reviewLogs: 3, media: 1 });
  assert.equal(summarizeBackup(fixture).environment, 'ban-thu');
});
test('từ chối file hỏng hoặc bị cắt dở', () => {
  assert.equal(parseBackupText(text.slice(0, Math.floor(text.length / 2))).ok, false);
  const cut = copy(); cut.notes.pop();
  assert.match(reasonOf(cut), /không khớp: ghi 2, thực có 1/);
});
test('từ chối sai định dạng, quá mới, thiếu phần', () => {
  assert.match(reasonOf({ ...copy(), format: 'abc' }), /không phải file backup/);
  assert.equal(reasonOf({ ...copy(), schemaVersion: 2 }), 'Backup này từ bản app mới hơn. Hãy cập nhật app trước.');
  const noCards = copy(); delete noCards.cards;
  assert.equal(reasonOf(noCards), 'File backup thiếu phần “cards”.');
});
test('từ chối tham chiếu gãy, trùng mã, thiếu trường, vòng lặp thư mục', () => {
  const broken = copy(); broken.cards[0].noteId = 'khong-co';
  assert.match(reasonOf(broken), /trỏ tới ghi chú không có/);
  const dup = copy(); dup.decks[1].id = dup.decks[0].id;
  assert.match(reasonOf(dup), /^Trùng mã thư mục/);
  const missing = copy(); delete missing.notes[0].fields.back;
  assert.match(reasonOf(missing), /thiếu trường “fields\.back”/);
  const loop = copy(); loop.decks[0].parentId = loop.decks[1].id;
  assert.equal(reasonOf(loop), 'Cây thư mục bị vòng lặp.');
});
test('thẻ lệch thư mục với ghi chú: chỉ cảnh báo, và được sửa theo ghi chú', () => {
  const b = copy(); b.cards[0].deckId = b.decks[0].id; // thẻ đúng nằm ở decks[1]
  assert.deepEqual(validateBackup(b), { ok: true, warnings: ['1 thẻ có thư mục lệch với ghi chú; app sẽ sửa theo ghi chú.'] });
  const note = b.notes.find((n) => n.id === b.cards[0].noteId);
  assert.equal(backupToDump(b).cards[0].deckId, note.deckId);
});
test('ảnh được nhắc tới mà không có trong backup: chỉ cảnh báo', () => {
  const b = copy(); b.media = []; b.counts.media = 0;
  assert.deepEqual(validateBackup(b).warnings, ['1 ảnh được nhắc tới trong thẻ nhưng không có trong backup.']);
});
test('thong-tin.json', () => {
  const info = buildInfo({ collectionId: 'C', deviceId: 'D', environment: 'ban-thu', appVersion: '1.0.0',
    lastBackupAt: '2026-12-10T13:05:00.000Z', counts: fixture.counts });
  assert.deepEqual(Object.keys(info),
    ['format', 'collectionId', 'deviceId', 'environment', 'schemaVersion', 'appVersion', 'lastBackupAt', 'counts']);
  assert.equal(info.format, 'flashcard-backup-info');
  assert.deepEqual(parseInfo(JSON.stringify(info)), info);
  assert.equal(parseInfo('{hỏng'), null);
  assert.equal(parseInfo('{"format":"khac"}'), null);
});
test('mã hoặc trường tham chiếu là null/sai kiểu thì bị từ chối bằng lý do rõ ràng', () => {
  const noId = copy(); noId.decks[0].id = null;
  assert.equal(reasonOf(noId), 'Một thư mục thiếu trường “id” (mã không rõ).');
  const noDue = copy(); noDue.cards[0].fsrs.due = null;
  assert.match(reasonOf(noDue), /thiếu trường “fsrs\.due”/);
  const badTags = copy(); badTags.notes[0].tags = 'abc';
  assert.match(reasonOf(badTags), /thiếu trường “tags”/);
});
test('parentId null vẫn hợp lệ nhưng phải có khóa', () => {
  assert.equal(fixture.decks[0].parentId, null);
  assert.equal(validateBackup(fixture).ok, true);
  const noKey = copy(); delete noKey.decks[0].parentId;
  assert.match(reasonOf(noKey), /thiếu trường “parentId”/);
});
test('ảnh không có cả file lẫn dataBase64: chỉ cảnh báo', () => {
  const b = copy(); delete b.media[0].dataBase64;
  assert.deepEqual(validateBackup(b), { ok: true, warnings: ['1 ảnh không có dữ liệu trong file; thẻ sẽ hiện [thiếu ảnh].'] });
});
test('counts và settings phải là object: mảng, chữ, số đều bị từ chối', () => {
  for (const bad of [[], 'abc', 5, true]) {
    assert.equal(reasonOf({ ...copy(), settings: bad }), 'Phần “settings” trong file backup bị hỏng.');
    assert.equal(reasonOf({ ...copy(), counts: bad }), 'Phần “counts” trong file backup bị hỏng.');
  }
});
test('cài đặt ngoài giới hạn: không từ chối file, cảnh báo và dùng mặc định cho riêng cài đặt đó', () => {
  const b = copy();
  b.settings = { ...b.settings, newCardsPerDay: 7, desiredRetention: 5, learningSteps: ['10 phút'], theme: null, cuaBanSau: 'giữ' };
  assert.deepEqual(validateBackup(b), { ok: true, warnings: ['3 cài đặt có giá trị ngoài giới hạn; app sẽ dùng giá trị mặc định cho các cài đặt đó.'] });
  const { settings } = backupToDump(b);
  assert.equal(settings.newCardsPerDay, 7, 'cài đặt đúng thì giữ');
  assert.equal(settings.desiredRetention, DEFAULT_SETTINGS.desiredRetention);
  assert.deepEqual(settings.learningSteps, DEFAULT_SETTINGS.learningSteps);
  assert.notEqual(settings.learningSteps, DEFAULT_SETTINGS.learningSteps, 'bản chép, không dùng chung mảng với mặc định');
  assert.equal(settings.theme, DEFAULT_SETTINGS.theme);
  assert.equal(settings.cuaBanSau, 'giữ', 'khóa lạ của bản sau không bị mất');
});
test('thiếu cài đặt (file của bản cũ) thì lấy mặc định, không cảnh báo', () => {
  assert.deepEqual(validateBackup({ ...copy(), settings: {} }), { ok: true, warnings: [] });
});

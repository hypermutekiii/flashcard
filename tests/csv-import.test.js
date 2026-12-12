import test from 'node:test';
import assert from 'node:assert/strict';
import { mapHeader, parseTypeValue, analyzeCsv, buildImportPlan, formatImportSummary } from '../js/core/csv-import.js';
import { makeDeck, makeNote } from './helpers/factories.js';

const decks = [makeDeck({ id: 'k', name: 'Kỳ 20261' }), makeDeck({ id: 't', name: 'Trường điện từ', parentId: 'k' })];
const notes = [makeNote({ deckId: 't', fields: { front: 'Định luật Gauss', back: 'x', extra: '' } })];
const run = (text) => analyzeCsv({ text, defaultDeckId: 't', defaultType: 'basic', decks, notes });
const NOW = '2026-12-10T13:00:00.000Z';

test('tên cột và tên khác, không phân biệt hoa thường, viết có dấu cũng nhận', () => {
  assert.deepEqual(mapHeader(['FRONT', 'back', 'ghi_chu', 'Tags', 'deck', 'type']).columns,
    { front: 0, back: 1, extra: 2, tags: 3, deck: 4, type: 5 });
  assert.deepEqual(mapHeader(['Mặt trước', 'Mặt sau']).columns, { front: 0, back: 1 });
});
test('dòng đầu không phải tiêu đề: hiểu theo thứ tự cột và cảnh báo', () => {
  const a = run('Tần số cắt,$f_c$,R tính bằng Ω,tag1');
  assert.equal(a.hasHeader, false);
  assert.deepEqual([a.rows[0].front, a.rows[0].back, a.rows[0].extra, a.rows[0].tags], ['Tần số cắt', '$f_c$', 'R tính bằng Ω', ['tag1']]);
  assert.match(a.warnings[0], /^Dòng đầu không có tên cột quen thuộc/);
});
test('thiếu mặt trước hoặc mặt sau là lỗi', () => {
  const a = run('mat_truoc,mat_sau\n,có mặt sau\ncó mặt trước,');
  assert.deepEqual(a.rows.map((r) => [r.status, r.errors[0]]), [['error', 'Thiếu mặt trước.'], ['error', 'Thiếu mặt sau.']]);
  assert.equal(a.summary.errors, 2);
});
test('thiếu cột: không có cột mat_sau là lỗi từng dòng; dòng ngắn hơn tiêu đề coi ô thiếu là trống', () => {
  const b = run('mat_truoc,chu_thich\na,x\nc,y');
  assert.deepEqual(b.rows.map((r) => [r.status, r.errors[0]]), [['error', 'Thiếu mặt sau.'], ['error', 'Thiếu mặt sau.']]);
  const c = run('mat_truoc,mat_sau,chu_thich,tag\na,b');
  assert.equal(c.rows[0].status, 'ok');
  assert.deepEqual([c.rows[0].extra, c.rows[0].tags], ['', []]);
});
test('cột kiểu', () => {
  const cases = [['Cơ bản', 'basic'], ['co-ban', 'basic'], ['2 chiều', 'basic-reverse'], ['2-chieu', 'basic-reverse'],
    ['basic-reverse', 'basic-reverse'], ['', null]];
  for (const [v, t] of cases) assert.equal(parseTypeValue(v), t, v);
  assert.equal(parseTypeValue('cloze'), undefined);
  const a = run('mat_truoc,mat_sau,kieu\na,b,cloze\nc,d,');
  assert.deepEqual([a.rows[0].status, a.rows[0].errors[0]], ['error', 'Kiểu lạ: “cloze”.']);
  assert.equal(a.rows[1].type, 'basic');
});
test('trùng: cùng mặt trước trong đúng thư mục, so sau khi chuẩn hóa; trùng với dòng phía trên', () => {
  const a = run('mat_truoc,mat_sau,thu_muc\n"định luật  GAUSS",y,Kỳ 20261 > Trường điện từ\nĐịnh luật Gauss,y,Kỳ 20261\nAmpère,z,\nAmpère,z,');
  assert.deepEqual(a.rows.map((r) => r.status), ['duplicate', 'ok', 'ok', 'duplicate']);
  assert.equal(a.summary.duplicates, 2);
});
test('chuẩn hóa NFC, giữ xuống dòng trong ô, bỏ khoảng trắng hai đầu', () => {
  const a = run(`mat_truoc,mat_sau\n"${'Trường'.normalize('NFD')}","  dòng 1\ndòng 2  "`);
  assert.equal(a.rows[0].front, 'Trường');
  assert.equal(a.rows[0].back, 'dòng 1\ndòng 2');
});
test('LaTeX có dấu phẩy và dấu \\ trong ô; công thức lỗi chỉ là cảnh báo', () => {
  const a = run('mat_truoc,mat_sau\n"Tổng","$\\sum_{i=1}^{n} a_i, n \\ge 1$"\n"Lỗi","$\\frac{1$"');
  assert.equal(a.rows[0].back, '$\\sum_{i=1}^{n} a_i, n \\ge 1$');
  assert.deepEqual(a.rows.map((r) => [r.status, r.mathErrors.length]), [['ok', 0], ['ok', 1]]);
  assert.equal(a.summary.mathWarnings, 1);
});
test('dán từ AI: bỏ rào ```csv, nhận dấu ;', () => {
  const a = run('```csv\nmat_truoc;mat_sau\na;b\n```');
  assert.deepEqual([a.delimiter, a.rows.length, a.rows[0].back], [';', 1, 'b']);
});
test('không có thư mục mặc định mà dòng cũng không ghi thư mục thì là lỗi', () => {
  const a = analyzeCsv({ text: 'mat_truoc,mat_sau\na,b', defaultDeckId: null, defaultType: 'basic', decks, notes });
  assert.match(a.rows[0].errors[0], /^Chưa có thư mục/);
});
test('kế hoạch nhập: thư mục mới tạo một lần, đúng cách viết; thứ tự tạo theo dòng; bỏ dòng trùng', () => {
  const a = run('mat_truoc,mat_sau,thu_muc,kieu\na,1,Kỳ 20261 > Mạch điện tử,\nb,2,kỳ 20261 > mạch điện tử,2 chiều\nĐịnh luật Gauss,3,,');
  const p = buildImportPlan(a, { decks, includeDuplicates: false, importId: 'imp1', nowIso: NOW });
  assert.deepEqual(p.decksToCreate.map((d) => [d.name, d.parentId]), [['Mạch điện tử', 'k']]);
  assert.deepEqual(p.notes.map((n) => [n.fields.front, n.createdAt]),
    [['a', '2026-12-10T13:00:00.000Z'], ['b', '2026-12-10T13:00:00.001Z']]);
  assert.deepEqual(p.notes[0].source, { kind: 'csv', importId: 'imp1', importedAt: NOW });
  assert.ok(p.notes.every((n) => n.deckId === p.decksToCreate[0].id));
  assert.equal(p.cards.length, 3); // a: 1 thẻ; b (2 chiều): 2 thẻ
  assert.equal(buildImportPlan(a, { decks, includeDuplicates: true, importId: 'imp1', nowIso: NOW }).notes.length, 3);
});
test('dòng tóm tắt', () => {
  assert.equal(formatImportSummary({ toImport: 50, duplicates: 2, includeDuplicates: false, errors: 1, mathWarnings: 0, newDecks: 1 }),
    '50 thẻ mới · 2 trùng (bỏ qua) · 1 lỗi · sẽ tạo 1 thư mục mới');
  assert.equal(formatImportSummary({ toImport: 52, duplicates: 2, includeDuplicates: true, errors: 0, mathWarnings: 3, newDecks: 0 }),
    '52 thẻ mới · 2 trùng (vẫn nhập) · 3 dòng có công thức lỗi');
});
test('kiểm công thức từng ô riêng, đúng quy tắc lúc hiển thị: ô chỉ có một công thức được phép dùng \\tag và align', () => {
  const a = run('mat_truoc,mat_sau,chu_thich\n"Định luật Ohm","$U = RI \\tag{1}$","ghi chú"\n"Hệ","$\\begin{align} a &= b \\end{align}$",\n"Sai","Ta có $x \\tag{1}$","$\\frac{1$"');
  assert.deepEqual(a.rows.map((r) => r.mathErrors.length), [0, 0, 2]);
  assert.equal(a.summary.mathWarnings, 1);
});

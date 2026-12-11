import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeUtf8, stripBom, stripFences, detectDelimiter, parseCsv, toCsv, CSV_NOT_UTF8 } from '../js/core/csv.js';

// BOM (U+FEFF) viết bằng mã số, không dán ký tự ẩn, để sao chép không làm mất.
const BOM = String.fromCharCode(0xfeff);

test('đọc UTF-8 và bỏ BOM; mã khác thì báo đúng câu', () => {
  assert.equal(decodeUtf8(new TextEncoder().encode(BOM + 'mat_truoc\nTrường')), 'mat_truoc\nTrường');
  // "Tên" lưu bằng bảng mã Windows (ê = 0xEA) không phải UTF-8 hợp lệ
  assert.throws(() => decodeUtf8(new Uint8Array([0x54, 0xea, 0x6e])), { message: CSV_NOT_UTF8 });
  assert.equal(CSV_NOT_UTF8, "File không phải UTF-8. Trong Excel hãy chọn Lưu dạng 'CSV UTF-8'.");
  assert.equal(stripBom(BOM + 'a'), 'a');
  assert.equal(stripBom('a'), 'a');
});
test('nhận dấu phân cách từ dòng đầu, bỏ qua dấu nằm trong ngoặc kép', () => {
  assert.equal(detectDelimiter('mat_truoc,mat_sau\n1;2;3;4'), ',');
  assert.equal(detectDelimiter('mat_truoc;mat_sau;tag'), ';');
  assert.equal(detectDelimiter('mat_truoc\tmat_sau'), '\t');
  assert.equal(detectDelimiter('"a;b;c",d'), ',');
  assert.equal(detectDelimiter('chi_mot_cot'), ',');
});
test('ngoặc kép, "" và xuống dòng trong ô; CRLF', () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","Anh ấy nói ""chào"""\r\n', ','), [['a', 'b'], ['x, y', 'Anh ấy nói "chào"']]);
  assert.deepEqual(parseCsv('"dòng 1\ndòng 2",b', ','), [['dòng 1\ndòng 2', 'b']]);
  assert.deepEqual(parseCsv('"dòng 1\r\ndòng 2",b', ','), [['dòng 1\r\ndòng 2', 'b']]);
});
test('LaTeX có dấu \\ và dấu phẩy nằm trong ô', () => {
  assert.deepEqual(parseCsv('"$\\frac{a,b}{c}$","$x_1, x_2$"', ','), [['$\\frac{a,b}{c}$', '$x_1, x_2$']]);
});
test('dấu ; và Tab', () => {
  assert.deepEqual(parseCsv('a;"b;c"\n1;2', ';'), [['a', 'b;c'], ['1', '2']]);
  assert.deepEqual(parseCsv('a\tb\n1\t2', '\t'), [['a', 'b'], ['1', '2']]);
});
test('bỏ dòng trống, giữ ô trống', () => {
  assert.deepEqual(parseCsv('a,b\n\n1,\n', ','), [['a', 'b'], ['1', '']]);
  assert.deepEqual(parseCsv('', ','), []);
});
test('ngoặc kép chưa đóng thì báo lỗi kèm số dòng', () => {
  assert.throws(() => parseCsv('a,b\n"x,y\n', ','), /ngoặc kép chưa đóng ở dòng 2/);
  assert.throws(() => parseCsv('a,b\n"x,y\n', ','), { message: 'Dấu ngoặc kép chưa đóng ở dòng 2.' });
});
test('bỏ rào ``` mà AI bọc quanh CSV, không đụng khối code nằm trong ô', () => {
  assert.equal(stripFences('```csv\na,b\n1,2\n```\n'), 'a,b\n1,2\n');
  assert.equal(stripFences('```\na,b\n```'), 'a,b\n');
  const inCell = 'a,b\n"x","```c\nint x;\n```"\n';
  assert.equal(stripFences(inCell), inCell);
});
test('toCsv: mọi ô trong ngoặc kép, CRLF; đọc lại ra y như cũ', () => {
  assert.equal(toCsv([['a', 'b"c']]), '"a","b""c"\r\n');
  const rows = [['mat_truoc', 'mat_sau'], ['a, b', 'Anh ấy nói "chào"'], ['dòng 1\ndòng 2', '  có khoảng trắng  ']];
  assert.deepEqual(parseCsv(toCsv(rows), ','), rows);
  assert.ok(toCsv(rows, { bom: true }).startsWith(BOM + '"mat_truoc"'));
  assert.ok(!toCsv(rows).startsWith(BOM));
});

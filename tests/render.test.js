import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, extractMath, findMathErrors, escapeHtml } from '../js/core/render.js';
const ID = 'a'.repeat(64);

test('công thức trong dòng và riêng dòng', () => {
  const inline = renderMarkdown('Tần số $f_c = \\frac{1}{2\\pi RC}$ nhé');
  assert.match(inline, /class="katex"/);
  assert.doesNotMatch(inline, /katex-display/);
  assert.match(renderMarkdown('$$\\int_0^1 x\\,dx$$'), /katex-display/);
});
test('ô chỉ có đúng một công thức $...$ thì hiện như $$...$$ (design.md mục 9.3)', () => {
  assert.match(renderMarkdown('$f_c = \\frac{1}{2\\pi RC}$'), /katex-display/);
  assert.match(renderMarkdown('  \n $x^2$ \n\n'), /katex-display/, 'bỏ qua khoảng trắng và xuống dòng');
  // Giữ kiểu trong dòng: có chữ khác, có hai công thức, nằm trong danh sách hay chữ đậm.
  assert.doesNotMatch(renderMarkdown('Tần số $f_c$'), /katex-display/);
  assert.doesNotMatch(renderMarkdown('$a$ $b$'), /katex-display/);
  assert.doesNotMatch(renderMarkdown('- $x$'), /katex-display/);
  assert.doesNotMatch(renderMarkdown('**$x$**'), /katex-display/);
  // Chỉ có code chứa $ thì không phải công thức.
  assert.doesNotMatch(renderMarkdown('`$x$`'), /katex/);
});
test('kiểm tra lỗi công thức theo cùng quy tắc ô chỉ có một công thức', () => {
  // \tag chỉ hợp lệ ở chế độ display.
  assert.equal(findMathErrors('$x \\tag{1}$').length, 0);
  assert.equal(findMathErrors('Ta có $x \\tag{1}$').length, 1);
  assert.doesNotMatch(renderMarkdown('$x \\tag{1}$'), /katex-error/);
});
test('dấu _ trong công thức không thành chữ nghiêng', () => {
  assert.doesNotMatch(renderMarkdown('$a_1 + b_1$ và $c_2$'), /<em>/);
});
test('$ nằm trong code thì giữ nguyên', () => {
  const span = renderMarkdown('Dùng `$x$` trong shell');
  assert.match(span, /<code>\$x\$<\/code>/);
  assert.doesNotMatch(span, /katex/);
  assert.doesNotMatch(renderMarkdown('```c\nprintf("$a$");\n```'), /katex/);
});
test('\\$ là dấu đô la thường; $ không phải công thức thì giữ nguyên', () => {
  const a = renderMarkdown('giá \\$5');
  assert.match(a, /giá \$5/);
  assert.doesNotMatch(a, /katex/);
  assert.doesNotMatch(renderMarkdown('giá $5 và $10'), /katex/);
});
test('HTML thô bị vô hiệu', () => {
  const out = renderMarkdown('<script>alert(1)</script> <b>đậm</b>');
  assert.doesNotMatch(out, /<script>/);
  assert.match(out, /&lt;script&gt;/);
  assert.doesNotMatch(out, /<b>/);
});
test('công thức lỗi hiện chữ đỏ kèm công thức gốc, phần còn lại vẫn hiện', () => {
  const out = renderMarkdown('Trước $\\frac{1$ sau');
  assert.match(out, /katex-error/);
  assert.match(out, /\\frac\{1/);
  assert.match(out, /sau/);
  assert.equal(findMathErrors('$\\frac{1$ và $x$').length, 1);
});
test('link chỉ nhận http và https', () => {
  assert.match(renderMarkdown('[web](https://example.com)'),
    /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">web<\/a>/);
  assert.doesNotMatch(renderMarkdown('[x](javascript:alert(1))'), /href/);
});
test('ảnh media, ảnh thiếu, ảnh từ link ngoài', () => {
  assert.match(renderMarkdown(`![](media:${ID})`, { mediaUrl: () => 'blob:abc' }), /<img src="blob:abc"/);
  assert.match(renderMarkdown(`![](media:${ID})`), /\[thiếu ảnh\]/);
  assert.doesNotMatch(renderMarkdown('![](https://x.vn/a.png)'), /<img/);
});
test('xuống dòng một lần là xuống dòng thật', () => {
  assert.match(renderMarkdown('dòng 1\ndòng 2'), /dòng 1<br>/);
});
test('code C được tô màu', () => {
  assert.match(renderMarkdown('```c\nint main(void) { return 0; }\n```'), /hljs-type/);
});
test('extractMath bỏ qua khối code rào', () => {
  assert.deepEqual(extractMath('```\n$a$\n```\n$b$').math, [{ tex: 'b', display: false }]);
});

// --- Kiểm tra an toàn thêm ---
test('thuộc tính link và alt ảnh được escape, không thoát khỏi dấu "', () => {
  const link = renderMarkdown('[a"onmouseover="x](https://x.vn/?q=1&r="2)');
  assert.doesNotMatch(link, /"onmouseover=/);
  assert.doesNotMatch(link, /[^;]"2/);
  const img = renderMarkdown(`![a"<b>](media:${ID})`, { mediaUrl: () => 'blob:q"x' });
  assert.doesNotMatch(img, /alt="a"/);
  assert.doesNotMatch(img, /<b>/);
  assert.match(img, /src="blob:q&quot;x"/);
});
test('ảnh ngoài hiện nguyên chữ gốc đã escape', () => {
  assert.match(renderMarkdown('![<i>](https://x.vn/a.png)'), /&lt;i&gt;/);
});
test('ký tự giữ chỗ trong nguồn không giả mạo được công thức', () => {
  const out = renderMarkdown('\uE0000\uE001 và $x$ và \uE0005\uE001');
  assert.equal((out.match(/class="katex"/g) || []).length, 1);
  assert.doesNotMatch(out, /[\uE000\uE001]/);
  assert.equal((extractMath('\uE0000\uE001').math).length, 0);
});
test('KaTeX không cho \\href (trust false)', () => {
  assert.doesNotMatch(renderMarkdown('$\\href{https://evil.vn}{x}$'), /<a /);
});
test('ngôn ngữ code lạ: chỉ escape; tên ngôn ngữ không an toàn không vào class', () => {
  const a = renderMarkdown('```zzz\n<b>&\n```');
  assert.match(a, /&lt;b&gt;&amp;/);
  assert.match(a, /class="hljs language-zzz"/);
  const b = renderMarkdown('```x"onclick=1\n1\n```');
  assert.doesNotMatch(b, /onclick/);
});
test('$ Pandoc: không khoảng trắng sát $, không chữ số sau $ đóng', () => {
  assert.equal(extractMath('$ a$').math.length, 0);
  assert.equal(extractMath('$a $').math.length, 0);
  assert.equal(extractMath('$a$1').math.length, 0);
  assert.deepEqual(extractMath('$$a\nb$$').math, [{ tex: 'a\nb', display: true }]);
});
test('escapeHtml', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});
test('công thức không lọt vào href hay alt', () => {
  assert.doesNotMatch(renderMarkdown('[a](https://x.vn/$y$)'), /katex/);
  const img = renderMarkdown(`![$x$](media:${ID})`, { mediaUrl: () => 'blob:q' });
  assert.match(img, /<img src="blob:q" alt="[^"<]*">/);
});

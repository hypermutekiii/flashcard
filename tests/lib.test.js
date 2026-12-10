import test from 'node:test';
import assert from 'node:assert/strict';

test('ts-fsrs nạp qua file bọc', async () => {
  const FSRS = (await import('../lib/ts-fsrs/fsrs.js')).default;
  for (const name of ['fsrs', 'generatorParameters', 'createEmptyCard']) assert.equal(typeof FSRS[name], 'function');
  assert.equal(FSRS.Rating.Good, 3);
});
test('KaTeX hiển thị công thức', async () => {
  const katex = (await import('../lib/katex/katex.esm.js')).default;
  assert.match(katex.renderToString('f_c = \\frac{1}{2\\pi RC}'), /class="katex"/);
});
test('marked chuyển Markdown', async () => {
  const { Marked } = await import('../lib/marked/marked.esm.js');
  assert.equal(new Marked().parse('**a**').trim(), '<p><strong>a</strong></p>');
});
test('highlight.js tô màu C', async () => {
  const hljs = (await import('../lib/highlight/core.min.js')).default;
  hljs.registerLanguage('c', (await import('../lib/highlight/languages/c.min.js')).default);
  assert.match(hljs.highlight('int main(void) { return 0; }', { language: 'c' }).value, /hljs-type/);
});
test('idb nạp được', async () => {
  const idb = await import('../lib/idb/idb.js');
  assert.equal(typeof idb.openDB, 'function');
  assert.equal(typeof idb.deleteDB, 'function');
});

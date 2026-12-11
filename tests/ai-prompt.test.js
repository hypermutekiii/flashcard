import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AI_PROMPT, SAMPLE_CSV_ROWS } from '../js/core/ai-prompt.js';
import { analyzeCsv } from '../js/core/csv-import.js';
import { toCsv } from '../js/core/csv.js';

test('mẫu lệnh trong app giống hệt docs/mau-lenh-ai.md', () => {
  const md = readFileSync(new URL('../docs/mau-lenh-ai.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(AI_PROMPT, md.match(/````\n([\s\S]*?)\n````/)[1]);
  assert.match(AI_PROMPT, /mat_truoc,mat_sau,chu_thich,tag/);
});

test('file CSV mẫu nhập được hết, không lỗi, không cảnh báo', () => {
  const a = analyzeCsv({ text: toCsv(SAMPLE_CSV_ROWS, { bom: true }), defaultDeckId: null, defaultType: 'basic', decks: [], notes: [] });
  assert.equal(a.hasHeader, true);
  assert.equal(a.rows.length, SAMPLE_CSV_ROWS.length - 1);
  assert.deepEqual([a.summary.errors, a.summary.mathWarnings], [0, 0]);
});

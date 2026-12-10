import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { MIGRATIONS, migrateDump } from '../js/core/migrations.js';
import { SCHEMA_VERSION, STORE_NAMES } from '../js/core/schema.js';
const FIXTURES = new URL('./fixtures/', import.meta.url);
const DATA_STORES = ['decks', 'notes', 'cards', 'reviewLogs', 'media'];

test('bản v1 tạo đủ 7 kho và đúng các chỉ mục', () => {
  const v1 = MIGRATIONS.find((m) => m.version === 1);
  assert.deepEqual(v1.createStores.map((s) => s.name), STORE_NAMES);
  const indexNames = (name) => v1.createStores.find((s) => s.name === name).indexes.map((i) => i[0]);
  assert.deepEqual(indexNames('cards'), ['noteId', 'deckId', 'fsrs.due', 'fsrs.state']);
  assert.deepEqual(indexNames('notes'), ['deckId', 'tags', 'updatedAt']);
  assert.deepEqual(v1.createStores.find((s) => s.name === 'notes').indexes[1][2], { multiEntry: true });
});
test('các bản nâng cấp đánh số liên tiếp, bản cuối bằng SCHEMA_VERSION', () => {
  assert.deepEqual(MIGRATIONS.map((m) => m.version), Array.from({ length: SCHEMA_VERSION }, (_, i) => i + 1));
});
test('nâng cấp mọi file backup mẫu lên bản mới nhất không mất bản ghi nào', () => {
  const files = readdirSync(FIXTURES).filter((f) => /^backup-v\d+\.json$/.test(f));
  assert.ok(files.length >= 1);
  for (const f of files) {
    const b = JSON.parse(readFileSync(new URL(f, FIXTURES), 'utf8'));
    const dump = { collection: { collectionId: b.collectionId, createdAt: b.collectionCreatedAt }, settings: b.settings };
    for (const s of DATA_STORES) dump[s] = b[s];
    const out = migrateDump(dump, b.schemaVersion);
    for (const s of DATA_STORES) assert.equal(out[s].length, b.counts[s], `${f}: ${s}`);
  }
});
test('dữ liệu từ bản mới hơn thì từ chối', () => {
  assert.throws(() => migrateDump({ decks: [] }, SCHEMA_VERSION + 1), /mới hơn/);
});

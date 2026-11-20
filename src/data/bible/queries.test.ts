/// <reference types="node" />
// bible.db 조회 테스트: 실제 assets/db/bible.db를 읽기 전용으로 연다. 실행: npm test
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { nodeDb } from '../testing/nodeDb.ts';
import { findVerse, getChapter, getMeta, getVerse, getVersesByKeys } from './queries.ts';

const db = nodeDb('assets/db/bible.db', true);
after(() => db.close());

test('요한복음 3장은 36절이고 16절 본문이 맞다', async () => {
  const verses = await getChapter(db, 43, 3);
  assert.equal(verses.length, 36);
  assert.equal(verses[15].text, '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라');
});

test('시편 3편 1절에 표제가 따로 있다', async () => {
  const v = await getVerse(db, 19003001);
  assert.equal(v?.title, '다윗이 그 아들 압살롬을 피할 때에 지은 시');
  assert.ok(v?.text.startsWith('여호와여'));
});

test('합친 절: 롬 9:2를 찾으면 9:1-2 행이 나온다', async () => {
  const v = await findVerse(db, { book: 45, chapter: 9, verse: 2 });
  assert.equal(v?.vkey, 45009001);
  assert.equal(v?.label, '1-2');
});

test('세 절을 합친 시 92:1-3도 찾는다', async () => {
  const v = await findVerse(db, { book: 19, chapter: 92, verse: 3 });
  assert.equal(v?.label, '1-3');
});

test('"(없음)" 절은 omitted로 남아 있다(마 18:11)', async () => {
  const v = await findVerse(db, { book: 40, chapter: 18, verse: 11 });
  assert.equal(v?.omitted, 1);
  assert.equal(v?.text, '');
});

test('장만 주면 첫 절, 없는 절이면 null', async () => {
  assert.equal((await findVerse(db, { book: 1, chapter: 1 }))?.vkey, 1001001);
  assert.equal(await findVerse(db, { book: 43, chapter: 3, verse: 37 }), null);
  assert.equal(await findVerse(db, { book: 43 }), null);
});

test('번역본 정보가 들어 있다', async () => {
  const meta = await getMeta(db);
  assert.equal(meta.translation_name, '개역한글판');
  assert.equal(meta.schema_version, '1');
});

test('여러 절을 한 번에 읽고 없는 키는 뺀다', async () => {
  const rows = await getVersesByKeys(db, [43003016, 19023001, 43003016, 99999999]);
  assert.equal(rows.size, 2);
  assert.ok(rows.get(19023001)?.text.startsWith('여호와는 나의 목자시니'));
});

/// <reference types="node" />
// 낱말 검색 테스트: 실제 assets/db/bible.db. 실행: npm test
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { nodeDb } from '../testing/nodeDb.ts';
import { countByBook, countVerses, searchTerms, searchVerses } from './search.ts';

const db = nodeDb('assets/db/bible.db', true);
after(() => db.close());

test('검색어 나누기', () => {
  assert.deepEqual(searchTerms('  하나님   사랑 '), ['하나님', '사랑']);
  assert.deepEqual(searchTerms(''), []);
});

test('조사가 붙은 낱말도 찾는다: "사랑"에 요 3:16("사랑하사")이 들어 있다', async () => {
  const hits = await searchVerses(db, '사랑', 'all', 2000);
  assert.ok(hits.some((h) => h.vkey === 43003016));
  assert.equal(await countVerses(db, '사랑'), hits.length);
});

test('성경 순서대로 나온다', async () => {
  const hits = await searchVerses(db, '독생자');
  const keys = hits.map((h) => h.vkey);
  assert.deepEqual(keys, [...keys].sort((a, b) => a - b));
});

test('구약·신약으로 좁힌다', async () => {
  const nt = await searchVerses(db, '독생자', 'nt', 500);
  const ot = await searchVerses(db, '독생자', 'ot', 500);
  assert.ok(nt.length > 0 && nt.every((h) => h.vkey >= 40000000));
  assert.ok(ot.every((h) => h.vkey < 40000000));
  assert.equal(await countVerses(db, '독생자'), nt.length + ot.length);
});

test('여러 낱말은 모두 들어 있는 절만', async () => {
  const hits = await searchVerses(db, '하나님 세상 독생자', 'all', 100);
  assert.ok(hits.some((h) => h.vkey === 43003016));
  assert.ok(hits.every((h) => h.text.includes('하나님') && h.text.includes('세상') && h.text.includes('독생자')));
});

test('"(없음)" 절과 빈 검색어는 결과에 없다', async () => {
  assert.deepEqual(await searchVerses(db, '   '), []);
  assert.equal(await countVerses(db, ''), 0);
  const hits = await searchVerses(db, '없음', 'all', 5000);
  assert.ok(hits.every((h) => h.text !== ''));
});

test('나눠 가져오기(더 보기)', async () => {
  const first = await searchVerses(db, '사랑', 'all', 10, 0);
  const second = await searchVerses(db, '사랑', 'all', 10, 10);
  assert.equal(first.length, 10);
  assert.ok(second[0].vkey > first[9].vkey);
});

test('책마다 찾은 수를 세고, 책 하나로 좁혀 찾는다', async () => {

  const byBook = await countByBook(db, '독생자');
  assert.equal(byBook.reduce((sum, r) => sum + r.count, 0), await countVerses(db, '독생자'));
  assert.ok(byBook.every((r, i) => r.count > 0 && (i === 0 || byBook[i - 1].book < r.book)));
  const john = byBook.find((r) => r.book === 43);
  assert.ok(john);
  const hits = await searchVerses(db, '독생자', 'all', 500, 0, 43);
  assert.equal(hits.length, john.count);
  assert.equal(await countVerses(db, '독생자', 'all', 43), john.count);
  assert.ok(hits.every((h) => Math.floor(h.vkey / 1_000_000) === 43));
});

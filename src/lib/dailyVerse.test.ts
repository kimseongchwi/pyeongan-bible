/// <reference types="node" />
// 오늘의 말씀 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BOOKS } from './books.ts';
import { DAILY_VERSES, dailyVerse } from './dailyVerse.ts';

test('구절 위치는 모두 있는 책·장이다', () => {
  for (const ref of DAILY_VERSES) {
    assert.ok(ref.book >= 1 && ref.book <= 66);
    assert.ok(ref.chapter >= 1 && ref.chapter <= BOOKS[ref.book - 1].chapters);
    assert.ok(ref.verse >= 1);
  }
});

test('같은 날에는 같은 구절, 다음 날에는 다음 구절', () => {
  const a = dailyVerse(new Date(2026, 11, 16, 1));
  const b = dailyVerse(new Date(2026, 11, 16, 23));
  const c = dailyVerse(new Date(2026, 11, 17, 1));
  assert.deepEqual(a, b);
  assert.equal((DAILY_VERSES.indexOf(a) + 1) % DAILY_VERSES.length, DAILY_VERSES.indexOf(c));
});

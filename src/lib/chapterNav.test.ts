/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chapterTitle, nextChapter, prevChapter, readTitle } from './chapterNav.ts';

test('다음 장: 책 안, 책 끝, 성경 끝', () => {
  assert.deepEqual(nextChapter({ book: 43, chapter: 3 }), { book: 43, chapter: 4 });
  assert.deepEqual(nextChapter({ book: 1, chapter: 50 }), { book: 2, chapter: 1 });
  assert.deepEqual(nextChapter({ book: 31, chapter: 1 }), { book: 32, chapter: 1 });
  assert.equal(nextChapter({ book: 66, chapter: 22 }), null);
});

test('이전 장: 책 안, 책 처음, 성경 처음', () => {
  assert.deepEqual(prevChapter({ book: 43, chapter: 3 }), { book: 43, chapter: 2 });
  assert.deepEqual(prevChapter({ book: 2, chapter: 1 }), { book: 1, chapter: 50 });
  assert.deepEqual(prevChapter({ book: 40, chapter: 1 }), { book: 39, chapter: 4 });
  assert.equal(prevChapter({ book: 1, chapter: 1 }), null);
});

test('장 제목: 시편은 편', () => {
  assert.equal(chapterTitle({ book: 43, chapter: 3 }), '요한복음 3장');
  assert.equal(chapterTitle({ book: 19, chapter: 23 }), '시편 23편');
});

test('읽은 말씀 줄 제목: 2절부터 절을 붙인다', () => {
  assert.equal(readTitle({ book: 43, chapter: 3, verse: 16 }), '요한복음 3장 16절');
  assert.equal(readTitle({ book: 43, chapter: 3, verse: 1 }), '요한복음 3장');
  assert.equal(readTitle({ book: 19, chapter: 23, verse: 4 }), '시편 23편 4절');
});

/// <reference types="node" />
// 말씀 카드 글자 크기 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cardFontSize } from './verseCard.ts';

test('짧은 절은 고른 크기 그대로, 긴 절은 줄이되 15보다 작아지지 않는다', () => {
  assert.equal(cardFontSize('normal', 'SAMPLE 짧은 글'), 21);
  assert.equal(cardFontSize('large', '가'.repeat(120)), 22);
  assert.equal(cardFontSize('normal', '가'.repeat(200)), 17);
  assert.equal(cardFontSize('small', '가'.repeat(400)), 15);
});

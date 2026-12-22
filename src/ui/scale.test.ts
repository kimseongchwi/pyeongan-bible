/// <reference types="node" />
// 글자 배율 규칙 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isLineSpacing, isReadStep, readMetrics, uiMetrics, verseNumberMetrics } from './scale.ts';

test('본문 6단계: 16/18/20/24/28/34, 기본 줄 간격 1.7', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => readMetrics(s as 1).fontSize), [16, 18, 20, 24, 28, 34]);
  assert.equal(readMetrics(2).lineHeight, 31);
  assert.equal(readMetrics(6).lineHeight, 58);
});

test('줄 간격: 보통 1.7 / 넓게 2.0 / 아주 넓게 2.3', () => {
  assert.equal(readMetrics(4, 'wide').lineHeight, 48);
  assert.equal(readMetrics(4, 'wider').lineHeight, 55);
});

test('메뉴·버튼 글자는 토큰 크기로 고정된다', () => {
  assert.equal(uiMetrics('ui-button').fontSize, 16);
  assert.equal(uiMetrics('ui-title').fontSize, 18);
});

test('절 번호는 본문을 따라 커진다', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => verseNumberMetrics(s as 1).fontSize), [12, 12, 12, 14, 17, 20]);
});

test('화면 글자는 13보다 작아지지 않는다', () => {
  assert.ok(uiMetrics('ui-caption').fontSize >= 13);
});

test('저장된 값 확인', () => {
  assert.ok(isReadStep(3));
  assert.ok(!isReadStep(0) && !isReadStep(7) && !isReadStep(2.5));
  assert.ok(isLineSpacing('wide') && !isLineSpacing('far'));
});

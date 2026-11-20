/// <reference types="node" />
// 글자 배율 규칙 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isLineSpacing, isReadStep, isUiScale, readMetrics, uiFactor, uiMetrics, verseNumberMetrics } from './scale.ts';

test('본문 6단계: 18/20/24/28/34/40, 기본 줄 간격 1.7', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => readMetrics(s as 1).fontSize), [18, 20, 24, 28, 34, 40]);
  assert.equal(readMetrics(3).lineHeight, 41);
  assert.equal(readMetrics(6).lineHeight, 68);
});

test('줄 간격: 보통 1.7 / 넓게 2.0 / 아주 넓게 2.3', () => {
  assert.equal(readMetrics(3, 'wide').lineHeight, 48);
  assert.equal(readMetrics(3, 'wider').lineHeight, 55);
});

test('메뉴·버튼 글자는 본문 단계와 따로 간다', () => {
  assert.equal(uiFactor('normal'), 1);
  assert.equal(uiFactor('large'), 1.15);
  assert.equal(uiFactor('xlarge'), 1.3);
  assert.equal(uiMetrics('ui-button', 'normal').fontSize, 20);
  assert.equal(uiMetrics('ui-button', 'xlarge').fontSize, 26);
});

test('절 번호는 본문을 따라 커진다', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => verseNumberMetrics(s as 1).fontSize), [14, 14, 14, 17, 20, 24]);
});

test('화면 글자는 18보다 작아지지 않는다', () => {
  for (const scale of ['normal', 'large', 'xlarge'] as const) assert.ok(uiMetrics('ui-body', scale).fontSize >= 18);
});

test('저장된 값 확인', () => {
  assert.ok(isReadStep(3));
  assert.ok(!isReadStep(0) && !isReadStep(7) && !isReadStep(2.5));
  assert.ok(isUiScale('large') && !isUiScale('huge'));
  assert.ok(isLineSpacing('wide') && !isLineSpacing('far'));
});

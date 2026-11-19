/// <reference types="node" />
// 글자 배율 규칙 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isReadStep, isUiScale, readMetrics, uiFactor, uiMetrics } from './scale.ts';

test('본문 6단계: 18/20/24/28/34/40, 줄 간격 1.7', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => readMetrics(s as 1).fontSize), [18, 20, 24, 28, 34, 40]);
  assert.equal(readMetrics(3).lineHeight, 41);
  assert.equal(readMetrics(6).lineHeight, 68);
});

test('화면 글자는 18보다 작아지지 않는다', () => {
  for (const scale of ['normal', 'large', 'xlarge'] as const) {
    for (const step of [1, 2, 3, 4, 5, 6] as const) assert.ok(uiMetrics('ui-body', scale, step).fontSize >= 18);
  }
});

test('본문을 키우면 메뉴·버튼 글자도 커진다(최대 1.3배)', () => {
  assert.equal(uiFactor('normal', 3), 1);
  assert.equal(uiFactor('normal', 4), 1.15);
  assert.equal(uiFactor('normal', 6), 1.3);
  assert.equal(uiFactor('xlarge', 6), 1.3);
  assert.equal(uiMetrics('ui-button', 'xlarge', 6).fontSize, 26);
});

test('저장된 값 확인', () => {
  assert.ok(isReadStep(3));
  assert.ok(!isReadStep(0) && !isReadStep(7) && !isReadStep(2.5));
  assert.ok(isUiScale('large'));
  assert.ok(!isUiScale('huge'));
});

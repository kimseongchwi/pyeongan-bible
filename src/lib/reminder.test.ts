/// <reference types="node" />
// 매일 알림 시각 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_REMINDER, formatReminder, parseReminder, stepReminder } from './reminder.ts';

test('기본은 오후 9시', () => {
  assert.equal(formatReminder(DEFAULT_REMINDER), '오후 9:00');
  assert.equal(parseReminder(null), DEFAULT_REMINDER);
  assert.equal(parseReminder('이상한 값'), DEFAULT_REMINDER);
});

test('시각을 글로', () => {
  assert.equal(formatReminder(6 * 60 + 30), '오전 6:30');
  assert.equal(formatReminder(12 * 60), '오후 12:00');
  assert.equal(formatReminder(0), '오전 12:00');
});

test('30분씩 옮기고 자정을 넘으면 돌아온다', () => {
  assert.equal(stepReminder(21 * 60, 1), 21 * 60 + 30);
  assert.equal(stepReminder(23 * 60 + 30, 1), 0);
  assert.equal(stepReminder(0, -1), 23 * 60 + 30);
});

test('저장한 값은 30분 단위로 맞춘다', () => {
  assert.equal(parseReminder('1270'), 21 * 60);
  assert.equal(parseReminder('390'), 390);
});

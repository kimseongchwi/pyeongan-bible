/// <reference types="node" />
// 매일 읽는 습관 계산 테스트. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayKey, monthCells, streakDays, todayTitle, weekOf } from './streak.ts';

const today = new Date(2026, 11, 16); // 2026-12-16 수요일

test('날짜 키와 제목', () => {
  assert.equal(dayKey(today), '2026-12-16');
  assert.equal(todayTitle(today), '12월 16일 수요일');
});

test('이어 읽은 날 수: 오늘까지 사흘', () => {
  assert.equal(streakDays(new Set(['2026-12-14', '2026-12-15', '2026-12-16']), today), 3);
});

test('오늘 아직 안 읽었어도 어제까지 이어졌으면 센다', () => {
  assert.equal(streakDays(new Set(['2026-12-14', '2026-12-15']), today), 2);
});

test('하루 건너뛰면 끊긴다', () => {
  assert.equal(streakDays(new Set(['2026-12-13', '2026-12-14', '2026-12-16']), today), 1);
  assert.equal(streakDays(new Set(['2026-12-13']), today), 0);
});

test('달을 넘겨도 이어 센다', () => {
  assert.equal(streakDays(new Set(['2026-11-30', '2026-12-01']), new Date(2026, 11, 1)), 2);
});

test('이번 주는 일요일부터 토요일까지', () => {
  const week = weekOf(new Set(['2026-12-14']), today);
  assert.deepEqual(week.map((d) => d.key), ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
  assert.deepEqual(week.map((d) => d.read), [false, true, false, false, false, false, false]);
  assert.equal(week[3].today, true);
  assert.deepEqual(week.map((d) => d.future), [false, false, false, false, true, true, true]);
});

test('달력: 2026년 12월은 화요일에 시작하고 31일까지', () => {
  const cells = monthCells(2026, 12);
  assert.deepEqual(cells.slice(0, 3), [null, null, 1]);
  assert.equal(cells.length, 33);
});

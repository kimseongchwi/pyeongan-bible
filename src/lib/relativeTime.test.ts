/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { relativeDay } from './relativeTime.ts';

const now = new Date(2026, 10, 19, 20, 0); // 2026-11-19 저녁(기기 시간대)

test('쉬운 날짜 표현', () => {
  assert.equal(relativeDay(new Date(2026, 10, 19, 7, 0).toISOString(), now), '오늘');
  assert.equal(relativeDay(new Date(2026, 10, 18, 23, 0).toISOString(), now), '어제');
  assert.equal(relativeDay(new Date(2026, 10, 16, 9, 0).toISOString(), now), '3일 전');
  assert.equal(relativeDay(new Date(2026, 10, 2, 9, 0).toISOString(), now), '11월 2일');
  assert.equal(relativeDay(new Date(2025, 0, 5, 9, 0).toISOString(), now), '2025년 1월 5일');
});

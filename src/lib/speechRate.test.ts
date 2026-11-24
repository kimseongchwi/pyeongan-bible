/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clampRate, DEFAULT_RATE, formatRate, MAX_RATE, MIN_RATE, parseRate, stepRate } from './speechRate.ts';

test('기본 빠르기는 휴대폰 기본 1.0', () => {
  assert.equal(DEFAULT_RATE, 1.0);
});

test('0.1씩 올리고 내려도 어긋나지 않는다', () => {
  let r = 0.5;
  for (let i = 0; i < 3; i++) r = stepRate(r, 1);
  assert.equal(r, 0.8);
  assert.equal(stepRate(0.3 + 0.0000001, 1), 0.5);
  let up = 1.0;
  for (let i = 0; i < 7; i++) up = stepRate(up, 1);
  assert.equal(up, 1.7);
  for (let i = 0; i < 7; i++) up = stepRate(up, -1);
  assert.equal(up, 1.0);
});

test('범위(0.5~2.0) 밖으로 나가지 않는다', () => {
  assert.equal(stepRate(MAX_RATE, 1), MAX_RATE);
  assert.equal(stepRate(MIN_RATE, -1), MIN_RATE);
  assert.equal(clampRate(9), MAX_RATE);
  assert.equal(clampRate(-1), MIN_RATE);
});

test('저장한 글에서 읽기: 없거나 이상하면 기본값', () => {
  assert.equal(parseRate(null), 1.0);
  assert.equal(parseRate(''), 1.0);
  assert.equal(parseRate('abc'), 1.0);
  assert.equal(parseRate('1.3'), 1.3);
  assert.equal(parseRate('1'), 1.0);
  assert.equal(parseRate('1.26'), 1.3);
  assert.equal(parseRate('5'), MAX_RATE);
});

test('화면 글은 소수 첫째 자리까지', () => {
  assert.equal(formatRate(1), '1.0');
  assert.equal(formatRate(0.8), '0.8');
  assert.equal(formatRate(2), '2.0');
});

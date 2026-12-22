/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayRange, planChapters, planInfo, planProgress, portionTitle, PLANS } from './readingPlan.ts';

const read = (...keys: string[]) => new Set(keys);

test('계획의 장 수: 성경 1,189장, 구약 929장, 신약 260장', () => {
  assert.deepEqual(PLANS.map((p) => planChapters(p).length), [1189, 929, 260]);
});

test('예전 계획(시편·잠언)도 이어서 볼 수 있다', () => {
  assert.equal(planChapters(planInfo('pspr-2m')!).length, 181);
});

test('하루 분량은 고르게 나뉘고 빠지는 장이 없다', () => {
  for (const p of PLANS) {
    const total = planChapters(p).length;
    let sum = 0;
    for (let d = 0; d < p.days; d++) {
      const [a, b] = dayRange(total, p.days, d);
      sum += b - a;
      assert.ok(b - a >= 1);
    }
    assert.equal(sum, total);
  }
  const bible = planInfo('bible-1y')!;
  assert.deepEqual(dayRange(1189, bible.days, 0), [0, 3]);
});

test('처음 시작하면 오늘 분량은 창세기 1~3장', () => {
  const p = planProgress(planInfo('bible-1y')!, read());
  assert.equal(portionTitle(p.today), '창세기 1~3장');
  assert.deepEqual([p.done, p.next, p.total], [0, 0, 1189]);
});

test('밀린 분량이 쌓이지 않는다: 안 읽은 첫 장이 속한 날이 오늘', () => {
  const p = planProgress(planInfo('bible-1y')!, read('1:1', '1:2', '1:3', '1:4'));
  assert.equal(p.next, 4);
  assert.equal(portionTitle(p.today), '창세기 5~6장');
});

test('건너뛰어 읽은 장은 오늘 분량에서 빠진다', () => {
  const p = planProgress(planInfo('pspr-2m')!, read('19:2'));
  assert.equal(p.done, 1);
  assert.equal(portionTitle(p.today), '시편 1~3편');
  assert.deepEqual(p.today.map((c) => c.chapter), [1, 3]);
});

test('다 읽으면 오늘 분량이 없다', () => {
  const plan = planInfo('pspr-2m')!;
  const all = read(...planChapters(plan).map((c) => `${c.book}:${c.chapter}`));
  const p = planProgress(plan, all);
  assert.deepEqual([p.done, p.today.length], [181, 0]);
});

test('책이 바뀌는 분량 이름', () => {
  assert.equal(portionTitle([{ book: 19, chapter: 150 }, { book: 20, chapter: 1 }]), '시편 150편 ~ 잠언 1장');
});

test('오늘 분량 전체에는 이미 읽은 장도 든다', () => {
  const plan = PLANS[0];
  const p = planProgress(plan, new Set(['1:1']));
  assert.ok(p.todayAll.length >= p.today.length);
  assert.deepEqual(p.todayAll[0], { book: 1, chapter: 1 });
});

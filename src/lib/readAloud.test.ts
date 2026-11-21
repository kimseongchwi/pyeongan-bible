/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextSleep, nextSpeakable, sleepLabel, speakableText } from './readAloud.ts';

// 본문 자리는 SAMPLE 글이다(실제 성경 문구 아님).
const v = (text: string, omitted = 0, title: string | null = null) => ({ text, omitted, title });

test('읽을 글: 표제를 먼저, (없음) 절은 읽지 않는다', () => {
  assert.equal(speakableText(v('SAMPLE 본문')), 'SAMPLE 본문');
  assert.equal(speakableText(v('SAMPLE 본문', 0, 'SAMPLE 표제')), 'SAMPLE 표제. SAMPLE 본문');
  assert.equal(speakableText(v('', 1)), null);
});

test('다음에 읽을 절: (없음) 절을 건너뛰고, 끝이면 -1', () => {
  const verses = [v('가'), v('', 1), v('다')];
  assert.equal(nextSpeakable(verses, 0), 0);
  assert.equal(nextSpeakable(verses, 1), 2);
  assert.equal(nextSpeakable(verses, 3), -1);
});

test('취침 타이머: 끄기 → 15 → 30 → 60 → 끄기, 남은 시간 표시', () => {
  assert.deepEqual([nextSleep(0), nextSleep(15), nextSleep(30), nextSleep(60)], [15, 30, 60, 0]);
  assert.equal(sleepLabel(null, 0), '꺼짐');
  assert.equal(sleepLabel(23 * 60_000 - 5_000, 0), '23분 남음');
  assert.equal(sleepLabel(30_000, 0), '곧 멈춰요');
});

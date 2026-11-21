/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextSpeakable, speakableText, withPauses } from './readAloud.ts';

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

test('읽을 때만 쉼표: 마디 끝 낱말 뒤에만, 절 끝·문장부호 뒤에는 넣지 않는다', () => {
  // SAMPLE 글(실제 성경 문구 아님)
  assert.equal(withPauses('SAMPLE이 가로되 SAMPLE을 하니라'), 'SAMPLE이 가로되, SAMPLE을 하니라');
  assert.equal(withPauses('SAMPLE을 보시매 SAMPLE이니라 SAMPLE'), 'SAMPLE을 보시매, SAMPLE이니라, SAMPLE');
  assert.equal(withPauses('SAMPLE을 위하여 SAMPLE하고 SAMPLE'), 'SAMPLE을 위하여 SAMPLE하고 SAMPLE');
  assert.equal(withPauses('SAMPLE이 가로되, SAMPLE'), 'SAMPLE이 가로되, SAMPLE');
  assert.equal(withPauses('SAMPLE 열매 SAMPLE'), 'SAMPLE 열매 SAMPLE');
});

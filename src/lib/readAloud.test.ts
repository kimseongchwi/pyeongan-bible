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
  // 문장 끝말: 다음 낱말이 옮기는 말(하시니·하고·한즉)이면 쉬지 않는다
  assert.equal(withPauses('SAMPLE하더라 SAMPLE이'), 'SAMPLE하더라, SAMPLE이');
  assert.equal(withPauses('SAMPLE하라 하시니라'), 'SAMPLE하라 하시니라');
  assert.equal(withPauses('SAMPLE이뇨 한즉 SAMPLE'), 'SAMPLE이뇨 한즉 SAMPLE');
  assert.equal(withPauses('SAMPLE더라 하나님이'), 'SAMPLE더라, 하나님이');
});

test('사람 이름(~냐)과 "사대"에는 쉼표를 넣지 않는다', () => {
  assert.equal(withPauses('SAMPLE 스가냐 SAMPLE'), 'SAMPLE 스가냐 SAMPLE');
  assert.equal(withPauses('SAMPLE 사대 SAMPLE'), 'SAMPLE 사대 SAMPLE');
  assert.equal(withPauses('SAMPLE이 가라사대 SAMPLE'), 'SAMPLE이 가라사대, SAMPLE');
});

// 긴 숨 나누기(2026-12-22). 성경 문구 대신 SAMPLE 낱말로 길이만 맞춘다.
const filler = (n: number) => Array.from({ length: n }, () => 'SAMPLE을').join(' ');

test('짧은 곳은 약한 마디 끝이 있어도 나누지 않는다', () => {
  assert.equal(withPauses('SAMPLE을 SAMPLE하고 SAMPLE을 SAMPLE'), 'SAMPLE을 SAMPLE하고 SAMPLE을 SAMPLE');
});

test('쉼표 없이 길게 이어지면 가운데에 가까운 약한 마디 끝에서 한 번 쉰다', () => {
  const text = `${filler(3)} SAMPLE하고 ${filler(3)}`;
  assert.equal(withPauses(text), `${filler(3)} SAMPLE하고, ${filler(3)}`);
  // 약한 마디 끝이 없으면 그대로 둔다.
  assert.equal(withPauses(filler(8)), filler(8));
});

test('긴 숨 나누기: 꾸미는 말 앞, 옮기는 말 앞, 한두 글자 낱말이 붙는 ~하여는 나누지 않는다', () => {
  assert.equal(withPauses(`${filler(3)} SAMPLE하고 SAMPLE한 ${filler(3)}`), `${filler(3)} SAMPLE하고 SAMPLE한 ${filler(3)}`);
  assert.equal(withPauses(`${filler(3)} SAMPLE이라 하고 ${filler(3)}`).includes('이라,'), false);
  assert.equal(withPauses(`${filler(3)} SAMPLE하여 낼 ${filler(3)}`), `${filler(3)} SAMPLE하여 낼 ${filler(3)}`);
  assert.equal(withPauses(`${filler(3)} SAMPLE하여 SAMPLE을 ${filler(2)}`), `${filler(3)} SAMPLE하여, SAMPLE을 ${filler(2)}`);
});

test('"때에"·"후에" 뒤에서 쉬고, 괄호로 덧붙인 말 앞뒤에서 쉰다', () => {
  assert.equal(withPauses(`${filler(3)} SAMPLE할 때에 ${filler(3)}`), `${filler(3)} SAMPLE할 때에, ${filler(3)}`);
  assert.equal(withPauses('SAMPLE을 (SAMPLE은 SAMPLE) SAMPLE'), 'SAMPLE을, (SAMPLE은 SAMPLE), SAMPLE');
  assert.equal(withPauses('SAMPLE을 SAMPLE더라(SAMPLE은 SAMPLE)'), 'SAMPLE을 SAMPLE더라,(SAMPLE은 SAMPLE)');
});

test('글자와 낱말은 바꾸지 않는다: 쉼표만 빼면 원래 글과 같다', () => {
  const text = `${filler(2)} SAMPLE하매 ${filler(4)} SAMPLE하고 ${filler(4)} SAMPLE더라(SAMPLE) ${filler(2)}`;
  assert.equal(withPauses(text).replace(/,/g, ''), text);
});

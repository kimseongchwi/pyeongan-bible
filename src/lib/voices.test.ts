/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_VOICE, resolveVoice, voiceChoices } from './voices.ts';

const google = ['ko-kr-x-ism-local', 'ko-kr-x-ism-network', 'ko-kr-x-kob-local', 'ko-kr-x-koc-local', 'ko-kr-x-koc-network', 'ko-kr-x-kod-network'];

test('Google 목소리는 이름으로 묶고(은혜 ism은 뺀다), 맨 끝은 휴대폰 설정 목소리', () => {
  assert.deepEqual(
    voiceChoices(google).map((c) => c.name),
    ['기본 목소리', '목소리 2', '목소리 3', '휴대폰 설정 목소리'],
  );
});

test('이름을 붙이지 않은 목소리는 보이지 않고 휴대폰 설정 목소리만', () => {
  assert.deepEqual(voiceChoices(['samsung-ko-1', 'samsung-ko-2']).map((c) => c.name), ['휴대폰 설정 목소리']);
});

test('고른 목소리: 휴대폰 안에서 읽는 local을 먼저, 없으면 network', () => {
  assert.equal(resolveVoice(DEFAULT_VOICE, google), 'ko-kr-x-koc-local');
  assert.equal(resolveVoice('kod', google), 'ko-kr-x-kod-network');
  assert.equal(resolveVoice('koc', ['samsung-ko-1']), undefined);
  assert.equal(resolveVoice('', google), undefined);
  assert.equal(resolveVoice('ism', google), undefined);
  assert.equal(resolveVoice('samsung-ko-1', ['samsung-ko-1']), undefined);
});

/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shareText, verseRef } from './verseText.ts';

test('절 위치: 합친 절은 번호를 그대로 쓴다', () => {
  assert.equal(verseRef(43, 3, '16'), '요한복음 3:16');
  assert.equal(verseRef(45, 9, '1-2'), '로마서 9:1-2');
});

test('보내기 글: 본문은 그대로, 끝에 위치와 번역본', () => {
  const text = 'SAMPLE 본문 자리 (실제 성경 문구 아님)';
  assert.equal(shareText(19, 23, '1', text), `${text}\n(시편 23:1, 개역한글판)`);
});

/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { splitByTerms } from './highlight.ts';

test('찾은 낱말만 따로 나눈다', () => {
  assert.deepEqual(splitByTerms('사랑은 오래 참고 사랑은', ['사랑']), [
    { part: '사랑', hit: true },
    { part: '은 오래 참고 ', hit: false },
    { part: '사랑', hit: true },
    { part: '은', hit: false },
  ]);
});

test('여러 낱말, 없는 낱말', () => {
  assert.deepEqual(splitByTerms('하나님이 세상을', ['세상', '하나님']), [
    { part: '하나님', hit: true },
    { part: '이 ', hit: false },
    { part: '세상', hit: true },
    { part: '을', hit: false },
  ]);
  assert.deepEqual(splitByTerms('태초에', ['없는말']), [{ part: '태초에', hit: false }]);
});

test('대소문자를 가리지 않고 찾아도 조각은 원래 글자 그대로다', () => {
  assert.deepEqual(splitByTerms('SAMPLE Amen 글', ['amen'], true), [
    { part: 'SAMPLE ', hit: false },
    { part: 'Amen', hit: true },
    { part: ' 글', hit: false },
  ]);
  assert.deepEqual(splitByTerms('SAMPLE Amen 글', ['amen']), [{ part: 'SAMPLE Amen 글', hit: false }]);
});

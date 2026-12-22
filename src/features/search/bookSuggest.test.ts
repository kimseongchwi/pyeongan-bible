import assert from 'node:assert/strict';
import { test } from 'node:test';

import { suggestBooks } from './bookSuggest.ts';

const names = (input: string) => suggestBooks(input).map((s) => s.name);

test('"요한"은 요한으로 시작하는 다섯 권', () => {
  assert.deepEqual(names('요한'), ['요한복음', '요한일서', '요한이서', '요한삼서', '요한계시록']);
});

test('약칭이 똑같은 책이 맨 앞', () => {
  assert.equal(names('요')[0], '요한복음');
  assert.equal(names('계')[0], '요한계시록');
});

test('하나만 맞으면 한 줄', () => {
  assert.deepEqual(names('창세'), ['창세기']);
});

test('이름 가운데 든 글자는 두 글자부터', () => {
  assert.deepEqual(names('복음'), ['마태복음', '마가복음', '누가복음', '요한복음']);
  assert.ok(!names('음').includes('마태복음'));
});

test('책 이름이 아닌 낱말과 빈 글은 아무것도 없다', () => {
  assert.deepEqual(names('사랑'), []);
  assert.deepEqual(names('평안'), []);
  assert.deepEqual(names('  '), []);
  assert.deepEqual(names('요3:16'), []);
});

test('갈래와 장 수를 함께 준다', () => {
  assert.deepEqual(suggestBooks('창세')[0], { book: 1, name: '창세기', abbr: '창', chapters: 50, group: '구약 · 모세오경' });
  assert.equal(suggestBooks('계시록')[0].group, '신약 · 예언서');
});

test('여섯 권까지만', () => {
  assert.ok(suggestBooks('사').length <= 6);
});

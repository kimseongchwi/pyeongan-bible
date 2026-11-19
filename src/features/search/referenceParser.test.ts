/// <reference types="node" />
// 장절 입력 해석기 테스트. 실행: npm test (Node 내장 테스트 도구)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BOOKS } from '../../lib/books.ts';
import { parseNumber, parseReference, type ParseError, type Reference } from './referenceParser.ts';

const bookNo = (abbr: string) => BOOKS.findIndex((b) => b.abbr === abbr) + 1;

type Case = [input: string, expected: Reference | ParseError];
const cases: Case[] = [];

// 1. 대표 구절 20개 × 같은 뜻의 여러 입력 꼴
const REFS: [abbr: string, chapter: number, verse: number][] = [
  ['창', 1, 1], ['출', 20, 3], ['레', 19, 18], ['신', 6, 5], ['수', 1, 9], ['룻', 1, 16], ['삼상', 16, 7], ['왕상', 3, 9],
  ['욥', 23, 10], ['시', 23, 1], ['잠', 3, 5], ['사', 40, 31], ['렘', 29, 11], ['마', 5, 3], ['요', 3, 16], ['행', 1, 8],
  ['롬', 8, 28], ['고전', 13, 4], ['빌', 4, 13], ['계', 21, 4],
];
for (const [abbr, chapter, verse] of REFS) {
  const name = BOOKS[bookNo(abbr) - 1].name;
  const ref: Reference = { book: bookNo(abbr), chapter, verse };
  cases.push(
    [`${abbr}${chapter}:${verse}`, ref],
    [`${abbr} ${chapter}:${verse}`, ref],
    [`${abbr}${chapter}.${verse}`, ref],
    [`${name} ${chapter}:${verse}`, ref],
    [`${name} ${chapter}장 ${verse}절`, ref],
    [`${name}${chapter}장${verse}절`, ref],
    [`${name} ${chapter} ${verse}`, ref],
    [`${abbr}${chapter}`, { book: bookNo(abbr), chapter }],
    [`${name} ${chapter}장`, { book: bookNo(abbr), chapter }],
  );
}

// 2. 범위, 띄어쓰기, 전각 문자
cases.push(
  ['요3:16-18', { book: 43, chapter: 3, verse: 16, verseEnd: 18 }],
  ['요한복음 3장 16절-18절', { book: 43, chapter: 3, verse: 16, verseEnd: 18 }],
  ['요한복음 3장 16절부터 18절까지', { book: 43, chapter: 3, verse: 16, verseEnd: 18 }],
  ['창 1:1~3', { book: 1, chapter: 1, verse: 1, verseEnd: 3 }],
  ['창 1:1–3', { book: 1, chapter: 1, verse: 1, verseEnd: 3 }],
  ['요 3:16-16', { book: 43, chapter: 3, verse: 16 }],
  ['  요한복음   3 : 16  ', { book: 43, chapter: 3, verse: 16 }],
  ['요한 복음 3장', { book: 43, chapter: 3 }],
  ['고린도 전서 13장 4절', { book: 46, chapter: 13, verse: 4 }],
  ['요３：１６', { book: 43, chapter: 3, verse: 16 }],
  ['요3:', { book: 43, chapter: 3 }],
  ['요한복음 3장:16', { book: 43, chapter: 3, verse: 16 }],
  ['롬8,28', { book: 45, chapter: 8, verse: 28 }],
);

// 3. 시편의 "편"
cases.push(
  ['시편 23편', { book: 19, chapter: 23 }],
  ['시편 23편 1절', { book: 19, chapter: 23, verse: 1 }],
  ['시23편', { book: 19, chapter: 23 }],
  ['시편 119:176', { book: 19, chapter: 119, verse: 176 }],
  ['시 150', { book: 19, chapter: 150 }],
);

// 4. 한글 숫자(말로 입력할 때)
cases.push(
  ['요한복음 삼장 십육절', { book: 43, chapter: 3, verse: 16 }],
  ['요 삼장', { book: 43, chapter: 3 }],
  ['요삼장', { book: 43, chapter: 3 }],
  ['시편 이십삼편', { book: 19, chapter: 23 }],
  ['시편 백십구편 백칠십육절', { book: 19, chapter: 119, verse: 176 }],
  ['창세기 일장 일절', { book: 1, chapter: 1, verse: 1 }],
  ['로마서 팔장 이십팔절', { book: 45, chapter: 8, verse: 28 }],
  ['고린도전서 십삼장 사절', { book: 46, chapter: 13, verse: 4 }],
  ['시편 백오십편', { book: 19, chapter: 150 }],
  ['요한계시록 이십일장', { book: 66, chapter: 21 }],
);

// 5. 책 이름만, 다른 이름
cases.push(
  ['창세기', { book: 1 }],
  ['요한계시록', { book: 66 }],
  ['계시록 22장', { book: 66, chapter: 22 }],
  ['아가서 2장', { book: 22, chapter: 2 }],
  ['애가 3:22', { book: 25, chapter: 3, verse: 22 }],
  ['마태 5:3', { book: 40, chapter: 5, verse: 3 }],
  ['행전 2장', { book: 44, chapter: 2 }],
  ['요한 3:16', { book: 43, chapter: 3, verse: 16 }],
  ['살전 5:16', { book: 52, chapter: 5, verse: 16 }],
  ['딤후 3:16', { book: 55, chapter: 3, verse: 16 }],
  ['벧전 5:7', { book: 60, chapter: 5, verse: 7 }],
  ['대하 7:14', { book: 14, chapter: 7, verse: 14 }],
);

// 6. 요한서신과 "요"가 겹치는 경우
cases.push(
  ['요일 4:8', { book: 62, chapter: 4, verse: 8 }],
  ['요한일서 4장 8절', { book: 62, chapter: 4, verse: 8 }],
  ['요한1서 4:8', { book: 62, chapter: 4, verse: 8 }],
  ['요1 4:8', { book: 62, chapter: 4, verse: 8 }],
  ['요이 1:6', { book: 63, chapter: 1, verse: 6 }],
  ['요한이서 6절', { book: 63, chapter: 1, verse: 6 }],
  ['요삼 1:2', { book: 64, chapter: 1, verse: 2 }],
  ['요삼 2', { book: 64, chapter: 1, verse: 2 }],
  ['요한3서 1:2', { book: 64, chapter: 1, verse: 2 }],
  ['요3:16', { book: 43, chapter: 3, verse: 16 }],
  ['요 3 16', { book: 43, chapter: 3, verse: 16 }],
);

// 7. 장이 하나뿐인 책: 숫자 하나는 절
cases.push(
  ['유 5', { book: 65, chapter: 1, verse: 5 }],
  ['유다서 24-25절', { book: 65, chapter: 1, verse: 24, verseEnd: 25 }],
  ['몬 1:10', { book: 57, chapter: 1, verse: 10 }],
  ['빌레몬서 10절', { book: 57, chapter: 1, verse: 10 }],
  ['옵 1장', { book: 31, chapter: 1 }],
);

// 8. 잘못된 입력
cases.push(
  ['', 'empty'],
  ['   ', 'empty'],
  ['abc', 'unknown-book'],
  ['하나님', 'unknown-book'],
  ['3:16', 'unknown-book'],
  ['요 22:1', 'chapter-out-of-range'],
  ['창 51', 'chapter-out-of-range'],
  ['시편 151편', 'chapter-out-of-range'],
  ['요 0:1', 'chapter-out-of-range'],
  ['요 3:0', 'verse-out-of-range'],
  ['시 119:177', 'verse-out-of-range'],
  ['요 3:18-16', 'verse-out-of-range'],
  ['요한복음 삼장 일일절', 'bad-format'],
  ['요 3:16:2', 'bad-format'],
  ['요한복음 말씀', 'bad-format'],
  ['로마서 팔장 이십팔', { book: 45, chapter: 8, verse: 28 }],
);

test('테스트 문장이 200개 이상이다', () => {
  assert.ok(cases.length >= 200, `${cases.length}개`);
});

for (const [input, expected] of cases) {
  test(`"${input}"`, () => {
    const result = parseReference(input);
    if (typeof expected === 'string') assert.deepEqual(result, { ok: false, error: expected });
    else assert.deepEqual(result, { ok: true, ref: expected });
  });
}

test('한글 숫자 읽기', () => {
  assert.equal(parseNumber('십'), 10);
  assert.equal(parseNumber('십육'), 16);
  assert.equal(parseNumber('이십삼'), 23);
  assert.equal(parseNumber('백오십'), 150);
  assert.equal(parseNumber('백칠십육'), 176);
  assert.equal(parseNumber('일일'), NaN);
});

/**
 * 장절 입력 해석기: "요3:16", "요한복음 3장 16절", "시편 23편", "요 삼장 십육절" 같은 입력을 책·장·절로 바꾼다.
 * 절이 실제로 있는지는 여기서 보지 않는다(데이터 계층이 확인한다). 장 번호는 책의 장 수 안인지 본다.
 */
import { BOOKS } from '../../lib/books.ts';

export type Reference = {
  /** 책 번호 1~66 */
  book: number;
  chapter?: number;
  verse?: number;
  /** 범위의 끝 절(예: 3:16-18의 18) */
  verseEnd?: number;
};

export type ParseError = 'empty' | 'unknown-book' | 'bad-format' | 'chapter-out-of-range' | 'verse-out-of-range';

export type ParseResult = { ok: true; ref: Reference } | { ok: false; error: ParseError };

/** 화면에 보여 줄 오류 문구 */
export const PARSE_ERROR_MESSAGES: Record<ParseError, string> = {
  empty: '찾을 곳을 입력해 주세요.',
  'unknown-book': '어느 책인지 알 수 없어요. 예: 요3:16, 요한복음 3장 16절',
  'bad-format': '장과 절을 알 수 없어요. 예: 요3:16, 요한복음 3장 16절',
  'chapter-out-of-range': '그 책에는 그 장이 없어요.',
  'verse-out-of-range': '절 번호를 다시 확인해 주세요.',
};

/** 가장 긴 절은 시편 119편 176절이다. */
const MAX_VERSE = 176;

const NUM = '(\\d+|[일이삼사오육륙칠팔구십백]+)';
const SEP = '(?:장|편)?[:.,]|장|편';
// 3, 3장, 3:16, 3장16절, 3:16-18, 3장16절-18절
const CHAPTER_VERSE = new RegExp(`^${NUM}(?:(?:${SEP})${NUM}절?(?:[-~]${NUM}절?)?)?(?:장|편)?$`);
// 장이 하나뿐인 책: 5, 5절, 5-7절
const VERSE_ONLY = new RegExp(`^${NUM}절?(?:[-~]${NUM}절?)?$`);

/** 책 이름·약칭·다른 이름 → 책 번호. 긴 이름부터 맞춰 본다("요삼"이 "요"보다 먼저). */
const ALIASES: [string, number][] = BOOKS.flatMap((b, i) =>
  [b.name, b.abbr, ...(b.aliases ?? [])].map((alias): [string, number] => [alias, i + 1]),
).sort((a, b) => b[0].length - a[0].length);

const DIGITS: Record<string, number> = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };

/** "16", "십육", "백오십" → 숫자. 읽을 수 없으면 NaN. */
export function parseNumber(text: string): number {
  if (/^\d+$/.test(text)) return Number(text);
  let total = 0;
  let digit = 0;
  for (const ch of text) {
    if (ch === '백' || ch === '십') {
      total += (digit || 1) * (ch === '백' ? 100 : 10);
      digit = 0;
    } else if (ch in DIGITS && digit === 0) {
      digit = DIGITS[ch];
    } else {
      return NaN;
    }
  }
  return total + digit;
}

function normalize(input: string): string {
  let text = input.normalize('NFKC').replace(/[–—〜]/g, '-').replace(/부터/g, '-').replace(/까지/g, '').trim();
  // "요 3 16"처럼 구분 기호 없이 띄어 쓴 두 숫자는 장:절로 본다. "요1 4:8"처럼 구분 기호가 있으면 그대로 둔다.
  // 책 이름("시편")에 든 글자는 구분 기호로 보지 않도록 첫 숫자 뒤만 본다.
  const afterNumber = text.slice(Math.max(0, text.search(/\d/)));
  if (/\d/.test(text) && !/[:.,장편절]/.test(afterNumber)) text = text.replace(/(\d)\s+(\d)/g, '$1:$2');
  return text.replace(/\s+/g, '').replace(/:$/, '');
}

function readRest(book: number, rest: string): ParseResult {
  const chapters = BOOKS[book - 1].chapters;
  if (rest === '') return { ok: true, ref: { book } };

  let chapter: number;
  let verse: number | undefined;
  let verseEnd: number | undefined;

  const cv = rest.match(CHAPTER_VERSE);
  const vo = chapters === 1 ? rest.match(VERSE_ONLY) : null;
  if (vo && !/[:.,장편]/.test(rest)) {
    // 장이 하나뿐인 책에서 숫자 하나는 절이다(유 5 → 유다서 1:5).
    chapter = 1;
    verse = parseNumber(vo[1]);
    verseEnd = vo[2] === undefined ? undefined : parseNumber(vo[2]);
  } else if (cv) {
    chapter = parseNumber(cv[1]);
    verse = cv[2] === undefined ? undefined : parseNumber(cv[2]);
    verseEnd = cv[3] === undefined ? undefined : parseNumber(cv[3]);
  } else {
    return { ok: false, error: 'bad-format' };
  }

  // "일일"처럼 읽을 수 없는 한글 숫자
  if ([chapter, verse, verseEnd].some((n) => n !== undefined && Number.isNaN(n))) return { ok: false, error: 'bad-format' };
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > chapters) return { ok: false, error: 'chapter-out-of-range' };
  if (verse !== undefined && (!Number.isInteger(verse) || verse < 1 || verse > MAX_VERSE)) return { ok: false, error: 'verse-out-of-range' };
  if (verseEnd !== undefined && (!Number.isInteger(verseEnd) || verse === undefined || verseEnd < verse || verseEnd > MAX_VERSE)) {
    return { ok: false, error: 'verse-out-of-range' };
  }

  const ref: Reference = { book, chapter };
  if (verse !== undefined) ref.verse = verse;
  if (verseEnd !== undefined && verseEnd !== verse) ref.verseEnd = verseEnd;
  return { ok: true, ref };
}

export function parseReference(input: string): ParseResult {
  const text = normalize(input);
  if (text === '') return { ok: false, error: 'empty' };

  let firstError: ParseResult | null = null;
  for (const [alias, book] of ALIASES) {
    if (!text.startsWith(alias)) continue;
    const result = readRest(book, text.slice(alias.length));
    if (result.ok) return result;
    // "요삼장"처럼 긴 이름으로는 안 되고 짧은 이름("요" + "삼장")으로 되는 경우가 있어 계속 본다.
    firstError ??= result;
  }
  return firstError ?? { ok: false, error: 'unknown-book' };
}

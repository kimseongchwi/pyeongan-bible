/** 듣기(TTS) 규칙. 화면·음성 모듈과 상관없는 순수 함수만 둔다. */

type SpeakableVerse = { text: string; title: string | null; omitted: number };

/** 읽을 글: 시편 표제가 있으면 표제를 먼저 읽는다. '(없음)'인 절은 읽지 않는다. 본문 글자는 바꾸지 않는다. */
export function speakableText(v: SpeakableVerse): string | null {
  if (v.omitted) return null;
  return v.title ? `${v.title}. ${v.text}` : v.text;
}

/** from부터 읽을 수 있는 첫 절의 위치. 없으면 -1(장 끝). */
export function nextSpeakable(verses: SpeakableVerse[], from: number): number {
  for (let i = Math.max(0, from); i < verses.length; i++) if (!verses[i].omitted) return i;
  return -1;
}

/**
 * 읽을 때만 마디 끝에 쉼표를 넣어 음성이 잠깐 쉬게 한다(2026-11-21). 화면의 본문은 바꾸지 않는다(듣기로만 쓴다).
 * - 낱말·글자는 바꾸지 않고, 낱말 뒤에 ","만 붙인다. 절 끝 낱말과 이미 문장부호가 있는 낱말은 그대로 둔다.
 * - 고른 끝말: 개역한글 전체에서 낱말 끝 빈도를 세어(bible.db, 2026-11-21) 마디가 끝나는 말만 골랐다.
 *   "하여(8,346회)·하고(3,089회)"처럼 너무 흔해 뚝뚝 끊길 말은 넣지 않았다.
 */
const PAUSE_ENDINGS = [
  // 말을 옮길 때: 가로되·이르되·하되·하시되
  '로되', '르되', '하되', '시되', '라사대',
  // ~하매·~하니·~더니·~거늘 같은 이어지는 마디
  '하매', '시매', '되매', '으매', '오매', '가매', '거늘', '더니', '하니', '시니', '되니', '으니', '이니', '나니', '리니', '하사', '시사', '므로', '거든', '지라',
  // 늘어놓기
  '이요', '니요', '하며', '시며', '으며', '거니와', '지라도', '찌라도',
];

/**
 * 절 안에서 문장이 끝나는 말(~더라·~니라·~하라·~나이다·~느냐 …). 2026-11-21 창 3:1 "간교하더라 뱀이"가 붙어 들려 더했다.
 * "~냐"는 사람 이름(스가냐)이 걸리지 않게 느냐·이냐처럼 앞 글자까지 본다. "사대"도 "가라사대"만(삼 사대 제외).
 * 다음 낱말이 "하시니·하고·한즉"처럼 앞말을 옮기는 말이면 쉬지 않는다("번성하라 하시니라"는 한 덩어리로 읽는다).
 */
const END_ENDINGS = ['니라', '도다', '로다', '리라', '심이라', '더라', '노라', '이다', '소서', '하라', '리요', '뇨', '느냐', '이냐', '하냐', '시냐', '으냐', '더냐', '이까'];
const QUOTING = /^(하[시였고며매니느는더여셨리라기]|한즉|한지라|한대|함이)/;

/**
 * 긴 숨 나누기(2026-12-22). 위 규칙을 다 쓴 뒤에도 쉼표 없이 LONG_RUN자 넘게 이어지는 곳이 11,000곳쯤 있었다(bible.db, 2026-12-22).
 * 그런 곳에서만, 가운데에 가장 가까운 "약한 마디 끝"에 쉼표를 하나 넣고 양쪽을 다시 본다. 짧은 곳은 건드리지 않아 뚝뚝 끊기지 않는다.
 * - 약한 마디 끝: ~고(하고·드리고·만들고), ~으나, ~는데, ~다가, ~하면, ~이라, "때에"·"후에"(먼저 고른다), ~하여·~가서·~와서·~어서(그다음).
 * - "부정하고 가증한"처럼 ~고 뒤에 꾸미는 말이 오면 나누지 않는다.
 * - "인도하여 낼"처럼 뒤에 한두 글자 낱말이 붙는 ~하여·~어서는 한 덩어리라 나누지 않는다. "그리고"와 옮기는 말 앞("~이라 하고")도 나누지 않는다.
 */
const LONG_RUN = 40;
/** 나눈 뒤 한쪽이 이보다 짧으면 나누지 않는다. */
const MIN_PIECE = 12;
const WEAK_FIRST = ['고', '으나', '는데', '다가', '하면', '으면', '시면', '이라', '니와'];
/** 낱말 그대로 마디 끝이 되는 말("낼 때에 광야에서") */
const WEAK_WORDS = new Set(['때에', '때에는', '후에', '후에는']);
/** "부정하고 가증한"처럼 ~고 뒤에 꾸미는 말이 오면 한 덩어리다. */
const MODIFIER = /[한운은된인]$/;
const WEAK_SECOND = ['하여', '가서', '와서', '어서', '아서', '려고', '이며'];
const NOT_A_BREAK = new Set(['그리고', '그러나', '그런데', '이라']);

function splitLongRun(words: string[]): string[] {
  const length = words.join(' ').length;
  if (length <= LONG_RUN || words.length < 4) return words;
  const middle = length / 2;
  let best = -1;
  let bestScore = Infinity;
  let at = 0;
  for (let i = 0; i < words.length - 1; i++) {
    const w = words[i];
    const next = words[i + 1];
    at += w.length + 1;
    const left = at - 1;
    if (left < MIN_PIECE || length - at < MIN_PIECE || NOT_A_BREAK.has(w) || QUOTING.test(next)) continue;
    const word = WEAK_WORDS.has(w);
    if (!word && w.length < 3) continue;
    const first = word || (WEAK_FIRST.some((e) => w.endsWith(e)) && !(w.endsWith('고') && MODIFIER.test(next)));
    // ~하여·~어서 뒤의 한두 글자 낱말은 한 덩어리("인도하여 낼"). ~가서·~와서는 그렇지 않다.
    const bound = /(하여|어서|아서)$/.test(w) && next.length <= 2;
    const second = !first && !bound && WEAK_SECOND.some((e) => w.endsWith(e));
    if (!first && !second) continue;
    // 가운데에서 먼 만큼, 그리고 둘째 무리면 조금 더 불리하게 매긴다.
    const score = Math.abs(left - middle) + (second ? 8 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  if (best < 0) return words;
  const head = splitLongRun(words.slice(0, best + 1));
  head[head.length - 1] += ',';
  return [...head, ...splitLongRun(words.slice(best + 1))];
}

export function withPauses(text: string): string {
  const words = text.split(' ');
  const marked = words.map((w, i) => {
    const next = words[i + 1];
    if (next === undefined || w.length < 2 || /[,.;:?!]$/.test(w)) return w;
    if (PAUSE_ENDINGS.some((e) => w.endsWith(e))) return `${w},`;
    if (END_ENDINGS.some((e) => w.endsWith(e)) && !QUOTING.test(next)) return `${w},`;
    // 괄호로 덧붙인 말 앞뒤에서 쉰다(본문에 147곳).
    if (next.startsWith('(') || w.endsWith(')')) return `${w},`;
    // "장사하였더라(마므레는"처럼 괄호가 낱말에 붙어 있으면 괄호 앞에 넣는다.
    if (/[가-힣]\(/.test(w)) return w.replace(/([가-힣])\(/, '$1,(');
    return w;
  });
  // 쉼표와 쉼표 사이(한 숨)가 길면 더 나눈다.
  const out: string[] = [];
  let run: string[] = [];
  for (const w of marked) {
    run.push(w);
    if (/[,.;:?!]$/.test(w)) {
      out.push(...splitLongRun(run));
      run = [];
    }
  }
  out.push(...splitLongRun(run));
  return out.join(' ');
}

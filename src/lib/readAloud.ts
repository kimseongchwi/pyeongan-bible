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
  '하매', '시매', '되매', '으매', '거늘', '더니', '하니', '시니', '되니', '으니', '이니', '나니', '리니', '하사', '시사', '므로', '거든', '지라',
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

export function withPauses(text: string): string {
  const words = text.split(' ');
  return words
    .map((w, i) => {
      const next = words[i + 1];
      if (next === undefined || w.length < 2 || /[,.;:?!]$/.test(w)) return w;
      if (PAUSE_ENDINGS.some((e) => w.endsWith(e))) return `${w},`;
      if (END_ENDINGS.some((e) => w.endsWith(e)) && !QUOTING.test(next)) return `${w},`;
      return w;
    })
    .join(' ');
}

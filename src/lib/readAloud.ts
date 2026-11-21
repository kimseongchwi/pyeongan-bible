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
  '로되', '르되', '하되', '시되', '사대',
  // ~하매·~하니·~더니·~거늘 같은 이어지는 마디
  '하매', '시매', '되매', '으매', '거늘', '더니', '하니', '시니', '되니', '으니', '이니', '나니', '리니', '하사', '시사', '므로', '거든',
  // 늘어놓기
  '이요', '니요', '하며', '으며', '거니와', '지라도', '찌라도',
  // 절 안에서 문장이 끝날 때
  '니라', '도다', '로다', '리라', '심이라',
];

export function withPauses(text: string): string {
  const words = text.split(' ');
  return words
    .map((w, i) => (i < words.length - 1 && w.length >= 2 && !/[,.;:?!]$/.test(w) && PAUSE_ENDINGS.some((e) => w.endsWith(e)) ? `${w},` : w))
    .join(' ');
}

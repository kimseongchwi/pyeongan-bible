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

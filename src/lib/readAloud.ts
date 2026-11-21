/** 듣기(TTS) 규칙. 화면·음성 모듈과 상관없는 순수 함수만 둔다. */

export type SpeechRate = 'slow' | 'normal' | 'fast';
export const SPEECH_RATES: SpeechRate[] = ['slow', 'normal', 'fast'];
/** expo-speech의 rate: 1.0이 보통 빠르기 */
export const RATE_VALUES: Record<SpeechRate, number> = { slow: 0.8, normal: 1.0, fast: 1.25 };
export const RATE_LABELS: Record<SpeechRate, string> = { slow: '느리게', normal: '보통', fast: '빠르게' };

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

/** 취침 타이머: 누를 때마다 끄기 → 15 → 30 → 60분 → 끄기 */
export const SLEEP_STEPS = [0, 15, 30, 60] as const;
export type SleepMinutes = (typeof SLEEP_STEPS)[number];
export function nextSleep(current: SleepMinutes): SleepMinutes {
  return SLEEP_STEPS[(SLEEP_STEPS.indexOf(current) + 1) % SLEEP_STEPS.length];
}

/** 남은 시간 표시. 1분 미만이면 '곧 멈춰요'. */
export function sleepLabel(endsAt: number | null, now: number): string {
  if (endsAt === null) return '꺼짐';
  const minutes = Math.ceil((endsAt - now) / 60_000);
  return minutes <= 1 ? '곧 멈춰요' : `${minutes}분 남음`;
}

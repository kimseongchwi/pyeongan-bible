/**
 * 듣기 목소리 고르기(순수 함수). 화면 이름은 '기본 목소리'·'목소리 2'·'목소리 3'이다(2026-11-21 결정: 이름만으로는 어떤 목소리인지 알 수 없어 번호로).
 * - 휴대폰 음성 엔진의 목소리 이름(identifier)은 엔진마다 다르다. Google 음성 엔진의 한국어 목소리는
 *   "ko-kr-x-koc-local"처럼 세 글자 이름(ism·kob·koc·kod)에 -local(휴대폰 안에서 읽음)·-network(인터넷으로 읽음)가 붙는다
 *   (2026-11-21 어머님 폰 목록으로 확인).
 * - 같은 이름의 local·network는 한 목소리로 묶고, 인터넷 없이도 읽히는 local을 먼저 쓴다.
 * - 고를 수 있는 목소리는 koc(기본)·kob·kod 셋이다. ism은 듣기에 맞지 않아 뺐다. 그 밖의 목소리(다른 음성 엔진)는 보이지 않는다(2026-11-21).
 * - 저장 값: 이름 세 글자(예: 'koc'), 빈 글이면 휴대폰 설정 목소리.
 */

export type VoiceChoice = { value: string; name: string };

/** 기본 목소리: 어머님 폰에서 들어 보고 고른 것(2026-11-21) */
export const DEFAULT_VOICE = 'koc';

const FAMILY_NAMES: Record<string, string> = {
  koc: '기본 목소리',
  kob: '목소리 2',
  kod: '목소리 3',
};
const FAMILY_ORDER = ['koc', 'kob', 'kod'];
const FAMILY_RE = /^ko-kr-x-([a-z]{3})-(local|network)$/i;

const familyOf = (id: string) => FAMILY_RE.exec(id)?.[1]?.toLowerCase();

/** 휴대폰에 든 한국어 목소리(identifier 목록)로 고를 수 있는 칸을 만든다. 맨 끝은 휴대폰 설정 목소리. */
export function voiceChoices(ids: string[]): VoiceChoice[] {
  const families = new Set(ids.map(familyOf).filter((f): f is string => !!f && f in FAMILY_NAMES));
  const known = FAMILY_ORDER.filter((f) => families.has(f)).map((f) => ({ value: f, name: FAMILY_NAMES[f] }));
  return [...known, { value: '', name: '휴대폰 설정 목소리' }];
}

/** 고른 값에 맞는 실제 identifier(없으면 undefined = 휴대폰 설정 목소리). local을 먼저 쓴다. */
export function resolveVoice(choice: string, ids: string[]): string | undefined {
  if (!choice) return undefined;
  if (choice in FAMILY_NAMES) {
    const of = ids.filter((id) => familyOf(id) === choice);
    return of.find((id) => id.toLowerCase().endsWith('-local')) ?? of[0];
  }
  return undefined;
}

/** 고른 값의 화면 이름(설정 목록의 지금 값). 모르는 값·빈 글은 휴대폰 설정 목소리다. */
export function voiceLabel(choice: string): string {
  return FAMILY_NAMES[choice] ?? '휴대폰 설정 목소리';
}

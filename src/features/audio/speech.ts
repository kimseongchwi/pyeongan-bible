/**
 * 본문 듣기(휴대폰 음성, expo-speech). 화면과 따로 돈다.
 *
 * 화면이 꺼져도 이어 듣게 하려고, 읽을 절을 한 절씩 넘기지 않고 미리 여러 장을 음성 엔진 줄에 넣어 둔다.
 * - Android의 expo-speech는 TextToSpeech.QUEUE_ADD로 줄에 더한다(node_modules/expo-speech 58.0.4 SpeechModule.kt, 2026-11-21 확인).
 *   그래서 앱의 JS가 화면 꺼짐으로 쉬더라도 줄에 든 절은 음성 엔진이 계속 읽는다(추정, 휴대폰에서 확인할 것).
 * - JS가 살아 있으면 절을 읽기 시작할 때마다 앞으로 AHEAD장만큼 줄을 채운다.
 * - 한 번에 한 '회차'만 읽는다. 멈추거나 새로 시작하면 회차 번호가 바뀌고, 지난 회차의 알림은 무시한다.
 * - Android에는 일시정지가 없다. [멈추기] 뒤 다시 들으면 처음(또는 고른 절)부터 읽는다.
 * - 목소리는 내 정보 > 목소리에서 고른다(기본 '평안 목소리', lib/voices). 고른 목소리가 휴대폰에 없으면 휴대폰 기본 목소리로 읽는다.
 */
import * as Speech from 'expo-speech';

import { getChapter } from '@/data/bible/queries';
import type { Db } from '@/data/db';
import { nextChapter, type ChapterRef } from '@/lib/chapterNav';
import { speakableText } from '@/lib/readAloud';
import { fromVkey } from '@/lib/vkey';
import { resolveVoice, voiceChoices, type VoiceChoice } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { useListening } from '@/stores/listening';

/** 미리 줄에 넣어 둘 장 수(한 장 평균 3~4분, 20장이면 한 시간쯤) */
const AHEAD = 20;
/**
 * 목소리 높낮이·빠르기는 휴대폰 기본(1.0) 그대로 둔다.
 * 2026-11-21: 높낮이 0.8은 휴대폰에서 듣기 거북하다는 의견이 있어 1.0으로 바꿨다.
 */
const VOICE: Speech.SpeechOptions = { language: 'ko-KR', rate: 1.0, pitch: 1.0 };

/** 휴대폰에 든 한국어 목소리 id(한 번만 찾는다) */
let koreanIds: string[] | null = null;
async function voiceIds(): Promise<string[]> {
  if (koreanIds) return koreanIds;
  try {
    koreanIds = (await Speech.getAvailableVoicesAsync()).filter((v) => v.language.toLowerCase().startsWith('ko')).map((v) => v.identifier);
  } catch {
    koreanIds = [];
  }
  return koreanIds;
}

/** 이번 회차에 쓸 목소리(없으면 휴대폰 기본) */
let chosenVoice: string | undefined;
const voiceOptions = (): Speech.SpeechOptions => (chosenVoice ? { ...VOICE, voice: chosenVoice } : VOICE);

let session = 0;
let db: Db | null = null;
/** 줄에 넣은 마지막 장(null이면 성경 끝까지 넣었다) */
let queuedTo: ChapterRef | null = null;
/** 줄을 채우는 중인 회차(0이면 없음) */
let filling = 0;

const chapterIndex = ({ book, chapter }: ChapterRef) => book * 1_000 + chapter;

async function enqueueChapter(id: number, ref: ChapterRef, fromVerse: number, isLastOfBible: boolean) {
  if (!db) return;
  const rows = (await getChapter(db, ref.book, ref.chapter)).filter((r) => r.verse >= fromVerse || Number(r.label.split('-').pop()) >= fromVerse);
  const speakable = rows.filter((r) => speakableText(r) !== null);
  speakable.forEach((row, i) => {
    if (id !== session) return;
    const last = isLastOfBible && i === speakable.length - 1;
    Speech.speak(speakableText(row) ?? '', {
      ...voiceOptions(),
      onStart: () => {
        if (id !== session) return;
        useListening.setState({ vkey: row.vkey });
        void fill(id, fromVkey(row.vkey));
      },
      onDone: () => {
        if (id === session && last) stopListening();
      },
    });
  });
}

/**
 * 줄을 한 장 더 채운다(지금 읽는 장보다 AHEAD장 앞까지만).
 * 한꺼번에 수백 절을 넣으면 음성 모듈에 보낼 명령이 밀려서 [멈추기]가 늦게 먹는다(2026-11-21 휴대폰에서 확인).
 * 그래서 절을 읽기 시작할 때마다 한 장씩만 더한다. 20절쯤 읽으면 AHEAD장이 다 찬다.
 */
async function fill(id: number, now: ChapterRef) {
  if (filling === id) return;
  filling = id;
  try {
    if (id === session && queuedTo && chapterIndex(queuedTo) - chapterIndex(now) < AHEAD) {
      const next = nextChapter(queuedTo);
      queuedTo = next;
      if (next) await enqueueChapter(id, next, 1, nextChapter(next) === null);
    }
  } finally {
    if (filling === id) filling = 0;
  }
}

/** vkey 절부터 읽는다(앞에 읽던 것은 멈춘다). */
export async function startListening(bible: Db, vkey: number) {
  session += 1;
  const id = session;
  db = bible;
  void Speech.stop();
  useListening.setState({ playing: true, vkey });
  chosenVoice = resolveVoice(useDisplaySettings.getState().speechVoice, await voiceIds());
  if (id !== session) return;
  const at = fromVkey(vkey);
  const here = { book: at.book, chapter: at.chapter };
  queuedTo = here;
  await enqueueChapter(id, here, at.verse, nextChapter(here) === null);
  await fill(id, here);
}

/**
 * 멈춘다. 이미 음성 모듈로 보낸 '읽어 줘' 명령이 멈춤보다 늦게 처리되면 다시 읽기 시작하므로,
 * 조금 뒤에 한 번 더 멈춘다(그사이 새로 시작한 회차가 있으면 건드리지 않는다).
 */
export function stopListening() {
  session += 1;
  const id = session;
  queuedTo = null;
  void Speech.stop();
  useListening.setState({ playing: false, vkey: null });
  for (const ms of [300, 1000]) setTimeout(() => id === session && void Speech.stop(), ms);
}

/** 내 정보 > 목소리: 이 휴대폰에서 고를 수 있는 목소리 */
export async function listVoiceChoices(): Promise<VoiceChoice[]> {
  return voiceChoices(await voiceIds());
}

/** 그 목소리로 한 줄 읽어 들려준다(듣던 것은 멈춘다). 창세기 1:1, 개역한글. */
export async function tryVoice(choice: string) {
  stopListening();
  // stopListening이 조금 뒤에 한 번 더 멈추므로, 회차를 바꿔 이 읽기는 멈추지 않게 한다.
  session += 1;
  const id = session;
  const voice = resolveVoice(choice, await voiceIds());
  if (id !== session) return;
  Speech.speak('태초에 하나님이 천지를 창조하시니라', voice ? { ...VOICE, voice } : VOICE);
}

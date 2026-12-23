/**
 * 본문 듣기(휴대폰 음성, expo-speech). 화면과 따로 돈다.
 *
 * 화면이 꺼져도 이어 듣게 하려고, 읽을 절을 미리 음성 엔진 줄에 넣어 둔다(2026-11-21 휴대폰에서 화면 꺼도 이어짐 확인).
 * - Android의 expo-speech는 TextToSpeech.QUEUE_ADD로 줄에 더한다(node_modules/expo-speech 58.0.4 SpeechModule.kt, 2026-11-21 확인).
 * - 한꺼번에 많이 넣으면 음성 모듈로 보낸 명령이 밀려 [멈추기]·장 넘기기가 늦게 먹는다(2026-11-21 휴대폰에서 확인).
 *   그래서 처음에 FIRST_BATCH절, 그 뒤로는 절을 하나 읽기 시작할 때마다 ADD_PER_STEP절씩만 더해 AHEAD_VERSES절까지 채운다.
 * - 한 번에 한 '회차'만 읽는다. 멈추거나 새로 시작하면 회차 번호가 바뀌고, 지난 회차의 알림은 무시한다.
 * - Android에는 일시정지가 없다. [멈추기] 뒤 다시 들으면 처음(또는 고른 절)부터 읽는다.
 * - 읽을 때만 마디 끝에 쉼표를 넣어 잠깐 쉬게 한다(lib/readAloud withPauses). 화면 본문은 그대로다.
 * - 잠들기 전 끄기(2026-12-16): 고른 분이 지나면 멈춘다. 화면이 꺼져 타이머가 못 돌 때를 대비해, 켜 두면 줄에도 그 시간만큼만(한 절 6초로 어림) 넣는다. 휴대폰에서 확인 전.
 * - 목소리는 설정 > 목소리에서 고른다(기본 '기본 목소리', lib/voices). 고른 목소리가 휴대폰에 없으면 휴대폰 설정 목소리로 읽는다.
 */
import * as Speech from 'expo-speech';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import type { Db } from '@/data/db';
import { nextChapter, prevChapter, type ChapterRef } from '@/lib/chapterNav';
import { speakableText, withPauses } from '@/lib/readAloud';
import { fromVkey, toVkey } from '@/lib/vkey';
import { resolveVoice, voiceChoices, type VoiceChoice } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { useListening } from '@/stores/listening';

/** 줄에 미리 넣어 둘 절 수(한 절에 10초쯤이면 300절은 50분쯤, 추정) */
const AHEAD_VERSES = 300;
/** 시작할 때 처음 넣는 절 수 */
const FIRST_BATCH = 5;
/** 절 하나를 읽기 시작할 때마다 더 넣는 절 수 */
const ADD_PER_STEP = 3;
/**
 * 높낮이·빠르기는 휴대폰 기본(1.0).
 * 2026-11-21: 높낮이 0.8은 듣기 거북했다. 빠르기 1.0이 붙여 읽는 것처럼 들려 0.9로 늦췄다가,
 * 마디 끝 쉼표(withPauses)로 쉬게 한 뒤 다시 1.0으로 돌렸다.
 */
const VOICE: Speech.SpeechOptions = { language: 'ko-KR', rate: 1.0, pitch: 1.0 };
/** 설정 > 목소리에서 고른 빠르기(2026-11-24, 0.1 단위). 듣기를 시작할 때 읽어 이번 회차 내내 쓴다. */
const withRate = (options: Speech.SpeechOptions): Speech.SpeechOptions => ({ ...options, rate: useDisplaySettings.getState().speechRate });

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

/** 이번 회차에 쓸 목소리(없으면 휴대폰 설정 목소리) */
let chosenVoice: string | undefined;
/** 이번 회차에 쓸 빠르기(시작할 때 정한다) */
let chosenRate = VOICE.rate;
const voiceOptions = (): Speech.SpeechOptions => ({ ...VOICE, rate: chosenRate, ...(chosenVoice ? { voice: chosenVoice } : {}) });

let session = 0;
let db: Db | null = null;
/** 한 장의 마지막 절까지 읽었을 때 부른다(통독의 읽음 표시). 화면 쪽에서 한 번 정해 둔다. */
let onChapterHeard: ((book: number, chapter: number) => void) | null = null;
export function setChapterHeardHandler(handler: ((book: number, chapter: number) => void) | null) {
  onChapterHeard = handler;
}
/** 불러왔지만 아직 줄에 넣지 않은 절 */
let pending: VerseRow[] = [];
/** 다음에 불러올 장(null이면 성경 끝까지 불러왔다) */
let nextToLoad: ChapterRef | null = null;
/** 줄에 넣었지만 아직 읽기 시작하지 않은 절 수 */
let queuedAhead = 0;
/** 줄을 채우는 중인 회차(0이면 없음). 같은 회차가 겹쳐 채우지 않게 한다. */
let filling = 0;

/** 잠들기 전 끄기를 켰을 때 줄에 넣을 절 수를 어림하는 한 절의 길이(초). 짧게 잡아 일찍 끊기지 않게 한다. */
const SECONDS_PER_VERSE = 6;
let sleepTimer: ReturnType<typeof setTimeout> | null = null;

/** 줄에 넣어 둘 수 있는 절 수: 잠들기 전 끄기를 켰으면 남은 시간만큼만. */
function aheadLimit(): number {
  const at = useListening.getState().sleepAt;
  if (at === null) return AHEAD_VERSES;
  return Math.min(AHEAD_VERSES, Math.max(1, Math.ceil((at - Date.now()) / 1000 / SECONDS_PER_VERSE)));
}

function armSleep(minutes: number) {
  if (sleepTimer) clearTimeout(sleepTimer);
  useListening.setState({ sleepAt: Date.now() + minutes * 60_000 });
  sleepTimer = setTimeout(() => stopListening(), minutes * 60_000);
}

/** 잠들기 전 끄기: minutes분 뒤에 멈춘다(null이면 끈다). 듣는 중이면 지금 절부터 줄을 다시 채운다. */
export function setSleepTimer(minutes: number | null) {
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  useListening.setState({ sleepMinutes: minutes, sleepAt: null });
  const { playing, vkey } = useListening.getState();
  if (playing && vkey !== null && db) void startListening(db, vkey);
}

/** 줄에 최대 max절을 더 넣는다(AHEAD_VERSES절까지만). */
async function topUp(id: number, max: number) {
  if (filling === id) return;
  filling = id;
  try {
    let added = 0;
    while (id === session && added < max && queuedAhead < aheadLimit()) {
      if (pending.length === 0) {
        if (!nextToLoad || !db) break;
        const ref = nextToLoad;
        nextToLoad = nextChapter(ref);
        const rows = await getChapter(db, ref.book, ref.chapter);
        if (id !== session) return;
        pending = rows.filter((r) => speakableText(r) !== null);
        continue;
      }
      const row = pending.shift()!;
      // pending에는 한 장의 절만 들어 있으므로, 비었으면 이 절이 그 장의 마지막 절이다.
      const endsChapter = pending.length === 0;
      const last = endsChapter && nextToLoad === null;
      queuedAhead += 1;
      added += 1;
      Speech.speak(withPauses(speakableText(row) ?? ''), {
        ...voiceOptions(),
        onStart: () => {
          if (id !== session) return;
          const sleepAt = useListening.getState().sleepAt;
          if (sleepAt !== null && Date.now() >= sleepAt) return stopListening();
          queuedAhead = Math.max(0, queuedAhead - 1);
          useListening.setState({ vkey: row.vkey });
          void topUp(id, ADD_PER_STEP);
        },
        onDone: () => {
          if (id !== session) return;
          if (endsChapter) {
            const at = fromVkey(row.vkey);
            onChapterHeard?.(at.book, at.chapter);
          }
          if (last) stopListening();
        },
      });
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
  const { sleepMinutes, sleepAt } = useListening.getState();
  if (sleepMinutes !== null && sleepAt === null) armSleep(sleepMinutes);
  chosenRate = useDisplaySettings.getState().speechRate;
  chosenVoice = resolveVoice(useDisplaySettings.getState().speechVoice, await voiceIds());
  if (id !== session) return;
  const at = fromVkey(vkey);
  const here = { book: at.book, chapter: at.chapter };
  const rows = await getChapter(bible, here.book, here.chapter);
  if (id !== session) return;
  pending = rows.filter((r) => (r.verse >= at.verse || Number(r.label.split('-').pop()) >= at.verse) && speakableText(r) !== null);
  nextToLoad = nextChapter(here);
  queuedAhead = 0;
  await topUp(id, FIRST_BATCH);
}

/**
 * 멈춘다. 이미 음성 모듈로 보낸 '읽어 줘' 명령이 멈춤보다 늦게 처리되면 다시 읽기 시작하므로,
 * 조금 뒤에 한 번 더 멈춘다(그사이 새로 시작한 회차가 있으면 건드리지 않는다).
 */
export function stopListening() {
  session += 1;
  const id = session;
  pending = [];
  nextToLoad = null;
  queuedAhead = 0;
  void Speech.stop();
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  useListening.setState({ playing: false, vkey: null, sleepMinutes: null, sleepAt: null });
  for (const ms of [300, 1000]) setTimeout(() => id === session && void Speech.stop(), ms);
}

/** 듣는 중에 빠르기를 바꿨을 때: 지금 절부터 바뀐 빠르기로 다시 읽는다. */
export function restartListening() {
  const { playing, vkey } = useListening.getState();
  if (playing && vkey !== null && db) void startListening(db, vkey);
}

/** 듣는 중에 앞 절(-1)·다음 절(1)로 옮겨 그 절부터 읽는다. 장의 끝에서는 옆 장으로 넘어간다. 옮길 곳이 없으면 그대로 둔다. */
export async function skipVerse(direction: 1 | -1) {
  const { playing, vkey } = useListening.getState();
  const bible = db;
  if (!playing || vkey === null || !bible) return;
  const at = fromVkey(vkey);
  const here = { book: at.book, chapter: at.chapter };
  const speakable = async (ref: ChapterRef) => (await getChapter(bible, ref.book, ref.chapter)).filter((r) => speakableText(r) !== null);
  const rows = await speakable(here);
  const index = rows.findIndex((r) => r.vkey === vkey);
  let target: number | undefined;
  if (direction === 1) {
    const after = nextChapter(here);
    target = rows[index + 1]?.vkey ?? (after ? toVkey({ ...after, verse: 1 }) : undefined);
  } else if (index > 0) {
    target = rows[index - 1].vkey;
  } else {
    const before = prevChapter(here);
    target = before ? (await speakable(before)).pop()?.vkey : undefined;
  }
  // 기다리는 사이에 멈췄거나 다른 절로 옮겼으면 그만둔다.
  const now = useListening.getState();
  if (target !== undefined && now.playing && now.vkey === vkey) await startListening(bible, target);
}

/** 설정 > 목소리: 이 휴대폰에서 고를 수 있는 목소리 */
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
  Speech.speak('태초에 하나님이 천지를 창조하시니라', withRate(voice ? { ...VOICE, voice } : VOICE));
}

/** 목소리 들어 보기를 멈춘다(목소리 화면을 떠날 때). 회차를 바꿔 늦게 온 알림도 무시한다. */
/**
 * 발음 시험(더보기 > 목소리): 쓴 글을 고른 목소리와 빠르기로 읽는다. pauses가 참이면 듣기와 똑같이 쉼표를 넣어 읽는다.
 * 어디서 어떻게 들리는지 휴대폰에서 바로 견주어 보려고 둔다(2026-12-22).
 */
export function trySpeak(text: string, pauses: boolean) {
  const said = text.trim();
  if (said === '') return;
  stopListening();
  // stopListening이 조금 뒤에 한 번 더 멈추므로, 회차를 바꿔 이 읽기는 멈추지 않게 한다(tryVoice와 같다).
  session += 1;
  Speech.speak(pauses ? withPauses(said) : said, voiceOptions());
}

export function stopPreview() {
  session += 1;
  void Speech.stop();
}

/**
 * 본문 듣기(휴대폰 음성, expo-speech). 화면과 따로 돈다.
 *
 * 화면이 꺼져도 이어 듣게 하려고, 읽을 절을 한 절씩 넘기지 않고 미리 여러 장을 음성 엔진 줄에 넣어 둔다.
 * - Android의 expo-speech는 TextToSpeech.QUEUE_ADD로 줄에 더한다(node_modules/expo-speech 58.0.4 SpeechModule.kt, 2026-11-21 확인).
 *   그래서 앱의 JS가 화면 꺼짐으로 쉬더라도 줄에 든 절은 음성 엔진이 계속 읽는다(추정, 휴대폰에서 확인할 것).
 * - JS가 살아 있으면 절을 읽기 시작할 때마다 앞으로 AHEAD장만큼 줄을 채운다.
 * - 한 번에 한 '회차'만 읽는다. 멈추거나 새로 시작하면 회차 번호가 바뀌고, 지난 회차의 알림은 무시한다.
 * - Android에는 일시정지가 없다. [멈추기] 뒤 다시 들으면 처음(또는 고른 절)부터 읽는다.
 * - 목소리는 휴대폰 기본 한국어 목소리 하나로 고정한다(2026-11-21).
 */
import * as Speech from 'expo-speech';

import { getChapter } from '@/data/bible/queries';
import type { Db } from '@/data/db';
import { nextChapter, type ChapterRef } from '@/lib/chapterNav';
import { speakableText } from '@/lib/readAloud';
import { fromVkey } from '@/lib/vkey';
import { useListening } from '@/stores/listening';

/** 미리 줄에 넣어 둘 장 수(한 장 평균 3~4분, 20장이면 한 시간쯤) */
const AHEAD = 20;
const VOICE: Speech.SpeechOptions = { language: 'ko-KR', rate: 1.0, pitch: 0.8 };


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
      ...VOICE,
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

/** 지금 읽는 장부터 AHEAD장 앞까지 줄을 채운다. */
async function fill(id: number, now: ChapterRef) {
  if (filling === id) return;
  filling = id;
  try {
    while (id === session && queuedTo && chapterIndex(queuedTo) - chapterIndex(now) < AHEAD) {
      const next = nextChapter(queuedTo);
      queuedTo = next;
      if (!next) break;
      await enqueueChapter(id, next, 1, nextChapter(next) === null);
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
  const at = fromVkey(vkey);
  const here = { book: at.book, chapter: at.chapter };
  queuedTo = here;
  await enqueueChapter(id, here, at.verse, nextChapter(here) === null);
  await fill(id, here);
}

export function stopListening() {
  session += 1;
  queuedTo = null;
  void Speech.stop();
  useListening.setState({ playing: false, vkey: null });
}

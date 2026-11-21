/**
 * 본문 듣기(V1, 목업 ⑦). 절을 하나씩 읽고, 다 읽으면 다음 절로, 장 끝이면 onChapterEnd를 부른다.
 * - 멈추기 뒤 다시 들으면 그 절 처음부터(Android에는 일시정지가 없다).
 * - 빠르기는 설정에 저장한다. 바꾸면 다음 절부터 적용된다.
 * - 취침 타이머: 끄기 → 15 → 30 → 60분. 시간이 되면 멈춘다.
 * - 화면을 떠나면 멈춘다.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { nextSleep, nextSpeakable, RATE_VALUES, sleepLabel, speakableText, type SleepMinutes } from '@/lib/readAloud';
import { useDisplaySettings } from '@/stores/displaySettings';

import { newSession, speakVerse, stopSession } from './speech';

type Verse = { text: string; title: string | null; omitted: number };

type Options<V extends Verse> = {
  verses: V[];
  /** 장 끝까지 읽었을 때 */
  onChapterEnd: () => void;
  /** 새 절을 읽기 시작할 때(화면을 그 절로 옮기는 데 쓴다) */
  onVerse: (index: number) => void;
  /** 취침 타이머로 멈췄을 때 */
  onSleepDone: () => void;
};

export function useReadAloud<V extends Verse>({ verses, onChapterEnd, onVerse, onSleepDone }: Options<V>) {
  const rate = useDisplaySettings((s) => s.speechRate);
  const setRate = useDisplaySettings((s) => s.setSpeechRate);
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(-1);
  const [sleepMinutes, setSleepMinutes] = useState<SleepMinutes>(0);
  const [sleepEnd, setSleepEnd] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  // 읽는 도중에 바뀌는 값은 ref로 들고 있는다(다음 절을 읽을 때 최신 값을 쓴다).
  const session = useRef(0);
  const latest = useRef({ verses, rate, onChapterEnd, onVerse, onSleepDone });
  useEffect(() => {
    latest.current = { verses, rate, onChapterEnd, onVerse, onSleepDone };
  });

  // 한 절을 읽고 끝나면 다음 절을 읽는다. 자기 자신을 다시 부르므로 ref에 담아 둔다.
  const speakFrom = useRef<(id: number, from: number) => void>(() => undefined);
  useEffect(() => {
    speakFrom.current = (id, from) => {
      const { verses: vs, rate: r } = latest.current;
      const i = nextSpeakable(vs, from);
      if (i < 0) {
        setPlaying(false);
        latest.current.onChapterEnd();
        return;
      }
      setIndex(i);
      latest.current.onVerse(i);
      speakVerse(id, speakableText(vs[i]) ?? '', RATE_VALUES[r], () => speakFrom.current(id, i + 1));
    };
  }, []);

  const start = useCallback(
    (from: number) => {
      const id = newSession();
      session.current = id;
      setActive(true);
      setPlaying(true);
      speakFrom.current(id, from);
    },
    [],
  );

  const stop = useCallback(() => {
    stopSession(session.current);
    setPlaying(false);
  }, []);

  const toggle = () => (playing ? stop() : start(Math.max(0, index)));

  const close = () => {
    stop();
    setActive(false);
    setIndex(-1);
    setSleepMinutes(0);
    setSleepEnd(null);
  };

  const cycleSleep = () => {
    const m = nextSleep(sleepMinutes);
    const t = Date.now();
    setSleepMinutes(m);
    setNow(t);
    setSleepEnd(m === 0 ? null : t + m * 60_000);
  };

  // 취침 타이머: 15초마다 남은 시간을 고치고, 시간이 되면 멈춘다.
  useEffect(() => {
    if (sleepEnd === null) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= sleepEnd) {
        stop();
        setSleepMinutes(0);
        setSleepEnd(null);
        latest.current.onSleepDone();
      }
    }, 15_000);
    return () => clearInterval(timer);
  }, [sleepEnd, stop]);

  // 화면을 떠나면(다른 탭으로 가거나 뒤로 가면) 멈춘다. 다음 장으로 넘어가 새로 읽기 시작한 회차는 건드리지 않는다.
  useFocusEffect(
    useCallback(
      () => () => {
        stopSession(session.current);
        setPlaying(false);
      },
      [],
    ),
  );

  return { active, playing, index, start, toggle, close, rate, setRate, sleepLabel: sleepLabel(sleepEnd, now), cycleSleep };
}

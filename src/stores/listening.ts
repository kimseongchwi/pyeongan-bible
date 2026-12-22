/** 듣기 상태(화면과 따로 도는 음성 읽기). 읽기는 src/features/audio/speech.ts가 한다. */
import { create } from 'zustand';

type Listening = {
  playing: boolean;
  /** 지금 읽는 절(합친 절은 첫 절). 읽지 않으면 null */
  vkey: number | null;
  /** 잠들기 전 끄기: 고른 분(끄면 null). 이번 듣기에만 쓰고, 멈추면 지운다. */
  sleepMinutes: number | null;
  /** 꺼질 시각(ms). 듣기 시작할 때 정한다. */
  sleepAt: number | null;
};

export const useListening = create<Listening>(() => ({ playing: false, vkey: null, sleepMinutes: null, sleepAt: null }));

/** 듣기 상태(화면과 따로 도는 음성 읽기). 읽기는 src/features/audio/speech.ts가 한다. */
import { create } from 'zustand';

type Listening = {
  playing: boolean;
  /** 지금 읽는 절(합친 절은 첫 절). 읽지 않으면 null */
  vkey: number | null;
};

export const useListening = create<Listening>(() => ({ playing: false, vkey: null }));

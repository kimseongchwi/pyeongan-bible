/** 화면 설정. user.db에 저장하는 일은 src/features/display/DisplaySettingsSync가 한다. */
import { create } from 'zustand';

import {
  DEFAULT_LINE_SPACING,
  DEFAULT_READ_STEP,
  type LineSpacing,
  type ReadStep,
} from '../ui/scale.ts';
import type { SpeechRate } from '../lib/readAloud.ts';

/** 바탕: light는 늘 밝게(기본), dark는 늘 어둡게, system은 휴대폰 밝기 설정을 따른다(2026-11-21 결정). */
export type Background = 'light' | 'dark' | 'system';
export const BACKGROUNDS: Background[] = ['light', 'dark', 'system'];

export type ReadFont = 'sans' | 'serif';
export const READ_FONTS: ReadFont[] = ['sans', 'serif'];

export type DisplayValues = {
  readStep: ReadStep;
  lineSpacing: LineSpacing;
  background: Background;
  /** 본문 절 번호를 보일지(기본 보이기) */
  showVerseNumbers: boolean;
  /** 본문 글꼴: sans 고딕(기본, 휴대폰 기본 글꼴) · serif 명조 */
  readFont: ReadFont;
  /** 듣기 빠르기 */
  speechRate: SpeechRate;
  /** 첫 실행 글자 크기 화면(목업 ①)을 마쳤는지 */
  firstRunDone: boolean;
};

type DisplaySettings = DisplayValues & {
  /** user.db에서 불러왔는지 */
  loaded: boolean;
  setReadStep: (step: ReadStep) => void;
  setLineSpacing: (spacing: LineSpacing) => void;
  setBackground: (background: Background) => void;
  setShowVerseNumbers: (show: boolean) => void;
  setReadFont: (font: ReadFont) => void;
  setSpeechRate: (rate: SpeechRate) => void;
  finishFirstRun: () => void;
  hydrate: (values: DisplayValues) => void;
};

export const DEFAULT_DISPLAY: DisplayValues = {
  readStep: DEFAULT_READ_STEP,
  lineSpacing: DEFAULT_LINE_SPACING,
  background: 'light',
  showVerseNumbers: true,
  readFont: 'sans',
  speechRate: 'normal',
  firstRunDone: false,
};

export const useDisplaySettings = create<DisplaySettings>()((set) => ({
  ...DEFAULT_DISPLAY,
  loaded: false,
  setReadStep: (readStep) => set({ readStep }),
  setLineSpacing: (lineSpacing) => set({ lineSpacing }),
  setBackground: (background) => set({ background }),
  setShowVerseNumbers: (showVerseNumbers) => set({ showVerseNumbers }),
  setReadFont: (readFont) => set({ readFont }),
  setSpeechRate: (speechRate) => set({ speechRate }),
  finishFirstRun: () => set({ firstRunDone: true }),
  hydrate: (values) => set({ ...values, loaded: true }),
}));

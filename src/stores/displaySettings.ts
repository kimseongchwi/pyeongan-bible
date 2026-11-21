/** 글자·화면 설정. user.db에 저장하는 일은 src/features/display/DisplaySettingsSync가 한다. */
import { create } from 'zustand';

import {
  DEFAULT_LINE_SPACING,
  DEFAULT_READ_STEP,
  type LineSpacing,
  type ReadStep,
} from '../ui/scale.ts';

/** 바탕: light는 늘 밝게(기본), dark는 늘 어둡게, system은 휴대폰 밝기 설정을 따른다(2026-11-21 결정). */
export type Background = 'light' | 'dark' | 'system';
export const BACKGROUNDS: Background[] = ['light', 'dark', 'system'];

export type DisplayValues = {
  readStep: ReadStep;
  lineSpacing: LineSpacing;
  background: Background;
  /** 첫 실행 글자 크기 화면(목업 ①)을 마쳤는지 */
  firstRunDone: boolean;
};

type DisplaySettings = DisplayValues & {
  /** user.db에서 불러왔는지 */
  loaded: boolean;
  setReadStep: (step: ReadStep) => void;
  setLineSpacing: (spacing: LineSpacing) => void;
  setBackground: (background: Background) => void;
  finishFirstRun: () => void;
  hydrate: (values: DisplayValues) => void;
};

export const DEFAULT_DISPLAY: DisplayValues = {
  readStep: DEFAULT_READ_STEP,
  lineSpacing: DEFAULT_LINE_SPACING,
  background: 'light',
  firstRunDone: false,
};

export const useDisplaySettings = create<DisplaySettings>()((set) => ({
  ...DEFAULT_DISPLAY,
  loaded: false,
  setReadStep: (readStep) => set({ readStep }),
  setLineSpacing: (lineSpacing) => set({ lineSpacing }),
  setBackground: (background) => set({ background }),
  finishFirstRun: () => set({ firstRunDone: true }),
  hydrate: (values) => set({ ...values, loaded: true }),
}));

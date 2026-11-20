/** 글자·화면 설정. user.db에 저장하는 일은 src/features/display/DisplaySettingsSync가 한다. */
import { create } from 'zustand';

import {
  DEFAULT_LINE_SPACING,
  DEFAULT_READ_STEP,
  DEFAULT_UI_SCALE,
  type LineSpacing,
  type ReadStep,
  type UiScale,
} from '../ui/scale.ts';

/** 바탕: light는 늘 하얀색(기본), system은 휴대폰 밝기 설정을 따른다. */
export type Background = 'light' | 'system';
export const BACKGROUNDS: Background[] = ['light', 'system'];

export type DisplayValues = {
  readStep: ReadStep;
  uiScale: UiScale;
  lineSpacing: LineSpacing;
  background: Background;
  /** 첫 실행 글자 크기 화면(목업 ①)을 마쳤는지 */
  firstRunDone: boolean;
};

type DisplaySettings = DisplayValues & {
  /** user.db에서 불러왔는지 */
  loaded: boolean;
  setReadStep: (step: ReadStep) => void;
  setUiScale: (scale: UiScale) => void;
  setLineSpacing: (spacing: LineSpacing) => void;
  setBackground: (background: Background) => void;
  finishFirstRun: () => void;
  hydrate: (values: DisplayValues) => void;
};

export const DEFAULT_DISPLAY: DisplayValues = {
  readStep: DEFAULT_READ_STEP,
  uiScale: DEFAULT_UI_SCALE,
  lineSpacing: DEFAULT_LINE_SPACING,
  background: 'light',
  firstRunDone: false,
};

export const useDisplaySettings = create<DisplaySettings>()((set) => ({
  ...DEFAULT_DISPLAY,
  loaded: false,
  setReadStep: (readStep) => set({ readStep }),
  setUiScale: (uiScale) => set({ uiScale }),
  setLineSpacing: (lineSpacing) => set({ lineSpacing }),
  setBackground: (background) => set({ background }),
  finishFirstRun: () => set({ firstRunDone: true }),
  hydrate: (values) => set({ ...values, loaded: true }),
}));

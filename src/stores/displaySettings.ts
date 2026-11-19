/** 글자·화면 설정. user.db에 저장하는 일은 src/features/display/DisplaySettingsSync가 한다. */
import { create } from 'zustand';

import { DEFAULT_READ_STEP, DEFAULT_UI_SCALE, type ReadStep, type UiScale } from '../ui/scale.ts';

type DisplaySettings = {
  readStep: ReadStep;
  uiScale: UiScale;
  /** user.db에서 불러왔는지 */
  loaded: boolean;
  setReadStep: (step: ReadStep) => void;
  setUiScale: (scale: UiScale) => void;
  hydrate: (values: { readStep: ReadStep; uiScale: UiScale }) => void;
};

export const useDisplaySettings = create<DisplaySettings>()((set) => ({
  readStep: DEFAULT_READ_STEP,
  uiScale: DEFAULT_UI_SCALE,
  loaded: false,
  setReadStep: (readStep) => set({ readStep }),
  setUiScale: (uiScale) => set({ uiScale }),
  hydrate: (values) => set({ ...values, loaded: true }),
}));

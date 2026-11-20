/** 글자·화면 설정을 user.db에서 불러오고, 바뀔 때마다 저장한다. 화면에는 아무것도 그리지 않는다. */
import { useEffect } from 'react';

import { useUserDb } from '@/data/DataProvider';
import { getSetting, setSetting } from '@/data/user/records';
import { BACKGROUNDS, DEFAULT_DISPLAY, useDisplaySettings, type Background } from '@/stores/displaySettings';
import { isLineSpacing, isReadStep, isUiScale } from '@/ui/scale';

const KEYS = ['readStep', 'uiScale', 'lineSpacing', 'background', 'firstRunDone'] as const;

export function DisplaySettingsSync() {
  const db = useUserDb();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    (async () => {
      const [step, scale, spacing, background, firstRunDone] = await Promise.all(KEYS.map((k) => getSetting(db, k)));
      const n = Number(step);
      useDisplaySettings.getState().hydrate({
        readStep: isReadStep(n) ? n : DEFAULT_DISPLAY.readStep,
        uiScale: scale && isUiScale(scale) ? scale : DEFAULT_DISPLAY.uiScale,
        lineSpacing: spacing && isLineSpacing(spacing) ? spacing : DEFAULT_DISPLAY.lineSpacing,
        background: BACKGROUNDS.includes(background as Background) ? (background as Background) : DEFAULT_DISPLAY.background,
        firstRunDone: firstRunDone === 'true',
      });
      unsubscribe = useDisplaySettings.subscribe((s, prev) => {
        for (const key of KEYS) {
          if (s[key] !== prev[key]) void setSetting(db, key, String(s[key]));
        }
      });
    })();
    return () => unsubscribe?.();
  }, [db]);

  return null;
}

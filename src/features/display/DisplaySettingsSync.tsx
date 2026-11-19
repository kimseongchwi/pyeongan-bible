/** 글자·화면 설정을 user.db에서 불러오고, 바뀔 때마다 저장한다. 화면에는 아무것도 그리지 않는다. */
import { useEffect } from 'react';

import { useUserDb } from '@/data/DataProvider';
import { getSetting, setSetting } from '@/data/user/records';
import { useDisplaySettings } from '@/stores/displaySettings';
import { DEFAULT_READ_STEP, DEFAULT_UI_SCALE, isReadStep, isUiScale } from '@/ui/scale';

export function DisplaySettingsSync() {
  const db = useUserDb();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    (async () => {
      const step = Number(await getSetting(db, 'readStep'));
      const scale = (await getSetting(db, 'uiScale')) ?? '';
      useDisplaySettings.getState().hydrate({
        readStep: isReadStep(step) ? step : DEFAULT_READ_STEP,
        uiScale: isUiScale(scale) ? scale : DEFAULT_UI_SCALE,
      });
      unsubscribe = useDisplaySettings.subscribe((s, prev) => {
        if (s.readStep !== prev.readStep) void setSetting(db, 'readStep', String(s.readStep));
        if (s.uiScale !== prev.uiScale) void setSetting(db, 'uiScale', s.uiScale);
      });
    })();
    return () => unsubscribe?.();
  }, [db]);

  return null;
}

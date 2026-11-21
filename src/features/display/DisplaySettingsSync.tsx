/** 화면 설정을 user.db에서 불러오고, 바뀔 때마다 저장한다. 화면에는 아무것도 그리지 않는다. */
import { useEffect } from 'react';

import { useUserDb } from '@/data/DataProvider';
import { getSetting, setSetting } from '@/data/user/records';
import { BACKGROUNDS, DEFAULT_DISPLAY, READ_FONTS, useDisplaySettings, type Background, type ReadFont } from '@/stores/displaySettings';
import { SPEECH_RATES, type SpeechRate } from '@/lib/readAloud';
import { isLineSpacing, isReadStep } from '@/ui/scale';

const KEYS = ['readStep', 'lineSpacing', 'background', 'showVerseNumbers', 'readFont', 'speechRate', 'firstRunDone'] as const;

export function DisplaySettingsSync() {
  const db = useUserDb();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    (async () => {
      const [step, spacing, background, showVerseNumbers, readFont, speechRate, firstRunDone] = await Promise.all(KEYS.map((k) => getSetting(db, k)));
      const n = Number(step);
      useDisplaySettings.getState().hydrate({
        readStep: isReadStep(n) ? n : DEFAULT_DISPLAY.readStep,
        lineSpacing: spacing && isLineSpacing(spacing) ? spacing : DEFAULT_DISPLAY.lineSpacing,
        background: BACKGROUNDS.includes(background as Background) ? (background as Background) : DEFAULT_DISPLAY.background,
        showVerseNumbers: showVerseNumbers === null ? DEFAULT_DISPLAY.showVerseNumbers : showVerseNumbers === 'true',
        readFont: READ_FONTS.includes(readFont as ReadFont) ? (readFont as ReadFont) : DEFAULT_DISPLAY.readFont,
        speechRate: SPEECH_RATES.includes(speechRate as SpeechRate) ? (speechRate as SpeechRate) : DEFAULT_DISPLAY.speechRate,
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

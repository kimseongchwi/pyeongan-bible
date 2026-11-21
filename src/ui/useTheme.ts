import { useColorScheme } from 'react-native';

import { useDisplaySettings, type Background } from '@/stores/displaySettings';

import { colors, type ColorScheme } from './tokens';

/**
 * 색 묶음. 바탕은 세 가지다(2026-11-21 결정).
 * - light(기본): 늘 밝게. 휴대폰이 어두운 모드여도 밝게 보여 준다.
 * - dark: 늘 어둡게. 휴대폰 설정과 상관없다.
 * - system: 휴대폰 밝기 설정(밝게·어둡게)을 따른다.
 */
export function themeFor(background: Background, systemDark: boolean) {
  const scheme: ColorScheme = background === 'dark' || (background === 'system' && systemDark) ? 'dark' : 'light';
  return { scheme, c: colors[scheme] };
}

export function useTheme() {
  const background = useDisplaySettings((s) => s.background);
  const systemDark = useColorScheme() === 'dark';
  return themeFor(background, systemDark);
}

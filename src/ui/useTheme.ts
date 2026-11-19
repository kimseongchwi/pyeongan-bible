import { useColorScheme } from 'react-native';

import { colors, type ColorScheme } from './tokens';

/** 지금 화면의 색 묶음. 바탕 설정(밝게·종이색·어둡게)은 9번 작업에서 더한다. */
export function useTheme() {
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, c: colors[scheme] };
}

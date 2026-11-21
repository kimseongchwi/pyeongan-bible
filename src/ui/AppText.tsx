/**
 * 앱의 모든 글자.
 * - variant 'read': 본문(성경 절). 크기는 본문 6단계, 글꼴은 고딕(휴대폰 기본)·명조(나눔명조) 중 고른 것을 따른다.
 * - 그 밖: 화면 글자(ui-*). 토큰 크기 그대로다(메뉴·버튼 글자 고정).
 * 글자를 자르지 않는다(numberOfLines를 쓰지 않는다).
 */
import { Text, type TextProps } from 'react-native';

import { useDisplaySettings } from '@/stores/displaySettings';

import { MAX_SYSTEM_FONT_MULTIPLIER, readMetrics, uiMetrics, verseNumberMetrics, type UiTextName } from './scale';
import { type, type ColorName } from './tokens';
import { useTheme } from './useTheme';

export type AppTextVariant = 'read' | UiTextName;

/** 명조 글꼴 이름. 앱을 열 때 src/app/_layout.tsx에서 불러온다. */
export const SERIF_FONT = 'NanumMyeongjo_400Regular';

type Props = TextProps & { variant?: AppTextVariant; tone?: ColorName };

export function AppText({ variant = 'ui-body', tone = 'ink', style, ...rest }: Props) {
  const { c } = useTheme();
  const readStep = useDisplaySettings((s) => s.readStep);
  const lineSpacing = useDisplaySettings((s) => s.lineSpacing);
  const readFont = useDisplaySettings((s) => s.readFont);

  // 본문과 절 번호는 본문 단계를 따르고, 나머지 화면 글자는 토큰 크기 그대로다.
  const metrics =
    variant === 'read' ? readMetrics(readStep, lineSpacing) : variant === 'verse-number' ? verseNumberMetrics(readStep) : uiMetrics(variant);
  const fontWeight = variant === 'read' ? '400' : type[variant].fontWeight;
  // 명조는 본문에만 쓴다. 메뉴·버튼은 늘 고딕이다.
  const fontFamily = variant === 'read' && readFont === 'serif' ? SERIF_FONT : undefined;

  return (
    <Text
      maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
      style={[{ fontSize: metrics.fontSize, lineHeight: metrics.lineHeight, fontWeight, fontFamily, color: c[tone] }, style]}
      {...rest}
    />
  );
}

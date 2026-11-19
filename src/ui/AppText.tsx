/**
 * 앱의 모든 글자. 사용자가 고른 본문 단계와 메뉴·버튼 글자 크기를 따른다.
 * - variant 'read': 본문(성경 절). 크기는 본문 6단계를 따른다.
 * - 그 밖: 화면 글자(ui-*). 본문 단계와 메뉴·버튼 크기 설정을 함께 따른다.
 * 글자를 자르지 않는다(numberOfLines를 쓰지 않는다).
 */
import { Text, type TextProps } from 'react-native';

import { useDisplaySettings } from '@/stores/displaySettings';

import { MAX_SYSTEM_FONT_MULTIPLIER, readMetrics, uiMetrics, type UiTextName } from './scale';
import { type, type ColorName } from './tokens';
import { useTheme } from './useTheme';

export type AppTextVariant = 'read' | UiTextName;

type Props = TextProps & { variant?: AppTextVariant; tone?: ColorName };

export function AppText({ variant = 'ui-body', tone = 'ink', style, ...rest }: Props) {
  const { c } = useTheme();
  const readStep = useDisplaySettings((s) => s.readStep);
  const uiScale = useDisplaySettings((s) => s.uiScale);

  const metrics = variant === 'read' ? readMetrics(readStep) : uiMetrics(variant, uiScale, readStep);
  const fontWeight = variant === 'read' ? '400' : type[variant].fontWeight;

  return (
    <Text
      maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
      style={[{ fontSize: metrics.fontSize, lineHeight: metrics.lineHeight, fontWeight, color: c[tone] }, style]}
      {...rest}
    />
  );
}

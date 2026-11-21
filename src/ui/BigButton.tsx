/**
 * 큰 버튼(디자인 시스템 BigButton). 글자가 길면 줄을 바꿔 버튼이 커지고, 글자를 자르지 않는다.
 * 접근성: 역할은 button, 화면 읽기 문구는 label(+sub). 아이콘만 있는 버튼은 만들지 않는다.
 * icon을 주면 글자 위에 따로 놓는다(글자 옆에 두면 좁은 버튼에서 두 줄로 꺾인다).
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { KeepAllText } from './KeepAllText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  /** 버튼 아래 줄의 보조 설명(예: 성경 통독의 "신약 통독") */
  sub?: string;
  variant?: 'primary' | 'secondary';
  size?: 'normal' | 'large';
  /** 가로를 꽉 채운다 */
  block?: boolean;
  /** 글자 위에 놓는 장식 아이콘(화면 읽기는 읽지 않는다) */
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  /** 좁은 자리(본문 아래 바)용: 좌우 여백을 줄인다 */
  dense?: boolean;
};

export function BigButton({ label, sub, variant = 'secondary', size: buttonSize = 'normal', block, icon, dense, disabled, accessibilityLabel, ...rest }: Props) {
  const { c } = useTheme();
  const primary = variant === 'primary' && !disabled;
  const background = disabled ? c.paper : primary ? c.primary : c.surface;
  const border = disabled ? c.line : primary ? c.primary : c['line-strong'];
  const tone = disabled ? 'ink-muted' : primary ? 'on-primary' : 'ink';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (sub ? `${label}, ${sub}` : label)}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: buttonSize === 'large' ? size['touch-large'] : size['touch-primary'],
          backgroundColor: background,
          borderColor: border,
          opacity: pressed ? 0.85 : 1,
        },
        block && styles.block,
        dense && styles.dense,
      ]}
      {...rest}>
      <View style={styles.text}>
        {icon ? <MaterialCommunityIcons name={icon} size={24} color={c[tone]} importantForAccessibility="no" accessibilityElementsHidden /> : null}
        <KeepAllText text={label} variant="ui-button" tone={tone} />
        {sub ? <KeepAllText text={sub} variant="ui-body" tone={tone} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: size['touch-min'],
    paddingVertical: spacing['space-2'],
    paddingHorizontal: spacing['space-4'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { alignSelf: 'stretch' },
  dense: { paddingHorizontal: spacing['space-2'] },
  text: { alignItems: 'center', flexShrink: 1 },
});

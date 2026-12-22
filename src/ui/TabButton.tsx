/**
 * 아래 탭 바의 칸 하나(2안). expo-router/ui의 TabTrigger asChild 안에 넣는다.
 * 아이콘 아래에 이름을 둔다. 고른 탭은 채운 아이콘, 굵은 이름, primary 색으로 알린다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { AppText } from './AppText';
import { size, spacing } from './tokens';
import { useTheme } from './useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** [고르지 않았을 때, 골랐을 때] */
export const TAB_ICONS = {
  today: ['white-balance-sunny', 'white-balance-sunny'],
  bible: ['book-open-outline', 'book-open-variant'],
  listen: ['headphones', 'headphones'],
  records: ['bookmark-outline', 'bookmark'],
} satisfies Record<string, [IconName, IconName]>;

type Props = Omit<PressableProps, 'style'> & {
  label: string;
  icon: keyof typeof TAB_ICONS;
  isFocused?: boolean;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function TabButton({ label, icon, isFocused, ref, ...rest }: Props) {
  // TabTrigger(asChild)가 넘기는 기본 style은 쓰지 않는다. 그 style이 아이콘과 이름을 가로로 놓아 버린다.
  const { style: _ignored, ...pressable } = rest as typeof rest & { style?: unknown };
  const { c } = useTheme();
  const tone = isFocused ? 'primary' : 'ink-muted';
  return (
    <Pressable
      ref={ref}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      {...pressable}
      style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.7 : 1 }]}>
      <MaterialCommunityIcons name={TAB_ICONS[icon][isFocused ? 1 : 0]} size={24} color={c[tone]} />
      <AppText variant="ui-caption" tone={tone} style={[styles.label, { fontWeight: isFocused ? '700' : '400' }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, minHeight: size['touch-primary'], alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: spacing['space-1'] },
  label: { textAlign: 'center' },
});

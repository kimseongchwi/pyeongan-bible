/**
 * 아래 탭 바의 칸 하나(디자인 시스템 TabBar). expo-router/ui의 TabTrigger asChild 안에 넣는다.
 * 아이콘과 이름을 함께 두고, 고른 탭은 네 가지로 함께 알린다: 아이콘 뒤 둥근 바탕, 채운 아이콘, 굵은 이름, primary 색.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { AppText } from './AppText';
import { size, spacing } from './tokens';
import { useTheme } from './useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** [고르지 않았을 때, 골랐을 때] */
export const TAB_ICONS = {
  home: ['home-outline', 'home'],
  bible: ['book-open-outline', 'book-open-variant'],
  search: ['magnify', 'magnify'],
  records: ['account-outline', 'account'],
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
      style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.pill}>
        {/* 고른 탭의 둥근 바탕은 따로 그렸다 지운다. 한 View의 바탕색만 바꾸면 Android에서 둥근 모서리가 풀려 네모가 됐다(2026-11-21). */}
        {isFocused ? <View style={[styles.pillBg, { backgroundColor: c['primary-soft'] }]} /> : null}
        <MaterialCommunityIcons name={TAB_ICONS[icon][isFocused ? 1 : 0]} size={26} color={c[tone]} />
      </View>
      <AppText variant="ui-body" tone={tone} style={[styles.label, { fontWeight: isFocused ? '700' : '400' }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, minHeight: size['touch-large'], alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: spacing['space-1'] },
  pill: { width: 60, height: 34, alignItems: 'center', justifyContent: 'center' },
  // 둥근 알약 모양: 모서리를 높이의 절반으로.
  pillBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 17 },
  label: { textAlign: 'center' },
});

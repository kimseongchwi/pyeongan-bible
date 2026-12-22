/** 보고 고르는 칸(2안): 위에 미리 보기(children), 아래에 이름. 고른 칸은 파란 테두리와 연한 바탕이다. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { radius, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { label: string; selected: boolean; onPress: () => void; children: ReactNode };

export function PickTile({ label, selected, onPress, children }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: selected ? c['primary-soft'] : c.surface, borderColor: selected ? c.primary : c.line, borderWidth: selected ? 2 : 1, opacity: pressed ? 0.8 : 1 },
      ]}>
      {children}
      <AppText variant="ui-caption" tone={selected ? 'focus' : 'ink'} style={selected ? styles.bold : undefined}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minHeight: 64, paddingVertical: spacing['space-2'], paddingHorizontal: spacing['space-1'], alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius['radius-md'] },
  bold: { fontWeight: '700' },
});

/**
 * 목록 한 줄: 왼쪽 아이콘, 가운데 이름, 오른쪽 ›. 누르면 그 화면을 연다.
 * 내 정보 목록과 앱 정보 목록이 이 모양을 쓴다(2026-11-21).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { label: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name']; onPress: () => void };

export function MenuRow({ label, icon, onPress }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
      <MaterialCommunityIcons name={icon} size={26} color={c.primary} />
      <AppText variant="ui-button" style={styles.grow}>
        {label}
      </AppText>
      <MaterialCommunityIcons name="chevron-right" size={26} color={c['ink-muted']} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['space-3'],
    minHeight: size['touch-primary'],
    paddingHorizontal: spacing['space-4'],
    paddingVertical: spacing['space-3'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
  grow: { flex: 1 },
});

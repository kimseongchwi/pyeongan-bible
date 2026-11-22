/**
 * 성경 고르기의 한 줄(목업 ③, 2026-11-22): 왼쪽 약칭 표(창·출·삼상…), 책 이름, 장 수, ›.
 * 종이 성경 옆에 붙은 색인 표처럼 약칭을 진한 바탕에 쓴다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = {
  name: string;
  abbr: string;
  /** 예: "50장", "150편" */
  count: string;
  onPress: () => void;
};

export function BookRow({ name, abbr, count, onPress }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.tab, { backgroundColor: c.primary }]}>
        <AppText variant="ui-button" style={{ color: c['on-primary'] }}>
          {abbr}
        </AppText>
      </View>
      <AppText variant="ui-button" style={styles.grow}>
        {name}
      </AppText>
      <AppText tone="ink-muted">{count}</AppText>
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
    paddingLeft: spacing['space-2'],
    paddingRight: spacing['space-4'],
    paddingVertical: spacing['space-2'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
  tab: {
    minWidth: 52,
    minHeight: 40,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius['radius-sm'],
  },
  grow: { flex: 1 },
});

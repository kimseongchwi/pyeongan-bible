/**
 * 읽은 말씀 한 줄: 왼쪽에 장 이름, 오른쪽에 날짜. 누르면 그 장을 연다.
 * 홈·성경 찾기·내 기록의 '읽은 말씀'이 모두 이 모양을 쓴다(2026-11-21 결정).
 */
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { title: string; when: string; onPress: () => void };

export function ChapterRow({ title, when, onPress }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${when}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
      <AppText variant="ui-button">{title}</AppText>
      <AppText tone="ink-muted">{when}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing['space-3'],
    minHeight: size['touch-primary'],
    paddingHorizontal: spacing['space-4'],
    paddingVertical: spacing['space-3'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
});

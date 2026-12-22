/** 알약 칩(2안): 거르기·범위 고르기·최근 낱말. 고른 칩은 진한 바탕이다. 높이는 36이고 누르는 곳은 hitSlop으로 44를 채운다. */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  accessibilityLabel?: string;
  role?: 'button' | 'tab';
};

export function Chip({ label, selected = false, onPress, icon, accessibilityLabel, role = 'button' }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [styles.chip, { backgroundColor: selected ? c.ink : c.surface, borderColor: selected ? c.ink : c.line, opacity: pressed ? 0.8 : 1 }]}>
      {icon ? <MaterialCommunityIcons name={icon} size={16} color={selected ? c.paper : c['ink-muted']} /> : null}
      <AppText variant="ui-caption" style={[styles.label, { color: selected ? c.paper : c.ink }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: spacing['space-4'] - 2, borderWidth: 1, borderRadius: 18 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});

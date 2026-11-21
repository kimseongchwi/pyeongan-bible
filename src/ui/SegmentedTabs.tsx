/** 같은 줄에 놓인 몇 개 중 하나 고르기(디자인 시스템 TestamentTabs·SegmentedButtons). 고른 것은 ✓와 진한 바탕. */
import { Pressable, StyleSheet, View } from 'react-native';

import { KeepAllText } from './KeepAllText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** 한 줄에 몇 개씩 놓을지. 넷 이상이면 2를 주어 두 줄로 놓는다(좁은 폰에서 글자가 쪼개지지 않게). */
  columns?: number;
};

export function SegmentedTabs<T extends string>({ options, value, onChange, accessibilityLabel, columns }: Props<T>) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={[styles.row, columns ? styles.wrap : null]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [
              styles.tab,
              columns ? { flexGrow: 1, flexBasis: `${Math.floor(100 / columns) - 3}%` } : null,
              { backgroundColor: on ? c.primary : c.surface, borderColor: on ? c.primary : c['line-strong'], opacity: pressed ? 0.85 : 1 },
            ]}>
            <KeepAllText text={on ? `✓ ${o.label}` : o.label} tone={on ? 'on-primary' : 'ink'} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  wrap: { flexWrap: 'wrap' },
  tab: {
    flex: 1,
    minHeight: size['touch-primary'],
    paddingHorizontal: spacing['space-2'],
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
});

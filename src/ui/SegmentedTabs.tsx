/** 같은 줄에 놓인 몇 개 중 하나 고르기(2안: 알약 칩). 고른 것은 진한 바탕이다. */
import { StyleSheet, View } from 'react-native';

import { Chip } from './Chip';
import { spacing } from './tokens';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

export function SegmentedTabs<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={styles.row}>
      {options.map((o) => (
        <Chip key={o.value} role="tab" label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] } });

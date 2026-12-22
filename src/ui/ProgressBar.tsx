/** 얇은 진행 막대(2안). value는 0~1. */
import { StyleSheet, View } from 'react-native';

import { useTheme } from './useTheme';

type Props = { value: number; accessibilityLabel: string; height?: number };

export function ProgressBar({ value, accessibilityLabel, height = 6 }: Props) {
  const { c } = useTheme();
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: c.sepia }]}>
      <View style={{ width: `${percent}%`, height: '100%', borderRadius: height / 2, backgroundColor: c.primary }} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { overflow: 'hidden' } });

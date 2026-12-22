/**
 * 눈금으로 고르는 단계(2안, 본문 글자 크기). 눈금을 누르면 그 단계가 된다.
 * 화면 읽기에는 조절 칸 하나로 보이고, 위·아래로 쓸어 한 단계씩 바꾼다.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { size } from './tokens';
import { useTheme } from './useTheme';

type Props = { value: number; min: number; max: number; onChange: (value: number) => void; accessibilityLabel: string };

export function StepTrack({ value, min, max, onChange, accessibilityLabel }: Props) {
  const { c } = useTheme();
  const count = max - min + 1;
  const half = 100 / count / 2;
  const filled = ((value - min) / (count - 1)) * (100 - half * 2);
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: `${count}단계 가운데 ${value - min + 1}단계` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment' && value < max) onChange(value + 1);
        if (e.nativeEvent.actionName === 'decrement' && value > min) onChange(value - 1);
      }}
      style={styles.track}>
      <View style={[styles.line, { left: `${half}%`, right: `${half}%`, backgroundColor: c.sepia }]} />
      <View style={[styles.line, { left: `${half}%`, width: `${filled}%`, backgroundColor: c.primary }]} />
      {Array.from({ length: count }, (_, i) => {
        const step = min + i;
        const on = step === value;
        return (
          <Pressable key={step} onPress={() => onChange(step)} style={styles.cell}>
            <View
              style={
                on
                  ? [styles.thumb, { backgroundColor: c.surface, borderColor: c.primary }]
                  : [styles.dot, { backgroundColor: step < value ? c.primary : c['line-strong'] }]
              }
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, flexDirection: 'row', alignItems: 'center', height: size['touch-min'] },
  line: { position: 'absolute', height: 4, borderRadius: 2 },
  cell: { flex: 1, height: size['touch-min'], alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  thumb: { width: 24, height: 24, borderRadius: 12, borderWidth: 2 },
});

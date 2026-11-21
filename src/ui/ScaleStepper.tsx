/** [작게] 단계 [크게] (디자인 시스템 ScaleStepper). 슬라이더 대신 쓴다. */
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { spacing } from './tokens';

type Props = { label: string; value: number; min: number; max: number; onChange: (value: number) => void };

export function ScaleStepper({ label, value, min, max, onChange }: Props) {
  return (
    <View style={styles.box} accessibilityLabel={`${label} 크기`}>
      <AppText variant="ui-title">{label}</AppText>
      <View style={styles.row}>
        <View style={styles.grow}>
          <BigButton block label="작게" accessibilityLabel={`${label} 작게`} disabled={value <= min} onPress={() => onChange(value - 1)} />
        </View>
        <AppText variant="ui-button" accessibilityLiveRegion="polite" style={styles.value}>
          {`${value} / ${max}`}
        </AppText>
        <View style={styles.grow}>
          <BigButton block label="크게" accessibilityLabel={`${label} 크게`} disabled={value >= max} onPress={() => onChange(value + 1)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'] },
  grow: { flex: 1 },
  value: { minWidth: 64, textAlign: 'center' },
});

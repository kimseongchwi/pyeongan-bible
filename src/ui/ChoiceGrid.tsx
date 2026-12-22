/**
 * 고르는 칸들의 격자(2안: 테두리 없는 칸. 장·절 격자는 같은 열 수로 둔다). 칸은 44dp 이상, 고른 칸은 색으로 알린다.
 * kind="book": 고른 칸이 연한 바탕, kind="number": 고른 칸이 진한 바탕.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { KeepAllText } from './KeepAllText';
import { size, spacing } from './tokens';
import { useTheme } from './useTheme';

export type Choice = { key: string; label: string; accessibilityLabel?: string };

type Props = {
  choices: Choice[];
  columns: number;
  selectedKey?: string;
  kind?: 'book' | 'number';
  onSelect: (key: string) => void;
};

export function ChoiceGrid({ choices, columns, selectedKey, kind = 'book', onSelect }: Props) {
  const { c } = useTheme();
  return (
    <View style={styles.grid}>
      {choices.map((choice) => {
        const on = choice.key === selectedKey;
        const strong = on && kind === 'number';
        return (
          <View key={choice.key} style={[styles.cell, { width: `${100 / columns}%` }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={choice.accessibilityLabel ?? choice.label}
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(choice.key)}
              style={({ pressed }) => [
                styles.choice,
                {
                  backgroundColor: strong ? c.primary : on ? c['primary-soft'] : c.surface,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <KeepAllText text={on && kind === 'book' ? `✓ ${choice.label}` : choice.label} tone={strong ? 'on-primary' : 'ink'} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -3 },
  cell: { padding: 3 },
  choice: {
    minHeight: size['touch-min'],
    paddingHorizontal: spacing['space-1'],
    paddingVertical: spacing['space-2'],
    justifyContent: 'center',
    borderRadius: 12,
  },
});

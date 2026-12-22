/** 흰 카드(2안): 모서리 20, 얇은 테두리. 화면의 묶음 하나를 담는다. onPress를 주면 누를 수 있다. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { children: ReactNode; onPress?: () => void; accessibilityLabel?: string; style?: StyleProp<ViewStyle> };

export function Card({ children, onPress, accessibilityLabel, style }: Props) {
  const { c } = useTheme();
  const look = [styles.card, { backgroundColor: c.surface, borderColor: c.line }, style];
  if (!onPress) return <View style={look}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [look, { opacity: pressed ? 0.85 : 1 }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing['space-3'], padding: spacing.gutter, borderWidth: 1, borderRadius: radius['radius-lg'] },
});

/**
 * 화면 머리글(2안).
 * - 탭의 첫 화면(onBack 없음): 큰 제목 한 줄, 오른쪽에 right(버튼 등).
 * - 그 밖: 왼쪽에 뒤로 가기(꺾쇠, 화면 읽기 문구 "뒤로 가기"), 이어서 제목. 방금 있던 화면으로 간다.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { title: string; onBack?: () => void; right?: ReactNode; /** 큰 제목 위의 작은 글(예: 오늘 날짜) */ caption?: string };

export function ScreenHeader({ title, onBack, right, caption }: Props) {
  const { c } = useTheme();
  return (
    <View style={[styles.bar, onBack ? styles.sub : styles.root, { backgroundColor: c.paper }]}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={onBack} hitSlop={8} style={({ pressed }) => [styles.back, { opacity: pressed ? 0.6 : 1 }]}>
          <MaterialCommunityIcons name="chevron-left" size={30} color={c.ink} />
        </Pressable>
      ) : null}
      <View style={styles.title}>
        {caption ? (
          <AppText variant="ui-caption" tone="ink-muted">
            {caption}
          </AppText>
        ) : null}
        <AppText variant={onBack ? 'ui-title' : 'ui-headline'} accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-1'], minHeight: size['touch-large'] },
  root: { paddingTop: spacing['space-3'], paddingBottom: spacing['space-2'], paddingHorizontal: spacing.gutter },
  sub: { paddingVertical: spacing['space-1'], paddingLeft: spacing['space-2'], paddingRight: spacing.gutter },
  back: { width: size['touch-min'], height: size['touch-min'], alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
});

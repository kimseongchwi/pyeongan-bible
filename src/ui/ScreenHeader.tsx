/**
 * 화면 머리글(디자인 시스템 ScreenHeader). 두 줄로 놓는다.
 * - 윗줄: [‹ 뒤로 가기](테두리 없는 글자 버튼, primary 색, 높이 48, 꺾쇠는 글자와 같은 높이). 방금 있던 화면으로 간다. onBack이 없으면 줄째 없다(탭 바의 첫 화면).
 * - 아랫줄: 제목(왼쪽 맞춤). 좁은 폰에서도 돌아가기와 제목이 서로 밀어내지 않는다.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { KeepAllText } from './KeepAllText';
import { uiMetrics } from './scale';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { title: string; onBack?: () => void };

const backLabel = '뒤로 가기';
// 아이콘 글꼴의 꺾쇠는 칸보다 작게 그려져서, 글자(ui-button)보다 조금 크게 잡아야 같은 높이로 보인다.
const chevronSize = Math.round(uiMetrics('ui-button').lineHeight);

export function ScreenHeader({ title, onBack }: Props) {
  const { c } = useTheme();
  return (
    <View style={[styles.bar, { borderBottomColor: c.line, backgroundColor: c.paper }]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.back, { opacity: pressed ? 0.7 : 1 }]}>
          {/* 꺾쇠는 '뒤로 가기' 글자와 같은 높이로, 글자 가운데에 맞춘다. */}
          <MaterialCommunityIcons name="chevron-left" size={chevronSize} color={c.primary} style={styles.chevron} />
          <KeepAllText text={backLabel} tone="primary" />
        </Pressable>
      ) : null}
      <AppText variant="ui-title" accessibilityRole="header">
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: spacing['space-1'], paddingTop: spacing['space-2'], paddingBottom: spacing['space-3'], paddingHorizontal: spacing.gutter, borderBottomWidth: 1 },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing['space-1'],
    minHeight: size['touch-min'],
    minWidth: size['touch-min'],
    marginLeft: -spacing['space-2'],
    paddingHorizontal: spacing['space-2'],
    borderRadius: radius['radius-md'],
  },
  // 아이콘 칸의 왼쪽 여백만큼 당겨 글자와 붙인다.
  chevron: { marginLeft: -6, marginRight: -4 },
});

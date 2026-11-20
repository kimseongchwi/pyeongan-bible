/**
 * 화면 머리글(디자인 시스템 ScreenHeader). 두 줄로 놓는다.
 * - 윗줄: 돌아가기(테두리 없는 글자 버튼 "‹ 장 목록", primary 색, 높이 48). backLabel이 없으면 줄째 없다(탭 바의 첫 화면).
 * - 아랫줄: 제목(왼쪽 맞춤). 좁은 폰에서도 돌아가기 이름과 제목이 서로 밀어내지 않는다.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { KeepAllText } from './KeepAllText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { title: string; backLabel?: string; onBack?: () => void };

export function ScreenHeader({ title, backLabel, onBack }: Props) {
  const { c } = useTheme();
  return (
    <View style={[styles.bar, { borderBottomColor: c.line, backgroundColor: c.paper }]}>
      {backLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.back, { opacity: pressed ? 0.7 : 1 }]}>
          <AppText variant="ui-title" tone="primary" style={styles.chevron}>
            ‹
          </AppText>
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
  chevron: { fontSize: 32, lineHeight: 36 },
});

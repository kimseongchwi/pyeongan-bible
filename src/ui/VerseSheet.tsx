/**
 * 절 메뉴(2안 ③). 절을 누르면 화면 아래에서 올라오는 시트.
 * - 위: 형광펜 색(노란색·초록색·파란색)과 지우기. 지금 칠한 색에는 ✓.
 * - 아래: 책갈피·메모·말씀 카드·복사·공유·이 절부터 듣기(여섯 칸, 말씀 카드는 2026-12-23).
 * - 바깥을 누르거나 [닫기]를 누르면 닫힌다. 위쪽 손잡이(제목 줄 포함)를 아래로 끌어도 닫힌다.
 * 데이터에는 닿지 않고, 누른 것을 화면에 알려 주기만 한다.
 */
import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';
import { Icon, type IconName } from './Icon';

export type VerseAction = 'bookmark' | 'memo' | 'card' | 'copy' | 'share' | 'listen';
export type HighlightChoice = 'yellow' | 'green' | 'blue';

const COLORS: { value: HighlightChoice; label: string }[] = [
  { value: 'yellow', label: '노란색' },
  { value: 'green', label: '초록색' },
  { value: 'blue', label: '파란색' },
];


type Props = {
  /** 예: "요한복음 3:16". 없으면 닫혀 있다. */
  title: string | null;
  bookmarked: boolean;
  /** 지금 칠한 색(없으면 null) */
  highlight: HighlightChoice | null;
  hasNote: boolean;
  onAction: (action: VerseAction) => void;
  /** 색을 고르거나(null이면 형광펜 지우기) */
  onHighlight: (color: HighlightChoice | null) => void;
  onClose: () => void;
};

export function VerseSheet({ title, bookmarked, highlight, hasNote, onAction, onHighlight, onClose }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();

  // 손잡이를 아래로 끌면 시트가 따라 내려오고, 충분히(80) 끌거나 빠르게 내리면 닫힌다. 덜 끌면 제자리로 돌아온다.
  const [drag] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (title !== null) drag.setValue(0);
  }, [title, drag]);
  const pan = useMemo(
    () =>
      PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 80 || g.vy > 0.8) onClose();
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [drag, onClose],
  );

  const actions: { key: VerseAction; label: string; icon: IconName }[] = [
    { key: 'bookmark', label: bookmarked ? '책갈피 빼기' : '책갈피', icon: bookmarked ? 'bookmark' : 'bookmark' },
    { key: 'memo', label: hasNote ? '메모 보기' : '메모', icon: 'edit' },
    { key: 'card', label: '말씀 카드', icon: 'image' },
    { key: 'copy', label: '복사', icon: 'copy' },
    { key: 'share', label: '공유', icon: 'share-2' },
    { key: 'listen', label: '이 절부터 듣기', icon: 'play' },
  ];

  return (
    <Modal visible={title !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} style={styles.backdrop} />
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: Math.max(insets.bottom, spacing['space-4']), transform: [{ translateY: drag }] }]}>
          <View {...pan.panHandlers} style={styles.grip}>
          <View style={[styles.handle, { backgroundColor: c['line-strong'] }]} />
          <View style={styles.head}>
            <AppText variant="ui-title" accessibilityRole="header" style={styles.grow}>
              {title}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={8} style={({ pressed }) => [styles.close, { backgroundColor: c.sepia, opacity: pressed ? 0.7 : 1 }]}>
              <Icon name="x" size={20} color={c.ink} />
            </Pressable>
          </View>
          </View>

          <View style={styles.colors}>
            {COLORS.map((o) => {
              const on = highlight === o.value;
              return (
                <Pressable
                  key={o.value}
                  accessibilityRole="button"
                  accessibilityLabel={on ? `형광펜 ${o.label}, 지금 칠한 색` : `형광펜 ${o.label}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => onHighlight(o.value)}
                  style={({ pressed }) => [styles.swatch, { backgroundColor: c[`hl-${o.value}`], borderColor: on ? c.ink : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                  {on ? <Icon name="check" size={22} color={c.ink} /> : null}
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="형광펜 지우기"
              accessibilityState={{ disabled: highlight === null }}
              disabled={highlight === null}
              onPress={() => onHighlight(null)}
              style={({ pressed }) => [styles.erase, { borderColor: c['line-strong'], opacity: highlight === null ? 0.45 : pressed ? 0.7 : 1 }]}>
              <Icon name="delete" size={20} color={c.ink} />
              <AppText variant="ui-caption">지우기</AppText>
            </Pressable>
          </View>

          <View style={styles.grid}>
            {actions.map((a) => (
              <Pressable
                key={a.key}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={() => onAction(a.key)}
                style={({ pressed }) => [styles.action, { backgroundColor: c.paper, opacity: pressed ? 0.7 : 1 }]}>
                <Icon name={a.icon} size={24} color={c.primary} />
                <AppText variant="ui-caption" style={styles.center}>
                  {a.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(18,22,28,0.35)' },
  sheet: { gap: spacing['space-4'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-2'], borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 16 },
  grip: { gap: spacing['space-4'], marginTop: -spacing['space-2'], paddingTop: spacing['space-2'] },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'] },
  grow: { flex: 1 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  colors: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'] },
  swatch: { width: size['touch-primary'], height: size['touch-primary'], borderRadius: size['touch-primary'] / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  erase: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: size['touch-primary'], paddingHorizontal: spacing['space-3'], marginLeft: 'auto', borderWidth: 1, borderRadius: size['touch-primary'] / 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  action: { flexGrow: 1, flexBasis: '30%', minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 6, padding: spacing['space-2'], borderRadius: radius['radius-md'] },
  center: { textAlign: 'center' },
});

/**
 * 절 메뉴(디자인 시스템 VerseActionSheet). 절을 누르면 아래에서 올라온다.
 * 버튼은 책갈피·형광펜·메모·복사·공유·듣기(이 절부터) 여섯 개(쉬운 설명은 옛말 풀이를 만들 때 더한다).
 * [형광펜]을 누르면 같은 자리에서 색 고르기(노란색·초록색·파란색·형광펜 지우기)로 바뀐다(목업 ⑤-2).
 * 데이터에는 닿지 않고, 누른 것을 화면에 알려 주기만 한다.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { KeepAllText } from './KeepAllText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

export type VerseAction = 'bookmark' | 'memo' | 'copy' | 'share' | 'listen';
export type HighlightChoice = 'yellow' | 'green' | 'blue';

const COLOR_LABELS: Record<HighlightChoice, string> = { yellow: '노란색', green: '초록색', blue: '파란색' };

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

export function VerseActionSheet({ title, bookmarked, highlight, hasNote, onAction, onHighlight, onClose }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  const close = () => {
    setPicking(false);
    onClose();
  };

  // 칸 글자는 작은 휴대폰(360dp)에서도 한 줄에 들게 짧게 쓴다. 자세한 뜻은 화면 읽기 문구(a11y)로 알려 준다.
  const actions: { key: VerseAction | 'highlight'; icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; a11y?: string }[] = [
    { key: 'bookmark', icon: bookmarked ? 'bookmark-remove-outline' : 'bookmark-outline', label: bookmarked ? '책갈피 빼기' : '책갈피' },
    { key: 'highlight', icon: 'marker', label: '형광펜' },
    { key: 'memo', icon: 'note-edit-outline', label: hasNote ? '메모 보기' : '메모' },
    { key: 'copy', icon: 'content-copy', label: '복사' },
    { key: 'share', icon: 'share-variant-outline', label: '공유' },
    { key: 'listen', icon: 'volume-high', label: '듣기', a11y: '이 절부터 듣기' },
  ];

  const tile = (key: string, label: string, onPress: () => void, top: React.ReactNode, selected = false, a11y = label) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { borderColor: selected ? c.primary : c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 },
      ]}>
      {top}
      <KeepAllText variant="ui-button" text={label} />
    </Pressable>
  );

  return (
    <Modal visible={title !== null} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="메뉴 닫기" style={styles.backdrop} onPress={close} />
      <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.line, paddingBottom: Math.max(insets.bottom, spacing['space-4']) }]}>
        <AppText variant="ui-title" accessibilityRole="header">
          {picking ? `${title} · 형광펜` : title}
        </AppText>
        {picking ? (
          <>
            <View style={styles.grid}>
              {(Object.keys(COLOR_LABELS) as HighlightChoice[]).map((color) =>
                tile(
                  color,
                  COLOR_LABELS[color],
                  () => {
                    setPicking(false);
                    onHighlight(color);
                  },
                  <View style={[styles.swatch, { backgroundColor: c[`hl-${color}`] }]} />,
                  highlight === color,
                ),
              )}
            </View>
            {highlight ? (
              <BigButton
                block
                label="형광펜 지우기"
                onPress={() => {
                  setPicking(false);
                  onHighlight(null);
                }}
              />
            ) : null}
          </>
        ) : (
          <View style={styles.grid}>
            {actions.map(({ a11y, ...a }) =>
              tile(a.key, a.label, () => (a.key === 'highlight' ? setPicking(true) : onAction(a.key)), <MaterialCommunityIcons name={a.icon} size={28} color={c.primary} />, false, a11y ?? a.label),
            )}
          </View>
        )}
        <BigButton block label="닫기" onPress={close} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  sheet: {
    gap: spacing['space-4'],
    paddingTop: spacing['space-6'],
    paddingHorizontal: spacing.gutter,
    borderTopLeftRadius: radius['radius-lg'],
    borderTopRightRadius: radius['radius-lg'],
    borderWidth: 1,
    borderBottomWidth: 0,
    elevation: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  action: {
    flexBasis: '31%',
    flexGrow: 1,
    minHeight: size['touch-large'],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['space-1'],
    paddingVertical: spacing['space-2'],
    paddingHorizontal: spacing['space-1'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
  swatch: { width: 40, height: 16, borderRadius: 4 },
});

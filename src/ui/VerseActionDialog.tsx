/**
 * 절 메뉴(목업 ⑤, 2026-11-22). 절을 누르면 화면 가운데에 대화 상자가 뜨고, 할 일을 한 줄씩 늘어놓는다.
 * 줄은 책갈피·형광펜·메모·복사·공유·이 절부터 듣기 여섯 개(쉬운 설명은 옛말 풀이를 만들 때 더한다).
 * [형광펜]을 누르면 같은 상자에서 색 고르기(노란색·초록색·파란색·형광펜 지우기)로 바뀐다(목업 ⑤-2).
 * 데이터에는 닿지 않고, 누른 것을 화면에 알려 주기만 한다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

export type VerseAction = 'bookmark' | 'memo' | 'copy' | 'share' | 'listen';
export type HighlightChoice = 'yellow' | 'green' | 'blue';

const COLOR_LABELS: Record<HighlightChoice, string> = { yellow: '노란색', green: '초록색', blue: '파란색' };

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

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

export function VerseActionDialog({ title, bookmarked, highlight, hasNote, onAction, onHighlight, onClose }: Props) {
  const { c } = useTheme();
  const [picking, setPicking] = useState(false);
  const close = () => {
    setPicking(false);
    onClose();
  };

  const icon = (name: IconName) => <MaterialCommunityIcons name={name} size={26} color={c.primary} />;

  const row = (key: string, label: string, onPress: () => void, left: ReactNode, opts: { selected?: boolean; more?: boolean } = {}) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLabel={opts.selected ? `${label}, 지금 칠한 색` : label}
      accessibilityState={{ selected: opts.selected ?? false }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: opts.selected ? c.primary : c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 },
      ]}>
      <View style={styles.left}>{left}</View>
      <AppText variant="ui-button" style={styles.grow}>
        {label}
      </AppText>
      {opts.selected ? (
        <AppText variant="ui-button" tone="primary">
          ✓ 칠함
        </AppText>
      ) : null}
      {opts.more ? <MaterialCommunityIcons name="chevron-right" size={26} color={c['ink-muted']} /> : null}
    </Pressable>
  );

  const pickColor = (color: HighlightChoice | null) => {
    setPicking(false);
    onHighlight(color);
  };

  return (
    <Modal visible={title !== null} transparent animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="메뉴 닫기" style={StyleSheet.absoluteFill} onPress={close} />
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: c.surface, borderColor: c.line }]}>
          <ScrollView contentContainerStyle={styles.body} bounces={false}>
            <AppText variant="ui-title" accessibilityRole="header" style={styles.title}>
              {picking ? `${title} · 형광펜` : title}
            </AppText>
            {picking ? (
              <>
                {(Object.keys(COLOR_LABELS) as HighlightChoice[]).map((color) =>
                  row(color, COLOR_LABELS[color], () => pickColor(color), <View style={[styles.swatch, { backgroundColor: c[`hl-${color}`] }]} />, {
                    selected: highlight === color,
                  }),
                )}
                {highlight ? row('clear', '형광펜 지우기', () => pickColor(null), icon('eraser')) : null}
              </>
            ) : (
              <>
                {row('bookmark', bookmarked ? '책갈피 빼기' : '책갈피', () => onAction('bookmark'), icon(bookmarked ? 'bookmark-remove-outline' : 'bookmark-outline'))}
                {row('highlight', '형광펜', () => setPicking(true), icon('marker'), { more: true })}
                {row('memo', hasNote ? '메모 보기' : '메모', () => onAction('memo'), icon('note-edit-outline'))}
                {row('copy', '복사', () => onAction('copy'), icon('content-copy'))}
                {row('share', '공유', () => onAction('share'), icon('share-variant-outline'))}
                {row('listen', '이 절부터 듣기', () => onAction('listen'), icon('volume-high'))}
              </>
            )}
            <View style={styles.close}>
              <BigButton block label="닫기" onPress={close} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.gutter, backgroundColor: 'rgba(0,0,0,0.35)' },
  dialog: { width: '100%', maxWidth: 480, maxHeight: '90%', borderWidth: 1, borderRadius: radius['radius-lg'], elevation: 12, overflow: 'hidden' },
  body: { gap: spacing['space-2'], padding: spacing['space-4'], paddingTop: spacing.gutter },
  title: { marginHorizontal: spacing['space-1'], marginBottom: spacing['space-2'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['space-3'],
    minHeight: size['touch-primary'],
    paddingHorizontal: spacing['space-4'],
    paddingVertical: spacing['space-3'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
  left: { width: 28, alignItems: 'center' },
  grow: { flex: 1 },
  swatch: { width: 28, height: 16, borderRadius: 4 },
  close: { marginTop: spacing['space-2'] },
});

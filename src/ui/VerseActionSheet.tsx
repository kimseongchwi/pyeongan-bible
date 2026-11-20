/**
 * 절 메뉴(디자인 시스템 VerseActionSheet). 절을 누르면 아래에서 올라온다.
 * MVP에는 책갈피·복사·보내기만 둔다. 형광펜·메모(V1)와 쉬운 설명(V1·V2)은 그때 더한다.
 * 데이터에는 닿지 않고, 누른 것을 화면에 알려 주기만 한다.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { KeepAllText } from './KeepAllText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

export type VerseAction = 'bookmark' | 'copy' | 'share';

type Props = {
  /** 예: "요한복음 3:16 (개역한글)". 없으면 닫혀 있다. */
  title: string | null;
  bookmarked: boolean;
  onAction: (action: VerseAction) => void;
  onClose: () => void;
};

export function VerseActionSheet({ title, bookmarked, onAction, onClose }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const actions: { key: VerseAction; icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string }[] = [
    { key: 'bookmark', icon: bookmarked ? 'bookmark-remove-outline' : 'bookmark-outline', label: bookmarked ? '책갈피 빼기' : '책갈피' },
    { key: 'copy', icon: 'content-copy', label: '복사' },
    { key: 'share', icon: 'share-variant-outline', label: '보내기' },
  ];

  return (
    <Modal visible={title !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="메뉴 닫기" style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.line, paddingBottom: Math.max(insets.bottom, spacing['space-4']) }]}>
        <AppText variant="ui-title" accessibilityRole="header">
          {title}
        </AppText>
        <View style={styles.grid}>
          {actions.map((a) => (
            <Pressable
              key={a.key}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => onAction(a.key)}
              style={({ pressed }) => [styles.action, { borderColor: c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
              <MaterialCommunityIcons name={a.icon} size={28} color={c.primary} />
              <KeepAllText variant="ui-button" text={a.label} />
            </Pressable>
          ))}
        </View>
        <BigButton block label="닫기" onPress={onClose} />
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
  grid: { flexDirection: 'row', gap: spacing['space-2'] },
  action: {
    flex: 1,
    minHeight: size['touch-large'],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['space-1'],
    paddingVertical: spacing['space-2'],
    paddingHorizontal: spacing['space-1'],
    borderWidth: 2,
    borderRadius: radius['radius-md'],
  },
});

/**
 * 되돌리기 띠(디자인 시스템 UndoSnackbar). 화면 아래에 정해진 시간(기본 10초) 동안 보이고 저절로 사라진다.
 * 확인 창("정말 지울까요?") 대신 쓴다. 화면 읽기 기능이 바로 읽도록 상태 알림으로 둔다.
 * 같은 띠를 새 내용으로 다시 띄우려면 key를 바꾼다.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = {
  message: string;
  /** 없으면 알림만 보여 준다(예: "복사했어요") */
  onUndo?: () => void;
  /** 시간이 다 됐거나 되돌리기를 누른 뒤 */
  onClose: () => void;
  seconds?: number;
};

export function UndoSnackbar({ message, onUndo, onClose, seconds = onUndo ? 10 : 3 }: Props) {
  const { c } = useTheme();
  const [left, setLeft] = useState(seconds);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const timer = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left <= 0) close.current();
  }, [left]);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.bar, { backgroundColor: c.snackbar }]}>
      <AppText tone="on-snackbar" style={styles.message}>
        {message}
      </AppText>
      {onUndo ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`되돌리기, ${Math.max(left, 0)}초 남음`}
          onPress={() => {
            onUndo();
            onClose();
          }}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
          <AppText variant="ui-button" tone="snackbar-action">
            되돌리기 ({Math.max(left, 0)}초)
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // 좁은 화면에서도 문구와 [되돌리기]를 한 줄에 둔다. 문구가 길면 문구 칸 안에서만 줄을 바꾼다.
    gap: spacing['space-2'],
    marginHorizontal: spacing['space-2'],
    marginBottom: spacing['space-2'],
    paddingLeft: spacing['space-4'],
    paddingRight: spacing['space-2'],
    paddingVertical: spacing['space-1'],
    minHeight: size['touch-primary'],
    borderRadius: radius['radius-md'],
  },
  message: { flex: 1, paddingVertical: spacing['space-2'] },
  action: { flexShrink: 0, minHeight: size['touch-min'], justifyContent: 'center', paddingHorizontal: spacing['space-2'] },
});

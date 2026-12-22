/**
 * 한 줄 입력칸(2안: 알약 모양). 성경 찾기·검색 등 모든 입력칸이 같은 모양과 크기를 쓴다. 여러 줄(메모)은 둥근 카드 모양이다.
 * 글자 크기는 버튼 글자(ui-button)와 같고, 본문 글자 단계를 바꿔도 그대로다(메뉴·버튼 글자 고정, 2026-11-20 결정).
 * minWidth 0: 좁은 화면에서 줄어들어 옆 버튼을 밀어내지 않는다.
 * onClear를 주면 글이 있을 때 입력칸 안 오른쪽 끝에 [지우기]가 보인다(아이콘만 두지 않고 글자로, 2026-11-21).
 */
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from './AppText';
import { MAX_SYSTEM_FONT_MULTIPLIER, uiMetrics } from './scale';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'maxFontSizeMultiplier'> & {
  accessibilityLabel: string;
  /** 입력칸 안 [지우기]를 눌렀을 때 */
  onClear?: () => void;
  /** [지우기]의 화면 읽기 문구(기본 "지우기") */
  clearLabel?: string;
};

const fontSize = uiMetrics('ui-button').fontSize;

export function TextField({ onClear, clearLabel, ...props }: Props) {
  const { c } = useTheme();
  const showClear = !!onClear && !!props.value;
  const input = (
    <TextInput
      {...props}
      placeholderTextColor={c['ink-muted']}
      maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
      style={[
        styles.input,
        props.multiline && styles.multiline,
        showClear && styles.withClear,
        { fontSize, color: c.ink, borderColor: c.line, backgroundColor: c.surface },
      ]}
    />
  );
  if (!onClear) return input;
  return (
    <View style={styles.wrap}>
      {input}
      {showClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearLabel ?? '지우기'}
          onPress={onClear}
          hitSlop={4}
          style={({ pressed }) => [styles.clear, { opacity: pressed ? 0.6 : 1 }]}>
          <AppText tone="ink-muted" style={styles.clearText}>
            지우기
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, minWidth: 0, minHeight: size['touch-primary'] + 2, paddingHorizontal: spacing.gutter - 2, borderWidth: 1, borderRadius: radius['radius-pill'] },
  // 여러 줄(메모): 넉넉한 높이, 위에서부터 쓴다.
  multiline: { flex: 0, minHeight: 220, paddingVertical: spacing['space-4'], borderRadius: radius['radius-lg'], textAlignVertical: 'top', lineHeight: Math.round(fontSize * 1.5) },
  wrap: { flex: 1, minWidth: 0, flexDirection: 'row' },
  // [지우기] 자리만큼 글이 들어가지 않게 오른쪽을 비운다.
  withClear: { paddingRight: 76 },
  clear: { position: 'absolute', right: 2, top: 2, bottom: 2, minWidth: size['touch-min'], paddingHorizontal: spacing['space-3'], justifyContent: 'center' },
  clearText: { textDecorationLine: 'underline' },
});

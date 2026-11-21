/**
 * 한 줄 입력칸. 성경 찾기·검색 등 모든 입력칸이 같은 모양과 크기를 쓴다.
 * 글자 크기는 버튼 글자(ui-button)와 같고, 본문 글자 단계를 바꿔도 그대로다(메뉴·버튼 글자 고정, 2026-11-20 결정).
 * minWidth 0: 좁은 화면에서 줄어들어 옆 버튼을 밀어내지 않는다.
 */
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { MAX_SYSTEM_FONT_MULTIPLIER, uiMetrics } from './scale';
import { radius, size, spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'maxFontSizeMultiplier'> & { accessibilityLabel: string };

const fontSize = uiMetrics('ui-button').fontSize;

export function TextField(props: Props) {
  const { c } = useTheme();
  return (
    <TextInput
      {...props}
      placeholderTextColor={c['ink-muted']}
      maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
      style={[styles.input, props.multiline && styles.multiline, { fontSize, color: c.ink, borderColor: c['line-strong'], backgroundColor: c.surface }]}
    />
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, minWidth: 0, minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], borderWidth: 2, borderRadius: radius['radius-md'] },
  // 여러 줄(메모): 넉넉한 높이, 위에서부터 쓴다.
  multiline: { flex: 0, minHeight: 200, paddingVertical: spacing['space-3'], textAlignVertical: 'top', lineHeight: Math.round(fontSize * 1.5) },
});

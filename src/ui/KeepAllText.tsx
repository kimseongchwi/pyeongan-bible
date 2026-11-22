/**
 * 낱말 중간에서 줄을 바꾸지 않는 글자(CSS의 word-break: keep-all과 같은 효과).
 * 안드로이드는 한글을 글자 단위로 끊어 "아주 크 / 게"처럼 되므로, 낱말마다 따로 그려 낱말 사이에서만 줄을 바꾼다.
 * 버튼·탭처럼 짧은 글(가운데 정렬)과 짧은 안내 문단(align="start")에 쓴다. 성경 본문 같은 긴 글에는 쓰지 않는다.
 */
import { StyleSheet, View } from 'react-native';

import { AppText, type AppTextVariant } from './AppText';
import type { ColorName } from './tokens';

type Props = {
  text: string;
  variant?: AppTextVariant;
  tone?: ColorName;
  /** center(기본): 버튼 글자. start: 왼쪽부터 채우는 안내 문단이고, 화면 읽기가 글 전체를 한 번에 읽는다. */
  align?: 'center' | 'start';
};

export function KeepAllText({ text, variant = 'ui-button', tone = 'ink', align = 'center' }: Props) {
  const words = text.split(/\s+/).filter(Boolean);
  const start = align === 'start';
  return (
    // 버튼 안에서는 바깥(BigButton의 accessibilityLabel)이 글 전체를 읽는다. 문단으로 쓸 때는 이 상자가 글 전체를 읽는다.
    <View
      style={[styles.row, start && styles.start]}
      {...(start
        ? { accessible: true, accessibilityRole: 'text' as const, accessibilityLabel: text }
        : { importantForAccessibility: 'no-hide-descendants' as const, accessibilityElementsHidden: true })}>
      {words.map((word, i) => (
        <AppText key={i} variant={variant} tone={tone} style={start ? undefined : styles.word}>
          {word}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 6 },
  start: { justifyContent: 'flex-start', columnGap: 5 },
  word: { textAlign: 'center' },
});

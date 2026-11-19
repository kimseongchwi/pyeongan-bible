/**
 * 낱말 중간에서 줄을 바꾸지 않는 글자(CSS의 word-break: keep-all과 같은 효과).
 * 안드로이드는 한글을 글자 단위로 끊어 "아주 크 / 게"처럼 되므로, 낱말마다 따로 그려 낱말 사이에서만 줄을 바꾼다.
 * 버튼·탭처럼 짧은 글에 쓴다. 성경 본문 같은 긴 글에는 쓰지 않는다.
 */
import { StyleSheet, View } from 'react-native';

import { AppText, type AppTextVariant } from './AppText';
import type { ColorName } from './tokens';

type Props = { text: string; variant?: AppTextVariant; tone?: ColorName };

export function KeepAllText({ text, variant = 'ui-button', tone = 'ink' }: Props) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    // 화면 읽기는 한 덩어리로 읽도록 바깥에서 글자 전체를 라벨로 준다(BigButton의 accessibilityLabel).
    <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {words.map((word, i) => (
        <AppText key={i} variant={variant} tone={tone} style={styles.word}>
          {word}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 6 },
  word: { textAlign: 'center' },
});

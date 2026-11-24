/**
 * 듣기 목소리(목업 ⑬, 내 정보 > 목소리). 이 휴대폰에서 고를 수 있는 목소리를 보여 주고,
 * 누르면 그 목소리로 고르고 한 줄 읽어 준다. 화면을 떠나면 읽던 소리를 바로 끊는다. 기본은 '기본 목소리'(있을 때).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatRate, MAX_RATE, MIN_RATE, stepRate } from '@/lib/speechRate';
import type { VoiceChoice } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { listVoiceChoices, stopPreview, tryVoice } from './speech';

export function VoicePanel() {
  const { c } = useTheme();
  const voice = useDisplaySettings((s) => s.speechVoice);
  const setVoice = useDisplaySettings((s) => s.setSpeechVoice);
  const rate = useDisplaySettings((s) => s.speechRate);
  const setRate = useDisplaySettings((s) => s.setSpeechRate);
  const [choices, setChoices] = useState<VoiceChoice[] | null>(null);

  // 빠르기를 바꾸면 바뀐 빠르기로 한 줄 읽어 들려준다. 읽기 전에 저장소 값이 먼저 바뀌어야 하므로 setRate 뒤에 부른다.
  const changeRate = (direction: 1 | -1) => {
    setRate(stepRate(rate, direction));
    void tryVoice(voice);
  };

  useEffect(() => {
    void listVoiceChoices().then(setChoices);
  }, []);

  // 화면을 떠나면(뒤로 가기·다른 탭) 들어 보던 소리를 바로 끊는다.
  useFocusEffect(useCallback(() => () => stopPreview(), []));

  // 고른 목소리가 이 휴대폰에 없으면 '휴대폰 설정 목소리'에 표시한다.
  const selected = choices?.some((ch) => ch.value === voice) ? voice : '';

  return (
    <View style={styles.page}>
      <AppText variant="ui-title" accessibilityRole="header">
        듣기 목소리
      </AppText>
      <AppText tone="ink-muted">누르면 그 목소리로 한 줄 읽어 드려요.</AppText>
      {(choices ?? []).map((ch) => {
        const on = ch.value === selected;
        return (
          <Pressable
            key={ch.value || 'phone'}
            accessibilityRole="radio"
            accessibilityLabel={ch.name}
            accessibilityState={{ selected: on }}
            onPress={() => {
              setVoice(ch.value);
              void tryVoice(ch.value);
            }}
            style={({ pressed }) => [
              styles.row,
              // 고른 목소리는 다른 고르기 칸처럼 진한 바탕 + ✓로 보인다.
              { borderColor: on ? c.primary : c['line-strong'], backgroundColor: on ? c.primary : c.surface, opacity: pressed ? 0.85 : 1 },
            ]}>
            <AppText variant="ui-button" tone={on ? 'on-primary' : 'ink'}>
              {on ? `✓ ${ch.name}` : ch.name}
            </AppText>
            {ch.value === '' ? <AppText tone={on ? 'on-primary' : 'ink-muted'}>휴대폰 설정을 따라요</AppText> : null}
          </Pressable>
        );
      })}
      <View style={styles.rateBox}>
        <AppText variant="ui-title">읽는 빠르기</AppText>
        <AppText tone="ink-muted">1.0이 휴대폰 기본이에요. 누르면 바뀐 빠르기로 한 줄 읽어 드려요.</AppText>
        <View style={styles.rateRow}>
          <View style={styles.grow}>
            <BigButton block label="느리게" accessibilityLabel="읽는 빠르기 느리게" disabled={rate <= MIN_RATE} onPress={() => changeRate(-1)} />
          </View>
          <AppText variant="ui-button" accessibilityLiveRegion="polite" accessibilityLabel={`읽는 빠르기 ${formatRate(rate)}`} style={styles.rateValue}>
            {formatRate(rate)}
          </AppText>
          <View style={styles.grow}>
            <BigButton block label="빠르게" accessibilityLabel="읽는 빠르기 빠르게" disabled={rate >= MAX_RATE} onPress={() => changeRate(1)} />
          </View>
        </View>
        <AppText tone="ink-muted">듣고 있는 중에 바꾸면 다음에 들을 때부터 적용돼요.</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'] },
  rateBox: { gap: spacing['space-2'], marginTop: spacing['space-4'] },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'] },
  grow: { flex: 1 },
  rateValue: { minWidth: 64, textAlign: 'center' },
  row: { gap: 2, minHeight: size['touch-primary'], justifyContent: 'center', paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'], borderWidth: 2, borderRadius: radius['radius-md'] },
});

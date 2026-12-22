/**
 * 듣기 목소리(목업 ⑬, 설정 > 목소리). 이 휴대폰에서 고를 수 있는 목소리를 보여 주고,
 * 누르면 그 목소리로 고르고 한 줄 읽어 준다. 화면을 떠나면 읽던 소리를 바로 끊는다. 기본은 '기본 목소리'(있을 때).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatRate, MAX_RATE, MIN_RATE, stepRate } from '@/lib/speechRate';
import type { VoiceChoice } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { GroupLabel, ListGroup } from '@/ui/ListGroup';
import { ProgressBar } from '@/ui/ProgressBar';
import { size, spacing } from '@/ui/tokens';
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
      <GroupLabel>듣기 목소리 · 누르면 한 줄 읽어 드려요</GroupLabel>
      <ListGroup>
        {(choices ?? []).map((ch) => {
          const on = ch.value === selected;
          return (
            <Pressable
              key={ch.value || 'phone'}
              accessibilityRole="radio"
              accessibilityLabel={ch.value === '' ? `${ch.name}, 휴대폰 설정을 따라요` : ch.name}
              accessibilityState={{ selected: on, checked: on }}
              onPress={() => {
                setVoice(ch.value);
                void tryVoice(ch.value);
              }}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.play, { backgroundColor: on ? c.primary : c.sepia }]}>
                <MaterialCommunityIcons name="play" size={18} color={on ? c['on-primary'] : c.ink} />
              </View>
              <View style={styles.grow}>
                <AppText variant="ui-button">{ch.name}</AppText>
                {ch.value === '' ? (
                  <AppText variant="ui-caption" tone="ink-muted">
                    휴대폰 설정을 따라요
                  </AppText>
                ) : null}
              </View>
              <View style={[styles.radio, on ? { backgroundColor: c.primary, borderColor: c.primary } : { borderColor: c['line-strong'] }]}>
                {on ? <MaterialCommunityIcons name="check" size={16} color={c['on-primary']} /> : null}
              </View>
            </Pressable>
          );
        })}
      </ListGroup>

      <GroupLabel>읽는 빠르기</GroupLabel>
      <Card>
        <View style={styles.rateRow}>
          <Round icon="minus" label="읽는 빠르기 느리게" disabled={rate <= MIN_RATE} onPress={() => changeRate(-1)} />
          <View style={styles.rateValue} accessibilityLiveRegion="polite" accessible accessibilityLabel={`읽는 빠르기 ${formatRate(rate)}`}>
            <AppText variant="ui-headline" style={styles.rateNumber}>
              {formatRate(rate)}
            </AppText>
            <AppText tone="ink-muted">배</AppText>
          </View>
          <Round icon="plus" label="읽는 빠르기 빠르게" disabled={rate >= MAX_RATE} onPress={() => changeRate(1)} />
        </View>
        <ProgressBar value={(rate - MIN_RATE) / (MAX_RATE - MIN_RATE)} accessibilityLabel="읽는 빠르기" />
        <View style={styles.between}>
          <AppText variant="ui-caption" tone="ink-muted">
            {formatRate(MIN_RATE)} 느리게
          </AppText>
          <AppText variant="ui-caption" tone="ink-muted">
            {formatRate(MAX_RATE)} 빠르게
          </AppText>
        </View>
      </Card>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.note}>
        1.0이 휴대폰 기본이에요. 누르면 바뀐 빠르기로 한 줄 읽어 드려요. 듣고 있는 중에 바꾸면 다음에 들을 때부터 적용돼요.
      </AppText>
    </View>
  );
}

function Round({ icon, label, disabled, onPress }: { icon: 'minus' | 'plus'; label: string; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: c.sepia, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <MaterialCommunityIcons name={icon} size={22} color={c.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 60, paddingVertical: spacing['space-2'], paddingHorizontal: 14 },
  play: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rateValue: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  rateNumber: { fontSize: 34, lineHeight: 42 },
  round: { width: size['touch-min'], height: size['touch-min'], borderRadius: size['touch-min'] / 2, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  note: { marginHorizontal: spacing['space-1'], marginTop: spacing['space-1'] },
});

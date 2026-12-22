/**
 * 듣기 설정 시트(2안 ㉚, 2026-12-22). 본문의 듣기 바에서 빠르기나 달 모양을 누르면 아래에서 올라온다.
 * - 읽는 빠르기: 0.1 단위(0.5~2.0). 듣는 중이면 지금 절부터 바뀐 빠르기로 다시 읽는다.
 * - 잠들기 전 끄기: 15·30·60분 가운데 고르면 그 시간 뒤에 멈춘다. 이번 듣기에만 쓰고, 멈추면 꺼진다.
 * - 목소리: 더보기 > 목소리로 간다.
 */
import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatRate, MAX_RATE, MIN_RATE, stepRate } from '@/lib/speechRate';
import { voiceLabel } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { useListening } from '@/stores/listening';
import { AppText } from '@/ui/AppText';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { restartListening, setSleepTimer } from './speech';

const SLEEP_CHOICES: { value: number | null; label: string }[] = [
  { value: null, label: '끄기' },
  { value: 15, label: '15분' },
  { value: 30, label: '30분' },
  { value: 60, label: '60분' },
];

export function ListenSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const rate = useDisplaySettings((s) => s.speechRate);
  const setRate = useDisplaySettings((s) => s.setSpeechRate);
  const voice = useDisplaySettings((s) => s.speechVoice);
  const sleepMinutes = useListening((s) => s.sleepMinutes);

  const changeRate = (direction: 1 | -1) => {
    setRate(stepRate(rate, direction));
    restartListening();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} style={styles.backdrop} />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: Math.max(insets.bottom, spacing['space-4']) + spacing['space-2'] }]}>
          <View style={styles.between}>
            <AppText variant="ui-title" accessibilityRole="header">
              듣기 설정
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={8} style={({ pressed }) => [styles.round, { backgroundColor: c.sepia, opacity: pressed ? 0.7 : 1 }]}>
              <Icon name="x" size={20} color={c.ink} />
            </Pressable>
          </View>

          <View style={styles.section}>
            <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
              읽는 빠르기
            </AppText>
            <View style={styles.between}>
              <Step icon="minus" label="읽는 빠르기 느리게" disabled={rate <= MIN_RATE} onPress={() => changeRate(-1)} />
              <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`읽는 빠르기 ${formatRate(rate)}`} style={styles.rate}>
                <AppText variant="ui-headline" style={styles.rateNumber}>
                  {formatRate(rate)}
                </AppText>
                <AppText tone="ink-muted">배</AppText>
              </View>
              <Step icon="plus" label="읽는 빠르기 빠르게" disabled={rate >= MAX_RATE} onPress={() => changeRate(1)} />
            </View>
          </View>

          <View style={styles.section}>
            <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
              잠들기 전 끄기
            </AppText>
            <View accessibilityRole="radiogroup" accessibilityLabel="잠들기 전 끄기" style={styles.chips}>
              {SLEEP_CHOICES.map((o) => (
                <View key={o.label} style={styles.chip}>
                  <Chip
                    role="radio"
                    label={o.label}
                    selected={o.value === sleepMinutes}
                    accessibilityLabel={o.value === null ? '잠들기 전 끄기 안 함' : `${o.label} 뒤에 끄기`}
                    onPress={() => setSleepTimer(o.value)}
                  />
                </View>
              ))}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`목소리, ${voiceLabel(voice)}. 누르면 목소리를 골라요`}
            onPress={() => {
              onClose();
              router.push('/voice');
            }}
            style={({ pressed }) => [styles.link, { backgroundColor: c.paper, opacity: pressed ? 0.7 : 1 }]}>
            <AppText variant="ui-button">목소리</AppText>
            <View style={styles.linkValue}>
              <AppText variant="ui-caption" tone="ink-muted">
                {voiceLabel(voice)}
              </AppText>
              <Icon name="chevron-right" size={20} color={c['ink-muted']} />
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Step({ icon, label, disabled, onPress }: { icon: 'minus' | 'plus'; label: string; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: c.sepia, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={22} color={c.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(18,22,28,0.45)' },
  sheet: { gap: spacing['space-4'], paddingTop: spacing['space-4'], paddingHorizontal: spacing.gutter, borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 16 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { gap: spacing['space-2'] },
  bold: { fontWeight: '600' },
  round: { width: size['touch-min'], height: size['touch-min'], borderRadius: size['touch-min'] / 2, alignItems: 'center', justifyContent: 'center' },
  rate: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  rateNumber: { fontSize: 30, lineHeight: 38 },
  chips: { flexDirection: 'row', gap: spacing['space-2'] },
  chip: { flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: spacing['space-4'], borderRadius: radius['radius-md'] },
  linkValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

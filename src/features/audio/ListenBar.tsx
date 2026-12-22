/**
 * 본문 아래 떠 있는 듣기 바(2안 ④, 2026-12-22). 듣는 동안 이전 장·다음 장 바 자리에 나온다. 늘 짙은 색이다.
 * - 윗줄: 지금 읽는 절, 이 장의 끝 절, 잠들기 전 끄기를 켰으면 고른 시간.
 * - 아랫줄: [빠르기] [앞 절] [멈추기] [다음 절] [잠들기 전 끄기]. 빠르기와 달 모양은 듣기 설정을 연다.
 * Android 음성에는 일시정지가 없어 [멈추기]다.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatRate } from '@/lib/speechRate';
import { useDisplaySettings } from '@/stores/displaySettings';
import { useListening } from '@/stores/listening';
import { Icon, type IconName } from '@/ui/Icon';
import { colors, size, spacing } from '@/ui/tokens';

import { skipVerse, stopListening } from './speech';

const d = colors.dark;

type Props = {
  /** 지금 읽는 절의 이름(예: "17"). 모르면 비운다. */
  label?: string;
  /** 이 장의 끝 절(예: "36") */
  lastLabel?: string;
  onOpenSettings: () => void;
};

export function ListenBar({ label, lastLabel, onOpenSettings }: Props) {
  const rate = useDisplaySettings((s) => s.speechRate);
  const sleepMinutes = useListening((s) => s.sleepMinutes);
  const tail = [lastLabel ? `${lastLabel}절까지` : null, sleepMinutes !== null ? `${sleepMinutes}분 뒤 끄기` : null].filter(Boolean).join(' · ');

  return (
    <View style={styles.bar}>
      <View style={styles.status}>
        <Text accessibilityLiveRegion="polite" style={styles.now}>
          {label ? `${label}절 읽는 중` : '읽는 중'}
        </Text>
        <Text style={styles.tail}>{tail}</Text>
      </View>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`빠르기 ${formatRate(rate)}배, 듣기 설정 열기`}
          onPress={onOpenSettings}
          style={({ pressed }) => [styles.pill, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={styles.pillText}>{formatRate(rate)}배</Text>
        </Pressable>
        <View style={styles.grow} />
        <Round icon="skip-back" label="앞 절" onPress={() => void skipVerse(-1)} />
        <Pressable accessibilityRole="button" accessibilityLabel="멈추기" onPress={stopListening} style={({ pressed }) => [styles.stop, { opacity: pressed ? 0.8 : 1 }]}>
          <View style={styles.square} />
          <Text style={styles.stopText}>멈추기</Text>
        </Pressable>
        <Round icon="skip-forward" label="다음 절" onPress={() => void skipVerse(1)} />
        <View style={styles.grow} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sleepMinutes !== null ? `잠들기 전 끄기, ${sleepMinutes}분. 듣기 설정 열기` : '잠들기 전 끄기, 듣기 설정 열기'}
          onPress={onOpenSettings}
          style={({ pressed }) => [styles.pill, { opacity: pressed ? 0.6 : 1 }]}>
          <Icon name="moon" size={20} color={sleepMinutes !== null ? d.primary : d.ink} />
        </Pressable>
      </View>
    </View>
  );
}

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.round, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={22} color={d.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { alignSelf: 'stretch', gap: 6, marginHorizontal: spacing['space-4'], paddingTop: 10, paddingBottom: spacing['space-2'], paddingHorizontal: 10, borderRadius: 28, backgroundColor: colors.light.ink, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'], paddingHorizontal: spacing['space-2'] },
  now: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: d.ink },
  tail: { fontSize: 13, lineHeight: 18, color: d['ink-muted'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  grow: { flex: 1 },
  pill: { minWidth: 50, height: size['touch-min'], alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing['space-2'], borderRadius: 22, backgroundColor: d.surface },
  pillText: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: d.ink },
  round: { width: size['touch-min'], height: size['touch-min'], alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  stop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['space-2'], minWidth: 100, height: size['touch-primary'], paddingHorizontal: spacing['space-3'], borderRadius: 24, backgroundColor: d.primary },
  square: { width: 12, height: 12, borderRadius: 2, backgroundColor: d['on-primary'] },
  stopText: { fontSize: 15, lineHeight: 22, fontWeight: '700', color: d['on-primary'] },
});

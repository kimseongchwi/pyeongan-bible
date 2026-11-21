/**
 * 듣기 판(디자인 시스템 AudioPanel, 목업 ⑦). 본문 아래 [이전 장][듣기][다음 장] 줄 자리에 나온다.
 * [이전 장] [멈추기/듣기] [다음 장], 빠르기, 취침 타이머, [듣기 끝내기].
 * Android에는 일시정지가 없어 [멈추기]라고 쓰고, 다시 누르면 그 절 처음부터 읽는다.
 * 데이터·음성에는 닿지 않고, 누른 것을 화면에 알려 주기만 한다.
 */
import { StyleSheet, View } from 'react-native';

import { RATE_LABELS, SPEECH_RATES, type SpeechRate } from '@/lib/readAloud';

import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { SegmentedTabs } from './SegmentedTabs';
import { spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = {
  /** 예: "요한복음 3장 · 16절 읽는 중" */
  status: string;
  playing: boolean;
  onToggle: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  rate: SpeechRate;
  onRate: (rate: SpeechRate) => void;
  sleepLabel: string;
  onSleep: () => void;
  onClose: () => void;
};

export function AudioPanel({ status, playing, onToggle, onPrev, onNext, rate, onRate, sleepLabel, onSleep, onClose }: Props) {
  const { c } = useTheme();
  return (
    <View accessibilityLabel="듣기" style={[styles.panel, { borderTopColor: c.line, backgroundColor: c.surface }]}>
      <AppText tone="ink-muted" accessibilityLiveRegion="polite">
        {status}
      </AppText>
      <View style={styles.row}>
        <View style={styles.grow}>
          <BigButton block label="이전 장" disabled={!onPrev} onPress={() => onPrev?.()} />
        </View>
        <View style={styles.grow}>
          <BigButton block variant="primary" label={playing ? '■ 멈추기' : '▶ 듣기'} accessibilityLabel={playing ? '멈추기' : '듣기'} onPress={onToggle} />
        </View>
        <View style={styles.grow}>
          <BigButton block label="다음 장" disabled={!onNext} onPress={() => onNext?.()} />
        </View>
      </View>
      <View style={styles.section}>
        <AppText variant="ui-title">빠르기</AppText>
        <SegmentedTabs accessibilityLabel="빠르기" value={rate} onChange={onRate} options={SPEECH_RATES.map((r) => ({ value: r, label: RATE_LABELS[r] }))} />
      </View>
      <View style={styles.row}>
        <View style={styles.grow}>
          <BigButton block label="취침 타이머" sub={sleepLabel} onPress={onSleep} />
        </View>
        <View style={styles.grow}>
          <BigButton block label="듣기 끝내기" onPress={onClose} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing['space-3'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-3'], borderTopWidth: 1 },
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  grow: { flex: 1 },
  section: { gap: spacing['space-1'] },
});

/**
 * 매일 알림 카드(통독과 습관). 켜면 고른 시각에 날마다 알림이 온다. 시각은 30분 단위로 고른다.
 * 켠 것과 시각은 user.db 설정(reminderOn, reminderTime)에 남긴다. 알림은 이 휴대폰 안에서만 울린다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { useUserDb } from '@/data/DataProvider';
import { getSetting, setSetting } from '@/data/user/records';
import { formatReminder, parseReminder, stepReminder } from '@/lib/reminder';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { cancelReminder, scheduleReminder } from './reminder';

const MESSAGES = {
  denied: '알림이 꺼져 있어요. 휴대폰 설정에서 평안성경의 알림을 허용해 주세요.',
  unsupported: '여기서는 알림을 쓸 수 없어요.',
};

export function ReminderCard() {
  const { c } = useTheme();
  const user = useUserDb();
  const [state, setState] = useState<{ on: boolean; time: number } | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void Promise.all([getSetting(user, 'reminderOn'), getSetting(user, 'reminderTime')]).then(([on, time]) => setState({ on: on === 'true', time: parseReminder(time) }));
  }, [user]);

  if (!state) return null;

  const apply = async (on: boolean, time: number) => {
    setMessage('');
    if (on) {
      const result = await scheduleReminder(time);
      if (result !== 'ok') {
        setMessage(MESSAGES[result]);
        on = false;
      }
    } else await cancelReminder();
    setState({ on, time });
    await setSetting(user, 'reminderOn', String(on));
    await setSetting(user, 'reminderTime', String(time));
  };

  const step = (direction: 1 | -1) => void apply(state.on, stepReminder(state.time, direction));

  return (
    <Card>
      <View style={styles.between}>
        <View style={styles.grow}>
          <AppText variant="ui-title" accessibilityRole="header">
            매일 알림
          </AppText>
          <AppText variant="ui-caption" tone="ink-muted">
            {state.on ? `날마다 ${formatReminder(state.time)}에 알려 드려요` : '읽을 시간을 날마다 알려 드려요'}
          </AppText>
        </View>
        <Switch
          accessibilityLabel="매일 알림"
          value={state.on}
          onValueChange={(on) => void apply(on, state.time)}
          trackColor={{ false: c['line-strong'], true: c.primary }}
          thumbColor={c.surface}
        />
      </View>
      <View style={[styles.between, styles.time, { borderTopColor: c.line }]}>
        <AppText>알림 시각</AppText>
        <View style={styles.stepper}>
          <StepButton icon="minus" label="알림 시각 30분 앞으로" onPress={() => step(-1)} />
          <AppText variant="ui-button" accessibilityLiveRegion="polite" accessibilityLabel={`알림 시각 ${formatReminder(state.time)}`} style={styles.value}>
            {formatReminder(state.time)}
          </AppText>
          <StepButton icon="plus" label="알림 시각 30분 뒤로" onPress={() => step(1)} />
        </View>
      </View>
      {message ? (
        <AppText variant="ui-caption" tone="primary" accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
    </Card>
  );
}

function StepButton({ icon, label, onPress }: { icon: 'minus' | 'plus'; label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.step, { backgroundColor: c.sepia, opacity: pressed ? 0.6 : 1 }]}>
      <MaterialCommunityIcons name={icon} size={20} color={c.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-3'] },
  grow: { flex: 1, gap: 2 },
  time: { paddingTop: spacing['space-3'], borderTopWidth: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'] },
  value: { minWidth: 88, textAlign: 'center' },
  step: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});

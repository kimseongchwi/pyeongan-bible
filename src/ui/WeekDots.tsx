/** 이번 주 일곱 날(2안): 요일 글자 아래 동그라미. 읽은 날은 채우고, 오늘은 테두리를 진하게 한다. */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useTheme } from './useTheme';

type Day = { key: string; label: string; read: boolean; today: boolean };

export function WeekDots({ days, small }: { days: Day[]; /** 반 칸 카드용: 점을 작게, ✓ 없이 */ small?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={styles.row}>
      {days.map((d) => (
        <View key={d.key} accessible accessibilityLabel={`${d.label}요일${d.today ? ', 오늘' : ''}, ${d.read ? '읽음' : '읽지 않음'}`} style={styles.day}>
          <AppText variant="ui-caption" tone={d.today ? 'ink' : 'ink-muted'} style={d.today ? styles.bold : undefined}>
            {d.label}
          </AppText>
          <View style={[small ? styles.smallDot : styles.dot, { backgroundColor: d.read ? c.primary : c.sepia, borderColor: d.today ? c.primary : 'transparent' }]}>
            {d.read && !small ? <MaterialCommunityIcons name="check" size={18} color={c['on-primary']} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  smallDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  bold: { fontWeight: '700' },
});

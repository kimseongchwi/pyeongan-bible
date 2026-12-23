/**
 * 묶음 카드(2안): 한 카드 안에 줄을 쌓고 줄 사이는 가는 선으로 나눈다. 설정·앱 정보·기록 백업이 쓴다.
 * ListRow는 왼쪽 아이콘 칸, 이름(+작은 설명), 오른쪽 값, 꺾쇠로 이루어진다.
 */
import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { radius, spacing } from './tokens';
import { useTheme } from './useTheme';
import { Icon, type IconName } from './Icon';


/** inset: 가는 선이 시작하는 왼쪽 자리. 아이콘 칸이 있는 줄은 62(기본), 선 아이콘 줄은 LINE_INSET, 없는 줄은 16. */
export const LINE_INSET = 50;

export function ListGroup({ children, inset = 62 }: { children: ReactNode; inset?: number }) {
  const { c } = useTheme();
  const rows = Children.toArray(children);
  return (
    <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.line }]}>
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 ? <View style={{ height: 1, marginLeft: inset, backgroundColor: c.line }} /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  title: string;
  sub?: string;
  /** 오른쪽에 작게 보이는 지금 값(예: "명조 · 18") */
  value?: string;
  icon?: IconName;
  /** 아이콘 칸 색: primary는 파란 바탕, plain은 회색 바탕. line은 칸 없이 선 아이콘만 두고 이름도 보통 굵기로 쓴다(더보기, 2026-12-23). */
  iconTone?: 'primary' | 'plain' | 'line';
  /** 오른쪽 끝 아이콘. 기본은 꺾쇠, 'none'이면 없다. */
  end?: IconName | 'none';
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function ListRow({ title, sub, value, icon, iconTone = 'primary', end = 'chevron-right', onPress, disabled, accessibilityLabel }: RowProps) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, value, sub].filter(Boolean).join(', ')}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}>
      {icon && iconTone === 'line' ? (
        <Icon name={icon} size={22} color={c['ink-muted']} />
      ) : icon ? (
        <View style={[styles.tile, { backgroundColor: iconTone === 'primary' ? c['primary-soft'] : c.sepia }]}>
          <Icon name={icon} size={20} color={iconTone === 'primary' ? c.focus : c.ink} />
        </View>
      ) : null}
      <View style={styles.grow}>
        <AppText variant="ui-button" style={iconTone === 'line' ? styles.calm : undefined}>
          {title}
        </AppText>
        {sub ? (
          <AppText variant="ui-caption" tone="ink-muted">
            {sub}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="ui-caption" tone="ink-muted">
          {value}
        </AppText>
      ) : null}
      {end !== 'none' ? <Icon name={end} size={22} color={c['ink-muted']} /> : null}
    </Pressable>
  );
}

/** 묶음 위의 작은 제목 */
export function GroupLabel({ children }: { children: string }) {
  return (
    <AppText variant="ui-caption" tone="ink-muted" accessibilityRole="header" style={styles.label}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  group: { borderWidth: 1, borderRadius: radius['radius-lg'], overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 58, paddingVertical: spacing['space-2'], paddingHorizontal: 14 },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  calm: { fontWeight: '500' },
  label: { fontWeight: '600', marginTop: spacing['space-2'], marginHorizontal: spacing['space-1'] },
});

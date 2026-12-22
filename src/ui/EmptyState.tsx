/** 빈 화면(2안): 동그란 아이콘, 한 줄 제목, 설명. 아래에 버튼(children)을 둘 수 있다. */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { spacing } from './tokens';
import { useTheme } from './useTheme';

type Props = { icon: keyof typeof MaterialCommunityIcons.glyphMap; title: string; body: string; children?: ReactNode };

export function EmptyState({ icon, title, body, children }: Props) {
  const { c } = useTheme();
  return (
    <View style={styles.box}>
      <View style={[styles.circle, { backgroundColor: c.sepia }]}>
        <MaterialCommunityIcons name={icon} size={32} color={c['ink-muted']} />
      </View>
      <AppText variant="ui-title" style={styles.center}>
        {title}
      </AppText>
      <AppText tone="ink-muted" style={styles.center}>
        {body}
      </AppText>
      {children ? <View style={styles.action}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: spacing['space-2'], paddingVertical: spacing['space-8'], paddingHorizontal: spacing['space-4'] },
  circle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: spacing['space-2'] },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: spacing['space-4'] },
});

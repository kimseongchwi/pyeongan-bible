/** 아직 만들지 않은 탭 화면의 안내(디자인 시스템 EmptyState와 같은 모양). */
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { ScreenHeader } from './ScreenHeader';
import { spacing } from './tokens';
import { useTheme } from './useTheme';

export function ComingSoon({ title, body }: { title: string; body: string }) {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={title} />
      <View style={styles.box}>
        <AppText variant="ui-button" style={styles.center}>
          준비 중이에요
        </AppText>
        <AppText tone="ink-muted" style={styles.center}>
          {body}
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing['space-3'], paddingVertical: spacing['space-8'], paddingHorizontal: spacing.gutter, alignItems: 'center' },
  center: { textAlign: 'center' },
});

/** 설정 > 앱 정보 > 성경 본문 출처 */
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SourceInfo } from '@/features/about/legal';
import { goBack } from '@/features/reader/routes';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function Screen() {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="성경 본문 출처" onBack={() => goBack('/settings')} />
      <ScrollView contentContainerStyle={styles.page}>
        <SourceInfo />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.gutter, paddingBottom: spacing['space-8'] },
});

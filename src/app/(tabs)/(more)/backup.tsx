/** 설정 > 기록 백업 */
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackupPanel } from '@/features/backup/BackupPanel';
import { goBack } from '@/features/reader/routes';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function Screen() {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="기록 백업" onBack={() => goBack('/settings')} />
      <ScrollView contentContainerStyle={styles.page}>
        <BackupPanel />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.gutter, paddingBottom: spacing['space-8'] },
});

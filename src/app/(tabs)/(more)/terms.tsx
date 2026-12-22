/** 더보기 > 이용약관 (앱 정보에서도 연다) */
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TermsOfUse } from '@/features/about/legal';
import { goBack } from '@/features/reader/routes';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function Screen() {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="이용약관" onBack={() => goBack('/settings')} />
      <ScrollView contentContainerStyle={styles.page}>
        <TermsOfUse />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.gutter, paddingBottom: spacing['space-8'] },
});

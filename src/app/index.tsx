import { StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing, type } from '@/ui/tokens';

// 임시 첫 화면: 프로젝트 설정 확인용. 실제 홈은 기획서 12장 8번 작업에서 만든다.
export default function Home() {
  const c = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.paper }]}>
      <Text style={[type['ui-headline'], { color: c.ink }]}>평안성경</Text>
      <Text style={[type['ui-body'], { color: c['ink-muted'] }]}>
        프로젝트 설정을 마쳤어요. 화면은 기획서 12장 순서대로 만들어요.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing['space-3'], padding: spacing.gutter },
});

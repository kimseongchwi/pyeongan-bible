/**
 * 앱 정보(목업 ⑫, 내 정보 > 앱 정보): 앱 이름·버전, 본문 번역본, 그리고 줄 목록
 * [개인정보 처리방침] [성경 본문 출처] [오픈소스 라이선스].
 * - 본문 번역본 이름 "개역한글판"은 여기에 쓴다(본문 화면에는 쓰지 않는다, 2026-11-21 결정).
 */
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { MenuRow } from '@/ui/MenuRow';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export function AboutPanel() {
  const { c } = useTheme();
  const version = Constants.expoConfig?.version;

  return (
    <View style={styles.page}>
      <View style={[styles.card, { backgroundColor: c['primary-soft'] }]}>
        <AppText variant="ui-headline">평안성경</AppText>
        {version ? <AppText tone="ink-muted">버전 {version}</AppText> : null}
        <AppText>성경 본문은 개역한글판(1961)을 바탕으로 했어요. 대한성서공회 책과 다른 곳이 있어요. 자세한 내용은 [성경 본문 출처]에서 보세요.</AppText>
      </View>
      <View style={styles.list}>
        <MenuRow label="개인정보 처리방침" icon="shield-check-outline" onPress={() => router.push('/privacy')} />
        <MenuRow label="성경 본문 출처" icon="book-open-variant" onPress={() => router.push('/source')} />
        <MenuRow label="오픈소스 라이선스" icon="file-document-outline" onPress={() => router.push('/licenses')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-6'] },
  card: { gap: spacing['space-1'], padding: spacing['space-4'], borderRadius: radius['radius-lg'] },
  list: { gap: spacing['space-2'] },
});

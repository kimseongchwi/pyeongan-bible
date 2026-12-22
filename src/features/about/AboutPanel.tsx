/**
 * 앱 정보(2안 ⑲, 설정 > 앱 정보): 앱 표시·이름·버전·본문 번역본, 그리고 묶음 목록
 * [개인정보 처리방침] [성경 본문 출처] [오픈소스 라이선스].
 * - 본문 번역본 이름 "개역한글판"은 여기에 쓴다(본문 화면에는 쓰지 않는다, 2026-11-21 결정).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { ListGroup, ListRow } from '@/ui/ListGroup';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export function AboutPanel() {
  const { c } = useTheme();
  const version = Constants.expoConfig?.version;

  return (
    <View style={styles.page}>
      <View style={styles.top}>
        <View style={[styles.mark, { backgroundColor: c.primary }]}>
          <MaterialCommunityIcons name="book-open-page-variant-outline" size={38} color={c['on-primary']} />
        </View>
        <AppText variant="ui-headline" accessibilityRole="header">
          평안성경
        </AppText>
        {version ? (
          <AppText variant="ui-caption" tone="ink-muted">
            버전 {version}
          </AppText>
        ) : null}
        <View style={[styles.badge, { backgroundColor: c['primary-soft'] }]}>
          <AppText variant="ui-caption" tone="focus" style={styles.bold}>
            개역한글판(1961)
          </AppText>
        </View>
      </View>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.note}>
        성경 본문은 개역한글판(1961)을 바탕으로 했어요. 대한성서공회 책과 다른 곳이 있어요. 자세한 내용은 [성경 본문 출처]에서 보세요.
      </AppText>
      <ListGroup>
        <ListRow icon="shield-check-outline" iconTone="plain" title="개인정보 처리방침" onPress={() => router.push('/privacy')} />
        <ListRow icon="book-open-variant" iconTone="plain" title="성경 본문 출처" onPress={() => router.push('/source')} />
        <ListRow icon="code-tags" iconTone="plain" title="오픈소스 라이선스" onPress={() => router.push('/licenses')} />
      </ListGroup>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.center}>
        회원 가입과 광고가 없어요
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'] },
  top: { alignItems: 'center', gap: spacing['space-1'], paddingTop: spacing['space-2'] },
  mark: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: spacing['space-2'] },
  badge: { marginTop: spacing['space-1'], paddingVertical: 4, paddingHorizontal: spacing['space-3'], borderRadius: 12 },
  bold: { fontWeight: '600' },
  note: { marginHorizontal: spacing['space-1'] },
  center: { textAlign: 'center' },
});

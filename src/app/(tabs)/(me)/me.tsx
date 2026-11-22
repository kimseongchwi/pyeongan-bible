/**
 * 내 정보(목업 ⑧): 기록과 설정을 한 줄씩 늘어놓은 목록. 줄을 누르면 그 화면이 열리고, [‹ 뒤로 가기]로 이 목록에 돌아온다.
 * 탭 안에 또 탭을 두지 않고 줄로 늘어놓는다(2026-11-21 결정).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/ui/AppText';
import { MenuRow } from '@/ui/MenuRow';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Row = { href: Href; label: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name'] };

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: '내 기록',
    rows: [
      { href: '/bookmarks', label: '책갈피', icon: 'bookmark-outline' },
      { href: '/highlights', label: '형광펜', icon: 'marker' },
      { href: '/notes', label: '메모', icon: 'note-text-outline' },
      { href: '/history', label: '읽은 말씀', icon: 'history' },
    ],
  },
  {
    title: '설정',
    rows: [
      { href: '/display', label: '화면 설정', icon: 'format-size' },
      { href: '/voice', label: '목소리', icon: 'volume-high' },
      { href: '/help', label: '도움말', icon: 'help-circle-outline' },
      { href: '/faq', label: '자주 묻는 질문', icon: 'frequently-asked-questions' },
      { href: '/about', label: '앱 정보', icon: 'information-outline' },
    ],
  },
];

export default function Me() {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="내 정보" />
      <ScrollView contentContainerStyle={styles.page}>
        {GROUPS.map((g) => (
          <View key={g.title} style={styles.group}>
            <AppText variant="ui-title" accessibilityRole="header">
              {g.title}
            </AppText>
            {g.rows.map((row) => (
              <MenuRow key={row.label} label={row.label} icon={row.icon} onPress={() => router.push(row.href)} />
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-6'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  group: { gap: spacing['space-2'] },
});

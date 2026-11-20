/** 홈(목업 ② 홈): 이어 읽기 카드, 최근에 읽은 곳. 성경·검색·내 기록은 아래 탭 바로 간다. */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { getLastPosition, listRecentChapters } from '@/data/user/records';
import { chapterTitle } from '@/features/reader/chapterNav';
import { openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { relativeDay } from '@/lib/relativeTime';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Last = { book: number; chapter: number; verse: number; when: string };
type Recent = { book: number; chapter: number; when: string };

export default function Home() {
  const { c } = useTheme();
  const user = useUserDb();
  const [last, setLast] = useState<Last | null>(null);
  const [recent, setRecent] = useState<Recent[]>([]);

  // 본문을 읽고 돌아올 때마다 새로 고친다.
  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const p = await getLastPosition(user);
        setLast(p ? { ...fromVkey(p.vkey), when: relativeDay(p.updatedAt) } : null);
        const rows = await listRecentChapters(user, 4);
        // 이어 읽기 카드와 같은 장은 빼고 셋까지
        const current = p ? fromVkey(p.vkey) : null;
        setRecent(
          rows
            .filter((r) => !(current && r.book === current.book && r.chapter === current.chapter))
            .slice(0, 3)
            .map((r) => ({ book: r.book, chapter: r.chapter, when: relativeDay(r.readAt) })),
        );
      })();
    }, [user]),
  );

  const psalm = last && BOOKS[last.book - 1].osis === 'Ps';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[styles.header, { borderBottomColor: c.line }]}>
        <AppText variant="ui-headline" accessibilityRole="header" style={styles.grow}>
          평안성경
        </AppText>
        <BigButton label="글자·화면" onPress={() => router.push('/display')} />
      </View>
      <ScrollView contentContainerStyle={styles.page}>
        {last ? (
          <View style={[styles.card, { backgroundColor: c['primary-soft'] }]}>
            <AppText tone="ink-muted">이어 읽기</AppText>
            <AppText variant="ui-headline">
              {BOOKS[last.book - 1].name} {last.chapter}
              {psalm ? '편' : '장'} {last.verse}절
            </AppText>
            <AppText tone="ink-muted">{last.when} 읽었어요</AppText>
            <BigButton block variant="primary" label="계속 읽기" onPress={() => openChapter(last.book, last.chapter, last.verse, { from: '/' })} />
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: c['primary-soft'] }]}>
            <AppText variant="ui-title">어디부터 읽을까요?</AppText>
            <BigButton block variant="primary" label="창세기 1장부터 읽기" onPress={() => openChapter(1, 1, undefined, { from: '/' })} />
            <AppText tone="ink-muted">다른 책은 아래 [성경]에서 골라요.</AppText>
          </View>
        )}

        {recent.length > 0 && (
          <View style={styles.section}>
            <AppText variant="ui-title">최근에 읽은 곳</AppText>
            {recent.map((r) => (
              <BigButton key={`${r.book}-${r.chapter}`} block label={chapterTitle(r)} sub={r.when} onPress={() => openChapter(r.book, r.chapter, undefined, { from: '/' })} />
            ))}
          </View>
        )}

        <AppText tone="ink-muted" style={styles.center}>
          개역한글판 · 인터넷 없이도 읽어요
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-3'], borderBottomWidth: 1 },
  grow: { flex: 1 },
  page: { gap: spacing['space-6'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  card: { gap: spacing['space-2'], padding: spacing['space-4'], borderRadius: radius['radius-lg'] },
  section: { gap: spacing['space-2'] },
  center: { textAlign: 'center' },
});

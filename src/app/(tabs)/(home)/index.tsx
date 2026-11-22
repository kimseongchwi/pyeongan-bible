/** 홈(목업 ② 홈): 마지막으로 읽은 말씀(위치 + [이어 읽기]), 성경 통독(오늘 분량), 최근에 읽은 말씀(없으면 많이 읽는 말씀). 성경·검색·기록은 아래 탭 바로 간다. */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { chaptersReadSince, getLastPosition, getPlan, listRecentChapters } from '@/data/user/records';
import { chapterTitle } from '@/lib/chapterNav';
import { openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { planInfo, planProgress, portionTitle } from '@/lib/readingPlan';
import { relativeDay } from '@/lib/relativeTime';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ChapterRow } from '@/ui/ChapterRow';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Last = { book: number; chapter: number; verse: number };
type Recent = { book: number; chapter: number; when: string };

/** 최근에 읽은 말씀이 없을 때 보여 줄 많이 읽는 말씀(책 번호·장·짧은 소개). 소개는 본문 인용이 아니라 이름표다. */
const POPULAR: { book: number; chapter: number; about: string }[] = [
  { book: 19, chapter: 23, about: '목자 되신 하나님' },
  { book: 19, chapter: 1, about: '복 있는 사람' },
  { book: 43, chapter: 3, about: '하나님의 사랑' },
  { book: 40, chapter: 5, about: '산상수훈' },
  { book: 46, chapter: 13, about: '사랑의 장' },
];

export default function Home() {
  const { c } = useTheme();
  const user = useUserDb();
  const [last, setLast] = useState<Last | null>(null);
  const [recent, setRecent] = useState<Recent[]>([]);
  /** 통독: 계획이 없으면 null. portion은 오늘 분량("민수기 24~26장", 다 읽었으면 빈 글) */
  const [todayPlan, setTodayPlan] = useState<{ title: string; portion: string } | null>(null);

  // 본문을 읽고 돌아올 때마다 새로 고친다.
  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const p = await getLastPosition(user);
        setLast(p ? fromVkey(p.vkey) : null);
        const rows = await listRecentChapters(user, 4);
        // 이어 읽기 카드와 같은 장은 빼고 셋까지
        const current = p ? fromVkey(p.vkey) : null;
        setRecent(
          rows
            .filter((r) => !(current && r.book === current.book && r.chapter === current.chapter))
            .slice(0, 3)
            .map((r) => ({ book: r.book, chapter: r.chapter, when: relativeDay(r.readAt) })),
        );
        // 통독: 계획이 없으면 null, 있으면 오늘 분량("민수기 24~26장", 다 읽었으면 빈 글)
        const active = await getPlan(user);
        const plan = active ? planInfo(active.plan) : undefined;
        if (!active || !plan) setTodayPlan(null);
        else setTodayPlan({ title: plan.title, portion: portionTitle(planProgress(plan, await chaptersReadSince(user, active.startedAt)).today) });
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
      </View>
      <ScrollView contentContainerStyle={styles.page}>
        {last ? (
          <View style={styles.section}>
            <AppText variant="ui-title" accessibilityRole="header">
              마지막으로 읽은 말씀
            </AppText>
            <View style={[styles.card, { backgroundColor: c['primary-soft'] }]}>
              <AppText variant="ui-headline">
                {BOOKS[last.book - 1].name} {last.chapter}
                {psalm ? '편' : '장'} {last.verse}절
              </AppText>
              <BigButton block variant="primary" label="이어 읽기" onPress={() => openChapter(last.book, last.chapter, last.verse, { from: '/' })} />
            </View>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: c['primary-soft'] }]}>
            <AppText variant="ui-title">어디부터 읽을까요?</AppText>
            <BigButton block variant="primary" label="창세기 1장부터 읽기" onPress={() => openChapter(1, 1, undefined, { from: '/' })} />
            <AppText tone="ink-muted">다른 책은 아래 [성경]에서 골라요.</AppText>
          </View>
        )}

        {/* 성경 통독(목업 ② 홈, ⑨): 계획이 있으면 칸 안에 오늘 분량과 계획 이름, 없으면 시작하기. 누르면 통독 화면. */}
        <View style={styles.section}>
          <AppText variant="ui-title" accessibilityRole="header">
            성경 통독
          </AppText>
          <BigButton
            block
            label={todayPlan === null ? '통독 시작하기' : todayPlan.portion || '다 읽었어요'}
            sub={todayPlan === null ? '계획을 골라 시작해요' : `${todayPlan.title} 통독`}
            onPress={() => router.push('/plan')}
          />
        </View>

        {recent.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="ui-title">최근에 읽은 말씀</AppText>
            {recent.map((r) => (
              <ChapterRow key={`${r.book}-${r.chapter}`} title={chapterTitle(r)} when={r.when} onPress={() => openChapter(r.book, r.chapter, undefined, { from: '/' })} />
            ))}
          </View>
        ) : (
          // 처음 쓸 때(최근에 읽은 말씀이 없을 때) 아래가 비지 않게 많이 읽는 말씀을 보여 준다(목업 ② 처음 쓸 때, 2026-11-22).
          <View style={styles.section}>
            <AppText variant="ui-title" accessibilityRole="header">
              많이 읽는 말씀
            </AppText>
            {POPULAR.map((r) => (
              <ChapterRow key={`${r.book}-${r.chapter}`} title={chapterTitle(r)} when={r.about} onPress={() => openChapter(r.book, r.chapter, undefined, { from: '/' })} />
            ))}
          </View>
        )}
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
});

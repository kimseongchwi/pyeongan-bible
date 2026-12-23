/**
 * 장 고르기(2안 ⑨, 2026-12-16).
 * - 장을 누르면 바로 그 장을 1절부터 읽는다.
 * - 이 책을 읽던 곳이 있으면 맨 위 [읽던 곳 · 이어 읽기]로 그 절을 연다.
 * - 끝까지 읽은 장에는 표시가 붙고, 읽은 장이 있으면 [끝까지 읽은 장 n / 전체] 줄이 보인다(2안 ㊶, 2026-12-23).
 * - 절로 바로 가려면 성경 탭의 검색 칸에 "요3:16"처럼 넣는다([절로 바로 가기]는 2026-12-22에 뺐다).
 */
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { chaptersDoneInBook, listRecentChapters } from '@/data/user/records';
import { goBack, openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { AppText } from '@/ui/AppText';
import { ChoiceGrid } from '@/ui/ChoiceGrid';
import { GroupLabel } from '@/ui/ListGroup';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';
import { Icon } from '@/ui/Icon';

const COLUMNS = 6;

export default function ChapterPicker() {
  const { c } = useTheme();
  const user = useUserDb();
  const book = Number(useLocalSearchParams<{ book: string }>().book);
  const info = BOOKS[book - 1];
  const unit = info?.osis === 'Ps' ? '편' : '장';
  /** 이 책에서 마지막으로 읽던 곳 */
  const [last, setLast] = useState<{ chapter: number; verse: number } | null>(null);

  /** 끝까지 읽은 장 */
  const [done, setDone] = useState<Set<number>>(new Set());

  useFocusEffect(
    useCallback(() => {
      void chaptersDoneInBook(user, book).then(setDone);
      void listRecentChapters(user, 1200).then((rows) => {
        const row = rows.find((r) => r.book === book);
        setLast(row ? { chapter: row.chapter, verse: row.verse } : null);
      });
    }, [user, book]),
  );

  if (!info) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
        <ScreenHeader title="성경 찾기" onBack={() => goBack('/books')} />
        <AppText style={styles.page}>그런 책이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  const doneCount = Array.from(done).filter((n) => n <= info.chapters).length;
  const chapters = Array.from({ length: info.chapters }, (_, i) => i + 1);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader
        title={info.name}
        onBack={() => goBack('/books')}
        right={
          <AppText variant="ui-caption" tone="ink-muted">
            {book <= 39 ? '구약' : '신약'} · {info.chapters}
            {unit}
          </AppText>
        }
      />
      <ScrollView contentContainerStyle={styles.page}>
        {last ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`읽던 곳, ${last.chapter}${unit} ${last.verse}절. 이어 읽기`}
            onPress={() => openChapter(book, last.chapter, last.verse)}
            style={({ pressed }) => [styles.resume, { backgroundColor: c['primary-soft'], opacity: pressed ? 0.8 : 1 }]}>
            <View style={styles.grow}>
              <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                읽던 곳
              </AppText>
              <AppText variant="ui-title">
                {last.chapter}
                {unit} {last.verse}절
              </AppText>
            </View>
            <AppText variant="ui-button" tone="focus" style={styles.bold}>
              이어 읽기
            </AppText>
            <Icon name="arrow-right" size={20} color={c.focus} />
          </Pressable>
        ) : null}

        {doneCount > 0 ? (
          <View
            accessible
            accessibilityLabel={`끝까지 읽은 ${unit}, ${info.chapters}${unit} 가운데 ${doneCount}${unit}`}
            style={[styles.progress, { backgroundColor: c.surface }]}>
            <View style={styles.progressTop}>
              <AppText variant="ui-body" style={styles.bold}>
                끝까지 읽은 {unit}
              </AppText>
              <AppText variant="ui-caption" tone="ink-muted">
                {doneCount} / {info.chapters}
                {unit}
              </AppText>
            </View>
            <View style={[styles.track, { backgroundColor: c.paper }]}>
              <View style={[styles.fill, { backgroundColor: c.primary, width: `${Math.max(3, (doneCount / info.chapters) * 100)}%` }]} />
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <GroupLabel>{`${unit}을 누르면 바로 읽어요`}</GroupLabel>
          <ChoiceGrid
            kind="number"
            columns={COLUMNS}
            choices={chapters.map((n) => ({
              key: String(n),
              label: String(n),
              accessibilityLabel: `${n}${unit}${done.has(n) ? ', 끝까지 읽음' : ''}${last?.chapter === n ? ', 읽던 곳' : ''}`,
              done: done.has(n),
              ring: last?.chapter === n,
            }))}
            onSelect={(key) => openChapter(book, Number(key))}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: spacing['space-4'], borderRadius: radius['radius-lg'] },
  grow: { flex: 1 },
  progress: { gap: spacing['space-2'], paddingVertical: 14, paddingHorizontal: spacing['space-4'], borderRadius: radius['radius-lg'] },
  progressTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  bold: { fontWeight: '700' },
});

/** 성경 찾기: 장절 바로 가기, 최근에 읽은 말씀(5장까지), 구약·신약 성경 고르기(한 권에 한 줄, 목업 ③) */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { findVerse } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { listRecentChapters } from '@/data/user/records';
import { chapterTitle, type ChapterRef } from '@/lib/chapterNav';
import { openBook, openChapter } from '@/features/reader/routes';
import { PARSE_ERROR_MESSAGES, parseReference } from '@/features/search/referenceParser';
import { BOOKS } from '@/lib/books';
import { relativeDay } from '@/lib/relativeTime';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { BookRow } from '@/ui/BookRow';
import { ChapterRow } from '@/ui/ChapterRow';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { TextField } from '@/ui/TextField';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Testament = 'ot' | 'nt';

export default function Books() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<(ChapterRef & { when: string })[]>([]);
  const [testament, setTestament] = useState<Testament>('ot');

  // 처음 열 때 마지막으로 읽은 책이 신약이면 신약 칸을 펼친다.
  useEffect(() => {
    void listRecentChapters(user, 1).then((rows) => {
      if (rows[0] && rows[0].book > 39) setTestament('nt');
    });
  }, [user]);

  // 본문을 읽고 돌아올 때마다 읽은 말씀을 새로 읽는다.
  useFocusEffect(
    useCallback(() => {
      void listRecentChapters(user, 5).then((rows) => setRecent(rows.map((r) => ({ book: r.book, chapter: r.chapter, when: relativeDay(r.readAt) }))));
    }, [user]),
  );

  const go = async () => {
    Keyboard.dismiss();
    const parsed = parseReference(query);
    if (!parsed.ok) return setError(PARSE_ERROR_MESSAGES[parsed.error]);
    const { book, chapter, verse } = parsed.ref;
    if (chapter === undefined) return openBook(book);
    const row = await findVerse(bible, { book, chapter, verse });
    if (!row) return setError('그 장에는 그 절이 없어요.');
    setError('');
    openChapter(book, chapter, verse);
  };

  const list = BOOKS.map((b, i) => ({ book: i + 1, name: b.name, abbr: b.abbr, count: `${b.chapters}${b.osis === 'Ps' ? '편' : '장'}` })).filter((b) => (testament === 'ot' ? b.book <= 39 : b.book > 39));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="성경 찾기" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.row}>
            <TextField
              accessibilityLabel="장·절로 바로 가기"
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                setError('');
              }}
              onSubmitEditing={go}
              onClear={() => {
                setQuery('');
                setError('');
              }}
              clearLabel="장·절 지우기"
              returnKeyType="go"
              placeholder="예: 요3:16"
            />
            <BigButton variant="primary" label="이동" onPress={go} />
          </View>
          {error ? (
            <AppText tone="primary" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : (
            <AppText tone="ink-muted">‘요한복음 3장 16절’처럼 써도 돼요</AppText>
          )}
        </View>

        {recent.length > 0 && (
          <View style={[styles.section, styles.divided, { borderTopColor: c.line }]}>
            <AppText variant="ui-title" accessibilityRole="header">
              최근에 읽은 말씀
            </AppText>
            {recent.map((r) => (
              <ChapterRow key={`${r.book}:${r.chapter}`} title={chapterTitle(r)} when={r.when} onPress={() => openChapter(r.book, r.chapter)} />
            ))}
            <AppText tone="ink-muted">최근 5장까지 보여요.</AppText>
          </View>
        )}

        <View style={[styles.section, styles.divided, { borderTopColor: c.line }]}>
          <AppText variant="ui-title" accessibilityRole="header">
            성경 고르기
          </AppText>
          <SegmentedTabs
            accessibilityLabel="구약과 신약"
            value={testament}
            onChange={setTestament}
            options={[
              { value: 'ot', label: '구약 39권' },
              { value: 'nt', label: '신약 27권' },
            ]}
          />
        </View>
        {/* 한 권에 한 줄: 약칭 표·이름·장 수(2026-11-22) */}
        <View style={styles.section}>
          {list.map((b) => (
            <BookRow key={b.book} name={b.name} abbr={b.abbr} count={b.count} onPress={() => openBook(b.book)} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'stretch' },
  divided: { paddingTop: spacing['space-3'], borderTopWidth: 1 },
});

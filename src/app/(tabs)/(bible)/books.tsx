/**
 * 성경(2안 ⑧): 장·절로 바로 가기, 최근에 읽은 말씀(칩, 5장까지), 구약·신약, 갈래로 끊은 세 칸 격자.
 * 책을 누르면 장 고르기로 간다. 2026-12-16에 한 권에 한 줄 목록을 격자로 바꿨다.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { findVerse } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { listRecentChapters } from '@/data/user/records';
import { openBook, openChapter } from '@/features/reader/routes';
import { PARSE_ERROR_MESSAGES, parseReference } from '@/features/search/referenceParser';
import { BOOK_GROUPS, BOOKS } from '@/lib/books';
import { readTitle, type ChapterRef } from '@/lib/chapterNav';
import { relativeDay } from '@/lib/relativeTime';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { IconButton } from '@/ui/IconButton';
import { GroupLabel } from '@/ui/ListGroup';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { TextField } from '@/ui/TextField';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Testament = 'ot' | 'nt';
const TESTAMENTS: { value: Testament; label: string; count: number }[] = [
  { value: 'ot', label: '구약', count: 39 },
  { value: 'nt', label: '신약', count: 27 },
];

/** 좁은 칸에서 긴 책 이름이 낱말 가운데서 꺾이지 않게 끝 두 글자 앞에서 줄을 바꾼다(예: 데살로니가/전서, 예레미야/애가). */
const tileName = (name: string) => (name.length >= 6 ? `${name.slice(0, -2)}\n${name.slice(-2)}` : name);

export default function Books() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<(ChapterRef & { verse: number; when: string })[]>([]);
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
      void listRecentChapters(user, 5).then((rows) => setRecent(rows.map((r) => ({ book: r.book, chapter: r.chapter, verse: r.verse, when: relativeDay(r.readAt) }))));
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

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="성경" right={<IconButton icon="magnify" label="말씀 검색" onPress={() => router.push('/search')} />} />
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
              placeholder="바로 가기 · 예: 요3:16"
            />
            <BigButton variant="primary" label="이동" onPress={go} />
          </View>
          {error ? (
            <AppText variant="ui-caption" tone="primary" accessibilityLiveRegion="polite" style={styles.hint}>
              {error}
            </AppText>
          ) : null}
        </View>

        {recent.length > 0 ? (
          <View style={styles.section}>
            <GroupLabel>최근에 읽은 말씀</GroupLabel>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.bleed}>
              {recent.map((r) => (
                <Chip
                  key={`${r.book}:${r.chapter}`}
                  icon="clock-outline"
                  label={readTitle(r)}
                  accessibilityLabel={`${readTitle(r)}, ${r.when}`}
                  onPress={() => openChapter(r.book, r.chapter, r.verse)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View accessibilityRole="tablist" accessibilityLabel="구약과 신약" style={[styles.tabs, { borderBottomColor: c.line }]}>
          {TESTAMENTS.map((t) => {
            const on = t.value === testament;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="tab"
                accessibilityLabel={`${t.label} ${t.count}권`}
                accessibilityState={{ selected: on }}
                onPress={() => setTestament(t.value)}
                style={[styles.tab, { borderBottomColor: on ? c.ink : 'transparent' }]}>
                <AppText variant="ui-button" tone={on ? 'ink' : 'ink-muted'} style={on ? styles.bold : undefined}>
                  {t.label}
                </AppText>
                <AppText variant="ui-caption" tone="ink-muted">
                  {t.count}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {BOOK_GROUPS[testament].map((g) => (
          <View key={g.name} style={styles.section}>
            <GroupLabel>{g.name}</GroupLabel>
            <View style={styles.grid}>
              {BOOKS.slice(g.from - 1, g.to).map((b, i) => {
                const book = g.from + i;
                const count = `${b.chapters}${b.osis === 'Ps' ? '편' : '장'}`;
                return (
                  <View key={book} style={styles.cell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${b.name}, ${count}`}
                      onPress={() => openBook(book)}
                      style={({ pressed }) => [styles.tile, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.8 : 1 }]}>
                      <AppText variant="ui-body" style={styles.bold}>
                        {tileName(b.name)}
                      </AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        {count}
                      </AppText>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'stretch' },
  hint: { marginHorizontal: spacing['space-1'] },
  // 칩 줄은 화면 끝까지 밀려 나가게 한다.
  bleed: { marginHorizontal: -spacing.gutter },
  chips: { gap: spacing['space-2'], paddingHorizontal: spacing.gutter, paddingVertical: 4 },
  tabs: { flexDirection: 'row', gap: spacing.gutter, borderBottomWidth: 1 },
  tab: { flexDirection: 'row', alignItems: 'baseline', gap: 4, minHeight: size['touch-min'], paddingTop: spacing['space-2'], paddingHorizontal: 2, borderBottomWidth: 3 },
  bold: { fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -3 },
  cell: { width: '33.333%', padding: 3 },
  tile: { flex: 1, minHeight: 60, justifyContent: 'center', gap: 2, paddingVertical: spacing['space-2'], paddingHorizontal: spacing['space-3'], borderWidth: 1, borderRadius: radius['radius-md'] },
});

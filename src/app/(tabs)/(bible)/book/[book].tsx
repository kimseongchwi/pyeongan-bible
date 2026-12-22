/**
 * 장 고르기(2안 ⑨, 2026-12-16).
 * - 장을 누르면 바로 그 장을 1절부터 읽는다.
 * - 이 책을 읽던 곳이 있으면 맨 위 [읽던 곳 · 이어 읽기]로 그 절을 연다.
 * - [절로 바로 가기]를 펴면 장을 고른 뒤 절 번호를 눌러 그 절로 간다(예전 방식).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { listRecentChapters } from '@/data/user/records';
import { goBack, openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { AppText } from '@/ui/AppText';
import { ChoiceGrid } from '@/ui/ChoiceGrid';
import { GroupLabel, ListGroup, ListRow } from '@/ui/ListGroup';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const COLUMNS = 6;

export default function ChapterPicker() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const book = Number(useLocalSearchParams<{ book: string }>().book);
  const info = BOOKS[book - 1];
  const unit = info?.osis === 'Ps' ? '편' : '장';
  /** 절로 바로 가기를 폈는지 */
  const [byVerse, setByVerse] = useState(false);
  const [chapter, setChapter] = useState<number | null>(null);
  const [verses, setVerses] = useState<VerseRow[]>([]);
  /** 이 책에서 마지막으로 읽던 곳 */
  const [last, setLast] = useState<{ chapter: number; verse: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void listRecentChapters(user, 1200).then((rows) => {
        const row = rows.find((r) => r.book === book);
        setLast(row ? { chapter: row.chapter, verse: row.verse } : null);
      });
    }, [user, book]),
  );

  useEffect(() => {
    if (byVerse && chapter) void getChapter(bible, book, chapter).then(setVerses);
  }, [bible, book, chapter, byVerse]);

  if (!info) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
        <ScreenHeader title="성경 찾기" onBack={() => goBack('/books')} />
        <AppText style={styles.page}>그런 책이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  const chapters = Array.from({ length: info.chapters }, (_, i) => i + 1);
  const pick = (n: number) => {
    if (!byVerse) return openChapter(book, n);
    setVerses([]);
    setChapter(n);
  };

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
            <MaterialCommunityIcons name="arrow-right" size={20} color={c.focus} />
          </Pressable>
        ) : null}

        <View style={styles.section}>
          <GroupLabel>{byVerse ? `${unit}을 고른 뒤 아래에서 절을 누르세요` : `${unit}을 누르면 바로 읽어요`}</GroupLabel>
          <ChoiceGrid
            kind="number"
            columns={COLUMNS}
            selectedKey={byVerse && chapter ? String(chapter) : undefined}
            choices={chapters.map((n) => ({ key: String(n), label: String(n), accessibilityLabel: `${n}${unit}` }))}
            onSelect={(key) => pick(Number(key))}
          />
        </View>

        <ListGroup inset={16}>
          <ListRow
            title="절로 바로 가기"
            sub={`${unit}과 절을 함께 골라요`}
            end={byVerse ? 'chevron-up' : 'chevron-down'}
            accessibilityLabel={`절로 바로 가기, ${byVerse ? '펼쳐짐' : '접힘'}`}
            onPress={() => {
              setByVerse(!byVerse);
              setChapter(null);
              setVerses([]);
            }}
          />
        </ListGroup>

        {byVerse && chapter ? (
          <View style={styles.section}>
            <GroupLabel>{`${chapter}${unit}의 절 · 누르면 그 절부터 읽어요`}</GroupLabel>
            <ChoiceGrid
              kind="number"
              columns={COLUMNS}
              choices={verses.map((v) => ({ key: String(v.verse), label: v.label, accessibilityLabel: `${v.label}절` }))}
              onSelect={(key) => openChapter(book, chapter, Number(key))}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: spacing['space-4'], borderRadius: radius['radius-lg'] },
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
});

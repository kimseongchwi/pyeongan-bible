/** 장·절 고르기(목업 ④): 장을 누르면 [N장 처음부터 읽기]와 절 번호가 나온다. */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { goBack, openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ChoiceGrid } from '@/ui/ChoiceGrid';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function ChapterPicker() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const book = Number(useLocalSearchParams<{ book: string }>().book);
  const info = BOOKS[book - 1];
  const unit = info?.osis === 'Ps' ? '편' : '장';
  const [chapter, setChapter] = useState<number | null>(info?.chapters === 1 ? 1 : null);
  const [verses, setVerses] = useState<VerseRow[]>([]);

  useEffect(() => {
    if (chapter) void getChapter(bible, book, chapter).then(setVerses);
  }, [bible, book, chapter]);

  if (!info) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
        <ScreenHeader title="성경 찾기" backLabel="다른 책 고르기" onBack={() => goBack('/books')} />
        <AppText style={styles.page}>그런 책이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  const chapters = Array.from({ length: info.chapters }, (_, i) => i + 1);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={info.name} backLabel="다른 책 고르기" onBack={() => goBack('/books')} />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.titleRow}>
          <AppText variant="ui-title" style={styles.grow}>
            {unit} 고르기
          </AppText>
          <AppText tone="ink-muted">
            모두 {info.chapters}
            {unit}
          </AppText>
        </View>
        <ChoiceGrid
          kind="number"
          columns={5}
          selectedKey={chapter ? String(chapter) : undefined}
          choices={chapters.map((n) => ({ key: String(n), label: String(n), accessibilityLabel: `${n}${unit}` }))}
          onSelect={(key) => setChapter(Number(key))}
        />
        {chapter ? (
          <>
            <BigButton block variant="primary" label={`${chapter}${unit} 처음부터 읽기`} onPress={() => openChapter(book, chapter)} />
            <View style={[styles.titleRow, styles.divider, { borderTopColor: c.line }]}>
              <AppText variant="ui-title" style={styles.grow}>
                절로 바로 가기
              </AppText>
              <AppText tone="ink-muted">안 골라도 돼요</AppText>
            </View>
            <ChoiceGrid
              kind="number"
              columns={6}
              choices={verses.map((v) => ({ key: String(v.verse), label: v.label, accessibilityLabel: `${v.label}절` }))}
              onSelect={(key) => openChapter(book, chapter, Number(key))}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing['space-3'] },
  divider: { borderTopWidth: 1, paddingTop: spacing['space-3'] },
  grow: { flex: 1 },
});

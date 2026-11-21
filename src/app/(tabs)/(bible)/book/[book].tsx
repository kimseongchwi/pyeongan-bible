/** 장·절 고르기(목업 ④): 장을 누르면 [N장 처음부터 읽기]와 절 번호가 나온다. */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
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
        <ScreenHeader title="성경 찾기" onBack={() => goBack('/books')} />
        <AppText style={styles.page}>그런 책이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  const chapters = Array.from({ length: info.chapters }, (_, i) => i + 1);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={info.name} onBack={() => goBack('/books')} />
      <ScrollView contentContainerStyle={styles.page}>
        <AppText variant="ui-title" accessibilityRole="header">
          {unit} 고르기
        </AppText>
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
            <AppText variant="ui-title" accessibilityRole="header" style={[styles.divider, { borderTopColor: c.line }]}>
              절로 바로 가기
            </AppText>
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
  divider: { borderTopWidth: 1, paddingTop: spacing['space-3'] },
});

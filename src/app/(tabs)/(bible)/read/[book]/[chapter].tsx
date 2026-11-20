/**
 * 본문 읽기(목업 ⑤): 절마다 번호와 본문, 아래에 [이전 장] [다음 장].
 * - 읽는 동안 화면이 꺼지지 않는다.
 * - 화면 맨 위에 보이는 절을 읽던 위치로 저장한다(스크롤이 멈추고 1초 뒤).
 * - 주소의 v(절 번호)가 있으면 그 절이 맨 위에 오게 연다.
 * - [듣기]는 V1에서 더한다.
 * - 성경 탭 안에 있어 아래 탭 바가 함께 보인다. [이전 장][다음 장]은 탭 바 바로 위에 둔다.
 */
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { setLastPosition } from '@/data/user/records';
import { chapterTitle, nextChapter, prevChapter } from '@/features/reader/chapterNav';
import { goBack, openBookFromReader, openChapter } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function Reader() {
  useKeepAwake();
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const params = useLocalSearchParams<{ book: string; chapter: string; v?: string }>();
  const book = Number(params.book);
  const chapter = Number(params.chapter);
  const targetVerse = params.v ? Number(params.v) : undefined;
  const valid = BOOKS[book - 1] !== undefined && chapter >= 1 && chapter <= (BOOKS[book - 1]?.chapters ?? 0);

  const [verses, setVerses] = useState<VerseRow[]>([]);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<number, number>());
  const scrolledToTarget = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!valid) return;
    scrolledToTarget.current = false;
    offsets.current.clear();
    void getChapter(bible, book, chapter).then((rows) => {
      setVerses(rows);
      // 장을 열면 바로 읽던 위치로 저장한다(절이 없으면 첫 절).
      const start = rows.find((r) => targetVerse !== undefined && r.verse <= targetVerse && targetVerse <= Number(r.label.split('-').pop())) ?? rows[0];
      if (start) void setLastPosition(user, start.vkey);
    });
  }, [bible, user, book, chapter, targetVerse, valid]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);

  const onVerseLayout = (row: VerseRow, y: number) => {
    offsets.current.set(row.vkey, y);
    if (scrolledToTarget.current || targetVerse === undefined) return;
    const last = Number(row.label.split('-').pop());
    if (row.verse <= targetVerse && targetVerse <= last) {
      scrolledToTarget.current = true;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing['space-2']), animated: false });
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      let top: number | undefined;
      for (const row of verses) {
        const offset = offsets.current.get(row.vkey);
        if (offset !== undefined && offset <= y + 1) top = row.vkey;
      }
      void setLastPosition(user, top ?? verses[0]?.vkey ?? book * 1_000_000 + chapter * 1_000 + 1);
    }, 1000);
  };

  const here = { book, chapter };
  const prev = valid ? prevChapter(here) : null;
  const next = valid ? nextChapter(here) : null;

  if (!valid) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
        <ScreenHeader title="성경 찾기" backLabel="홈으로" onBack={() => goBack('/')} />
        <AppText style={styles.text}>그런 장이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <ScreenHeader title={chapterTitle(here)} backLabel="다른 장 고르기" onBack={() => openBookFromReader(book)} />
      <ScrollView ref={scrollRef} onScroll={onScroll} scrollEventThrottle={200} contentContainerStyle={styles.page}>
        <AppText tone="ink-muted">개역한글판</AppText>
        {verses.map((row) => (
          <View key={row.vkey} onLayout={(e) => onVerseLayout(row, e.nativeEvent.layout.y)} style={styles.verseBlock}>
            {row.title ? (
              <AppText variant="read" tone="ink-muted">
                {row.title}
              </AppText>
            ) : null}
            <View style={styles.verse}>
              <AppText variant="verse-number" tone="ink-muted" style={styles.number}>
                {row.label}
              </AppText>
              <AppText variant="read" tone={row.omitted ? 'ink-muted' : 'ink'} style={styles.text}>
                {row.omitted ? '(없음)' : row.text}
              </AppText>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.bar, { borderTopColor: c.line, backgroundColor: c.paper }]}>
        <View style={styles.grow}>
          <BigButton
            block
            label="이전 장"
            accessibilityLabel={prev ? `이전 장, ${chapterTitle(prev)}` : '이전 장 없음'}
            disabled={!prev}
            onPress={() => prev && openChapter(prev.book, prev.chapter, undefined, 'replace')}
          />
        </View>
        <View style={styles.grow}>
          <BigButton
            block
            variant="primary"
            label="다음 장"
            accessibilityLabel={next ? `다음 장, ${chapterTitle(next)}` : '다음 장 없음'}
            disabled={!next}
            onPress={() => next && openChapter(next.book, next.chapter, undefined, 'replace')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-1'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-4'] },
  verseBlock: { gap: spacing['space-1'], paddingVertical: spacing['space-2'] },
  verse: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'baseline' },
  number: { minWidth: 26, textAlign: 'right' },
  text: { flex: 1 },
  bar: { flexDirection: 'row', gap: spacing['space-2'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-3'], borderTopWidth: 1 },
  grow: { flex: 1 },
});

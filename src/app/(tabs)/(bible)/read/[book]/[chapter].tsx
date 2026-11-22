/**
 * 본문 읽기(목업 ⑤): 절마다 번호와 본문, 아래에 [이전 장] [다음 장].
 * - 읽는 동안 화면이 꺼지지 않는다.
 * - 화면 맨 위에 보이는 절을 읽던 위치로 저장한다(스크롤이 멈추고 1초 뒤).
 * - 주소의 v(절 번호)가 있으면 그 절이 맨 위에 오게 연다.
 * - 절을 누르면 절 메뉴(목업 ⑤-1): 책갈피·형광펜·메모·복사·공유·듣기(이 절부터). 한 뒤에는 10초 동안 [되돌리기].
 * - 형광펜을 칠한 절은 본문에 그 색 바탕, 책갈피·메모가 있는 절은 번호 앞에 표시.
 * - [▶ 듣기]: 1절부터 휴대폰 음성으로 읽고 버튼이 [■ 멈추기]로 바뀐다(목업 ⑦). 아래 바의 아이콘은 글자 위에 둔다(작은 휴대폰에서 두 줄로 꺾이지 않게). 장 끝이면 다음 장으로 넘어가 이어 읽고, 화면이 꺼져도 이어 읽는다.
 * - 성경 탭 안에 있어 아래 탭 바가 함께 보인다. [이전 장][다음 장]은 탭 바 바로 위에 둔다.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { useDisplaySettings } from '@/stores/displaySettings';
import {
  addBookmark,
  chapterBookmarks,
  chapterHighlights,
  chapterNotes,
  removeBookmark,
  removeHighlight,
  restoreBookmark,
  restoreHighlight,
  setHighlight,
  setLastPosition,
  type HighlightColor,
} from '@/data/user/records';
import { chapterTitle, nextChapter, prevChapter } from '@/lib/chapterNav';
import { startListening, stopListening } from '@/features/audio/speech';
import { goBack, openChapter, toOrigin } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { fromVkey } from '@/lib/vkey';
import { useListening } from '@/stores/listening';
import { shareText, verseRef } from '@/lib/verseText';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { verseNumberMetrics } from '@/ui/scale';
import { radius, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';
import { VerseActionDialog, type VerseAction } from '@/ui/VerseActionDialog';

type Snack = { id: number; message: string; onUndo?: () => void };

export default function Reader() {
  // 웹은 화면 켜 두기를 못 하거나 늦게 켜질 수 있어, 끌 때 나는 경고는 무시한다.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { c } = useTheme();
  // 책갈피 표시는 절 번호와 같은 크기로 그린다.
  const numberSize = verseNumberMetrics(useDisplaySettings((s) => s.readStep)).fontSize;
  const showNumbers = useDisplaySettings((s) => s.showVerseNumbers);
  const bible = useBibleDb();
  const user = useUserDb();
  const params = useLocalSearchParams<{ book: string; chapter: string; v?: string; from?: string }>();
  const book = Number(params.book);
  const chapter = Number(params.chapter);
  const targetVerse = params.v ? Number(params.v) : undefined;
  const from = toOrigin(params.from);
  const valid = BOOKS[book - 1] !== undefined && chapter >= 1 && chapter <= (BOOKS[book - 1]?.chapters ?? 0);

  const [verses, setVerses] = useState<VerseRow[]>([]);
  const [bookmarks, setBookmarks] = useState<Map<number, number>>(new Map());
  const [highlights, setHighlights] = useState<Map<number, { id: number; color: HighlightColor }>>(new Map());
  const [notes, setNotes] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<VerseRow | null>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<number, number>());
  const heights = useRef(new Map<number, number>());
  const scrollY = useRef(0);
  const viewHeight = useRef(0);
  const scrolledToTarget = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 책갈피·형광펜·메모 표시를 함께 읽는다.
  const loadMarks = useCallback(
    () =>
      Promise.all([chapterBookmarks(user, book, chapter), chapterHighlights(user, book, chapter), chapterNotes(user, book, chapter)]).then(([b, h, n]) => {
        setBookmarks(b);
        setHighlights(h);
        setNotes(n);
      }),
    [user, book, chapter],
  );
  // 메모 쓰기 화면에서 돌아오면 메모 표시를 새로 읽는다.
  useFocusEffect(
    useCallback(() => {
      void loadMarks();
    }, [loadMarks]),
  );

  useEffect(() => {
    if (!valid) return;
    scrolledToTarget.current = false;
    offsets.current.clear();
    heights.current.clear();
    void loadMarks();
    void getChapter(bible, book, chapter).then((rows) => {
      setVerses(rows);
      // 장을 열면 바로 읽던 위치로 저장한다(절이 없으면 첫 절).
      const start = rows.find((r) => targetVerse !== undefined && r.verse <= targetVerse && targetVerse <= Number(r.label.split('-').pop())) ?? rows[0];
      if (start) void setLastPosition(user, start.vkey);
    });
  }, [bible, user, book, chapter, targetVerse, valid, loadMarks]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);

  /**
   * 절을 누르면 메뉴를 열기 전에 그 절이 메뉴에 가리지 않게 스크롤한다.
   * 메뉴는 화면 아래쪽을 덮으므로, 절이 본문 칸의 위쪽 45% 안에 다 들어 있지 않으면 절을 맨 위로 올린다.
   */
  const selectVerse = (row: VerseRow) => {
    const y = offsets.current.get(row.vkey);
    const height = heights.current.get(row.vkey) ?? 0;
    if (y !== undefined) {
      const top = scrollY.current;
      const visibleBottom = top + viewHeight.current * 0.45;
      if (y < top || y + height > visibleBottom) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing['space-2']), animated: true });
        // 스크롤이 끝난 뒤에 메뉴를 연다(메뉴가 먼저 뜨면 어느 절인지 안 보인다).
        setTimeout(() => setSelected(row), 300);
        return;
      }
    }
    setSelected(row);
  };

  const onVerseLayout = (row: VerseRow, y: number, height: number) => {
    offsets.current.set(row.vkey, y);
    heights.current.set(row.vkey, height);
    if (scrolledToTarget.current || targetVerse === undefined) return;
    const last = Number(row.label.split('-').pop());
    if (row.verse <= targetVerse && targetVerse <= last) {
      scrolledToTarget.current = true;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing['space-2']), animated: false });
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    scrollY.current = y;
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

  // 같은 띠를 새로 띄우려면 id를 바꾼다(앞 띠의 id에 1을 더한다).
  const showSnack = (message: string, onUndo?: () => void) => setSnack((prev) => ({ id: (prev?.id ?? 0) + 1, message, onUndo }));

  const onAction = async (action: VerseAction) => {
    const row = selected;
    if (!row) return;
    setSelected(null);
    if (action === 'bookmark') {
      const id = bookmarks.get(row.vkey);
      if (id !== undefined) {
        await removeBookmark(user, id);
        await loadMarks();
        showSnack('책갈피를 뺐어요', () => void restoreBookmark(user, id).then(loadMarks));
      } else {
        const newId = await addBookmark(user, row.vkey);
        await loadMarks();
        showSnack('책갈피에 넣었어요', () => void removeBookmark(user, newId).then(loadMarks));
      }
    } else if (action === 'memo') {
      router.push({ pathname: '/memo/[vkey]', params: from ? { vkey: String(row.vkey), from } : { vkey: String(row.vkey) } });
    } else if (action === 'listen') {
      listenFrom(row.vkey);
    } else if (action === 'copy') {
      await Clipboard.setStringAsync(shareText(book, chapter, row.label, row.text));
      showSnack('복사했어요');
    } else {
      const text = shareText(book, chapter, row.label, row.text);
      try {
        await Share.share({ message: text });
      } catch {
        // 공유 창을 못 여는 곳(공유를 지원하지 않는 컴퓨터 브라우저 등)에서는 대신 복사해 둔다.
        await Clipboard.setStringAsync(text);
        showSnack('여기서는 공유가 안 돼서 복사했어요');
      }
    }
  };

  const onHighlight = async (color: HighlightColor | null) => {
    const row = selected;
    if (!row) return;
    setSelected(null);
    const current = highlights.get(row.vkey);
    if (color === null) {
      if (!current) return;
      await removeHighlight(user, current.id);
      await loadMarks();
      showSnack('형광펜을 지웠어요', () => void restoreHighlight(user, current.id).then(loadMarks));
      return;
    }
    const { id, previous } = await setHighlight(user, row.vkey, color);
    await loadMarks();
    showSnack('형광펜을 칠했어요', () => void (previous ? restoreHighlight(user, id, previous) : removeHighlight(user, id)).then(loadMarks));
  };

  const here = { book, chapter };
  const prev = valid ? prevChapter(here) : null;
  const next = valid ? nextChapter(here) : null;

  // 듣기(목업 ⑦): 읽기는 화면과 따로 돈다(features/audio/speech). 화면이 꺼져도 미리 넣어 둔 절까지 이어 읽는다.
  // 이 화면은 읽는 절을 강조하고 따라 내려가며, 읽기가 다음 장으로 넘어가면 그 장을 연다.
  const playing = useListening((s) => s.playing);
  const readingKey = useListening((s) => s.vkey);
  const inThisChapter = (vkey: number) => Math.floor(vkey / 1_000) === book * 1_000 + chapter;
  const reading = playing && readingKey !== null ? verses.find((v) => v.vkey === readingKey) : undefined;
  const focused = useRef(false);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        // 다른 화면으로 떠나면 멈춘다. 읽기가 다음 장으로 넘어가 장을 바꾸는 경우는 멈추지 않는다.
        const { vkey } = useListening.getState();
        if (vkey !== null && Math.floor(vkey / 1_000) === book * 1_000 + chapter) stopListening();
      };
    }, [book, chapter]),
  );

  useEffect(() => {
    if (!playing || readingKey === null) return;
    if (inThisChapter(readingKey)) {
      const y = offsets.current.get(readingKey);
      if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing['space-2']), animated: true });
    } else if (focused.current) {
      const at = fromVkey(readingKey);
      openChapter(at.book, at.chapter, at.verse > 1 ? at.verse : undefined, { mode: 'replace', from });
    }
    // inThisChapter는 book·chapter로만 정해진다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, readingKey, book, chapter, from]);

  const listenFrom = (vkey: number) => void startListening(bible, vkey);

  // 듣는 중에 [이전 장]·[다음 장]을 누르면 바로 멈추고 그 장을 연다(2026-11-21).
  const goChapter = (target: { book: number; chapter: number } | null) => {
    if (!target) return;
    if (playing) stopListening();
    openChapter(target.book, target.chapter, undefined, { mode: 'replace', from });
  };

  if (!valid) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
        <ScreenHeader title="성경 찾기" onBack={() => goBack('/')} />
        <AppText style={styles.text}>그런 장이 없어요.</AppText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <ScreenHeader title={chapterTitle(here)} onBack={() => goBack('/books', from)} />
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onLayout={(e) => {
          viewHeight.current = e.nativeEvent.layout.height;
        }}
        contentContainerStyle={styles.page}>
        {verses.map((row) => {
          const marked = bookmarks.has(row.vkey);
          const hasNote = notes.has(row.vkey);
          const hl = highlights.get(row.vkey);
          const on = selected?.vkey === row.vkey || reading?.vkey === row.vkey;
          return (
            <View key={row.vkey} onLayout={(e) => onVerseLayout(row, e.nativeEvent.layout.y, e.nativeEvent.layout.height)} style={styles.verseBlock}>
              {row.title ? (
                <AppText variant="read" tone="ink-muted">
                  {row.title}
                </AppText>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${row.label}절${marked ? ', 책갈피' : ''}${hl ? ', 형광펜' : ''}${hasNote ? ', 메모' : ''}. ${row.omitted ? '없음' : row.text}`}
                accessibilityHint="누르면 절 메뉴가 열려요"
                disabled={!!row.omitted}
                onPress={() => selectVerse(row)}
                style={({ pressed }) => [styles.verse, { backgroundColor: on || pressed ? c['primary-soft'] : 'transparent' }]}>
                {/* 책갈피·메모가 있는 절은 절 번호 바로 앞에 표시를 둔다. 절 번호를 숨겨도 표시는 남긴다. */}
                {showNumbers || marked || hasNote ? (
                  <AppText variant="verse-number" tone="ink-muted" style={showNumbers ? styles.number : undefined}>
                    {marked ? <MaterialCommunityIcons name="bookmark" size={numberSize} color={c.primary} /> : null}
                    {hasNote ? <MaterialCommunityIcons name="note-text" size={numberSize} color={c.primary} /> : null}
                    {showNumbers ? row.label : null}
                  </AppText>
                ) : null}
                <AppText variant="read" tone={row.omitted ? 'ink-muted' : 'ink'} style={styles.text}>
                  {row.omitted ? '(없음)' : hl ? <Text style={{ backgroundColor: c[`hl-${hl.color}`] }}>{row.text}</Text> : row.text}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
      {snack ? <UndoSnackbar key={snack.id} message={snack.message} onUndo={snack.onUndo} onClose={() => setSnack(null)} /> : null}
      <View style={[styles.bar, { borderTopColor: c.line, backgroundColor: c.paper }]}>
        <View style={styles.grow}>
          <BigButton
            block
            dense
            icon="chevron-left"
            label="이전 장"
            accessibilityLabel={prev ? `이전 장, ${chapterTitle(prev)}` : '이전 장 없음'}
            disabled={!prev}
            onPress={() => goChapter(prev)}
          />
        </View>
        <View style={styles.grow}>
          <BigButton
            block
            dense
            icon={playing ? 'stop' : 'play'}
            label={playing ? '멈추기' : '듣기'}
            accessibilityLabel={playing ? '멈추기' : '듣기, 1절부터 읽어 줘요'}
            onPress={() => (playing ? stopListening() : verses[0] && listenFrom(verses[0].vkey))}
          />
        </View>
        <View style={styles.grow}>
          <BigButton
            block
            dense
            icon="chevron-right"
            variant="primary"
            label="다음 장"
            accessibilityLabel={next ? `다음 장, ${chapterTitle(next)}` : '다음 장 없음'}
            disabled={!next}
            onPress={() => goChapter(next)}
          />
        </View>
      </View>
      <VerseActionDialog
        title={selected ? verseRef(book, chapter, selected.label) : null}
        bookmarked={selected ? bookmarks.has(selected.vkey) : false}
        highlight={selected ? (highlights.get(selected.vkey)?.color ?? null) : null}
        hasNote={selected ? notes.has(selected.vkey) : false}
        onAction={(a) => void onAction(a)}
        onHighlight={(color) => void onHighlight(color)}
        onClose={() => setSelected(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-1'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-4'] },
  verseBlock: { gap: spacing['space-1'] },
  verse: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'baseline', paddingVertical: spacing['space-2'], marginHorizontal: -spacing['space-2'], paddingHorizontal: spacing['space-2'], borderRadius: radius['radius-sm'] },
  number: { minWidth: 26, textAlign: 'right' },
  text: { flex: 1 },
  bar: { flexDirection: 'row', gap: spacing['space-2'], paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-3'], borderTopWidth: 1 },
  grow: { flex: 1 },
});

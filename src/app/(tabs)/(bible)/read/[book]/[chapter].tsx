/**
 * 본문 읽기(2안 ②).
 * - 머리글: 뒤로 가기, 제목 버튼("요한복음 3장 ▾", 누르면 장 고르기), [가](글자 설정 시트), [검색].
 * - 머리글 아래 얇은 막대가 이 장을 어디쯤 읽고 있는지 보여 준다.
 * - 아래에 떠 있는 바: [‹ 이전 장] [▶ 듣기] [다음 장 ›]. 듣기는 화면 맨 위에 보이는 절부터 읽는다.
 * - 듣는 동안에는 그 바가 듣기 바로 바뀐다(2026-12-22, 듣기 탭을 없앰): 읽는 절, [빠르기] [앞 절] [멈추기] [다음 절] [잠들기 전 끄기]. 빠르기와 달 모양은 듣기 설정 시트를 연다.
 * - 주소에 listen=1이 있으면 열자마자 그 절부터 듣는다(오늘의 [듣기]).
 * - 장 끝에는 [다음 장 읽기] 카드가 있다.
 * - 읽는 동안 화면이 꺼지지 않는다.
 * - 화면 맨 위에 보이는 절을 읽던 위치로 저장한다(스크롤이 멈추고 1초 뒤, 화면을 떠나거나 앱을 내릴 때는 곧바로). 장마다 따로 기억한다.
 * - 주소의 v(절 번호)가 있으면 그 절이 맨 위에 오게 연다.
 * - 절을 누르면 아래에서 절 메뉴(2안 ③)가 올라온다: 형광펜·책갈피·메모·복사·공유·이 절부터 듣기. 한 뒤에는 10초 동안 [되돌리기].
 * - 형광펜을 칠한 절은 본문에 그 색 바탕, 책갈피·메모가 있는 절은 번호 앞에 표시.
 * - 듣기는 다른 화면으로 가도 이어진다(아래 탭 위의 작은 듣기 바에서 멈춘다). 장 끝이면 다음 장으로 넘어가 이어 읽고, 화면이 꺼져도 이어 읽는다.
 */
import * as Clipboard from 'expo-clipboard';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { AppState, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { useDisplaySettings } from '@/stores/displaySettings';
import {
  addBookmark,
  chapterBookmarks,
  chapterDoneAt,
  chapterHighlights,
  chapterNotes,
  markChapterDone,
  removeBookmark,
  removeHighlight,
  restoreBookmark,
  restoreHighlight,
  setHighlight,
  setLastPosition,
  type HighlightColor,
} from '@/data/user/records';
import { chapterTitle, nextChapter, prevChapter } from '@/lib/chapterNav';
import { ListenBar } from '@/features/audio/ListenBar';
import { ListenSheet } from '@/features/audio/ListenSheet';
import { startListening, stopListening } from '@/features/audio/speech';
import { DisplaySettingsPanel } from '@/features/display/DisplaySettingsPanel';
import { goBack, openBook, openChapter, toOrigin } from '@/features/reader/routes';
import { BOOKS } from '@/lib/books';
import { fromVkey } from '@/lib/vkey';
import { useListening } from '@/stores/listening';
import { shareText, verseRef } from '@/lib/verseText';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { verseNumberMetrics } from '@/ui/scale';
import { colors, radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';
import { VerseSheet, type VerseAction } from '@/ui/VerseSheet';
import { Icon } from '@/ui/Icon';

type Snack = { id: number; message: string; onUndo?: () => void };

/** 장을 연 뒤 이만큼은 지나야 끝까지 읽은 것으로 적는다(ms). */
const MIN_READ_MS = 5000;
/** 맨 아래에서 이만큼 안으로 들어오면 장 끝을 본 것으로 친다(장 끝 카드와 아래 여백의 높이쯤). */
const END_SLACK = 160;

export default function Reader() {
  // 웹은 화면 켜 두기를 못 하거나 늦게 켜질 수 있어, 끌 때 나는 경고는 무시한다.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { c } = useTheme();
  // 책갈피 표시는 절 번호와 같은 크기로 그린다.
  const numberSize = verseNumberMetrics(useDisplaySettings((s) => s.readStep)).fontSize;
  const showNumbers = useDisplaySettings((s) => s.showVerseNumbers);
  const bible = useBibleDb();
  const user = useUserDb();
  const params = useLocalSearchParams<{ book: string; chapter: string; v?: string; from?: string; listen?: string }>();
  const autoListen = params.listen === '1';
  const autoListened = useRef(false);
  const book = Number(params.book);
  const chapter = Number(params.chapter);
  const targetVerse = params.v ? Number(params.v) : undefined;
  const from = toOrigin(params.from);
  const valid = BOOKS[book - 1] !== undefined && chapter >= 1 && chapter <= (BOOKS[book - 1]?.chapters ?? 0);

  const [verses, setVerses] = useState<VerseRow[]>([]);
  // 저장할 때(화면을 떠난 뒤에도) 지금 장의 절 목록을 읽으려고 따로 둔다.
  const versesRef = useRef<VerseRow[]>([]);
  const [bookmarks, setBookmarks] = useState<Map<number, number>>(new Map());
  const [highlights, setHighlights] = useState<Map<number, { id: number; color: HighlightColor }>>(new Map());
  const [notes, setNotes] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<VerseRow | null>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  const [textSettings, setTextSettings] = useState(false);
  const [listenSettings, setListenSettings] = useState(false);
  const progressRef = useRef<ProgressHandle>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<number, number>());
  const heights = useRef(new Map<number, number>());
  const scrollY = useRef(0);
  const viewHeight = useRef(0);
  const scrolledToTarget = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 장 끝까지 읽으면 읽은 장으로 적는다(통독 진행). 장을 열기만 한 것은 세지 않는다(2026-12-22).
  const openedAt = useRef(0);
  const endSeen = useRef(false);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [doneMark, setDoneMark] = useState<{ key: string; done: boolean } | null>(null);
  const chapterKey = `${book}:${chapter}`;
  const doneHere = doneMark?.key === chapterKey && doneMark.done;

  useEffect(() => {
    if (!valid) return;
    openedAt.current = Date.now();
    endSeen.current = false;
    const key = `${book}:${chapter}`;
    void chapterDoneAt(user, book, chapter).then((at) => setDoneMark((prev) => (prev?.key === key && prev.done ? prev : { key, done: at !== null })));
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
      doneTimer.current = null;
    };
  }, [valid, user, book, chapter]);

  /** 장 끝이 화면에 보였다. 잘못 들어온 장이 바로 읽은 것이 되지 않게, 장을 연 지 MIN_READ_MS가 지난 뒤에 적는다. */
  const reachEnd = () => {
    if (endSeen.current || versesRef.current.length === 0) return;
    endSeen.current = true;
    const key = `${book}:${chapter}`;
    doneTimer.current = setTimeout(
      () => void markChapterDone(user, book, chapter).then(() => setDoneMark({ key, done: true })),
      Math.max(0, MIN_READ_MS - (Date.now() - openedAt.current)),
    );
  };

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
    versesRef.current = [];
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    void loadMarks();
    void getChapter(bible, book, chapter).then((rows) => {
      setVerses(rows);
      versesRef.current = rows;
      // 장을 열면 바로 읽던 위치로 저장한다(절이 없으면 첫 절).
      const start = rows.find((r) => targetVerse !== undefined && r.verse <= targetVerse && targetVerse <= Number(r.label.split('-').pop())) ?? rows[0];
      if (start) void setLastPosition(user, start.vkey);
      // 오늘의 [듣기]로 열었으면 그 절부터 바로 읽는다(한 번만).
      if (start && autoListen && !autoListened.current) {
        autoListened.current = true;
        void startListening(bible, start.vkey);
      }
    });
  }, [bible, user, book, chapter, targetVerse, valid, loadMarks, autoListen]);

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

  /**
   * 화면 맨 위에 보이는 절을 읽던 위치로 저장한다.
   * 절 머리가 위쪽 가장자리보다 조금(space-4) 아래에 있어도 그 절로 친다.
   * 절로 바로 열면 그 절보다 space-2만큼 위에서 멈추므로, 이렇게 해야 열 때마다 한 절씩 앞으로 밀리지 않는다.
   */
  const savePosition = useCallback(() => {
    saveTimer.current = null;
    let top: number | undefined;
    for (const row of versesRef.current) {
      const offset = offsets.current.get(row.vkey);
      if (offset !== undefined && offset <= scrollY.current + spacing['space-4']) top = row.vkey;
    }
    const vkey = top ?? versesRef.current[0]?.vkey;
    if (vkey !== undefined) void setLastPosition(user, vkey);
  }, [user]);

  /** 기다리던 저장이 있으면 1초를 기다리지 않고 곧바로 저장한다(화면을 떠날 때, 앱을 내릴 때). */
  const flushPosition = useCallback(() => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    savePosition();
  }, [savePosition]);

  useFocusEffect(useCallback(() => flushPosition, [flushPosition]));

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flushPosition();
    });
    return () => sub.remove();
  }, [flushPosition]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    scrollY.current = contentOffset.y;
    const room = contentSize.height - layoutMeasurement.height;
    progressRef.current?.set(room > 0 ? contentOffset.y / room : 1);
    if (contentOffset.y >= room - END_SLACK) reachEnd();
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(savePosition, 1000);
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
    } else if (action === 'card') {
      router.push({ pathname: '/card/[vkey]', params: { vkey: String(row.vkey) } });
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
      // 다른 화면으로 떠나도 듣기는 이어진다(아래 탭 위의 작은 듣기 바에서 멈춘다).
      return () => {
        focused.current = false;
      };
    }, []),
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

  /** 화면 맨 위에 보이는 절(읽던 위치 저장과 같은 기준) */
  const topVerse = () => {
    let top: VerseRow | undefined;
    for (const row of versesRef.current) {
      const offset = offsets.current.get(row.vkey);
      if (offset !== undefined && offset <= scrollY.current + spacing['space-4'] && !row.omitted) top = row;
    }
    return top ?? versesRef.current[0];
  };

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
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={() => goBack('/books', from)} hitSlop={8} style={({ pressed }) => [styles.icon, { opacity: pressed ? 0.6 : 1 }]}>
          <Icon name="chevron-left" size={30} color={c.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${chapterTitle(here)}, 누르면 다른 장을 골라요`}
          onPress={() => openBook(book)}
          style={({ pressed }) => [styles.title, { opacity: pressed ? 0.6 : 1 }]}>
          <AppText variant="ui-title">{chapterTitle(here)}</AppText>
          <Icon name="chevron-down" size={22} color={c['ink-muted']} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="글자 설정" onPress={() => setTextSettings(true)} hitSlop={4} style={({ pressed }) => [styles.icon, styles.round, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
          <Icon name="type" size={22} color={c.ink} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="말씀 검색" onPress={() => router.push('/search')} hitSlop={4} style={({ pressed }) => [styles.icon, styles.round, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
          <Icon name="search" size={22} color={c.ink} />
        </Pressable>
      </View>
      <ReadProgress ref={progressRef} key={`${book}:${chapter}`} />
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onLayout={(e) => {
          viewHeight.current = e.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, height) => {
          // 한 화면에 다 들어오는 짧은 장은 내릴 일이 없으니 여기서 본다.
          if (viewHeight.current > 0 && height - END_SLACK <= viewHeight.current) reachEnd();
        }}
        contentContainerStyle={[styles.page, playing ? styles.pagePlaying : null]}>
        {verses.map((row) => {
          const marked = bookmarks.has(row.vkey);
          const hasNote = notes.has(row.vkey);
          const hl = highlights.get(row.vkey);
          const isReading = reading?.vkey === row.vkey;
          const on = selected?.vkey === row.vkey || isReading;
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
                {/* 지금 읽어 주는 절은 왼쪽에 파란 띠를 세운다. */}
                {isReading ? <View style={[styles.readingBar, { backgroundColor: c.primary }]} /> : null}
                {/* 절 번호는 흐린 글자색, 책갈피·메모 표시는 파란색이라 표시가 눈에 띈다(2026-12-22). 책갈피·메모가 있는 절은 절 번호 바로 앞에 표시를 둔다. 절 번호를 숨겨도 표시는 남긴다. */}
                {showNumbers || marked || hasNote ? (
                  <AppText variant="verse-number" tone="ink-muted" style={showNumbers ? styles.number : undefined}>
                    {marked ? <Icon name="bookmark" size={numberSize} color={c.primary} /> : null}
                    {hasNote ? <Icon name="file-text" size={numberSize} color={c.primary} /> : null}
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
        {/* 장 끝: 다 읽었다는 것을 알리고 다음 장으로 바로 넘어가게 한다(2026-12-16). */}
        {verses.length > 0 ? (
          <View style={[styles.end, { borderColor: c.line, backgroundColor: c.surface }]}>
            <AppText variant="ui-caption" tone="ink-muted">
              {`${chapterTitle(here)} 끝${doneHere ? ' · 읽었어요' : ''}`}
            </AppText>
            {next ? (
              <BigButton block variant="primary" label={`다음 장 읽기 · ${chapterTitle(next)}`} accessibilityLabel={`다음 장 읽기, ${chapterTitle(next)}`} onPress={() => goChapter(next)} />
            ) : (
              <AppText variant="ui-button">성경을 끝까지 읽었어요</AppText>
            )}
          </View>
        ) : null}
      </ScrollView>
      {/* 떠 있는 바는 밝은 바탕에서도 어두운 바탕에서도 짙은 색이다. 되돌리기 띠는 그 바에 가리지 않게 바로 위에 둔다. */}
      <View pointerEvents="box-none" style={styles.floatWrap}>
        {snack ? (
          <View style={styles.snack}>
            <UndoSnackbar key={snack.id} message={snack.message} onUndo={snack.onUndo} onClose={() => setSnack(null)} />
          </View>
        ) : null}
        {playing ? (
          <ListenBar label={reading?.label} lastLabel={verses[verses.length - 1]?.label.split('-').pop()} onOpenSettings={() => setListenSettings(true)} />
        ) : (
        <View style={[styles.float, { backgroundColor: colors.light.ink }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={prev ? `이전 장, ${chapterTitle(prev)}` : '이전 장 없음'}
            accessibilityState={{ disabled: !prev }}
            disabled={!prev}
            onPress={() => goChapter(prev)}
            style={({ pressed }) => [styles.side, { opacity: !prev ? 0.35 : pressed ? 0.6 : 1 }]}>
            <Icon name="chevron-left" size={20} color={colors.dark.ink} />
            <Text style={[styles.sideText, { color: colors.dark.ink }]}>{prev ? shortChapter(prev, book) : '처음'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="듣기, 보이는 절부터 읽어 줘요"
            onPress={() => {
              const row = topVerse();
              if (row) listenFrom(row.vkey);
            }}
            style={({ pressed }) => [styles.listen, { backgroundColor: colors.dark.primary, opacity: pressed ? 0.8 : 1 }]}>
            <Icon name="play" size={20} color={colors.dark['on-primary']} />
            <Text style={[styles.listenText, { color: colors.dark['on-primary'] }]}>듣기</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={next ? `다음 장, ${chapterTitle(next)}` : '다음 장 없음'}
            accessibilityState={{ disabled: !next }}
            disabled={!next}
            onPress={() => goChapter(next)}
            style={({ pressed }) => [styles.side, { opacity: !next ? 0.35 : pressed ? 0.6 : 1 }]}>
            <Text style={[styles.sideText, { color: colors.dark.ink }]}>{next ? shortChapter(next, book) : '끝'}</Text>
            <Icon name="chevron-right" size={20} color={colors.dark.ink} />
          </Pressable>
        </View>
        )}
      </View>
      <ListenSheet visible={listenSettings} onClose={() => setListenSettings(false)} />
      <TextSettingsSheet visible={textSettings} onClose={() => setTextSettings(false)} />
      <VerseSheet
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

/** 떠 있는 바의 장 이름: 같은 책이면 "4장", 책이 바뀌면 "마가복음 1장" */
function shortChapter(ref: { book: number; chapter: number }, book: number) {
  return ref.book === book ? `${ref.chapter}${BOOKS[book - 1].osis === 'Ps' ? '편' : '장'}` : chapterTitle(ref);
}

type ProgressHandle = { set: (value: number) => void };

/** 머리글 아래 얇은 막대: 이 장을 어디쯤 읽고 있는지. 스크롤할 때 본문 전체를 다시 그리지 않게 따로 둔다. */
function ReadProgress({ ref }: { ref: Ref<ProgressHandle> }) {
  const { c } = useTheme();
  const [value, setValue] = useState(0);
  useImperativeHandle(ref, () => ({ set: (v: number) => setValue(Math.round(Math.min(1, Math.max(0, v)) * 100)) }), []);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="이 장을 읽은 만큼" accessibilityValue={{ min: 0, max: 100, now: value }} style={[styles.progress, { backgroundColor: c.line }]}>
      <View style={{ width: `${value}%`, height: '100%', backgroundColor: c.primary }} />
    </View>
  );
}

/** 글자 설정 시트: 본문 글자 크기·줄 간격·글꼴·바탕. 화면 설정과 같은 칸을 본문 위에 띄운다. */
function TextSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetFill}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} style={styles.backdrop} />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.paper, paddingBottom: Math.max(insets.bottom, spacing['space-4']) }]}>
          <View style={styles.sheetHead}>
            <AppText variant="ui-title" accessibilityRole="header" style={styles.text}>
              글자 설정
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={8} style={({ pressed }) => [styles.close, { backgroundColor: c.sepia, opacity: pressed ? 0.7 : 1 }]}>
              <Icon name="x" size={20} color={c.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>
            <DisplaySettingsPanel preview={false} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'], minHeight: size['touch-large'], paddingLeft: spacing['space-2'], paddingRight: spacing.gutter },
  icon: { width: size['touch-min'], height: size['touch-min'], alignItems: 'center', justifyContent: 'center' },
  round: { borderWidth: 1, borderRadius: size['touch-min'] / 2 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: size['touch-min'] },
  progress: { height: 3 },
  page: { gap: spacing['space-1'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-4'], paddingBottom: 96 },
  pagePlaying: { paddingBottom: 148 },
  readingBar: { position: 'absolute', left: 0, top: 4, bottom: 4, width: 3, borderRadius: 2 },
  end: { gap: spacing['space-3'], alignItems: 'center', marginTop: spacing['space-6'], padding: spacing.gutter, borderWidth: 1, borderRadius: radius['radius-lg'] },
  verseBlock: { gap: spacing['space-1'] },
  verse: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'baseline', paddingVertical: spacing['space-1'], marginHorizontal: -spacing['space-2'], paddingHorizontal: spacing['space-2'], borderRadius: radius['radius-sm'] },
  number: { minWidth: 22, textAlign: 'right' },
  text: { flex: 1 },
  snack: { alignSelf: 'stretch' },
  floatWrap: { position: 'absolute', left: 0, right: 0, bottom: spacing['space-3'], alignItems: 'center' },
  float: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-1'], padding: 6, borderRadius: 30, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  side: { flexDirection: 'row', alignItems: 'center', minHeight: size['touch-min'], paddingHorizontal: spacing['space-2'] },
  sideText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  listen: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: size['touch-min'], paddingHorizontal: spacing['space-4'], borderRadius: 22 },
  listenText: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  sheetFill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(18,22,28,0.35)' },
  sheet: { maxHeight: '80%', borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 16 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-4'], paddingBottom: spacing['space-2'] },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { paddingHorizontal: spacing.gutter, paddingBottom: spacing['space-4'] },
});

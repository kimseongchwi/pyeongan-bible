/**
 * 내 기록(목업 ⑧): 책갈피 · 형광펜 · 메모 · 읽은 말씀.
 * - 지우기는 확인 창 없이 바로 지우고, 10초 동안 [되돌리기]를 보여 준다. 지운 기록은 30일 뒤 실제로 지운다(화면에는 따로 알리지 않는다).
 * - 책갈피·형광펜을 누르면 그 절을, 메모를 누르면 메모 쓰기 화면을 연다.
 * - 이 탭으로 돌아올 때마다 목록을 새로 읽는다(본문에서 기록을 남기고 왔을 수 있다).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVersesByKeys } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import {
  listBookmarks,
  listHighlights,
  listNotes,
  listRecentChapters,
  removeBookmark,
  removeHighlight,
  removeNote,
  restoreBookmark,
  restoreHighlight,
  restoreNote,
  type HighlightColor,
} from '@/data/user/records';
import { chapterTitle } from '@/features/reader/chapterNav';
import { openChapter } from '@/features/reader/routes';
import { relativeDay } from '@/lib/relativeTime';
import { verseRef } from '@/lib/verseText';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ChapterRow } from '@/ui/ChapterRow';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

type Tab = 'bookmarks' | 'highlights' | 'notes' | 'history';
type Kind = 'bookmark' | 'highlight' | 'note';
type Item = { id: number; vkey: number; where: string; text: string; when: string; color?: HighlightColor; note?: string };
type HistoryItem = { book: number; chapter: number; when: string };

const COLOR_NAMES: Record<HighlightColor, string> = { yellow: '노란색', green: '초록색', blue: '파란색' };
const KIND_NAMES: Record<Kind, string> = { bookmark: '책갈피', highlight: '형광펜', note: '메모' };
const REMOVED: Record<Kind, string> = { bookmark: '책갈피를 지웠어요', highlight: '형광펜을 지웠어요', note: '메모를 지웠어요' };

export default function Records() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [tab, setTab] = useState<Tab>('bookmarks');
  const [bookmarks, setBookmarks] = useState<Item[] | null>(null);
  const [highlights, setHighlights] = useState<Item[] | null>(null);
  const [notes, setNotes] = useState<Item[] | null>(null);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [undo, setUndo] = useState<{ key: number; kind: Kind; id: number } | null>(null);

  const load = useCallback(async () => {
    const [marks, hls, ns, recent] = await Promise.all([listBookmarks(user), listHighlights(user), listNotes(user), listRecentChapters(user, 30)]);
    const verses = await getVersesByKeys(bible, [...marks, ...hls, ...ns].map((m) => m.vkey));
    const item = (id: number, vkey: number, at: string): Item => {
      const { book, chapter, verse } = fromVkey(vkey);
      const row = verses.get(vkey);
      return { id, vkey, where: verseRef(book, chapter, row?.label ?? String(verse)), text: row?.text ?? '', when: relativeDay(at) };
    };
    setBookmarks(marks.map((m) => item(m.id, m.vkey, m.createdAt)));
    setHighlights(hls.map((h) => ({ ...item(h.id, h.vkey, h.createdAt), color: h.color })));
    setNotes(ns.map((n) => ({ ...item(n.id, n.vkey, n.updatedAt), note: n.body })));
    setHistory(recent.map((r) => ({ book: r.book, chapter: r.chapter, when: relativeDay(r.readAt) })));
  }, [bible, user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const remove = async (kind: Kind, id: number) => {
    await (kind === 'bookmark' ? removeBookmark(user, id) : kind === 'highlight' ? removeHighlight(user, id) : removeNote(user, id));
    await load();
    // 같은 띠를 새로 띄우려면 key를 바꾼다(앞 띠의 key에 1을 더한다).
    setUndo((prev) => ({ key: (prev?.key ?? 0) + 1, kind, id }));
  };
  const restore = (kind: Kind, id: number) =>
    (kind === 'bookmark' ? restoreBookmark(user, id) : kind === 'highlight' ? restoreHighlight(user, id) : restoreNote(user, id)).then(load);

  const openVerse = (vkey: number) => {
    const { book, chapter, verse } = fromVkey(vkey);
    openChapter(book, chapter, verse, { from: '/records' });
  };
  const openNote = (vkey: number) => router.push({ pathname: '/memo/[vkey]', params: { vkey: String(vkey), from: '/records' } });

  const rowStyle = { borderColor: c['line-strong'], backgroundColor: c.surface };

  const list = (kind: Kind, items: Item[], onOpen: (vkey: number) => void, body: (i: Item) => ReactNode, meta: (i: Item) => string, hint: string) => (
    <View style={styles.list}>
      {items.map((i) => (
        <View key={i.id} style={styles.withAction}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${i.where}, ${meta(i)}. ${i.note ?? i.text}`}
            accessibilityHint={hint}
            onPress={() => onOpen(i.vkey)}
            style={({ pressed }) => [styles.row, styles.grow, rowStyle, { opacity: pressed ? 0.85 : 1 }]}>
            <AppText variant="ui-button" tone="primary">
              {i.where}
            </AppText>
            {body(i)}
            <AppText tone="ink-muted">{meta(i)}</AppText>
          </Pressable>
          <BigButton label="지우기" accessibilityLabel={`${i.where} ${KIND_NAMES[kind]} 지우기`} onPress={() => void remove(kind, i.id)} />
        </View>
      ))}
    </View>
  );

  const goRead = () => router.push('/books');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="내 기록" />
      <ScrollView contentContainerStyle={styles.page}>
        <SegmentedTabs
          accessibilityLabel="기록 종류"
          columns={2}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'bookmarks', label: '책갈피' },
            { value: 'highlights', label: '형광펜' },
            { value: 'notes', label: '메모' },
            { value: 'history', label: '읽은 말씀' },
          ]}
        />

        {tab === 'bookmarks' && bookmarks
          ? bookmarks.length === 0
            ? <Empty title="아직 저장한 말씀이 없어요" body="본문에서 절을 누르면 책갈피로 저장할 수 있어요." button="성경 읽으러 가기" onPress={goRead} />
            : list('bookmark', bookmarks, openVerse, (i) => <AppText numberOfLines={2}>{i.text}</AppText>, (i) => i.when, '누르면 그 절을 열어요')
          : null}

        {tab === 'highlights' && highlights
          ? highlights.length === 0
            ? <Empty title="아직 칠한 말씀이 없어요" body="본문에서 절을 누르고 [형광펜]을 고르면 여기에 모여요." button="성경 읽으러 가기" onPress={goRead} />
            : list(
                'highlight',
                highlights,
                openVerse,
                (i) => (
                  <AppText numberOfLines={2}>
                    <Text style={{ backgroundColor: c[`hl-${i.color ?? 'yellow'}`] }}>{i.text}</Text>
                  </AppText>
                ),
                (i) => `${COLOR_NAMES[i.color ?? 'yellow']} · ${i.when}`,
                '누르면 그 절을 열어요',
              )
          : null}

        {tab === 'notes' && notes
          ? notes.length === 0
            ? <Empty title="아직 메모가 없어요" body="본문에서 절을 누르고 [메모]를 고르면 여기에 모여요." button="성경 읽으러 가기" onPress={goRead} />
            : list('note', notes, openNote, (i) => <AppText numberOfLines={3}>{i.note}</AppText>, (i) => i.when, '누르면 메모를 열어요')
          : null}

        {tab === 'history' && history ? (
          history.length === 0 ? (
            <Empty title="아직 읽은 말씀이 없어요" body="성경을 읽으면 여기에 차례로 남아요." button="성경 읽으러 가기" onPress={goRead} />
          ) : (
            <View style={styles.list}>
              {history.map((h) => (
                <ChapterRow
                  key={`${h.book}:${h.chapter}`}
                  title={chapterTitle(h)}
                  when={h.when}
                  onPress={() => openChapter(h.book, h.chapter, undefined, { from: '/records' })}
                />
              ))}
            </View>
          )
        ) : null}
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message={REMOVED[undo.kind]}
          onUndo={() => void restore(undo.kind, undo.id)}
          onClose={() => setUndo(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

function Empty({ title, body, button, onPress }: { title: string; body: string; button: string; onPress: () => void }) {
  return (
    <View style={styles.empty}>
      <AppText variant="ui-button" style={styles.center}>
        {title}
      </AppText>
      <AppText tone="ink-muted" style={styles.center}>
        {body}
      </AppText>
      <BigButton label={button} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  list: { gap: spacing['space-2'] },
  withAction: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'stretch' },
  grow: { flex: 1 },
  row: { gap: spacing['space-1'], minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'], borderWidth: 2, borderRadius: radius['radius-md'] },
  empty: { gap: spacing['space-3'], paddingVertical: spacing['space-6'], alignItems: 'center' },
  center: { textAlign: 'center' },
});

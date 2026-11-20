/**
 * 내 기록(목업 ⑨): 책갈피와 읽은 곳.
 * - 지우기는 확인 창 없이 바로 지우고, 10초 동안 [되돌리기]를 보여 준다. 지운 기록은 30일 동안 휴지통에 남는다.
 * - 형광펜·메모 칸은 V1에서 더한다.
 * - 이 탭으로 돌아올 때마다 목록을 새로 읽는다(본문에서 책갈피를 넣고 왔을 수 있다).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVersesByKeys } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { listBookmarks, listRecentChapters, removeBookmark, restoreBookmark } from '@/data/user/records';
import { chapterTitle } from '@/features/reader/chapterNav';
import { openChapter } from '@/features/reader/routes';
import { relativeDay } from '@/lib/relativeTime';
import { verseRef } from '@/lib/verseText';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

type Tab = 'bookmarks' | 'history';
type BookmarkItem = { id: number; vkey: number; where: string; text: string; when: string };
type HistoryItem = { book: number; chapter: number; when: string };

export default function Records() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [tab, setTab] = useState<Tab>('bookmarks');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[] | null>(null);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [undo, setUndo] = useState<{ key: number; id: number } | null>(null);

  const load = useCallback(async () => {
    const [marks, recent] = await Promise.all([listBookmarks(user), listRecentChapters(user, 30)]);
    const verses = await getVersesByKeys(bible, marks.map((m) => m.vkey));
    setBookmarks(
      marks.map((m) => {
        const { book, chapter, verse } = fromVkey(m.vkey);
        const row = verses.get(m.vkey);
        return { id: m.id, vkey: m.vkey, where: verseRef(book, chapter, row?.label ?? String(verse)), text: row?.text ?? '', when: relativeDay(m.createdAt) };
      }),
    );
    setHistory(recent.map((r) => ({ book: r.book, chapter: r.chapter, when: relativeDay(r.readAt) })));
  }, [bible, user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const remove = async (id: number) => {
    await removeBookmark(user, id);
    await load();
    setUndo({ key: Date.now(), id });
  };

  const rowStyle = { borderColor: c['line-strong'], backgroundColor: c.surface };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="내 기록" />
      <ScrollView contentContainerStyle={styles.page}>
        <SegmentedTabs
          accessibilityLabel="기록 종류"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'bookmarks', label: '책갈피' },
            { value: 'history', label: '읽은 곳' },
          ]}
        />

        {tab === 'bookmarks' && bookmarks ? (
          bookmarks.length === 0 ? (
            <Empty title="아직 저장한 말씀이 없어요" body="본문에서 절을 누르면 책갈피로 저장할 수 있어요." button="성경 읽으러 가기" onPress={() => router.push('/books')} />
          ) : (
            <View style={styles.list}>
              {bookmarks.map((b) => (
                <View key={b.id} style={styles.withAction}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${b.where}, ${b.when}. ${b.text}`}
                    accessibilityHint="누르면 그 절을 열어요"
                    onPress={() => {
                      const { book, chapter, verse } = fromVkey(b.vkey);
                      openChapter(book, chapter, verse, { from: '/records' });
                    }}
                    style={({ pressed }) => [styles.row, styles.grow, rowStyle, { opacity: pressed ? 0.85 : 1 }]}>
                    <AppText variant="ui-button" tone="primary">
                      {b.where}
                    </AppText>
                    <AppText numberOfLines={2}>{b.text}</AppText>
                    <AppText tone="ink-muted">{b.when}</AppText>
                  </Pressable>
                  <BigButton label="지우기" accessibilityLabel={`${b.where} 책갈피 지우기`} onPress={() => void remove(b.id)} />
                </View>
              ))}
              <AppText tone="ink-muted">지운 기록은 30일 동안 휴지통에 남아요.</AppText>
            </View>
          )
        ) : null}

        {tab === 'history' && history ? (
          history.length === 0 ? (
            <Empty title="아직 읽은 곳이 없어요" body="성경을 읽으면 여기에 차례로 남아요." button="성경 읽으러 가기" onPress={() => router.push('/books')} />
          ) : (
            <View style={styles.list}>
              {history.map((h) => (
                <Pressable
                  key={`${h.book}:${h.chapter}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${chapterTitle(h)}, ${h.when}`}
                  onPress={() => openChapter(h.book, h.chapter, undefined, { from: '/records' })}
                  style={({ pressed }) => [styles.row, styles.historyRow, rowStyle, { opacity: pressed ? 0.85 : 1 }]}>
                  <AppText variant="ui-button">{chapterTitle(h)}</AppText>
                  <AppText tone="ink-muted">{h.when}</AppText>
                </Pressable>
              ))}
            </View>
          )
        ) : null}

        <AppText tone="ink-muted">기록은 이 휴대폰에 저장돼요. 휴대폰 백업이 켜져 있으면 함께 백업돼요.</AppText>
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message="책갈피를 지웠어요"
          onUndo={() => void restoreBookmark(user, undo.id).then(load)}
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
  historyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  empty: { gap: spacing['space-3'], paddingVertical: spacing['space-6'], alignItems: 'center' },
  center: { textAlign: 'center' },
});

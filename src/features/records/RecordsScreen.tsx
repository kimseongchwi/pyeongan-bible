/**
 * 기록(2안 ⑥·㊴): 묵상 노트·형광펜·메모·책갈피를 날짜순 카드로 한 화면에 모아 본다. 위의 칸(전체·노트·형광펜·메모·책갈피)으로 거른다.
 * - 오른쪽 아래 [노트 쓰기]로 절에 매이지 않은 묵상 노트를 쓴다(2026-12-23). 노트 카드를 누르면 그 노트를 연다.
 * - 지우기는 확인 창 없이 바로 지우고, 10초 동안 [되돌리기]를 보여 준다. 지운 기록은 30일 뒤 실제로 지운다(화면에는 따로 알리지 않는다).
 * - 책갈피·형광펜을 누르면 그 절을, 메모를 누르면 메모 쓰기 화면을 연다.
 * - 머리글의 돋보기로 기록에서 찾는다: 책 이름·장절("요한복음 3"), 본문·메모·노트의 낱말. 치는 대로 거른다(2026-12-23).
 * - 이 탭으로 돌아올 때마다 목록을 새로 읽는다(본문에서 기록을 남기고 왔을 수 있다).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVersesByKeys } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import {
  listBookmarks,
  listHighlights,
  listJournal,
  listNotes,
  removeBookmark,
  removeHighlight,
  removeJournal,
  removeNote,
  restoreBookmark,
  restoreHighlight,
  restoreJournal,
  restoreNote,
  type HighlightColor,
} from '@/data/user/records';
import { openChapter } from '@/features/reader/routes';
import { relativeDay } from '@/lib/relativeTime';
import { verseRef } from '@/lib/verseText';
import { splitByTerms } from '@/lib/highlight';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { size, spacing } from '@/ui/tokens';
import { IconButton } from '@/ui/IconButton';
import { TextField } from '@/ui/TextField';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';
import { Icon, type IconName } from '@/ui/Icon';

type Kind = 'journal' | 'highlight' | 'note' | 'bookmark';
type Filter = 'all' | Kind;
type Item = { kind: Kind; id: number; vkey: number; where: string; text: string; at: string; color?: HighlightColor; note?: string; refs?: string[] };

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'journal', label: '노트' },
  { value: 'highlight', label: '형광펜' },
  { value: 'note', label: '메모' },
  { value: 'bookmark', label: '책갈피' },
];
const KIND_NAMES: Record<Kind, string> = { journal: '묵상 노트', bookmark: '책갈피', highlight: '형광펜', note: '메모' };
const KIND_ICONS: Record<Kind, IconName> = { journal: 'edit', bookmark: 'bookmark', highlight: 'edit-3', note: 'file-text' };
const REMOVED: Record<Kind, string> = { journal: '노트를 지웠어요', bookmark: '책갈피를 지웠어요', highlight: '형광펜을 지웠어요', note: '메모를 지웠어요' };
const EMPTY: Record<Filter, { title: string; body: string }> = {
  all: { title: '아직 남긴 기록이 없어요', body: '본문에서 절을 누르면 형광펜·메모·책갈피를 남길 수 있어요.' },
  journal: { title: '아직 쓴 노트가 없어요', body: '아래 [노트 쓰기]로 오늘 마음에 남은 것을 적어 보세요.' },
  highlight: { title: '아직 칠한 말씀이 없어요', body: '본문에서 절을 누르고 형광펜 색을 고르면 여기에 모여요.' },
  note: { title: '아직 메모가 없어요', body: '본문에서 절을 누르고 [메모]를 고르면 여기에 모여요.' },
  bookmark: { title: '아직 저장한 말씀이 없어요', body: '본문에서 절을 누르면 책갈피로 저장할 수 있어요.' },
};

export function RecordsScreen() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [items, setItems] = useState<Item[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [undo, setUndo] = useState<{ key: number; kind: Kind; id: number } | null>(null);
  /** 기록에서 찾기: 입력칸이 열려 있는지와 찾을 낱말 */
  const [finding, setFinding] = useState(false);
  const [find, setFind] = useState('');

  const load = useCallback(async () => {
    const [marks, hls, ns, js] = await Promise.all([listBookmarks(user), listHighlights(user), listNotes(user), listJournal(user)]);
    const verses = await getVersesByKeys(bible, [...marks, ...hls, ...ns].map((m) => m.vkey));
    const item = (kind: Kind, id: number, vkey: number, at: string): Item => {
      const { book, chapter, verse } = fromVkey(vkey);
      const row = verses.get(vkey);
      return { kind, id, vkey, where: verseRef(book, chapter, row?.label ?? String(verse)), text: row?.text ?? '', at };
    };
    const all: Item[] = [
      ...marks.map((m) => item('bookmark', m.id, m.vkey, m.createdAt)),
      ...hls.map((h) => ({ ...item('highlight', h.id, h.vkey, h.createdAt), color: h.color })),
      ...ns.map((n) => ({ ...item('note', n.id, n.vkey, n.updatedAt), note: n.body })),
      ...js.map((j) => ({
        kind: 'journal' as const,
        id: j.id,
        vkey: 0,
        where: j.title.trim(),
        text: j.body.trim(),
        at: j.updatedAt,
        refs: j.vkeys.map((v) => {
          const r = fromVkey(v);
          return verseRef(r.book, r.chapter, String(r.verse));
        }),
      })),
    ];
    setItems(all.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)));
  }, [bible, user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const remove = async ({ kind, id }: Item) => {
    await (kind === 'journal' ? removeJournal(user, id) : kind === 'bookmark' ? removeBookmark(user, id) : kind === 'highlight' ? removeHighlight(user, id) : removeNote(user, id));
    await load();
    // 같은 띠를 새로 띄우려면 key를 바꾼다(앞 띠의 key에 1을 더한다).
    setUndo((prev) => ({ key: (prev?.key ?? 0) + 1, kind, id }));
  };
  const restore = (kind: Kind, id: number) =>
    (kind === 'journal' ? restoreJournal(user, id) : kind === 'bookmark' ? restoreBookmark(user, id) : kind === 'highlight' ? restoreHighlight(user, id) : restoreNote(user, id)).then(load);

  const open = (i: Item) => {
    if (i.kind === 'journal') return router.push({ pathname: '/note/[id]', params: { id: String(i.id) } });
    if (i.kind === 'note') return router.push({ pathname: '/memo/[vkey]', params: { vkey: String(i.vkey), from: '/me' } });
    const { book, chapter, verse } = fromVkey(i.vkey);
    openChapter(book, chapter, verse, { from: '/me' });
  };

  const word = finding ? find.normalize('NFC').trim().toLowerCase() : '';
  /** 기록에서 찾을 때 찾은 낱말을 칠한다. 형광펜 바탕 위에서는 굵은 글씨와 밑줄로 알린다. 글자는 바꾸지 않는다. */
  const mark = (text: string, onColor = false) =>
    word === ''
      ? text
      : splitByTerms(text, [word], true).map((p, n) =>
          p.hit ? (
            <Text key={n} style={onColor ? styles.markOnColor : { backgroundColor: c['hl-yellow'], color: c.ink }}>
              {p.part}
            </Text>
          ) : (
            p.part
          ),
        );

  const verseCard = (i: Item) => (
    <Card key={`${i.kind}:${i.id}`} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${KIND_NAMES[i.kind]}, ${i.where}, ${relativeDay(i.at)}. ${i.note ?? i.text}`}
        accessibilityHint={i.kind === 'note' ? '누르면 메모를 열어요' : '누르면 그 절을 열어요'}
        onPress={() => open(i)}
        style={({ pressed }) => [styles.body, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={styles.meta}>
          <Icon name={KIND_ICONS[i.kind]} size={16} color={c.primary} />
          <AppText variant="ui-caption" tone="primary" style={[styles.bold, styles.grow]}>
            {mark(i.where)}
          </AppText>
          <AppText variant="ui-caption" tone="ink-muted">
            {relativeDay(i.at)}
          </AppText>
        </View>
        {i.kind === 'note' ? <AppText>{mark(i.note ?? '')}</AppText> : null}
        <AppText variant="read" tone={i.kind === 'note' ? 'ink-muted' : 'ink'} numberOfLines={i.kind === 'note' ? 2 : 4}>
          {i.kind === 'highlight' ? <Text style={{ backgroundColor: c[`hl-${i.color ?? 'yellow'}`] }}>{mark(i.text, true)}</Text> : mark(i.text)}
        </AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${i.where} ${KIND_NAMES[i.kind]} 지우기`}
        onPress={() => void remove(i)}
        hitSlop={6}
        style={({ pressed }) => [styles.remove, { opacity: pressed ? 0.6 : 1 }]}>
        <Icon name="trash-2" size={18} color={c['ink-muted']} />
        <AppText variant="ui-caption" tone="ink-muted">
          지우기
        </AppText>
      </Pressable>
    </Card>
  );
  const journalCard = (i: Item) => (
    <Card key={`journal:${i.id}`} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`묵상 노트, ${relativeDay(i.at)}. ${i.where} ${i.text}${i.refs?.length ? `. 함께 볼 말씀 ${i.refs.join(', ')}` : ''}`}
        accessibilityHint="누르면 노트를 열어요"
        onPress={() => open(i)}
        style={({ pressed }) => [styles.body, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={styles.meta}>
          <Icon name="edit" size={16} color={c.primary} />
          <AppText variant="ui-caption" tone="primary" style={[styles.bold, styles.grow]}>
            묵상 노트
          </AppText>
          <AppText variant="ui-caption" tone="ink-muted">
            {relativeDay(i.at)}
          </AppText>
        </View>
        {i.where ? (
          <AppText variant="ui-button" numberOfLines={2}>
            {mark(i.where)}
          </AppText>
        ) : null}
        {i.text ? <AppText numberOfLines={3}>{mark(i.text)}</AppText> : null}
        {i.refs?.length ? (
          <View style={styles.refs}>
            {i.refs.map((r) => (
              <View key={r} style={[styles.ref, { backgroundColor: c['primary-soft'] }]}>
                <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                  {mark(r)}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${i.where || '제목 없는'} 노트 지우기`}
        onPress={() => void remove(i)}
        hitSlop={6}
        style={({ pressed }) => [styles.remove, { opacity: pressed ? 0.6 : 1 }]}>
        <Icon name="trash-2" size={18} color={c['ink-muted']} />
        <AppText variant="ui-caption" tone="ink-muted">
          지우기
        </AppText>
      </Pressable>
    </Card>
  );

  const shown = (items ?? []).filter(
    (i) =>
      (filter === 'all' || i.kind === filter) &&
      (word === '' || [i.where, i.text, i.note ?? '', ...(i.refs ?? [])].some((t) => t.toLowerCase().includes(word))),
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader
        title="기록"
        right={
          <IconButton
            icon={finding ? 'x' : 'search'}
            label={finding ? '찾기 닫기' : '기록에서 찾기'}
            onPress={() => {
              setFinding(!finding);
              setFind('');
            }}
          />
        }
      />
      {finding ? (
        <View style={styles.find}>
          <TextField accessibilityLabel="기록에서 찾을 낱말" autoFocus value={find} onChangeText={setFind} onClear={() => setFind('')} returnKeyType="search" placeholder="예: 요한복음, 사랑" />
        </View>
      ) : null}
      <View accessibilityRole="tablist" accessibilityLabel="기록 종류" style={styles.filters}>
        {FILTERS.map((f) => {
          const on = f.value === filter;
          return (
            <Pressable
              key={f.value}
              accessibilityRole="tab"
              accessibilityLabel={f.label}
              accessibilityState={{ selected: on }}
              onPress={() => setFilter(f.value)}
              style={({ pressed }) => [styles.pill, { backgroundColor: on ? c.ink : c.surface, borderColor: on ? c.ink : c.line, opacity: pressed ? 0.7 : 1 }]}>
              <AppText variant="ui-caption" tone={on ? 'paper' : 'ink'} style={styles.bold}>
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={styles.page}>
        {items === null ? null : shown.length === 0 && word !== '' ? (
          <EmptyState icon="search" title="찾은 기록이 없어요" body="낱말을 줄이거나 위의 칸을 ‘전체’로 바꿔 보세요." />
        ) : shown.length === 0 ? (
          <EmptyState icon="edit-2" title={EMPTY[filter].title} body={EMPTY[filter].body}>
            {filter === 'journal' ? null : <BigButton block variant="primary" label="성경 읽으러 가기" onPress={() => router.push('/books')} />}
          </EmptyState>
        ) : (
          shown.map((i) => (i.kind === 'journal' ? journalCard(i) : verseCard(i)))
        )}
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="노트 쓰기"
        onPress={() => router.push({ pathname: '/note/[id]', params: { id: 'new' } })}
        style={({ pressed }) => [styles.fab, undo ? styles.fabUp : null, { backgroundColor: c.primary, opacity: pressed ? 0.85 : 1 }]}>
        <Icon name="plus" size={20} color={c['on-primary']} />
        <AppText variant="ui-button" tone="on-primary">
          노트 쓰기
        </AppText>
      </Pressable>
      {undo ? <UndoSnackbar key={undo.key} message={REMOVED[undo.kind]} onUndo={() => void restore(undo.kind, undo.id)} onClose={() => setUndo(null)} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  markOnColor: { fontWeight: '700', textDecorationLine: 'underline' },
  find: { flexDirection: 'row', paddingHorizontal: spacing.gutter, paddingBottom: spacing['space-3'] },
  filters: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.gutter, paddingBottom: spacing['space-3'] },
  pill: { minHeight: size['touch-min'] - 4, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderRadius: 22 },
  bold: { fontWeight: '700' },
  grow: { flex: 1 },
  page: { gap: spacing['space-3'], paddingHorizontal: spacing.gutter, paddingBottom: 96 },
  refs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ref: { minHeight: 28, justifyContent: 'center', paddingHorizontal: spacing['space-3'], borderRadius: 14 },
  fab: { position: 'absolute', right: spacing.gutter, bottom: spacing['space-4'], flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 52, paddingHorizontal: spacing.gutter, borderRadius: 26, elevation: 4 },
  // [되돌리기] 띠가 떠 있는 동안에는 그 위로 올린다.
  fabUp: { bottom: 84 },
  card: { gap: spacing['space-2'] },
  body: { gap: spacing['space-2'] },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  remove: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', minHeight: 32 },
  empty: { gap: spacing['space-3'], paddingVertical: spacing['space-8'], alignItems: 'center' },
  center: { textAlign: 'center' },
});

/**
 * 말씀 검색(목업 ⑥). 낱말이 본문 어디에 있든 찾고, 찾은 낱말은 노랗게 칠한다. 결과는 성경 순서대로 50개씩.
 * 치는 즉시 칸 아래에 뜬다(2026-12-22, 목업 ㉝·㉞). [찾기]를 누르지 않아도 된다.
 * - 책 이름이 맞으면("요한") 맞는 책이 줄로 뜨고 누르면 장 고르기로 간다. 본문에서 찾는 줄은 그 아래 한 줄.
 * - 장·절까지 치면("요3:16") 그 절이 글과 함께 뜨고 누르면 바로 연다.
 * - 책 이름이 아니면("사랑") 치기를 잠깐 멈췄을 때 본문에서 찾아 보여 준다.
 * - 화면이 저절로 넘어가지는 않는다. 자판의 [찾기]와 [찾기] 버튼은 맨 위 줄을 연다.
 * 최근에 찾은 낱말에는 [찾기]를 눌렀거나 찾은 절을 눌러 연 낱말만 남긴다.
 * 입력칸이 비어 있으면 결과 대신 최근에 찾은 낱말 다섯 개를 보여 준다(기기 안에만 저장). 찾은 낱말이 없으면 찾는 법과 예시 낱말을 보여 준다.
 * 다른 탭에 다녀와도 찾은 결과는 그대로 둔다. 낱말이 있으면 입력칸 안 오른쪽 [지우기]로 처음 화면으로 돌아간다(2026-11-21).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { countByBook, searchTerms, searchVerses, type SearchHit, type Testament } from '@/data/bible/search';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { addRecentSearch, clearRecentSearches, listRecentSearches, restoreRecentSearches, type RecentSearch } from '@/data/user/records';
import { goBack, openBook, openChapter } from '@/features/reader/routes';
import { suggestBooks } from '@/features/search/bookSuggest';
import { JumpCard, useJump } from '@/features/search/JumpCard';
import { BOOKS } from '@/lib/books';
import { relativeDay } from '@/lib/relativeTime';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { EmptyState } from '@/ui/EmptyState';
import { HighlightedText } from '@/ui/HighlightedText';
import { KeepAllText } from '@/ui/KeepAllText';
import { GroupLabel, ListGroup } from '@/ui/ListGroup';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { TextField } from '@/ui/TextField';
import { spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';
import { Icon, type IconName } from '@/ui/Icon';

const PAGE = 50;
/** 치기를 멈추고 이만큼 지나면 본문에서 찾는다(ms) */
const TYPING_PAUSE = 300;
/** 처음 쓸 때 눌러 볼 낱말. 개역한글 본문에 많이 나오는 낱말이다. */
const EXAMPLE_WORDS = ['사랑', '평안', '목자', '믿음'];

/** book: 결과를 좁힌 책(없으면 null). byBook: 책마다 찾은 구절 수. all: 좁히기 전 전체 수. */
type Result = { query: string; testament: Testament; book: number | null; total: number; all: number; byBook: { book: number; count: number }[]; hits: SearchHit[] };

export default function Search() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>('all');
  /** 결과를 좁힐 책. 낱말이나 범위를 바꾸면 푼다. */
  const [book, setBook] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('');
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const [undo, setUndo] = useState<{ key: number; items: RecentSearch[] } | null>(null);
  /** 가장 나중에 보낸 찾기만 화면에 쓴다(빨리 칠 때 앞 결과가 뒤늦게 덮지 않게). */
  const seq = useRef(0);

  const loadRecent = useCallback(() => listRecentSearches(user).then(setRecent), [user]);
  useFocusEffect(
    useCallback(() => {
      void loadRecent();
    }, [loadRecent]),
  );

  const search = useCallback(
    async (q: string, t: Testament, b: number | null = null) => {
      const id = ++seq.current;
      const [byBook, hits] = await Promise.all([countByBook(bible, q, t), searchVerses(bible, q, t, PAGE, 0, b ?? undefined)]);
      const all = byBook.reduce((sum, r) => sum + r.count, 0);
      const total = b === null ? all : (byBook.find((r) => r.book === b)?.count ?? 0);
      if (id === seq.current) setResult({ query: q, testament: t, book: b, total, all, byBook, hits });
    },
    [bible],
  );

  const run = async (q: string, t: Testament) => {
    // [찾기]를 누르면 자판을 내려 찾은 결과가 화면에 보이게 한다.
    Keyboard.dismiss();
    const terms = searchTerms(q);
    if (terms.length === 0) return setMessage('찾을 낱말을 넣어 주세요.');
    if (terms.every((w) => w.length < 2)) return setMessage('한 글자로는 너무 많이 나와요. 두 글자 이상 넣어 주세요.');
    setMessage('');
    setBook(null);
    await search(q, t);
    await addRecentSearch(user, q);
    await loadRecent();
  };

  const clearRecent = async () => {
    const items = await clearRecentSearches(user);
    await loadRecent();
    setUndo({ key: Date.now(), items });
  };

  /** [지우기]: 낱말과 결과를 지우고 처음 화면(최근에 찾은 낱말)으로 */
  const reset = () => {
    setQuery('');
    setResult(null);
    setMessage('');
    setTestament('all');
    setBook(null);
  };

  const more = async () => {
    if (!result) return;
    const next = await searchVerses(bible, result.query, result.testament, PAGE, result.hits.length, result.book ?? undefined);
    setResult({ ...result, hits: [...result.hits, ...next] });
  };

  const trimmed = query.trim();
  // "요3:16"처럼 장절을 넣었으면 바로 가기
  const jump = useJump(query);
  // 책 이름이 맞으면 책 줄
  const books = jump ? [] : suggestBooks(query);
  // 책도 장절도 아니면 치는 동안 본문에서 찾는다(두 글자부터).
  const auto = !jump && books.length === 0 && searchTerms(query).some((w) => w.length >= 2);
  const showRecent = trimmed === '';
  const shown = result && result.query.trim() === trimmed ? result : null;

  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => void search(trimmed, testament, book), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [auto, trimmed, testament, book, search]);

  const openJump = () => jump && openChapter(jump.book, jump.chapter, jump.verse, { from: '/search' });

  /** 자판의 [찾기]와 [찾기] 버튼: 맨 위 줄을 연다. 줄이 없으면 본문에서 찾는다. */
  const submit = () => {
    if (jump) return openJump();
    if (books.length > 0) return openBook(books[0].book);
    void run(query, testament);
  };


  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="말씀 검색" onBack={() => goBack('/books')} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.row}>
            <TextField
              accessibilityLabel="찾을 낱말"
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                setBook(null);
              }}
              onSubmitEditing={submit}
              returnKeyType="search"
              placeholder="예: 사랑, 요한, 요3:16"
              onClear={reset}
              clearLabel="찾은 낱말과 결과 지우기"
            />
            <BigButton variant="primary" label="찾기" onPress={submit} />
          </View>
          {message ? (
            <AppText tone="primary" accessibilityLiveRegion="polite">
              {message}
            </AppText>
          ) : null}
        </View>

        {jump ? (
          <View style={styles.section}>
            <GroupLabel>바로 가기</GroupLabel>
            <JumpCard jump={jump} onPress={openJump} />
            <AppText variant="ui-caption" tone="ink-muted" style={styles.hint}>
              자판의 [찾기]를 눌러도 열려요.
            </AppText>
          </View>
        ) : null}

        {books.length > 0 ? (
          <View style={styles.section}>
            <GroupLabel>성경 책 · 누르면 장 고르기</GroupLabel>
            <ListGroup>
              {books.map((b) => {
                const word = trimmed.replace(/\s+/g, '');
                const at = b.name.indexOf(word);
                return (
                  <Pressable
                    key={b.book}
                    accessibilityRole="button"
                    accessibilityLabel={`${b.name}, ${b.group}, ${b.chapters}장`}
                    onPress={() => openBook(b.book)}
                    style={({ pressed }) => [styles.bookRow, { opacity: pressed ? 0.7 : 1 }]}>
                    <View style={[styles.badge, { backgroundColor: c.sepia }]}>
                      <AppText variant="ui-caption" style={styles.bold}>
                        {b.abbr}
                      </AppText>
                    </View>
                    <View style={styles.grow}>
                      <AppText variant="ui-button">
                        {at < 0 ? (
                          b.name
                        ) : (
                          <>
                            {b.name.slice(0, at)}
                            <AppText variant="ui-button" tone="focus">
                              {word}
                            </AppText>
                            {b.name.slice(at + word.length)}
                          </>
                        )}
                      </AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        {b.group}
                      </AppText>
                    </View>
                    <AppText variant="ui-caption" tone="ink-muted">{`${b.chapters}장`}</AppText>
                    <Icon name="chevron-right" size={20} color={c['ink-muted']} />
                  </Pressable>
                );
              })}
            </ListGroup>
            {!shown && searchTerms(query).some((w) => w.length >= 2) ? (
              <>
                <GroupLabel>본문에서</GroupLabel>
                <ListGroup>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`‘${trimmed}’이 들어간 절 찾기, 성경 전체에서 찾아요`}
                    onPress={() => void run(query, testament)}
                    style={({ pressed }) => [styles.bookRow, { opacity: pressed ? 0.7 : 1 }]}>
                    <View style={[styles.badge, { backgroundColor: c.sepia }]}>
                      <Icon name="search" size={20} color={c.ink} />
                    </View>
                    <View style={styles.grow}>
                      <AppText variant="ui-button">{`‘${trimmed}’이 들어간 절 찾기`}</AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        성경 전체에서 찾아요
                      </AppText>
                    </View>
                    <Icon name="chevron-right" size={20} color={c['ink-muted']} />
                  </Pressable>
                </ListGroup>
              </>
            ) : null}
            <AppText variant="ui-caption" tone="ink-muted" style={styles.hint}>
              {`자판의 [찾기]를 누르면 맨 위 줄(${books[0].name})이 열려요.`}
            </AppText>
          </View>
        ) : null}

        {/* 입력칸이 비었을 때(처음, 또는 낱말을 지웠을 때): 최근에 찾은 낱말 칩. 누르면 그 낱말로 다시 찾는다. */}
        {showRecent && recent.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.between}>
              <GroupLabel>최근에 찾은 낱말</GroupLabel>
              <Pressable accessibilityRole="button" accessibilityLabel="찾은 낱말 지우기" onPress={() => void clearRecent()} hitSlop={8} style={styles.textButton}>
                <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
                  모두 지우기
                </AppText>
              </Pressable>
            </View>
            <View style={styles.chips}>
              {recent.map((s) => (
                <Chip
                  key={s.query}
                  icon="clock"
                  label={s.query}
                  accessibilityLabel={`${s.query}, ${relativeDay(s.searchedAt)}에 찾음`}
                  onPress={() => {
                    setQuery(s.query);
                    void run(s.query, testament);
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* 아직 찾은 낱말이 없을 때(처음 쓸 때): 찾는 법과 눌러 볼 수 있는 낱말 */}
        {showRecent && recent.length === 0 ? (
          <View style={styles.section}>
            <GroupLabel>이렇게 찾아요</GroupLabel>
            <ListGroup>
              <Tip icon="search" text="낱말을 쓰면 성경 전체에서 그 낱말이 든 구절을 바로 찾아 드려요." />
              <Tip icon="arrow-right" text="‘요3:16’처럼 쓰면 그 말씀으로 바로 갈 수 있어요." />
              <Tip icon="book-open" text="‘요한’처럼 책 이름을 쓰면 그 책을 고를 수 있어요." />
            </ListGroup>
            <GroupLabel>눌러서 찾아 보기</GroupLabel>
            <View style={styles.chips}>
              {EXAMPLE_WORDS.map((w) => (
                <Chip
                  key={w}
                  label={w}
                  accessibilityLabel={`‘${w}’ 찾기`}
                  onPress={() => {
                    setQuery(w);
                    void run(w, testament);
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}

        {shown && !jump ? (
          <View style={styles.section} accessibilityLiveRegion="polite">
            {/* 결과가 나온 뒤에만 구약·신약으로 좁힐 수 있게 보여 준다. */}
            <SegmentedTabs
              accessibilityLabel="찾을 범위"
              value={testament}
              onChange={(t) => {
                setTestament(t);
                setBook(null);
                void search(shown.query, t);
              }}
              options={[
                { value: 'all', label: '전체' },
                { value: 'ot', label: '구약' },
                { value: 'nt', label: '신약' },
              ]}
            />
            {/* 찾은 구절이 여러 책에 걸쳐 있으면 책으로 좁힐 수 있다(2026-12-23). */}
            {shown.byBook.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel="책으로 좁히기" style={styles.bookScroll} contentContainerStyle={styles.bookChips}>
                <Chip
                  role="tab"
                  label={`모든 책 ${shown.all.toLocaleString('ko-KR')}`}
                  accessibilityLabel={`모든 책, ${shown.all}개`}
                  selected={shown.book === null}
                  onPress={() => {
                    setBook(null);
                    void search(shown.query, shown.testament, null);
                  }}
                />
                {shown.byBook.map((r) => (
                  <Chip
                    key={r.book}
                    role="tab"
                    label={`${BOOKS[r.book - 1].name} ${r.count}`}
                    accessibilityLabel={`${BOOKS[r.book - 1].name}, ${r.count}개`}
                    selected={shown.book === r.book}
                    onPress={() => {
                      setBook(r.book);
                      void search(shown.query, shown.testament, r.book);
                    }}
                  />
                ))}
              </ScrollView>
            ) : null}
            {shown.total === 0 ? (
              <EmptyState icon="search" title="찾은 구절이 없어요" body="낱말을 줄이거나 범위를 ‘전체’로 바꿔 보세요.">
                {shown.testament !== 'all' ? (
                  <BigButton
                    block
                    variant="primary"
                    label="‘전체’에서 다시 찾기"
                    onPress={() => {
                      setTestament('all');
                      void run(shown.query, 'all');
                    }}
                  />
                ) : null}
              </EmptyState>
            ) : (
              <>
                <GroupLabel>{`‘${shown.query}’ ${shown.book === null ? '' : `${BOOKS[shown.book - 1].name}에서 `}찾은 구절 ${shown.total.toLocaleString('ko-KR')}개 · 성경 순서`}</GroupLabel>
                <ListGroup inset={16}>
                  {shown.hits.map((hit) => {
                    const { book, chapter, verse } = fromVkey(hit.vkey);
                    const where = `${BOOKS[book - 1].name} ${chapter}:${hit.label}`;
                    return (
                      <Pressable
                        key={hit.vkey}
                        accessibilityRole="button"
                        accessibilityLabel={`${where}, ${hit.text}`}
                        onPress={() => {
                          void addRecentSearch(user, shown.query);
                          openChapter(book, chapter, verse, { from: '/search' });
                        }}
                        style={({ pressed }) => [styles.hit, { opacity: pressed ? 0.7 : 1 }]}>
                        <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                          {where}
                        </AppText>
                        <HighlightedText text={hit.text} terms={searchTerms(shown.query)} />
                      </Pressable>
                    );
                  })}
                </ListGroup>
              </>
            )}
            {shown.hits.length < shown.total ? (
              <BigButton block label={`더 보기 (${(shown.total - shown.hits.length).toLocaleString('ko-KR')}개 남음)`} onPress={more} />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message="찾은 낱말을 지웠어요"
          onUndo={() => void restoreRecentSearches(user, undo.items).then(loadRecent)}
          onClose={() => setUndo(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** 찾는 법 한 줄: 아이콘 칸과 설명 */
function Tip({ icon, text }: { icon: IconName; text: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.tip}>
      <View style={[styles.tipIcon, { backgroundColor: c['primary-soft'] }]}>
        <Icon name={icon} size={20} color={c.focus} />
      </View>
      <View style={styles.grow}>
        <KeepAllText variant="ui-body" align="start" text={text} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  between: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  // 책 칸은 화면 끝까지 밀려 나가게 좌우 여백을 뺀다.
  bookScroll: { marginHorizontal: -spacing.gutter },
  bookChips: { gap: spacing['space-2'], paddingHorizontal: spacing.gutter, paddingVertical: 4 },
  textButton: { minHeight: 28, justifyContent: 'flex-end', paddingHorizontal: spacing['space-1'] },
  bold: { fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  tip: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], padding: 14 },
  tipIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  hint: { marginHorizontal: spacing['space-1'] },
  badge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 56, paddingVertical: 6, paddingHorizontal: 14 },
  hit: { gap: spacing['space-1'], paddingHorizontal: spacing['space-4'], paddingVertical: 14 },
});

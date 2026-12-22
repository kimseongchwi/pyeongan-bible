/**
 * 말씀 검색(목업 ⑥). 낱말이 본문 어디에 있든 찾고, 찾은 낱말은 노랗게 칠한다. 결과는 성경 순서대로 50개씩.
 * "요3:16"처럼 장절을 넣으면 그 구절로 바로 가는 버튼도 함께 보여 준다.
 * 입력칸이 비어 있으면 결과 대신 최근에 찾은 낱말 다섯 개를 보여 준다(기기 안에만 저장). 찾은 낱말이 없으면 찾는 법과 예시 낱말을 보여 준다.
 * 다른 탭에 다녀와도 찾은 결과는 그대로 둔다. 낱말이 있으면 입력칸 안 오른쪽 [지우기]로 처음 화면으로 돌아간다(2026-11-21).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { countVerses, searchTerms, searchVerses, type SearchHit, type Testament } from '@/data/bible/search';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { addRecentSearch, clearRecentSearches, listRecentSearches, restoreRecentSearches, type RecentSearch } from '@/data/user/records';
import { chapterTitle } from '@/lib/chapterNav';
import { goBack, openChapter } from '@/features/reader/routes';
import { parseReference } from '@/features/search/referenceParser';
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

const PAGE = 50;
/** 처음 쓸 때 눌러 볼 낱말. 개역한글 본문에 많이 나오는 낱말이다. */
const EXAMPLE_WORDS = ['사랑', '평안', '목자', '믿음'];

type Result = { query: string; testament: Testament; total: number; hits: SearchHit[] };

export default function Search() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>('all');
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('');
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const [undo, setUndo] = useState<{ key: number; items: RecentSearch[] } | null>(null);

  const loadRecent = useCallback(() => listRecentSearches(user).then(setRecent), [user]);
  useFocusEffect(
    useCallback(() => {
      void loadRecent();
    }, [loadRecent]),
  );

  const run = async (q: string, t: Testament) => {
    // [찾기]를 누르면 자판을 내려 찾은 결과가 화면에 보이게 한다.
    Keyboard.dismiss();
    const terms = searchTerms(q);
    if (terms.length === 0) return setMessage('찾을 낱말을 넣어 주세요.');
    if (terms.every((w) => w.length < 2)) return setMessage('한 글자로는 너무 많이 나와요. 두 글자 이상 넣어 주세요.');
    setMessage('');
    const [total, hits] = await Promise.all([countVerses(bible, q, t), searchVerses(bible, q, t, PAGE, 0)]);
    setResult({ query: q, testament: t, total, hits });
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
  };

  const more = async () => {
    if (!result) return;
    const next = await searchVerses(bible, result.query, result.testament, PAGE, result.hits.length);
    setResult({ ...result, hits: [...result.hits, ...next] });
  };

  // "요3:16"처럼 장절을 넣었으면 바로 가기
  const ref = parseReference(query);
  const jump = ref.ok && ref.ref.chapter !== undefined ? ref.ref : null;
  const showRecent = query.trim() === '';


  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="말씀 검색" onBack={() => goBack('/books')} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.row}>
            <TextField
              accessibilityLabel="찾을 낱말"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => run(query, testament)}
              returnKeyType="search"
              placeholder="예: 사랑, 목자"
              onClear={reset}
              clearLabel="찾은 낱말과 결과 지우기"
            />
            <BigButton variant="primary" label="찾기" onPress={() => run(query, testament)} />
          </View>
          {message ? (
            <AppText tone="primary" accessibilityLiveRegion="polite">
              {message}
            </AppText>
          ) : null}
        </View>

        {jump ? (
          <BigButton
            block
            label={`${chapterTitle({ book: jump.book, chapter: jump.chapter! })}${jump.verse ? ` ${jump.verse}절` : ''}로 가기`}
            onPress={() => openChapter(jump.book, jump.chapter!, jump.verse, { from: '/search' })}
          />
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
                  icon="clock-outline"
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
              <Tip icon="magnify" text="낱말을 쓰고 [찾기]를 누르세요. 성경 전체에서 그 낱말이 든 구절을 찾아 드려요." />
              <Tip icon="arrow-right" text="‘요3:16’처럼 쓰면 그 말씀으로 바로 갈 수 있어요." />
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

        {result && !showRecent ? (
          <View style={styles.section} accessibilityLiveRegion="polite">
            {/* 결과가 나온 뒤에만 구약·신약으로 좁힐 수 있게 보여 준다. */}
            <SegmentedTabs
              accessibilityLabel="찾을 범위"
              value={testament}
              onChange={(t) => {
                setTestament(t);
                void run(result.query, t);
              }}
              options={[
                { value: 'all', label: '전체' },
                { value: 'ot', label: '구약' },
                { value: 'nt', label: '신약' },
              ]}
            />
            {result.total === 0 ? (
              <EmptyState icon="magnify" title="찾은 구절이 없어요" body="낱말을 줄이거나 범위를 ‘전체’로 바꿔 보세요.">
                {result.testament !== 'all' ? (
                  <BigButton
                    block
                    variant="primary"
                    label="‘전체’에서 다시 찾기"
                    onPress={() => {
                      setTestament('all');
                      void run(result.query, 'all');
                    }}
                  />
                ) : null}
              </EmptyState>
            ) : (
              <>
                <GroupLabel>{`‘${result.query}’ 찾은 구절 ${result.total.toLocaleString('ko-KR')}개 · 성경 순서`}</GroupLabel>
                <ListGroup inset={16}>
                  {result.hits.map((hit) => {
                    const { book, chapter, verse } = fromVkey(hit.vkey);
                    const where = `${BOOKS[book - 1].name} ${chapter}:${hit.label}`;
                    return (
                      <Pressable
                        key={hit.vkey}
                        accessibilityRole="button"
                        accessibilityLabel={`${where}, ${hit.text}`}
                        onPress={() => openChapter(book, chapter, verse, { from: '/search' })}
                        style={({ pressed }) => [styles.hit, { opacity: pressed ? 0.7 : 1 }]}>
                        <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                          {where}
                        </AppText>
                        <HighlightedText text={hit.text} terms={searchTerms(result.query)} />
                      </Pressable>
                    );
                  })}
                </ListGroup>
              </>
            )}
            {result.hits.length < result.total ? (
              <BigButton block label={`더 보기 (${(result.total - result.hits.length).toLocaleString('ko-KR')}개 남음)`} onPress={more} />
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
function Tip({ icon, text }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; text: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.tip}>
      <View style={[styles.tipIcon, { backgroundColor: c['primary-soft'] }]}>
        <MaterialCommunityIcons name={icon} size={20} color={c.focus} />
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
  textButton: { minHeight: 28, justifyContent: 'flex-end', paddingHorizontal: spacing['space-1'] },
  bold: { fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  tip: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], padding: 14 },
  tipIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  hit: { gap: spacing['space-1'], paddingHorizontal: spacing['space-4'], paddingVertical: 14 },
});

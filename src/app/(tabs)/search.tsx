/**
 * 말씀 검색(목업 ⑥). 낱말이 본문 어디에 있든 찾고, 찾은 낱말은 노랗게 칠한다. 결과는 성경 순서대로 50개씩.
 * "요3:16"처럼 장절을 넣으면 그 구절로 바로 가는 버튼도 함께 보여 준다.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { countVerses, searchTerms, searchVerses, type SearchHit, type Testament } from '@/data/bible/search';
import { useBibleDb } from '@/data/DataProvider';
import { chapterTitle } from '@/features/reader/chapterNav';
import { openChapter } from '@/features/reader/routes';
import { parseReference } from '@/features/search/referenceParser';
import { BOOKS } from '@/lib/books';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { HighlightedText } from '@/ui/HighlightedText';
import { MAX_SYSTEM_FONT_MULTIPLIER, uiMetrics } from '@/ui/scale';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';
import { useDisplaySettings } from '@/stores/displaySettings';

const PAGE = 50;

type Result = { query: string; testament: Testament; total: number; hits: SearchHit[] };

export default function Search() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const uiScale = useDisplaySettings((s) => s.uiScale);
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>('all');
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('');

  const run = async (q: string, t: Testament) => {
    const terms = searchTerms(q);
    if (terms.length === 0) return setMessage('찾을 낱말을 넣어 주세요.');
    if (terms.every((w) => w.length < 2)) return setMessage('한 글자로는 너무 많이 나와요. 두 글자 이상 넣어 주세요.');
    setMessage('');
    const [total, hits] = await Promise.all([countVerses(bible, q, t), searchVerses(bible, q, t, PAGE, 0)]);
    setResult({ query: q, testament: t, total, hits });
  };

  const more = async () => {
    if (!result) return;
    const next = await searchVerses(bible, result.query, result.testament, PAGE, result.hits.length);
    setResult({ ...result, hits: [...result.hits, ...next] });
  };

  // "요3:16"처럼 장절을 넣었으면 바로 가기
  const ref = parseReference(query);
  const jump = ref.ok && ref.ref.chapter !== undefined ? ref.ref : null;

  const inputSize = uiMetrics('ui-button', uiScale);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="말씀 검색" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <AppText nativeID="searchLabel">찾을 낱말</AppText>
          <View style={styles.row}>
            <TextInput
              accessibilityLabel="찾을 낱말"
              accessibilityLabelledBy="searchLabel"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => run(query, testament)}
              returnKeyType="search"
              placeholder="예: 사랑, 목자"
              placeholderTextColor={c['ink-muted']}
              maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
              style={[styles.input, { fontSize: inputSize.fontSize, color: c.ink, borderColor: c['line-strong'], backgroundColor: c.surface }]}
            />
            <BigButton variant="primary" label="찾기" onPress={() => run(query, testament)} />
          </View>
          {message ? (
            <AppText tone="primary" accessibilityLiveRegion="polite">
              {message}
            </AppText>
          ) : null}
        </View>

        <View style={styles.section}>
          <AppText>찾을 범위</AppText>
          <SegmentedTabs
            accessibilityLabel="찾을 범위"
            value={testament}
            onChange={(t) => {
              setTestament(t);
              if (result) void run(result.query, t);
            }}
            options={[
              { value: 'all', label: '전체' },
              { value: 'ot', label: '구약' },
              { value: 'nt', label: '신약' },
            ]}
          />
        </View>

        {jump ? (
          <BigButton
            block
            label={`${chapterTitle({ book: jump.book, chapter: jump.chapter! })}${jump.verse ? ` ${jump.verse}절` : ''}로 가기`}
            onPress={() => openChapter(jump.book, jump.chapter!, jump.verse, { from: '/search' })}
          />
        ) : null}

        {result ? (
          <View style={styles.section} accessibilityLiveRegion="polite">
            <AppText variant="ui-title">
              ‘{result.query}’ 찾은 구절 {result.total.toLocaleString('ko-KR')}개
            </AppText>
            {result.total === 0 ? (
              <AppText tone="ink-muted">찾은 구절이 없어요. 낱말을 줄이거나 범위를 ‘전체’로 바꿔 보세요.</AppText>
            ) : null}
            {result.hits.map((hit) => {
              const { book, chapter, verse } = fromVkey(hit.vkey);
              const where = `${BOOKS[book - 1].name} ${chapter}:${hit.label}`;
              return (
                <Pressable
                  key={hit.vkey}
                  accessibilityRole="button"
                  accessibilityLabel={`${where}, ${hit.text}`}
                  onPress={() => openChapter(book, chapter, verse, { from: '/search' })}
                  style={({ pressed }) => [styles.hit, { borderColor: c['line-strong'], backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
                  <AppText variant="ui-button" tone="primary">
                    {where}
                  </AppText>
                  <HighlightedText text={hit.text} terms={searchTerms(result.query)} />
                </Pressable>
              );
            })}
            {result.hits.length < result.total ? (
              <BigButton block label={`더 보기 (${(result.total - result.hits.length).toLocaleString('ko-KR')}개 남음)`} onPress={more} />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  input: { flex: 1, minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], borderWidth: 2, borderRadius: radius['radius-md'] },
  hit: { gap: spacing['space-1'], minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'], borderWidth: 2, borderRadius: radius['radius-md'] },
});

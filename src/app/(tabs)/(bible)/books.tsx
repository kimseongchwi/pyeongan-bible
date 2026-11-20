/** 성경 찾기: 장절 바로 가기, 최근에 본 책, 구약·신약 책 고르기(목업 ③) */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { findVerse } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { listRecentChapters } from '@/data/user/records';
import { openBook, openChapter } from '@/features/reader/routes';
import { PARSE_ERROR_MESSAGES, parseReference } from '@/features/search/referenceParser';
import { BOOKS } from '@/lib/books';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ChoiceGrid } from '@/ui/ChoiceGrid';
import { MAX_SYSTEM_FONT_MULTIPLIER, readMetrics } from '@/ui/scale';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';
import { useDisplaySettings } from '@/stores/displaySettings';

type Testament = 'ot' | 'nt';

export default function Books() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const readStep = useDisplaySettings((s) => s.readStep);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<number[]>([]);
  const [testament, setTestament] = useState<Testament>('ot');

  useEffect(() => {
    void listRecentChapters(user, 30).then((rows) => {
      const books = [...new Set(rows.map((r) => r.book))].slice(0, 3);
      setRecent(books);
      if (books[0] && books[0] > 39) setTestament('nt');
    });
  }, [user]);

  const go = async () => {
    const parsed = parseReference(query);
    if (!parsed.ok) return setError(PARSE_ERROR_MESSAGES[parsed.error]);
    const { book, chapter, verse } = parsed.ref;
    if (chapter === undefined) return openBook(book);
    const row = await findVerse(bible, { book, chapter, verse });
    if (!row) return setError('그 장에는 그 절이 없어요.');
    setError('');
    openChapter(book, chapter, verse);
  };

  const list = BOOKS.map((b, i) => ({ book: i + 1, name: b.name })).filter((b) => (testament === 'ot' ? b.book <= 39 : b.book > 39));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="성경 찾기" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <AppText nativeID="refLabel">장·절로 바로 가기</AppText>
          <View style={styles.row}>
            <TextInput
              accessibilityLabelledBy="refLabel"
              accessibilityLabel="장·절로 바로 가기"
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                setError('');
              }}
              onSubmitEditing={go}
              returnKeyType="go"
              placeholder="예: 요3:16"
              placeholderTextColor={c['ink-muted']}
              maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
              style={[
                styles.input,
                { fontSize: readMetrics(readStep).fontSize * 0.85, color: c.ink, borderColor: c['line-strong'], backgroundColor: c.surface },
              ]}
            />
            <BigButton variant="primary" label="가기" onPress={go} />
          </View>
          {error ? (
            <AppText tone="primary" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : (
            <AppText tone="ink-muted">‘요한복음 3장 16절’처럼 써도 돼요</AppText>
          )}
        </View>

        {recent.length > 0 && (
          <View style={styles.section}>
            <AppText>최근에 본 책</AppText>
            <View style={styles.wrap}>
              {recent.map((book) => (
                <BigButton key={book} label={BOOKS[book - 1].name} onPress={() => openBook(book)} />
              ))}
            </View>
          </View>
        )}

        <SegmentedTabs
          accessibilityLabel="구약과 신약"
          value={testament}
          onChange={setTestament}
          options={[
            { value: 'ot', label: '구약 39권' },
            { value: 'nt', label: '신약 27권' },
          ]}
        />
        <ChoiceGrid columns={3} choices={list.map((b) => ({ key: String(b.book), label: b.name }))} onSelect={(key) => openBook(Number(key))} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  section: { gap: spacing['space-2'] },
  row: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'stretch' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  input: { flex: 1, minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], borderWidth: 2, borderRadius: radius['radius-md'] },
});

/**
 * 말씀 카드(2안 ㊳, 2026-12-23). 절 메뉴의 [말씀 카드]에서 연다. 주소: /card/<구절 키>
 * - 고른 절을 카드 한 장으로 보여 주고, 바탕·글꼴·글자 크기를 고른다. 본문 글자는 바꾸지 않는다.
 * - [그림으로 공유]를 누르면 카드를 PNG로 만들어 휴대폰의 공유 창에 넘긴다. 저장할 곳·보낼 곳은 사용자가 고른다.
 * - 카드 아래에는 "개역한글 · 평안성경"을 작게 적는다. 카드 색은 화면의 밝게·어둡게와 상관없이 같다.
 * - 고른 바탕·글꼴·크기는 저장하지 않는다(열 때마다 파랑·화면 설정의 글꼴·보통).
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { shareCardImage } from '@/features/card/shareCard';
import { goBack } from '@/features/reader/routes';
import { cardFontSize, type CardSize } from '@/lib/verseCard';
import { verseRef } from '@/lib/verseText';
import { fromVkey } from '@/lib/vkey';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText, SERIF_FONT } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Icon } from '@/ui/Icon';
import { GroupLabel } from '@/ui/ListGroup';
import { MAX_SYSTEM_FONT_MULTIPLIER } from '@/ui/scale';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { cardThemes, size, spacing, type CardThemeName } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

const THEMES = Object.keys(cardThemes) as CardThemeName[];
type CardFont = 'sans' | 'serif';

export default function VerseCard() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const vkey = Number(useLocalSearchParams<{ vkey: string }>().vkey);
  const { book, chapter } = fromVkey(vkey);
  const readFont = useDisplaySettings((s) => s.readFont);

  const [verse, setVerse] = useState<VerseRow | null | undefined>(undefined);
  const [theme, setTheme] = useState<CardThemeName>('blue');
  const [font, setFont] = useState<CardFont>(readFont === 'serif' ? 'serif' : 'sans');
  const [textSize, setTextSize] = useState<CardSize>('normal');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ key: number; message: string } | null>(null);
  const card = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    void getVerse(bible, vkey).then(setVerse);
  }, [bible, vkey]);

  const where = verse ? verseRef(book, chapter, verse.label) : '';
  const t = cardThemes[theme];
  const fontSize = cardFontSize(textSize, verse?.text ?? '');
  const fontFamily = font === 'serif' ? SERIF_FONT : undefined;

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const sent = await shareCardImage(card.current, where);
      if (!sent) setNotice({ key: Date.now(), message: '여기서는 그림을 보낼 수 없어요. 휴대폰 앱에서 해 주세요.' });
    } catch {
      setNotice({ key: Date.now(), message: '그림을 만들지 못했어요. 다시 눌러 주세요.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="말씀 카드" onBack={() => goBack('/books')} />
      {verse === undefined ? null : verse === null ? (
        <AppText style={styles.page}>그런 절이 없어요.</AppText>
      ) : (
        <ScrollView contentContainerStyle={styles.page}>
          {/* collapsable={false}: 안드로이드에서 이 상자를 그대로 그림으로 찍으려면 필요하다. */}
          <View
            ref={card}
            collapsable={false}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`말씀 카드 미리 보기. ${verse.text} ${where}`}
            style={[styles.card, { backgroundColor: t.background, borderColor: theme === 'white' ? c.line : t.background }]}>
            <Text maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER} style={{ color: t.ink, fontFamily, fontSize, lineHeight: Math.round(fontSize * 1.7) }}>
              {verse.text}
            </Text>
            <View style={styles.cardFoot}>
              <Text maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER} style={[styles.cardRef, { color: t.ink, fontFamily }]}>
                {where}
              </Text>
              <Text maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER} style={[styles.cardMark, { color: t.muted }]}>
                개역한글 · 평안성경
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <GroupLabel>바탕</GroupLabel>
            <View accessibilityRole="radiogroup" accessibilityLabel="카드 바탕" style={styles.swatches}>
              {THEMES.map((name) => {
                const on = name === theme;
                const s = cardThemes[name];
                return (
                  <Pressable
                    key={name}
                    accessibilityRole="radio"
                    accessibilityLabel={`${s.label} 바탕`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setTheme(name)}
                    style={({ pressed }) => [styles.swatch, { backgroundColor: s.background, borderColor: on ? c.primary : c['line-strong'], borderWidth: on ? 3 : 1, opacity: pressed ? 0.7 : 1 }]}>
                    {on ? <Icon name="check" size={20} color={s.ink} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <GroupLabel>글꼴</GroupLabel>
            <SegmentedTabs
              accessibilityLabel="카드 글꼴"
              value={font}
              onChange={setFont}
              options={[
                { value: 'sans', label: '고딕' },
                { value: 'serif', label: '명조' },
              ]}
            />
          </View>

          <View style={styles.section}>
            <GroupLabel>글자 크기</GroupLabel>
            <SegmentedTabs
              accessibilityLabel="카드 글자 크기"
              value={textSize}
              onChange={setTextSize}
              options={[
                { value: 'small', label: '작게' },
                { value: 'normal', label: '보통' },
                { value: 'large', label: '크게' },
              ]}
            />
          </View>

          <BigButton block variant="primary" label={busy ? '그림 만드는 중' : '그림으로 공유'} disabled={busy} onPress={() => void share()} />
          <AppText variant="ui-caption" tone="ink-muted">
            공유 창에서 보낼 곳이나 저장할 곳을 골라요. 앱이 스스로 어디로 보내지는 않아요.
          </AppText>
        </ScrollView>
      )}
      {notice ? <UndoSnackbar key={notice.key} message={notice.message} onClose={() => setNotice(null)} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  card: { minHeight: 300, justifyContent: 'center', gap: spacing['space-6'], paddingVertical: 36, paddingHorizontal: 28, borderRadius: 24, borderWidth: 1 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'] },
  cardRef: { flexShrink: 1, fontSize: 15, fontWeight: '700' },
  cardMark: { fontSize: 13 },
  section: { gap: spacing['space-2'] },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-3'] },
  swatch: { width: size['touch-min'], height: size['touch-min'], borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});

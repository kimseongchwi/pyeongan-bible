/**
 * 첫 실행 글자 크기(2안 ⑬). 처음 한 번만 본문 글자 크기를 고른다: '가' 여섯 칸 가운데 하나를 누른다.
 * 메뉴·버튼 글자는 고정이고(2026-11-20 결정), 본문 글자는 나중에 설정 > [화면 설정]에서 바꿀 수 있다고 알려 준다.
 * 아직 앱을 쓰기 전이라 아래 탭 바는 없다. [시작하기]를 누르면 오늘로 간다.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText, SERIF_FONT } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Card } from '@/ui/Card';
import { readMetrics, type ReadStep } from '@/ui/scale';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const STEPS: ReadStep[] = [1, 2, 3, 4, 5, 6];

export default function Welcome() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const readStep = useDisplaySettings((s) => s.readStep);
  const setReadStep = useDisplaySettings((s) => s.setReadStep);
  const finishFirstRun = useDisplaySettings((s) => s.finishFirstRun);
  const [sample, setSample] = useState<VerseRow | null>(null);

  useEffect(() => {
    void getVerse(bible, 1_001_001).then(setSample);
  }, [bible]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.intro}>
          <AppText variant="ui-caption" tone="focus" style={styles.bold}>
            평안성경
          </AppText>
          <AppText variant="ui-headline" accessibilityRole="header">
            글자 크기를 골라 주세요
          </AppText>
          <AppText tone="ink-muted">성경 본문 글자예요. 나중에 [오늘] → [설정] → [화면 설정]에서 언제든 바꿀 수 있어요.</AppText>
        </View>

        <Card style={styles.preview} accessibilityLabel="미리 보기">
          <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
            미리 보기 · 창세기 1:1
          </AppText>
          {sample ? (
            <View style={styles.verse}>
              <AppText variant="verse-number" tone="focus" style={styles.number}>
                {sample.label}
              </AppText>
              <AppText variant="read" style={styles.grow}>
                {sample.text}
              </AppText>
            </View>
          ) : null}
        </Card>

        <View accessibilityRole="radiogroup" accessibilityLabel="본문 글자 크기" style={styles.grid}>
          {STEPS.map((step) => {
            const on = step === readStep;
            const px = readMetrics(step, 'normal').fontSize;
            return (
              <View key={step} style={styles.cell}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={`글자 크기 ${px}, 여섯 단계 가운데 ${step}단계`}
                  accessibilityState={{ selected: on, checked: on }}
                  onPress={() => setReadStep(step)}
                  style={({ pressed }) => [styles.tile, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c['primary-soft'] : c.surface, opacity: pressed ? 0.8 : 1 }]}>
                  <Text style={{ fontFamily: SERIF_FONT, fontSize: px, lineHeight: 40, color: on ? c.focus : c.ink }}>가</Text>
                  <AppText variant="ui-caption" tone={on ? 'focus' : 'ink-muted'} style={on ? styles.bold : undefined}>
                    {px}
                  </AppText>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.bottom}>
        <BigButton block variant="primary" label="시작하기" onPress={finishFirstRun} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-8'], paddingBottom: spacing['space-4'] },
  intro: { gap: spacing['space-2'] },
  bold: { fontWeight: '700' },
  preview: { gap: spacing['space-2'] },
  verse: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'baseline' },
  number: { minWidth: 26, textAlign: 'right' },
  grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  cell: { width: '33.333%', padding: 4 },
  tile: { alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 84, borderWidth: 1.5, borderRadius: radius['radius-lg'] },
  bottom: { paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-4'] },
});

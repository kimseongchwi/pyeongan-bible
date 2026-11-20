/**
 * 첫 실행 글자 크기(목업 ①). 처음 한 번만 본문 글자 크기를 고른다.
 * 메뉴·버튼 글자는 그대로 두고(본문과 따로 고른다, 2026-11-20 결정), 나중에 [글자·화면]에서 바꿀 수 있다고 알려 준다.
 * 아직 앱을 쓰기 전이라 아래 탭 바는 없다. [이 크기로 할게요]를 누르면 홈으로 간다.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScaleStepper } from '@/ui/ScaleStepper';
import { isReadStep } from '@/ui/scale';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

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
          <AppText variant="ui-headline" accessibilityRole="header">
            글자 크기를 골라 주세요
          </AppText>
          <AppText tone="ink-muted">
            성경 본문 글자예요. 메뉴·버튼 글자는 그대로이고, 나중에 홈의 [글자·화면]에서 언제든 바꿀 수 있어요.
          </AppText>
        </View>

        <View style={[styles.preview, { borderColor: c.line, backgroundColor: c.surface }]} accessibilityLabel="미리 보기">
          <AppText tone="ink-muted">미리 보기 · 창세기 1:1 (개역한글)</AppText>
          {sample ? (
            <View style={styles.verse}>
              <AppText variant="verse-number" tone="ink-muted" style={styles.number}>
                {sample.label}
              </AppText>
              <AppText variant="read" style={styles.grow}>
                {sample.text}
              </AppText>
            </View>
          ) : null}
        </View>

        <ScaleStepper label="본문 글자" value={readStep} min={1} max={6} onChange={(n) => isReadStep(n) && setReadStep(n)} />
      </ScrollView>
      <View style={styles.bottom}>
        <BigButton block variant="primary" label="이 크기로 할게요" onPress={finishFirstRun} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-6'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-8'], paddingBottom: spacing['space-4'] },
  intro: { gap: spacing['space-2'] },
  preview: { gap: spacing['space-2'], padding: spacing['space-4'], borderWidth: 1, borderRadius: radius['radius-lg'] },
  verse: { flexDirection: 'row', gap: spacing['space-2'], alignItems: 'baseline' },
  number: { minWidth: 26, textAlign: 'right' },
  grow: { flex: 1 },
  bottom: { paddingHorizontal: spacing.gutter, paddingVertical: spacing['space-4'] },
});

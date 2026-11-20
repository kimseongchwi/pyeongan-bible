/**
 * 글자·화면 설정(목업 ⑪). 바꾸는 즉시 위 미리 보기와 앱 전체에 적용되고 user.db에 저장된다.
 * 본문 글자와 메뉴·버튼 글자는 따로 고른다. 절 번호는 본문을 따라 커진다.
 * 바탕은 하얀색(기본)과 휴대폰 설정 따르기 두 가지다. 글꼴(명조)은 글꼴 파일을 넣은 뒤 더한다.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { goBack } from '@/features/reader/routes';
import { useDisplaySettings, type Background } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScaleStepper } from '@/ui/ScaleStepper';
import { LINE_SPACING_LABELS, UI_SCALE_LABELS, isReadStep, type LineSpacing, type UiScale } from '@/ui/scale';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const BACKGROUND_OPTIONS: { value: Background; label: string }[] = [
  { value: 'light', label: '하얀색' },
  { value: 'system', label: '휴대폰 설정 따르기' },
];

export default function Display() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const s = useDisplaySettings();
  const [sample, setSample] = useState<VerseRow[]>([]);

  // 줄 간격을 볼 수 있게 창세기 1장 1~3절을 보여 준다.
  useEffect(() => {
    void getChapter(bible, 1, 1).then((rows) => setSample(rows.slice(0, 3)));
  }, [bible]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="글자·화면" backLabel="홈으로" onBack={() => goBack('/')} />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={[styles.preview, { borderColor: c['line-strong'], backgroundColor: c.paper }]} accessibilityLabel="미리 보기">
          <AppText tone="ink-muted">미리 보기 · 창세기 1:1~3 (개역한글)</AppText>
          {sample.map((v) => (
            <View key={v.vkey} style={styles.verse}>
              <AppText variant="verse-number" tone="ink-muted" style={styles.number}>
                {v.label}
              </AppText>
              <AppText variant="read" style={styles.grow}>
                {v.text}
              </AppText>
            </View>
          ))}
          <BigButton variant="primary" label="다음 장" accessibilityLabel="버튼 글자 미리 보기" />
        </View>

        <ScaleStepper
          label="본문 글자"
          value={s.readStep}
          min={1}
          max={6}
          onChange={(v) => {
            if (isReadStep(v)) s.setReadStep(v);
          }}
        />
        <View style={styles.section}>
          <AppText>메뉴·버튼 글자</AppText>
          <SegmentedTabs
            accessibilityLabel="메뉴·버튼 글자"
            value={s.uiScale}
            onChange={s.setUiScale}
            options={(Object.keys(UI_SCALE_LABELS) as UiScale[]).map((v) => ({ value: v, label: UI_SCALE_LABELS[v] }))}
          />
        </View>
        <View style={styles.section}>
          <AppText>줄 간격</AppText>
          <SegmentedTabs
            accessibilityLabel="줄 간격"
            value={s.lineSpacing}
            onChange={s.setLineSpacing}
            options={(Object.keys(LINE_SPACING_LABELS) as LineSpacing[]).map((v) => ({ value: v, label: LINE_SPACING_LABELS[v] }))}
          />
        </View>
        <View style={styles.section}>
          <AppText>바탕색</AppText>
          <SegmentedTabs accessibilityLabel="바탕색" value={s.background} onChange={s.setBackground} options={BACKGROUND_OPTIONS} />
          <AppText tone="ink-muted">휴대폰 설정을 따르면 휴대폰이 어두운 모드일 때 앱도 어두워져요.</AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-6'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  preview: { gap: spacing['space-2'], padding: spacing['space-4'], borderWidth: 1, borderRadius: radius['radius-lg'] },
  verse: { flexDirection: 'row', alignItems: 'baseline', gap: spacing['space-2'] },
  number: { minWidth: 20, textAlign: 'right' },
  grow: { flex: 1 },
  section: { gap: spacing['space-2'] },
});

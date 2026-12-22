/**
 * 화면 설정(2안 ⑫·⑳, 설정 > 화면 설정과 본문의 글자 설정 시트). 바꾸는 즉시 앱 전체에 적용되고 user.db에 저장된다.
 * 고르는 것은 본문 글자뿐이고 메뉴·버튼 글자는 한 크기로 고정한다(2026-11-20 결정). 절 번호는 본문을 따라 커진다.
 * 글자 크기는 눈금(6단계), 줄 간격·글꼴·바탕색은 보고 고르는 칸, 절 번호는 스위치다.
 * 바탕은 밝게(기본)·어둡게·휴대폰 설정 따르기 세 가지다. 본문 글꼴은 고딕(기본)·고딕.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { useDisplaySettings, type Background } from '@/stores/displaySettings';
import { AppText, SERIF_FONT } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { PickTile } from '@/ui/PickTile';
import { LINE_SPACING_LABELS, isReadStep, readMetrics, type LineSpacing } from '@/ui/scale';
import { StepTrack } from '@/ui/StepTrack';
import { colors, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const BACKGROUNDS: { value: Background; label: string }[] = [
  { value: 'light', label: '밝게' },
  { value: 'dark', label: '어둡게' },
  { value: 'system', label: '휴대폰 따르기' },
];
/** 줄 간격 그림의 줄 사이 */
const LINE_GAPS: Record<LineSpacing, number> = { normal: 4, wide: 6, wider: 8 };

type Props = { /** 위에 미리 보기 카드를 둘지(본문 위 시트에서는 본문이 뒤에 보이니 뺀다) */ preview?: boolean };

export function DisplaySettingsPanel({ preview = true }: Props) {
  const { c } = useTheme();
  const bible = useBibleDb();
  const s = useDisplaySettings();
  const [sample, setSample] = useState<VerseRow[]>([]);

  // 줄 간격을 볼 수 있게 창세기 1장 1~2절을 보여 준다.
  useEffect(() => {
    if (preview) void getChapter(bible, 1, 1).then((rows) => setSample(rows.slice(0, 2)));
  }, [bible, preview]);

  const controls = (
    <>
      <Control title={`글자 크기 · ${readMetrics(s.readStep, s.lineSpacing).fontSize}`}>
        <View style={styles.sizeRow}>
          <Text style={[styles.sizeSmall, { color: c.ink }]} accessibilityElementsHidden importantForAccessibility="no">
            가
          </Text>
          <StepTrack
            accessibilityLabel="본문 글자 크기"
            value={s.readStep}
            min={1}
            max={6}
            onChange={(v) => {
              if (isReadStep(v)) s.setReadStep(v);
            }}
          />
          <Text style={[styles.sizeLarge, { color: c.ink }]} accessibilityElementsHidden importantForAccessibility="no">
            가
          </Text>
        </View>
      </Control>

      <Control title="줄 간격">
        <View accessibilityRole="radiogroup" accessibilityLabel="줄 간격" style={styles.tiles}>
          {(Object.keys(LINE_SPACING_LABELS) as LineSpacing[]).map((v) => (
            <PickTile key={v} label={LINE_SPACING_LABELS[v]} selected={s.lineSpacing === v} onPress={() => s.setLineSpacing(v)}>
              <View style={{ gap: LINE_GAPS[v], width: 26 }}>
                {[0, 1, 2].map((i) => (
                  <View key={i} style={[styles.line, { backgroundColor: s.lineSpacing === v ? c.focus : c.ink }]} />
                ))}
              </View>
            </PickTile>
          ))}
        </View>
      </Control>

      <Control title="글꼴">
        <View accessibilityRole="radiogroup" accessibilityLabel="글꼴" style={styles.tiles}>
          <PickTile label="고딕" selected={s.readFont === 'sans'} onPress={() => s.setReadFont('sans')}>
            <Text style={[styles.fontSample, { color: c.ink }]}>가나다</Text>
          </PickTile>
          <PickTile label="명조" selected={s.readFont === 'serif'} onPress={() => s.setReadFont('serif')}>
            <Text style={[styles.fontSample, { color: c.ink, fontFamily: SERIF_FONT }]}>가나다</Text>
          </PickTile>
        </View>
      </Control>

      <Control title="바탕색">
        <View accessibilityRole="radiogroup" accessibilityLabel="바탕색" style={styles.tiles}>
          {BACKGROUNDS.map((b) => (
            <PickTile key={b.value} label={b.label} selected={s.background === b.value} onPress={() => s.setBackground(b.value)}>
              <View style={[styles.swatch, { borderColor: c['line-strong'], backgroundColor: b.value === 'dark' ? colors.dark.paper : colors.light.surface }]}>
                {b.value === 'system' ? <View style={[styles.swatchHalf, { backgroundColor: colors.dark.paper }]} /> : null}
              </View>
            </PickTile>
          ))}
        </View>
      </Control>

      <View style={styles.switchRow}>
        <AppText variant="ui-button">절 번호 보이기</AppText>
        <Switch
          accessibilityLabel="절 번호 보이기"
          value={s.showVerseNumbers}
          onValueChange={s.setShowVerseNumbers}
          trackColor={{ false: c['line-strong'], true: c.primary }}
          thumbColor={colors.light.surface}
        />
      </View>
    </>
  );

  if (!preview) return <View style={styles.controls}>{controls}</View>;

  return (
    <View style={styles.page}>
      <Card style={styles.preview} accessibilityLabel="미리 보기">
        <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
          미리 보기 · 창세기 1:1~2
        </AppText>
        {sample.map((v) => (
          <View key={v.vkey} style={styles.verse}>
            {s.showVerseNumbers ? (
              <AppText variant="verse-number" tone="ink-muted" style={styles.number}>
                {v.label}
              </AppText>
            ) : null}
            <AppText variant="read" style={styles.grow}>
              {v.text}
            </AppText>
          </View>
        ))}
      </Card>
      <Card style={styles.controls}>{controls}</Card>
    </View>
  );
}

function Control({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.control}>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'] },
  preview: { gap: spacing['space-2'] },
  controls: { gap: spacing['space-4'] },
  control: { gap: spacing['space-2'] },
  bold: { fontWeight: '600' },
  verse: { flexDirection: 'row', alignItems: 'baseline', gap: spacing['space-2'] },
  number: { minWidth: 20, textAlign: 'right' },
  grow: { flex: 1 },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'] },
  sizeSmall: { fontSize: 15, fontFamily: SERIF_FONT },
  sizeLarge: { fontSize: 26, fontFamily: SERIF_FONT },
  tiles: { flexDirection: 'row', gap: spacing['space-2'] },
  line: { height: 2, borderRadius: 1 },
  fontSample: { fontSize: 20, lineHeight: 26 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  swatchHalf: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '50%' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});

/**
 * 개발 확인용 화면: 글자 배율을 바꿔 가며 공통 부품이 잘리지 않는지 본다(기획서 12장 7번 완료 기준).
 * 실제 '글자·화면' 설정 화면은 9번 작업에서 만든다.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { goBack } from '@/features/reader/routes';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { isReadStep, UI_SCALE_LABELS, type UiScale } from '@/ui/scale';
import { readSteps, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function UiCheck() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const { readStep, uiScale, setReadStep, setUiScale } = useDisplaySettings();
  const [verse, setVerse] = useState('');

  useEffect(() => {
    void getVerse(bible, 19119105).then((v) => setVerse(v?.text ?? ''));
  }, [bible]);

  const step = (delta: number) => {
    const next = readStep + delta;
    if (isReadStep(next)) setReadStep(next);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="글자 크기" backLabel="홈으로" onBack={() => goBack('/')} />
      <ScrollView contentContainerStyle={styles.page}>
        <AppText tone="ink-muted">
          본문 {readStep}/6 단계({readSteps[readStep - 1]}) · 메뉴·버튼 {UI_SCALE_LABELS[uiScale]}
        </AppText>

        <AppText variant="ui-title">본문 글자</AppText>
        <View style={styles.row}>
          <BigButton label="작게" accessibilityLabel="본문 글자 작게" disabled={readStep <= 1} onPress={() => step(-1)} />
          <AppText variant="ui-button" style={styles.grow}>{`${readStep} / 6`}</AppText>
          <BigButton label="크게" accessibilityLabel="본문 글자 크게" disabled={readStep >= 6} onPress={() => step(1)} />
        </View>

        <AppText variant="ui-title">메뉴·버튼 글자</AppText>
        <View style={styles.row}>
          {(Object.keys(UI_SCALE_LABELS) as UiScale[]).map((s) => (
            <View key={s} style={styles.grow}>
              <BigButton
                block
                variant={s === uiScale ? 'primary' : 'secondary'}
                label={s === uiScale ? `✓ ${UI_SCALE_LABELS[s]}` : UI_SCALE_LABELS[s]}
                accessibilityState={{ selected: s === uiScale }}
                onPress={() => setUiScale(s)}
              />
            </View>
          ))}
        </View>
        <BigButton block label="가장 크게 해 보기" onPress={() => { setReadStep(6); setUiScale('xlarge'); }} />
        <BigButton block label="처음 크기로" onPress={() => { setReadStep(3); setUiScale('normal'); }} />

        <AppText variant="ui-title">본문 (시편 119:105, 개역한글판)</AppText>
        <AppText variant="read">{verse}</AppText>

        <AppText variant="ui-title">글자 스타일</AppText>
        <AppText variant="ui-headline">제목 ui-headline</AppText>
        <AppText variant="ui-title">소제목 ui-title</AppText>
        <AppText variant="ui-button">버튼 글자 ui-button</AppText>
        <AppText variant="ui-body">설명 글자 ui-body. 화면 글자는 18보다 작아지지 않아요.</AppText>

        <AppText variant="ui-title">버튼</AppText>
        <BigButton block variant="primary" label="이 크기로 할게요" />
        <BigButton block label="도움 요청 보내기" sub="문자나 메신저로 보내요" />
        <BigButton block size="large" label="취침 타이머" sub="30분" />
        <BigButton block disabled label="누를 수 없는 버튼" />
        <View style={styles.row}>
          <View style={styles.grow}><BigButton block label="이전 장" /></View>
          <View style={styles.grow}><BigButton block label="듣기" /></View>
          <View style={styles.grow}><BigButton block variant="primary" label="다음 장" /></View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'] },
  grow: { flex: 1, textAlign: 'center' },
});

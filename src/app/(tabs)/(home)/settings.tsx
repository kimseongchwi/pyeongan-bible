/** 오늘 > 설정(2안 ⑭): 읽기와 듣기·내 기록·도움·정보로 묶은 목록. 줄 오른쪽에 지금 값을 작게 보여 준다. */
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { goBack } from '@/features/reader/routes';
import { formatRate } from '@/lib/speechRate';
import { voiceLabel } from '@/lib/voices';
import { useDisplaySettings } from '@/stores/displaySettings';
import { AppText } from '@/ui/AppText';
import { GroupLabel, ListGroup, ListRow } from '@/ui/ListGroup';
import { readMetrics } from '@/ui/scale';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function Settings() {
  const { c } = useTheme();
  const readStep = useDisplaySettings((s) => s.readStep);
  const lineSpacing = useDisplaySettings((s) => s.lineSpacing);
  const readFont = useDisplaySettings((s) => s.readFont);
  const voice = useDisplaySettings((s) => s.speechVoice);
  const rate = useDisplaySettings((s) => s.speechRate);
  const version = Constants.expoConfig?.version;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="설정" onBack={() => goBack('/')} />
      <ScrollView contentContainerStyle={styles.page}>
        <GroupLabel>읽기와 듣기</GroupLabel>
        <ListGroup>
          <ListRow icon="format-size" title="화면 설정" value={`${readFont === 'serif' ? '명조' : '고딕'} · ${readMetrics(readStep, lineSpacing).fontSize}`} onPress={() => router.push('/display')} />
          <ListRow icon="microphone-outline" title="목소리" value={`${voiceLabel(voice)} · ${formatRate(rate)}`} onPress={() => router.push('/voice')} />
        </ListGroup>
        <GroupLabel>내 기록</GroupLabel>
        <ListGroup>
          <ListRow icon="tray-arrow-up" title="기록 백업" sub="파일로 내보내고 되살리기" onPress={() => router.push('/backup')} />
        </ListGroup>
        <GroupLabel>도움</GroupLabel>
        <ListGroup>
          <ListRow icon="help-circle-outline" iconTone="plain" title="도움말" onPress={() => router.push('/help')} />
          <ListRow icon="message-outline" iconTone="plain" title="자주 묻는 질문" onPress={() => router.push('/faq')} />
        </ListGroup>
        <GroupLabel>정보</GroupLabel>
        <ListGroup>
          <ListRow icon="information-outline" iconTone="plain" title="앱 정보" value={version ? `버전 ${version}` : undefined} onPress={() => router.push('/about')} />
        </ListGroup>
        <AppText variant="ui-caption" tone="ink-muted" style={styles.foot}>
          평안성경 · 개역한글판
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'], padding: spacing.gutter, paddingTop: 0, paddingBottom: spacing['space-8'] },
  foot: { textAlign: 'center', marginTop: spacing['space-3'] },
});

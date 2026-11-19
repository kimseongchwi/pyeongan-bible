import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMeta, getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { getLastPosition, setLastPosition } from '@/data/user/records';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

// 임시 첫 화면: 지금까지 만든 부분이 폰에서 동작하는지 확인용. 실제 홈은 기획서 12장 8번 작업에서 만든다.
export default function Home() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [verse, setVerse] = useState<VerseRow | null>(null);
  const [edition, setEdition] = useState('');
  const [lastSaved, setLastSaved] = useState('');

  useEffect(() => {
    (async () => {
      setVerse(await getVerse(bible, 43003016));
      setEdition((await getMeta(bible)).translation_name ?? '');
      await setLastPosition(user, 43003016);
      setLastSaved((await getLastPosition(user))?.updatedAt ?? '');
    })();
  }, [bible, user]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.paper }]}>
      <AppText variant="ui-headline">평안성경</AppText>
      <AppText tone="ink-muted">요한복음 3:16 ({edition})</AppText>
      <AppText variant="read">{verse?.text ?? ''}</AppText>
      <AppText tone="ink-muted">읽던 위치 저장: {lastSaved ? '됨' : '…'}</AppText>
      <BigButton block label="글자 크기 확인 화면" onPress={() => router.push('/ui-check')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing['space-3'], padding: spacing.gutter },
});

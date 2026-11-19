import { useEffect, useState } from 'react';
import { StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMeta, getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { getLastPosition, setLastPosition } from '@/data/user/records';
import { colors, spacing, type } from '@/ui/tokens';

// 임시 첫 화면: DB 계층이 폰에서 동작하는지 확인용. 실제 홈은 기획서 12장 8번 작업에서 만든다.
export default function Home() {
  const c = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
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
      <Text style={[type['ui-headline'], { color: c.ink }]}>평안성경</Text>
      <Text style={[type['ui-body'], { color: c['ink-muted'] }]}>요한복음 3:16 ({edition})</Text>
      <Text style={[type['read-24'], { color: c.ink }]}>{verse?.text ?? ''}</Text>
      <Text style={[type['ui-body'], { color: c['ink-muted'] }]}>읽던 위치 저장: {lastSaved ? '됨' : '…'}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing['space-3'], padding: spacing.gutter },
});

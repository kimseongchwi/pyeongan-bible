/**
 * 메모 쓰기(목업 ⑤-3). 절 메뉴의 [메모], 내 기록의 메모 칸에서 연다.
 * - 쓰는 대로 저장한다(멈추고 0.8초 뒤, 화면을 떠날 때). 저장 버튼은 없다.
 * - 메모는 이 휴대폰 밖으로 보내지 않는다.
 * - [메모 지우기]는 확인 창 없이 바로 지우고 10초 동안 [되돌리기]를 보여 준다.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { getNote, restoreNote, saveNote } from '@/data/user/records';
import { goBack, toOrigin } from '@/features/reader/routes';
import { verseRef } from '@/lib/verseText';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { TextField } from '@/ui/TextField';
import { radius, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

export default function Memo() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const params = useLocalSearchParams<{ vkey: string; from?: string }>();
  const vkey = Number(params.vkey);
  const from = toOrigin(params.from);
  const { book, chapter } = fromVkey(vkey);

  const [verse, setVerse] = useState<VerseRow | null>(null);
  const [body, setBody] = useState('');
  const [undo, setUndo] = useState<{ key: number; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<string | null>(null);

  useEffect(() => {
    void getVerse(bible, vkey).then(setVerse);
    void getNote(user, vkey).then((n) => setBody(n?.body ?? ''));
  }, [bible, user, vkey]);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current !== null) {
      const text = latest.current;
      latest.current = null;
      void saveNote(user, vkey, text);
    }
  };

  // 화면을 떠날 때 아직 저장 안 한 글을 저장한다.
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (text: string) => {
    setBody(text);
    latest.current = text;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  };

  const remove = async () => {
    if (timer.current) clearTimeout(timer.current);
    latest.current = null;
    const note = await getNote(user, vkey);
    if (!note) return setBody('');
    await saveNote(user, vkey, '');
    setBody('');
    setUndo({ key: Date.now(), id: note.id });
  };

  const where = verse ? verseRef(book, chapter, verse.label) : '';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader
        title="메모"
        onBack={() => {
          flush();
          goBack('/books', from);
        }}
      />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={[styles.verse, { borderColor: c.line, backgroundColor: c.surface }]} accessibilityLabel={`메모할 말씀, ${where}`}>
          <AppText variant="ui-button" tone="primary">
            {where}
          </AppText>
          <AppText variant="read">{verse?.text ?? ''}</AppText>
        </View>
        <View style={styles.section}>
          <AppText>내 메모</AppText>
          <TextField accessibilityLabel="내 메모" multiline value={body} onChangeText={onChange} placeholder="이 말씀에 남길 생각을 적어요" />
          <AppText tone="ink-muted">적으면 바로 저장돼요.</AppText>
        </View>
        {body.trim() !== '' ? <BigButton block label="메모 지우기" onPress={() => void remove()} /> : null}
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message="메모를 지웠어요"
          onUndo={() =>
            void restoreNote(user, undo.id)
              .then(() => getNote(user, vkey))
              .then((n) => setBody(n?.body ?? ''))
          }
          onClose={() => setUndo(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  verse: { gap: spacing['space-1'], padding: spacing['space-4'], borderWidth: 1, borderRadius: radius['radius-lg'] },
  section: { gap: spacing['space-2'] },
});

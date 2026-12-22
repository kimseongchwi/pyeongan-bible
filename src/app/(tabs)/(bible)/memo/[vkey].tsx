/**
 * 메모 쓰기(목업 ⑤-3). 절 메뉴의 [메모], 기록의 메모 칸에서 연다.
 * - 쓰는 대로 저장한다(멈추고 0.8초 뒤, 화면을 떠날 때). 저장 버튼은 없다.
 * - 메모는 이 휴대폰 밖으로 보내지 않는다.
 * - 머리글의 휴지통([메모 지우기])은 확인 창 없이 바로 지우고 10초 동안 [되돌리기]를 보여 준다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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
import { IconButton } from '@/ui/IconButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { TextField } from '@/ui/TextField';
import { spacing } from '@/ui/tokens';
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
  /** 아직 저장하지 않은 글이 있는지(머리글의 '저장됨' 표시) */
  const [pending, setPending] = useState(false);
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
      void saveNote(user, vkey, text).then(() => setPending(false));
    }
  };

  // 화면을 떠날 때 아직 저장 안 한 글을 저장한다.
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (text: string) => {
    setBody(text);
    setPending(true);
    latest.current = text;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  };

  const remove = async () => {
    if (timer.current) clearTimeout(timer.current);
    latest.current = null;
    setPending(false);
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
        right={
          body.trim() !== '' ? (
            <View style={styles.headRight}>
              {pending ? null : (
                <View style={styles.saved} accessibilityLiveRegion="polite">
                  <MaterialCommunityIcons name="check" size={16} color={c['ink-muted']} />
                  <AppText variant="ui-caption" tone="ink-muted">
                    저장됨
                  </AppText>
                </View>
              )}
              <IconButton plain icon="trash-can-outline" label="메모 지우기" onPress={() => void remove()} />
            </View>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={[styles.verse, { borderLeftColor: c.primary }]} accessibilityLabel={`메모할 말씀, ${where}`}>
          <AppText variant="ui-caption" tone="focus" style={styles.bold}>
            {where}
          </AppText>
          <AppText variant="read" tone="ink-muted">
            {verse?.text ?? ''}
          </AppText>
        </View>
        <TextField accessibilityLabel="메모" multiline value={body} onChangeText={onChange} placeholder="이 말씀에 남길 생각을 적어요" />
        <AppText variant="ui-caption" tone="ink-muted">
          적으면 바로 저장돼요. 메모는 이 휴대폰 안에만 있어요.
        </AppText>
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
  headRight: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-1'], marginRight: -spacing['space-2'] },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verse: { gap: spacing['space-1'], paddingLeft: 14, borderLeftWidth: 3 },
  bold: { fontWeight: '700' },
});

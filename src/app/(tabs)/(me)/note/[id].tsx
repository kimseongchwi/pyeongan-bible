/**
 * 묵상 노트 쓰기(2안 ㊵, 2026-12-23). 기록 탭의 [노트 쓰기]와 노트 카드에서 연다. 주소: /note/new, /note/<번호>
 * - 절에 매이지 않은 글이다: 제목, 글, 함께 볼 말씀(없어도 된다).
 * - 쓰는 대로 저장한다(멈추고 0.8초 뒤, 화면을 떠날 때). 저장 버튼은 없다. 다 비우면 노트를 남기지 않는다.
 * - 노트는 이 휴대폰 밖으로 보내지 않는다(기록 내보내기를 직접 누를 때만 파일에 담긴다).
 * - [말씀 붙이기]는 "요3:16"처럼 적어 붙인다. 붙인 말씀을 누르면 그 절을 연다.
 * - 머리글의 휴지통은 확인 창 없이 바로 지우고 10초 동안 [되돌리기]를 보여 준다.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getVerse } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { getJournal, removeJournal, restoreJournal, saveJournal, type JournalDraft } from '@/data/user/records';
import { goBack, openChapter } from '@/features/reader/routes';
import { PARSE_ERROR_MESSAGES, parseReference } from '@/features/search/referenceParser';
import { todayTitle } from '@/lib/streak';
import { verseRef } from '@/lib/verseText';
import { fromVkey, toVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { TextField } from '@/ui/TextField';
import { radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

const EMPTY: JournalDraft = { title: '', body: '', vkeys: [] };
const refOf = (vkey: number) => {
  const { book, chapter, verse } = fromVkey(vkey);
  return verseRef(book, chapter, String(verse));
};

export default function NoteEditor() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const param = useLocalSearchParams<{ id: string }>().id;
  const startId = /^\d+$/.test(param ?? '') ? Number(param) : null;

  const [draft, setDraft] = useState<JournalDraft>(EMPTY);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  /** 아직 저장하지 않은 글이 있는지(머리글의 '저장됨' 표시) */
  const [pending, setPending] = useState(false);
  const [undo, setUndo] = useState<{ key: number; id: number } | null>(null);
  /** [말씀 붙이기]를 눌러 입력칸이 열려 있는지 */
  const [adding, setAdding] = useState(false);
  const [refText, setRefText] = useState('');
  const [refError, setRefError] = useState('');

  /** 저장된 노트 번호(새 노트는 처음 저장할 때 생긴다) */
  const id = useRef<number | null>(startId);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<JournalDraft | null>(null);
  /** 저장은 차례대로 한다(새 노트가 두 번 만들어지지 않게). */
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (startId === null) return;
    void getJournal(user, startId).then((j) => {
      if (!j) return;
      setDraft({ title: j.title, body: j.body, vkeys: j.vkeys });
      setCreatedAt(j.createdAt);
    });
  }, [user, startId]);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current === null) return;
    const next = latest.current;
    latest.current = null;
    saving.current = saving.current
      .then(() => saveJournal(user, id.current, next))
      .then((saved) => {
        id.current = saved;
        setPending(false);
      })
      .catch(() => undefined);
  };

  // 화면을 떠날 때 아직 저장 안 한 글을 저장한다.
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (patch: Partial<JournalDraft>, now = false) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    setPending(true);
    latest.current = next;
    if (timer.current) clearTimeout(timer.current);
    if (now) flush();
    else timer.current = setTimeout(flush, 800);
  };

  const remove = async () => {
    if (timer.current) clearTimeout(timer.current);
    latest.current = null;
    await saving.current;
    setPending(false);
    setDraft(EMPTY);
    if (id.current === null) return;
    await removeJournal(user, id.current);
    setUndo({ key: Date.now(), id: id.current });
  };

  /** text: 입력칸에서 [완료]를 눌렀을 때는 그때 적힌 글을 바로 받는다. */
  const attach = async (text = refText) => {
    const parsed = parseReference(text);
    if (!parsed.ok) return setRefError(PARSE_ERROR_MESSAGES[parsed.error]);
    const { book, chapter, verse } = parsed.ref;
    if (!chapter || !verse) return setRefError('장과 절까지 적어 주세요. 예: 요3:16');
    const vkey = toVkey({ book, chapter, verse });
    if (!(await getVerse(bible, vkey))) return setRefError('그런 절이 없어요.');
    if (!draft.vkeys.includes(vkey)) change({ vkeys: [...draft.vkeys, vkey] }, true);
    setRefText('');
    setRefError('');
    setAdding(false);
  };

  const openVerse = (vkey: number) => {
    flush();
    const { book, chapter, verse } = fromVkey(vkey);
    openChapter(book, chapter, verse, { from: '/me' });
  };

  const filled = draft.title.trim() !== '' || draft.body.trim() !== '' || draft.vkeys.length > 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader
        title="묵상 노트"
        onBack={() => {
          flush();
          goBack('/', '/me');
        }}
        right={
          filled ? (
            <View style={styles.headRight}>
              {pending ? null : (
                <View style={styles.saved} accessibilityLiveRegion="polite">
                  <Icon name="check" size={16} color={c['ink-muted']} />
                  <AppText variant="ui-caption" tone="ink-muted">
                    저장됨
                  </AppText>
                </View>
              )}
              <IconButton plain icon="trash-2" label="노트 지우기" onPress={() => void remove()} />
            </View>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <AppText variant="ui-caption" tone="ink-muted">
          {todayTitle(createdAt ? new Date(createdAt) : new Date())}
        </AppText>
        <View style={styles.row}>
          <TextField accessibilityLabel="제목" value={draft.title} onChangeText={(title) => change({ title })} placeholder="제목 (없어도 돼요)" maxLength={80} />
        </View>
        <TextField accessibilityLabel="노트" multiline value={draft.body} onChangeText={(body) => change({ body })} placeholder="오늘 마음에 남은 것, 감사한 것, 기도를 적어요" />

        <View style={styles.section}>
          <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
            함께 볼 말씀
          </AppText>
          <View style={styles.chips}>
            {draft.vkeys.map((vkey) => (
              <View key={vkey} style={[styles.chip, { backgroundColor: c['primary-soft'] }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${refOf(vkey)} 열기`}
                  onPress={() => openVerse(vkey)}
                  style={({ pressed }) => [styles.chipMain, { opacity: pressed ? 0.7 : 1 }]}>
                  <Icon name="book-open" size={16} color={c.focus} />
                  <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                    {refOf(vkey)}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${refOf(vkey)} 떼기`}
                  onPress={() => change({ vkeys: draft.vkeys.filter((v) => v !== vkey) }, true)}
                  style={({ pressed }) => [styles.chipClose, { opacity: pressed ? 0.6 : 1 }]}>
                  <Icon name="x" size={16} color={c.focus} />
                </Pressable>
              </View>
            ))}
            {adding ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="말씀 붙이기"
                onPress={() => setAdding(true)}
                style={({ pressed }) => [styles.add, { borderColor: c['ink-muted'], opacity: pressed ? 0.7 : 1 }]}>
                <Icon name="plus" size={16} color={c.ink} />
                <AppText variant="ui-caption">말씀 붙이기</AppText>
              </Pressable>
            )}
          </View>
          {adding ? (
            <>
              <View style={styles.row}>
                <TextField
                  accessibilityLabel="붙일 말씀"
                  autoFocus
                  value={refText}
                  onChangeText={(t) => {
                    setRefText(t);
                    setRefError('');
                  }}
                  onSubmitEditing={(e) => void attach(e.nativeEvent.text)}
                  returnKeyType="done"
                  submitBehavior="submit"
                  placeholder="예: 요3:16"
                />
                <BigButton variant="primary" label="붙이기" onPress={() => void attach()} />
              </View>
              {refError ? (
                <AppText variant="ui-caption" accessibilityLiveRegion="polite">
                  {refError}
                </AppText>
              ) : null}
            </>
          ) : null}
        </View>

        <AppText variant="ui-caption" tone="ink-muted">
          적으면 바로 저장돼요. 노트는 이 휴대폰 안에만 있어요.
        </AppText>
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message="노트를 지웠어요"
          onUndo={() =>
            void restoreJournal(user, undo.id)
              .then(() => getJournal(user, undo.id))
              .then((j) => {
                if (j) setDraft({ title: j.title, body: j.body, vkeys: j.vkeys });
              })
          }
          onClose={() => setUndo(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-1'], marginRight: -spacing['space-2'] },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  section: { gap: spacing['space-2'], marginTop: spacing['space-1'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['space-2'] },
  chip: { flexDirection: 'row', alignItems: 'center', borderRadius: radius['radius-pill'] },
  chipMain: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: size['touch-min'], paddingLeft: 14, paddingRight: 4 },
  chipClose: { minWidth: size['touch-min'], minHeight: size['touch-min'], alignItems: 'center', justifyContent: 'center', paddingRight: 6 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: size['touch-min'], paddingHorizontal: 14, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius['radius-pill'] },
  bold: { fontWeight: '700' },
});

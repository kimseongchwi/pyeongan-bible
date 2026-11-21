/**
 * 성경 통독(목업 ⑨, ⑨-1). 홈의 '성경 통독'에서 연다.
 * - 계획이 없거나 [계획 바꾸기]를 누르면 계획 고르기: 성경 전체 · 구약 · 신약.
 *   고를 수 있는 계획은 진한 [이 계획으로 시작], 지금 하는 계획은 흰 칸 '✓ 지금 하고 있는 계획'.
 *   기간·하루 장 수는 화면에 쓰지 않는다(2026-11-21).
 * - 계획이 있으면: 오늘 읽을 말씀, 어디까지 읽었나요(장 수·막대).
 * - 하루 못 읽어도 밀린 분량이 쌓이지 않는다. 계획을 시작한 뒤 연 장을 읽은 것으로 센다.
 * - 계획 바꾸기·그만하기는 확인 창 없이 하고 10초 동안 [되돌리기].
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { chaptersReadSince, endPlan, getPlan, restorePlan, startPlan, type ActivePlan } from '@/data/user/records';
import { chapterTitle } from '@/lib/chapterNav';
import { goBack, openChapter } from '@/features/reader/routes';
import { planChapters, planInfo, planProgress, PLANS, portionTitle, type PlanInfo, type PlanProgress } from '@/lib/readingPlan';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

type State = { active: ActivePlan | null; plan: PlanInfo | null; progress: PlanProgress | null };

export default function Plan() {
  const { c } = useTheme();
  const user = useUserDb();
  const [state, setState] = useState<State | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [undo, setUndo] = useState<{ key: number; message: string; previous: ActivePlan | null } | null>(null);

  const load = useCallback(async () => {
    const active = await getPlan(user);
    const plan = active ? (planInfo(active.plan) ?? null) : null;
    const progress = active && plan ? planProgress(plan, await chaptersReadSince(user, active.startedAt)) : null;
    setState({ active, plan, progress });
  }, [user]);

  // 본문을 읽고 돌아오면 진행을 새로 센다.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const choose = async (id: string) => {
    const previous = await startPlan(user, id);
    await load();
    setChoosing(false);
    if (previous) setUndo((u) => ({ key: (u?.key ?? 0) + 1, message: '계획을 바꿨어요', previous }));
  };

  const stop = async () => {
    const previous = await endPlan(user);
    await load();
    setChoosing(false);
    setUndo((u) => ({ key: (u?.key ?? 0) + 1, message: '통독을 그만했어요', previous }));
  };

  if (!state) return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }} />;
  const showChooser = choosing || !state.active || !state.plan;

  const back = () => (choosing && state.active ? setChoosing(false) : goBack('/'));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={showChooser ? '통독 계획 고르기' : '성경 통독'} onBack={back} />
      <ScrollView contentContainerStyle={styles.page}>
        {showChooser ? (
          <>
            {PLANS.map((p) => {
              const current = state.active?.plan === p.id;
              return (
                <View key={p.id} style={[styles.card, { borderColor: current ? c.primary : c['line-strong'], backgroundColor: c.surface }]}>
                  <AppText variant="ui-title" accessibilityRole="header">
                    {p.title}
                  </AppText>
                  <AppText tone="ink-muted">{p.description}</AppText>
                  {current ? (
                    <CurrentMark />
                  ) : (
                    <BigButton block variant="primary" label="이 계획으로 시작" accessibilityLabel={`${p.title}, 이 계획으로 시작`} onPress={() => void choose(p.id)} />
                  )}
                </View>
              );
            })}
            {state.active ? <BigButton block label="통독 그만하기" onPress={() => void stop()} /> : null}
          </>
        ) : (
          <Status plan={state.plan!} progress={state.progress!} onChange={() => setChoosing(true)} />
        )}
      </ScrollView>
      {undo ? (
        <UndoSnackbar
          key={undo.key}
          message={undo.message}
          onUndo={() => void restorePlan(user, undo.previous).then(load)}
          onClose={() => setUndo(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** 지금 하는 계획 표시: 누를 수 없는 흰 칸. 고를 수 있는 계획은 진한 [이 계획으로 시작]이라 바로 구분된다. */
function CurrentMark() {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel="지금 하고 있는 계획" style={[styles.current, { borderColor: c['line-strong'], backgroundColor: c.surface }]}>
      <AppText variant="ui-button">✓ 지금 하고 있는 계획</AppText>
    </View>
  );
}

function Status({ plan, progress, onChange }: { plan: PlanInfo; progress: PlanProgress; onChange: () => void }) {
  const { c } = useTheme();
  const percent = Math.floor((progress.done / progress.total) * 100);
  const chapters = planChapters(plan);
  const first = chapters[0];
  const lastRead = progress.next > 0 ? chapters[progress.next - 1] : null;
  const today = progress.today;

  return (
    <>
      <View style={styles.section}>
        <AppText variant="ui-title" accessibilityRole="header">
          오늘 읽을 말씀
        </AppText>
        <View style={[styles.today, { backgroundColor: c['primary-soft'] }]}>
          {today.length > 0 ? (
            <>
              <AppText tone="ink-muted">{plan.title}</AppText>
              <AppText variant="ui-headline">{portionTitle(today)}</AppText>
              <BigButton block variant="primary" label="읽기 시작" onPress={() => openChapter(today[0].book, today[0].chapter, undefined, { from: '/plan' })} />
            </>
          ) : (
            <>
              <AppText variant="ui-headline">다 읽었어요</AppText>
              <AppText>{plan.title} 통독을 끝까지 읽었어요. 새 계획을 골라 다시 시작할 수 있어요.</AppText>
            </>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <AppText variant="ui-title" accessibilityRole="header">
          어디까지 읽었나요
        </AppText>
        <AppText>
          전체 {progress.total.toLocaleString('ko-KR')}장 중 {progress.done.toLocaleString('ko-KR')}장 · {percent}%
        </AppText>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="통독 진행"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={[styles.bar, { borderColor: c['line-strong'], backgroundColor: c.surface }]}>
          <View style={{ width: `${percent}%`, height: '100%', backgroundColor: c.primary }} />
        </View>
        <AppText tone="ink-muted">
          {!lastRead
            ? '아직 읽은 장이 없어요.'
            : progress.next === 1
              ? `${chapterTitle(first)}을 읽었어요.`
              : `${chapterTitle(first)}부터 ${chapterTitle(lastRead)}까지 읽었어요.`}
        </AppText>
      </View>

      <BigButton block label="계획 바꾸기" onPress={onChange} />
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  card: { gap: spacing['space-2'], padding: spacing['space-4'], borderWidth: 2, borderRadius: radius['radius-md'] },
  today: { gap: spacing['space-2'], padding: spacing['space-4'], borderRadius: radius['radius-lg'] },
  section: { gap: spacing['space-2'] },
  current: { minHeight: size['touch-primary'], alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderRadius: radius['radius-md'] },
  bar: { height: 16, borderWidth: 1, borderRadius: radius['radius-sm'], overflow: 'hidden' },
});

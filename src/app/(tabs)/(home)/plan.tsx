/**
 * 통독과 습관(2안 ⑤). 오늘의 [이번 주]·[오늘의 통독]에서 연다.
 * - 이번 달: 읽은 날을 달력에 표시하고, 며칠째 이어 읽는지 보여 준다. 계획이 없어도 보인다.
 * - 매일 알림: 켜면 고른 시각에 날마다 알림이 온다(features/reminder).
 * - 계획이 없거나 [계획 바꾸기]를 누르면 계획 고르기: 성경 전체 · 구약 · 신약. 기간·하루 장 수는 화면에 쓰지 않는다.
 * - 계획이 있으면: 어디까지 읽었나요(장 수·막대), 오늘 읽을 장 목록(읽은 장에 ✓, 누르면 그 장을 연다).
 * - 하루 못 읽어도 밀린 분량이 쌓이지 않는다. 계획을 시작한 뒤 연 장을 읽은 것으로 센다.
 * - 계획 바꾸기·그만하기는 확인 창 없이 하고 10초 동안 [되돌리기].
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { chaptersReadSince, endPlan, getPlan, listReadDays, restorePlan, startPlan, type ActivePlan } from '@/data/user/records';
import { chapterTitle } from '@/lib/chapterNav';
import { goBack, openChapter } from '@/features/reader/routes';
import { ReminderCard } from '@/features/reminder/ReminderCard';
import { planChapters, planInfo, planProgress, PLANS, type PlanInfo, type PlanProgress } from '@/lib/readingPlan';
import { monthCells, monthDayKey, streakDays, WEEKDAYS } from '@/lib/streak';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Card } from '@/ui/Card';
import { ProgressBar } from '@/ui/ProgressBar';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, size, spacing } from '@/ui/tokens';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';

type State = { active: ActivePlan | null; plan: PlanInfo | null; progress: PlanProgress | null; days: Set<string> };

export default function Plan() {
  const { c } = useTheme();
  const user = useUserDb();
  const [state, setState] = useState<State | null>(null);
  const [choosing, setChoosing] = useState(false);
  /** 고르기에서 눌러 둔 계획(아직 시작 전) */
  const [picked, setPicked] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ key: number; message: string; previous: ActivePlan | null } | null>(null);

  const load = useCallback(async () => {
    const active = await getPlan(user);
    const plan = active ? (planInfo(active.plan) ?? null) : null;
    const progress = active && plan ? planProgress(plan, await chaptersReadSince(user, active.startedAt)) : null;
    setState({ active, plan, progress, days: await listReadDays(user) });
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
    setPicked(null);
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
  const chosen = picked ?? state.active?.plan ?? PLANS[0].id;

  const back = () => (choosing && state.active ? setChoosing(false) : goBack('/'));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={choosing && state.active ? '통독 계획 고르기' : '통독과 습관'} onBack={back} />
      <ScrollView contentContainerStyle={styles.page}>
        {choosing && state.active ? null : <Month days={state.days} />}
        {choosing && state.active ? null : <ReminderCard />}
        {showChooser ? (
          <>
            <AppText variant="ui-title" accessibilityRole="header">
              {state.active ? '다른 계획으로 바꾸기' : '통독 계획 고르기'}
            </AppText>
            <View accessibilityRole="radiogroup" accessibilityLabel="통독 계획" style={styles.plans}>
              {PLANS.map((p) => {
                const current = state.active?.plan === p.id;
                const on = chosen === p.id;
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="radio"
                    accessibilityLabel={`${p.title}, ${p.description}, ${p.days}일${current ? ', 지금 하고 있는 계획' : ''}`}
                    accessibilityState={{ selected: on, checked: on }}
                    onPress={() => setPicked(p.id)}
                    style={({ pressed }) => [styles.plan, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c['primary-soft'] : c.surface, opacity: pressed ? 0.8 : 1 }]}>
                    <View style={[styles.radio, on ? { backgroundColor: c.primary, borderColor: c.primary } : { borderColor: c['line-strong'] }]}>
                      {on ? <MaterialCommunityIcons name="check" size={16} color={c['on-primary']} /> : null}
                    </View>
                    <View style={styles.grow}>
                      <AppText variant="ui-title">{p.title}</AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        {current ? '지금 하고 있는 계획' : p.description}
                      </AppText>
                    </View>
                    <View style={styles.days}>
                      <AppText variant="ui-title" tone={on ? 'focus' : 'ink'}>
                        {p.days}
                      </AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        일
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <BigButton
              block
              variant="primary"
              label={chosen && chosen === state.active?.plan ? '지금 하고 있는 계획이에요' : '이 계획으로 시작'}
              disabled={!chosen || chosen === state.active?.plan}
              onPress={() => chosen && void choose(chosen)}
            />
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

/** 이번 달 달력: 읽은 날은 채운 동그라미, 오늘은 테두리. */
function Month({ days }: { days: Set<string> }) {
  const { c } = useTheme();
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const streak = streakDays(days, today);
  const cells = monthCells(year, month);
  const readThisMonth = cells.filter((d) => d !== null && days.has(monthDayKey(year, month, d))).length;

  return (
    <Card>
      <View style={styles.between}>
        <AppText variant="ui-title" accessibilityRole="header">
          {month}월
        </AppText>
        <AppText variant="ui-caption" tone={streak > 0 ? 'primary' : 'ink-muted'} style={styles.bold}>
          {streak > 0 ? `${streak}일째 이어 읽는 중` : `이번 달 ${readThisMonth}일 읽었어요`}
        </AppText>
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {WEEKDAYS.map((w) => (
          <View key={w} style={styles.cell}>
            <AppText variant="ui-caption" tone="ink-muted">
              {w}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.grid} accessible accessibilityLabel={`${month}월에 ${readThisMonth}일 읽었어요.`}>
        {cells.map((d, i) => {
          if (d === null) return <View key={`b${i}`} style={styles.cell} />;
          const read = days.has(monthDayKey(year, month, d));
          const isToday = d === today.getDate();
          return (
            <View key={d} style={styles.cell}>
              <View style={[styles.day, { backgroundColor: read ? c.primary : 'transparent', borderColor: isToday ? c.primary : 'transparent' }]}>
                <AppText variant="ui-caption" tone={read ? 'on-primary' : d > today.getDate() ? 'ink-muted' : 'ink'} style={read || isToday ? styles.bold : undefined}>
                  {d}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function Status({ plan, progress, onChange }: { plan: PlanInfo; progress: PlanProgress; onChange: () => void }) {
  const { c } = useTheme();
  const percent = Math.floor((progress.done / progress.total) * 100);
  const chapters = planChapters(plan);
  const first = chapters[0];
  const lastRead = progress.next > 0 ? chapters[progress.next - 1] : null;
  const unread = new Set(progress.today.map((t) => `${t.book}:${t.chapter}`));

  return (
    <>
      <Card>
        <View style={styles.between}>
          <AppText variant="ui-title" accessibilityRole="header">
            {plan.title} 통독
          </AppText>
          <AppText variant="ui-title" tone="primary">
            {percent}%
          </AppText>
        </View>
        <ProgressBar value={progress.done / progress.total} accessibilityLabel="통독 진행" height={8} />
        <AppText variant="ui-caption" tone="ink-muted">
          전체 {progress.total.toLocaleString('ko-KR')}장 가운데 {progress.done.toLocaleString('ko-KR')}장 ·{' '}
          {!lastRead ? '아직 읽은 장이 없어요' : progress.next === 1 ? `${chapterTitle(first)}을 읽었어요` : `${chapterTitle(first)}부터 ${chapterTitle(lastRead)}까지 읽었어요`}
        </AppText>
      </Card>

      <Card>
        <AppText variant="ui-title" accessibilityRole="header">
          오늘 읽을 말씀
        </AppText>
        {progress.todayAll.length === 0 ? (
          <AppText>{plan.title} 통독을 끝까지 읽었어요. 새 계획을 골라 다시 시작할 수 있어요.</AppText>
        ) : (
          <>
            {progress.todayAll.map((t) => {
              const done = !unread.has(`${t.book}:${t.chapter}`);
              return (
                <Pressable
                  key={`${t.book}:${t.chapter}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${chapterTitle(t)}, ${done ? '읽었어요' : '아직 안 읽었어요'}`}
                  onPress={() => openChapter(t.book, t.chapter, undefined, { from: '/plan' })}
                  style={({ pressed }) => [styles.check, { borderTopColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
                  <MaterialCommunityIcons name={done ? 'check-circle' : 'circle-outline'} size={24} color={done ? c.primary : c['line-strong']} />
                  <AppText variant="ui-button" tone={done ? 'ink-muted' : 'ink'} style={styles.grow}>
                    {chapterTitle(t)}
                  </AppText>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={c['ink-muted']} />
                </Pressable>
              );
            })}
            {progress.today.length > 0 ? (
              <BigButton block variant="primary" label="읽기 시작" onPress={() => openChapter(progress.today[0].book, progress.today[0].chapter, undefined, { from: '/plan' })} />
            ) : null}
          </>
        )}
      </Card>

      <BigButton block label="계획 바꾸기" onPress={onChange} />
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-2'], paddingBottom: spacing['space-8'] },
  plans: { gap: spacing['space-2'] },
  plan: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 72, paddingVertical: spacing['space-3'], paddingHorizontal: spacing['space-4'], borderWidth: 1.5, borderRadius: radius['radius-lg'] },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'] },
  bold: { fontWeight: '700' },
  grow: { flex: 1 },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  cell: { width: `${100 / 7}%`, alignItems: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: size['touch-primary'], borderTopWidth: 1 },
});

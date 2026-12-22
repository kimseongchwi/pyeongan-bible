/**
 * 통독과 습관(2안 ⑤). 오늘의 [이번 주]·[오늘의 통독]에서 연다.
 * - 이번 달: 읽은 날을 달력에 표시하고, 며칠째 이어 읽는지 보여 준다. 계획이 없어도 보인다.
 * - 매일 알림: 켜면 고른 시각에 날마다 알림이 온다(features/reminder).
 * - 계획이 없거나 [바꾸기]를 누르면 통독 계획 만들기(2안 ⑯, 2026-12-22): 범위(성경 전체·구약·신약)를 고르고,
 *   하루 분량(1~5장)이나 기간(30·90·180·365일) 가운데 하나를 정한다. 나머지는 계산해서 며칠 걸리고 언제 끝나는지 보여 준다.
 * - 계획이 있으면: 며칠째·읽은 만큼·남은 날, 끝나는 날짜, 오늘 읽을 장 목록(읽은 장에 ✓, 누르면 그 장을 연다).
 * - 하루 못 읽어도 밀린 분량이 쌓이지 않는다. 계획을 시작한 뒤 연 장을 읽은 것으로 센다.
 * - 계획 바꾸기·그만하기는 확인 창 없이 하고 10초 동안 [되돌리기].
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserDb } from '@/data/DataProvider';
import { chaptersReadSince, endPlan, markChapterDone, unmarkChapterDone, getPlan, listReadDays, restorePlan, startPlan, type ActivePlan } from '@/data/user/records';
import { chapterTitle } from '@/lib/chapterNav';
import { goBack, openChapter } from '@/features/reader/routes';
import { ReminderCard } from '@/features/reminder/ReminderCard';
import {
  customPlanId,
  dateAfter,
  daysForPace,
  daysLeft,
  PACE_CHOICES,
  paceText,
  PERIOD_CHOICES,
  planChapters,
  planInfo,
  planProgress,
  PLANS,
  type PlanInfo,
  type PlanProgress,
} from '@/lib/readingPlan';
import { monthCells, monthDayKey, streakDays, WEEKDAYS } from '@/lib/streak';
import { AppText } from '@/ui/AppText';
import { BigButton } from '@/ui/BigButton';
import { Card } from '@/ui/Card';
import { ProgressBar } from '@/ui/ProgressBar';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, size, spacing } from '@/ui/tokens';
import { GroupLabel } from '@/ui/ListGroup';
import { UndoSnackbar } from '@/ui/UndoSnackbar';
import { useTheme } from '@/ui/useTheme';
import { Icon } from '@/ui/Icon';

type Mode = 'pace' | 'period';
/** 계획 만들기에서 고르는 중인 값(아직 시작 전) */
type Draft = { scope: string; mode: Mode; perDay: number; period: number };
const periodLabel = (days: number) => (days === 365 ? '1년' : `${days}일`);

type State = { active: ActivePlan | null; plan: PlanInfo | null; progress: PlanProgress | null; days: Set<string> };

export default function Plan() {
  const { c } = useTheme();
  const user = useUserDb();
  const [state, setState] = useState<State | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [undo, setUndo] = useState<{ key: number; message: string; previous: ActivePlan | null } | null>(null);

  const load = useCallback(async () => {
    const active = await getPlan(user);
    const plan = active ? (planInfo(active.plan) ?? null) : null;
    const progress = active && plan ? planProgress(plan, await chaptersReadSince(user, active.startedAt)) : null;
    setState({ active, plan, progress, days: await listReadDays(user) });
  }, [user]);

  /** 오늘 읽을 말씀의 동그라미: 읽음을 직접 표시하거나 푼다. */
  const toggleDone = async (at: { book: number; chapter: number }, done: boolean) => {
    if (done) await markChapterDone(user, at.book, at.chapter);
    else await unmarkChapterDone(user, at.book, at.chapter);
    await load();
  };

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
    setDraft(null);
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
  // 처음 값: 하고 있는 계획의 범위와 기간, 없으면 성경 전체를 하루 3장씩
  const d: Draft = draft ?? {
    scope: state.plan?.id.split('@')[0] ?? PLANS[0].id,
    mode: state.plan ? 'period' : 'pace',
    perDay: 3,
    period: state.plan?.days ?? 365,
  };
  const scope = PLANS.find((p) => p.id === d.scope) ?? PLANS[0];
  const days = d.mode === 'pace' ? daysForPace(scope, d.perDay) : d.period;
  const chosen = customPlanId(scope.id, days);
  const chosenInfo = planInfo(chosen) ?? scope;
  const same = state.plan !== null && state.plan.id.split('@')[0] === scope.id && state.plan.days === days;

  const back = () => (choosing && state.active ? setChoosing(false) : goBack('/'));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title={choosing && state.active ? '통독 계획 바꾸기' : '통독과 습관'} onBack={back} />
      <ScrollView contentContainerStyle={styles.page}>
        {choosing && state.active ? null : <Month days={state.days} />}
        {choosing && state.active ? null : <ReminderCard />}
        {showChooser ? (
          <>
            <AppText variant="ui-title" accessibilityRole="header">
              통독 계획 만들기
            </AppText>
            <GroupLabel>어디를 읽을까요?</GroupLabel>
            <View accessibilityRole="radiogroup" accessibilityLabel="읽을 범위" style={styles.row}>
              {PLANS.map((p) => {
                const on = scope.id === p.id;
                const count = planChapters(p).length.toLocaleString('ko-KR');
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="radio"
                    accessibilityLabel={`${p.title}, ${p.description}, ${count}장`}
                    accessibilityState={{ selected: on, checked: on }}
                    onPress={() => setDraft({ ...d, scope: p.id })}
                    style={({ pressed }) => [styles.scope, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c['primary-soft'] : c.surface, opacity: pressed ? 0.8 : 1 }]}>
                    <AppText variant="ui-button" tone={on ? 'focus' : 'ink'} style={styles.bold}>
                      {p.title}
                    </AppText>
                    <AppText variant="ui-caption" tone="ink-muted">
                      {count}장
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <GroupLabel>얼마나 읽을까요?</GroupLabel>
            <View accessibilityRole="tablist" style={[styles.modes, { backgroundColor: c.sepia }]}>
              {(['pace', 'period'] as const).map((m) => {
                const on = d.mode === m;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="tab"
                    accessibilityLabel={m === 'pace' ? '하루 분량으로 정하기' : '기간으로 정하기'}
                    accessibilityState={{ selected: on }}
                    onPress={() => setDraft({ ...d, mode: m })}
                    style={[styles.mode, on ? { backgroundColor: c.surface } : null]}>
                    <AppText variant="ui-caption" tone={on ? 'ink' : 'ink-muted'} style={styles.bold}>
                      {m === 'pace' ? '하루 분량으로' : '기간으로'}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel={d.mode === 'pace' ? '하루에 읽을 장 수' : '읽을 기간'} style={styles.choices}>
              {(d.mode === 'pace' ? PACE_CHOICES : PERIOD_CHOICES).map((n) => {
                const on = d.mode === 'pace' ? d.perDay === n : d.period === n;
                const label = d.mode === 'pace' ? `${n}장` : periodLabel(n);
                return (
                  <Pressable
                    key={n}
                    accessibilityRole="radio"
                    accessibilityLabel={d.mode === 'pace' ? `하루 ${n}장` : label}
                    accessibilityState={{ selected: on, checked: on }}
                    onPress={() => setDraft(d.mode === 'pace' ? { ...d, perDay: n } : { ...d, period: n })}
                    style={({ pressed }) => [styles.choice, { backgroundColor: on ? c.ink : c.surface, borderColor: on ? c.ink : c.line, opacity: pressed ? 0.8 : 1 }]}>
                    <AppText variant="ui-caption" style={[styles.bold, { color: on ? c.paper : c.ink }]}>
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <Card>
              <View style={styles.between}>
                <AppText variant="ui-title">
                  {scope.title} · {paceText(chosenInfo)}
                </AppText>
                <AppText variant="ui-button" tone="focus" style={styles.bold}>
                  {days.toLocaleString('ko-KR')}일
                </AppText>
              </View>
              <View style={styles.finish}>
                <Icon name="calendar" size={18} color={c['ink-muted']} />
                <AppText variant="ui-caption" tone="ink-muted" style={styles.grow}>
                  오늘 시작하면 {dateAfter(new Date(), days - 1)}에 끝나요
                </AppText>
              </View>
              <AppText variant="ui-caption" tone="ink-muted">
                하루 못 읽어도 밀린 분량은 쌓이지 않아요. 끝나는 날만 그만큼 늦어져요.
              </AppText>
            </Card>
            <BigButton block variant="primary" label={same ? '지금 하고 있는 계획이에요' : '이 계획으로 시작'} disabled={same} onPress={() => void choose(chosen)} />
            {state.active ? <BigButton block label="통독 그만하기" onPress={() => void stop()} /> : null}
          </>
        ) : (
          <Status plan={state.plan!} progress={state.progress!} startedAt={state.active!.startedAt} onChange={() => setChoosing(true)} onToggle={(at, done) => void toggleDone(at, done)} />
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

type Toggle = (at: { book: number; chapter: number }, done: boolean) => void;

function Status({ plan, progress, startedAt, onChange, onToggle }: { plan: PlanInfo; progress: PlanProgress; startedAt: string; onChange: () => void; onToggle: Toggle }) {
  const { c } = useTheme();
  const percent = Math.floor((progress.done / progress.total) * 100);
  const chapters = planChapters(plan);
  const first = chapters[0];
  const lastRead = progress.next > 0 ? chapters[progress.next - 1] : null;
  const unread = new Set(progress.today.map((t) => `${t.book}:${t.chapter}`));
  const today = new Date();
  const dayNumber = Math.max(1, Math.floor((today.getTime() - new Date(startedAt).getTime()) / 86_400_000) + 1);
  const left = daysLeft(plan, progress);
  const count = (n: number) => n.toLocaleString('ko-KR');

  return (
    <>
      <Card>
        <View style={styles.between}>
          <View style={styles.grow}>
            <AppText variant="ui-title" accessibilityRole="header">
              {plan.title} 통독
            </AppText>
            <AppText variant="ui-caption" tone="ink-muted">
              {paceText(plan)} · {count(plan.days)}일
            </AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="계획 바꾸기" onPress={onChange} hitSlop={6} style={({ pressed }) => [styles.change, { backgroundColor: c.sepia, opacity: pressed ? 0.7 : 1 }]}>
            <AppText variant="ui-caption" style={styles.bold}>
              바꾸기
            </AppText>
          </Pressable>
        </View>
        <View style={styles.row}>
          <Stat value={`${count(dayNumber)}일째`} label="시작한 지" />
          <Stat value={`${percent}%`} label={`${count(progress.done)} / ${count(progress.total)}장`} />
          <Stat value={left > 0 ? `${count(left)}일` : '끝'} label="남은 날" />
        </View>
        <ProgressBar value={progress.done / progress.total} accessibilityLabel="통독 진행" height={8} />
        <AppText variant="ui-caption" tone="ink-muted">
          {left > 0 ? `이 속도면 ${dateAfter(today, left - 1)}에 끝나요` : '끝까지 다 읽었어요'}
          {lastRead ? ` · ${progress.next === 1 ? chapterTitle(first) : `${chapterTitle(lastRead)}까지`} 읽었어요` : ''}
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
                <View key={`${t.book}:${t.chapter}`} style={[styles.check, { borderTopColor: c.line }]}>
                  {/* 동그라미: 읽음을 직접 표시하거나 푼다. 장 끝까지 읽거나 들으면 저절로 표시된다. */}
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    accessibilityLabel={`${chapterTitle(t)} 읽음 표시`}
                    accessibilityHint={done ? '누르면 읽음 표시를 풀어요' : '누르면 읽은 것으로 표시해요'}
                    onPress={() => onToggle(t, !done)}
                    hitSlop={4}
                    style={({ pressed }) => [styles.tick, { opacity: pressed ? 0.6 : 1 }]}>
                    <Icon name={done ? 'check-circle' : 'circle'} size={24} color={done ? c.primary : c['line-strong']} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${chapterTitle(t)} 읽기, ${done ? '읽었어요' : '아직 안 읽었어요'}`}
                    onPress={() => openChapter(t.book, t.chapter, undefined, { from: '/plan' })}
                    style={({ pressed }) => [styles.checkOpen, { opacity: pressed ? 0.6 : 1 }]}>
                    <AppText variant="ui-button" tone={done ? 'ink-muted' : 'ink'} style={styles.grow}>
                      {chapterTitle(t)}
                    </AppText>
                    <Icon name="chevron-right" size={22} color={c['ink-muted']} />
                  </Pressable>
                </View>
              );
            })}
            {progress.today.length > 0 ? (
              <BigButton block variant="primary" label="읽기 시작" onPress={() => openChapter(progress.today[0].book, progress.today[0].chapter, undefined, { from: '/plan' })} />
            ) : null}
          </>
        )}
      </Card>

    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`${label} ${value}`} style={[styles.stat, { backgroundColor: c.paper }]}>
      <AppText variant="ui-button" style={styles.bold}>
        {value}
      </AppText>
      <AppText variant="ui-caption" tone="ink-muted" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], padding: spacing.gutter, paddingTop: spacing['space-2'], paddingBottom: spacing['space-8'] },
  row: { flexDirection: 'row', gap: spacing['space-2'] },
  scope: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 14, paddingHorizontal: 4, borderWidth: 1.5, borderRadius: radius['radius-md'] },
  modes: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 24 },
  mode: { flex: 1, minHeight: size['touch-min'] - 4, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  choices: { flexDirection: 'row', gap: 6 },
  choice: { flex: 1, minHeight: size['touch-min'], alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: size['touch-min'] / 2 },
  finish: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'] },
  change: { minHeight: 36, paddingHorizontal: spacing['space-3'], alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  stat: { flex: 1, alignItems: 'center', gap: 1, paddingVertical: 10, paddingHorizontal: 4, borderRadius: radius['radius-md'] },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'] },
  bold: { fontWeight: '700' },
  grow: { flex: 1 },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  cell: { width: `${100 / 7}%`, alignItems: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', minHeight: size['touch-primary'], borderTopWidth: 1 },
  tick: { width: 44, minHeight: size['touch-primary'], alignItems: 'flex-start', justifyContent: 'center' },
  checkOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: size['touch-primary'] },
});

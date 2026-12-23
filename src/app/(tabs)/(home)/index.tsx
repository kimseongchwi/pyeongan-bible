/**
 * 홈(2안 ①, 2026-12-22에 '오늘'에서 이름을 바꿈): 이어 읽기를 크게(파란 카드), 이번 주 읽은 날과 오늘의 통독은 반 칸씩, 그 아래 오늘의 말씀.
 * 그 아래 최근 기록: 가장 최근에 남긴 묵상 노트·형광펜·메모·책갈피 3개(2026-12-22, 노트는 2026-12-23). 누르면 그 절(메모는 메모 화면, 노트는 노트 화면), [모두 보기]는 기록 탭.
 * 이번 주 카드에는 이번 주에 읽은 날 수와 장 수, 통독 카드에는 전체 진행(%)과 며칠째인지도 쓴다.
 * 이어 읽기 카드의 [듣기]는 읽던 절부터 소리로 읽는다(본문을 열면서 시작). 성경·기록·더보기는 아래 탭 바로 간다.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { findVerse, getChapter } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { addBookmark, chaptersReadSince, getLastPosition, getPlan, listBookmarks, listHighlights, listJournal, listNotes, listReadDays, removeBookmark, type HighlightColor } from '@/data/user/records';
import { openChapter } from '@/features/reader/routes';
import { readTitle } from '@/lib/chapterNav';
import { dailyVerse } from '@/lib/dailyVerse';
import { planInfo, planProgress, portionTitle } from '@/lib/readingPlan';
import { relativeDay } from '@/lib/relativeTime';
import { streakDays, todayTitle, weekOf, type WeekDay } from '@/lib/streak';
import { shareText, verseRef } from '@/lib/verseText';
import { fromVkey } from '@/lib/vkey';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { ProgressBar } from '@/ui/ProgressBar';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';
import { WeekDots } from '@/ui/WeekDots';
import { Icon, type IconName } from '@/ui/Icon';

type Last = { book: number; chapter: number; verse: number; verses: number };
type TodayPlan = { title: string; portion: string; done: number; total: number; /** 계획 전체에서 읽은 만큼(%) */ percent: number; /** 시작한 지 며칠째 */ day: number };
type RecordKind = 'journal' | 'highlight' | 'note' | 'bookmark';
type RecentRecord = { kind: RecordKind; id: number; vkey: number; where: string; text: string; at: string; color?: HighlightColor; note?: string; title?: string };
const KIND_NAMES: Record<RecordKind, string> = { journal: '노트', highlight: '형광펜', note: '메모', bookmark: '책갈피' };
const KIND_ICONS: Record<RecordKind, IconName> = { journal: 'edit', highlight: 'edit-3', note: 'file-text', bookmark: 'bookmark' };
const RECENT_COUNT = 3;
type Daily = { vkey: number; where: string; text: string; shareText: string; bookmarkId: number | null };

export default function Today() {
  const { c } = useTheme();
  const bible = useBibleDb();
  const user = useUserDb();
  const [now, setNow] = useState(() => new Date());
  const [last, setLast] = useState<Last | null | undefined>(undefined);
  const [week, setWeek] = useState<WeekDay[]>(() => weekOf(new Set(), new Date()));
  const [streak, setStreak] = useState(0);
  /** 통독: 계획이 없으면 null */
  const [todayPlan, setTodayPlan] = useState<TodayPlan | null>(null);
  const [daily, setDaily] = useState<Daily | null>(null);
  /** 이번 주에 연 장 수 */
  const [weekChapters, setWeekChapters] = useState(0);
  const [recent, setRecent] = useState<RecentRecord[] | null>(null);

  // 본문을 읽고 돌아올 때마다, 오늘의 말씀을 저장하거나 뺄 때마다 새로 고친다.
  const load = useCallback(
    async () => {
      {
        const today = new Date();
        setNow(today);

        const p = await getLastPosition(user);
        if (!p) setLast(null);
        else {
          const at = fromVkey(p.vkey);
          const rows = await getChapter(bible, at.book, at.chapter);
          const end = rows.length > 0 ? Number(rows[rows.length - 1].label.split('-').pop()) : at.verse;
          setLast({ ...at, verses: Math.max(end, at.verse) });
        }

        const days = await listReadDays(user);
        const thisWeek = weekOf(days, today);
        setWeek(thisWeek);
        // 이번 주 첫날(기기 날짜) 0시부터 연 장 수
        const [y, m, d] = thisWeek[0].key.split('-').map(Number);
        setWeekChapters((await chaptersReadSince(user, new Date(y, m - 1, d).toISOString())).size);
        setStreak(streakDays(days, today));

        const active = await getPlan(user);
        const plan = active ? planInfo(active.plan) : undefined;
        if (!active || !plan) setTodayPlan(null);
        else {
          const progress = planProgress(plan, await chaptersReadSince(user, active.startedAt));
          setTodayPlan({
            title: plan.title,
            portion: portionTitle(progress.todayAll),
            done: progress.todayAll.length - progress.today.length,
            total: progress.todayAll.length,
            percent: progress.total > 0 ? Math.floor((progress.done / progress.total) * 100) : 0,
            day: Math.max(1, Math.floor((today.getTime() - new Date(active.startedAt).getTime()) / 86_400_000) + 1),
          });
        }

        const [marks, hls, notes, journal] = await Promise.all([listBookmarks(user), listHighlights(user), listNotes(user), listJournal(user)]);
        const newest: Omit<RecentRecord, 'where' | 'text'>[] = [
          ...journal.map((j) => ({ kind: 'journal' as const, id: j.id, vkey: 0, at: j.updatedAt, title: j.title.trim(), note: j.body.trim() })),
          ...hls.map((h) => ({ kind: 'highlight' as const, id: h.id, vkey: h.vkey, at: h.createdAt, color: h.color })),
          ...notes.map((n) => ({ kind: 'note' as const, id: n.id, vkey: n.vkey, at: n.updatedAt, note: n.body })),
          ...marks.map((b) => ({ kind: 'bookmark' as const, id: b.id, vkey: b.vkey, at: b.createdAt })),
        ]
          .sort((a, b) => (a.at < b.at ? 1 : -1))
          .slice(0, RECENT_COUNT);
        setRecent(
          await Promise.all(
            newest.map(async (r) => {
              if (r.kind === 'journal') return { ...r, where: r.title || '묵상 노트', text: '' };
              const at = fromVkey(r.vkey);
              const verse = await findVerse(bible, at);
              return { ...r, where: verseRef(at.book, at.chapter, verse?.label ?? String(at.verse)), text: verse?.text ?? '' };
            }),
          ),
        );

        const ref = dailyVerse(today);
        const row = await findVerse(bible, ref);
        if (!row) setDaily(null);
        else {
          const mark = marks.find((b) => b.vkey === row.vkey);
          setDaily({
            vkey: row.vkey,
            where: verseRef(ref.book, ref.chapter, row.label),
            text: row.text,
            shareText: shareText(ref.book, ref.chapter, row.label, row.text),
            bookmarkId: mark?.id ?? null,
          });
        }
      }
    },
    [bible, user],
  );
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const toggleSaved = async () => {
    if (!daily) return;
    if (daily.bookmarkId !== null) {
      await removeBookmark(user, daily.bookmarkId);
    } else {
      await addBookmark(user, daily.vkey);
    }
    // 저장 표시와 최근 기록을 함께 새로 읽는다.
    await load();
  };

  const openDaily = () => {
    if (!daily) return;
    const at = fromVkey(daily.vkey);
    openChapter(at.book, at.chapter, at.verse, { from: '/' });
  };

  const openRecord = (r: RecentRecord) => {
    if (r.kind === 'journal') return router.push({ pathname: '/note/[id]', params: { id: String(r.id) } });
    if (r.kind === 'note') return router.push({ pathname: '/memo/[vkey]', params: { vkey: String(r.vkey), from: '/' } });
    const at = fromVkey(r.vkey);
    openChapter(at.book, at.chapter, at.verse, { from: '/' });
  };

  const weekDays = week.filter((d) => d.read).length;
  const weekText = weekDays > 0 ? `이번 주 ${weekDays}일 · ${weekChapters}장 읽음` : null;
  const streakText = streak > 0 ? `${streak}일째 이어 읽는 중` : '오늘 한 장 읽어 볼까요?';
  const planDone = todayPlan ? todayPlan.done : 0;
  const planTotal = todayPlan ? todayPlan.total : 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="홈" caption={todayTitle(now)} />
      <ScrollView contentContainerStyle={styles.page}>
        {/* 이어 읽기: 이 화면의 주인공. 파란 바탕에 큰 글자, 버튼 하나. */}
        {last === undefined ? null : (
          <View style={[styles.hero, { backgroundColor: c.primary }]}>
            <View style={styles.heroText}>
              <AppText variant="ui-caption" tone="on-primary" style={styles.heroSub}>
                {last ? '이어 읽기' : '처음 오셨나요?'}
              </AppText>
              <AppText variant="ui-headline" tone="on-primary" accessibilityRole="header" style={styles.heroTitle}>
                {last ? readTitle(last) : '어디부터 읽을까요?'}
              </AppText>
              {last ? null : (
                <AppText tone="on-primary" style={styles.heroSub}>
                  다른 책은 아래 [성경]에서 골라요.
                </AppText>
              )}
            </View>
            {last ? (
              <View style={styles.progress}>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel="이 장에서 읽은 만큼"
                  accessibilityValue={{ min: 0, max: 100, now: Math.round((last.verse / last.verses) * 100) }}
                  style={styles.heroTrack}>
                  <View style={[styles.heroTrackBack, { backgroundColor: c['on-primary'] }]} />
                  <View style={{ width: `${Math.round((last.verse / last.verses) * 100)}%`, height: '100%', backgroundColor: c['on-primary'] }} />
                </View>
                <AppText variant="ui-caption" tone="on-primary" style={styles.heroSub}>
                  {last.verses}절 가운데 {last.verse}절
                </AppText>
              </View>
            ) : null}
            <View style={styles.heroActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={last ? '계속 읽기' : '창세기 1장부터 읽기'}
              onPress={() => (last ? openChapter(last.book, last.chapter, last.verse, { from: '/' }) : openChapter(1, 1, undefined, { from: '/' }))}
              style={({ pressed }) => [styles.heroButton, styles.heroMain, { backgroundColor: c['on-primary'], opacity: pressed ? 0.85 : 1 }]}>
              <AppText variant="ui-button" tone="primary" style={styles.bold}>
                {last ? '계속 읽기' : '창세기 1장부터 읽기'}
              </AppText>
              <Icon name="arrow-right" size={20} color={c.primary} />
            </Pressable>
            {/* 읽던 절부터 소리로 듣는다. 본문이 열리면서 바로 읽기 시작한다. */}
            {last ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`이어 듣기, ${readTitle(last)}부터 읽어 줘요`}
                onPress={() => openChapter(last.book, last.chapter, last.verse, { from: '/', listen: true })}
                style={({ pressed }) => [styles.heroButton, styles.heroListen, { borderColor: c['on-primary'], opacity: pressed ? 0.7 : 1 }]}>
                <Icon name="headphones" size={20} color={c['on-primary']} />
                <AppText variant="ui-button" tone="on-primary" style={styles.bold}>
                  듣기
                </AppText>
              </Pressable>
            ) : null}
            </View>
          </View>
        )}

        {/* 이번 주와 오늘의 통독: 반 칸씩. 누르면 통독과 습관을 연다. */}
        <View style={styles.pair}>
          <Card onPress={() => router.push('/plan')} accessibilityLabel={`이번 주 읽은 날. ${streakText}. ${weekText ?? ''} 누르면 통독과 습관을 엽니다.`} style={styles.half}>
            <View>
              <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
                이번 주
              </AppText>
              <AppText variant="ui-button" style={styles.bold}>
                {streakText}
              </AppText>
              {weekText ? (
                <AppText variant="ui-caption" tone="ink-muted">
                  {weekText}
                </AppText>
              ) : null}
            </View>
            <WeekDots days={week} small />
          </Card>
          <Card
            onPress={() => router.push('/plan')}
            accessibilityLabel={todayPlan ? `오늘의 통독, ${todayPlan.portion || '다 읽었어요'}, ${todayPlan.title}, 전체 ${todayPlan.percent}퍼센트, ${todayPlan.day}일째` : '통독 시작하기, 계획을 골라 시작해요'}
            style={styles.half}>
            <View>
              <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
                {todayPlan ? '오늘의 통독' : '성경 통독'}
              </AppText>
              <AppText variant="ui-button" style={styles.bold}>
                {todayPlan ? todayPlan.portion || '끝까지 다 읽었어요' : '계획 고르기'}
              </AppText>
              {todayPlan ? (
                <AppText variant="ui-caption" tone="ink-muted">
                  전체 {todayPlan.percent}% · {todayPlan.day}일째
                </AppText>
              ) : null}
            </View>
            {todayPlan && planTotal > 0 ? (
              <View style={styles.planProgress}>
                <View style={styles.grow}>
                  <ProgressBar value={planDone / planTotal} accessibilityLabel="오늘 읽을 장 가운데 읽은 만큼" />
                </View>
                <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
                  {planDone}/{planTotal}
                </AppText>
              </View>
            ) : (
              <AppText variant="ui-caption" tone="ink-muted">
                {todayPlan ? todayPlan.title : '성경 전체 · 구약 · 신약'}
              </AppText>
            )}
          </Card>
        </View>

        {daily ? (
          <Card>
            <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
              오늘의 말씀
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={`${daily.text} ${daily.where}. 누르면 이 절을 엽니다.`} onPress={openDaily}>
              <AppText variant="read">{daily.text}</AppText>
            </Pressable>
            <View style={styles.between}>
              <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                {daily.where}
              </AppText>
              <View style={styles.actions}>
                <SmallAction
                  icon={daily.bookmarkId !== null ? 'check' : 'bookmark'}
                  label={daily.bookmarkId !== null ? '저장됨' : '저장'}
                  accessibilityLabel={daily.bookmarkId !== null ? '저장됨, 누르면 책갈피에서 빼요' : '책갈피에 저장'}
                  active={daily.bookmarkId !== null}
                  onPress={() => void toggleSaved()}
                />
                <SmallAction icon="share-2" label="공유" onPress={() => void Share.share({ message: daily.shareText })} />
              </View>
            </View>
          </Card>
        ) : null}

        {/* 최근 기록: 가장 최근에 남긴 형광펜·메모·책갈피. 없으면 남기는 법을 한 줄로 알린다. */}
        {recent ? (
          <Card style={styles.recent}>
            <View style={styles.between}>
              <AppText variant="ui-caption" tone="ink-muted" style={styles.bold}>
                최근 기록
              </AppText>
              {recent.length > 0 ? (
                <Pressable accessibilityRole="button" accessibilityLabel="기록 모두 보기" onPress={() => router.navigate('/me')} hitSlop={8} style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}>
                  <AppText variant="ui-caption" tone="focus" style={styles.bold}>
                    모두 보기
                  </AppText>
                  <Icon name="chevron-right" size={16} color={c.focus} />
                </Pressable>
              ) : null}
            </View>
            {recent.length === 0 ? (
              <AppText tone="ink-muted" style={styles.recentEmpty}>
                본문에서 절을 누르면 형광펜·메모·책갈피를 남길 수 있어요. 묵상 노트는 [기록]에서 써요.
              </AppText>
            ) : (
              recent.map((r, i) => (
                <Pressable
                  key={`${r.kind}:${r.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${KIND_NAMES[r.kind]}, ${r.where}, ${relativeDay(r.at)}. ${r.note ?? r.text}`}
                  accessibilityHint={r.kind === 'journal' ? '누르면 노트를 열어요' : r.kind === 'note' ? '누르면 메모를 열어요' : '누르면 그 절을 열어요'}
                  onPress={() => openRecord(r)}
                  style={({ pressed }) => [styles.record, i > 0 ? { borderTopWidth: 1, borderTopColor: c.line } : null, { opacity: pressed ? 0.7 : 1 }]}>
                  <View style={[styles.recordIcon, { backgroundColor: r.kind === 'highlight' ? c[`hl-${r.color ?? 'yellow'}`] : r.kind === 'note' || r.kind === 'journal' ? c['primary-soft'] : c.sepia }]}>
                    <Icon name={KIND_ICONS[r.kind]} size={18} color={r.kind === 'note' || r.kind === 'journal' ? c.focus : c.ink} />
                  </View>
                  <View style={styles.grow}>
                    <View style={styles.between}>
                      <AppText style={styles.bold}>{r.where}</AppText>
                      <AppText variant="ui-caption" tone="ink-muted">
                        {KIND_NAMES[r.kind]} · {relativeDay(r.at)}
                      </AppText>
                    </View>
                    <AppText variant="ui-caption" tone="ink-muted" numberOfLines={2} style={styles.recordText}>
                      {r.kind === 'highlight' ? <Text style={{ backgroundColor: c[`hl-${r.color ?? 'yellow'}`], color: c.ink }}>{r.text}</Text> : r.kind === 'note' || r.kind === 'journal' ? r.note : r.text}
                    </AppText>
                  </View>
                </Pressable>
              ))
            )}
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SmallAction({ icon, label, onPress, active = false, accessibilityLabel }: { icon: IconName; label: string; onPress: () => void; active?: boolean; accessibilityLabel?: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.small, { backgroundColor: active ? c['primary-soft'] : c.sepia, opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} size={18} color={active ? c.focus : c.ink} />
      <AppText variant="ui-caption" tone={active ? 'focus' : 'ink'} style={styles.bold}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'], paddingHorizontal: spacing.gutter, paddingTop: spacing['space-1'], paddingBottom: spacing['space-8'] },
  bold: { fontWeight: '700' },
  recent: { gap: 0, paddingBottom: spacing['space-1'] },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  recentEmpty: { paddingTop: spacing['space-2'], paddingBottom: spacing['space-3'] },
  record: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing['space-3'], minHeight: 56, paddingVertical: spacing['space-3'] },
  recordIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  recordText: { fontSize: 14, lineHeight: 21, marginTop: 2 },
  hero: { gap: spacing['space-4'] + 2, padding: spacing.gutter, paddingTop: spacing.gutter + 2, borderRadius: spacing['space-6'] },
  heroText: { gap: 6 },
  heroSub: { opacity: 0.85, fontWeight: '600' },
  heroTitle: { fontSize: 28, lineHeight: 36 },
  heroTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  heroTrackBack: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.3 },
  heroActions: { flexDirection: 'row', gap: spacing['space-2'] },
  heroMain: { flex: 1 },
  heroListen: { paddingHorizontal: spacing['space-4'] + 2, borderWidth: 1.5 },
  heroButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52, borderRadius: radius['radius-pill'] },
  progress: { gap: spacing['space-2'] },
  pair: { flexDirection: 'row', gap: spacing['space-3'] },
  half: { flex: 1, justifyContent: 'space-between', minHeight: 124, padding: spacing['space-4'] },
  planProgress: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'] },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'] },
  grow: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing['space-2'] },
  small: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: spacing['space-3'] + 2, borderRadius: 22 },
});

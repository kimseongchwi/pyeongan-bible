/**
 * 듣기(2안 ④). 바탕색 설정을 따른다(2026-12-16: 늘 어둡던 것을 바꿈).
 * - 지금 읽는 절을 크게, 다음 절을 흐리게 보여 준다. 이 장의 몇 절째인지 막대로 보여 준다.
 * - [앞 절] [듣기 / 멈추기] [다음 절]. Android 음성에는 일시정지가 없어 [멈추기]이고, 다시 누르면 보이는 절의 처음부터 읽는다.
 * - 듣지 않을 때는 마지막으로 읽던 절(없으면 창세기 1장 1절)에서 시작한다.
 * - 빠르기는 여기서 0.1 단위로 바꾼다(듣는 중이면 지금 절부터 바뀐 빠르기로 다시 읽는다). 목소리는 설정 > 목소리에서 고른다.
 * - 잠들기 전 끄기: 15·30·60분 가운데 고르면 그 시간 뒤에 멈춘다. 이번 듣기에만 쓰고, 멈추면 꺼진다.
 * - 듣기는 다른 화면으로 가도, 화면이 꺼져도 이어진다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getChapter, type VerseRow } from '@/data/bible/queries';
import { useBibleDb, useUserDb } from '@/data/DataProvider';
import { getLastPosition } from '@/data/user/records';
import { setSleepTimer, startListening, stopListening } from '@/features/audio/speech';
import { openChapter } from '@/features/reader/routes';
import { chapterTitle, nextChapter, prevChapter } from '@/lib/chapterNav';
import { formatRate, MAX_RATE, MIN_RATE, stepRate } from '@/lib/speechRate';
import { fromVkey, toVkey } from '@/lib/vkey';
import { useDisplaySettings } from '@/stores/displaySettings';
import { useListening } from '@/stores/listening';
import { SERIF_FONT } from '@/ui/AppText';
import { colors, radius, size, spacing, type ColorScheme } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

type Palette = (typeof colors)[ColorScheme];
const FIRST = toVkey({ book: 1, chapter: 1, verse: 1 });
const SLEEP_CHOICES: { value: number | null; label: string }[] = [
  { value: null, label: '끄기' },
  { value: 15, label: '15분' },
  { value: 30, label: '30분' },
  { value: 60, label: '60분' },
];

export default function Listen() {
  const { c: d } = useTheme();
  const styles = makeStyles(d);
  const bible = useBibleDb();
  const user = useUserDb();
  const playing = useListening((s) => s.playing);
  const readingKey = useListening((s) => s.vkey);
  const sleepMinutes = useListening((s) => s.sleepMinutes);
  const rate = useDisplaySettings((s) => s.speechRate);
  const setRate = useDisplaySettings((s) => s.setSpeechRate);
  const serif = useDisplaySettings((s) => s.readFont) === 'serif';
  /** 듣지 않을 때 보여 줄 절 */
  const [cursor, setCursor] = useState<number | null>(null);
  const [chapter, setChapter] = useState<{ key: number; rows: VerseRow[] } | null>(null);

  const current = (playing ? readingKey : null) ?? cursor ?? FIRST;
  const chapterKey = Math.floor(current / 1_000);

  // 듣지 않는 채로 이 탭에 오면 마지막으로 읽던 절에서 시작한다.
  useFocusEffect(
    useCallback(() => {
      if (useListening.getState().playing) return;
      void getLastPosition(user).then((p) => setCursor(p?.vkey ?? FIRST));
    }, [user]),
  );

  useEffect(() => {
    let alive = true;
    const at = fromVkey(chapterKey * 1_000 + 1);
    void getChapter(bible, at.book, at.chapter).then((rows) => {
      if (alive) setChapter({ key: chapterKey, rows: rows.filter((r) => !r.omitted) });
    });
    return () => {
      alive = false;
    };
  }, [bible, chapterKey]);

  const rows = chapter?.key === chapterKey ? chapter.rows : [];
  const index = Math.max(
    0,
    rows.findIndex((r) => r.vkey === current),
  );
  const row = rows[index];
  const nextRow = rows[index + 1];
  const here = fromVkey(current);
  const ref = { book: here.book, chapter: here.chapter };

  /** 그 절로 옮긴다. 듣는 중이면 그 절부터 다시 읽는다. */
  const moveTo = (vkey: number) => {
    setCursor(vkey);
    if (playing) void startListening(bible, vkey);
  };

  const goPrev = async () => {
    if (index > 0) return moveTo(rows[index - 1].vkey);
    const before = prevChapter(ref);
    if (!before) return;
    const last = (await getChapter(bible, before.book, before.chapter)).filter((r) => !r.omitted).pop();
    if (last) moveTo(last.vkey);
  };

  const goNext = () => {
    if (nextRow) return moveTo(nextRow.vkey);
    const after = nextChapter(ref);
    if (after) moveTo(toVkey({ ...after, verse: 1 }));
  };

  const toggle = () => {
    if (playing) {
      setCursor(current);
      stopListening();
    } else void startListening(bible, current);
  };

  const changeRate = (direction: 1 | -1) => {
    setRate(stepRate(rate, direction));
    if (playing) void startListening(bible, current);
  };

  const atStart = index === 0 && !prevChapter(ref);
  const atEnd = !nextRow && !nextChapter(ref);
  const percent = rows.length > 0 ? Math.round(((index + 1) / rows.length) * 100) : 0;
  const scripture = serif ? { fontFamily: SERIF_FONT } : null;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.head}>
          <Text style={styles.caption}>{playing ? '듣는 중' : '듣기'}</Text>
          <Text accessibilityRole="header" style={styles.title}>
            {chapterTitle(ref)}
          </Text>
        </View>

        <View style={styles.verses}>
          <Text accessibilityLabel={row ? `${row.label}절. ${row.text}` : undefined} style={[styles.now, scripture]}>
            {row ? (
              <>
                <Text style={styles.number}>{row.label} </Text>
                {row.text}
              </>
            ) : (
              ' '
            )}
          </Text>
          {nextRow ? (
            <Text numberOfLines={3} accessibilityLabel={`다음 절. ${nextRow.text}`} style={[styles.next, scripture]}>
              {nextRow.text}
            </Text>
          ) : null}
        </View>

        <View style={styles.progressBox}>
          <View accessibilityRole="progressbar" accessibilityLabel="이 장에서 듣는 곳" accessibilityValue={{ min: 0, max: 100, now: percent }} style={styles.track}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <View style={styles.between}>
            <Text style={styles.caption}>{row ? `${row.label}절` : ''}</Text>
            <Text style={styles.caption}>{rows.length > 0 ? `${rows[rows.length - 1].label.split('-').pop()}절까지` : ''}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <Control icon="skip-previous" label="앞 절" disabled={atStart} onPress={() => void goPrev()} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? '멈추기' : '듣기, 보이는 절부터 읽어 줘요'}
            onPress={toggle}
            style={({ pressed }) => [styles.play, { opacity: pressed ? 0.8 : 1 }]}>
            <MaterialCommunityIcons name={playing ? 'stop' : 'play'} size={36} color={d['on-primary']} />
            <Text style={styles.playText}>{playing ? '멈추기' : '듣기'}</Text>
          </Pressable>
          <Control icon="skip-next" label="다음 절" disabled={atEnd} onPress={goNext} />
        </View>

        <View style={styles.panel}>
          <View style={styles.between}>
            <Text style={styles.rowLabel}>빠르기</Text>
            <View style={styles.rate}>
              <Step icon="minus" label="읽는 빠르기 느리게" disabled={rate <= MIN_RATE} onPress={() => changeRate(-1)} />
              <Text accessibilityLiveRegion="polite" accessibilityLabel={`읽는 빠르기 ${formatRate(rate)}`} style={styles.rateValue}>
                {formatRate(rate)}
              </Text>
              <Step icon="plus" label="읽는 빠르기 빠르게" disabled={rate >= MAX_RATE} onPress={() => changeRate(1)} />
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.sleep}>
            <Text style={styles.rowLabel}>잠들기 전 끄기</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="잠들기 전 끄기" style={styles.sleepRow}>
              {SLEEP_CHOICES.map((o) => {
                const on = o.value === sleepMinutes;
                return (
                  <Pressable
                    key={o.label}
                    accessibilityRole="radio"
                    accessibilityLabel={o.value === null ? '잠들기 전 끄기 안 함' : `${o.label} 뒤에 끄기`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setSleepTimer(o.value)}
                    style={({ pressed }) => [styles.sleepPill, { backgroundColor: on ? d.primary : d.sepia, opacity: pressed ? 0.7 : 1 }]}>
                    <Text style={[styles.sleepText, { color: on ? d['on-primary'] : d.ink }]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.divider} />
          <Link label="목소리 고르기" onPress={() => router.push('/voice')} />
          <View style={styles.divider} />
          <Link label="본문에서 이 절 보기" onPress={() => openChapter(here.book, here.chapter, here.verse, { from: '/listen' })} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

function Control({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  const { c: d } = useTheme();
  const styles = makeStyles(d);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.control, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <MaterialCommunityIcons name={icon} size={28} color={d.ink} />
      <Text style={styles.caption}>{label}</Text>
    </Pressable>
  );
}

function Step({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  const { c: d } = useTheme();
  const styles = makeStyles(d);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.step, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <MaterialCommunityIcons name={icon} size={20} color={d.ink} />
    </Pressable>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const { c: d } = useTheme();
  const styles = makeStyles(d);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.between, styles.link, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <MaterialCommunityIcons name="chevron-right" size={22} color={d['ink-muted']} />
    </Pressable>
  );
}

const makeStyles = (d: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: d.paper },
  page: { flexGrow: 1, gap: spacing['space-6'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  head: { gap: 2, paddingTop: spacing['space-2'] },
  caption: { fontSize: 13, lineHeight: 18, color: d['ink-muted'] },
  title: { fontSize: 26, lineHeight: 34, fontWeight: '700', color: d.ink },
  verses: { flexGrow: 1, justifyContent: 'center', gap: spacing['space-4'], minHeight: 200 },
  now: { fontSize: 24, lineHeight: 40, color: d.ink },
  number: { fontSize: 14, fontWeight: '700', color: d.primary },
  next: { fontSize: 17, lineHeight: 28, color: d['ink-muted'], opacity: 0.7 },
  progressBox: { gap: 6 },
  track: { height: 4, borderRadius: 2, backgroundColor: d.sepia, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2, backgroundColor: d.primary },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['space-2'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  control: { alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 72, minHeight: 64 },
  play: { alignItems: 'center', justifyContent: 'center', width: 96, height: 96, borderRadius: 48, backgroundColor: d.primary },
  playText: { fontSize: 13, lineHeight: 16, fontWeight: '700', color: d['on-primary'] },
  panel: { paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-1'], borderRadius: radius['radius-lg'], backgroundColor: d.surface, borderWidth: 1, borderColor: d.line },
  rowLabel: { fontSize: 16, lineHeight: 24, color: d.ink },
  rate: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'], minHeight: size['touch-large'] },
  rateValue: { minWidth: 36, textAlign: 'center', fontSize: 16, fontWeight: '700', color: d.ink },
  step: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: d.sepia },
  sleep: { gap: spacing['space-2'], paddingVertical: spacing['space-3'] },
  sleepRow: { flexDirection: 'row', gap: spacing['space-2'] },
  sleepPill: { flex: 1, minHeight: size['touch-min'], alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  sleepText: { fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: d.line },
  link: { minHeight: size['touch-large'] },
});

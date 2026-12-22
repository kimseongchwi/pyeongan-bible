/**
 * 바로 가기 카드와 그 절을 찾는 훅(2026-12-22). 말씀 검색과 성경 탭의 입력칸이 함께 쓴다.
 * "요3:16"처럼 장·절까지 치면 그 절의 글을 미리 보여 주고, 누르면 그 절로 연다. 그 장에 없는 절 번호면 1절부터 연다.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { findVerse, type VerseRow } from '@/data/bible/queries';
import { useBibleDb } from '@/data/DataProvider';
import { BOOKS } from '@/lib/books';
import { chapterTitle } from '@/lib/chapterNav';
import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { parseReference } from './referenceParser';

export type Jump = {
  book: number;
  chapter: number;
  /** 친 절 번호(없으면 장만 쳤다) */
  typedVerse?: number;
  /** 열 절. 그 장에 없는 절 번호면 undefined(1절부터) */
  verse?: number;
  /** 미리 보여 줄 글. 아직 못 읽었으면 undefined, 그 장에 없는 절이면 null */
  row?: VerseRow | null;
};

/** 입력이 장(·절)까지 든 구절이면 바로 갈 곳을 돌려준다. 책 이름만 쳤거나 구절이 아니면 null. */
export function useJump(query: string): Jump | null {
  const bible = useBibleDb();
  const [preview, setPreview] = useState<{ key: string; row: VerseRow | null } | null>(null);
  const parsed = parseReference(query);
  const ref = parsed.ok && parsed.ref.chapter !== undefined ? parsed.ref : null;
  const book = ref?.book;
  const chapter = ref?.chapter;
  const typedVerse = ref?.verse;
  const key = ref ? `${book}:${chapter}:${typedVerse ?? ''}` : '';

  useEffect(() => {
    if (book === undefined || chapter === undefined || typedVerse === undefined) return;
    let live = true;
    void findVerse(bible, { book, chapter, verse: typedVerse }).then((row) => {
      if (live) setPreview({ key, row });
    });
    return () => {
      live = false;
    };
  }, [bible, book, chapter, typedVerse, key]);

  if (book === undefined || chapter === undefined) return null;
  const row = typedVerse !== undefined && preview?.key === key ? preview.row : undefined;
  return { book, chapter, typedVerse, verse: row === null ? undefined : typedVerse, row };
}

export function JumpCard({ jump, onPress }: { jump: Jump; onPress: () => void }) {
  const { c } = useTheme();
  const title = `${chapterTitle({ book: jump.book, chapter: jump.chapter })}${jump.verse ? ` ${jump.verse}절` : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}${jump.row ? `, ${jump.row.text}` : ''}, 누르면 열어요`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: c.surface, borderColor: c.primary, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: c['primary-soft'] }]}>
          <AppText variant="ui-caption" tone="focus" style={styles.bold}>
            {BOOKS[jump.book - 1].abbr}
          </AppText>
        </View>
        <AppText variant="ui-title" style={styles.grow}>
          {title}
        </AppText>
        <Icon name="chevron-right" size={20} color={c['ink-muted']} />
      </View>
      {jump.row ? <AppText>{jump.row.text}</AppText> : null}
      {jump.row === null ? <AppText tone="ink-muted">{`이 장에는 ${jump.typedVerse}절이 없어요. 누르면 1절부터 열어요.`}</AppText> : null}
      {jump.typedVerse === undefined ? <AppText tone="ink-muted">1절부터 읽기</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing['space-2'], padding: spacing['space-4'], borderWidth: 2, borderRadius: radius['radius-lg'] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'] },
  badge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  bold: { fontWeight: '700' },
  grow: { flex: 1 },
});

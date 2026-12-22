/**
 * 다른 화면에서 듣는 중일 때 아래 탭 위에 뜨는 작은 바(2안 ㉛, 2026-12-22). 늘 짙은 색이다.
 * 듣기는 본문을 떠나도 이어지므로, 어디서든 지금 읽는 곳을 보여 주고 [멈추기]를 둔다. 누르면 그 절의 본문으로 간다.
 * 본문 화면에서는 본문의 듣기 바가 있으므로 숨긴다(hidden). 숨겨도 듣기는 지켜본다: 한 장을 끝까지 들으면 읽은 장으로 적는다.
 */
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useUserDb } from '@/data/DataProvider';
import { markChapterDone } from '@/data/user/records';
import { BOOKS } from '@/lib/books';
import { fromVkey } from '@/lib/vkey';
import { useListening } from '@/stores/listening';
import { Icon } from '@/ui/Icon';
import { colors, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { setChapterHeardHandler, stopListening } from './speech';

const d = colors.dark;

export function MiniListenBar({ hidden, onOpen }: { hidden: boolean; onOpen: (vkey: number) => void }) {
  const { c } = useTheme();
  const playing = useListening((s) => s.playing);
  const vkey = useListening((s) => s.vkey);
  // 이 바는 아래 탭과 함께 늘 떠 있으므로, 한 장을 끝까지 들었을 때 읽은 장으로 적는 일을 여기서 맡는다(통독 진행).
  const user = useUserDb();
  useEffect(() => {
    setChapterHeardHandler((book, chapter) => void markChapterDone(user, book, chapter));
    return () => setChapterHeardHandler(null);
  }, [user]);
  if (hidden || !playing || vkey === null) return null;
  const at = fromVkey(vkey);
  const info = BOOKS[at.book - 1];
  const where = `${info.name} ${at.chapter}${info.osis === 'Ps' ? '편' : '장'} ${at.verse}절`;

  return (
    <View style={{ backgroundColor: c.paper }}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${where} 듣는 중. 누르면 본문으로 가요`} onPress={() => onOpen(vkey)} style={({ pressed }) => [styles.where, { opacity: pressed ? 0.7 : 1 }]}>
          <Icon name="headphones" size={20} color={d.ink} />
          <View style={styles.grow}>
            <Text numberOfLines={1} style={styles.title}>
              {where}
            </Text>
            <Text numberOfLines={1} style={styles.sub}>
              듣는 중 · 누르면 본문으로
            </Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="멈추기" onPress={stopListening} style={({ pressed }) => [styles.stop, { opacity: pressed ? 0.8 : 1 }]}>
          <View style={styles.square} />
          <Text style={styles.stopText}>멈추기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-2'], marginHorizontal: spacing['space-3'], marginBottom: spacing['space-2'], paddingVertical: 6, paddingLeft: spacing['space-4'], paddingRight: 6, borderRadius: 28, backgroundColor: colors.light.ink },
  where: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: size['touch-min'] },
  grow: { flex: 1 },
  title: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: d.ink },
  sub: { fontSize: 13, lineHeight: 18, color: d['ink-muted'] },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 6, height: size['touch-min'], paddingHorizontal: spacing['space-4'], borderRadius: 22, backgroundColor: d.primary },
  square: { width: 11, height: 11, borderRadius: 2, backgroundColor: d['on-primary'] },
  stopText: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: d['on-primary'] },
});

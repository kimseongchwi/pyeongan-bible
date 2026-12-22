/**
 * 눌러서 펼치는 목록(한 번에 하나). 도움말, 개인정보 처리방침, 이용약관, 성경 본문 출처가 함께 쓴다.
 * FoldGroup 안에 Fold를 쌓는다. Fold에 icon을 주면 제목 앞에 아이콘 칸이 생긴다.
 */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { Icon, type IconName } from '@/ui/Icon';
import { ListGroup } from '@/ui/ListGroup';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const OpenContext = createContext<{ open: string | null; toggle: (title: string) => void }>({ open: null, toggle: () => {} });

export function FoldGroup({ hint, plain, children }: { /** 목록 위의 작은 안내 글 */ hint?: string; /** 아이콘 칸이 없는 목록 */ plain?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <OpenContext.Provider value={{ open, toggle: (title) => setOpen(open === title ? null : title) }}>
      {hint ? (
        <AppText variant="ui-caption" tone="ink-muted" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
      <ListGroup inset={plain ? 16 : undefined}>{children}</ListGroup>
    </OpenContext.Provider>
  );
}


/** 펼치는 한 줄: (아이콘 칸,) 제목, 꺾쇠. 누르면 그 아래에 글이 나온다. */
export function Fold({ title, icon, children }: { title: string; icon?: IconName; children: ReactNode }) {
  const { c } = useTheme();
  const { open, toggle } = useContext(OpenContext);
  const on = open === title;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={on ? '누르면 글을 접어요' : '누르면 글을 펼쳐요'}
        accessibilityState={{ expanded: on }}
        onPress={() => toggle(title)}
        style={({ pressed }) => [styles.head, !icon && styles.headPlain, { opacity: pressed ? 0.7 : 1 }]}>
        {icon ? (
          <View style={[styles.tile, { backgroundColor: on ? c['primary-soft'] : c.sepia }]}>
            <Icon name={icon} size={20} color={on ? c.focus : c.ink} />
          </View>
        ) : null}
        <AppText variant="ui-button" style={styles.grow}>
          {title}
        </AppText>
        <Icon name={on ? 'chevron-up' : 'chevron-down'} size={22} color={c['ink-muted']} />
      </Pressable>
      {on ? <View style={[styles.body, !icon && styles.bodyPlain]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { marginHorizontal: spacing['space-1'], marginBottom: spacing['space-2'] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 56, paddingVertical: 6, paddingHorizontal: 14 },
  headPlain: { paddingHorizontal: spacing['space-4'] },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  body: { gap: spacing['space-2'], paddingLeft: 60, paddingRight: spacing['space-4'], paddingBottom: spacing['space-4'] },
  bodyPlain: { paddingLeft: spacing['space-4'] },
});

/**
 * 오픈소스 라이선스(내 정보 > 앱 정보 > 오픈소스 라이선스).
 * 목록은 tools/licenses/build.mjs가 만든 licenses.json(앱에 들어가는 패키지와 그 라이선스 전문)이다.
 * 패키지를 바꾸면 `npm run licenses:build`로 다시 만든다. 줄을 누르면 그 아래에 전문을 펼친다.
 */
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import data from './licenses.json';

type Row = { key: string; name: string; sub: string; text: string };

const ROWS: Row[] = [
  { key: 'font', name: data.font.name, sub: `글꼴 · ${data.font.license}`, text: data.font.text },
  ...data.packages.map((p) => ({ key: `${p.name}@${p.version}`, name: p.name, sub: `${p.version} · ${p.license}`, text: data.texts[p.text] ?? '' })),
];

export function LicensesList() {
  const { c } = useTheme();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <FlatList
      data={ROWS}
      keyExtractor={(r) => r.key}
      contentContainerStyle={styles.page}
      ListHeaderComponent={
        <AppText style={styles.intro}>
          평안성경을 만드는 데 쓴 글꼴과 오픈소스 {data.packages.length}개예요. 누르면 라이선스 전문을 볼 수 있어요.
        </AppText>
      }
      renderItem={({ item }) => {
        const on = open === item.key;
        return (
          <View style={[styles.item, { borderColor: c['line-strong'], backgroundColor: c.surface }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.sub}`}
              accessibilityHint={on ? '누르면 전문을 접어요' : '누르면 라이선스 전문을 펼쳐요'}
              accessibilityState={{ expanded: on }}
              onPress={() => setOpen(on ? null : item.key)}
              style={({ pressed }) => [styles.head, { opacity: pressed ? 0.85 : 1 }]}>
              <AppText variant="ui-button">{item.name}</AppText>
              <AppText tone="ink-muted">{item.sub}</AppText>
            </Pressable>
            {on ? <AppText style={[styles.text, { borderTopColor: c.line }]}>{item.text}</AppText> : null}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'], padding: spacing.gutter, paddingBottom: spacing['space-8'] },
  intro: { marginBottom: spacing['space-2'] },
  item: { borderWidth: 2, borderRadius: radius['radius-md'], overflow: 'hidden' },
  head: { gap: 2, minHeight: size['touch-primary'], justifyContent: 'center', paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'] },
  text: { paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'], borderTopWidth: 1 },
});

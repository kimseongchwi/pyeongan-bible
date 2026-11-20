/** 아래 탭 바: 홈 · 성경 · 검색 · 내 기록. 모든 화면(본문 읽기·글자·화면 설정 포함)이 이 탭 안에 있어 탭 바가 늘 보인다. */
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabButton } from '@/ui/TabButton';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function TabLayout() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    // 탭 틀과 화면 칸을 화면 높이에 맞춘다. 없으면 긴 화면이 탭 바를 밀어내고 스크롤도 안 된다.
    <Tabs style={styles.fill}>
      <TabSlot style={styles.fill} />
      <TabList asChild>
        <View
          accessibilityRole="tablist"
          // expo-router/ui의 Slot은 스타일 배열을 받지 않아 하나로 합친다.
          style={StyleSheet.flatten([styles.bar, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: Math.max(insets.bottom, spacing['space-2']) }])}>
          <TabTrigger name="home" href="/" asChild>
            <TabButton icon="home" label="홈" />
          </TabTrigger>
          <TabTrigger name="bible" href="/books" asChild>
            <TabButton icon="bible" label="성경" />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabButton icon="search" label="검색" />
          </TabTrigger>
          <TabTrigger name="records" href="/records" asChild>
            <TabButton icon="records" label="내 기록" />
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', gap: spacing['space-1'], paddingTop: spacing['space-1'], paddingHorizontal: spacing['space-2'], borderTopWidth: 1 },
});

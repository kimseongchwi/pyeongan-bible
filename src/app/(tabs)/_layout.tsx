/** 아래 탭 바: 홈 · 성경 · 검색 · 내 정보. 모든 화면(본문 읽기 포함)이 이 탭 안에 있어 탭 바가 늘 보인다. 탭을 누르면 그 탭의 첫 화면으로 간다. */
import { router, usePathname } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabButton } from '@/ui/TabButton';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const inHome = (path: string) => path === '/' || path === '/plan';
const inMe = (path: string) => ['/me', '/bookmarks', '/highlights', '/notes', '/history', '/display', '/voice', '/about', '/help', '/faq', '/privacy', '/source', '/licenses'].includes(path);
const inBible = (path: string) => path === '/books' || path.startsWith('/book/') || path.startsWith('/read/') || path.startsWith('/memo/');

export default function TabLayout() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  /**
   * 탭을 누르면 늘 그 탭의 첫 화면으로 간다(2026-11-21 결정).
   * - 다른 탭에서 넘어올 때: resetOnFocus가 그 탭의 쌓인 화면을 비운다.
   * - 이미 그 탭 안의 아래 화면(본문, 화면 설정 등)에 있을 때: 첫 화면까지 되돌아간다.
   * 검색은 화면이 하나뿐이라 그대로 두어, 찾은 결과가 지워지지 않게 한다.
   */
  const toTabRoot = (root: '/' | '/books' | '/me', inTab: (path: string) => boolean) => (e: GestureResponderEvent) => {
    if (inTab(pathname) && pathname !== root) {
      e.preventDefault();
      router.dismissTo(root);
    }
  };

  return (
    // 탭 틀과 화면 칸을 화면 높이에 맞춘다. 없으면 긴 화면이 탭 바를 밀어내고 스크롤도 안 된다.
    <Tabs style={styles.fill}>
      <TabSlot style={styles.fill} />
      <TabList asChild>
        <View
          accessibilityRole="tablist"
          // expo-router/ui의 Slot은 스타일 배열을 받지 않아 하나로 합친다.
          style={StyleSheet.flatten([styles.bar, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: Math.max(insets.bottom, spacing['space-2']) }])}>
          <TabTrigger name="home" href="/" asChild resetOnFocus onPress={toTabRoot('/', inHome)}>
            <TabButton icon="home" label="홈" />
          </TabTrigger>
          <TabTrigger name="bible" href="/books" asChild resetOnFocus onPress={toTabRoot('/books', inBible)}>
            <TabButton icon="bible" label="성경" />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabButton icon="search" label="검색" />
          </TabTrigger>
          <TabTrigger name="me" href="/me" asChild resetOnFocus onPress={toTabRoot('/me', inMe)}>
            <TabButton icon="records" label="내 정보" />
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

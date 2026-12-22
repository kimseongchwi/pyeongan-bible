/** 아래 탭 바(2안, 2026-12-22): 홈 · 성경 · 기록 · 더보기. 듣는 중에는 탭 바 위에 작은 듣기 바가 뜬다(본문 화면에서는 본문의 듣기 바가 대신한다). 모든 화면(본문 읽기 포함)이 이 탭 안에 있어 탭 바가 늘 보인다. 탭을 누르면 그 탭의 첫 화면으로 간다. */
import { router, usePathname } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniListenBar } from '@/features/audio/MiniListenBar';
import { openChapter, toOrigin } from '@/features/reader/routes';
import { fromVkey } from '@/lib/vkey';
import { TabButton } from '@/ui/TabButton';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const inHome = (path: string) => ['/', '/plan'].includes(path);
const inMore = (path: string) => ['/settings', '/display', '/voice', '/backup', '/about', '/help', '/faq', '/privacy', '/terms', '/source', '/licenses'].includes(path);
const inBible = (path: string) => path === '/books' || path === '/search' || path.startsWith('/book/') || path.startsWith('/read/') || path.startsWith('/memo/');

export default function TabLayout() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  /**
   * 탭을 누르면 늘 그 탭의 첫 화면으로 간다.
   * - 다른 탭에서 넘어올 때: resetOnFocus가 그 탭의 쌓인 화면을 비운다.
   * - 이미 그 탭 안의 아래 화면(본문, 설정 등)에 있을 때: 첫 화면까지 되돌아간다.
   */
  const toTabRoot = (root: '/' | '/books' | '/settings', inTab: (path: string) => boolean) => (e: GestureResponderEvent) => {
    if (inTab(pathname) && pathname !== root) {
      e.preventDefault();
      router.dismissTo(root);
    }
  };

  return (
    // 탭 틀과 화면 칸을 화면 높이에 맞춘다. 없으면 긴 화면이 탭 바를 밀어내고 스크롤도 안 된다.
    <Tabs style={styles.fill}>
      <TabSlot style={styles.fill} />
      <MiniListenBar
        hidden={pathname.startsWith('/read/')}
        onOpen={(vkey) => {
          const at = fromVkey(vkey);
          openChapter(at.book, at.chapter, at.verse, { from: toOrigin(pathname) ?? (inMore(pathname) ? '/settings' : undefined) });
        }}
      />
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
          <TabTrigger name="me" href="/me" asChild>
            <TabButton icon="records" label="기록" />
          </TabTrigger>
          <TabTrigger name="more" href="/settings" asChild resetOnFocus onPress={toTabRoot('/settings', inMore)}>
            <TabButton icon="more" label="더보기" />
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

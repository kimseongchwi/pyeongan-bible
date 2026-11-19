import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, useColorScheme, View } from 'react-native';

import { DataProvider } from '@/data/DataProvider';
import { DisplaySettingsSync } from '@/features/display/DisplaySettingsSync';
import { colors, spacing, type } from '@/ui/tokens';

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = colors[scheme];
  const message = (text: string) => (
    <View style={{ flex: 1, justifyContent: 'center', padding: spacing.gutter, backgroundColor: c.paper }}>
      <Text style={[type['ui-body'], { color: c.ink }]}>{text}</Text>
    </View>
  );

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <DataProvider
        loading={message('성경을 준비하고 있어요…')}
        failed={() => message('성경을 열지 못했어요. 앱을 다시 실행해 주세요.')}>
        <DisplaySettingsSync />
        {/* 머리글은 디자인 시스템의 ScreenHeader를 화면마다 직접 그린다. */}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />
      </DataProvider>
    </>
  );
}

import { NanumMyeongjo_400Regular } from '@expo-google-fonts/nanum-myeongjo/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { DataProvider } from '@/data/DataProvider';
import { DisplaySettingsSync } from '@/features/display/DisplaySettingsSync';
import { useDisplaySettings } from '@/stores/displaySettings';
import { SERIF_FONT } from '@/ui/AppText';
import { spacing, type } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

export default function RootLayout() {
  const { scheme, c } = useTheme();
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
        <Screens loading={message('성경을 준비하고 있어요…')} />
      </DataProvider>
    </>
  );
}

/**
 * 처음 켠 사람은 글자 크기 화면(welcome)만 볼 수 있고, 마치면 탭 화면으로 넘어간다.
 * 설정과 글꼴을 불러오기 전에는 화면을 그리지 않아 기본 글자 크기로 잠깐 깜빡이지 않는다.
 */
function Screens({ loading }: { loading: ReactNode }) {
  const { c } = useTheme();
  const settingsLoaded = useDisplaySettings((s) => s.loaded);
  // 명조 글꼴(나눔명조, SIL OFL 1.1). 실패해도 고딕으로 읽을 수 있으니 기다리지 않고 넘어간다.
  const [fontsLoaded, fontError] = useFonts({ [SERIF_FONT]: NanumMyeongjo_400Regular });
  const loaded = settingsLoaded && (fontsLoaded || fontError !== null);
  const firstRunDone = useDisplaySettings((s) => s.firstRunDone);
  if (!loaded) return loading;
  return (
    // 머리글은 디자인 시스템의 ScreenHeader를 화면마다 직접 그린다.
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }}>
      <Stack.Protected guard={firstRunDone}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!firstRunDone}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
    </Stack>
  );
}

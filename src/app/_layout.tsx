import { NanumMyeongjo_400Regular } from '@expo-google-fonts/nanum-myeongjo/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';

import { DataProvider } from '@/data/DataProvider';
import { DisplaySettingsSync } from '@/features/display/DisplaySettingsSync';
import { prepareReminders } from '@/features/reminder/reminder';
import { useDisplaySettings } from '@/stores/displaySettings';
import { SERIF_FONT } from '@/ui/AppText';
import { LaunchScreen } from '@/ui/LaunchScreen';
import { spacing, type } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

// 휴대폰 기본 시작 화면(아이콘만)은 앱 시작 화면(LaunchScreen)이 그려질 때까지 둔다. 이어서 움직임이 나온다.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, c } = useTheme();
  const [ready, setReady] = useState(false);
  const [launchDone, setLaunchDone] = useState(false);
  // 앱을 보고 있을 때 온 매일 알림도 띄운다.
  useEffect(() => {
    void prepareReminders();
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const hideNativeSplash = useCallback(() => void SplashScreen.hideAsync(), []);
  const onLaunchDone = useCallback(() => {
    // 그려졌다는 신호(onLayout)를 놓쳤어도 기본 시작 화면이 남지 않게 한 번 더 걷는다.
    void SplashScreen.hideAsync();
    setLaunchDone(true);
  }, []);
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
        failed={(e) => {
          console.error('성경을 열지 못함', e);
          // 웹판은 브라우저 저장 공간(navigator.storage)이 있어야 성경을 연다. 카카오톡 같은 앱 속 브라우저나 https가 아닌 주소에서는 없다.
          if (Platform.OS === 'web' && e.message.includes('navigator.storage'))
            return message('여기서는 열 수 없어요. 카카오톡 같은 앱 안의 브라우저 말고 삼성인터넷·크롬 앱이나 Expo Go로 열어 주세요.');
          // 웹판은 같은 성경 파일을 한 탭에서만 열 수 있다(OPFS Access Handle은 하나만).
          if (Platform.OS === 'web' && e.message.includes('Access Handle'))
            return message('다른 창이나 탭에서 이미 열려 있어요. 그 창을 닫고 이 화면을 새로 고쳐 주세요.');
          return message('성경을 열지 못했어요. 앱을 다시 실행해 주세요.');
        }}>
        <DisplaySettingsSync />
        <Screens loading={message('성경을 준비하고 있어요…')} onReady={onReady} />
      </DataProvider>
      {launchDone ? null : <LaunchScreen ready={ready} onShown={hideNativeSplash} onDone={onLaunchDone} />}
    </>
  );
}

/**
 * 처음 켠 사람은 글자 크기 화면(welcome)만 볼 수 있고, 마치면 탭 화면으로 넘어간다.
 * 설정과 글꼴을 불러오기 전에는 화면을 그리지 않아 기본 글자 크기로 잠깐 깜빡이지 않는다.
 */
function Screens({ loading, onReady }: { loading: ReactNode; onReady: () => void }) {
  const { c } = useTheme();
  const settingsLoaded = useDisplaySettings((s) => s.loaded);
  // 명조 글꼴(나눔명조, SIL OFL 1.1). 실패해도 고딕으로 읽을 수 있으니 기다리지 않고 넘어간다.
  const [fontsLoaded, fontError] = useFonts({ [SERIF_FONT]: NanumMyeongjo_400Regular });
  const loaded = settingsLoaded && (fontsLoaded || fontError !== null);
  const firstRunDone = useDisplaySettings((s) => s.firstRunDone);
  useEffect(() => {
    if (loaded) onReady();
  }, [loaded, onReady]);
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

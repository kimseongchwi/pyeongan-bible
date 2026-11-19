import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { colors } from '@/ui/tokens';

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* 머리글은 디자인 시스템의 ScreenHeader를 화면마다 직접 그린다. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors[scheme].paper } }} />
    </>
  );
}

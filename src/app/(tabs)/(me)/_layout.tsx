/** 기록 탭 안의 화면 묶음. 지금은 기록 한 화면뿐이다. */
import { Stack } from 'expo-router';

import { useTheme } from '@/ui/useTheme';

export default function MeLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}

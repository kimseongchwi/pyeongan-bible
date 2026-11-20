/** 성경 탭 안의 화면 묶음: 성경 찾기 → 장·절 고르기. 이 안에서는 탭 바가 계속 보인다. */
import { Stack } from 'expo-router';

import { useTheme } from '@/ui/useTheme';

export default function BibleLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}

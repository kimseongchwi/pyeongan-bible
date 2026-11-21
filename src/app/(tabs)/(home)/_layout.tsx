/** 홈 탭 안의 화면 묶음: 홈 → 성경 통독. 이 안에서도 탭 바가 보인다. */
import { Stack } from 'expo-router';

import { useTheme } from '@/ui/useTheme';

export default function HomeLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}

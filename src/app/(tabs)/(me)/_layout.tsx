/** 내 정보 탭 안의 화면 묶음: 내 정보(목록) → 책갈피·형광펜·메모·읽은 말씀·화면 설정·목소리·앱 정보. */
import { Stack } from 'expo-router';

import { useTheme } from '@/ui/useTheme';

export default function MeLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}

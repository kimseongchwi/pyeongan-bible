/** 더보기 탭 안의 화면 묶음: 더보기(설정 목록) → 화면 설정·목소리·기록 백업·도움말·자주 묻는 질문·앱 정보. 이 안에서도 탭 바가 보인다. */
import { Stack } from 'expo-router';

import { useTheme } from '@/ui/useTheme';

export default function MoreLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}

/** 설정 > 앱 정보 > 오픈소스 라이선스. 목록이 길어 화면 전체를 목록(FlatList)으로 그린다. */
import { SafeAreaView } from 'react-native-safe-area-context';

import { LicensesList } from '@/features/about/LicensesList';
import { goBack } from '@/features/reader/routes';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useTheme } from '@/ui/useTheme';

export default function Screen() {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.paper }}>
      <ScreenHeader title="오픈소스 라이선스" onBack={() => goBack('/settings')} />
      <LicensesList />
    </SafeAreaView>
  );
}

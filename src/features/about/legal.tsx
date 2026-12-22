/**
 * 앱 정보 아래 글: 개인정보 처리방침, 성경 본문 출처. (오픈소스 라이선스는 LicensesList.tsx)
 * 확인한 사실만 쓴다(2026-11-21 확인).
 * - 휴대폰에 저장하는 것: src/data/user/migrations.ts의 표(읽던 위치·읽은 기록·책갈피·형광펜·메모·최근 검색어·통독 계획·설정).
 * - 지운 책갈피·형광펜·메모는 30일 뒤 실제로 지운다(src/data/user/records.ts purgeDeleted).
 * - 서버·로그인·광고·분석 SDK가 없다(CLAUDE.md, package.json).
 * - Android 자동 백업: Expo는 android.allowBackup을 따로 정하지 않으면 켠다(node_modules/@expo/config-plugins AllowBackup.js).
 * - 저작권: 대한성서공회 저작권안내 표 "성경전서 개역한글판(1961) 2011년 12월 31일 저작재산권 보호기간 소멸".
 * - 본문 파일: data/sources/KorRV/SOURCE.md(위키문헌 판, 맞춤법·띄어쓰기가 대한성서공회 웹 본문과 다른 곳이 있다).
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

/** 문의 이메일. 출시 전에 적는다. 비어 있으면 문의 칸을 보이지 않는다. */
const CONTACT_EMAIL = 'kimsung01265@gmail.com';
/** 처리방침을 마지막으로 고친 날 */
const POLICY_DATE = '2026년 12월 16일';

/** 글 한 묶음. 화면 맨 위 묶음(first)에는 위 구분선을 긋지 않는다. */
function Section({ title, children, first }: { title: string; children: ReactNode; first?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[styles.section, first ? styles.first : { borderTopColor: c.line }]}>
      <AppText variant="ui-title" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

export function PrivacyPolicy() {
  return (
    <View style={styles.page}>
      <Section first title="모으는 개인정보">
        <AppText>평안성경은 개인정보를 모으지 않아요. 회원 가입과 로그인이 없고, 이름·연락처·위치·기기 번호를 묻거나 가져가지 않아요.</AppText>
      </Section>
      <Section title="휴대폰에만 저장하는 것">
        <AppText>읽던 위치, 읽은 말씀, 책갈피, 형광펜, 메모, 최근에 찾은 낱말, 통독 계획, 화면·목소리 설정은 이 휴대폰 안에만 저장해요.</AppText>
        <AppText>앱은 이 기록을 스스로 다른 곳으로 보내지 않아요. 만든 사람도 볼 수 없어요.</AppText>
      </Section>
      <Section title="다른 곳에 주는 정보">
        <AppText>다른 회사나 사람에게 개인정보를 주거나, 처리를 맡기지 않아요.</AppText>
      </Section>
      <Section title="휴대폰 기능을 쓸 때">
        <AppText>• 듣기: 휴대폰에 들어 있는 음성 기능으로 성경 본문을 읽어요. 인터넷으로 읽는 목소리를 쓰면 읽을 성경 구절이 음성 기능을 만든 회사로 보내질 수 있어요. 메모와 기록은 보내지 않아요.</AppText>
        <AppText>• 공유·복사: [공유]나 [복사]를 누르면 고른 절이 내가 고른 앱이나 복사 칸으로 가요.</AppText>
        <AppText>• 기록 백업: [더보기] → [기록 백업]에서 [기록 내보내기]를 누르면 책갈피·형광펜·메모·읽은 기록이 파일 하나에 담기고, 그 파일은 내가 고른 곳(내 파일, 드라이브, 다른 앱)으로만 가요. 누르지 않으면 파일은 만들어지지 않아요.</AppText>
        <AppText>• 매일 알림: 알림은 이 휴대폰 안에서만 울려요. 알림을 위해 인터넷으로 보내는 정보는 없어요.</AppText>
        <AppText>• 휴대폰 백업: 휴대폰의 Google 백업이 켜져 있으면 위 기록이 내 Google 계정 백업에 함께 담길 수 있어요. 백업은 휴대폰 설정에서 켜고 끌 수 있어요.</AppText>
      </Section>
      <Section title="광고와 사용 기록">
        <AppText>광고를 보여 주지 않고, 앱을 어떻게 쓰는지 기록하거나 분석하지 않아요.</AppText>
      </Section>
      <Section title="기록 지우기">
        <AppText>[기록]에서 책갈피·형광펜·메모를 지울 수 있어요. 지운 기록은 30일 뒤 휴대폰에서도 완전히 지워져요.</AppText>
        <AppText>앱을 지우면 휴대폰에 저장한 기록도 모두 지워져요.</AppText>
      </Section>
      {CONTACT_EMAIL ? (
        <Section title="문의">
          <AppText>{CONTACT_EMAIL}</AppText>
        </Section>
      ) : null}
      <Section title="바뀔 때">
        <AppText>이 내용이 바뀌면 앱을 새로 고칠 때 이 화면에 알려 드려요.</AppText>
        <AppText tone="ink-muted">{POLICY_DATE}부터 적용</AppText>
      </Section>
    </View>
  );
}

export function SourceInfo() {
  return (
    <View style={styles.page}>
      <Section first title="번역본">
        <AppText>대한성서공회가 번역해 1961년에 펴낸 개역한글판을 바탕으로 한 본문이에요.</AppText>
        <AppText>대한성서공회 저작권 안내에 따르면 저작재산권 보호기간이 2011년 12월 31일에 끝났어요.</AppText>
      </Section>
      <Section title="본문 파일">
        <AppText>위키문헌의 「개역한글판」을 옮긴 CrossWire 성서공회의 KorRV 2.0.1(공공 자료)을 썼어요. 대한성서공회에서 직접 받은 파일이 아니에요.</AppText>
        <AppText>그래서 대한성서공회에서 펴낸 책이나 웹 본문과 다른 곳이 있어요. 맞춤법·띄어쓰기가 지금 표기로 된 곳(예: 할찌라도 → 할지라도)이 있고, 몇몇 낱말과 글자가 다른 곳도 있어요(예: 요한복음 3장 22절의 &quot;침례&quot;는 대한성서공회 본문에는 &quot;세례&quot;로 되어 있어요).</AppText>
        <AppText>다른 곳을 찾으면 아래 문의로 알려 주세요. 대한성서공회 본문과 맞추도록 고치고 있어요.</AppText>
      </Section>
      <Section title="앱에서 바꾼 것">
        <AppText>본문의 글자와 띄어쓰기는 받은 그대로 보여 줘요.</AppText>
        <AppText>듣기에서는 마디 끝에서 잠깐 쉬도록 읽을 때만 쉼표를 넣어요. 화면의 글자는 바꾸지 않아요.</AppText>
      </Section>
      {CONTACT_EMAIL ? (
        <Section title="문의">
          <AppText>{CONTACT_EMAIL}</AppText>
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'] },
  section: { gap: spacing['space-2'], paddingTop: spacing['space-3'], borderTopWidth: 1 },
  first: { paddingTop: 0, borderTopWidth: 0 },
});

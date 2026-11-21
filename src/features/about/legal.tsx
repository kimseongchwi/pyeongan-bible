/**
 * 앱 정보 아래 글: 개인정보 처리방침, 성경 본문 출처, 오픈소스 라이선스.
 * 확인한 사실만 쓴다(2026-11-21 확인).
 * - 서버·로그인·광고·분석 SDK가 없다(CLAUDE.md, package.json).
 * - Android 자동 백업: Expo는 android.allowBackup을 따로 정하지 않으면 켠다(node_modules/@expo/config-plugins AllowBackup.js).
 * - 본문 파일: data/sources/KorRV/SOURCE.md. 글꼴 저작권: @expo-google-fonts/nanum-myeongjo/LICENSE_FONT.
 * - 라이선스: 각 패키지의 package.json "license".
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

/** 문의 이메일. 출시 전에 적는다. 비어 있으면 문의 칸을 보이지 않는다. */
const CONTACT_EMAIL = '';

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
      <AppText>평안성경은 개인정보를 모으지 않아요. 회원 가입과 로그인이 없고, 이름·연락처·위치를 묻지 않아요.</AppText>
      <Section title="휴대폰에 저장하는 것">
        <AppText>책갈피, 형광펜, 메모, 읽은 말씀, 통독 계획, 화면·목소리 설정은 이 휴대폰 안에 저장해요.</AppText>
        <AppText>앱은 이 기록을 다른 곳으로 보내지 않아요. 만든 사람도 볼 수 없어요.</AppText>
      </Section>
      <Section title="휴대폰 백업">
        <AppText>휴대폰의 Google 백업이 켜져 있으면, 위 기록이 내 Google 계정 백업에 함께 담길 수 있어요. 백업은 휴대폰 설정에서 켜고 끌 수 있어요.</AppText>
      </Section>
      <Section title="듣기">
        <AppText>휴대폰에 들어 있는 음성 기능으로 성경 본문을 읽어요. 메모와 기록은 음성 기능에 보내지 않아요.</AppText>
        <AppText>휴대폰 음성 기능이 인터넷으로 읽는 목소리를 쓰면, 읽을 성경 구절이 음성 기능 회사로 보내질 수 있어요.</AppText>
      </Section>
      <Section title="광고와 사용 기록">
        <AppText>광고를 보여 주지 않고, 사용 기록을 모으거나 분석하지 않아요.</AppText>
      </Section>
      <Section title="기록 지우기">
        <AppText>내 정보에서 기록을 하나씩 지울 수 있어요. 앱을 지우면 휴대폰에 저장한 기록도 함께 지워져요.</AppText>
      </Section>
      {CONTACT_EMAIL ? (
        <Section title="문의">
          <AppText>{CONTACT_EMAIL}</AppText>
        </Section>
      ) : null}
    </View>
  );
}

export function SourceInfo() {
  return (
    <View style={styles.page}>
      <Section first title="번역본">
        <AppText>개역한글판(1961)이에요. 저작재산권 보호기간이 끝난 번역이에요.</AppText>
      </Section>
      <Section title="본문 파일">
        <AppText>CrossWire 성서공회의 SWORD 모듈 KorRV 2.0.1을 썼어요. 위키문헌의 개역한글판을 옮긴 것으로, 공공 자료(Public Domain)로 공개되어 있어요.</AppText>
        <AppText>글자와 띄어쓰기는 받은 그대로 두었어요.</AppText>
      </Section>
    </View>
  );
}

const LICENSES: [name: string, license: string][] = [
  ['React Native, React', 'MIT'],
  ['Expo, Expo Router, expo-sqlite, expo-speech', 'MIT'],
  ['Zustand', 'MIT'],
  ['@expo/vector-icons', 'MIT'],
];

export function Licenses() {
  return (
    <View style={styles.page}>
      <Section first title="글꼴">
        <AppText>나눔명조 — Copyright (c) 2010, NHN Corporation. SIL Open Font License 1.1</AppText>
      </Section>
      <Section title="앱을 만든 오픈소스">
        {LICENSES.map(([name, license]) => (
          <AppText key={name}>
            {name} — {license}
          </AppText>
        ))}
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'] },
  section: { gap: spacing['space-2'], paddingTop: spacing['space-3'], borderTopWidth: 1 },
  first: { paddingTop: 0, borderTopWidth: 0 },
});

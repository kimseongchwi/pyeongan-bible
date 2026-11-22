/**
 * 도움말(내 정보 > 도움말). 쓰는 방법. 자주 묻는 질문은 따로(FaqPanel).
 * 버튼 이름은 앱 화면과 똑같이 쓴다. 화면을 바꾸면 이 글도 함께 고친다(docs/site/google-sites.md와 같은 내용).
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

/** 문의 이메일(개인정보 처리방침과 같다) */
const CONTACT_EMAIL = 'kimsung01265@gmail.com';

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

export function HelpPanel() {
  return (
    <View style={styles.page}>
      <Section first title="아래 네 칸">
        <AppText>• 홈: 마지막으로 읽은 말씀, 성경 통독, 최근에 읽은 말씀</AppText>
        <AppText>• 성경: 성경 고르기, 장·절로 바로 가기</AppText>
        <AppText>• 검색: 낱말로 말씀 찾기</AppText>
        <AppText>• 내 정보: 내 기록과 설정</AppText>
        <AppText>어느 화면에서든 위의 [‹ 뒤로 가기]를 누르면 방금 있던 화면으로 돌아가요.</AppText>
      </Section>

      <Section title="성경 읽기">
        <AppText>[성경]에서 성경을 고르고 장 번호를 누른 뒤, [처음부터 읽기]나 절 번호를 누르세요.</AppText>
        <AppText>본문 아래 [이전 장]·[다음 장]으로 장을 넘겨요.</AppText>
        <AppText>[성경] 맨 위 칸에 ‘요 3:16’처럼 쓰고 [이동]을 누르면 그 말씀으로 바로 가요.</AppText>
      </Section>

      <Section title="소리로 듣기">
        <AppText>본문 아래 가운데 [듣기]를 누르면 그 장 1절부터 읽어요. 읽는 동안에는 [멈추기]로 바뀌어요.</AppText>
        <AppText>특정 절부터 듣고 싶으면 그 절을 누르고 메뉴에서 [듣기]를 고르세요.</AppText>
        <AppText>장이 끝나면 다음 장으로 넘어가 이어서 읽고, 화면을 꺼도 계속 들을 수 있어요.</AppText>
        <AppText>휴대폰 음성에는 ‘잠깐 멈춤’이 없어요. [멈추기] 뒤에 다시 들으면 처음(또는 고른 절)부터 읽어요.</AppText>
      </Section>

      <Section title="책갈피·형광펜·메모">
        <AppText>본문에서 절을 누르면 메뉴가 올라와요.</AppText>
        <AppText>• 책갈피: 그 절을 저장해요. 다시 누르면 빠져요.</AppText>
        <AppText>• 형광펜: 노란색·초록색·파란색으로 칠해요.</AppText>
        <AppText>• 메모: 그 절에 내 생각을 적어요. 쓰는 대로 저장돼요.</AppText>
        <AppText>• 복사·공유: 말씀을 복사하거나 다른 앱으로 보내요.</AppText>
        <AppText>• 듣기: 그 절부터 소리로 읽어요.</AppText>
        <AppText>남긴 기록은 [내 정보]에서 모아 볼 수 있어요. 지운 뒤 10초 안에 [되돌리기]를 누르면 다시 살아나요.</AppText>
      </Section>

      <Section title="말씀 검색">
        <AppText>[검색]에서 낱말을 쓰고 [찾기]를 누르세요. 찾은 낱말은 노랗게 표시돼요.</AppText>
        <AppText>결과가 많으면 [전체]·[구약]·[신약]으로 좁힐 수 있어요. 입력칸 안 [지우기]를 누르면 처음으로 돌아가요.</AppText>
      </Section>

      <Section title="성경 통독">
        <AppText>홈의 [성경 통독]에서 성경 전체·구약·신약 가운데 하나를 고르면, 날마다 오늘 읽을 말씀을 알려 드려요.</AppText>
        <AppText>장을 열어 읽으면 저절로 읽은 것으로 세요. 며칠 빠져도 읽던 곳부터 이어서 읽으면 돼요.</AppText>
      </Section>

      <Section title="글씨와 화면, 목소리">
        <AppText>[내 정보] → [화면 설정]에서 본문 글자 크기(6단계), 줄 간격, 글꼴, 절 번호, 바탕색을 바꿔요.</AppText>
        <AppText>[내 정보] → [목소리]에서 듣기 목소리를 골라요. 누르면 그 목소리로 한 줄 읽어 드려요.</AppText>
      </Section>

      <Section title="문의">
        <AppText>궁금한 점이나 불편한 점은 이메일로 알려 주세요.</AppText>
        <AppText variant="ui-button" selectable>
          {CONTACT_EMAIL}
        </AppText>
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-4'] },
  section: { gap: spacing['space-2'], paddingTop: spacing['space-3'], borderTopWidth: 1 },
  first: { paddingTop: 0, borderTopWidth: 0 },
});

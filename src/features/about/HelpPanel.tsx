/**
 * 도움말(설정 > 도움말). 쓰는 방법. 자주 묻는 질문은 따로(FaqPanel).
 * 버튼 이름은 앱 화면과 똑같이 쓴다. 화면을 바꾸면 이 글도 함께 고친다(docs/site/google-sites.md와 같은 내용).
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { ListGroup } from '@/ui/ListGroup';
import { spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

/** 문의 이메일(개인정보 처리방침과 같다) */
const CONTACT_EMAIL = 'kimsung01265@gmail.com';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
const OpenContext = createContext<{ open: string | null; toggle: (title: string) => void }>({ open: null, toggle: () => {} });

/** 펼치는 한 줄: 아이콘 칸, 제목, 꺾쇠. 누르면 그 아래에 설명이 나온다(한 번에 하나). */
function Section({ title, icon, children }: { title: string; icon: IconName; children: ReactNode }) {
  const { c } = useTheme();
  const { open, toggle } = useContext(OpenContext);
  const on = open === title;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={on ? '누르면 설명을 접어요' : '누르면 설명을 펼쳐요'}
        accessibilityState={{ expanded: on }}
        onPress={() => toggle(title)}
        style={({ pressed }) => [styles.head, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={[styles.tile, { backgroundColor: on ? c['primary-soft'] : c.sepia }]}>
          <MaterialCommunityIcons name={icon} size={20} color={on ? c.focus : c.ink} />
        </View>
        <AppText variant="ui-button" style={styles.grow}>
          {title}
        </AppText>
        <MaterialCommunityIcons name={on ? 'chevron-up' : 'chevron-down'} size={22} color={c['ink-muted']} />
      </Pressable>
      {on ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

export function HelpPanel() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <OpenContext.Provider value={{ open, toggle: (title) => setOpen(open === title ? null : title) }}>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.hint}>
        궁금한 것을 누르면 펼쳐져요.
      </AppText>
      <ListGroup>
      <Section icon="view-grid-outline" title="아래 네 칸">
        <AppText>• 오늘: 이어 읽기, 이번 주 읽은 날, 오늘의 통독, 오늘의 말씀. 오른쪽 위 동그란 단추가 [설정]</AppText>
        <AppText>• 성경: 성경 고르기, 장·절로 바로 가기, 말씀 검색</AppText>
        <AppText>• 듣기: 읽던 곳부터 듣기, 앞 절·다음 절, 빠르기</AppText>
        <AppText>• 기록: 형광펜·메모·책갈피 모아 보기</AppText>
        <AppText>어느 화면에서든 왼쪽 위의 ‹(뒤로 가기)를 누르면 방금 있던 화면으로 돌아가요.</AppText>
      </Section>

      <Section icon="book-open-variant" title="성경 읽기">
        <AppText>[성경]에서 책을 고르고 장 번호를 누르면 바로 읽어요. 특정 절로 가려면 [절로 바로 가기]를 펴서 장과 절을 고르세요.</AppText>
        <AppText>본문 아래 떠 있는 바의 양쪽 장 번호를 누르면 이전 장·다음 장으로 넘어가요. 위의 책 이름을 누르면 다른 장을 고를 수 있어요.</AppText>
        <AppText>[성경] 맨 위 칸에 ‘요 3:16’처럼 쓰고 [이동]을 누르면 그 말씀으로 바로 가요.</AppText>
      </Section>

      <Section icon="headphones" title="소리로 듣기">
        <AppText>본문 아래 가운데 [여기부터 듣기]를 누르면 화면 맨 위에 보이는 절부터 읽어요. 읽는 동안에는 [멈추기]로 바뀌어요.</AppText>
        <AppText>특정 절부터 듣고 싶으면 그 절을 누르고 메뉴에서 [여기부터 듣기]를 고르세요.</AppText>
        <AppText>[듣기]의 [잠들기 전 끄기]에서 15분·30분·60분을 고르면 그 시간 뒤에 저절로 멈춰요.</AppText>
        <AppText>아래 [듣기] 칸에서는 지금 읽는 절을 크게 보고, 앞 절·다음 절로 옮기고, 빠르기를 바꿀 수 있어요. 다른 화면으로 가도 계속 읽어요.</AppText>
        <AppText>장이 끝나면 다음 장으로 넘어가 이어서 읽고, 화면을 꺼도 계속 들을 수 있어요.</AppText>
        <AppText>휴대폰 음성에는 ‘잠깐 멈춤’이 없어요. [멈추기] 뒤에 다시 들으면 처음(또는 고른 절)부터 읽어요.</AppText>
      </Section>

      <Section icon="bookmark-outline" title="책갈피·형광펜·메모">
        <AppText>본문에서 절을 누르면 메뉴가 올라와요.</AppText>
        <AppText>• 책갈피: 그 절을 저장해요. 다시 누르면 빠져요.</AppText>
        <AppText>• 형광펜: 노란색·초록색·파란색으로 칠해요.</AppText>
        <AppText>• 메모: 그 절에 내 생각을 적어요. 쓰는 대로 저장돼요.</AppText>
        <AppText>• 복사·공유: 말씀을 복사하거나 다른 앱으로 보내요.</AppText>
        <AppText>• 여기부터 듣기: 그 절부터 소리로 읽어요.</AppText>
        <AppText>남긴 기록은 [기록]에서 모아 볼 수 있어요. 지운 뒤 10초 안에 [되돌리기]를 누르면 다시 살아나요.</AppText>
      </Section>

      <Section icon="magnify" title="말씀 검색">
        <AppText>[성경]이나 본문 오른쪽 위의 돋보기([검색])를 누르고, 낱말을 쓴 뒤 [찾기]를 누르세요. 찾은 낱말은 노랗게 표시돼요.</AppText>
        <AppText>결과가 많으면 [전체]·[구약]·[신약]으로 좁힐 수 있어요. 입력칸 안 [지우기]를 누르면 처음으로 돌아가요.</AppText>
      </Section>

      <Section icon="calendar-month-outline" title="통독과 습관">
        <AppText>[오늘]의 [이번 주]에는 이번 주에 읽은 날과 며칠째 이어 읽는지가 보여요. 누르면 이번 달 달력을 볼 수 있어요.</AppText>
        <AppText>그 화면의 [매일 알림]을 켜면 고른 시각에 날마다 알려 드려요. 알림은 이 휴대폰 안에서만 울려요.</AppText>
        <AppText>[오늘]의 [성경 통독]에서 성경 전체·구약·신약 가운데 하나를 고르면, 날마다 오늘 읽을 말씀을 알려 드려요.</AppText>
        <AppText>장을 열어 읽으면 저절로 읽은 것으로 세요. 며칠 빠져도 읽던 곳부터 이어서 읽으면 돼요.</AppText>
      </Section>

      <Section icon="tray-arrow-up" title="기록 백업">
        <AppText>기록은 이 휴대폰 안에만 있어요. 휴대폰을 바꾸거나 앱을 지우면 사라져요.</AppText>
        <AppText>[오늘] → [설정] → [기록 백업] → [기록 내보내기]를 누르면 책갈피·형광펜·메모·읽은 기록이 파일 하나에 담겨요. 내 파일이나 드라이브에 두세요.</AppText>
        <AppText>새 휴대폰에서는 같은 화면의 [백업 파일에서 되살리기]로 그 파일을 고르면 돼요. 있던 기록은 지워지지 않고 합쳐져요.</AppText>
      </Section>

      <Section icon="format-size" title="글씨와 화면, 목소리">
        <AppText>[오늘] → [설정] → [화면 설정]에서 본문 글자 크기(6단계), 줄 간격, 글꼴, 절 번호, 바탕색을 바꿔요.</AppText>
        <AppText>[오늘] → [설정] → [목소리]에서 듣기 목소리를 골라요. 누르면 그 목소리로 한 줄 읽어 드려요.</AppText>
      </Section>

      <Section icon="email-outline" title="문의">
        <AppText>궁금한 점이나 불편한 점은 이메일로 알려 주세요.</AppText>
        <AppText variant="ui-button" selectable>
          {CONTACT_EMAIL}
        </AppText>
      </Section>
      </ListGroup>
    </OpenContext.Provider>
  );
}

const styles = StyleSheet.create({
  hint: { marginHorizontal: spacing['space-1'], marginBottom: spacing['space-2'] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: 56, paddingVertical: 6, paddingHorizontal: 14 },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  body: { gap: spacing['space-2'], paddingLeft: 60, paddingRight: spacing['space-4'], paddingBottom: spacing['space-4'] },
});

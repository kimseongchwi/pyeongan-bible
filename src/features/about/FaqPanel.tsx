/**
 * 자주 묻는 질문(내 정보 > 자주 묻는 질문). 질문만 늘어놓고, 누르면 그 아래에 답을 펼친다(한 번에 하나).
 * 답의 사실은 도움말·개인정보 처리방침과 같다. 화면을 바꾸면 함께 고친다.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { radius, size, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

const FAQ: { q: string; a: string }[] = [
  { q: '인터넷이 없어도 되나요?', a: '네. 성경 본문이 앱 안에 들어 있어서 인터넷 없이도 읽고 찾을 수 있어요.' },
  { q: '회원 가입이나 광고가 있나요?', a: '없어요. 앱을 받으면 바로 쓰시면 돼요.' },
  {
    q: "목소리가 '휴대폰 설정 목소리'만 보여요.",
    a: "휴대폰 설정의 '텍스트 음성 변환(TTS)'에서 Google 음성 엔진을 고르고 한국어 음성을 내려받으면 더 많은 목소리가 나와요. 메뉴 이름은 휴대폰마다 달라요.",
  },
  {
    q: '듣기가 중간에 멈춰요.',
    a: "휴대폰의 절전 기능이 앱을 멈추게 할 수 있어요. 휴대폰 설정에서 평안성경의 배터리 사용을 '제한 없음'으로 바꿔 보세요. 메뉴 이름은 휴대폰마다 달라요.",
  },
  {
    q: '휴대폰을 바꾸면 기록이 옮겨지나요?',
    a: '휴대폰의 Google 백업이 켜져 있으면 새 휴대폰으로 옮겨질 수 있어요(휴대폰마다 달라요). 기록을 파일로 옮기는 기능은 준비 중이에요.',
  },
  {
    q: '교회에서 보는 성경과 글자가 조금 달라요.',
    a: '앱의 본문은 개역한글판(1961)을 바탕으로 했어요. 요즘 많이 쓰는 개역개정판과는 다른 번역이에요. 또 본문 파일이 대한성서공회에서 받은 것이 아니라서, 맞춤법·띄어쓰기와 몇몇 낱말이 같은 개역한글판 책과 다를 수 있어요(예: 할찌라도 → 할지라도, 요한복음 3장 22절 침례/세례). 자세한 내용은 [내 정보] → [앱 정보] → [성경 본문 출처]에서 보세요.',
  },
  { q: '글씨를 더 크게 볼 수 있나요?', a: '[내 정보] → [화면 설정]에서 본문 글자를 6단계까지 키울 수 있어요. 줄 간격도 넓힐 수 있어요.' },
  { q: '지운 책갈피·메모를 되살릴 수 있나요?', a: '지운 뒤 10초 동안 아래에 나오는 [되돌리기]를 누르면 다시 살아나요.' },
];

export function FaqPanel() {
  const { c } = useTheme();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <View style={styles.page}>
      {FAQ.map((item, i) => {
        const on = open === i;
        return (
          <View key={item.q} style={[styles.item, { borderColor: on ? c.primary : c['line-strong'], backgroundColor: c.surface }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.q}
              accessibilityHint={on ? '누르면 답을 접어요' : '누르면 답을 펼쳐요'}
              accessibilityState={{ expanded: on }}
              onPress={() => setOpen(on ? null : i)}
              style={({ pressed }) => [styles.head, { opacity: pressed ? 0.85 : 1 }]}>
              <AppText variant="ui-button" style={styles.grow}>
                {item.q}
              </AppText>
              <MaterialCommunityIcons name={on ? 'chevron-up' : 'chevron-down'} size={26} color={c['ink-muted']} />
            </Pressable>
            {on ? <AppText style={[styles.answer, { borderTopColor: c.line }]}>{item.a}</AppText> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'] },
  item: { borderWidth: 2, borderRadius: radius['radius-md'], overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['space-3'], minHeight: size['touch-primary'], paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'] },
  grow: { flex: 1 },
  answer: { paddingHorizontal: spacing['space-4'], paddingVertical: spacing['space-3'], borderTopWidth: 1 },
});

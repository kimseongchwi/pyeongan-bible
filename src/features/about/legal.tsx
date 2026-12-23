/**
 * 더보기·앱 정보 아래 글: 개인정보 처리방침, 이용약관, 성경 본문 출처. 방침·약관은 카드로 나누지 않고 흰 바탕 한 장에 제1조부터 이어서 보여 준다(2026-12-23, 로컬 사이트와 같은 모양). 개인정보 처리방침과 이용약관의 글은 legalText.json에 있고, 로컬 사이트(tools/site/build.js)도 그 파일을 읽는다.
 * 개인정보 처리방침은 개인정보 보호법 제30조의 항목 순서를, 이용약관은 조문 형식을 따른다(2026-12-22). (오픈소스 라이선스는 LicensesList.tsx)
 * 2026-12-23 대조: 법 제30조제1항 각 호와 시행령 제31조제1항 각 호(국가법령정보센터, 법률 제21445호·대통령령 제36804호)의 항목은 모두 있다. 구제 기관 연락처는 개인정보보호위원회 처리방침(2026-11-09 적용)과 맞췄다.
 *   개인정보보호위원회 「개인정보 처리방침 작성지침」(2026.4.)과도 대조했다: 필수 항목은 모두 있고, 구제 기관 예시(3곳)와 같다. 변경 항목에 이전 방침 공개를 더했다.
 *   남은 것: 보호책임자 성명(지침은 전화번호와 전자우편 모두 권장), 차례(권장), 누리집 게재.
 * 확인한 사실만 쓴다(2026-11-21 확인).
 * - 휴대폰에 저장하는 것: src/data/user/migrations.ts의 표(읽던 위치·읽은 기록·책갈피·형광펜·메모·최근 검색어·통독 계획·설정).
 * - 지운 책갈피·형광펜·메모는 30일 뒤 실제로 지운다(src/data/user/records.ts purgeDeleted).
 * - 서버·로그인·광고·분석 SDK가 없다(CLAUDE.md, package.json).
 * - Android 자동 백업: Expo는 android.allowBackup을 따로 정하지 않으면 켠다(node_modules/@expo/config-plugins AllowBackup.js).
 * - 저작권: 대한성서공회 저작권안내 표 "성경전서 개역한글판(1961) 2011년 12월 31일 저작재산권 보호기간 소멸".
 * - 본문 파일: data/sources/KorRV/SOURCE.md(위키문헌 판, 맞춤법·띄어쓰기가 대한성서공회 웹 본문과 다른 곳이 있다).
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { spacing } from '@/ui/tokens';

import { Fold, FoldGroup } from './Fold';
import legalText from './legalText.json';

/** 문의 이메일 */
const CONTACT_EMAIL = legalText.contact;

type LegalDoc = { date: string; lead: string; sections: { title: string; body: (string | string[])[] }[] };

/** 조문 형식의 글 한 편(개인정보 처리방침·이용약관). 글은 legalText.json에 있고 로컬 사이트(tools/site/build.js)도 같은 파일을 읽는다. */
function LegalDocument({ doc }: { doc: LegalDoc }) {
  const fill = (text: string) => text.replace('{contact}', legalText.contact).replace('{date}', doc.date);
  return (
    <View style={styles.page}>
      {doc.lead ? (
        <AppText tone="ink-muted" style={styles.lead}>
          {doc.lead}
        </AppText>
      ) : null}
      <Card style={styles.sheet}>
        {doc.sections.map((section) => (
          <View key={section.title} style={styles.section}>
          <AppText variant="ui-title" accessibilityRole="header">
            {section.title}
          </AppText>
          {section.body.map((part, j) =>
            typeof part === 'string' ? (
              <AppText key={j}>{fill(part)}</AppText>
            ) : (
              <View key={j} style={styles.list}>
                {part.map((item, k) => (
                  <View key={k} style={styles.item}>
                    <AppText>{k + 1}.</AppText>
                    <AppText style={styles.grow}>{fill(item)}</AppText>
                  </View>
                ))}
              </View>
            ),
          )}
          </View>
        ))}
      </Card>
    </View>
  );
}

export function PrivacyPolicy() {
  return <LegalDocument doc={legalText.privacy} />;
}

/** 이용약관. 법률가가 검토한 글이 아닌 초안이다(2026-12-22). */
export function TermsOfUse() {
  return <LegalDocument doc={legalText.terms} />;
}

export function SourceInfo() {
  return (
    <View>
      <FoldGroup plain hint="제목을 누르면 펼쳐져요.">
      <Fold title="번역본">
        <AppText>대한성서공회가 번역해 1961년에 펴낸 개역한글판을 바탕으로 한 본문이에요.</AppText>
        <AppText>대한성서공회 저작권 안내에 따르면 저작재산권 보호기간이 2011년 12월 31일에 끝났어요.</AppText>
      </Fold>
      <Fold title="본문 파일">
        <AppText>위키문헌의 「개역한글판」을 옮긴 CrossWire 성서공회의 KorRV 2.0.1(공공 자료)을 썼어요. 대한성서공회에서 직접 받은 파일이 아니에요.</AppText>
        <AppText>그래서 대한성서공회에서 펴낸 책이나 웹 본문과 다른 곳이 있어요. 맞춤법·띄어쓰기가 지금 표기로 된 곳(예: 할찌라도 → 할지라도)이 있고, 몇몇 낱말과 글자가 다른 곳도 있어요(예: 요한복음 3장 22절의 &quot;침례&quot;는 대한성서공회 본문에는 &quot;세례&quot;로 되어 있어요).</AppText>
        <AppText>다른 곳을 찾으면 아래 문의로 알려 주세요. 대한성서공회 본문과 맞추도록 고치고 있어요.</AppText>
      </Fold>
      <Fold title="앱에서 바꾼 것">
        <AppText>본문의 글자와 띄어쓰기는 받은 그대로 보여 줘요.</AppText>
        <AppText>듣기에서는 마디 끝에서 잠깐 쉬도록 읽을 때만 쉼표를 넣어요. 화면의 글자는 바꾸지 않아요.</AppText>
      </Fold>
      {CONTACT_EMAIL ? (
        <Fold title="문의">
          <AppText>{CONTACT_EMAIL}</AppText>
        </Fold>
      ) : null}
      </FoldGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-3'] },
  lead: { marginHorizontal: spacing['space-1'], marginBottom: spacing['space-1'] },
  sheet: { gap: spacing['space-6'] },
  section: { gap: spacing['space-2'] },
  list: { gap: spacing['space-1'] },
  item: { flexDirection: 'row', gap: spacing['space-2'] },
  grow: { flex: 1 },
});

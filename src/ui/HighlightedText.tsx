/** 찾은 낱말을 노란 바탕으로 칠해 보여 주는 글자(디자인 시스템 hl-yellow). 본문 글자는 바꾸지 않고 칠하기만 한다. */
import { Text } from 'react-native';

import { splitByTerms } from '@/lib/highlight';

import { AppText, type AppTextVariant } from './AppText';
import { useTheme } from './useTheme';

type Props = { text: string; terms: string[]; variant?: AppTextVariant };

export function HighlightedText({ text, terms, variant = 'ui-body' }: Props) {
  const { c } = useTheme();
  return (
    <AppText variant={variant}>
      {splitByTerms(text, terms).map((p, i) =>
        p.hit ? (
          <Text key={i} style={{ backgroundColor: c['hl-yellow'], color: c.ink }}>
            {p.part}
          </Text>
        ) : (
          p.part
        ),
      )}
    </AppText>
  );
}

/**
 * 글자 배율 규칙(2안, 2026-12-16).
 * - 본문(성경 절): 6단계(16/18/20/24/28/34), 기본 2단계(18). 큰 글씨는 단계를 올려 쓴다.
 * - 줄 간격: 보통 1.7 / 넓게 2.0 / 아주 넓게 2.3.
 * - 메뉴·버튼 글자: 토큰 크기 그대로 고정한다. 본문 단계를 바꿔도 그대로다.
 * - 휴대폰 자체 글자 크기 설정은 존중하되 겹쳐서 너무 커지지 않게 최대 1.3배까지만 더한다.
 */
import { readSteps, type, type TypeStyleName } from './tokens.ts';

export type ReadStep = 1 | 2 | 3 | 4 | 5 | 6;
export type LineSpacing = 'normal' | 'wide' | 'wider';

export const DEFAULT_READ_STEP: ReadStep = 2;
export const DEFAULT_LINE_SPACING: LineSpacing = 'normal';
export const MAX_SYSTEM_FONT_MULTIPLIER = 1.3;

const LINE_FACTORS: Record<LineSpacing, number> = { normal: 1.7, wide: 2.0, wider: 2.3 };

export const LINE_SPACING_LABELS: Record<LineSpacing, string> = { normal: '보통', wide: '넓게', wider: '아주 넓게' };

export type TextMetrics = { fontSize: number; lineHeight: number };

export function isReadStep(n: number): n is ReadStep {
  return Number.isInteger(n) && n >= 1 && n <= readSteps.length;
}

export function isLineSpacing(s: string): s is LineSpacing {
  return s in LINE_FACTORS;
}

/** 본문 글자 크기와 줄 높이 */
export function readMetrics(step: ReadStep, spacing: LineSpacing = DEFAULT_LINE_SPACING): TextMetrics {
  const fontSize = readSteps[step - 1];
  return { fontSize, lineHeight: Math.round(fontSize * LINE_FACTORS[spacing]) };
}

/** 절 번호: 본문을 따라 커진다(본문의 0.6배, 최소 12). 본문 18 → 12, 34 → 20. */
export function verseNumberMetrics(step: ReadStep): TextMetrics {
  const fontSize = Math.max(type['verse-number'].fontSize, Math.round(readSteps[step - 1] * 0.6));
  return { fontSize, lineHeight: fontSize };
}

export type UiTextName = Extract<TypeStyleName, 'ui-headline' | 'ui-title' | 'ui-button' | 'ui-body' | 'ui-caption' | 'verse-number'>;

/** 화면 글자(ui-*) 크기와 줄 높이: 토큰 그대로 */
export function uiMetrics(name: UiTextName): TextMetrics {
  const { fontSize, lineHeight } = type[name];
  return { fontSize, lineHeight };
}

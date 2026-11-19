/**
 * 글자 배율 규칙(디자인 시스템과 같다).
 * - 본문: 6단계(18/20/24/28/34/40), 기본 3단계(24), 줄 간격 1.7.
 * - 메뉴·버튼 글자: 보통 1.0 / 크게 1.15 / 아주 크게 1.3. 본문 단계를 올리면 화면 글자도 함께 커지도록
 *   본문 4단계 이상에서는 한 단계씩 더 키운다(최대 1.3).
 * - 휴대폰 자체 글자 크기 설정은 존중하되 겹쳐서 너무 커지지 않게 최대 1.3배까지만 더한다.
 */
import { readSteps, type, type TypeStyleName } from './tokens.ts';

export type ReadStep = 1 | 2 | 3 | 4 | 5 | 6;
export type UiScale = 'normal' | 'large' | 'xlarge';

export const DEFAULT_READ_STEP: ReadStep = 3;
export const DEFAULT_UI_SCALE: UiScale = 'normal';
export const MAX_SYSTEM_FONT_MULTIPLIER = 1.3;

const UI_FACTORS: Record<UiScale, number> = { normal: 1, large: 1.15, xlarge: 1.3 };
const UI_ORDER: UiScale[] = ['normal', 'large', 'xlarge'];

export const UI_SCALE_LABELS: Record<UiScale, string> = { normal: '보통', large: '크게', xlarge: '아주 크게' };

export type TextMetrics = { fontSize: number; lineHeight: number };

export function isReadStep(n: number): n is ReadStep {
  return Number.isInteger(n) && n >= 1 && n <= readSteps.length;
}

export function isUiScale(s: string): s is UiScale {
  return (UI_ORDER as string[]).includes(s);
}

/** 본문 글자 크기와 줄 높이 */
export function readMetrics(step: ReadStep): TextMetrics {
  const fontSize = readSteps[step - 1];
  return { fontSize, lineHeight: Math.round(fontSize * 1.7) };
}

/** 메뉴·버튼 글자에 곱할 배율. 본문을 4단계 이상으로 키우면 한 단계씩 더 키운다. */
export function uiFactor(uiScale: UiScale, step: ReadStep): number {
  const bump = step >= 5 ? 2 : step >= 4 ? 1 : 0;
  const index = Math.min(UI_ORDER.indexOf(uiScale) + bump, UI_ORDER.length - 1);
  return UI_FACTORS[UI_ORDER[index]];
}

/** 화면 글자(ui-*) 크기와 줄 높이 */
export type UiTextName = Extract<TypeStyleName, 'ui-headline' | 'ui-title' | 'ui-button' | 'ui-body' | 'verse-number'>;

export function uiMetrics(name: UiTextName, uiScale: UiScale, step: ReadStep): TextMetrics {
  const base = type[name];
  const f = uiFactor(uiScale, step);
  return { fontSize: Math.round(base.fontSize * f), lineHeight: Math.round(base.lineHeight * f) };
}

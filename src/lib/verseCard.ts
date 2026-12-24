/** 말씀 카드의 글자 크기(2026-12-23). 고른 단계에서 시작해, 절이 길수록 줄여 카드 안에 들어가게 한다. */
export type CardSize = 'small' | 'normal' | 'large';

const BASE: Record<CardSize, number> = { small: 18, normal: 21, large: 24 };
/** 가장 작은 글자(화면 글자의 '본문' 크기) */
const MIN = 15;

export function cardFontSize(size: CardSize, text: string): number {
  const length = Array.from(text).length;
  const shrink = length > 220 ? 6 : length > 160 ? 4 : length > 110 ? 2 : 0;
  return Math.max(MIN, BASE[size] - shrink);
}

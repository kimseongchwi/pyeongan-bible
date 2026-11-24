/**
 * 듣기 빠르기(순수 함수). 내 정보 > 목소리에서 0.1 단위로 고른다(2026-11-24 결정).
 * - 1.0이 휴대폰 기본 빠르기다. 기본값도 1.0이다.
 * - 0.1을 여러 번 더하면 0.30000000000000004처럼 어긋나므로, 늘 소수 첫째 자리로 맞춘다.
 * - 범위는 0.5~2.0이다(추정: 이보다 느리거나 빠르면 알아듣기 어렵다. 휴대폰에서 확인 전).
 */

export const MIN_RATE = 0.5;
export const MAX_RATE = 2.0;
export const RATE_STEP = 0.1;
export const DEFAULT_RATE = 1.0;

/** 범위 안으로 넣고 소수 첫째 자리로 맞춘다. 숫자가 아니면 기본값. */
export function clampRate(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_RATE;
  return Math.round(Math.min(MAX_RATE, Math.max(MIN_RATE, value)) * 10) / 10;
}

/** 저장한 글(user.db)을 빠르기로. 없거나 이상하면 기본값. */
export function parseRate(saved: string | null): number {
  if (saved === null || saved.trim() === '') return DEFAULT_RATE;
  return clampRate(Number(saved));
}

/** 한 단계(0.1) 더하거나 뺀다. */
export const stepRate = (rate: number, direction: 1 | -1): number => clampRate(rate + direction * RATE_STEP);

/** 화면에 보일 글. 항상 소수 첫째 자리까지(예: 1.0, 0.8). */
export const formatRate = (rate: number): string => clampRate(rate).toFixed(1);

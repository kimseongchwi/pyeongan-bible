/**
 * 매일 알림 시각(순수 함수, 2026-12-16). 시각은 하루의 분(0~1439)으로 다루고 30분 단위로 고른다. 기본은 오후 9시다.
 */
export const REMINDER_STEP = 30;
export const DEFAULT_REMINDER = 21 * 60;
const DAY = 24 * 60;

/** 범위 안, 30분 단위로 맞춘다. 숫자가 아니면 기본값. */
export function clampReminder(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_REMINDER;
  const wrapped = ((Math.round(minutes / REMINDER_STEP) * REMINDER_STEP) % DAY + DAY) % DAY;
  return wrapped;
}

/** 저장한 글(user.db)을 시각으로. 없거나 이상하면 기본값. */
export function parseReminder(saved: string | null): number {
  if (saved === null || saved.trim() === '') return DEFAULT_REMINDER;
  return clampReminder(Number(saved));
}

/** 30분 앞이나 뒤로. 자정을 넘으면 돌아온다. */
export const stepReminder = (minutes: number, direction: 1 | -1): number => clampReminder(minutes + direction * REMINDER_STEP);

/** "오후 9:00", "오전 6:30", "오후 12:00"(낮 12시), "오전 12:00"(자정) */
export function formatReminder(minutes: number): string {
  const m = clampReminder(minutes);
  const hour = Math.floor(m / 60);
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour < 12 ? '오전' : '오후'} ${hour12}:${String(m % 60).padStart(2, '0')}`;
}

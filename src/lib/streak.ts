/**
 * 매일 읽는 습관 계산(순수 함수, 2안). 날짜는 기기 날짜 'YYYY-MM-DD'로 다룬다.
 * - 이어 읽은 날 수: 오늘(오늘 아직 안 읽었으면 어제)부터 거슬러 올라가며 끊기지 않은 날 수.
 * - 이번 주: 일요일부터 토요일까지 7일.
 * - 달력: 그 달 1일의 요일만큼 앞을 비우고 날짜를 늘어놓는다.
 */

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** 끊기지 않고 이어 읽은 날 수. 오늘 아직 안 읽었어도 어제까지 이어졌으면 그 수를 돌려준다. */
export function streakDays(read: ReadonlySet<string>, today: Date): number {
  let day = read.has(dayKey(today)) ? today : addDays(today, -1);
  let count = 0;
  while (read.has(dayKey(day))) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export type WeekDay = { key: string; label: string; read: boolean; today: boolean; future: boolean };

/** 오늘이 든 주(일~토) */
export function weekOf(read: ReadonlySet<string>, today: Date): WeekDay[] {
  const start = addDays(today, -today.getDay());
  const todayKey = dayKey(today);
  return WEEKDAYS.map((label, i) => {
    const key = dayKey(addDays(start, i));
    return { key, label, read: read.has(key), today: key === todayKey, future: key > todayKey };
  });
}

/** 달력 칸: 앞의 빈칸은 null, 나머지는 날짜(1~말일). month는 1~12 */
export function monthCells(year: number, month: number): (number | null)[] {
  const blanks = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  return [...Array.from({ length: blanks }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

export const monthDayKey = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;

/** "12월 16일 수요일" */
export function todayTitle(date: Date): string {
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}요일`;
}

/** "오늘", "어제", "3일 전", "11월 2일" 같은 쉬운 날짜 표현. 날짜는 기기 시간대 기준이다. */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(then)) / 86_400_000);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  if (days < 7) return `${days}일 전`;
  if (then.getFullYear() === now.getFullYear()) return `${then.getMonth() + 1}월 ${then.getDate()}일`;
  return `${then.getFullYear()}년 ${then.getMonth() + 1}월 ${then.getDate()}일`;
}

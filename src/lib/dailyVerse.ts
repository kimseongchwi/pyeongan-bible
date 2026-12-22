/**
 * 오늘의 말씀(순수 함수, 2안). 널리 읽는 구절의 위치만 적어 두고, 글은 bible.db에서 읽는다(본문을 코드에 옮겨 적지 않는다).
 * 날마다 차례로 하나씩 돌아가며 보여 준다. 같은 날에는 늘 같은 구절이다.
 */
import type { VerseRef } from './vkey.ts';

const v = (book: number, chapter: number, verse: number): VerseRef => ({ book, chapter, verse });

export const DAILY_VERSES: VerseRef[] = [
  v(43, 3, 16), // 요한복음
  v(19, 23, 1), // 시편
  v(50, 4, 13), // 빌립보서
  v(20, 3, 5), // 잠언
  v(23, 41, 10), // 이사야
  v(45, 8, 28), // 로마서
  v(40, 11, 28), // 마태복음
  v(6, 1, 9), // 여호수아
  v(19, 119, 105),
  v(46, 13, 13), // 고린도전서
  v(24, 29, 11), // 예레미야
  v(40, 6, 33),
  v(50, 4, 6),
  v(19, 46, 1),
  v(43, 14, 6),
  v(45, 12, 2),
  v(48, 2, 20), // 갈라디아서
  v(58, 11, 1), // 히브리서
  v(62, 4, 8), // 요한일서
  v(19, 37, 5),
  v(20, 16, 9),
  v(23, 40, 31),
  v(40, 28, 20),
  v(43, 14, 27),
  v(55, 3, 16), // 디모데후서
  v(59, 1, 5), // 야고보서
  v(60, 5, 7), // 베드로전서
  v(19, 121, 1),
  v(25, 3, 22), // 예레미야애가
  v(33, 6, 8), // 미가
  v(43, 15, 5),
];

/** 그 날짜(기기 날짜)의 구절 */
export function dailyVerse(date: Date): VerseRef {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return DAILY_VERSES[((days % DAILY_VERSES.length) + DAILY_VERSES.length) % DAILY_VERSES.length];
}

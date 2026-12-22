/**
 * 성경 통독 계획(V1, 목업 ⑨). 화면·DB와 상관없는 순수 계산만 둔다.
 * - 계획은 읽을 장을 차례로 늘어놓은 목록과 날 수다. 장들을 날 수에 고르게 나눈다(그래서 하루 3장인 날과 4장인 날이 섞인다).
 * - 하루 못 읽어도 밀린 분량이 쌓이지 않는다: 계획을 시작한 뒤 아직 안 읽은 첫 장이 속한 '날'이 오늘 분량이다.
 * - 고르는 계획은 성경 전체·구약·신약 세 가지다(2026-11-21). 기간·하루 장 수는 화면에 쓰지 않는다. 구약은 하루 3장쯤으로 나눈다.
 */
import { BOOKS } from './books.ts';

export type PlanChapter = { book: number; chapter: number };
export type PlanInfo = { id: string; title: string; description: string; days: number; books: number[] };

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** 구약의 하루 분량(장) */
const PER_DAY = 3;
const chapterCount = (books: number[]) => books.reduce((sum, b) => sum + BOOKS[b - 1].chapters, 0);

/** 계획 고르기에 보이는 정해 둔 계획 */
export const PLANS: PlanInfo[] = [
  { id: 'bible-1y', title: '성경 전체', description: '창세기부터 요한계시록까지', days: 365, books: range(1, 66) },
  { id: 'ot', title: '구약', description: '창세기부터 말라기까지', days: Math.ceil(chapterCount(range(1, 39)) / PER_DAY), books: range(1, 39) },
  { id: 'nt-3m', title: '신약', description: '마태복음부터 요한계시록까지', days: 90, books: range(40, 66) },
];

/** 예전에 고를 수 있던 계획. 이미 시작한 사람을 위해 남겨 두고 고르기에는 보이지 않는다. */
const OLD_PLANS: PlanInfo[] = [{ id: 'pspr-2m', title: '시편·잠언', description: '시편과 잠언', days: 60, books: [19, 20] }];

export function planInfo(id: string): PlanInfo | undefined {
  return [...PLANS, ...OLD_PLANS].find((p) => p.id === id);
}

export function planChapters(plan: PlanInfo): PlanChapter[] {
  return plan.books.flatMap((book) => range(1, BOOKS[book - 1].chapters).map((chapter) => ({ book, chapter })));
}

/** day날(0부터)에 읽을 장의 위치 [시작, 끝) */
export function dayRange(total: number, days: number, day: number): [number, number] {
  return [Math.floor((day * total) / days), Math.floor(((day + 1) * total) / days)];
}

export type PlanProgress = {
  total: number;
  /** 계획 안에서 읽은 장 수 */
  done: number;
  /** 아직 안 읽은 첫 장의 위치(다 읽었으면 total) */
  next: number;
  /** 오늘 읽을 장들(다 읽었으면 빈 목록) */
  today: PlanChapter[];
  /** 오늘 분량 전체(이미 읽은 장도 든다). 다 읽었으면 빈 목록 */
  todayAll: PlanChapter[];
};

/** read: 계획을 시작한 뒤 읽은 장('책:장') */
export function planProgress(plan: PlanInfo, read: Set<string>): PlanProgress {
  const chapters = planChapters(plan);
  const isRead = (c: PlanChapter) => read.has(`${c.book}:${c.chapter}`);
  const done = chapters.filter(isRead).length;
  const next = chapters.findIndex((c) => !isRead(c));
  if (next < 0) return { total: chapters.length, done, next: chapters.length, today: [], todayAll: [] };
  const day = Math.floor((next * plan.days) / chapters.length);
  const [start, end] = dayRange(chapters.length, plan.days, day);
  // 오늘 분량: 안 읽은 첫 장부터 그날 분량 끝까지(그 사이 이미 읽은 장은 뺀다)
  const today = chapters.slice(next, Math.max(end, next + 1)).filter((c) => !isRead(c));
  return { total: chapters.length, done, next, today, todayAll: chapters.slice(start, Math.max(end, next + 1)) };
}

const unit = (book: number) => (BOOKS[book - 1].osis === 'Ps' ? '편' : '장');

/** "민수기 24~26장", "시편 1~3편", 책이 바뀌면 "레위기 27장 ~ 민수기 2장" */
export function portionTitle(chapters: PlanChapter[]): string {
  if (chapters.length === 0) return '';
  const first = chapters[0];
  const last = chapters[chapters.length - 1];
  const name = (b: number) => BOOKS[b - 1].name;
  if (first.book !== last.book) return `${name(first.book)} ${first.chapter}${unit(first.book)} ~ ${name(last.book)} ${last.chapter}${unit(last.book)}`;
  if (first.chapter === last.chapter) return `${name(first.book)} ${first.chapter}${unit(first.book)}`;
  return `${name(first.book)} ${first.chapter}~${last.chapter}${unit(first.book)}`;
}

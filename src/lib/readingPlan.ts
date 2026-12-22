/**
 * 성경 통독 계획(V1, 목업 ⑨). 화면·DB와 상관없는 순수 계산만 둔다.
 * - 계획은 읽을 장을 차례로 늘어놓은 목록과 날 수다. 장들을 날 수에 고르게 나눈다(그래서 하루 3장인 날과 4장인 날이 섞인다).
 * - 하루 못 읽어도 밀린 분량이 쌓이지 않는다: 계획을 시작한 뒤 아직 안 읽은 첫 장이 속한 '날'이 오늘 분량이다.
 * - 범위는 성경 전체·구약·신약 세 가지다(2026-11-21). 기간은 사용자가 하루 분량(1~5장)이나 날 수(30·90·180·365일)로 정한다(2026-12-22).
 *   정한 날 수는 계획 이름 뒤에 붙여 둔다: 'nt-3m@87'. '@'가 없는 옛 이름은 정해 둔 날 수(성경 전체 365·구약 310·신약 90)로 읽는다.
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
  const [base, custom] = id.split('@');
  const plan = [...PLANS, ...OLD_PLANS].find((p) => p.id === base);
  if (!plan || custom === undefined) return plan;
  const days = Number(custom);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return undefined;
  return { ...plan, id, days };
}

/** 고를 수 있는 하루 분량(장)과 기간(일) */
export const PACE_CHOICES = [1, 2, 3, 4, 5] as const;
export const PERIOD_CHOICES = [30, 90, 180, 365] as const;
const MAX_DAYS = 2000;

/** 범위(정해 둔 계획 이름)와 날 수로 계획 이름을 만든다. */
export function customPlanId(base: string, days: number): string {
  return `${base.split('@')[0]}@${days}`;
}

/** 하루 perDay장씩 읽으면 걸리는 날 수 */
export function daysForPace(plan: PlanInfo, perDay: number): number {
  return Math.ceil(chapterCount(plan.books) / perDay);
}

/** "하루 3장", 고르게 안 나뉘면 "하루 3~4장". 하루 n장으로 정해서 나온 날 수면(마지막 날만 모자람) "하루 n장"이다. */
export function paceText(plan: PlanInfo): string {
  const total = chapterCount(plan.books);
  const perDay = exactPace(total, plan.days);
  if (perDay) return `하루 ${perDay}장`;
  const low = Math.max(1, Math.floor(total / plan.days));
  const high = Math.max(1, Math.ceil(total / plan.days));
  return low === high ? `하루 ${low}장` : `하루 ${low}~${high}장`;
}

/** 오늘 분량을 포함해 남은 날 수(다 읽었으면 0). 밀려도 쌓이지 않으므로 남은 '날'만 센다. */
export function daysLeft(plan: PlanInfo, progress: PlanProgress): number {
  if (progress.next >= progress.total) return 0;
  return plan.days - dayOf(progress.total, plan.days, progress.next);
}

/** from에서 days일 뒤의 날짜를 "2027년 3월 18일"로 */
export function dateAfter(from: Date, days: number): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function planChapters(plan: PlanInfo): PlanChapter[] {
  return plan.books.flatMap((book) => range(1, BOOKS[book - 1].chapters).map((chapter) => ({ book, chapter })));
}

/** day날(0부터)에 읽을 장의 위치 [시작, 끝) */
export function dayRange(total: number, days: number, day: number): [number, number] {
  const perDay = exactPace(total, days);
  if (perDay) return [Math.min(total, day * perDay), Math.min(total, (day + 1) * perDay)];
  return [Math.floor((day * total) / days), Math.floor(((day + 1) * total) / days)];
}

/** 하루 n장으로 정해서 나온 날 수면 n(날마다 꼭 n장, 마지막 날만 모자람). 아니면 null(고르게 나눈다). */
function exactPace(total: number, days: number): number | null {
  const perDay = Math.ceil(total / days);
  return Math.ceil(total / perDay) === days ? perDay : null;
}

/** index번째 장(0부터)이 속한 날(0부터) */
function dayOf(total: number, days: number, index: number): number {
  const perDay = exactPace(total, days);
  return perDay ? Math.floor(index / perDay) : Math.floor((index * days) / total);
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
  const day = dayOf(chapters.length, plan.days, next);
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

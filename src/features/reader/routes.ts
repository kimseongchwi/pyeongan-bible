/**
 * 화면 이동 도우미. 본문 화면 주소: /read/<책>/<장>?v=<절>&from=<온 곳>
 * [뒤로 가기]는 늘 방금 있던 화면으로 간다(2026-11-20 결정). 다른 탭(홈·검색·내 정보)에서 본문을 열었으면
 * 성경 탭 안의 이전 화면이 아니라 그 탭으로 돌아가야 하므로, 온 곳을 주소에 함께 적어 둔다.
 */
import { router } from 'expo-router';

/** 본문을 연 다른 탭(또는 홈 탭의 통독 화면) */
export type Origin = '/' | '/search' | '/plan' | RecordsPath;

/** 내 정보 탭의 기록 화면 주소 */
export type RecordsPath = '/bookmarks' | '/highlights' | '/notes' | '/history';

const ORIGINS: readonly string[] = ['/', '/search', '/plan', '/bookmarks', '/highlights', '/notes', '/history'];

export function toOrigin(value: string | undefined): Origin | undefined {
  return value !== undefined && ORIGINS.includes(value) ? (value as Origin) : undefined;
}

type OpenOptions = { mode?: 'push' | 'replace'; from?: Origin };

export function openChapter(book: number, chapter: number, verse?: number, { mode = 'push', from }: OpenOptions = {}) {
  const params: Record<string, string> = { book: String(book), chapter: String(chapter) };
  if (verse) params.v = String(verse);
  if (from) params.from = from;
  const target = { pathname: '/read/[book]/[chapter]' as const, params: params as { book: string; chapter: string } };
  if (mode === 'replace') router.replace(target);
  else router.push(target);
}

export function openBook(book: number) {
  router.push({ pathname: '/book/[book]', params: { book: String(book) } });
}

/**
 * [뒤로 가기]: 다른 탭에서 왔으면 그 탭으로, 아니면 바로 앞 화면으로 간다.
 * 돌아갈 화면이 없으면(앱을 바로 이 화면으로 연 경우) fallback으로 간다.
 */
export function goBack(fallback: '/' | '/books' = '/', from?: Origin) {
  if (from) router.navigate(from);
  else if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

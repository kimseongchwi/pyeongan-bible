/** 화면 이동 도우미. 본문 화면 주소: /read/<책>/<장>?v=<절> */
import { router } from 'expo-router';

export function openChapter(book: number, chapter: number, verse?: number, mode: 'push' | 'replace' = 'push') {
  const target = {
    pathname: '/read/[book]/[chapter]' as const,
    params: verse ? { book: String(book), chapter: String(chapter), v: String(verse) } : { book: String(book), chapter: String(chapter) },
  };
  if (mode === 'replace') router.replace(target);
  else router.push(target);
}

export function openBook(book: number) {
  router.push({ pathname: '/book/[book]', params: { book: String(book) } });
}

/** 본문의 [← 장 목록]: 어디서 왔든 그 책의 장 고르기로 간다(성경 탭). */
export function openBookFromReader(book: number) {
  router.dismissTo({ pathname: '/book/[book]', params: { book: String(book) } });
}

/** 돌아갈 화면이 없으면(앱을 바로 이 화면으로 연 경우) 대신 갈 곳으로 간다. */
export function goBack(fallback: '/' | '/books' = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

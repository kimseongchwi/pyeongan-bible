/** 이전·다음 장 계산. 책의 끝에서는 다음 책 1장으로, 처음에서는 앞 책의 마지막 장으로 넘어간다. */
import { BOOKS } from './books.ts';

export type ChapterRef = { book: number; chapter: number };

export function nextChapter({ book, chapter }: ChapterRef): ChapterRef | null {
  if (chapter < BOOKS[book - 1].chapters) return { book, chapter: chapter + 1 };
  if (book < BOOKS.length) return { book: book + 1, chapter: 1 };
  return null;
}

export function prevChapter({ book, chapter }: ChapterRef): ChapterRef | null {
  if (chapter > 1) return { book, chapter: chapter - 1 };
  if (book > 1) return { book: book - 1, chapter: BOOKS[book - 2].chapters };
  return null;
}

/** "요한복음 3장", 시편은 "시편 23편" */
export function chapterTitle({ book, chapter }: ChapterRef): string {
  const b = BOOKS[book - 1];
  return `${b.name} ${chapter}${b.osis === 'Ps' ? '편' : '장'}`;
}

/** 읽은 말씀 줄의 제목: 읽던 절이 2절 이상이면 절까지 쓴다. "요한복음 3장 16절", 1절이면 "요한복음 3장" */
export function readTitle(ref: ChapterRef & { verse: number }): string {
  return ref.verse > 1 ? `${chapterTitle(ref)} ${ref.verse}절` : chapterTitle(ref);
}

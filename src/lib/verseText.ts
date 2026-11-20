/** 절 위치와 복사·보내기 글. 본문 글자는 바꾸지 않고, 끝에 위치와 번역본을 붙인다. */
import { BOOKS } from './books.ts';

/** "요한복음 3:16". 합친 절은 label 그대로("로마서 9:1-2") */
export function verseRef(book: number, chapter: number, label: string): string {
  return `${BOOKS[book - 1].name} ${chapter}:${label}`;
}

/** 복사·보내기에 쓰는 글 */
export function shareText(book: number, chapter: number, label: string, text: string): string {
  return `${text}\n(${verseRef(book, chapter, label)}, 개역한글판)`;
}

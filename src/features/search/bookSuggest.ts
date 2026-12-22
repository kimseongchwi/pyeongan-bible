/**
 * 검색 칸에 치는 글로 성경 책을 맞춘다(2026-12-22). "요한" → 요한복음·요한일서·요한이서·요한삼서·요한계시록.
 * 약칭이 똑같은 책이 맨 앞이고, 그다음은 이름·약칭·다른 이름이 그 글로 시작하는 책, 마지막은 이름에 그 글이 든 책이다(두 글자부터).
 * 같은 무리 안에서는 성경 순서다.
 */
import { BOOK_GROUPS, BOOKS } from '../../lib/books.ts';

export type BookSuggestion = { /** 책 번호 1~66 */ book: number; name: string; abbr: string; chapters: number; /** "신약 · 복음서" */ group: string };


function groupOf(book: number): string {
  const nt = book >= 40;
  const group = (nt ? BOOK_GROUPS.nt : BOOK_GROUPS.ot).find((g) => book >= g.from && book <= g.to);
  return `${nt ? '신약' : '구약'}${group ? ` · ${group.name}` : ''}`;
}

/** max: 돌려줄 책 수(검색 화면은 6권, 성경 탭은 모두). */
export function suggestBooks(input: string, max = 6): BookSuggestion[] {
  const text = input.normalize('NFKC').replace(/\s+/g, '');
  if (text === '') return [];
  const ranked: { book: number; rank: number }[] = [];
  BOOKS.forEach((b, i) => {
    const names = [b.name, b.abbr, ...(b.aliases ?? [])];
    let rank = -1;
    if (b.abbr === text || b.name === text) rank = 0;
    else if (names.some((n) => n.startsWith(text))) rank = 1;
    else if (text.length >= 2 && b.name.includes(text)) rank = 2;
    if (rank >= 0) ranked.push({ book: i + 1, rank });
  });
  return ranked
    .sort((a, b) => a.rank - b.rank || a.book - b.book)
    .slice(0, max)
    .map(({ book }) => {
      const b = BOOKS[book - 1];
      return { book, name: b.name, abbr: b.abbr, chapters: b.chapters, group: groupOf(book) };
    });
}

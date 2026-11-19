/**
 * 구절 키(vkey) = 책 × 1,000,000 + 장 × 1,000 + 절 (기획서 8장).
 * 책 번호는 1(창세기)~66(요한계시록), 장·절은 1~999.
 * 예: 요한복음(43) 3:16 → 43003016
 */
export type VerseRef = { book: number; chapter: number; verse: number };

export function toVkey({ book, chapter, verse }: VerseRef): number {
  if (!Number.isInteger(book) || book < 1 || book > 66) throw new RangeError(`책 번호가 범위를 벗어났어요: ${book}`);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 999) throw new RangeError(`장 번호가 범위를 벗어났어요: ${chapter}`);
  if (!Number.isInteger(verse) || verse < 1 || verse > 999) throw new RangeError(`절 번호가 범위를 벗어났어요: ${verse}`);
  return book * 1_000_000 + chapter * 1_000 + verse;
}

export function fromVkey(vkey: number): VerseRef {
  return {
    book: Math.floor(vkey / 1_000_000),
    chapter: Math.floor(vkey / 1_000) % 1_000,
    verse: vkey % 1_000,
  };
}

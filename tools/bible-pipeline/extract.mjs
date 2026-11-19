// KorRV(SWORD) → 책·장·절 구조. 머리 항목의 OSIS 표시(<div type="book">, <chapter>)로 경계를 찾는다.
// 본문 글자는 바꾸지 않는다. 태그만 따로 모아 보고서에 남긴다.
import { readTestament } from './sword.mjs';

// 시작 표시(sID)만 경계로 본다. 끝 표시(eID)는 앞 장의 마지막 절 뒤에 붙어 있다.
const BOOK_RE = /<div(?=[^>]*\ssID=)[^>]*osisID="([^"]+)"[^>]*type="book"/;
const CHAPTER_RE = /<chapter(?=[^>]*\ssID=)[^>]*osisID="([^".]+)\.(\d+)"/;

export function extract(moduleDir) {
  const books = [];
  const tags = new Map();
  for (const prefix of ['ot', 'nt']) {
    const entries = readTestament(moduleDir, prefix);
    let book = null;
    let chapter = null;
    for (const raw of entries.slice(2)) {
      const b = raw.match(BOOK_RE);
      if (b) {
        book = { osis: b[1], chapters: [] };
        books.push(book);
        chapter = null;
      }
      const c = raw.match(CHAPTER_RE);
      if (c) {
        if (!book || c[1] !== book.osis) throw new Error(`장 머리가 책과 맞지 않음: ${raw}`);
        chapter = [];
        book.chapters.push(chapter);
        if (book.chapters.length !== Number(c[2])) throw new Error(`장 번호가 이어지지 않음: ${raw}`);
      }
      if (b || c) continue;
      if (!chapter) throw new Error(`장 밖의 절: ${raw.slice(0, 80)}`);
      for (const t of raw.matchAll(/<\/?([a-zA-Z]+)[^>]*>/g)) tags.set(t[1], (tags.get(t[1]) ?? 0) + 1);
      chapter.push(raw);
    }
  }
  return { books, tags };
}

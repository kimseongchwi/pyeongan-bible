/**
 * 낱말 검색. 한국어는 낱말에 조사가 붙어("사랑하사", "사랑은") 색인(FTS) 앞머리 검색으로는 빠지는 구절이 생기므로,
 * 본문 어디에 있든 찾는 부분 문자열 검색(instr)을 쓴다. 31,083절이라 휴대폰에서도 빠르다.
 * 띄어 쓴 여러 낱말은 모두 들어 있는 절만 찾는다(그리고).
 */
import type { Db } from '../db.ts';

export type Testament = 'all' | 'ot' | 'nt';

export type SearchHit = { vkey: number; label: string; text: string };

/** 검색어를 낱말로 나눈다. 빈칸이 여럿이어도 된다. */
export function searchTerms(query: string): string[] {
  return query.normalize('NFC').trim().split(/\s+/).filter(Boolean);
}

function where(terms: string[], testament: Testament, book?: number): { sql: string; params: (string | number)[] } {
  const parts = terms.map(() => 'instr(text, ?) > 0');
  const params: (string | number)[] = [...terms];
  if (testament === 'ot') parts.push('vkey < 40000000');
  if (testament === 'nt') parts.push('vkey >= 40000000');
  if (book) {
    parts.push('vkey BETWEEN ? AND ?');
    params.push(book * 1_000_000, book * 1_000_000 + 999_999);
  }
  return { sql: parts.join(' AND '), params };
}

/** book을 주면 그 책 안에서만 센다. */
export async function countVerses(db: Db, query: string, testament: Testament = 'all', book?: number): Promise<number> {
  const terms = searchTerms(query);
  if (terms.length === 0) return 0;
  const w = where(terms, testament, book);
  const row = await db.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM verses WHERE omitted = 0 AND ${w.sql}`, ...w.params);
  return row?.n ?? 0;
}

/** 책마다 찾은 구절 수(성경 순서, 하나도 없는 책은 뺀다). 결과를 책으로 좁히는 칸에 쓴다(2026-12-23). */
export async function countByBook(db: Db, query: string, testament: Testament = 'all'): Promise<{ book: number; count: number }[]> {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const w = where(terms, testament);
  return db.getAllAsync<{ book: number; count: number }>(
    `SELECT vkey / 1000000 AS book, count(*) AS count FROM verses WHERE omitted = 0 AND ${w.sql} GROUP BY vkey / 1000000 ORDER BY book`,
    ...w.params,
  );
}

/** 성경 순서대로 limit개씩. book을 주면 그 책 안에서만 찾는다. */
export async function searchVerses(db: Db, query: string, testament: Testament = 'all', limit = 50, offset = 0, book?: number): Promise<SearchHit[]> {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const w = where(terms, testament, book);
  return db.getAllAsync<SearchHit>(
    `SELECT vkey, label, text FROM verses WHERE omitted = 0 AND ${w.sql} ORDER BY vkey LIMIT ? OFFSET ?`,
    ...w.params,
    limit,
    offset,
  );
}

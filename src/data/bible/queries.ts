/** bible.db(읽기 전용) 조회. SQLite에 접근하는 곳은 src/data뿐이다. */
import type { Db } from '../db.ts';

/** 장절 해석기(src/features/search)의 결과와 같은 모양. 의존 방향 때문에 여기서 따로 정의한다. */
export type VerseQuery = { book: number; chapter?: number; verse?: number };

export type VerseRow = {
  vkey: number;
  verse: number;
  /** 화면에 보이는 절 번호. 합친 절은 "1-2" */
  label: string;
  text: string;
  /** 시편 표제처럼 절 앞에 붙는 제목 */
  title: string | null;
  /** 개역한글에 "(없음)"으로 표시되는 절이면 1 */
  omitted: number;
};

const chapterRange = (book: number, chapter: number): [number, number] => [book * 1_000_000 + chapter * 1_000, book * 1_000_000 + chapter * 1_000 + 999];

export async function getChapter(db: Db, book: number, chapter: number): Promise<VerseRow[]> {
  const [from, to] = chapterRange(book, chapter);
  return db.getAllAsync<VerseRow>(
    'SELECT vkey, verse, label, text, title, omitted FROM verses WHERE vkey BETWEEN ? AND ? ORDER BY vkey',
    from,
    to,
  );
}

export async function getVerse(db: Db, vkey: number): Promise<VerseRow | null> {
  return db.getFirstAsync<VerseRow>('SELECT vkey, verse, label, text, title, omitted FROM verses WHERE vkey = ?', vkey);
}

/** 여러 절을 한 번에 읽는다(책갈피 목록 등). 없는 키는 빠진다. */
export async function getVersesByKeys(db: Db, vkeys: number[]): Promise<Map<number, VerseRow>> {
  const out = new Map<number, VerseRow>();
  const keys = [...new Set(vkeys)];
  for (let i = 0; i < keys.length; i += 500) {
    const part = keys.slice(i, i + 500);
    const rows = await db.getAllAsync<VerseRow>(
      `SELECT vkey, verse, label, text, title, omitted FROM verses WHERE vkey IN (${part.map(() => '?').join(',')})`,
      ...part,
    );
    for (const r of rows) out.set(r.vkey, r);
  }
  return out;
}

/**
 * 해석한 장절을 실제 행으로 찾는다.
 * - 절이 없으면 그 장의 첫 절.
 * - 합친 절(롬 9:2)은 그 절을 품은 행(롬 9:1-2).
 * - 그 장에 없는 절 번호면 null.
 */
export async function findVerse(db: Db, ref: VerseQuery): Promise<VerseRow | null> {
  if (ref.chapter === undefined) return null;
  const [from, to] = chapterRange(ref.book, ref.chapter);
  if (ref.verse === undefined) {
    return db.getFirstAsync<VerseRow>('SELECT vkey, verse, label, text, title, omitted FROM verses WHERE vkey BETWEEN ? AND ? ORDER BY vkey LIMIT 1', from, to);
  }
  const row = await db.getFirstAsync<VerseRow>(
    'SELECT vkey, verse, label, text, title, omitted FROM verses WHERE vkey BETWEEN ? AND ? ORDER BY vkey DESC LIMIT 1',
    from,
    from + ref.verse,
  );
  if (!row) return null;
  const last = Number(row.label.split('-').pop());
  return ref.verse <= last ? row : null;
}

export async function getMeta(db: Db): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM meta');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

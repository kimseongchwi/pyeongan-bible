/**
 * user.db 기록: 설정, 읽던 위치, 읽은 장, 책갈피.
 * 지우기는 deleted_at만 채운다(되돌리기 10초, 휴지통 30일). purgeDeleted가 30일 지난 것을 실제로 지운다.
 * 시간은 테스트를 위해 now(ISO 문자열)로 받는다.
 */
import type { Db } from '../db.ts';

const nowIso = () => new Date().toISOString();

// 설정
export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value);
}

// 읽던 위치와 읽은 장
export async function getLastPosition(db: Db): Promise<{ vkey: number; updatedAt: string } | null> {
  const row = await db.getFirstAsync<{ vkey: number; updated_at: string }>('SELECT vkey, updated_at FROM reading_position WHERE id = 1');
  return row ? { vkey: row.vkey, updatedAt: row.updated_at } : null;
}

export async function setLastPosition(db: Db, vkey: number, now = nowIso()): Promise<void> {
  await db.runAsync(
    'INSERT INTO reading_position (id, vkey, updated_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET vkey = excluded.vkey, updated_at = excluded.updated_at',
    vkey,
    now,
  );
  const book = Math.floor(vkey / 1_000_000);
  const chapter = Math.floor(vkey / 1_000) % 1_000;
  await db.runAsync(
    'INSERT INTO reading_history (book, chapter, read_at) VALUES (?, ?, ?) ON CONFLICT (book, chapter) DO UPDATE SET read_at = excluded.read_at',
    book,
    chapter,
    now,
  );
}

export async function listRecentChapters(db: Db, limit = 20): Promise<{ book: number; chapter: number; readAt: string }[]> {
  const rows = await db.getAllAsync<{ book: number; chapter: number; read_at: string }>(
    'SELECT book, chapter, read_at FROM reading_history ORDER BY read_at DESC LIMIT ?',
    limit,
  );
  return rows.map((r) => ({ book: r.book, chapter: r.chapter, readAt: r.read_at }));
}

// 책갈피
export type Bookmark = { id: number; vkey: number; createdAt: string };

/** 같은 절에 살아 있는 책갈피가 있으면 그것을 돌려준다(중복으로 만들지 않는다). */
export async function addBookmark(db: Db, vkey: number, now = nowIso()): Promise<number> {
  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM bookmarks WHERE vkey = ? AND deleted_at IS NULL', vkey);
  if (existing) return existing.id;
  const result = await db.runAsync('INSERT INTO bookmarks (vkey, created_at) VALUES (?, ?)', vkey, now);
  return result.lastInsertRowId;
}

export async function removeBookmark(db: Db, id: number, now = nowIso()): Promise<void> {
  await db.runAsync('UPDATE bookmarks SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', now, id);
}

/** 되돌리기 */
export async function restoreBookmark(db: Db, id: number): Promise<void> {
  await db.runAsync('UPDATE bookmarks SET deleted_at = NULL WHERE id = ?', id);
}

export async function listBookmarks(db: Db): Promise<Bookmark[]> {
  const rows = await db.getAllAsync<{ id: number; vkey: number; created_at: string }>(
    'SELECT id, vkey, created_at FROM bookmarks WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC',
  );
  return rows.map((r) => ({ id: r.id, vkey: r.vkey, createdAt: r.created_at }));
}

/** 한 장 안에서 책갈피가 있는 절: vkey → 책갈피 id */
export async function chapterBookmarks(db: Db, book: number, chapter: number): Promise<Map<number, number>> {
  const from = book * 1_000_000 + chapter * 1_000;
  const rows = await db.getAllAsync<{ id: number; vkey: number }>(
    'SELECT id, vkey FROM bookmarks WHERE vkey BETWEEN ? AND ? AND deleted_at IS NULL',
    from,
    from + 999,
  );
  return new Map(rows.map((r) => [r.vkey, r.id]));
}

// 최근에 찾은 낱말
export type RecentSearch = { query: string; searchedAt: string };

/** 같은 낱말을 다시 찾으면 맨 앞으로 올린다. 오래된 것은 keep개만 남긴다. */
export async function addRecentSearch(db: Db, query: string, now = nowIso(), keep = 20): Promise<void> {
  const q = query.trim();
  if (!q) return;
  await db.runAsync(
    'INSERT INTO search_history (query, searched_at) VALUES (?, ?) ON CONFLICT (query) DO UPDATE SET searched_at = excluded.searched_at',
    q,
    now,
  );
  await db.runAsync(
    'DELETE FROM search_history WHERE query NOT IN (SELECT query FROM search_history ORDER BY searched_at DESC LIMIT ?)',
    keep,
  );
}

export async function listRecentSearches(db: Db, limit = 5): Promise<RecentSearch[]> {
  const rows = await db.getAllAsync<{ query: string; searched_at: string }>(
    'SELECT query, searched_at FROM search_history ORDER BY searched_at DESC LIMIT ?',
    limit,
  );
  return rows.map((r) => ({ query: r.query, searchedAt: r.searched_at }));
}

/** 모두 지우고, [되돌리기]에 쓸 수 있게 지운 것을 돌려준다. */
export async function clearRecentSearches(db: Db): Promise<RecentSearch[]> {
  const all = await listRecentSearches(db, 1000);
  await db.runAsync('DELETE FROM search_history');
  return all;
}

/** 되돌리기 */
export async function restoreRecentSearches(db: Db, items: RecentSearch[]): Promise<void> {
  for (const s of items) {
    await db.runAsync('INSERT OR REPLACE INTO search_history (query, searched_at) VALUES (?, ?)', s.query, s.searchedAt);
  }
}

/** 지운 지 days일이 지난 기록을 실제로 지운다. */
export async function purgeDeleted(db: Db, now = nowIso(), days = 30): Promise<number> {
  const cutoff = new Date(Date.parse(now) - days * 24 * 60 * 60 * 1000).toISOString();
  let total = 0;
  for (const table of ['bookmarks', 'highlights', 'notes']) {
    const result = await db.runAsync(`DELETE FROM ${table} WHERE deleted_at IS NOT NULL AND deleted_at < ?`, cutoff);
    total += result.changes;
  }
  return total;
}

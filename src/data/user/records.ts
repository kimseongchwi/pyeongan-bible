/**
 * user.db 기록: 설정, 읽던 위치, 읽은 장, 책갈피.
 * 지우기는 deleted_at만 채운다(되돌리기 10초, 휴지통 30일). purgeDeleted가 30일 지난 것을 실제로 지운다.
 * 시간은 테스트를 위해 now(ISO 문자열)로 받는다.
 */
import { dayKey } from '../../lib/streak.ts';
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
/**
 * 진행 중인 읽던 위치 저장. 본문을 떠나며 저장하자마자 홈·성경 찾기가 목록을 읽으므로,
 * 읽는 쪽이 이 저장이 끝나기를 기다린다(안 기다리면 방금 읽던 절이 목록에 안 보인다). 저장끼리도 차례를 지킨다.
 */
let positionWrite: Promise<void> = Promise.resolve();

/** 기다리는 사이에 새 저장이 시작됐으면 그것까지 기다린다(화면이 바뀔 때 읽기가 저장보다 한발 먼저 불린다). */
async function positionSettled(): Promise<void> {
  let seen: Promise<void>;
  do {
    seen = positionWrite;
    await seen;
  } while (seen !== positionWrite);
}

export async function getLastPosition(db: Db): Promise<{ vkey: number; updatedAt: string } | null> {
  await positionSettled();
  const row = await db.getFirstAsync<{ vkey: number; updated_at: string }>('SELECT vkey, updated_at FROM reading_position WHERE id = 1');
  return row ? { vkey: row.vkey, updatedAt: row.updated_at } : null;
}

export function setLastPosition(db: Db, vkey: number, now = nowIso()): Promise<void> {
  const run = positionWrite.then(() => writeLastPosition(db, vkey, now));
  positionWrite = run.catch(() => undefined);
  return run;
}

async function writeLastPosition(db: Db, vkey: number, now: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO reading_position (id, vkey, updated_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET vkey = excluded.vkey, updated_at = excluded.updated_at',
    vkey,
    now,
  );
  const book = Math.floor(vkey / 1_000_000);
  const chapter = Math.floor(vkey / 1_000) % 1_000;
  await db.runAsync(
    'INSERT INTO reading_history (book, chapter, read_at, vkey) VALUES (?, ?, ?, ?) ON CONFLICT (book, chapter) DO UPDATE SET read_at = excluded.read_at, vkey = excluded.vkey',
    book,
    chapter,
    now,
    vkey,
  );
  await db.runAsync('INSERT OR IGNORE INTO reading_days (day) VALUES (?)', dayKey(new Date(now)));
}

/** 말씀을 읽은 날('YYYY-MM-DD', 기기 날짜). from부터(포함). */
export async function listReadDays(db: Db, from = '0000-00-00'): Promise<Set<string>> {
  await positionSettled();
  const rows = await db.getAllAsync<{ day: string }>('SELECT day FROM reading_days WHERE day >= ?', from);
  return new Set(rows.map((r) => r.day));
}

/** 최근에 읽은 장. verse는 그 장에서 마지막으로 보던 절(기록이 없으면 1). */
export async function listRecentChapters(db: Db, limit = 20): Promise<{ book: number; chapter: number; verse: number; readAt: string }[]> {
  await positionSettled();
  const rows = await db.getAllAsync<{ book: number; chapter: number; read_at: string; vkey: number | null }>(
    'SELECT book, chapter, read_at, vkey FROM reading_history ORDER BY read_at DESC LIMIT ?',
    limit,
  );
  return rows.map((r) => ({ book: r.book, chapter: r.chapter, verse: r.vkey ? r.vkey % 1_000 : 1, readAt: r.read_at }));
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

const chapterRange = (book: number, chapter: number): [number, number] => [book * 1_000_000 + chapter * 1_000, book * 1_000_000 + chapter * 1_000 + 999];

// 형광펜: 한 절에 한 색. 지우기는 deleted_at만 채운다.
export type HighlightColor = 'yellow' | 'green' | 'blue';
export const HIGHLIGHT_COLORS: HighlightColor[] = ['yellow', 'green', 'blue'];
export type Highlight = { id: number; vkey: number; color: HighlightColor; createdAt: string };

/** 칠하기(이미 칠한 절이면 색만 바꾼다). 되돌리기에 쓸 이전 색(없었으면 null)을 돌려준다. */
export async function setHighlight(db: Db, vkey: number, color: HighlightColor, now = nowIso()): Promise<{ id: number; previous: HighlightColor | null }> {
  const existing = await db.getFirstAsync<{ id: number; color: HighlightColor }>(
    'SELECT id, color FROM highlights WHERE vkey = ? AND deleted_at IS NULL',
    vkey,
  );
  if (existing) {
    await db.runAsync('UPDATE highlights SET color = ? WHERE id = ?', color, existing.id);
    return { id: existing.id, previous: existing.color };
  }
  const result = await db.runAsync('INSERT INTO highlights (vkey, color, created_at) VALUES (?, ?, ?)', vkey, color, now);
  return { id: result.lastInsertRowId, previous: null };
}

export async function removeHighlight(db: Db, id: number, now = nowIso()): Promise<void> {
  await db.runAsync('UPDATE highlights SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', now, id);
}

/** 되돌리기: 지운 형광펜을 살리거나(color 없음), 바꾼 색을 이전 색으로 돌린다. */
export async function restoreHighlight(db: Db, id: number, color?: HighlightColor): Promise<void> {
  if (color) await db.runAsync('UPDATE highlights SET color = ?, deleted_at = NULL WHERE id = ?', color, id);
  else await db.runAsync('UPDATE highlights SET deleted_at = NULL WHERE id = ?', id);
}

export async function chapterHighlights(db: Db, book: number, chapter: number): Promise<Map<number, { id: number; color: HighlightColor }>> {
  const [from, to] = chapterRange(book, chapter);
  const rows = await db.getAllAsync<{ id: number; vkey: number; color: HighlightColor }>(
    'SELECT id, vkey, color FROM highlights WHERE vkey BETWEEN ? AND ? AND deleted_at IS NULL',
    from,
    to,
  );
  return new Map(rows.map((r) => [r.vkey, { id: r.id, color: r.color }]));
}

export async function listHighlights(db: Db): Promise<Highlight[]> {
  const rows = await db.getAllAsync<{ id: number; vkey: number; color: HighlightColor; created_at: string }>(
    'SELECT id, vkey, color, created_at FROM highlights WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC',
  );
  return rows.map((r) => ({ id: r.id, vkey: r.vkey, color: r.color, createdAt: r.created_at }));
}

// 메모: 한 절에 하나. 기기 밖으로 보내지 않는다.
export type Note = { id: number; vkey: number; body: string; updatedAt: string };

export async function getNote(db: Db, vkey: number): Promise<Note | null> {
  const row = await db.getFirstAsync<{ id: number; vkey: number; body: string; updated_at: string }>(
    'SELECT id, vkey, body, updated_at FROM notes WHERE vkey = ? AND deleted_at IS NULL',
    vkey,
  );
  return row ? { id: row.id, vkey: row.vkey, body: row.body, updatedAt: row.updated_at } : null;
}

/** 자동 저장. 글이 비면 메모를 지운다(되돌릴 수 있게 deleted_at만 채운다). 저장된 메모 id(없으면 null)를 돌려준다. */
export async function saveNote(db: Db, vkey: number, body: string, now = nowIso()): Promise<number | null> {
  const existing = await getNote(db, vkey);
  if (body.trim() === '') {
    if (existing) await removeNote(db, existing.id, now);
    return null;
  }
  if (existing) {
    await db.runAsync('UPDATE notes SET body = ?, updated_at = ? WHERE id = ?', body, now, existing.id);
    return existing.id;
  }
  const result = await db.runAsync('INSERT INTO notes (vkey, body, created_at, updated_at) VALUES (?, ?, ?, ?)', vkey, body, now, now);
  return result.lastInsertRowId;
}

export async function removeNote(db: Db, id: number, now = nowIso()): Promise<void> {
  await db.runAsync('UPDATE notes SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', now, id);
}

/** 되돌리기. 그 사이 같은 절에 새 메모가 생겼으면 살리지 않는다(한 절에 메모 하나). */
export async function restoreNote(db: Db, id: number): Promise<void> {
  await db.runAsync(
    'UPDATE notes SET deleted_at = NULL WHERE id = ? AND NOT EXISTS (SELECT 1 FROM notes n WHERE n.vkey = notes.vkey AND n.deleted_at IS NULL)',
    id,
  );
}

export async function chapterNotes(db: Db, book: number, chapter: number): Promise<Set<number>> {
  const [from, to] = chapterRange(book, chapter);
  const rows = await db.getAllAsync<{ vkey: number }>('SELECT vkey FROM notes WHERE vkey BETWEEN ? AND ? AND deleted_at IS NULL', from, to);
  return new Set(rows.map((r) => r.vkey));
}

export async function listNotes(db: Db): Promise<Note[]> {
  const rows = await db.getAllAsync<{ id: number; vkey: number; body: string; updated_at: string }>(
    'SELECT id, vkey, body, updated_at FROM notes WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC',
  );
  return rows.map((r) => ({ id: r.id, vkey: r.vkey, body: r.body, updatedAt: r.updated_at }));
}

// 묵상 노트: 절에 매이지 않은 글(제목·글·함께 볼 말씀). 기기 밖으로 보내지 않는다(2026-12-23).
export type Journal = { id: number; title: string; body: string; vkeys: number[]; createdAt: string; updatedAt: string };
export type JournalDraft = { title: string; body: string; vkeys: number[] };
type JournalRow = { id: number; title: string; body: string; vkeys: string; created_at: string; updated_at: string };

/** 함께 볼 말씀을 저장하는 글("43003016,19023001")과 목록 사이를 오간다. 잘못된 값과 겹친 값은 버린다. */
export const packVkeys = (vkeys: number[]): string => Array.from(new Set(vkeys.filter((v) => Number.isInteger(v) && v > 0))).join(',');
export const unpackVkeys = (text: string): number[] =>
  Array.from(new Set(text.split(',').map(Number).filter((v) => Number.isInteger(v) && v > 0)));

const toJournal = (r: JournalRow): Journal => ({ id: r.id, title: r.title, body: r.body, vkeys: unpackVkeys(r.vkeys), createdAt: r.created_at, updatedAt: r.updated_at });
const isBlank = (d: JournalDraft) => d.title.trim() === '' && d.body.trim() === '' && d.vkeys.length === 0;

export async function getJournal(db: Db, id: number): Promise<Journal | null> {
  const row = await db.getFirstAsync<JournalRow>('SELECT id, title, body, vkeys, created_at, updated_at FROM journal WHERE id = ? AND deleted_at IS NULL', id);
  return row ? toJournal(row) : null;
}

/**
 * 자동 저장. id가 null이면 새 노트를 만든다. 제목·글·말씀이 다 비면 저장하지 않고, 있던 노트는 지운다(deleted_at만 채운다).
 * 지운 노트에 다시 쓰면 그 노트가 살아난다. 노트 id(없으면 null)를 돌려준다.
 */
export async function saveJournal(db: Db, id: number | null, draft: JournalDraft, now = nowIso()): Promise<number | null> {
  if (isBlank(draft)) {
    if (id !== null) await removeJournal(db, id, now);
    return id;
  }
  if (id !== null) {
    await db.runAsync('UPDATE journal SET title = ?, body = ?, vkeys = ?, updated_at = ?, deleted_at = NULL WHERE id = ?', draft.title, draft.body, packVkeys(draft.vkeys), now, id);
    return id;
  }
  const result = await db.runAsync('INSERT INTO journal (title, body, vkeys, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', draft.title, draft.body, packVkeys(draft.vkeys), now, now);
  return result.lastInsertRowId;
}

export async function removeJournal(db: Db, id: number, now = nowIso()): Promise<void> {
  await db.runAsync('UPDATE journal SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', now, id);
}

export async function restoreJournal(db: Db, id: number): Promise<void> {
  await db.runAsync('UPDATE journal SET deleted_at = NULL WHERE id = ?', id);
}

export async function listJournal(db: Db): Promise<Journal[]> {
  const rows = await db.getAllAsync<JournalRow>('SELECT id, title, body, vkeys, created_at, updated_at FROM journal WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC');
  return rows.map(toJournal);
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

// 성경 통독 계획: 한 번에 하나. 계획을 시작한 뒤 연 장을 읽은 것으로 센다.
export type ActivePlan = { plan: string; startedAt: string };

export async function getPlan(db: Db): Promise<ActivePlan | null> {
  const row = await db.getFirstAsync<{ plan: string; started_at: string }>('SELECT plan, started_at FROM reading_plan WHERE id = 1');
  return row ? { plan: row.plan, startedAt: row.started_at } : null;
}

/** 새 계획으로 시작(이미 있던 계획은 바뀐다). 되돌리기에 쓸 이전 계획을 돌려준다. */
export async function startPlan(db: Db, plan: string, now = nowIso()): Promise<ActivePlan | null> {
  const previous = await getPlan(db);
  await db.runAsync(
    'INSERT INTO reading_plan (id, plan, started_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET plan = excluded.plan, started_at = excluded.started_at',
    plan,
    now,
  );
  return previous;
}

/** 통독 그만하기. 되돌리기에 쓸 계획을 돌려준다. */
export async function endPlan(db: Db): Promise<ActivePlan | null> {
  const previous = await getPlan(db);
  await db.runAsync('DELETE FROM reading_plan WHERE id = 1');
  return previous;
}

/** 되돌리기: 이전 계획(없었으면 null)으로 돌린다. 시작한 날짜도 그대로라 읽은 기록이 이어진다. */
export async function restorePlan(db: Db, previous: ActivePlan | null): Promise<void> {
  if (!previous) {
    await db.runAsync('DELETE FROM reading_plan WHERE id = 1');
    return;
  }
  await startPlan(db, previous.plan, previous.startedAt);
}

/** since 뒤에 끝까지 읽은 장('책:장'). 장을 열기만 한 것은 세지 않는다(2026-12-22). */
export async function chaptersReadSince(db: Db, since: string): Promise<Set<string>> {
  await positionSettled();
  const rows = await db.getAllAsync<{ book: number; chapter: number }>('SELECT book, chapter FROM reading_history WHERE done_at >= ?', since);
  return new Set(rows.map((r) => `${r.book}:${r.chapter}`));
}

/** 장을 끝까지 읽었다고 적는다(본문을 끝까지 내렸을 때, 끝까지 들었을 때, 통독에서 직접 체크했을 때). 다시 읽으면 때를 새로 적는다. */
export async function markChapterDone(db: Db, book: number, chapter: number, now = nowIso()): Promise<void> {
  await positionSettled();
  await db.runAsync(
    'INSERT INTO reading_history (book, chapter, read_at, done_at) VALUES (?, ?, ?, ?) ON CONFLICT (book, chapter) DO UPDATE SET done_at = excluded.done_at',
    book,
    chapter,
    now,
    now,
  );
  await db.runAsync('INSERT OR IGNORE INTO reading_days (day) VALUES (?)', dayKey(new Date(now)));
}

/** 끝까지 읽었다는 표시를 푼다(통독에서 직접 풀 때). 최근에 읽은 말씀에서는 지우지 않는다. */
export async function unmarkChapterDone(db: Db, book: number, chapter: number): Promise<void> {
  await positionSettled();
  await db.runAsync('UPDATE reading_history SET done_at = NULL WHERE book = ? AND chapter = ?', book, chapter);
}

/** 그 장을 끝까지 읽은 때(없으면 null) */
export async function chapterDoneAt(db: Db, book: number, chapter: number): Promise<string | null> {
  await positionSettled();
  const row = await db.getFirstAsync<{ done_at: string | null }>('SELECT done_at FROM reading_history WHERE book = ? AND chapter = ?', book, chapter);
  return row?.done_at ?? null;
}

/** 그 책에서 끝까지 읽은 장 번호들(장 고르기의 읽은 장 표시, 2026-12-23) */
export async function chaptersDoneInBook(db: Db, book: number): Promise<Set<number>> {
  await positionSettled();
  const rows = await db.getAllAsync<{ chapter: number }>('SELECT chapter FROM reading_history WHERE book = ? AND done_at IS NOT NULL', book);
  return new Set(rows.map((r) => r.chapter));
}

/** 지운 지 days일이 지난 기록을 실제로 지운다. */
export async function purgeDeleted(db: Db, now = nowIso(), days = 30): Promise<number> {
  const cutoff = new Date(Date.parse(now) - days * 24 * 60 * 60 * 1000).toISOString();
  let total = 0;
  for (const table of ['bookmarks', 'highlights', 'notes', 'journal']) {
    const result = await db.runAsync(`DELETE FROM ${table} WHERE deleted_at IS NOT NULL AND deleted_at < ?`, cutoff);
    total += result.changes;
  }
  return total;
}

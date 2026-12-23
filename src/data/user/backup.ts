/**
 * 기록 백업(2026-12-16). 사용자가 직접 [기록 내보내기]를 눌렀을 때만 만든다. 앱이 스스로 어디로 보내지 않는다.
 * - 담는 것: 책갈피, 형광펜, 메모, 묵상 노트, 읽은 장(장마다 읽던 절), 읽은 날, 마지막으로 읽던 위치, 통독 계획.
 * - 담지 않는 것: 지운 기록, 화면·목소리 설정, 최근에 찾은 낱말.
 * - 되살리기는 합치기다. 휴대폰에 있는 기록은 지우지 않는다.
 *   같은 절에 책갈피·형광펜이 이미 있으면 그대로 두고, 메모·읽은 장·읽던 위치는 더 나중 것을 남긴다. 묵상 노트는 처음 쓴 때가 같으면 같은 노트로 보고 더 나중에 고친 것을 남긴다. 통독 계획은 없을 때만 넣는다.
 */
import type { Db } from '../db.ts';
import { packVkeys, unpackVkeys } from './records.ts';

export const BACKUP_APP = 'pyeongan-bible';
/** 2(2026-12-22): 읽은 기록에 끝까지 읽은 때(doneAt)를 담는다. 1의 파일은 연 장을 끝까지 읽은 것으로 되살린다. */
/** 3(2026-12-23): 묵상 노트(journal)를 담는다. */
export const BACKUP_VERSION = 3;
/** 너무 큰 파일은 읽지 않는다(글자 수). 메모 수천 개를 담아도 이보다 훨씬 작다. */
export const BACKUP_MAX_CHARS = 20_000_000;

type Color = 'yellow' | 'green' | 'blue';

export type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  bookmarks: { vkey: number; createdAt: string }[];
  highlights: { vkey: number; color: Color; createdAt: string }[];
  notes: { vkey: number; body: string; createdAt: string; updatedAt: string }[];
  journal: { title: string; body: string; vkeys: number[]; createdAt: string; updatedAt: string }[];
  history: { book: number; chapter: number; readAt: string; vkey: number | null; doneAt: string | null }[];
  days: string[];
  position: { vkey: number; updatedAt: string } | null;
  plan: { plan: string; startedAt: string } | null;
};

export type BackupCounts = { bookmarks: number; highlights: number; notes: number; journal: number };

export async function exportBackup(db: Db, now = new Date().toISOString()): Promise<Backup> {
  const position = await db.getFirstAsync<{ vkey: number; updatedAt: string }>('SELECT vkey, updated_at AS updatedAt FROM reading_position WHERE id = 1');
  const plan = await db.getFirstAsync<{ plan: string; startedAt: string }>('SELECT plan, started_at AS startedAt FROM reading_plan WHERE id = 1');
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now,
    bookmarks: await db.getAllAsync('SELECT vkey, created_at AS createdAt FROM bookmarks WHERE deleted_at IS NULL ORDER BY id'),
    highlights: await db.getAllAsync('SELECT vkey, color, created_at AS createdAt FROM highlights WHERE deleted_at IS NULL ORDER BY id'),
    notes: await db.getAllAsync('SELECT vkey, body, created_at AS createdAt, updated_at AS updatedAt FROM notes WHERE deleted_at IS NULL ORDER BY id'),
    journal: (
      await db.getAllAsync<{ title: string; body: string; vkeys: string; createdAt: string; updatedAt: string }>(
        'SELECT title, body, vkeys, created_at AS createdAt, updated_at AS updatedAt FROM journal WHERE deleted_at IS NULL ORDER BY id',
      )
    ).map((j) => ({ ...j, vkeys: unpackVkeys(j.vkeys) })),
    history: await db.getAllAsync('SELECT book, chapter, read_at AS readAt, vkey, done_at AS doneAt FROM reading_history ORDER BY read_at'),
    days: (await db.getAllAsync<{ day: string }>('SELECT day FROM reading_days ORDER BY day')).map((r) => r.day),
    position,
    plan,
  };
}

/** 백업에 든 기록 수(화면에 보여 줄 때) */
export const backupCounts = (b: Backup): BackupCounts => ({ bookmarks: b.bookmarks.length, highlights: b.highlights.length, notes: b.notes.length, journal: b.journal.length });

export class BackupError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isVkey = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1_001_001 && v <= 66_999_999;
const isTime = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isColor = (v: unknown): v is Color => v === 'yellow' || v === 'green' || v === 'blue';
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/**
 * 파일 글을 백업으로 읽는다. 평안성경 백업이 아니거나 깨졌으면 BackupError.
 * 항목 하나하나를 확인해 맞는 것만 남긴다(파일은 사람이 고쳤을 수도 있다).
 */
export function parseBackup(text: string): Backup {
  if (text.length > BACKUP_MAX_CHARS) throw new BackupError('too-large');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('not-json');
  }
  if (!isObject(raw) || raw.app !== BACKUP_APP) throw new BackupError('not-backup');
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) throw new BackupError('newer');

  const position = isObject(raw.position) && isVkey(raw.position.vkey) && isTime(raw.position.updatedAt) ? { vkey: raw.position.vkey, updatedAt: raw.position.updatedAt } : null;
  const plan =
    isObject(raw.plan) && typeof raw.plan.plan === 'string' && raw.plan.plan.length <= 40 && isTime(raw.plan.startedAt)
      ? { plan: raw.plan.plan, startedAt: raw.plan.startedAt }
      : null;

  return {
    app: BACKUP_APP,
    version: raw.version,
    exportedAt: isTime(raw.exportedAt) ? raw.exportedAt : '',
    bookmarks: list(raw.bookmarks).flatMap((b) => (isObject(b) && isVkey(b.vkey) && isTime(b.createdAt) ? [{ vkey: b.vkey, createdAt: b.createdAt }] : [])),
    highlights: list(raw.highlights).flatMap((h) =>
      isObject(h) && isVkey(h.vkey) && isColor(h.color) && isTime(h.createdAt) ? [{ vkey: h.vkey, color: h.color, createdAt: h.createdAt }] : [],
    ),
    notes: list(raw.notes).flatMap((n) =>
      isObject(n) && isVkey(n.vkey) && typeof n.body === 'string' && n.body.trim() !== '' && isTime(n.createdAt) && isTime(n.updatedAt)
        ? [{ vkey: n.vkey, body: n.body, createdAt: n.createdAt, updatedAt: n.updatedAt }]
        : [],
    ),
    journal: list(raw.journal).flatMap((j) =>
      isObject(j) && typeof j.title === 'string' && typeof j.body === 'string' && isTime(j.createdAt) && isTime(j.updatedAt) && (j.title.trim() !== '' || j.body.trim() !== '' || list(j.vkeys).some(isVkey))
        ? [{ title: j.title, body: j.body, vkeys: list(j.vkeys).filter(isVkey), createdAt: j.createdAt, updatedAt: j.updatedAt }]
        : [],
    ),
    history: list(raw.history).flatMap((h) =>
      isObject(h) && Number.isInteger(h.book) && Number.isInteger(h.chapter) && (h.book as number) >= 1 && (h.book as number) <= 66 && (h.chapter as number) >= 1 && (h.chapter as number) <= 150 && isTime(h.readAt)
        ? [{ book: h.book as number, chapter: h.chapter as number, readAt: h.readAt, vkey: isVkey(h.vkey) ? h.vkey : null, doneAt: raw.version === 1 ? h.readAt : isTime(h.doneAt) ? h.doneAt : null }]
        : [],
    ),
    days: list(raw.days).filter(isDay),
    position,
    plan,
  };
}

/** 백업을 휴대폰 기록에 합친다. 새로 들어간 책갈피·형광펜·메모 수를 돌려준다. 중간에 실패하면 아무것도 바꾸지 않는다. */
export async function importBackup(db: Db, backup: Backup): Promise<BackupCounts> {
  const counts: BackupCounts = { bookmarks: 0, highlights: 0, notes: 0, journal: 0 };
  await db.execAsync('BEGIN');
  try {
    for (const b of backup.bookmarks) {
      if (await db.getFirstAsync('SELECT id FROM bookmarks WHERE vkey = ? AND deleted_at IS NULL', b.vkey)) continue;
      await db.runAsync('INSERT INTO bookmarks (vkey, created_at) VALUES (?, ?)', b.vkey, b.createdAt);
      counts.bookmarks += 1;
    }
    for (const h of backup.highlights) {
      if (await db.getFirstAsync('SELECT id FROM highlights WHERE vkey = ? AND deleted_at IS NULL', h.vkey)) continue;
      await db.runAsync('INSERT INTO highlights (vkey, color, created_at) VALUES (?, ?, ?)', h.vkey, h.color, h.createdAt);
      counts.highlights += 1;
    }
    for (const n of backup.notes) {
      const mine = await db.getFirstAsync<{ id: number; updated_at: string }>('SELECT id, updated_at FROM notes WHERE vkey = ? AND deleted_at IS NULL', n.vkey);
      if (!mine) {
        await db.runAsync('INSERT INTO notes (vkey, body, created_at, updated_at) VALUES (?, ?, ?, ?)', n.vkey, n.body, n.createdAt, n.updatedAt);
        counts.notes += 1;
      } else if (Date.parse(n.updatedAt) > Date.parse(mine.updated_at)) {
        await db.runAsync('UPDATE notes SET body = ?, updated_at = ? WHERE id = ?', n.body, n.updatedAt, mine.id);
        counts.notes += 1;
      }
    }
    for (const j of backup.journal) {
      const mine = await db.getFirstAsync<{ id: number; updated_at: string }>('SELECT id, updated_at FROM journal WHERE created_at = ? AND deleted_at IS NULL', j.createdAt);
      if (!mine) {
        await db.runAsync('INSERT INTO journal (title, body, vkeys, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', j.title, j.body, packVkeys(j.vkeys), j.createdAt, j.updatedAt);
        counts.journal += 1;
      } else if (Date.parse(j.updatedAt) > Date.parse(mine.updated_at)) {
        await db.runAsync('UPDATE journal SET title = ?, body = ?, vkeys = ?, updated_at = ? WHERE id = ?', j.title, j.body, packVkeys(j.vkeys), j.updatedAt, mine.id);
        counts.journal += 1;
      }
    }
    for (const h of backup.history) {
      const mine = await db.getFirstAsync<{ read_at: string }>('SELECT read_at FROM reading_history WHERE book = ? AND chapter = ?', h.book, h.chapter);
      if (!mine) await db.runAsync('INSERT INTO reading_history (book, chapter, read_at, vkey, done_at) VALUES (?, ?, ?, ?, ?)', h.book, h.chapter, h.readAt, h.vkey, h.doneAt);
      else if (Date.parse(h.readAt) > Date.parse(mine.read_at))
        await db.runAsync('UPDATE reading_history SET read_at = ?, vkey = ? WHERE book = ? AND chapter = ?', h.readAt, h.vkey, h.book, h.chapter);
      // 끝까지 읽은 때는 더 나중 것을 남긴다.
      if (mine && h.doneAt) await db.runAsync('UPDATE reading_history SET done_at = ? WHERE book = ? AND chapter = ? AND (done_at IS NULL OR done_at < ?)', h.doneAt, h.book, h.chapter, h.doneAt);
    }
    for (const day of backup.days) await db.runAsync('INSERT OR IGNORE INTO reading_days (day) VALUES (?)', day);
    if (backup.position) {
      const mine = await db.getFirstAsync<{ updated_at: string }>('SELECT updated_at FROM reading_position WHERE id = 1');
      if (!mine || Date.parse(backup.position.updatedAt) > Date.parse(mine.updated_at))
        await db.runAsync(
          'INSERT INTO reading_position (id, vkey, updated_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET vkey = excluded.vkey, updated_at = excluded.updated_at',
          backup.position.vkey,
          backup.position.updatedAt,
        );
    }
    if (backup.plan && !(await db.getFirstAsync('SELECT id FROM reading_plan WHERE id = 1')))
      await db.runAsync('INSERT INTO reading_plan (id, plan, started_at) VALUES (1, ?, ?)', backup.plan.plan, backup.plan.startedAt);
    await db.execAsync('COMMIT');
  } catch (e) {
    await db.execAsync('ROLLBACK');
    throw e;
  }
  return counts;
}

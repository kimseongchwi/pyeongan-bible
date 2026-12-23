/**
 * user.db 마이그레이션. PRAGMA user_version으로 어디까지 적용했는지 기록한다.
 * 규칙: 이미 내보낸 마이그레이션은 고치지 않고 새 항목을 뒤에 붙인다. 기록을 지우는 변경은 하지 않는다.
 */
import type { Db } from '../db.ts';

export const MIGRATIONS: string[] = [
  // 1: 첫 구조
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE reading_position (
    id INTEGER PRIMARY KEY CHECK (id = 1), vkey INTEGER NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE reading_history (
    book INTEGER NOT NULL, chapter INTEGER NOT NULL, read_at TEXT NOT NULL, PRIMARY KEY (book, chapter)
  );
  CREATE TABLE bookmarks (
    id INTEGER PRIMARY KEY, vkey INTEGER NOT NULL, created_at TEXT NOT NULL, deleted_at TEXT
  );
  CREATE INDEX bookmarks_vkey ON bookmarks (vkey);
  CREATE TABLE highlights (
    id INTEGER PRIMARY KEY, vkey INTEGER NOT NULL, color TEXT NOT NULL CHECK (color IN ('yellow', 'green', 'blue')),
    created_at TEXT NOT NULL, deleted_at TEXT
  );
  CREATE INDEX highlights_vkey ON highlights (vkey);
  CREATE TABLE notes (
    id INTEGER PRIMARY KEY, vkey INTEGER NOT NULL, body TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT
  );
  CREATE INDEX notes_vkey ON notes (vkey);
  `,
  // 2: 최근에 찾은 낱말(검색어). 기기 밖으로 보내지 않는다.
  `
  CREATE TABLE search_history (query TEXT PRIMARY KEY, searched_at TEXT NOT NULL);
  `,
  // 3: 성경 통독 계획(한 번에 하나)
  `
  CREATE TABLE reading_plan (id INTEGER PRIMARY KEY CHECK (id = 1), plan TEXT NOT NULL, started_at TEXT NOT NULL);
  `,
  // 4: 장마다 마지막으로 보던 절. 최근에 읽은 말씀 줄을 누르면 그 절로 연다(2026-12-16). 앞서 쌓인 기록은 NULL(1절로 연다).
  `
  ALTER TABLE reading_history ADD COLUMN vkey INTEGER;
  `,
  // 5: 말씀을 읽은 날(기기 날짜, 'YYYY-MM-DD'). 이번 주 점과 달력에 쓴다(2안, 2026-12-16). 앞서 읽은 날은 세지 않는다.
  `
  CREATE TABLE reading_days (day TEXT PRIMARY KEY);
  `,
  // 6: 장을 끝까지 읽은 때. 통독 진행과 이번 주 읽은 장 수는 이것만 센다(2026-12-22). 그전에는 장을 열기만 해도 읽은 것으로 쳤으므로,
  //    앞서 연 장은 끝까지 읽은 것으로 둔다.
  `
  ALTER TABLE reading_history ADD COLUMN done_at TEXT;
  UPDATE reading_history SET done_at = read_at;
  `,
  // 7: 묵상 노트(절에 매이지 않은 글, 2026-12-23). vkeys는 함께 볼 말씀의 구절 키를 쉼표로 이은 글(없으면 빈 글). 기기 밖으로 보내지 않는다.
  `
  CREATE TABLE journal (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, vkeys TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT
  );
  `,
];

export const USER_DB_VERSION = MIGRATIONS.length;

/** 아직 적용하지 않은 마이그레이션을 차례로 적용한다. 앱을 열 때마다 불러도 된다. */
export async function migrateUserDb(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > MIGRATIONS.length) throw new Error(`user.db가 앱보다 새 버전이에요(${current} > ${MIGRATIONS.length})`);
  for (let v = current; v < MIGRATIONS.length; v++) {
    await db.execAsync(`BEGIN; ${MIGRATIONS[v]} PRAGMA user_version = ${v + 1}; COMMIT;`);
  }
  return MIGRATIONS.length;
}

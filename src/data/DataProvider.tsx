/**
 * 앱 전체에 bible.db와 user.db를 준다.
 * - bible.db: 앱에 든 자산을 기기로 복사해 연다. 파일 이름에 내용 버전이 있어 앱 업데이트로 bible.db가 바뀌면 새로 복사하고, 예전 파일은 지운다.
 * - user.db: 기기에서 만들고 마이그레이션한다. 앱 업데이트·재설치(자동 백업 복원) 뒤에도 기록이 남는다.
 */
import { deleteDatabaseAsync, openDatabaseAsync, SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { BIBLE_DB_VERSION } from './bible/version.ts';
import { migrateUserDb } from './user/migrations.ts';
import { getSetting, purgeDeleted, setSetting } from './user/records.ts';

export const BIBLE_DB_NAME = `bible-${BIBLE_DB_VERSION}.db`;
const USER_DB_NAME = 'user.db';

const UserDbContext = createContext<SQLiteDatabase | null>(null);

type Props = { children: ReactNode; loading: ReactNode; failed: (error: Error) => ReactNode };

export function DataProvider({ children, loading, failed }: Props) {
  return (
    <SQLiteProvider databaseName={BIBLE_DB_NAME} assetSource={{ assetId: require('../../assets/db/bible.db') }}>
      <UserDbLoader loading={loading} failed={failed}>
        {children}
      </UserDbLoader>
    </SQLiteProvider>
  );
}

function UserDbLoader({ children, loading, failed }: Props) {
  const [userDb, setUserDb] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    let opened: SQLiteDatabase | null = null;
    (async () => {
      const db = await openDatabaseAsync(USER_DB_NAME);
      opened = db;
      await db.execAsync('PRAGMA journal_mode = WAL');
      await migrateUserDb(db);
      await purgeDeleted(db);
      const previous = await getSetting(db, 'bible_db_name');
      if (previous && previous !== BIBLE_DB_NAME) {
        await deleteDatabaseAsync(previous).catch(() => undefined); // 이미 없으면 그냥 넘어간다
      }
      await setSetting(db, 'bible_db_name', BIBLE_DB_NAME);
      if (!cancelled) setUserDb(db);
    })().catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
    });
    return () => {
      cancelled = true;
      void opened?.closeAsync();
    };
  }, []);

  if (error) return failed(error);
  if (!userDb) return loading;
  return <UserDbContext.Provider value={userDb}>{children}</UserDbContext.Provider>;
}

/** 읽기 전용 성경 본문 DB */
export const useBibleDb = (): SQLiteDatabase => useSQLiteContext();

/** 책갈피·읽던 위치 같은 사용자 기록 DB */
export function useUserDb(): SQLiteDatabase {
  const db = useContext(UserDbContext);
  if (!db) throw new Error('useUserDb는 DataProvider 안에서만 쓸 수 있어요');
  return db;
}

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
  // bible.db를 열지 못하면(예: 웹판을 https가 아닌 주소로 연 경우) 빨간 오류 화면 대신 안내를 보여 준다.
  // SQLiteProvider는 화면을 그리는 도중에 onError를 부르므로, 상태는 그리기가 끝난 뒤에 바꾼다(그리기 중 상태 바꾸기 경고 방지).
  const [bibleError, setBibleError] = useState<Error | null>(null);
  if (bibleError) return failed(bibleError);
  return (
    <SQLiteProvider
      databaseName={BIBLE_DB_NAME}
      assetSource={{ assetId: require('../../assets/db/bible.db') }}
      onError={(e) => setTimeout(() => setBibleError(e), 0)}>
      <UserDbLoader loading={loading} failed={failed}>
        {children}
      </UserDbLoader>
    </SQLiteProvider>
  );
}

/**
 * user.db는 앱이 켜져 있는 동안 한 번만 열고 닫지 않는다.
 * 화면이 다시 그려질 때마다 열고 닫으면(개발 모드는 일부러 두 번 그린다) 닫힌 DB를 쓰다 "Database not found"가 난다.
 * 실패하면 다음 시도 때 새로 연다.
 */
let userDbPromise: Promise<SQLiteDatabase> | null = null;

async function openUserDb(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(USER_DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL');
  await migrateUserDb(db);
  await purgeDeleted(db);
  const previous = await getSetting(db, 'bible_db_name');
  if (previous && previous !== BIBLE_DB_NAME) {
    await deleteDatabaseAsync(previous).catch(() => undefined); // 이미 없으면 그냥 넘어간다
  }
  await setSetting(db, 'bible_db_name', BIBLE_DB_NAME);
  return db;
}

function UserDbLoader({ children, loading, failed }: Props) {
  const [userDb, setUserDb] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    userDbPromise ??= openUserDb().catch((e: unknown) => {
      userDbPromise = null;
      throw e;
    });
    userDbPromise.then(
      (db) => {
        if (!cancelled) setUserDb(db);
      },
      (e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
      },
    );
    return () => {
      cancelled = true;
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

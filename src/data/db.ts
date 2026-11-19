/**
 * 데이터 계층이 쓰는 DB 모양. expo-sqlite의 SQLiteDatabase가 그대로 맞고,
 * 테스트에서는 Node 내장 SQLite로 같은 모양을 만든다(src/data/testing/nodeDb.ts).
 */
export type BindValue = string | number | null;

export type RunResult = { changes: number; lastInsertRowId: number };

export interface Db {
  getAllAsync<T>(sql: string, ...params: BindValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: BindValue[]): Promise<T | null>;
  runAsync(sql: string, ...params: BindValue[]): Promise<RunResult>;
  execAsync(sql: string): Promise<void>;
}

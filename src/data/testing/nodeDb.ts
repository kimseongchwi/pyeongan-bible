/// <reference types="node" />
// 테스트 전용: Node 내장 SQLite로 Db 모양을 만든다. 앱 코드에서는 가져오지 않는다.
import { DatabaseSync } from 'node:sqlite';

import type { BindValue, Db } from '../db.ts';

export function nodeDb(path = ':memory:', readOnly = false): Db & { close(): void } {
  const d = new DatabaseSync(path, { readOnly });
  const plain = <T>(row: unknown) => ({ ...(row as object) }) as T;
  return {
    async getAllAsync<T>(sql: string, ...params: BindValue[]) {
      return d.prepare(sql).all(...params).map((r) => plain<T>(r));
    },
    async getFirstAsync<T>(sql: string, ...params: BindValue[]) {
      const row = d.prepare(sql).get(...params);
      return row === undefined ? null : plain<T>(row);
    },
    async runAsync(sql: string, ...params: BindValue[]) {
      const r = d.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async execAsync(sql: string) {
      d.exec(sql);
    },
    close: () => d.close(),
  };
}

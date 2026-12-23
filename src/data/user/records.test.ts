/// <reference types="node" />
// user.db 테스트: 마이그레이션, 앱 업데이트 시나리오, 기록 함수. 실행: npm test
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { nodeDb } from '../testing/nodeDb.ts';
import { MIGRATIONS, migrateUserDb, USER_DB_VERSION } from './migrations.ts';
import {
  addBookmark, addRecentSearch, chapterBookmarks, chapterHighlights, chapterNotes, chaptersReadSince, clearRecentSearches, endPlan, getLastPosition, getNote, getPlan, restorePlan, startPlan,
  getJournal, listJournal, removeJournal, restoreJournal, saveJournal, listHighlights, listNotes, listRecentSearches, removeHighlight, removeNote, restoreHighlight, restoreNote, restoreRecentSearches, saveNote, setHighlight, getSetting, listBookmarks, listRecentChapters, purgeDeleted,
  removeBookmark, restoreBookmark, setLastPosition, setSetting, listReadDays, markChapterDone, unmarkChapterDone, chapterDoneAt,
} from './records.ts';

async function freshDb() {
  const db = nodeDb();
  await migrateUserDb(db);
  return db;
}

test('새 user.db에 마이그레이션을 끝까지 적용한다', async () => {
  const db = await freshDb();
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  assert.equal(row?.user_version, USER_DB_VERSION);
});

test('앱 업데이트 시나리오: 다시 열어 마이그레이션해도 기록이 그대로다', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pyeongan-'));
  const file = join(dir, 'user.db');
  try {
    const first = nodeDb(file);
    await migrateUserDb(first);
    await setLastPosition(first, 43003016, '2026-11-19T10:00:00.000Z');
    await addBookmark(first, 19023004, '2026-11-19T10:00:00.000Z');
    first.close();

    const second = nodeDb(file); // 앱을 새 버전으로 다시 연 경우
    await migrateUserDb(second);
    assert.equal((await getLastPosition(second))?.vkey, 43003016);
    assert.equal((await listBookmarks(second)).length, 1);
    second.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('앱보다 새 user.db는 열지 않는다', async () => {
  const db = nodeDb();
  await db.execAsync(`PRAGMA user_version = ${USER_DB_VERSION + 1}`);
  await assert.rejects(migrateUserDb(db));
});

test('설정 저장과 덮어쓰기', async () => {
  const db = await freshDb();
  assert.equal(await getSetting(db, 'readStep'), null);
  await setSetting(db, 'readStep', '3');
  await setSetting(db, 'readStep', '4');
  assert.equal(await getSetting(db, 'readStep'), '4');
});

test('읽던 위치와 최근에 읽은 장', async () => {
  const db = await freshDb();
  await setLastPosition(db, 1001001, '2026-11-18T09:00:00.000Z');
  await setLastPosition(db, 43003016, '2026-11-19T09:00:00.000Z');
  await setLastPosition(db, 1001005, '2026-11-19T10:00:00.000Z');
  assert.equal((await getLastPosition(db))?.vkey, 1001005);
  assert.deepEqual(
    (await listRecentChapters(db)).map((c) => `${c.book}:${c.chapter}`),
    ['1:1', '43:3'],
  );
});

test('장마다 마지막으로 보던 절을 기억한다', async () => {
  const db = await freshDb();
  await setLastPosition(db, 43003001, '2026-12-16T09:00:00.000Z');
  await setLastPosition(db, 43003016, '2026-12-16T09:05:00.000Z');
  await setLastPosition(db, 19023004, '2026-12-16T10:00:00.000Z');
  assert.deepEqual(
    (await listRecentChapters(db)).map((c) => `${c.book}:${c.chapter}:${c.verse}`),
    ['19:23:4', '43:3:16'],
  );
});

test('앞 버전(3)에서 쌓인 읽은 기록은 남고 1절로 연다', async () => {
  const db = nodeDb();
  await db.execAsync(`BEGIN; ${MIGRATIONS.slice(0, 3).join('\n')} PRAGMA user_version = 3; COMMIT;`);
  await db.runAsync('INSERT INTO reading_history (book, chapter, read_at) VALUES (?, ?, ?)', 45, 8, '2026-11-20T09:00:00.000Z');
  await migrateUserDb(db);
  assert.deepEqual(await listRecentChapters(db), [{ book: 45, chapter: 8, verse: 1, readAt: '2026-11-20T09:00:00.000Z' }]);
  await setLastPosition(db, 45008028, '2026-12-16T09:00:00.000Z');
  assert.equal((await listRecentChapters(db))[0].verse, 28);
});

test('책갈피: 중복 없이 추가, 지우기, 되돌리기', async () => {
  const db = await freshDb();
  const id = await addBookmark(db, 43003016);
  assert.equal(await addBookmark(db, 43003016), id);
  await removeBookmark(db, id);
  assert.equal((await listBookmarks(db)).length, 0);
  await restoreBookmark(db, id);
  assert.deepEqual((await listBookmarks(db)).map((b) => b.vkey), [43003016]);
});

test('지운 지 30일이 지난 기록만 실제로 지운다', async () => {
  const db = await freshDb();
  const oldId = await addBookmark(db, 1001001);
  const newId = await addBookmark(db, 1001002);
  await removeBookmark(db, oldId, '2026-10-01T00:00:00.000Z');
  await removeBookmark(db, newId, '2026-11-10T00:00:00.000Z');
  assert.equal(await purgeDeleted(db, '2026-11-19T00:00:00.000Z'), 1);
  await restoreBookmark(db, newId);
  assert.deepEqual((await listBookmarks(db)).map((b) => b.id), [newId]);
});

test('한 장의 책갈피를 지운 것 빼고 돌려준다', async () => {
  const db = await freshDb();
  const a = await addBookmark(db, 43003016);
  const b = await addBookmark(db, 43003017);
  await addBookmark(db, 43004001);
  await removeBookmark(db, b);
  assert.deepEqual([...(await chapterBookmarks(db, 43, 3))], [[43003016, a]]);
});

test('최근에 찾은 낱말: 최근 것부터, 다시 찾으면 앞으로, 오래된 것은 버린다', async () => {
  const db = await freshDb();
  await addRecentSearch(db, '사랑', '2026-11-20T01:00:00.000Z');
  await addRecentSearch(db, '목자', '2026-11-20T02:00:00.000Z');
  await addRecentSearch(db, '  사랑 ', '2026-11-20T03:00:00.000Z');
  await addRecentSearch(db, '', '2026-11-20T04:00:00.000Z');
  assert.deepEqual((await listRecentSearches(db)).map((s) => s.query), ['사랑', '목자']);
  for (let i = 0; i < 25; i++) await addRecentSearch(db, `낱말${i}`, `2026-11-21T00:00:${String(i).padStart(2, '0')}.000Z`);
  assert.equal((await listRecentSearches(db, 100)).length, 20);
  assert.equal((await listRecentSearches(db, 1))[0].query, '낱말24');
});

test('최근에 찾은 낱말 모두 지우기와 되돌리기', async () => {
  const db = await freshDb();
  await addRecentSearch(db, '사랑', '2026-11-20T01:00:00.000Z');
  await addRecentSearch(db, '목자', '2026-11-20T02:00:00.000Z');
  const removed = await clearRecentSearches(db);
  assert.equal((await listRecentSearches(db)).length, 0);
  await restoreRecentSearches(db, removed);
  assert.deepEqual((await listRecentSearches(db)).map((s) => s.query), ['목자', '사랑']);
});

test('형광펜: 칠하기, 색 바꾸기와 되돌리기, 지우기와 되돌리기', async () => {
  const db = await freshDb();
  const first = await setHighlight(db, 43003016, 'yellow');
  assert.equal(first.previous, null);
  const change = await setHighlight(db, 43003016, 'green');
  assert.deepEqual(change, { id: first.id, previous: 'yellow' });
  assert.equal((await chapterHighlights(db, 43, 3)).get(43003016)?.color, 'green');
  await restoreHighlight(db, change.id, 'yellow');
  assert.equal((await chapterHighlights(db, 43, 3)).get(43003016)?.color, 'yellow');
  await removeHighlight(db, first.id);
  assert.equal((await listHighlights(db)).length, 0);
  await restoreHighlight(db, first.id);
  assert.deepEqual((await listHighlights(db)).map((h) => [h.vkey, h.color]), [[43003016, 'yellow']]);
});

test('메모: 자동 저장, 비우면 지워지고 되돌리기, 한 절에 하나', async () => {
  const db = await freshDb();
  const id = await saveNote(db, 19023001, '첫 메모', '2026-11-21T01:00:00.000Z');
  assert.equal(await saveNote(db, 19023001, '고친 메모', '2026-11-21T02:00:00.000Z'), id);
  assert.equal((await getNote(db, 19023001))?.body, '고친 메모');
  assert.deepEqual([...(await chapterNotes(db, 19, 23))], [19023001]);
  assert.equal(await saveNote(db, 19023001, '   '), null);
  assert.equal(await getNote(db, 19023001), null);
  await restoreNote(db, id!);
  assert.equal((await listNotes(db))[0].body, '고친 메모');
  await removeNote(db, id!);
  await saveNote(db, 19023001, '새 메모');
  await restoreNote(db, id!); // 새 메모가 있으니 예전 메모는 살리지 않는다
  assert.deepEqual((await listNotes(db)).map((n) => n.body), ['새 메모']);
});

test('통독 계획: 시작, 바꾸기와 되돌리기, 그만하기, 시작 뒤 읽은 장', async () => {
  const db = await freshDb();
  assert.equal(await getPlan(db), null);
  await setLastPosition(db, 1001001, '2026-11-01T00:00:00.000Z'); // 시작 전에 읽은 장은 세지 않는다
  assert.equal(await startPlan(db, 'bible-1y', '2026-11-10T00:00:00.000Z'), null);
  await markChapterDone(db, 1, 1, '2026-11-01T00:00:00.000Z');
  // 열기만 한 장은 세지 않고, 끝까지 읽은 장만 센다.
  await setLastPosition(db, 1002001, '2026-11-11T00:00:00.000Z');
  assert.deepEqual([...(await chaptersReadSince(db, '2026-11-10T00:00:00.000Z'))], []);
  await markChapterDone(db, 1, 2, '2026-11-11T00:10:00.000Z');
  assert.deepEqual([...(await chaptersReadSince(db, '2026-11-10T00:00:00.000Z'))], ['1:2']);
  const prev = await startPlan(db, 'nt-3m', '2026-11-12T00:00:00.000Z');
  await restorePlan(db, prev);
  assert.deepEqual(await getPlan(db), { plan: 'bible-1y', startedAt: '2026-11-10T00:00:00.000Z' });
  const ended = await endPlan(db);
  assert.equal(await getPlan(db), null);
  await restorePlan(db, ended);
  assert.equal((await getPlan(db))?.plan, 'bible-1y');
});

test('읽은 날: 같은 날 여러 번 읽어도 하루로 센다', async () => {
  const db = await freshDb();
  await setLastPosition(db, 43003016, '2026-12-14T03:00:00.000Z');
  await setLastPosition(db, 43004001, '2026-12-14T03:10:00.000Z');
  await setLastPosition(db, 19023001, '2026-12-16T03:00:00.000Z');
  assert.equal((await listReadDays(db)).size, 2);
  assert.equal((await listReadDays(db, '2026-12-15')).size, 1);
});

test('끝까지 읽은 장: 표시와 풀기, 읽던 절은 그대로, 열지 않은 장도 표시할 수 있다', async () => {
  const db = await freshDb();
  await setLastPosition(db, 43003016, '2026-12-22T01:00:00.000Z');
  assert.equal(await chapterDoneAt(db, 43, 3), null);
  await markChapterDone(db, 43, 3, '2026-12-22T01:05:00.000Z');
  assert.equal(await chapterDoneAt(db, 43, 3), '2026-12-22T01:05:00.000Z');
  // 다시 열어도 표시는 남고, 읽던 절도 남는다.
  await setLastPosition(db, 43003020, '2026-12-22T02:00:00.000Z');
  assert.equal(await chapterDoneAt(db, 43, 3), '2026-12-22T01:05:00.000Z');
  assert.equal((await listRecentChapters(db))[0].verse, 20);
  await unmarkChapterDone(db, 43, 3);
  assert.equal(await chapterDoneAt(db, 43, 3), null);
  assert.equal((await listRecentChapters(db)).length, 1);
  // 통독 화면에서 열지 않은 장을 직접 체크
  await markChapterDone(db, 43, 4, '2026-12-22T03:00:00.000Z');
  assert.deepEqual([...(await chaptersReadSince(db, '2026-12-22T00:00:00.000Z'))], ['43:4']);
  assert.ok((await listReadDays(db)).size >= 1);
});

test('앞 버전(5)에서 연 장은 끝까지 읽은 것으로 둔다', async () => {
  const db = nodeDb();
  await db.execAsync(MIGRATIONS.slice(0, 5).join('\n') + ' PRAGMA user_version = 5;');
  await db.runAsync('INSERT INTO reading_history (book, chapter, read_at, vkey) VALUES (?, ?, ?, ?)', 45, 8, '2026-12-20T09:00:00.000Z', 45008001);
  await migrateUserDb(db);
  assert.equal(await chapterDoneAt(db, 45, 8), '2026-12-20T09:00:00.000Z');
});

test('묵상 노트: 쓰는 대로 저장하고, 다 비우면 지우며, 되돌릴 수 있다', async () => {
  const db = nodeDb();
  await migrateUserDb(db);
  assert.equal(await saveJournal(db, null, { title: ' ', body: '', vkeys: [] }), null);
  const id = await saveJournal(db, null, { title: 'SAMPLE 제목', body: '', vkeys: [43003016, 43003016, 0] }, '2026-12-23T01:00:00.000Z');
  assert.ok(id);
  assert.deepEqual((await getJournal(db, id))?.vkeys, [43003016]);
  await saveJournal(db, id, { title: 'SAMPLE 제목', body: '고친 글', vkeys: [] }, '2026-12-23T02:00:00.000Z');
  assert.deepEqual((await listJournal(db)).map((j) => [j.body, j.createdAt, j.updatedAt]), [['고친 글', '2026-12-23T01:00:00.000Z', '2026-12-23T02:00:00.000Z']]);
  await saveJournal(db, id, { title: '', body: '', vkeys: [] }, '2026-12-23T03:00:00.000Z');
  assert.equal((await listJournal(db)).length, 0);
  await restoreJournal(db, id);
  assert.equal((await getJournal(db, id))?.body, '고친 글');
  await removeJournal(db, id, '2026-12-23T04:00:00.000Z');
  assert.equal(await purgeDeleted(db, '2027-02-01T00:00:00.000Z'), 1);
});

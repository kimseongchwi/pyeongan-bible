/// <reference types="node" />
// 기록 백업 테스트: 내보내기 → 글 → 읽기 → 합치기. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nodeDb } from '../testing/nodeDb.ts';
import { BackupError, exportBackup, importBackup, parseBackup } from './backup.ts';
import { migrateUserDb } from './migrations.ts';
import { addBookmark, getLastPosition, getNote, getPlan, listBookmarks, listHighlights, listNotes, listJournal, listReadDays, listRecentChapters, removeBookmark, removeJournal, saveJournal, saveNote, setHighlight, setLastPosition, startPlan } from './records.ts';

async function freshDb() {
  const db = nodeDb();
  await migrateUserDb(db);
  return db;
}

async function filled() {
  const db = await freshDb();
  await addBookmark(db, 43003016, '2026-12-01T01:00:00.000Z');
  const gone = await addBookmark(db, 19023001, '2026-12-01T01:00:00.000Z');
  await removeBookmark(db, gone, '2026-12-02T01:00:00.000Z');
  await setHighlight(db, 43003016, 'green', '2026-12-01T02:00:00.000Z');
  await saveNote(db, 43003016, '옛 휴대폰에서 쓴 메모', '2026-12-10T03:00:00.000Z');
  await saveJournal(db, null, { title: 'SAMPLE 노트', body: '옛 휴대폰에서 쓴 노트', vkeys: [43003016] }, '2026-12-11T03:00:00.000Z');
  const goneNote = await saveJournal(db, null, { title: '지울 노트', body: '', vkeys: [] }, '2026-12-11T04:00:00.000Z');
  await removeJournal(db, goneNote as number, '2026-12-11T05:00:00.000Z');
  await setLastPosition(db, 43003016, '2026-12-10T03:00:00.000Z');
  await startPlan(db, 'nt-3m', '2026-12-01T00:00:00.000Z');
  return db;
}

test('내보낸 백업을 새 휴대폰에 되살리면 기록이 그대로 온다', async () => {
  const text = JSON.stringify(await exportBackup(await filled(), '2026-12-16T00:00:00.000Z'));
  const fresh = await freshDb();
  const counts = await importBackup(fresh, parseBackup(text));
  assert.deepEqual(counts, { bookmarks: 1, highlights: 1, notes: 1, journal: 1 });
  assert.deepEqual((await listBookmarks(fresh)).map((b) => b.vkey), [43003016]);
  assert.equal((await listHighlights(fresh))[0].color, 'green');
  assert.equal((await getNote(fresh, 43003016))?.body, '옛 휴대폰에서 쓴 메모');
  assert.deepEqual((await listJournal(fresh)).map((j) => [j.title, j.body, j.vkeys, j.createdAt]), [['SAMPLE 노트', '옛 휴대폰에서 쓴 노트', [43003016], '2026-12-11T03:00:00.000Z']]);
  assert.equal((await getLastPosition(fresh))?.vkey, 43003016);
  assert.equal((await getPlan(fresh))?.plan, 'nt-3m');
  assert.equal((await listReadDays(fresh)).size, 1);
  assert.deepEqual((await listRecentChapters(fresh)).map((r) => [r.book, r.chapter, r.verse]), [[43, 3, 16]]);
});

test('지운 기록은 백업에 담지 않는다', async () => {
  const backup = await exportBackup(await filled());
  assert.deepEqual(backup.bookmarks.map((b) => b.vkey), [43003016]);
});

test('두 번 되살려도 겹쳐 쌓이지 않는다', async () => {
  const backup = parseBackup(JSON.stringify(await exportBackup(await filled())));
  const fresh = await freshDb();
  await importBackup(fresh, backup);
  assert.deepEqual(await importBackup(fresh, backup), { bookmarks: 0, highlights: 0, notes: 0, journal: 0 });
  assert.equal((await listBookmarks(fresh)).length, 1);
  assert.equal((await listNotes(fresh)).length, 1);
  assert.equal((await listJournal(fresh)).length, 1);
});

test('합치기: 휴대폰에 있는 기록은 지우지 않고, 메모는 더 나중 것을 남긴다', async () => {
  const backup = parseBackup(JSON.stringify(await exportBackup(await filled())));
  const phone = await freshDb();
  await addBookmark(phone, 1001001, '2026-12-15T00:00:00.000Z');
  await setHighlight(phone, 43003016, 'yellow', '2026-12-15T00:00:00.000Z');
  await saveNote(phone, 43003016, '새 휴대폰에서 더 나중에 쓴 메모', '2026-12-15T00:00:00.000Z');
  await startPlan(phone, 'ot', '2026-12-15T00:00:00.000Z');
  await importBackup(phone, backup);
  assert.deepEqual((await listBookmarks(phone)).map((b) => b.vkey).sort(), [1001001, 43003016]);
  assert.equal((await listHighlights(phone))[0].color, 'yellow');
  assert.equal((await getNote(phone, 43003016))?.body, '새 휴대폰에서 더 나중에 쓴 메모');
  assert.equal((await getPlan(phone))?.plan, 'ot');
});

test('평안성경 백업이 아닌 파일은 받지 않는다', () => {
  assert.throws(() => parseBackup('안녕하세요'), BackupError);
  assert.throws(() => parseBackup('{"app":"other","version":1}'), BackupError);
  assert.throws(() => parseBackup('{"app":"pyeongan-bible","version":99}'), BackupError);
});

test('이상한 항목은 버리고 맞는 것만 읽는다', () => {
  const b = parseBackup(
    JSON.stringify({
      app: 'pyeongan-bible',
      version: 1,
      bookmarks: [{ vkey: 43003016, createdAt: '2026-12-01T01:00:00.000Z' }, { vkey: 'x', createdAt: 1 }, { vkey: 99999999999, createdAt: '2026-12-01T01:00:00.000Z' }],
      highlights: [{ vkey: 43003016, color: 'red', createdAt: '2026-12-01T01:00:00.000Z' }],
      notes: 'nope',
      days: ['2026-12-01', '12/01'],
    }),
  );
  assert.equal(b.bookmarks.length, 1);
  assert.equal(b.highlights.length, 0);
  assert.equal(b.notes.length, 0);
  assert.deepEqual(b.days, ['2026-12-01']);
});

test('끝까지 읽은 때를 백업에 담고, 옛 백업(1)의 연 장은 끝까지 읽은 것으로 되살린다', async () => {
  const old = parseBackup(JSON.stringify({ app: 'pyeongan-bible', version: 1, history: [{ book: 1, chapter: 1, readAt: '2026-12-01T01:00:00.000Z', vkey: 1001001 }] }));
  assert.equal(old.history[0].doneAt, '2026-12-01T01:00:00.000Z');
  const now = parseBackup(
    JSON.stringify({
      app: 'pyeongan-bible',
      version: 2,
      history: [
        { book: 1, chapter: 1, readAt: '2026-12-01T01:00:00.000Z', vkey: 1001001, doneAt: null },
        { book: 1, chapter: 2, readAt: '2026-12-01T01:00:00.000Z', vkey: 1002001, doneAt: '2026-12-01T02:00:00.000Z' },
      ],
    }),
  );
  assert.deepEqual(now.history.map((h) => h.doneAt), [null, '2026-12-01T02:00:00.000Z']);
});

test('묵상 노트 합치기: 처음 쓴 때가 같으면 더 나중에 고친 것을 남기고, 옛 백업(노트 없음)도 읽는다', async () => {
  const old = await filled();
  const backup = parseBackup(JSON.stringify(await exportBackup(old)));
  const phone = await freshDb();
  await importBackup(phone, backup);
  const id = (await listJournal(phone))[0].id;
  await saveJournal(phone, id, { title: 'SAMPLE 노트', body: '새 휴대폰에서 고친 노트', vkeys: [] }, '2026-12-20T00:00:00.000Z');
  assert.equal((await importBackup(phone, backup)).journal, 0);
  assert.equal((await listJournal(phone))[0].body, '새 휴대폰에서 고친 노트');
  const v2 = parseBackup(JSON.stringify({ app: 'pyeongan-bible', version: 2, exportedAt: '2026-12-22T00:00:00.000Z' }));
  assert.deepEqual(v2.journal, []);
});

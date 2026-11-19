// 본문 파이프라인: KorRV(SWORD) → JSON → 검증 → assets/db/bible.db + 검증 보고서
// 사용법: npm run bible:build
// 본문 글자는 바꾸지 않는다. 하는 일은 OSIS 태그 제거, 공백 정리(연속 공백 → 한 칸, 앞뒤 공백 제거)뿐이다.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { BOOKS, EMPTY_VERSES, NOTE_RE, NOTE_VERSES, TEXT_DROPPED, TEXT_OMITTED } from './books.mjs';
import { extract } from './extract.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE_ZIP = join(ROOT, 'data/sources/KorRV/KorRV.zip');
const MODULE_DIR = join(ROOT, 'data/sources/KorRV/unzipped/modules/texts/ztext/korrv');
const OUT_JSON = join(ROOT, 'tools/bible-pipeline/out/korrv.json');
const OUT_DB = join(ROOT, 'assets/db/bible.db');
const OUT_REPORT = join(ROOT, 'data/reports/korrv-report.md');
const SCHEMA_VERSION = 1;

const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };

// 1. 원본 읽기
const sourceSha = createHash('sha256').update(readFileSync(SOURCE_ZIP)).digest('hex');
const { books } = extract(MODULE_DIR);

// 2. 구조 확인
check(books.length === 66, `책 수 ${books.length} (66이어야 함)`);
BOOKS.forEach(([osis, name, , chapters], i) => {
  check(books[i]?.osis === osis, `${i + 1}번 책이 ${books[i]?.osis} (${osis}여야 함)`);
  check(books[i]?.chapters.length === chapters, `${name} 장 수 ${books[i]?.chapters.length} (${chapters}이어야 함)`);
});

// 3. 절 만들기
const merged = new Set([...EMPTY_VERSES.merged, ...NOTE_VERSES]);
const notes = [];
const omitted = new Set([...EMPTY_VERSES.omitted, ...TEXT_OMITTED]);
const notInKorean = new Set([...EMPTY_VERSES.notInKorean, ...TEXT_DROPPED]);
const expectedEmpty = new Set([...merged, ...omitted, ...notInKorean]);
const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const verses = [];
const foundEmpty = [];
const titles = [];
books.forEach((book, bi) => {
  const bookNo = bi + 1;
  book.chapters.forEach((slots, ci) => {
    const chapterNo = ci + 1;
    slots.forEach((raw, vi) => {
      const verseNo = vi + 1;
      const ref = `${book.osis}.${chapterNo}.${verseNo}`;
      const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/);
      const title = titleMatch ? clean(titleMatch[1]) : null;
      let text = clean(titleMatch ? raw.replace(titleMatch[0], ' ') : raw);
      if (title) titles.push(`${ref} ${title}`);
      if (NOTE_RE.test(text)) {
        check(NOTE_VERSES.includes(ref), `${ref} 본문 대신 메모가 있음: ${text}`);
        notes.push(`${ref} "${text}"`);
        text = '';
      }
      if (text === '(없음)') {
        check(TEXT_OMITTED.includes(ref) || TEXT_DROPPED.includes(ref), `${ref} 예상하지 못한 "(없음)"`);
        text = '';
      }
      check(!/[<>]/.test(text), `${ref} 태그가 남음: ${text.slice(0, 60)}`);
      if (text === '') {
        foundEmpty.push(ref);
        check(expectedEmpty.has(ref), `${ref} 예상하지 못한 빈 절`);
        if (merged.has(ref)) {
          const prev = verses[verses.length - 1];
          // 앞 칸도 합쳐진 경우(시 92:1-3)에는 마지막으로 남은 절에 이어 붙인다.
          check(prev && prev.book === bookNo && prev.chapter === chapterNo && prev.verse < verseNo, `${ref} 합칠 앞 절이 없음`);
          if (prev) prev.label = `${prev.verse}-${verseNo}`;
        } else if (omitted.has(ref)) {
          verses.push({ vkey: bookNo * 1e6 + chapterNo * 1e3 + verseNo, book: bookNo, chapter: chapterNo, verse: verseNo, label: String(verseNo), text: '', title, omitted: 1 });
        }
        return;
      }
      check(!expectedEmpty.has(ref), `${ref} 빈 절 목록에 있는데 본문이 있음`);
      verses.push({ vkey: bookNo * 1e6 + chapterNo * 1e3 + verseNo, book: bookNo, chapter: chapterNo, verse: verseNo, label: String(verseNo), text, title, omitted: 0 });
    });
  });
});
check(foundEmpty.length === expectedEmpty.size, `빈 절 ${foundEmpty.length}개 (${expectedEmpty.size}개여야 함)`);

// 4. 표본 확인: KorRV와 대한성서공회 웹이 같은 절(2026-11-19 대조)
const SAMPLES = { 1001001: '태초에 하나님이 천지를 창조하시니라', 43003016: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라' };
for (const [vkey, expected] of Object.entries(SAMPLES)) {
  const v = verses.find((x) => x.vkey === Number(vkey));
  check(v?.text === expected, `표본 ${vkey} 불일치: ${v?.text}`);
}

// 5. 글자 목록(한글·공백 밖의 문자)
const chars = new Map();
for (const v of verses) for (const ch of v.text) if (!/[가-힣\s]/.test(ch)) chars.set(ch, (chars.get(ch) ?? 0) + 1);

// 6. 보고서
const count = { books: books.length, chapters: books.reduce((n, b) => n + b.chapters.length, 0), rows: verses.length, text: verses.filter((v) => !v.omitted).length, omitted: verses.filter((v) => v.omitted).length, merged: verses.filter((v) => v.label.includes('-')).length };
const report = `# 본문 데이터 검증 보고서 (KorRV)

- 만든 날: ${new Date().toISOString().slice(0, 10)}
- 원본: \`data/sources/KorRV/KorRV.zip\` (SHA-256 \`${sourceSha}\`)
- 결과: ${problems.length === 0 ? '통과' : `실패 ${problems.length}건`}

| 항목 | 값 |
| --- | --- |
| 책 | ${count.books} |
| 장 | ${count.chapters} |
| 절 행 | ${count.rows} (본문 ${count.text}, "(없음)" ${count.omitted}) |
| 합친 절 라벨 | ${count.merged} (${verses.filter((v) => v.label.includes('-')).map((v) => `${BOOKS[v.book - 1][2]} ${v.chapter}:${v.label}`).join(', ')}) |
| 버린 칸 | ${[...notInKorean].join(', ')} (개역한글에 없는 칸) |
| 메모를 지우고 합친 칸 | ${notes.join(', ')} |
| 시편 등 표제 | ${titles.length}개 |

## 한글·공백 밖의 문자

${[...chars].sort((a, b) => b[1] - a[1]).map(([c, n]) => `\`${c}\` ${n}`).join(' · ')}

## 알려진 한계

KorRV는 위키문헌 판이라 대한성서공회 개역한글과 맞춤법("할지라도"↔"할찌라도")·띄어쓰기가 다른 절이 있다(SOURCE.md 표본 대조). 공개 출시 전 대한성서공회 본문으로 바꿀지 결정한다.
${problems.length ? `\n## 실패\n\n${problems.map((p) => `- ${p}`).join('\n')}\n` : ''}`;
mkdirSync(dirname(OUT_REPORT), { recursive: true });
writeFileSync(OUT_REPORT, report);

if (problems.length) {
  console.error(`검증 실패 ${problems.length}건 → ${OUT_REPORT}`);
  process.exit(1);
}

// 7. JSON(중간 산출물)
mkdirSync(dirname(OUT_JSON), { recursive: true });
writeFileSync(OUT_JSON, JSON.stringify({ sourceSha, verses }));

// 8. bible.db
mkdirSync(dirname(OUT_DB), { recursive: true });
rmSync(OUT_DB, { force: true });
const db = new DatabaseSync(OUT_DB);
db.exec(`
  PRAGMA user_version = ${SCHEMA_VERSION};
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE books (
    id INTEGER PRIMARY KEY, osis TEXT NOT NULL UNIQUE, name TEXT NOT NULL, abbr TEXT NOT NULL,
    testament TEXT NOT NULL CHECK (testament IN ('OT', 'NT')), chapters INTEGER NOT NULL
  );
  CREATE TABLE verses (
    vkey INTEGER PRIMARY KEY, book INTEGER NOT NULL REFERENCES books(id), chapter INTEGER NOT NULL,
    verse INTEGER NOT NULL, label TEXT NOT NULL, text TEXT NOT NULL, title TEXT, omitted INTEGER NOT NULL DEFAULT 0
  );
  CREATE VIRTUAL TABLE verses_fts USING fts5(text, content='verses', content_rowid='vkey', tokenize='unicode61');
`);
const meta = db.prepare('INSERT INTO meta VALUES (?, ?)');
for (const [k, v] of Object.entries({
  schema_version: String(SCHEMA_VERSION), translation_code: 'KRV', translation_name: '개역한글판',
  edition: '위키문헌 판 (CrossWire KorRV 2.0.1)', license: 'Public Domain (저작재산권 소멸, 2011-12-31)',
  source_sha256: sourceSha, built_at: new Date().toISOString(),
})) meta.run(k, v);
const bookStmt = db.prepare('INSERT INTO books VALUES (?, ?, ?, ?, ?, ?)');
BOOKS.forEach(([osis, name, abbr, chapters], i) => bookStmt.run(i + 1, osis, name, abbr, i < 39 ? 'OT' : 'NT', chapters));
const verseStmt = db.prepare('INSERT INTO verses VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
db.exec('BEGIN');
for (const v of verses) verseStmt.run(v.vkey, v.book, v.chapter, v.verse, v.label, v.text, v.title, v.omitted);
db.exec('COMMIT');
db.exec("INSERT INTO verses_fts(verses_fts) VALUES ('rebuild'); VACUUM;");
db.close();

// 9. 앱이 기기에 복사할 파일 이름에 쓰는 버전(파일 내용의 해시). bible.db가 바뀌면 앱이 새로 복사한다.
const dbVersion = createHash('sha256').update(readFileSync(OUT_DB)).digest('hex').slice(0, 12);
writeFileSync(
  join(ROOT, 'src/data/bible/version.ts'),
  `// 자동 생성: npm run bible:build. 손으로 고치지 않는다.\nexport const BIBLE_DB_VERSION = '${dbVersion}';\n`,
);
console.log(`통과: ${count.rows}절 → ${OUT_DB}, 보고서 ${OUT_REPORT}`);

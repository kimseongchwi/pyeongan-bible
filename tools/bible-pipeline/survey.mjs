// 확인용: 책·장·절 수, 빈 절, 태그 종류와 예시를 보여 준다.
import { extract } from './extract.mjs';

const { books, tags } = extract(process.argv[2]);
const chapters = books.reduce((n, b) => n + b.chapters.length, 0);
const verses = books.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.length, 0), 0);
console.log('books', books.length, 'chapters', chapters, 'verse slots', verses);
console.log('tags', JSON.stringify(Object.fromEntries(tags)));
const empty = [];
const samples = new Map();
for (const b of books) b.chapters.forEach((c, ci) => c.forEach((v, vi) => {
  const ref = `${b.osis}.${ci + 1}.${vi + 1}`;
  if (v.trim() === '') empty.push(ref);
  for (const t of v.matchAll(/<([a-zA-Z]+)[^>]*>/g)) if (!samples.has(t[1])) samples.set(t[1], `${ref}: ${v.slice(0, 200)}`);
}));
console.log('empty', empty.length, empty.slice(0, 30).join(' '));
for (const [t, s] of samples) console.log(`[${t}]`, s);

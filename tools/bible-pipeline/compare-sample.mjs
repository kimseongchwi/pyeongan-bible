// 표본 대조: 대한성서공회 개역한글 웹 페이지(미리 내려받은 HTML)와 KorRV를 절마다 비교한다.
// 사용법: node compare-sample.mjs <모듈 폴더> <HTML 폴더>  (HTML 파일 이름: <osis>_<장>.html)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { extract } from './extract.mjs';

const [moduleDir, htmlDir] = process.argv.slice(2);
const { books } = extract(moduleDir);

const clean = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function webVerses(html) {
  const body = html.slice(html.indexOf('class="bible_read"'));
  const out = [];
  for (const part of body.split('<span class="number">').slice(1)) {
    const label = clean(part.slice(0, part.indexOf('</span>')));
    let text = part.slice(part.indexOf('</span>') + 7);
    text = text.slice(0, text.search(/<br\s*\/?>/i));
    // 각주 번호(예: "1)")는 본문이 아니므로 뺀다.
    out.push({ label, text: clean(text).replace(/(^|\s)\d+\)/g, '$1') });
  }
  return out;
}

let same = 0;
let diff = 0;
for (const file of readdirSync(htmlDir).filter((f) => f.endsWith('.html'))) {
  const [osis, ch] = file.replace('.html', '').split('_');
  const chapter = books.find((b) => b.osis === osis).chapters[Number(ch) - 1].map((v) => clean(v.replace(/<title[^>]*>.*?<\/title>/, '')));
  for (const { label, text } of webVerses(readFileSync(join(htmlDir, file), 'utf8'))) {
    const first = Number(label.split('-')[0]);
    const ours = chapter[first - 1] ?? '(없는 칸)';
    if (ours === text || (text === '(없음)' && ours === '')) { same++; continue; }
    diff++;
    console.log(`${osis} ${ch}:${label}\n  웹   ${text}\n  KorRV ${ours}`);
  }
}
console.log(`같음 ${same} · 다름 ${diff}`);

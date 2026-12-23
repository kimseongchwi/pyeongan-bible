/**
 * 로컬 사이트 만들기: docs/site/에 소개(index)·개인정보 처리방침(privacy)·이용약관(terms) 세 쪽을 쓴다.
 *   node tools/site/build.js          만들기
 *   node tools/site/build.js --serve  만들고 http://127.0.0.1:8090 에서 보기
 * 개인정보 처리방침과 이용약관의 글은 src/features/about/legalText.json 하나다. 앱과 이 사이트가 같은 파일을 읽는다. 고친 뒤 이 도구를 다시 돌린다.
 * 아직 인터넷에 올리지 않았다. Play에 내려면 개인정보 처리방침 쪽을 누구나 열 수 있는 주소에 올려야 한다.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const OUT = path.join(__dirname, '..', '..', 'docs', 'site');
const EMAIL = require('../../src/features/about/legalText.json').contact;

const css = `:root{--paper:#f6f7f9;--surface:#fff;--ink:#12161c;--muted:#5b6470;--line:#e3e6eb;--primary:#2f5bea;--soft:#e9eeff;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--paper:#12161c;--surface:#1b212a;--ink:#f2f4f7;--muted:#aab3c0;--line:#2b333f;--primary:#9db4ff;--soft:#232f52;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:system-ui,-apple-system,"Noto Sans KR","Malgun Gothic",sans-serif;font-size:17px;line-height:1.7}
main{max-width:720px;margin:0 auto;padding:24px 20px 64px}
header.top{display:flex;align-items:center;gap:12px;max-width:720px;margin:0 auto;padding:20px 20px 0}
header.top img{width:44px;height:44px;border-radius:12px}
header.top a.name{font-size:18px;font-weight:700;color:var(--ink);text-decoration:none}
nav{display:flex;flex-wrap:wrap;gap:8px;max-width:720px;margin:0 auto;padding:12px 20px 0}
nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:22px;background:var(--surface);border:1px solid var(--line);color:var(--ink);font-size:15px;font-weight:600;text-decoration:none}
nav a[aria-current=page]{background:var(--ink);border-color:var(--ink);color:var(--paper)}
h1{margin:16px 0 4px;font-size:30px;line-height:1.3;letter-spacing:-.02em}
h2{margin:0 0 6px;font-size:18px}
p{margin:0 0 8px}
.lead{color:var(--muted);margin-bottom:20px}
section{padding:18px 20px;margin-top:12px;border-radius:20px;background:var(--surface);border:1px solid var(--line)}
section p:last-child,section ul:last-child,section ol:last-child{margin-bottom:0}
.sheet{padding:22px 20px;border-radius:20px;background:var(--surface);border:1px solid var(--line)}
.sheet section{padding:0;margin-top:24px;border:0;border-radius:0;background:none}
.sheet section:first-child{margin-top:0}
ul,ol{margin:0 0 8px;padding-left:22px}
a{color:var(--primary)}
.date{margin-top:20px;color:var(--muted);font-size:15px}
footer{max-width:720px;margin:0 auto;padding:0 20px 40px;color:var(--muted);font-size:15px}`;

const pages = [
  ['index.html', '소개'],
  ['privacy.html', '개인정보 처리방침'],
  ['terms.html', '이용약관'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const section = (ordered) => ([title, ...body]) =>
  `<section>\n<h2>${esc(title)}</h2>\n${body
    .map((b) => (Array.isArray(b) ? `<${ordered ? 'ol' : 'ul'}>\n${b.map((li) => `<li>${esc(li)}</li>`).join('\n')}\n</${ordered ? 'ol' : 'ul'}>` : `<p>${esc(b)}</p>`))
    .join('\n')}\n</section>`;

function page(file, title, lead, sections, date, ordered, sheet) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${file === 'index.html' ? '평안성경' : `평안성경 ${title}`}</title>
<link rel="icon" href="icon.png">
<link rel="stylesheet" href="site.css">
</head>
<body>
<header class="top"><img src="icon.png" alt=""><a class="name" href="index.html">평안성경</a></header>
<nav aria-label="쪽">
${pages.map(([f, t]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${t}</a>`).join('\n')}
</nav>
<main>
<h1>${esc(file === 'index.html' ? '평안성경' : title)}</h1>
${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
${sheet ? `<div class="sheet">\n${sections.map(section(ordered)).join('\n')}\n</div>` : sections.map(section(ordered)).join('\n')}
${date ? `<p class="date">${date}부터 적용</p>` : ''}
</main>
<footer>문의 <a href="mailto:${EMAIL}">${EMAIL}</a></footer>
</body>
</html>
`;
}

const intro = [
  ['읽기', '본문 글씨를 6단계로 키우고 줄 간격과 글꼴, 바탕색을 고를 수 있어요. 읽던 절을 기억해서 홈에서 바로 이어 읽어요.'],
  ['소리로 듣기', '본문 아래 [듣기]를 누르면 휴대폰 음성으로 읽어 드려요. 장이 끝나면 다음 장으로 넘어가고, 빠르기와 잠들기 전 끄기를 고를 수 있어요.'],
  ['찾기', '"요3:16"이나 "요한복음 3장 16절"처럼 쓰면 그 말씀으로 바로 가요. 낱말로 성경 전체에서 찾을 수도 있어요.'],
  ['내 기록', '마음에 닿은 말씀에 책갈피, 형광펜, 메모를 남기고 한곳에서 모아 봐요. 파일로 내보내 두었다가 새 휴대폰에서 되살릴 수 있어요.'],
  ['성경 통독', '성경 전체·구약·신약 가운데 하나를 고르고 하루 분량이나 기간을 정하면, 날마다 오늘 읽을 말씀과 끝나는 날을 알려 드려요. 며칠 빠져도 밀린 분량은 쌓이지 않아요.'],
  ['걱정 없이', '회원 가입, 로그인, 광고가 없어요. 기록은 휴대폰에만 저장하고 앱이 스스로 어디로도 보내지 않아요. 인터넷이 없어도 성경을 읽을 수 있어요.'],
  [
    '성경 본문',
    '개역한글판(1961)을 바탕으로 했어요. 대한성서공회 저작권 안내에 따르면 저작재산권 보호기간이 2011년 12월 31일에 끝났어요.',
    '본문 파일은 위키문헌 판이라 대한성서공회 책과 다른 곳이 있어요.',
  ],
];

const legal = require('../../src/features/about/legalText.json');
const legalSections = (doc) =>
  doc.sections.map((sec) => [sec.title, ...sec.body.map((part) => (Array.isArray(part) ? part.map(fillOf(doc)) : fillOf(doc)(part)))]);
const fillOf = (doc) => (text) => text.replace('{contact}', legal.contact).replace('{date}', doc.date);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'site.css'), css + '\n');
fs.copyFileSync(path.join(__dirname, '..', '..', 'docs', 'store', 'icon-512.png'), path.join(OUT, 'icon.png'));
fs.writeFileSync(path.join(OUT, 'index.html'), page('index.html', '소개', '편하게 읽고 듣는 개역한글 성경. Android 앱이에요.', intro));
fs.writeFileSync(path.join(OUT, 'privacy.html'), page('privacy.html', '개인정보 처리방침', legal.privacy.lead, legalSections(legal.privacy), '', true, true));
fs.writeFileSync(path.join(OUT, 'terms.html'), page('terms.html', '이용약관', legal.terms.lead, legalSections(legal.terms), '', true, true));
console.log('docs/site: index.html, privacy.html, terms.html, site.css, icon.png');

if (process.argv.includes('--serve')) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
  http
    .createServer((req, res) => {
      const name = path.basename(decodeURIComponent((req.url || '/').split('?')[0])) || 'index.html';
      const file = path.join(OUT, name);
      if (!TYPES[path.extname(name)] || !fs.existsSync(file)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('없는 쪽이에요');
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(name)] });
      fs.createReadStream(file).pipe(res);
    })
    .listen(8090, '127.0.0.1', () => console.log('http://127.0.0.1:8090'));
}

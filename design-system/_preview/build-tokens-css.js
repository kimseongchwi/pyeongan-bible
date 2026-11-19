// 로컬 확인용: tokens.json에서 페이지가 만드는 tokens.css와 같은 모양(변수 + 글자 스타일 클래스)을 만든다.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'project');
const t = JSON.parse(fs.readFileSync(path.join(root, 'tokens.json'), 'utf8'));
const themes = t.color.themes.map((x) => x.id);
const first = themes[0];

const val = (tok, theme) =>
  typeof tok.value === 'string' ? (theme === first ? tok.value : null) : (tok.value[theme] ?? null);

const block = (selector, theme) => {
  const lines = [];
  for (const tok of t.color.tokens) {
    const v = val(tok, theme);
    if (v) lines.push(`  --${tok.name}: ${v};`);
  }
  for (const tok of (t.shadow && t.shadow.tokens) || []) {
    const v = val(tok, theme);
    if (v) lines.push(`  --${tok.name}: ${v};`);
  }
  return `${selector} {\n${lines.join('\n')}\n}\n`;
};

let css = '/* local approximation of the page-generated tokens.css */\n';
css += block(`:root, [data-theme="${first}"]`, first);
for (const th of themes.slice(1)) css += block(`[data-theme="${th}"]`, th);

const rootVars = [];
for (const fam of ['spacing', 'radius', 'size']) {
  for (const tok of (t[fam] && t[fam].tokens) || []) rootVars.push(`  --${tok.name}: ${tok.value};`);
}
for (const [k, v] of Object.entries(t.type.families)) rootVars.push(`  --font-${k}: ${v};`);
css += `:root {\n${rootVars.join('\n')}\n}\n`;

for (const g of t.type.groups) {
  for (const s of g.styles) {
    const fam = s.family || g.family;
    css += `.${s.name} { font-family: var(--font-${fam}); font-size: ${s.fontSize}; line-height: ${s.lineHeight}; font-weight: ${s.fontWeight}; }\n`;
  }
}

fs.writeFileSync(path.join(__dirname, 'tokens.css'), css);
console.log('wrote tokens.css', css.length, 'chars');

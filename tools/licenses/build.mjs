// 오픈소스 라이선스 목록 만들기: package.json의 dependencies와 그 아래 패키지를 모두 따라가며
// 이름·버전·라이선스 종류·라이선스 전문을 모아 src/features/about/licenses.json으로 쓴다.
// 사용법: npm run licenses:build (패키지를 더하거나 바꾼 뒤에 다시 돌린다)
// - devDependencies(개발 도구)는 앱에 들어가지 않으므로 넣지 않는다.
// - 앱 파일에 실제로 들어가지 않는 하위 패키지(예: expo의 명령줄 도구)도 일부 들어가지만, 빠뜨리는 것보다 낫다.
// - 라이선스 글이 패키지에 없으면 라이선스 종류의 표준 글을 쓰고, 저작권자는 package.json의 author로 채운다.
// - 같은 글은 한 번만 담는다(texts 배열 + 패키지마다 글 번호).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'src/features/about/licenses.json');
const LICENSE_FILE = /^(licen[sc]e|copying|notice)(\.(md|txt|markdown))?$/i;

const MIT = (holder) => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const BSD_BODY = `Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.`;

const BSD_3 = `

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.`;

const BSD_DISCLAIMER = `

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;

const UNLICENSE = `This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or distribute this
software, either in source code form or as a compiled binary, for any purpose,
commercial or non-commercial, and by any means.

For more information, please refer to <https://unlicense.org>`;

/** 패키지에 라이선스 글이 없을 때 쓰는 표준 글. "(MIT OR Apache-2.0)"처럼 고를 수 있으면 앞의 것. */
function standardText(license, holder) {
  const id = license.replace(/[()]/g, '').split(' OR ')[0].trim();
  if (id === 'MIT') return MIT(holder);
  if (id === 'BSD-2-Clause') return `BSD 2-Clause License\n\nCopyright (c) ${holder}\n\n${BSD_BODY}${BSD_DISCLAIMER}`;
  if (id === 'BSD-3-Clause') return `BSD 3-Clause License\n\nCopyright (c) ${holder}\n\n${BSD_BODY}${BSD_3}${BSD_DISCLAIMER}`;
  if (id === 'Unlicense') return UNLICENSE;
  return '';
}

function authorName(pkg) {
  if (typeof pkg.author === 'string') return pkg.author.replace(/\s*[<(].*$/, '');
  if (pkg.author && typeof pkg.author.name === 'string') return pkg.author.name;
  return `${pkg.name} contributors`;
}

/** 패키지 폴더 찾기: from 폴더에서 node 방식으로 name/package.json을 찾는다. */
function findPackageDir(name, fromDir) {
  try {
    const req = createRequire(join(fromDir, 'noop.js'));
    return dirname(req.resolve(`${name}/package.json`));
  } catch {
    // exports에 package.json이 없는 패키지: node_modules를 위로 올라가며 직접 찾는다.
    let dir = fromDir;
    for (;;) {
      const candidate = join(dir, 'node_modules', name);
      if (existsSync(join(candidate, 'package.json'))) return candidate;
      const parent = dirname(dir);
      if (parent === dir) return null;
      dir = parent;
    }
  }
}

function licenseText(dir) {
  const files = readdirSync(dir).filter((f) => LICENSE_FILE.test(f)).sort();
  return files.map((f) => readFileSync(join(dir, f), 'utf8').trim()).join('\n\n');
}

function licenseName(pkg) {
  if (typeof pkg.license === 'string') return pkg.license;
  if (pkg.license && typeof pkg.license.type === 'string') return pkg.license.type;
  if (Array.isArray(pkg.licenses)) return pkg.licenses.map((l) => l.type ?? l).join(' OR ');
  return '알 수 없음';
}

const seen = new Map();
const rootPkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const queue = Object.keys(rootPkg.dependencies ?? {}).map((name) => ({ name, from: ROOT }));

while (queue.length > 0) {
  const { name, from } = queue.shift();
  const dir = findPackageDir(name, from);
  if (!dir) continue;
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const key = `${pkg.name}@${pkg.version}`;
  if (seen.has(key)) continue;
  const license = licenseName(pkg);
  seen.set(key, { name: pkg.name, version: pkg.version, license, text: licenseText(dir) || standardText(license, authorName(pkg)) });
  for (const dep of Object.keys(pkg.dependencies ?? {})) queue.push({ name: dep, from: dir });
}

const list = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

// 같은 글은 한 번만 담는다.
const texts = [];
const index = new Map();
const packages = list.map(({ text, ...p }) => {
  if (!index.has(text)) {
    index.set(text, texts.length);
    texts.push(text);
  }
  return { ...p, text: index.get(text) };
});

const font = {
  name: '나눔명조 (NanumMyeongjo)',
  license: 'SIL Open Font License 1.1',
  text: readFileSync(join(ROOT, 'node_modules/@expo-google-fonts/nanum-myeongjo/LICENSE_FONT'), 'utf8').trim(),
};
writeFileSync(OUT, JSON.stringify({ font, texts, packages }) + '\n');
const missing = list.filter((p) => !p.text).length;
console.log(`패키지 ${list.length}개, 서로 다른 라이선스 글 ${texts.length}개를 썼어요: ${OUT}`);
console.log(`라이선스 글을 찾지 못한 패키지: ${missing}개`);

/// <reference types="node" />
// 오픈소스 라이선스 목록(licenses.json)이 비어 있거나 전문이 빠진 패키지가 없는지 본다.
// 패키지를 바꾼 뒤 `npm run licenses:build`를 잊으면 package.json의 직접 의존이 목록에 없어 실패한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const data = JSON.parse(readFileSync(new URL('./licenses.json', import.meta.url), 'utf8')) as {
  font: { name: string; license: string; text: string };
  texts: string[];
  packages: { name: string; version: string; license: string; text: number }[];
};
const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { dependencies: Record<string, string> };

test('글꼴과 모든 패키지에 라이선스 전문이 있다', () => {
  assert.ok(data.font.text.includes('SIL Open Font License'));
  for (const p of data.packages) assert.ok(data.texts[p.text]?.length > 0, `${p.name}@${p.version}`);
});

test('package.json의 직접 의존은 모두 목록에 있다(npm run licenses:build를 다시 돌렸는지)', () => {
  const names = new Set(data.packages.map((p) => p.name));
  for (const name of Object.keys(pkg.dependencies)) assert.ok(names.has(name), name);
});

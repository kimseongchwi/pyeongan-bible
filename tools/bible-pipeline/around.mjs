// 확인용: 지정한 절과 앞뒤 절의 원문을 보여 준다. 사용법: node around.mjs <모듈 폴더> Ps.72.20 Rom.9.2 ...
import { extract } from './extract.mjs';

const [dir, ...refs] = process.argv.slice(2);
const { books } = extract(dir);
for (const ref of refs) {
  const [osis, ch, vs] = ref.split('.');
  const c = books.find((b) => b.osis === osis).chapters[Number(ch) - 1];
  const v = Number(vs);
  console.log(`== ${ref} (장 ${c.length}칸)`);
  for (let i = Math.max(1, v - 1); i <= Math.min(c.length, v + 1); i++) console.log(`  ${i}: ${c[i - 1].replace(/<[^>]+>/g, '').trim().slice(0, 120)}`);
}

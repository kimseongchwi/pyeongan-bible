// SWORD zText(BlockType=BOOK, CompressType=ZIP) 모듈을 읽는다.
// .bzs: 블록 색인(12바이트: 압축 데이터 위치 u32, 압축 크기 u32, 풀린 크기 u32)
// .bzv: 절 색인(10바이트: 블록 번호 u32, 블록 안 위치 u32, 길이 u16)
// .bzz: zlib으로 압축된 블록들
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

export function readTestament(dir, prefix) {
  const bzs = readFileSync(join(dir, `${prefix}.bzs`));
  const bzv = readFileSync(join(dir, `${prefix}.bzv`));
  const bzz = readFileSync(join(dir, `${prefix}.bzz`));
  const blocks = [];
  for (let i = 0; i + 12 <= bzs.length; i += 12) {
    const off = bzs.readUInt32LE(i);
    const size = bzs.readUInt32LE(i + 4);
    const raw = bzs.readUInt32LE(i + 8);
    const data = inflateSync(bzz.subarray(off, off + size));
    if (data.length !== raw) throw new Error(`${prefix} 블록 ${i / 12} 크기가 다름: ${data.length} != ${raw}`);
    blocks.push(data);
  }
  const entries = [];
  for (let i = 0; i + 10 <= bzv.length; i += 10) {
    const block = bzv.readUInt32LE(i);
    const start = bzv.readUInt32LE(i + 4);
    const len = bzv.readUInt16LE(i + 8);
    entries.push(len === 0 ? '' : blocks[block].subarray(start, start + len).toString('utf8'));
  }
  return entries;
}

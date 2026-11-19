// 66권 기준표는 앱 코드(src/lib/books.ts)에 하나만 둔다. 파이프라인용 [OSIS, 이름, 약칭, 장 수] 꼴로 바꿔 내보낸다.
import { BOOKS as APP_BOOKS } from '../../src/lib/books.ts';

export const BOOKS = APP_BOOKS.map((b) => [b.osis, b.name, b.abbr, b.chapters]);

// KorRV에서 빈 칸인 절의 처리(2026-11-19 대한성서공회 웹과 대조, data/sources/KorRV/SOURCE.md).
// merged: 앞 절에 합쳐진 절 → 앞 절 라벨을 "n-m"으로 하고 이 절은 행을 만들지 않는다.
// omitted: 개역한글에 "(없음)"으로 표시되는 절 → 본문 없이 omitted=1로 남긴다.
// notInKorean: NRSV 절 체계에만 있는 칸 → 버린다.
export const EMPTY_VERSES = {
  merged: ['Ps.72.20', 'Isa.30.2', 'Isa.48.2', 'Jer.21.2', 'Ezek.24.5', 'Acts.15.26', 'Rom.9.2'],
  omitted: ['Matt.18.11', 'Mark.9.44', 'Mark.9.46', 'Mark.11.26', 'Mark.15.28', 'Luke.17.36', 'Luke.23.17', 'Acts.8.37', 'Acts.15.34', 'Acts.28.29', 'Rom.16.24'],
  notInKorean: ['2Cor.13.14', 'Rev.12.18'],
};

// 본문 대신 메모("12절과 상동", "상동", "(앞절과 동일)")가 든 칸. 대한성서공회 웹에서는 앞 절과 합친 절이다
// (수 2:12-13, 사 7:8-9, 시 92:1-3, 욥 31:33-34 확인). merged와 똑같이 처리한다.
// 이 목록 밖에서 같은 꼴의 메모가 나오면 검증이 실패한다.
export const NOTE_VERSES = [
  'Josh.2.13', 'Isa.7.9', 'Deut.6.19', 'Deut.15.5', 'Deut.30.10', 'Ps.92.2', 'Ps.92.3', 'Ps.105.6',
  '1Chr.16.13', 'Job.31.34', 'Job.35.11',
];
export const NOTE_RE = /^(\d+절과 (상동|같음)|상동|\(앞절과 동일\))$/;

// 본문 칸에 "(없음)"이라고 적힌 절. omitted로 처리한다. 단 삼상 30:31은 대한성서공회 웹에 칸이 없어(30절로 끝남) 버린다.
export const TEXT_OMITTED = ['Matt.17.21', 'Matt.23.14'];
export const TEXT_DROPPED = ['1Sam.30.31'];

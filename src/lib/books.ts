/**
 * 66권 기준표. 배열 순서 + 1이 책 번호(vkey의 책 자리)다.
 * name은 개역한글 책 이름, abbr는 개역한글 약칭, aliases는 사람들이 흔히 쓰는 다른 이름이다.
 * tools/bible-pipeline도 이 표를 쓴다.
 */
export type Book = {
  osis: string;
  name: string;
  abbr: string;
  chapters: number;
  aliases?: string[];
};

export const BOOKS: Book[] = [
  { osis: 'Gen', name: '창세기', abbr: '창', chapters: 50 },
  { osis: 'Exod', name: '출애굽기', abbr: '출', chapters: 40 },
  { osis: 'Lev', name: '레위기', abbr: '레', chapters: 27 },
  { osis: 'Num', name: '민수기', abbr: '민', chapters: 36 },
  { osis: 'Deut', name: '신명기', abbr: '신', chapters: 34 },
  { osis: 'Josh', name: '여호수아', abbr: '수', chapters: 24 },
  { osis: 'Judg', name: '사사기', abbr: '삿', chapters: 21 },
  { osis: 'Ruth', name: '룻기', abbr: '룻', chapters: 4 },
  { osis: '1Sam', name: '사무엘상', abbr: '삼상', chapters: 31 },
  { osis: '2Sam', name: '사무엘하', abbr: '삼하', chapters: 24 },
  { osis: '1Kgs', name: '열왕기상', abbr: '왕상', chapters: 22 },
  { osis: '2Kgs', name: '열왕기하', abbr: '왕하', chapters: 25 },
  { osis: '1Chr', name: '역대상', abbr: '대상', chapters: 29 },
  { osis: '2Chr', name: '역대하', abbr: '대하', chapters: 36 },
  { osis: 'Ezra', name: '에스라', abbr: '스', chapters: 10 },
  { osis: 'Neh', name: '느헤미야', abbr: '느', chapters: 13 },
  { osis: 'Esth', name: '에스더', abbr: '에', chapters: 10 },
  { osis: 'Job', name: '욥기', abbr: '욥', chapters: 42 },
  { osis: 'Ps', name: '시편', abbr: '시', chapters: 150 },
  { osis: 'Prov', name: '잠언', abbr: '잠', chapters: 31 },
  { osis: 'Eccl', name: '전도서', abbr: '전', chapters: 12 },
  { osis: 'Song', name: '아가', abbr: '아', chapters: 8, aliases: ['아가서'] },
  { osis: 'Isa', name: '이사야', abbr: '사', chapters: 66 },
  { osis: 'Jer', name: '예레미야', abbr: '렘', chapters: 52 },
  { osis: 'Lam', name: '예레미야애가', abbr: '애', chapters: 5, aliases: ['애가'] },
  { osis: 'Ezek', name: '에스겔', abbr: '겔', chapters: 48 },
  { osis: 'Dan', name: '다니엘', abbr: '단', chapters: 12 },
  { osis: 'Hos', name: '호세아', abbr: '호', chapters: 14 },
  { osis: 'Joel', name: '요엘', abbr: '욜', chapters: 3 },
  { osis: 'Amos', name: '아모스', abbr: '암', chapters: 9 },
  { osis: 'Obad', name: '오바댜', abbr: '옵', chapters: 1 },
  { osis: 'Jonah', name: '요나', abbr: '욘', chapters: 4 },
  { osis: 'Mic', name: '미가', abbr: '미', chapters: 7 },
  { osis: 'Nah', name: '나훔', abbr: '나', chapters: 3 },
  { osis: 'Hab', name: '하박국', abbr: '합', chapters: 3 },
  { osis: 'Zeph', name: '스바냐', abbr: '습', chapters: 3 },
  { osis: 'Hag', name: '학개', abbr: '학', chapters: 2 },
  { osis: 'Zech', name: '스가랴', abbr: '슥', chapters: 14 },
  { osis: 'Mal', name: '말라기', abbr: '말', chapters: 4 },
  { osis: 'Matt', name: '마태복음', abbr: '마', chapters: 28, aliases: ['마태'] },
  { osis: 'Mark', name: '마가복음', abbr: '막', chapters: 16, aliases: ['마가'] },
  { osis: 'Luke', name: '누가복음', abbr: '눅', chapters: 24, aliases: ['누가'] },
  { osis: 'John', name: '요한복음', abbr: '요', chapters: 21, aliases: ['요한'] },
  { osis: 'Acts', name: '사도행전', abbr: '행', chapters: 28, aliases: ['행전'] },
  { osis: 'Rom', name: '로마서', abbr: '롬', chapters: 16 },
  { osis: '1Cor', name: '고린도전서', abbr: '고전', chapters: 16 },
  { osis: '2Cor', name: '고린도후서', abbr: '고후', chapters: 13 },
  { osis: 'Gal', name: '갈라디아서', abbr: '갈', chapters: 6 },
  { osis: 'Eph', name: '에베소서', abbr: '엡', chapters: 6 },
  { osis: 'Phil', name: '빌립보서', abbr: '빌', chapters: 4 },
  { osis: 'Col', name: '골로새서', abbr: '골', chapters: 4 },
  { osis: '1Thess', name: '데살로니가전서', abbr: '살전', chapters: 5 },
  { osis: '2Thess', name: '데살로니가후서', abbr: '살후', chapters: 3 },
  { osis: '1Tim', name: '디모데전서', abbr: '딤전', chapters: 6 },
  { osis: '2Tim', name: '디모데후서', abbr: '딤후', chapters: 4 },
  { osis: 'Titus', name: '디도서', abbr: '딛', chapters: 3 },
  { osis: 'Phlm', name: '빌레몬서', abbr: '몬', chapters: 1 },
  { osis: 'Heb', name: '히브리서', abbr: '히', chapters: 13 },
  { osis: 'Jas', name: '야고보서', abbr: '약', chapters: 5 },
  { osis: '1Pet', name: '베드로전서', abbr: '벧전', chapters: 5 },
  { osis: '2Pet', name: '베드로후서', abbr: '벧후', chapters: 3 },
  { osis: '1John', name: '요한일서', abbr: '요일', chapters: 5, aliases: ['요한1서', '요1'] },
  { osis: '2John', name: '요한이서', abbr: '요이', chapters: 1, aliases: ['요한2서', '요2'] },
  { osis: '3John', name: '요한삼서', abbr: '요삼', chapters: 1, aliases: ['요한3서', '요3서'] },
  { osis: 'Jude', name: '유다서', abbr: '유', chapters: 1 },
  { osis: 'Rev', name: '요한계시록', abbr: '계', chapters: 22, aliases: ['계시록'] },
];

/** 성경 고르기 화면에서 책을 끊어 보여 주는 갈래(2026-12-16). from·to는 책 번호(1~66)다. */
export type BookGroup = { name: string; from: number; to: number };

export const BOOK_GROUPS: { ot: BookGroup[]; nt: BookGroup[] } = {
  ot: [
    { name: '모세오경', from: 1, to: 5 },
    { name: '역사서', from: 6, to: 17 },
    { name: '시가서', from: 18, to: 22 },
    { name: '대선지서', from: 23, to: 27 },
    { name: '소선지서', from: 28, to: 39 },
  ],
  nt: [
    { name: '복음서', from: 40, to: 43 },
    { name: '역사서', from: 44, to: 44 },
    { name: '바울서신', from: 45, to: 57 },
    { name: '일반서신', from: 58, to: 65 },
    { name: '예언서', from: 66, to: 66 },
  ],
};

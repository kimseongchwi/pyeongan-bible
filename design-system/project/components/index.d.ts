import type * as React from 'react';

/** 누르는 모든 동작의 기본 버튼. 높이 56(touch-primary) 이상, 글자 ui-button. 화면당 primary는 하나. */
export interface BigButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = 갈색 채움(화면의 주 행동 하나), secondary = 흰 바탕 + line-strong 테두리 */
  variant?: 'primary' | 'secondary';
  /** 글자 앞 장식 기호. 글자를 대신하지 않으며 화면 읽기 기능은 읽지 않는다. */
  icon?: React.ReactNode;
  /** 라벨 아래 보조 설명(ui-body) */
  sub?: React.ReactNode;
  /** 가로 전체 너비 */
  block?: boolean;
  /** large = 높이 72(touch-large), 홈 큰 버튼·절 메뉴 */
  size?: 'primary' | 'large';
  children?: React.ReactNode;
}
export declare function BigButton(props: BigButtonProps): React.ReactElement;

/** 본문 아래 고정 바: [이전 장] [듣기] [다음 장]. 다음 장이 주 버튼. */
export interface ReaderBottomBarProps { onPrev?: () => void; onListen?: () => void; onNext?: () => void }
export declare function ReaderBottomBar(props: ReaderBottomBarProps): React.ReactElement;

/** 화면 맨 위: 돌아가기 버튼, 가운데 제목, 오른쪽 자리 하나. backLabel이 빈 글자면 돌아가기 버튼이 없다(탭 바의 첫 화면). */
export interface ScreenHeaderProps { title: string; backLabel?: string; onBack?: () => void; right?: React.ReactNode }
export declare function ScreenHeader(props: ScreenHeaderProps): React.ReactElement;

/** 구약 39권 / 신약 27권 탭. 선택은 채움 + ✓. */
export interface TestamentTabsProps { value?: 'ot' | 'nt'; onChange?: (value: 'ot' | 'nt') => void }
export declare function TestamentTabs(props: TestamentTabsProps): React.ReactElement;

/** 성경 순서대로 3열 책 버튼. 약어 대신 전체 이름. */
export interface BookGridProps { books: string[]; selected?: string; onSelect?: (book: string) => void }
export declare function BookGrid(props: BookGridProps): React.ReactElement;

/** 장·절 번호 칸. 화면 읽기 기능은 "3장"처럼 단위까지 읽는다. */
export interface NumberGridProps { count: number; selected?: number; columns?: number; unit?: '장' | '절'; label?: string }
export declare function NumberGrid(props: NumberGridProps): React.ReactElement;

/** 홈의 이어 읽기 카드: 마지막 위치 + [이어 읽기]. */
export interface ContinueCardProps { reference: string; ago?: string; label?: string; actionLabel?: string; onContinue?: () => void }
export declare function ContinueCard(props: ContinueCardProps): React.ReactElement;

/** 절 하나. 선택하면 번호 배지 + verse-selected 바탕, 형광펜은 세 색. */
export interface VerseRowProps {
  number: number | string;
  text: string;
  selected?: boolean;
  highlight?: 'yellow' | 'green' | 'blue';
  /** 본문 단계(글자 크기) */
  size?: 18 | 20 | 24 | 28 | 34 | 40;
}
export declare function VerseRow(props: VerseRowProps): React.ReactElement;

/** 절을 고르면 올라오는 하단 메뉴: 책갈피·형광펜·메모·복사·공유·쉬운 설명. */
export interface VerseActionSheetProps { reference?: string; actions?: { label: string; icon?: React.ReactNode }[] }
export declare function VerseActionSheet(props: VerseActionSheetProps): React.ReactElement;

/** [작게] 단계 [크게]. 슬라이더 대신 쓴다. */
export interface ScaleStepperProps { label?: string; value?: number; min?: number; max?: number }
export declare function ScaleStepper(props: ScaleStepperProps): React.ReactElement;

/** 서너 개 중 하나 고르기(줄 간격, 바탕, 글꼴). 선택은 채움 + ✓. columns를 주면 여러 줄. */
export interface SegmentedButtonsProps { label?: string; options: string[]; value?: string; onChange?: (value: string) => void }
export declare function SegmentedButtons(props: SegmentedButtonsProps): React.ReactElement;

/** 지운 직후 10초 동안 보이는 되돌리기 띠. */
export interface UndoSnackbarProps { message?: string; actionLabel?: string; seconds?: number; onUndo?: () => void }
export declare function UndoSnackbar(props: UndoSnackbarProps): React.ReactElement;

/** 비어 있는 화면의 안내와 다음 행동 하나. */
export interface EmptyStateProps { title: string; body?: string; actionLabel?: string; onAction?: () => void }
export declare function EmptyState(props: EmptyStateProps): React.ReactElement;

/** 번역본 차이 같은 안내 띠와 링크 하나. */
export interface NoticeBannerProps { children?: React.ReactNode; actionLabel?: string; onAction?: () => void }
export declare function NoticeBanner(props: NoticeBannerProps): React.ReactElement;

/** 듣기 판(쓰지 않음, 2026-11-21): 듣기는 ReaderBottomBar의 [듣기]·[멈추기]로 한다. */
export interface AudioPanelProps { reference?: string; verse?: number; speed?: '느리게' | '보통' | '빠르게'; timer?: string; onPrev?: () => void; onNext?: () => void }
export declare function AudioPanel(props: AudioPanelProps): React.ReactElement;

/** AI 도움말 카드(V2). 성경 본문이 아님을 늘 표시하고, 출처 구절과 신고 버튼을 둔다. */
export interface AiCardProps { children?: React.ReactNode; citations?: string[]; source?: string; onReport?: () => void; onMore?: () => void }
export declare function AiCard(props: AiCardProps): React.ReactElement;

/** 화면 아래 주요 화면 바: 홈·성경·검색·내 정보. 본문 읽기처럼 자기 버튼 바가 있는 화면에서는 숨긴다. */
export interface TabBarProps { items?: { id: string; label: string }[]; value?: string; onChange?: (id: string) => void }
export declare function TabBar(props: TabBarProps): React.ReactElement;

declare global {
  interface Window {
    Pyeongan: {
      BigButton: typeof BigButton;
      ReaderBottomBar: typeof ReaderBottomBar;
      ScreenHeader: typeof ScreenHeader;
      TestamentTabs: typeof TestamentTabs;
      BookGrid: typeof BookGrid;
      NumberGrid: typeof NumberGrid;
      ContinueCard: typeof ContinueCard;
      VerseRow: typeof VerseRow;
      VerseActionSheet: typeof VerseActionSheet;
      ScaleStepper: typeof ScaleStepper;
      SegmentedButtons: typeof SegmentedButtons;
      UndoSnackbar: typeof UndoSnackbar;
      EmptyState: typeof EmptyState;
      NoticeBanner: typeof NoticeBanner;
      AudioPanel: typeof AudioPanel;
      AiCard: typeof AiCard;
      TabBar: typeof TabBar;
    };
  }
}

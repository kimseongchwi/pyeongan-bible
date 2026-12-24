// 평안성경 2안(2026-12-16)의 색·글자·간격. 기준은 design-canvas-v2 목업이다.
// 모든 연령이 쓰는 보통 크기 화면이 기본이고, 큰 글씨는 본문 단계로 고른다.
// 색과 글자 값은 이 파일에서만 정한다. 화면 코드에 값을 직접 쓰지 않는다.

export const colors = {
  "light": {
    "paper": "#f6f7f9",
    "surface": "#ffffff",
    "sepia": "#eef0f4",
    "ink": "#12161c",
    "ink-muted": "#5b6470",
    "line": "#e3e6eb",
    "line-strong": "#d5d9e0",
    "primary": "#2f5bea",
    "on-primary": "#ffffff",
    "primary-soft": "#e9eeff",
    "focus": "#1e44c4",
    "on-focus": "#ffffff",
    "verse-selected": "#e9eeff",
    "hl-yellow": "#ffe99a",
    "hl-green": "#c9efd3",
    "hl-blue": "#cfe2ff",
    "ai-card": "#eef0f4",
    "notice": "#fff4d6",
    "snackbar": "#12161c",
    "on-snackbar": "#ffffff",
    "snackbar-action": "#9db4ff"
  },
  "dark": {
    "paper": "#12161c",
    "surface": "#1c222b",
    "sepia": "#232a35",
    "ink": "#f2f4f7",
    "ink-muted": "#aab3c0",
    "line": "#2b3340",
    "line-strong": "#3a4352",
    "primary": "#9db4ff",
    "on-primary": "#12161c",
    "primary-soft": "#232f52",
    "focus": "#9db4ff",
    "on-focus": "#12161c",
    "verse-selected": "#232f52",
    "hl-yellow": "#5a4a1a",
    "hl-green": "#2e4a2a",
    "hl-blue": "#24384d",
    "ai-card": "#232a35",
    "notice": "#3a3222",
    "snackbar": "#f2f4f7",
    "on-snackbar": "#12161c",
    "snackbar-action": "#1e44c4"
  }
} as const;

/**
 * 말씀 카드의 바탕(2026-12-23). 카드는 그림으로 내보내므로 화면의 밝게·어둡게와 상관없이 늘 같은 색이다.
 * ink: 본문 글자, muted: 아래 작은 글자. 모두 바탕과 4.5:1 이상이다.
 */
export const cardThemes = {
  "blue": { "label": "파랑", "background": "#2f5bea", "ink": "#ffffff", "muted": "#e3eaff" },
  "night": { "label": "밤", "background": "#12161c", "ink": "#f2f4f7", "muted": "#aab3c0" },
  "paper": { "label": "종이", "background": "#fbf8f1", "ink": "#2a241b", "muted": "#6b6152" },
  "green": { "label": "초록", "background": "#1f5a45", "ink": "#ffffff", "muted": "#d5eadf" },
  "sunset": { "label": "노을", "background": "#a8442a", "ink": "#ffffff", "muted": "#ffe3d6" },
  "white": { "label": "흰색", "background": "#ffffff", "ink": "#12161c", "muted": "#5b6470" }
} as const;
export type CardThemeName = keyof typeof cardThemes;

export type ColorScheme = keyof typeof colors;
export type ColorName = keyof typeof colors.light;

/** 글자 스타일. ui-*는 화면 글자, verse-number는 절 번호의 가장 작은 크기. 본문 크기는 readSteps가 정한다. */
export const type = {
  "verse-number": {
    "fontSize": 12,
    "lineHeight": 12,
    "fontWeight": "700"
  },
  "ui-headline": {
    "fontSize": 26,
    "lineHeight": 34,
    "fontWeight": "700"
  },
  "ui-title": {
    "fontSize": 18,
    "lineHeight": 26,
    "fontWeight": "700"
  },
  "ui-button": {
    "fontSize": 16,
    "lineHeight": 24,
    "fontWeight": "600"
  },
  "ui-body": {
    "fontSize": 15,
    "lineHeight": 22,
    "fontWeight": "400"
  },
  "ui-caption": {
    "fontSize": 13,
    "lineHeight": 18,
    "fontWeight": "400"
  }
} as const;

export type TypeStyleName = keyof typeof type;

/** 본문 글자 6단계. 기본은 2단계(18). */
export const readSteps = [16, 18, 20, 24, 28, 34] as const;

export const spacing = {
  "space-1": 4,
  "space-2": 8,
  "space-3": 12,
  "space-4": 16,
  "gutter": 20,
  "space-6": 24,
  "space-8": 32
} as const;

export const radius = {
  "radius-sm": 8,
  "radius-md": 14,
  "radius-lg": 20,
  "radius-pill": 26
} as const;

export const size = {
  "touch-min": 44,
  "touch-primary": 48,
  "touch-large": 56
} as const;

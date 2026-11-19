// 평안성경 디자인 시스템의 tokens.json에서 만든 파일 (2026-11-19).
// 값을 바꿀 때는 디자인 시스템을 먼저 고치고 이 파일을 다시 만든다. 손으로 고치지 않는다.

export const colors = {
  "light": {
    "paper": "#fbf8f1",
    "surface": "#ffffff",
    "sepia": "#f4ecd8",
    "ink": "#2a2520",
    "ink-muted": "#5e564c",
    "line": "#e6ddce",
    "line-strong": "#8c8172",
    "primary": "#6b3e1d",
    "on-primary": "#ffffff",
    "primary-soft": "#f3e6d8",
    "focus": "#1f5fa8",
    "on-focus": "#ffffff",
    "verse-selected": "#dcebfa",
    "hl-yellow": "#ffe58a",
    "hl-green": "#cfefc2",
    "hl-blue": "#cfe3f7",
    "ai-card": "#eaf0f6",
    "notice": "#fff4d6",
    "snackbar": "#2a2520",
    "on-snackbar": "#ffffff",
    "snackbar-action": "#f2c38b"
  },
  "dark": {
    "paper": "#1c1a17",
    "surface": "#26221e",
    "sepia": "#2b261f",
    "ink": "#ede6da",
    "ink-muted": "#b9ae9e",
    "line": "#3a342d",
    "line-strong": "#7a7064",
    "primary": "#e0b07a",
    "on-primary": "#1c1a17",
    "primary-soft": "#3a2c1f",
    "focus": "#8ec0f5",
    "on-focus": "#1c1a17",
    "verse-selected": "#2f3b4a",
    "hl-yellow": "#5a4a1a",
    "hl-green": "#2e4a2a",
    "hl-blue": "#24384d",
    "ai-card": "#222a33",
    "notice": "#3a3222",
    "snackbar": "#ede6da",
    "on-snackbar": "#1c1a17",
    "snackbar-action": "#6b3e1d"
  }
} as const;

export type ColorScheme = keyof typeof colors;
export type ColorName = keyof typeof colors.light;

/** 글자 스타일. read-*는 본문(줄 간격 1.7), ui-*는 화면 글자. 'serif'는 명조 자리이며 글꼴 파일은 나중에 넣는다. */
export const type = {
  "read-18": {
    "fontSize": 18,
    "lineHeight": 31,
    "fontWeight": "400"
  },
  "read-20": {
    "fontSize": 20,
    "lineHeight": 34,
    "fontWeight": "400"
  },
  "read-24": {
    "fontSize": 24,
    "lineHeight": 41,
    "fontWeight": "400"
  },
  "read-28": {
    "fontSize": 28,
    "lineHeight": 48,
    "fontWeight": "400"
  },
  "read-34": {
    "fontSize": 34,
    "lineHeight": 58,
    "fontWeight": "400"
  },
  "read-40": {
    "fontSize": 40,
    "lineHeight": 68,
    "fontWeight": "400"
  },
  "read-24-serif": {
    "fontSize": 24,
    "lineHeight": 41,
    "fontWeight": "400",
    "fontFamily": "serif"
  },
  "verse-number": {
    "fontSize": 14,
    "lineHeight": 14,
    "fontWeight": "600"
  },
  "ui-headline": {
    "fontSize": 28,
    "lineHeight": 36,
    "fontWeight": "700"
  },
  "ui-title": {
    "fontSize": 24,
    "lineHeight": 32,
    "fontWeight": "700"
  },
  "ui-button": {
    "fontSize": 20,
    "lineHeight": 28,
    "fontWeight": "600"
  },
  "ui-body": {
    "fontSize": 18,
    "lineHeight": 26,
    "fontWeight": "400"
  }
} as const;

export type TypeStyleName = keyof typeof type;

/** 본문 글자 6단계. 기본은 3단계(24). */
export const readSteps = [18, 20, 24, 28, 34, 40] as const;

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
  "radius-md": 12,
  "radius-lg": 20
} as const;

export const size = {
  "touch-min": 48,
  "touch-primary": 56,
  "touch-large": 72
} as const;

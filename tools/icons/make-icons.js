/**
 * 앱 아이콘·적응형 아이콘·시작 화면 그림·파비콘·스토어 아이콘을 만든다.
 * 2안 아이콘(2026-12-22, 목업 A5): 위는 밝고 아래는 짙은 파란 바탕에 굵은 흰 선으로 그린 펼친 성경, 책등에서 위로 솟은 십자가.
 * 모양의 원본은 assets/brand/icon.svg와 같다. 이 컴퓨터에 그림 도구가 없어 pngjs로 직접 그린다.
 * 실행: node tools/icons/make-icons.js
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// 바탕: 위 왼쪽이 밝고 아래 오른쪽이 짙다(CSS linear-gradient(160deg, #4f78ff 0%, #2f5bea 45%, #1e3fb8 100%)와 같다). 가운데 색이 tokens.ts light.primary다.
const STOPS = [[0, hex('#4f78ff')], [0.45, hex('#2f5bea')], [1, hex('#1e3fb8')]];
const GX = Math.sin((160 * Math.PI) / 180), GY = -Math.cos((160 * Math.PI) / 180), GLEN = Math.abs(GX) + Math.abs(GY);
const blueAt = (fx, fy) => {
  const t = Math.min(1, Math.max(0, (((fx / 1024 - 0.5) * GX + (fy / 1024 - 0.5) * GY) / GLEN) + 0.5));
  const i = t < STOPS[1][0] ? 0 : 1;
  const [t0, c0] = STOPS[i], [t1, c1] = STOPS[i + 1];
  const k = (t - t0) / (t1 - t0);
  return c0.map((v, j) => v + (c1[j] - v) * k);
};
const WHITE = hex('#ffffff');

// 24칸 좌표계의 선(assets/brand/icon.svg와 같다)
const bezier = (p0, p1, p2, p3, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  });
const LINES = [
  // 펼친 책: 위 왼쪽 → 왼쪽 변 → 아래 → 오른쪽 변 → 위 오른쪽
  [...bezier([12, 6], [10, 4.5], [7, 4], [4, 4.5]), ...bezier([4, 17.5], [7, 17], [10, 17.5], [12, 19]), ...bezier([12, 19], [14, 17.5], [17, 17], [20, 17.5]), ...bezier([20, 4.5], [17, 4], [14, 4.5], [12, 6])],
  // 책등에서 위로 솟은 십자가
  [[12, -0.9], [12, 19]],
  [[9.7, 1.6], [14.3, 1.6]],
];
const UNIT = 34; // 24칸 한 칸의 크기(1024 기준)
const STROKE = 2.5 * UNIT;
const SEGS = LINES.flatMap((l) => l.slice(1).map((p, i) => [l[i], p])).map(([a, b]) => [512 + (a[0] - 12) * UNIT, 512 + (a[1] - 9.05) * UNIT, 512 + (b[0] - 12) * UNIT, 512 + (b[1] - 9.05) * UNIT]);

const nearSeg = (x, y, [ax, ay, bx, by], half) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 <= half * half;
};
const isMark = (x, y) => x > 160 && x < 864 && y > 100 && y < 924 && SEGS.some((s) => nearSeg(x, y, s, STROKE / 2));
const inRound = (x, y, w, r) => {
  if (x < 0 || x > w || y < 0 || y > w) return false;
  const cx = Math.min(Math.max(x, r), w - r), cy = Math.min(Math.max(y, r), w - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};

/**
 * size: 한 변(px). scale: 그림 크기(1 = 원본). background: 'full' 꽉 찬 파란 바탕, 'round' 둥근 네모, 'none' 투명.
 * art: 그림을 그릴지(바탕만 만들 때 false).
 */
function draw(file, { size, scale = 1, background = 'full', art = true }) {
  const png = new PNG({ width: size, height: size });
  const N = 4;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < N; sy++) {
        for (let sx = 0; sx < N; sx++) {
          const fx = ((px + (sx + 0.5) / N) / size) * 1024, fy = ((py + (sy + 0.5) / N) / size) * 1024;
          let col = null;
          if (background === 'full' || (background === 'round' && inRound(fx, fy, 1024, 236))) col = blueAt(fx, fy);
          if (art && isMark((fx - 512) / scale + 512, (fy - 512) / scale + 512)) col = WHITE;
          if (col) { r += col[0]; g += col[1]; b += col[2]; a += 1; }
        }
      }
      const i = (py * size + px) * 4;
      if (a > 0) { png.data[i] = Math.round(r / a); png.data[i + 1] = Math.round(g / a); png.data[i + 2] = Math.round(b / a); }
      png.data[i + 3] = Math.round((a / (N * N)) * 255);
    }
  }
  fs.writeFileSync(path.join(__dirname, '../..', file), PNG.sync.write(png));
  console.log(file, size);
}

draw('assets/images/icon.png', { size: 1024, scale: 0.86 });
draw('docs/store/icon-512.png', { size: 512, scale: 0.86 });
draw('assets/images/favicon.png', { size: 48, scale: 0.86 });
// 적응형 아이콘: 가운데 61%만 늘 보이므로 그림을 줄여 넣는다
draw('assets/images/android-icon-foreground.png', { size: 512, scale: 0.6, background: 'none' });
draw('assets/images/android-icon-background.png', { size: 512, art: false });
draw('assets/images/android-icon-monochrome.png', { size: 432, scale: 0.6, background: 'none' });
draw('assets/images/splash-icon.png', { size: 512, scale: 0.78, background: 'round' });

import { TILE, VIEW_H } from "./constants";
import { T, type Theme, type World } from "./world";

export function hash2(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function pixelDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  r = Math.round(r);
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/** Shared palette for ground and bricks, so every level reads the same way. */
export const PAL = {
  outline: "#1d2b1f",
  grass: "#5ac54f",
  grassLight: "#8be07a",
  grassDark: "#2f7a3a",
  dirt: "#c57d4b",
  dirtDark: "#a7633a",
  brick: "#d9733f",
  brickLight: "#f5a26d",
  brickDark: "#8a3f1f",
  brickOutline: "#3a1d0e",
};

const CLOUD_SPAN = 1400;

export class Background {
  private clouds: { x: number; y: number; s: number }[] = [];
  private farHills: { x: number; r: number }[] = [];
  private nearHills: { x: number; r: number }[] = [];
  private city: { x: number; w: number; h: number; seed: number }[] = [];

  constructor(worldW: number) {
    for (let i = 0; i < 9; i++) this.clouds.push({ x: hash2(i, 1) * CLOUD_SPAN, y: 18 + hash2(i, 2) * 70, s: 0.8 + hash2(i, 3) * 0.7 });
    for (let x = -60; x < worldW * 0.3 + 800; x += 70 + hash2(x, 4) * 60) this.farHills.push({ x, r: 46 + hash2(x, 5) * 34 });
    for (let x = -40; x < worldW * 0.55 + 800; x += 46 + hash2(x, 6) * 50) this.nearHills.push({ x, r: 16 + hash2(x, 7) * 18 });
    for (let x = -20, i = 0; x < worldW * 0.2 + 800; i++) {
      const w = 16 + Math.floor(hash2(i, 8) * 24);
      this.city.push({ x, w, h: 34 + Math.floor(hash2(i, 9) * 60), seed: i });
      x += w + 3 + Math.floor(hash2(i, 10) * 8);
    }
  }

  draw(ctx: CanvasRenderingContext2D, viewW: number, camX: number, camY: number, th: Theme, time: number) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, th.skyTop);
    g.addColorStop(1, th.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, VIEW_H);

    if (th.sun) {
      const sx = Math.round(viewW * 0.74);
      const sy = Math.round(150 - camY * 0.1);
      ctx.globalAlpha = 0.25;
      pixelDisc(ctx, sx, sy, 34, "#fff1c1");
      ctx.globalAlpha = 1;
      pixelDisc(ctx, sx, sy, 24, "#ffe08a");
      pixelDisc(ctx, sx - 4, sy - 4, 16, "#fff3c4");
    }

    // Clouds drift slowly and scroll a little with the camera.
    for (const c of this.clouds) {
      let x = (c.x + time * 4 - camX * 0.12) % CLOUD_SPAN;
      if (x < 0) x += CLOUD_SPAN;
      x -= 60;
      if (x > viewW + 10) continue;
      cloud(ctx, x, c.y - camY * 0.05, c.s);
    }

    const baseFar = Math.round(262 - camY * 0.3);
    if (th.city) {
      for (const b of this.city) {
        const x = Math.round(b.x - camX * 0.2);
        if (x + b.w < 0 || x > viewW) continue;
        ctx.fillStyle = "#b7d7ec";
        ctx.fillRect(x, baseFar - 40 - b.h, b.w, b.h + 60);
        ctx.fillStyle = "#d8ecf8";
        for (let wy = baseFar - 34 - b.h; wy < baseFar - 44; wy += 7)
          for (let wx = x + 3; wx < x + b.w - 3; wx += 5) if (hash2(wx + b.seed, wy) < 0.45) ctx.fillRect(wx, wy, 2, 3);
      }
    }

    for (const h of this.farHills) {
      const x = h.x - camX * 0.3;
      if (x + h.r < 0 || x - h.r > viewW) continue;
      pixelDisc(ctx, x, baseFar + 10, h.r + 1, shade(th.hillFar));
      pixelDisc(ctx, x, baseFar + 10, h.r, th.hillFar);
    }
    ctx.fillStyle = th.hillFar;
    ctx.fillRect(0, baseFar + 10, viewW, VIEW_H);

    const baseNear = Math.round(276 - camY * 0.55);
    for (const h of this.nearHills) {
      const x = h.x - camX * 0.55;
      if (x + h.r < 0 || x - h.r > viewW) continue;
      pixelDisc(ctx, x, baseNear, h.r + 1, PAL.outline);
      pixelDisc(ctx, x, baseNear, h.r, th.hillNear);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(Math.round(x - h.r * 0.4), Math.round(baseNear - h.r * 0.6), 2, 2);
      ctx.fillRect(Math.round(x - h.r * 0.2), Math.round(baseNear - h.r * 0.75), 2, 2);
    }
  }
}

function shade(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.round(v * 0.82));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const r = (v: number) => Math.round(v * s);
  pixelDisc(ctx, x + r(8), y + r(2), r(8), "#ffffff");
  pixelDisc(ctx, x + r(20), y - r(4), r(11), "#ffffff");
  pixelDisc(ctx, x + r(33), y + r(2), r(8), "#ffffff");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(Math.round(x + r(8)), Math.round(y + r(2)), r(26), r(8));
  ctx.fillStyle = "#d9f0ff";
  ctx.fillRect(Math.round(x + r(2)), Math.round(y + r(9)), r(38), 2);
}

/** Pre-renders the level's ground and ledges into one canvas. */
export function renderTiles(w: World): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w.width;
  c.height = w.height;
  const g = c.getContext("2d")!;
  const rows = w.height / TILE;
  const at = (col: number, r: number) => (col < 0 || col >= w.cols || r < 0 || r >= rows ? T.Empty : w.tiles[r * w.cols + col]);
  const solid = (col: number, r: number) => (col < 0 || col >= w.cols ? true : at(col, r) === T.Solid);
  const P = PAL;

  for (let col = 0; col < w.cols; col++) {
    let depth = 0;
    for (let r = 0; r < rows; r++) {
      const t = at(col, r);
      const x = col * TILE;
      const y = r * TILE;
      if (t !== T.Solid) depth = 0;
      if (t === T.Solid) {
        g.fillStyle = P.dirt;
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = P.dirtDark;
        for (let i = 0; i < 3; i++) {
          const h = hash2(col * 3 + i, r);
          g.fillRect(x + 1 + Math.floor(h * 12), y + 2 + Math.floor(hash2(r * 5 + i, col) * 11), 2, 2);
        }
        if (depth >= 2) {
          g.fillStyle = `rgba(60,25,10,${Math.min(0.22, (depth - 1) * 0.07)})`;
          g.fillRect(x, y, TILE, TILE);
        }
        const topOpen = !solid(col, r - 1) || r === 0;
        if (topOpen) {
          g.fillStyle = P.outline;
          g.fillRect(x, y, TILE, 1);
          g.fillStyle = P.grass;
          g.fillRect(x, y + 1, TILE, 5);
          g.fillStyle = P.grassLight;
          g.fillRect(x, y + 1, TILE, 1);
          g.fillStyle = P.grassDark;
          g.fillRect(x, y + 6, TILE, 1);
          g.fillStyle = P.grass;
          for (let tx = 1; tx < TILE - 1; tx += 5) if (hash2(col * 16 + tx, r) < 0.7) g.fillRect(x + tx, y + 7, 2, 2);
        }
        if (!solid(col - 1, r)) {
          g.fillStyle = P.outline;
          g.fillRect(x, y, 1, TILE);
        }
        if (!solid(col + 1, r)) {
          g.fillStyle = P.outline;
          g.fillRect(x + TILE - 1, y, 1, TILE);
        }
        if (r < rows - 1 && !solid(col, r + 1)) {
          g.fillStyle = P.outline;
          g.fillRect(x, y + TILE - 1, TILE, 1);
        }
        depth++;
      } else if (t === T.OneWay) {
        g.fillStyle = P.brickOutline;
        g.fillRect(x, y - 1, TILE, 12);
        g.fillStyle = P.brick;
        g.fillRect(x, y, TILE, 10);
        g.fillStyle = P.brickLight;
        g.fillRect(x, y, TILE, 1);
        g.fillStyle = P.brickDark;
        g.fillRect(x, y + 4, TILE, 1);
        g.fillRect(x + 7, y, 1, 4);
        g.fillRect(x + 3, y + 5, 1, 5);
        g.fillRect(x + 11, y + 5, 1, 5);
        if (at(col - 1, r) !== T.OneWay) {
          g.fillStyle = P.brickOutline;
          g.fillRect(x, y - 1, 1, 12);
        }
        if (at(col + 1, r) !== T.OneWay) {
          g.fillStyle = P.brickOutline;
          g.fillRect(x + TILE - 1, y - 1, 1, 12);
        }
      }
    }
  }
  return c;
}

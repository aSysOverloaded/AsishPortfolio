/* The career map: an overworld you click through. Pure canvas, same pixel style as the levels. */

import { stops } from "@/content/profile";
import { PAL, hash2, pixelDisc } from "./background";
import { getSprites } from "./sprites";

export const MAP_W = 384;
export const MAP_H = 216;

/** Pad centre for each stop, in the same order as `stops`. */
export const STOP_POS: { x: number; y: number }[] = [
  { x: 46, y: 160 },
  { x: 108, y: 104 },
  { x: 178, y: 156 },
  { x: 240, y: 98 },
  { x: 302, y: 156 },
  { x: 354, y: 100 },
];

type Pt = { x: number; y: number };

function control(i: number): Pt {
  const a = STOP_POS[i];
  const b = STOP_POS[i + 1];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = i % 2 === 0 ? 14 : -14;
  return { x: mx + (-dy / len) * bend, y: my + (dx / len) * bend };
}

function bez(i: number, t: number): Pt {
  const a = STOP_POS[i];
  const b = STOP_POS[i + 1];
  const c = control(i);
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

const riverX = (y: number) => 142 + Math.sin(y * 0.045) * 9;

function onWater(x: number, y: number) {
  return y > 40 && Math.abs(x - riverX(y)) < 8;
}

export class MapRenderer {
  completed = new Set<string>();
  selected = -1;

  private g: CanvasRenderingContext2D;
  private base: HTMLCanvasElement;
  private raf = 0;
  private last = 0;
  private time = 0;
  private cur = 0;
  private target = 0;
  private seg: { from: number; to: number; t: number } | null = null;
  private reduced: boolean;

  constructor(private canvas: HTMLCanvasElement) {
    canvas.width = MAP_W;
    canvas.height = MAP_H;
    this.g = canvas.getContext("2d")!;
    this.g.imageSmoothingEnabled = false;
    this.reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    this.base = this.paintBase();
    this.raf = requestAnimationFrame(this.frame);
  }

  goTo(i: number) {
    this.target = Math.max(0, Math.min(STOP_POS.length - 1, i));
    if (this.reduced) {
      this.cur = this.target;
      this.seg = null;
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (!this.last) this.last = now;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.seg && this.cur !== this.target) {
      const to = this.cur + Math.sign(this.target - this.cur);
      this.seg = { from: this.cur, to, t: 0 };
    }
    if (this.seg) {
      const far = Math.abs(this.target - this.cur) > 1;
      this.seg.t += dt / (far ? 0.38 : 0.6);
      if (this.seg.t >= 1) {
        this.cur = this.seg.to;
        this.seg = null;
      }
    }
    this.render();
  };

  /* ---------- Static layer ---------- */

  private paintBase(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = MAP_W;
    c.height = MAP_H;
    const g = c.getContext("2d")!;

    // Sky strip and mountains
    const sky = g.createLinearGradient(0, 0, 0, 44);
    sky.addColorStop(0, "#7fcbff");
    sky.addColorStop(1, "#cdeeff");
    g.fillStyle = sky;
    g.fillRect(0, 0, MAP_W, 44);
    for (let i = 0, x = -20; x < MAP_W + 40; i++) {
      const h = 22 + Math.floor(hash2(i, 31) * 20);
      const w = h * 1.5;
      for (let row = 0; row < h; row++) {
        const half = Math.round((row / h) * (w / 2));
        g.fillStyle = PAL.outline;
        g.fillRect(Math.round(x - half - 1), 46 - h + row, half * 2 + 2, 1);
        g.fillStyle = row < h * 0.28 ? "#ffffff" : row % 7 === 3 ? "#93a6bb" : "#a9b9cb";
        g.fillRect(Math.round(x - half), 46 - h + row, half * 2, 1);
      }
      x += w * 0.7 + hash2(i, 32) * 14;
    }

    // Meadow
    g.fillStyle = "#8fd47a";
    g.fillRect(0, 40, MAP_W, MAP_H - 40);
    g.fillStyle = PAL.outline;
    g.fillRect(0, 40, MAP_W, 1);
    g.fillStyle = "#6fbf5f";
    for (let x = 0; x < MAP_W; x += 6) pixelDisc(g, x + 3, 42, 3, "#6fbf5f");
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(hash2(i, 33) * MAP_W);
      const y = 46 + Math.floor(hash2(i, 34) * (MAP_H - 46));
      g.fillStyle = "#7cc46a";
      g.fillRect(x, y, 2, 1);
    }
    const flowers = ["#ffffff", "#ffd23f", "#ff8fab"];
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(hash2(i, 35) * MAP_W);
      const y = 48 + Math.floor(hash2(i, 36) * (MAP_H - 50));
      if (onWater(x, y)) continue;
      g.fillStyle = flowers[i % 3];
      g.fillRect(x, y, 1, 1);
    }

    // River
    for (let y = 41; y < MAP_H; y++) {
      const x = Math.round(riverX(y));
      g.fillStyle = "#3f8f3f";
      g.fillRect(x - 8, y, 16, 1);
      g.fillStyle = "#4aa8ff";
      g.fillRect(x - 7, y, 14, 1);
      g.fillStyle = "#7cc8ff";
      g.fillRect(x - 4, y, 6, 1);
    }

    // Pond
    pixelDisc(g, 30, 74, 13, "#3f8f3f");
    pixelDisc(g, 30, 74, 12, "#4aa8ff");
    pixelDisc(g, 27, 71, 5, "#a9dcff");

    // Path between stops (dots), with a bridge over the river
    for (let i = 0; i < STOP_POS.length - 1; i++) {
      const steps = 40;
      let lastX = -99;
      let lastY = -99;
      for (let k = 0; k <= steps; k++) {
        const p = bez(i, k / steps);
        if (Math.hypot(p.x - lastX, p.y - lastY) < 6) continue;
        lastX = p.x;
        lastY = p.y;
        if (onWater(p.x, p.y)) continue;
        g.fillStyle = "#c9a66b";
        g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 1, 4, 4);
        g.fillStyle = "#f3d9a4";
        g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 3);
      }
      // bridge where the path meets the river
      for (let k = 0; k <= 60; k++) {
        const p = bez(i, k / 60);
        if (!onWater(p.x, p.y)) continue;
        g.fillStyle = PAL.brickOutline;
        g.fillRect(Math.round(p.x) - 4, Math.round(p.y) - 4, 9, 8);
        g.fillStyle = "#b57a3c";
        g.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 3, 7, 6);
      }
    }

    // Trees, kept off the path, the stops and the water
    const clear = (x: number, y: number) => {
      if (y < 52 || onWater(x, y) || onWater(x + 6, y) || onWater(x - 6, y)) return false;
      if (Math.hypot(x - 30, y - 74) < 20) return false;
      for (const s of STOP_POS) if (Math.abs(x - s.x) < 26 && y > s.y - 48 && y < s.y + 34) return false;
      for (let i = 0; i < STOP_POS.length - 1; i++)
        for (let k = 0; k <= 20; k++) {
          const p = bez(i, k / 20);
          if (Math.hypot(p.x - x, p.y - y) < 13) return false;
        }
      return true;
    };
    const trees: Pt[] = [];
    for (let i = 0; i < 400 && trees.length < 34; i++) {
      const x = 8 + Math.floor(hash2(i, 37) * (MAP_W - 16));
      const y = 56 + Math.floor(hash2(i, 38) * (MAP_H - 62));
      if (!clear(x, y) || trees.some((t) => Math.hypot(t.x - x, t.y - y) < 12)) continue;
      trees.push({ x, y });
    }
    trees.sort((a, b) => a.y - b.y);
    for (const t of trees) {
      g.fillStyle = PAL.outline;
      g.fillRect(t.x - 2, t.y - 1, 4, 6);
      g.fillStyle = "#7a4a24";
      g.fillRect(t.x - 1, t.y, 2, 5);
      pixelDisc(g, t.x, t.y - 5, 7, PAL.outline);
      pixelDisc(g, t.x, t.y - 5, 6, "#3e8948");
      pixelDisc(g, t.x - 2, t.y - 7, 3, "#5ac54f");
    }
    return c;
  }

  /* ---------- Per frame ---------- */

  private render() {
    const g = this.g;
    g.drawImage(this.base, 0, 0);

    // Clouds drifting over the mountains
    for (let i = 0; i < 3; i++) {
      const x = ((hash2(i, 40) * MAP_W + this.time * (3 + i)) % (MAP_W + 60)) - 30;
      const y = 8 + i * 9;
      pixelDisc(g, x, y, 4, "#ffffff");
      pixelDisc(g, x + 6, y - 2, 5, "#ffffff");
      pixelDisc(g, x + 12, y, 4, "#ffffff");
    }

    // River sparkle
    if (!this.reduced)
      for (let i = 0; i < 6; i++) {
        const y = 44 + ((i * 31 + this.time * 14) % (MAP_H - 44));
        g.fillStyle = "#e6f6ff";
        g.fillRect(Math.round(riverX(y)) - 1 + (i % 2) * 2, Math.round(y), 2, 1);
      }

    stops.forEach((s, i) => {
      const p = STOP_POS[i];
      const sel = i === this.selected;
      pixelDisc(g, p.x, p.y, 8, "#c9a66b");
      pixelDisc(g, p.x, p.y, 7, sel ? "#fff3a6" : "#f3d9a4");
      if (sel && Math.floor(this.time * 3) % 2 === 0) {
        g.fillStyle = "#ffffff";
        g.fillRect(p.x - 10, p.y - 1, 2, 2);
        g.fillRect(p.x + 9, p.y - 1, 2, 2);
      }
      this.building(s.id, p.x, p.y - 4);
      if (this.completed.has(s.id)) this.star(p.x + 12, p.y - 34 + Math.round(Math.sin(this.time * 3 + i) * 1.5));
    });

    this.hero();
  }

  private hero() {
    const spr = getSprites();
    let x: number;
    let y: number;
    let moving = false;
    let dir = 1;
    if (this.seg) {
      const { from, to, t } = this.seg;
      const i = Math.min(from, to);
      const tt = to > from ? t : 1 - t;
      const p = bez(i, tt);
      x = p.x;
      y = p.y - Math.abs(Math.sin(t * Math.PI * 3)) * 2;
      moving = true;
      dir = STOP_POS[to].x >= STOP_POS[from].x ? 1 : -1;
    } else {
      x = STOP_POS[this.cur].x;
      y = STOP_POS[this.cur].y;
    }
    const legs = moving ? ["runA", "runB", "runC", "runD"][Math.floor(this.time * 12) % 4] : "stand";
    const bob = moving ? 0 : Math.floor(this.time * 1.6) % 2;
    const px = Math.round(x - 6);
    const py = Math.round(y - 14);
    const g = this.g;
    g.save();
    if (dir < 0) {
      g.translate(px + 12, 0);
      g.scale(-1, 1);
      g.translate(-px, 0);
    }
    g.drawImage(spr.upper, px, py + bob);
    g.drawImage(spr.legs[legs], px, py + 12);
    g.restore();
  }

  private star(cx: number, cy: number) {
    const rows = ["..o..", ".oyo.", "oyyyo", ".oyo.", "o.o.o"];
    const g = this.g;
    rows.forEach((r, y) => {
      for (let x = 0; x < 5; x++) {
        if (r[x] === ".") continue;
        g.fillStyle = r[x] === "o" ? PAL.outline : "#ffd23f";
        g.fillRect(cx - 2 + x, cy + y, 1, 1);
      }
    });
  }

  /** Buildings sit on (x, bottom) with the hero standing at their door. */
  private building(id: string, x: number, bottom: number) {
    const g = this.g;
    const o = PAL.outline;
    const box = (bx: number, by: number, w: number, h: number, fill: string) => {
      g.fillStyle = o;
      g.fillRect(bx - 1, by - 1, w + 2, h + 2);
      g.fillStyle = fill;
      g.fillRect(bx, by, w, h);
    };
    const roof = (cx: number, top: number, w: number, h: number, fill: string) => {
      for (let r = 0; r < h; r++) {
        const half = Math.round(((r + 1) / h) * (w / 2));
        g.fillStyle = o;
        g.fillRect(cx - half - 1, top + r, half * 2 + 2, 1);
        g.fillStyle = fill;
        g.fillRect(cx - half, top + r, half * 2, 1);
      }
    };
    const flag = (fx: number, fy: number, color: string) => {
      g.fillStyle = o;
      g.fillRect(fx, fy, 1, 9);
      g.fillStyle = color;
      for (let i = 0; i < 5; i++) g.fillRect(fx + 1 + i, fy + Math.round(Math.sin(this.time * 6 - i) * 0.8), 1, 3);
    };
    if (id === "nit") {
      box(x - 13, bottom - 16, 26, 16, "#fffef6");
      roof(x, bottom - 24, 30, 8, "#e0413a");
      box(x - 4, bottom - 30, 8, 10, "#fffef6");
      roof(x, bottom - 35, 10, 5, "#e0413a");
      pixelDisc(g, x, bottom - 25, 2, "#4aa8ff");
      for (const wx of [-10, -6, 4, 8]) box(x + wx, bottom - 12, 2, 3, "#6cc4ff");
      box(x - 2, bottom - 7, 4, 7, "#7a4a24");
      flag(x, bottom - 44, "#ffd23f");
    } else if (id === "intern") {
      box(x - 9, bottom - 11, 18, 11, "#ffe8b0");
      roof(x, bottom - 18, 22, 7, "#f08a3c");
      box(x - 2, bottom - 6, 4, 6, "#7a4a24");
      box(x + 4, bottom - 9, 3, 3, "#6cc4ff");
      box(x - 7, bottom - 9, 3, 3, "#6cc4ff");
    } else if (id === "uipath") {
      box(x - 7, bottom - 32, 14, 32, "#4a7bd1");
      for (let wy = bottom - 29; wy < bottom - 8; wy += 4) {
        g.fillStyle = "#cfe8ff";
        g.fillRect(x - 5, wy, 3, 2);
        g.fillRect(x - 1, wy, 3, 2);
        g.fillRect(x + 3, wy, 3, 2);
      }
      box(x - 2, bottom - 6, 4, 6, "#1f3d7a");
      g.fillStyle = o;
      g.fillRect(x, bottom - 40, 1, 8);
      if (Math.floor(this.time * 2) % 2 === 0) {
        g.fillStyle = "#ff4d4d";
        g.fillRect(x - 1, bottom - 42, 3, 2);
      }
    } else if (id === "projects") {
      box(x - 11, bottom - 12, 22, 12, "#b9c2cf");
      for (let r = 0; r < 5; r++) {
        g.fillStyle = o;
        g.fillRect(x - 12, bottom - 13 - r, 24 - r * 3, 1);
        g.fillStyle = "#6b7587";
        g.fillRect(x - 11, bottom - 13 - r, 22 - r * 3, 1);
      }
      box(x - 4, bottom - 8, 8, 8, "#4b5263");
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "#6b7587";
        g.fillRect(x - 3, bottom - 7 + i * 2, 6, 1);
      }
      pixelDisc(g, x + 8, bottom - 8, 2, "#ffd23f");
      g.fillStyle = o;
      g.fillRect(x + 8, bottom - 8, 1, 1);
      pixelDisc(g, x - 8, bottom - 20, 2, Math.floor(this.time * 2) % 2 ? "#fff3a6" : "#ffd23f");
    } else if (id === "retape") {
      box(x - 12, bottom - 20, 24, 20, "#2bb3a3");
      for (let wy = bottom - 17; wy < bottom - 6; wy += 4)
        for (let wx = x - 10; wx < x + 10; wx += 5) {
          g.fillStyle = "#c9fff7";
          g.fillRect(wx, wy, 3, 2);
        }
      box(x - 3, bottom - 6, 6, 6, "#14675e");
      box(x - 8, bottom - 25, 16, 3, "#ffffff");
      g.fillStyle = "#2bb3a3";
      g.fillRect(x - 6, bottom - 24, 12, 1);
    } else {
      // contact: post box
      g.fillStyle = o;
      g.fillRect(x - 1, bottom - 10, 3, 10);
      box(x - 6, bottom - 19, 12, 9, "#e0413a");
      g.fillStyle = o;
      g.fillRect(x - 4, bottom - 15, 8, 1);
      g.fillStyle = "#ffffff";
      g.fillRect(x - 3, bottom - 17, 6, 1);
      g.fillStyle = o;
      g.fillRect(x + 6, bottom - 22, 1, 6);
      g.fillStyle = "#ffd23f";
      g.fillRect(x + 7, bottom - 22, 3, 2);
      // an envelope floating up
      const ey = bottom - 30 - Math.round(Math.sin(this.time * 2) * 2);
      box(x - 4, ey, 8, 5, "#ffffff");
      g.fillStyle = o;
      g.fillRect(x - 3, ey + 1, 1, 1);
      g.fillRect(x - 2, ey + 2, 1, 1);
      g.fillRect(x - 1, ey + 3, 2, 1);
      g.fillRect(x + 1, ey + 2, 1, 1);
      g.fillRect(x + 2, ey + 1, 1, 1);
    }
  }
}

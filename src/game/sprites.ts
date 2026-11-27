/* All art is pixel maps drawn in code: one character per pixel, '.' is transparent. */

type Palette = Record<string, string>;

const PLAYER_PAL: Palette = {
  o: "#0a0a14",
  H: "#7c3aed",
  h: "#5b21b6",
  l: "#b49cff",
  f: "#15121f",
  e: "#5ef2ff",
  m: "#ff2e88",
  d: "#56637a",
  b: "#f1f5f9",
  x: "#ff2e88",
};

// Facing right. Head and torso, 12x12.
const UPPER = [
  "...ooooo....",
  "..oHHHHHo...",
  ".oHlHHHHHo..",
  ".oHHHfffffo.",
  ".omHffefefo.",
  ".omHfffffo..",
  ".ohHHffoo...",
  "..ohHHHHHo..",
  ".oHHlHHHHHo.",
  ".oHlHHHhHHo.",
  ".ohHHHHhHHo.",
  "..ohhhhhho..",
];
const UPPER_BLINK = UPPER.map((r, i) => (i === 4 ? r.replace(/e/g, "f") : r));

// Legs, 12x4.
const LEGS: Record<string, string[]> = {
  stand: ["...dd..dd...", "...dd..dd...", "...dd..dd...", "...bbx.bbx.."],
  runA: ["...dd..dd...", "..dd....dd..", ".dd......dd.", "bbx......bbx"],
  runB: ["....dddd....", "....dd.dd...", "....dd..dd..", "...bbx..bbx."],
  runC: ["...dd..dd...", "...dd...dd..", "..dd.....dd.", ".bbx.....bbx"],
  runD: ["....dddd....", "...dd.dd....", "..dd..dd....", ".bbx.bbx...."],
  jump: ["...dd..dd...", "...dd...dd..", "..bbx...dd..", "........bbx."],
  fall: ["..dd....dd..", ".dd......dd.", ".bbx.....bbx", "............"],
};

const BUG_PAL: Palette = { k: "#1a0b0b", R: "#ef4444", r: "#fca5a5", w: "#ffffff" };
const BUG_A = [
  "........k..k",
  ".........kk.",
  "...kkkkkkk..",
  "..kRRrrRkwk.",
  ".kRRRRRRkkk.",
  ".kRRRRRRRRk.",
  "..kkkkkkkk..",
  "..k.k..k.k..",
];
const BUG_B = [...BUG_A.slice(0, 7), ".k.k..k.k..."];

const CHAI_PAL: Palette = { o: "#3b1d0e", C: "#e0b07a", k: "#d9531e", K: "#9a3412" };
const CHAI = [
  "oooooooo",
  "oCCCCCCo",
  "okkkkkKo",
  ".okkkKo.",
  ".okkkKo.",
  "..okKo..",
  "..oooo..",
];

function compile(rows: string[], pal: Palette, solid?: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext("2d")!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      g.fillStyle = solid ?? pal[ch] ?? "#ff00ff";
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

export interface SpriteSet {
  upper: HTMLCanvasElement;
  upperBlink: HTMLCanvasElement;
  upperWhite: HTMLCanvasElement;
  upperGhost: HTMLCanvasElement;
  legs: Record<string, HTMLCanvasElement>;
  legsWhite: Record<string, HTMLCanvasElement>;
  bug: [HTMLCanvasElement, HTMLCanvasElement];
  chai: HTMLCanvasElement;
}

let sprites: SpriteSet | null = null;

export function getSprites(): SpriteSet {
  if (sprites) return sprites;
  const legs: Record<string, HTMLCanvasElement> = {};
  const legsWhite: Record<string, HTMLCanvasElement> = {};
  for (const [k, rows] of Object.entries(LEGS)) {
    legs[k] = compile(rows, PLAYER_PAL);
    legsWhite[k] = compile(rows, PLAYER_PAL, "#ffffff");
  }
  sprites = {
    upper: compile(UPPER, PLAYER_PAL),
    upperBlink: compile(UPPER_BLINK, PLAYER_PAL),
    upperWhite: compile(UPPER, PLAYER_PAL, "#ffffff"),
    upperGhost: compile(UPPER, PLAYER_PAL, "#ff2e88"),
    legs,
    legsWhite,
    bug: [compile(BUG_A, BUG_PAL), compile(BUG_B, BUG_PAL)],
    chai: compile(CHAI, CHAI_PAL),
  };
  return sprites;
}

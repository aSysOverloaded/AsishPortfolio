import { stops } from "@/content/profile";
import { ROWS, TILE } from "./constants";

export const T = { Empty: 0, Solid: 1, OneWay: 2, Fire: 3 } as const;
export type T = (typeof T)[keyof typeof T];

export interface Theme {
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  /** Pale city skyline behind the hills. */
  city: boolean;
  /** A low warm sun, for the evening level. */
  sun: boolean;
}

export interface Pt {
  x: number;
  y: number;
}
export interface IdPt extends Pt {
  id: string;
}

export interface LevelDef {
  id: string;
  width: number;
  theme: Theme;
  build: (z: LevelBuilder) => void;
}

export interface World {
  id: string;
  theme: Theme;
  cols: number;
  width: number;
  height: number;
  tiles: Uint8Array;
  spawn: Pt;
  goal: Pt;
  signs: IdPt[];
  /** Tech gems; id is the technology name. */
  gems: IdPt[];
  chai: Pt[];
  bugs: Pt[];
  checkpoints: Pt[];
}

/** Places things using columns and rows. Rows count from the top (0..19); the ground surface is row 17. */
export class LevelBuilder {
  private next = 0;
  constructor(
    private w: World,
    private stack: string[],
  ) {}

  private set(c: number, r: number, t: T) {
    if (r < 0 || r >= ROWS || c < 0 || c >= this.w.cols) return;
    this.w.tiles[r * this.w.cols + c] = t;
  }

  ground(c0: number, c1: number, top = 17) {
    this.block(c0, top, c1, ROWS - 1);
  }
  block(c0: number, r0: number, c1: number, r1: number) {
    for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) this.set(c, r, T.Solid);
  }
  /** One-way brick ledge: jump up through it, land on top. */
  plat(c: number, r: number, len: number) {
    for (let i = 0; i < len; i++) this.set(c + i, r, T.OneWay);
  }
  fire(c0: number, c1: number, r = 16) {
    for (let c = c0; c <= c1; c++) this.set(c, r, T.Fire);
  }
  /** The next technology of this stop's stack, as a gem at (c, r). */
  gem(c: number, r: number) {
    const id = this.stack[this.next++];
    if (id) this.w.gems.push({ id, x: c * TILE + 8, y: r * TILE + 8 });
  }
  /** A signpost whose card (a log id from content/profile.ts) shows when the player walks past. */
  sign(c: number, id: string, r = 16) {
    this.w.signs.push({ id, x: c * TILE + 8, y: (r + 1) * TILE });
  }
  bug(c: number, r = 16) {
    this.w.bugs.push({ x: c * TILE, y: (r + 1) * TILE - 8 });
  }
  chai(c: number, r: number) {
    this.w.chai.push({ x: c * TILE + 8, y: r * TILE + 8 });
  }
  checkpoint(c: number, r = 16) {
    this.w.checkpoints.push({ x: c * TILE + 8, y: (r + 1) * TILE });
  }
  spawn(c: number, r = 16) {
    this.w.spawn = { x: c * TILE + 3, y: (r + 1) * TILE - 14 };
  }
  goal(c: number, r = 16) {
    this.w.goal = { x: c * TILE + 8, y: (r + 1) * TILE };
  }
}

const DAY: Theme = { skyTop: "#6ec3ff", skyBottom: "#c2e9ff", hillFar: "#a6e08f", hillNear: "#6fcb63", city: false, sun: false };

export const LEVELS: Record<string, LevelDef> = {
  nit: {
    id: "nit",
    width: 64,
    theme: { ...DAY, skyTop: "#7fcbff", skyBottom: "#d6f1ff" },
    build: (z) => {
      z.ground(0, 19);
      z.ground(23, 63);
      z.spawn(3);
      z.sign(8, "education");
      z.plat(12, 14, 4);
      z.gem(13, 13); // Electronics
      z.gem(21, 12); // Data structures, over the pit
      // The ratings tower: climb it for the competitive programming sign.
      z.plat(27, 14, 5);
      z.plat(33, 11, 5);
      z.plat(27, 8, 5);
      z.plat(33, 5, 8);
      z.sign(37, "competitive", 4);
      z.gem(34, 4); // Algorithms, on top of the tower
      z.bug(46);
      z.goal(59);
    },
  },
  intern: {
    id: "intern",
    width: 52,
    theme: { ...DAY, skyTop: "#8ed2ff", hillFar: "#b4e6a0" },
    build: (z) => {
      z.ground(0, 51);
      z.spawn(3);
      z.sign(9, "intern-summer");
      z.plat(14, 14, 4);
      z.gem(15, 13); // Node.js
      z.bug(20);
      z.block(24, 15, 26, 16);
      z.gem(25, 14); // REST APIs
      z.sign(31, "intern-winter");
      z.gem(37, 13); // UiPath Studio
      z.goal(47);
    },
  },
  uipath: {
    id: "uipath",
    width: 96,
    theme: { ...DAY, city: true },
    build: (z) => {
      z.ground(0, 24);
      z.ground(28, 60);
      z.ground(64, 95);
      z.spawn(3);
      z.sign(8, "autopilot");
      z.plat(13, 14, 4);
      z.gem(14, 13); // TypeScript
      z.gem(26, 12); // LLMs, over the pit
      z.sign(33, "test-reporting");
      z.gem(36, 13); // Node.js
      z.bug(37);
      z.block(40, 14, 47, 16);
      z.sign(44, "unified-auth", 13);
      z.gem(42, 13); // Angular
      z.plat(50, 11, 5);
      z.gem(52, 10); // RxJS
      z.bug(56);
      z.chai(58, 15);
      z.gem(62, 12); // React, over the pit
      z.checkpoint(66);
      z.sign(70, "monaco-xss");
      z.plat(76, 14, 4);
      z.gem(77, 13); // Playwright
      z.plat(81, 11, 4);
      z.gem(83, 10); // WebdriverIO
      z.bug(79);
      z.sign(87, "org-migration");
      z.goal(92);
    },
  },
  projects: {
    id: "projects",
    width: 112,
    theme: { skyTop: "#ff9e7a", skyBottom: "#ffe2b0", hillFar: "#c9b77a", hillNear: "#7cbf5f", city: false, sun: true },
    build: (z) => {
      z.ground(0, 30);
      z.ground(34, 70);
      z.ground(75, 111);
      z.spawn(3);
      z.sign(8, "job-tracker");
      z.plat(13, 14, 4);
      z.gem(14, 13); // Next.js
      z.plat(19, 11, 4);
      z.gem(20, 10); // PostgreSQL
      z.sign(26, "job-queue");
      z.gem(29, 14); // Go
      z.gem(32, 12); // Redis, over the pit
      z.gem(36, 14); // Kafka
      z.bug(38);
      z.gem(40, 13); // Kubernetes
      z.sign(43, "marketing-agent");
      z.block(48, 14, 51, 16);
      z.gem(49, 13); // Python
      z.gem(53, 14); // FastAPI
      z.bug(56);
      z.checkpoint(58);
      z.sign(62, "contact-game");
      z.plat(72, 14, 2);
      z.gem(72, 13); // LangGraph, on the stepping stone
      z.sign(80, "job-search");
      z.chai(85, 15);
      z.bug(90);
      z.sign(96, "sql-agent");
      z.gem(99, 13); // Docker
      z.goal(106);
    },
  },
  retape: {
    id: "retape",
    width: 100,
    theme: { ...DAY, skyTop: "#5fb8ff", skyBottom: "#bfe6ff", city: true },
    build: (z) => {
      z.ground(0, 99);
      z.spawn(3);
      z.sign(8, "settle-next");
      z.plat(13, 14, 4);
      z.gem(14, 13); // LLMs
      z.plat(18, 11, 4);
      z.gem(19, 10); // Python
      z.bug(24);
      z.sign(30, "llm-eval");
      // The incident: a floor on fire, crossed on ledges.
      z.fire(38, 53);
      z.plat(38, 14, 3);
      z.plat(43, 14, 3);
      z.plat(48, 14, 3);
      z.gem(44, 13); // TypeScript
      z.sign(57, "db-incident");
      z.chai(61, 15);
      z.checkpoint(63);
      z.bug(68);
      z.gem(71, 13); // React
      z.bug(74);
      z.block(78, 15, 80, 16);
      z.gem(82, 14); // CRMs
      z.sign(85, "payments");
      z.gem(91, 12); // Voice agents
      z.goal(95);
    },
  },
};

export function buildLevel(id: string): World {
  const def = LEVELS[id] ?? LEVELS.nit;
  const w: World = {
    id: def.id,
    theme: def.theme,
    cols: def.width,
    width: def.width * TILE,
    height: ROWS * TILE,
    tiles: new Uint8Array(def.width * ROWS),
    spawn: { x: 48, y: 258 },
    goal: { x: def.width * TILE - 48, y: 272 },
    signs: [],
    gems: [],
    chai: [],
    bugs: [],
    checkpoints: [],
  };
  def.build(new LevelBuilder(w, stops.find((s) => s.id === def.id)?.stack ?? []));
  return w;
}

export function tileAt(w: World, c: number, r: number): T {
  if (c < 0 || c >= w.cols) return T.Solid;
  if (r < 0 || r >= ROWS) return T.Empty;
  return w.tiles[r * w.cols + c] as T;
}

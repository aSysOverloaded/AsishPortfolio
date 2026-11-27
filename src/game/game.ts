import { logs, techColors } from "@/content/profile";
import { synth, type Sfx } from "./audio";
import { Background, PAL, pixelDisc, renderTiles } from "./background";
import {
  ACCEL_AIR,
  ACCEL_GROUND,
  ATTACK_COOLDOWN,
  ATTACK_TIME,
  CHAI_SPEED,
  CHAI_TIME,
  COYOTE,
  DOUBLE_JUMP_V,
  FRICTION,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_CUT,
  JUMP_V,
  MAX_FALL,
  MAX_HEARTS,
  MAX_VIEW_W,
  MIN_VIEW_W,
  RUN_SPEED,
  STEP,
  TILE,
  VIEW_H,
} from "./constants";
import { drawText, textWidth } from "./font";
import { Input } from "./input";
import { getSprites, type SpriteSet } from "./sprites";
import { buildLevel, T, tileAt, type Pt, type World } from "./world";

export interface HudState {
  hearts: number;
  maxHearts: number;
  gems: number;
  gemsTotal: number;
  bugs: number;
  bugsTotal: number;
  signsRead: number;
  signsTotal: number;
  chai: number;
}

export interface ClearStats {
  time: number;
  /** Technologies whose gems were picked up. */
  found: string[];
  gemsTotal: number;
  bugs: number;
  bugsTotal: number;
  signsRead: number;
  signsTotal: number;
}

export interface GameEvents {
  hud(h: HudState): void;
  /** The sign the player is standing near, or null. */
  sign(id: string | null): void;
  clear(s: ClearStats): void;
  /** A short friendly message, e.g. after losing all hearts. */
  notice(text: string): void;
}

type Phase = "play" | "clear";

interface Bug {
  home: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  alive: boolean;
  deadT: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
}
interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
}
interface Pickup extends Pt {
  taken: boolean;
}
interface Gem extends Pickup {
  id: string;
  color: string;
}
interface Sign extends Pt {
  id: string;
  label: string;
  read: boolean;
}
interface Checkpoint extends Pt {
  active: boolean;
}

const PW = 10;
const PH = 14;
const BUG_RANGE = 40;
const SIGN_RANGE = 30;

const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export class Game {
  readonly input = new Input();
  touchMode = false;
  viewW = 480;

  private ctx: CanvasRenderingContext2D;
  private world: World;
  private bg: Background;
  private tiles: HTMLCanvasElement;
  private spr: SpriteSet;
  private comp: HTMLCanvasElement;
  private compCtx: CanvasRenderingContext2D;
  private fires: Pt[] = [];
  private reduced = false;

  private raf = 0;
  private last = 0;
  private acc = 0;
  private time = 0;
  private phase: Phase = "play";
  private paused = false;

  private p = {
    x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, airJumps: 1,
    invuln: 0, anim: 0, drop: 0, spin: 0, land: 0, attack: 0, attackCd: 0, cutDone: false,
  };
  private hearts = MAX_HEARTS;
  private chaiT = 0;
  private respawn: Pt = { x: 0, y: 0 };

  private bugs: Bug[] = [];
  private gems: Gem[] = [];
  private gemImages = new Map<string, HTMLCanvasElement>();
  private chai: Pickup[] = [];
  private signs: Sign[] = [];
  private cps: Checkpoint[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];

  private found: string[] = [];
  private bugsFixed = 0;
  private playTime = 0;
  private nearSign: Sign | null = null;
  private cam = { x: 0, y: 50, look: 0 };
  private shake = 0;
  private clearT = 0;
  private clearSent = false;
  private lastHud = "";
  private hudT = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    levelId: string,
    private events: GameEvents,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.world = buildLevel(levelId);
    this.bg = new Background(this.world.width);
    this.tiles = renderTiles(this.world);
    this.spr = getSprites();
    this.comp = document.createElement("canvas");
    this.comp.width = 12;
    this.comp.height = 16;
    this.compCtx = this.comp.getContext("2d")!;
    this.reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    for (let c = 0; c < this.world.cols; c++)
      for (let r = 0; r < this.world.height / TILE; r++)
        if (tileAt(this.world, c, r) === T.Fire) this.fires.push({ x: c * TILE, y: r * TILE });
    this.reset();
    this.resize();
    this.input.attach();
    this.input.enabled = true;
    window.addEventListener("resize", this.resize);
    this.raf = requestAnimationFrame(this.frame);
  }

  /* ---------- Public API ---------- */

  restart() {
    this.reset();
    this.input.clear();
    this.emitHud(true);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.input.clear();
    this.input.enabled = !paused;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.input.detach();
    window.removeEventListener("resize", this.resize);
  }

  resize = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    this.viewW = Math.round(Math.min(MAX_VIEW_W, Math.max(MIN_VIEW_W, (VIEW_H * vw) / vh)));
    this.canvas.width = this.viewW;
    this.canvas.height = VIEW_H;
    const scale = Math.min(vw / this.viewW, vh / VIEW_H);
    this.canvas.style.width = `${Math.floor(this.viewW * scale)}px`;
    this.canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.clampCam();
  };

  /* ---------- State ---------- */

  private reset() {
    const w = this.world;
    this.bugs = w.bugs.map((b) => ({ home: b.x, x: b.x, y: b.y, vx: -28, vy: 0, onGround: true, alive: true, deadT: 0 }));
    this.gems = w.gems.map((g) => ({ ...g, taken: false, color: techColors[g.id] ?? "#ffffff" }));
    this.chai = w.chai.map((c) => ({ ...c, taken: false }));
    this.signs = w.signs.map((s) => ({ ...s, label: logs[s.id]?.label ?? s.id.toUpperCase(), read: false }));
    this.cps = w.checkpoints.map((c) => ({ ...c, active: false }));
    this.particles = [];
    this.floaters = [];
    this.found = [];
    this.bugsFixed = 0;
    this.playTime = 0;
    this.hearts = MAX_HEARTS;
    this.chaiT = 0;
    this.phase = "play";
    this.clearT = 0;
    this.clearSent = false;
    this.respawn = { ...w.spawn };
    this.placePlayer(w.spawn.x, w.spawn.y);
    this.cam.x = 0;
    this.cam.y = w.height - VIEW_H;
    if (this.nearSign) this.events.sign(null);
    this.nearSign = null;
    this.lastHud = "";
  }

  private placePlayer(x: number, y: number) {
    Object.assign(this.p, {
      x, y, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, airJumps: 1,
      invuln: 0, spin: 0, attack: 0, attackCd: 0, drop: 0, land: 0,
    });
  }

  private sfx(name: Sfx) {
    synth.play(name);
  }

  /* ---------- Loop ---------- */

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (!this.last) this.last = now;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.paused) {
      this.acc += dt;
      while (this.acc >= STEP) {
        this.update(STEP);
        this.input.endStep();
        this.acc -= STEP;
      }
    } else {
      this.acc = 0;
    }
    this.render();
  };

  private update(dt: number) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 28);
    this.updateBugs(dt);
    this.updateFx(dt);

    if (this.phase === "clear") {
      this.clearT += dt;
      const g = this.world.goal;
      if (!this.reduced && this.clearT < 1.2 && Math.random() < 0.6) {
        const colors = ["#ffd23f", "#ff4d6d", "#5ac54f", "#4aa8ff", "#ffffff"];
        this.burst(g.x, g.y - 40, colors[Math.floor(Math.random() * colors.length)], 1, 150);
      }
      if (this.clearT >= 1.4 && !this.clearSent) {
        this.clearSent = true;
        this.events.clear({
          time: this.playTime,
          found: [...this.found],
          gemsTotal: this.gems.length,
          bugs: this.bugsFixed,
          bugsTotal: this.bugs.length,
          signsRead: this.signs.filter((s) => s.read).length,
          signsTotal: this.signs.length,
        });
      }
      return;
    }

    this.playTime += dt;
    this.updatePlayer(dt);
    this.interact();
    this.followCamera(dt);
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      this.emitHud();
    }
  }

  /* ---------- Player ---------- */

  private updatePlayer(dt: number) {
    const p = this.p;
    const inp = this.input;
    const w = this.world;

    p.invuln = Math.max(0, p.invuln - dt);
    p.spin = Math.max(0, p.spin - dt);
    p.land = Math.max(0, p.land - dt);
    p.attack = Math.max(0, p.attack - dt);
    p.attackCd -= dt;
    p.drop = Math.max(0, p.drop - dt);
    if (this.chaiT > 0) this.chaiT = Math.max(0, this.chaiT - dt);

    const dir = (inp.isHeld("right") ? 1 : 0) - (inp.isHeld("left") ? 1 : 0);
    const max = this.chaiT > 0 ? CHAI_SPEED : RUN_SPEED;
    const before = Math.abs(p.vx);
    if (dir !== 0) {
      const a = p.onGround ? ACCEL_GROUND : ACCEL_AIR;
      const turning = p.vx !== 0 && Math.sign(p.vx) !== dir;
      p.vx += dir * (turning ? a * 1.8 : a) * dt;
      if (p.attack <= 0) p.facing = dir;
    } else {
      const f = (p.onGround ? FRICTION : FRICTION * 0.35) * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    }
    const cap = Math.max(max, before - FRICTION * dt);
    if (Math.abs(p.vx) > cap) p.vx = Math.sign(p.vx) * cap;

    if (inp.wasPressed("down") && p.onGround && this.onOneWay()) {
      p.drop = 0.22;
      p.onGround = false;
      p.y += 1;
    }

    p.coyote = p.onGround ? COYOTE : p.coyote - dt;
    p.buffer = inp.wasPressed("jump") ? JUMP_BUFFER : p.buffer - dt;
    if (p.buffer > 0) {
      if (p.coyote > 0) {
        p.vy = -JUMP_V;
        p.coyote = 0;
        p.buffer = 0;
        p.onGround = false;
        p.cutDone = false;
        this.sfx("jump");
        this.dust(p.x + PW / 2, p.y + PH, 6);
      } else if (p.airJumps > 0) {
        p.vy = -DOUBLE_JUMP_V;
        p.airJumps--;
        p.buffer = 0;
        p.cutDone = false;
        p.spin = 0.32;
        this.sfx("djump");
        this.ring(p.x + PW / 2, p.y + PH);
      }
    }
    if (!inp.isHeld("jump") && p.vy < -150 && !p.cutDone) {
      p.vy *= JUMP_CUT;
      p.cutDone = true;
    }

    const g = Math.abs(p.vy) < 60 && inp.isHeld("jump") ? GRAVITY * 0.6 : GRAVITY;
    p.vy = Math.min(MAX_FALL, p.vy + g * dt);

    if (inp.wasPressed("attack") && p.attackCd <= 0) {
      p.attack = ATTACK_TIME;
      p.attackCd = ATTACK_COOLDOWN;
      this.sfx("slash");
    }

    const wasGround = p.onGround;
    const fallV = p.vy;
    this.moveX(p.vx * dt);
    p.onGround = false;
    this.moveY(p.vy * dt);
    if (p.onGround) {
      p.airJumps = 1;
      if (!wasGround && fallV > 240) {
        p.land = 0.09;
        this.dust(p.x + PW / 2, p.y + PH, 5);
      }
    }

    p.anim += dt * (Math.abs(p.vx) / RUN_SPEED);
    if (p.onGround && Math.abs(p.vx) > 110 && Math.random() < 0.15) this.dust(p.x + PW / 2 - p.facing * 4, p.y + PH, 1);

    if (p.y > w.height + 30) {
      this.loseHeart(true);
      return;
    }
    const c0 = Math.floor(p.x / TILE);
    const c1 = Math.floor((p.x + PW - 0.01) / TILE);
    const r0 = Math.floor((p.y + 2) / TILE);
    const r1 = Math.floor((p.y + PH - 0.01) / TILE);
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++)
        if (tileAt(w, c, r) === T.Fire) {
          this.hurt(p.x + PW / 2 - p.facing, true);
          return;
        }
  }

  private moveX(dx: number) {
    const p = this.p;
    const w = this.world;
    p.x += dx;
    const top = Math.floor(p.y / TILE);
    const bot = Math.floor((p.y + PH - 0.01) / TILE);
    if (dx > 0) {
      const c = Math.floor((p.x + PW - 0.01) / TILE);
      for (let r = top; r <= bot; r++)
        if (tileAt(w, c, r) === T.Solid) {
          p.x = c * TILE - PW;
          p.vx = 0;
          return;
        }
    } else if (dx < 0) {
      const c = Math.floor(p.x / TILE);
      for (let r = top; r <= bot; r++)
        if (tileAt(w, c, r) === T.Solid) {
          p.x = (c + 1) * TILE;
          p.vx = 0;
          return;
        }
    }
  }

  private moveY(dy: number) {
    const p = this.p;
    const w = this.world;
    const prevBottom = p.y + PH;
    p.y += dy;
    const l = Math.floor(p.x / TILE);
    const rr = Math.floor((p.x + PW - 0.01) / TILE);
    if (dy > 0) {
      const r = Math.floor((p.y + PH - 0.01) / TILE);
      const top = r * TILE;
      for (let c = l; c <= rr; c++) {
        const t = tileAt(w, c, r);
        if (t === T.Solid || (t === T.OneWay && prevBottom <= top + 0.5 && p.drop <= 0)) {
          p.y = top - PH;
          p.vy = 0;
          p.onGround = true;
          return;
        }
      }
    } else if (dy < 0) {
      const r = Math.floor(p.y / TILE);
      for (let c = l; c <= rr; c++)
        if (tileAt(w, c, r) === T.Solid) {
          p.y = (r + 1) * TILE;
          p.vy = 0;
          return;
        }
    }
  }

  private onOneWay() {
    const p = this.p;
    const r = Math.floor((p.y + PH + 1) / TILE);
    let one = false;
    for (let c = Math.floor(p.x / TILE); c <= Math.floor((p.x + PW - 0.01) / TILE); c++) {
      const t = tileAt(this.world, c, r);
      if (t === T.Solid) return false;
      if (t === T.OneWay) one = true;
    }
    return one;
  }

  private hurt(fromX: number, fire = false) {
    const p = this.p;
    if (p.invuln > 0 || this.phase !== "play") return;
    p.invuln = 1.3;
    p.vx = (p.x + PW / 2 < fromX ? -1 : 1) * 170;
    p.vy = fire ? -430 : -250;
    p.airJumps = 1;
    this.shake = 5;
    this.sfx("hurt");
    this.float(p.x + PW / 2, p.y - 6, fire ? "OUCH, HOT!" : "OUCH!", "#ff4d6d");
    this.hearts--;
    if (this.hearts <= 0) this.outOfHearts();
    this.emitHud(true);
  }

  /** Fell into a pit. */
  private loseHeart(fell: boolean) {
    this.hearts--;
    this.shake = 4;
    this.sfx("hurt");
    if (this.hearts <= 0) {
      this.outOfHearts();
    } else {
      this.respawnPlayer();
      if (fell) this.float(this.p.x + PW / 2, this.p.y - 10, "WHOOPS!", "#ffffff");
    }
    this.emitHud(true);
  }

  private outOfHearts() {
    this.hearts = MAX_HEARTS;
    this.respawnPlayer();
    this.events.notice("Out of hearts. Back to the last flag, hearts refilled.");
  }

  private respawnPlayer() {
    this.placePlayer(this.respawn.x, this.respawn.y);
    this.p.invuln = 1;
  }

  /* ---------- Interactions ---------- */

  private interact() {
    const p = this.p;
    const w = this.world;
    const cx = p.x + PW / 2;
    const cy = p.y + PH / 2;

    const slashing = p.attack > ATTACK_TIME * 0.25;
    const sx = p.facing > 0 ? p.x + PW - 2 : p.x - 18;
    for (const b of this.bugs) {
      if (!b.alive) continue;
      if (slashing && overlap(sx, p.y - 4, 20, PH + 6, b.x, b.y, 12, 8)) {
        this.killBug(b);
        continue;
      }
      if (overlap(p.x, p.y, PW, PH, b.x + 1, b.y + 1, 10, 7)) {
        if (p.vy > 40 && p.y + PH - b.y < 8) {
          this.killBug(b);
          p.vy = this.input.isHeld("jump") ? -JUMP_V : -270;
          p.airJumps = 1;
          p.cutDone = true;
        } else {
          this.hurt(b.x + 6);
        }
      }
    }

    for (const gm of this.gems) {
      if (gm.taken || Math.abs(gm.x - cx) > 10 || Math.abs(gm.y - cy) > 13) continue;
      gm.taken = true;
      this.found.push(gm.id);
      this.sfx("skill");
      this.burst(gm.x, gm.y, gm.color, 14, 100);
      this.burst(gm.x, gm.y, "#ffffff", 6, 60);
      this.float(gm.x, gm.y - 14, `+ ${gm.id.toUpperCase()}`, "#ffffff");
      this.emitHud(true);
    }

    for (const k of this.chai) {
      if (k.taken || Math.abs(k.x - cx) > 10 || Math.abs(k.y - cy) > 12) continue;
      k.taken = true;
      this.chaiT = CHAI_TIME;
      this.sfx("chai");
      this.burst(k.x, k.y, "#e0b07a", 14, 90);
      this.float(k.x, k.y - 10, "CHAI! SPEED UP", "#7a3e12");
    }

    for (const cp of this.cps) {
      if (cp.active || cx < cp.x - 4) continue;
      cp.active = true;
      this.respawn = { x: cp.x - PW / 2, y: cp.y - PH };
      this.sfx("checkpoint");
      this.burst(cp.x + 6, cp.y - 22, "#5ac54f", 12, 70);
      this.float(cp.x + 4, cp.y - 36, "CHECKPOINT", "#ffffff");
    }

    // Signs: the nearest one within range opens its card.
    let near: Sign | null = null;
    let best = SIGN_RANGE;
    for (const s of this.signs) {
      const d = Math.abs(s.x - cx);
      if (d < best && Math.abs(s.y - (p.y + PH)) < 48) {
        best = d;
        near = s;
      }
    }
    if (near !== this.nearSign) {
      this.nearSign = near;
      if (near && !near.read) {
        near.read = true;
        this.sfx("open");
        this.emitHud(true);
      }
      this.events.sign(near ? near.id : null);
    }

    const g = w.goal;
    if (overlap(p.x, p.y, PW, PH, g.x - 4, g.y - 56, 12, 56)) {
      this.phase = "clear";
      this.clearT = 0;
      this.sfx("finish");
      this.p.vx = 0;
      if (this.nearSign) {
        this.nearSign = null;
        this.events.sign(null);
      }
      this.emitHud(true);
    }
  }

  private killBug(b: Bug) {
    b.alive = false;
    b.deadT = 0.5;
    this.bugsFixed++;
    this.shake = Math.max(this.shake, 2);
    this.sfx("stomp");
    this.burst(b.x + 6, b.y + 4, "#ef4444", 10, 120);
    this.float(b.x + 6, b.y - 8, "BUG FIXED", "#ffffff");
    this.emitHud(true);
  }

  private updateBugs(dt: number) {
    const w = this.world;
    for (const b of this.bugs) {
      if (!b.alive) {
        b.deadT = Math.max(0, b.deadT - dt);
        continue;
      }
      b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);
      const nx = b.x + b.vx * dt;
      const front = b.vx > 0 ? nx + 12 : nx;
      const fc = Math.floor(front / TILE);
      const mid = tileAt(w, fc, Math.floor((b.y + 4) / TILE));
      const foot = tileAt(w, fc, Math.floor((b.y + 9) / TILE));
      const wall = mid === T.Solid || mid === T.Fire;
      const edge = b.onGround && foot !== T.Solid && foot !== T.OneWay;
      const leash = (b.vx < 0 && nx < b.home - BUG_RANGE) || (b.vx > 0 && nx > b.home + BUG_RANGE);
      if (wall || edge || leash) b.vx = -b.vx;
      else b.x = nx;
      b.y += b.vy * dt;
      b.onGround = false;
      const r = Math.floor((b.y + 8) / TILE);
      for (let c = Math.floor((b.x + 1) / TILE); c <= Math.floor((b.x + 11) / TILE); c++) {
        const t = tileAt(w, c, r);
        if (t === T.Solid || t === T.OneWay) {
          b.y = r * TILE - 8;
          b.vy = 0;
          b.onGround = true;
          break;
        }
      }
    }
  }

  /* ---------- Effects ---------- */

  private updateFx(dt: number) {
    for (const q of this.particles) {
      q.vy += q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.life -= dt;
    }
    this.particles = this.particles.filter((q) => q.life > 0);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < 1.1);
    if (this.reduced) return;
    for (const k of this.chai)
      if (!k.taken && Math.random() < 0.05)
        this.particles.push({ x: k.x - 2 + Math.random() * 4, y: k.y - 5, vx: 0, vy: -12, life: 1.1, max: 1.1, color: "#ffffff", size: 1, grav: -4 });
    if (this.fires.length && Math.random() < 0.5) {
      const f = this.fires[Math.floor(Math.random() * this.fires.length)];
      if (f.x > this.cam.x - 16 && f.x < this.cam.x + this.viewW)
        this.particles.push({
          x: f.x + Math.random() * 16, y: f.y + 6, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 50,
          life: 0.9, max: 0.9, color: Math.random() < 0.5 ? "#fb923c" : "#fde047", size: 1, grav: -10,
        });
    }
  }

  private burst(x: number, y: number, color: string, n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.6, max: 0.6, color, size: Math.random() < 0.3 ? 2 : 1, grav: 260 });
    }
  }

  private dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++)
      this.particles.push({ x: x + (Math.random() - 0.5) * 8, y: y - 1, vx: (Math.random() - 0.5) * 50, vy: -Math.random() * 30, life: 0.35, max: 0.35, color: "#f4efe0", size: 1, grav: 60 });
  }

  private ring(x: number, y: number) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.particles.push({ x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 25, life: 0.3, max: 0.3, color: "#ffffff", size: 1, grav: 0 });
    }
  }

  private float(x: number, y: number, text: string, color: string) {
    this.floaters.push({ x, y, text, color, t: 0 });
  }

  /* ---------- Camera ---------- */

  private followCamera(dt: number) {
    const p = this.p;
    const k = 1 - Math.exp(-dt * 3);
    this.cam.look += (p.facing * 40 - this.cam.look) * k;
    const tx = p.x + PW / 2 + this.cam.look - this.viewW / 2;
    const ty = p.y - VIEW_H * 0.58;
    this.cam.x += (tx - this.cam.x) * (1 - Math.exp(-dt * 7));
    this.cam.y += (ty - this.cam.y) * (1 - Math.exp(-dt * 5));
    this.clampCam();
  }

  private clampCam() {
    this.cam.x = Math.max(0, Math.min(this.world.width - this.viewW, this.cam.x));
    this.cam.y = Math.max(0, Math.min(this.world.height - VIEW_H, this.cam.y));
  }

  /* ---------- HUD ---------- */

  private emitHud(force = false) {
    const h: HudState = {
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      gems: this.found.length,
      gemsTotal: this.gems.length,
      bugs: this.bugsFixed,
      bugsTotal: this.bugs.length,
      signsRead: this.signs.filter((s) => s.read).length,
      signsTotal: this.signs.length,
      chai: Math.round((this.chaiT / CHAI_TIME) * 20) / 20,
    };
    const key = JSON.stringify(h);
    if (force || key !== this.lastHud) {
      this.lastHud = key;
      this.events.hud(h);
    }
  }

  /* ---------- Rendering ---------- */

  private render() {
    const ctx = this.ctx;
    const W = this.viewW;
    let cx = this.cam.x;
    let cy = this.cam.y;
    if (this.shake > 0 && !this.reduced) {
      cx += (Math.random() * 2 - 1) * this.shake;
      cy += (Math.random() * 2 - 1) * this.shake;
    }
    cx = Math.round(Math.max(0, Math.min(this.world.width - W, cx)));
    cy = Math.round(Math.max(0, Math.min(this.world.height - VIEW_H, cy)));

    this.bg.draw(ctx, W, cx, cy, this.world.theme, this.time);
    ctx.drawImage(this.tiles, cx, cy, W, VIEW_H, 0, 0, W, VIEW_H);
    this.drawFire(ctx, cx, cy, W);
    this.drawSigns(ctx, cx, cy, W);
    this.drawCheckpoints(ctx, cx, cy, W);
    this.drawGoal(ctx, cx, cy);
    this.drawPickups(ctx, cx, cy, W);
    this.drawBugs(ctx, cx, cy, W);
    this.drawPlayer(ctx, cx, cy);
    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), q.size, q.size);
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
      drawText(ctx, f.text, f.x - cx, f.y - cy - f.t * 20, f.color, 1, "center", PAL.outline);
    }
    ctx.globalAlpha = 1;
  }

  private drawFire(ctx: CanvasRenderingContext2D, cx: number, cy: number, W: number) {
    for (const f of this.fires) {
      const x = f.x - cx;
      if (x < -16 || x > W) continue;
      const by = f.y + TILE - cy;
      ctx.fillStyle = "rgba(255,120,40,0.18)";
      ctx.fillRect(x, by - 20, TILE, 20);
      for (let i = 0; i < 4; i++) {
        const h = Math.round(5 + 9 * Math.abs(Math.sin(this.time * 7 + f.x * 0.13 + i * 1.7)));
        ctx.fillStyle = "#e8412c";
        ctx.fillRect(x + i * 4, by - h, 4, h);
        ctx.fillStyle = "#ff9a3c";
        ctx.fillRect(x + i * 4 + 1, by - Math.round(h * 0.7), 2, Math.round(h * 0.7));
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(x + i * 4 + 1, by - Math.round(h * 0.35), 2, Math.round(h * 0.35));
      }
    }
  }

  private drawSigns(ctx: CanvasRenderingContext2D, cx: number, cy: number, W: number) {
    for (const s of this.signs) {
      const x = Math.round(s.x - cx);
      const y = Math.round(s.y - cy);
      const bw = Math.max(30, textWidth(s.label) + 12);
      if (x + bw / 2 < -4 || x - bw / 2 > W + 4) continue;
      const near = this.nearSign === s;
      const lift = near ? 1 : 0;
      const top = y - 34 - lift;
      // post
      ctx.fillStyle = "#3a2410";
      ctx.fillRect(x - 2, y - 20, 4, 20);
      ctx.fillStyle = "#7a4a24";
      ctx.fillRect(x - 1, y - 20, 2, 20);
      // board
      const bx = Math.round(x - bw / 2);
      if (near) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#fff3a6";
        ctx.fillRect(bx - 3, top - 3, bw + 6, 21);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "#3a2410";
      ctx.fillRect(bx, top, bw, 15);
      ctx.fillStyle = near ? "#f0c27a" : "#d8a066";
      ctx.fillRect(bx + 1, top + 1, bw - 2, 13);
      ctx.fillStyle = "#b77f47";
      ctx.fillRect(bx + 1, top + 12, bw - 2, 2);
      drawText(ctx, s.label, x, top + 5, "#3a2410", 1, "center");
      // unread signs get a bouncing marker; read ones a small tick
      if (!s.read) {
        const by = Math.round(top - 10 + Math.sin(this.time * 5 + s.x) * 2);
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(x - 3, by - 1, 7, 9);
        ctx.fillStyle = "#ffd23f";
        ctx.fillRect(x - 2, by, 5, 7);
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(x, by + 1, 1, 3);
        ctx.fillRect(x, by + 5, 1, 1);
      } else {
        ctx.fillStyle = "#2f9e44";
        const tx = bx + bw - 7;
        ctx.fillRect(tx, top + 6, 1, 1);
        ctx.fillRect(tx + 1, top + 7, 1, 1);
        ctx.fillRect(tx + 2, top + 6, 1, 1);
        ctx.fillRect(tx + 3, top + 5, 1, 1);
        ctx.fillRect(tx + 4, top + 4, 1, 1);
      }
    }
  }

  private drawCheckpoints(ctx: CanvasRenderingContext2D, cx: number, cy: number, W: number) {
    for (const cp of this.cps) {
      const x = Math.round(cp.x - cx);
      const y = Math.round(cp.y - cy);
      if (x < -20 || x > W + 20) continue;
      ctx.fillStyle = PAL.outline;
      ctx.fillRect(x - 1, y - 29, 3, 29);
      ctx.fillStyle = "#e8eef2";
      ctx.fillRect(x, y - 28, 1, 28);
      ctx.fillStyle = cp.active ? "#5ac54f" : "#e8412c";
      for (let i = 0; i < 10; i++) {
        const off = Math.round(Math.sin(this.time * 6 - i * 0.6) * (i / 10) * 1.5);
        ctx.fillRect(x + 2 + i, y - 28 + off, 1, 7);
      }
    }
  }

  private drawGoal(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const { x: gx, y: gy } = this.world.goal;
    const x = Math.round(gx - cx);
    const y = Math.round(gy - cy);
    if (x < -40 || x > this.viewW + 40) return;
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(x - 2, y - 58, 4, 58);
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(x - 1, y - 58, 2, 58);
    pixelDisc(ctx, x, y - 60, 3, "#ffd23f");
    // checkered flag
    for (let i = 0; i < 8; i++) {
      const off = Math.round(Math.sin(this.time * 5 - i * 0.5) * (i / 8) * 2);
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = (Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0 ? "#111111" : "#ffffff";
        ctx.fillRect(x + 2 + i * 2, y - 56 + j * 2 + off, 2, 2);
      }
    }
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(x - 6, y - 4, 12, 4);
    ctx.fillStyle = "#9aa4b2";
    ctx.fillRect(x - 5, y - 3, 10, 3);
    drawText(ctx, "FINISH", x, y - 70, "#ffffff", 1, "center", PAL.outline);
  }

  /** A faceted gem in the technology's colour, cached per colour. */
  private gemImage(color: string): HTMLCanvasElement {
    const hit = this.gemImages.get(color);
    if (hit) return hit;
    const rows = [
      "..ooooooo..",
      ".oLLMMMMDo.",
      "oLLMMMMMMDo",
      "oDDDDDDDDDo",
      ".oMMMMMMDo.",
      "..oMMMMDo..",
      "...oMMDo...",
      "....oDo....",
      ".....o.....",
    ];
    const n = parseInt(color.slice(1), 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const tone = (f: number) =>
      `rgb(${rgb.map((v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))).join(",")})`;
    const pal: Record<string, string> = { o: PAL.outline, L: tone(0.55), M: color, D: tone(-0.35) };
    const c = document.createElement("canvas");
    c.width = 11;
    c.height = 9;
    const g = c.getContext("2d")!;
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        if (r[x] === ".") continue;
        g.fillStyle = pal[r[x]];
        g.fillRect(x, y, 1, 1);
      }
    });
    this.gemImages.set(color, c);
    return c;
  }

  private drawPickups(ctx: CanvasRenderingContext2D, cx: number, cy: number, W: number) {
    const s = this.spr;
    const px = this.p.x + PW / 2;
    for (const gm of this.gems) {
      if (gm.taken) continue;
      const x = Math.round(gm.x - cx);
      if (x < -40 || x > W + 40) continue;
      const y = Math.round(gm.y - cy + Math.sin(this.time * 3 + gm.x) * 1.5);
      ctx.globalAlpha = 0.35 + 0.1 * Math.sin(this.time * 4 + gm.x);
      pixelDisc(ctx, x, y, 9, "#ffffff");
      ctx.globalAlpha = 1;
      ctx.drawImage(this.gemImage(gm.color), x - 5, y - 5);
      const a = this.time * 3 + gm.x;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(y + Math.sin(a) * 7), 1, 1);
      // Name the technology once the player gets close.
      if (Math.abs(gm.x - px) < 80) drawText(ctx, gm.id.toUpperCase(), x, y - 15, "#ffffff", 1, "center", PAL.outline);
    }
    for (const k of this.chai) {
      if (k.taken) continue;
      const x = Math.round(k.x - cx - 4);
      const y = Math.round(k.y - cy - 3 + Math.sin(this.time * 3) * 1.5);
      ctx.globalAlpha = 0.35;
      pixelDisc(ctx, x + 4, y + 3, 8, "#ffffff");
      ctx.globalAlpha = 1;
      ctx.drawImage(s.chai, x, y);
    }
  }

  private drawBugs(ctx: CanvasRenderingContext2D, cx: number, cy: number, W: number) {
    for (const b of this.bugs) {
      if (!b.alive && b.deadT <= 0) continue;
      const x = Math.round(b.x - cx);
      const y = Math.round(b.y - cy);
      if (x < -16 || x > W + 16) continue;
      if (!b.alive) {
        ctx.globalAlpha = b.deadT / 0.5;
        ctx.drawImage(this.spr.bug[0], x, y + 5, 12, 3);
        ctx.globalAlpha = 1;
        continue;
      }
      const img = this.spr.bug[Math.floor(this.time * 8 + b.x * 0.1) % 2];
      if (b.vx < 0) {
        ctx.save();
        ctx.translate(x + 12, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      } else ctx.drawImage(img, x, y);
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const p = this.p;
    const s = this.spr;
    if (this.phase === "play" && p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0) return;

    let legs = "stand";
    let bob = 0;
    if (!p.onGround) legs = p.vy < 0 ? "jump" : "fall";
    else if (Math.abs(p.vx) > 12) {
      const f = Math.floor(p.anim * 9) % 4;
      legs = ["runA", "runB", "runC", "runD"][f];
      bob = f % 2 === 1 ? -1 : 0;
    } else bob = Math.floor(this.time * 1.6) % 2;
    const blink = this.time % 3.4 < 0.12;

    const g = this.compCtx;
    g.clearRect(0, 0, 12, 16);
    g.drawImage(blink ? s.upperBlink : s.upper, 0, bob);
    g.drawImage(s.legs[legs], 0, 12);

    ctx.save();
    ctx.translate(Math.round(p.x + 5 - cx), Math.round(p.y + 6 - cy));
    if (this.phase === "clear") {
      const k = Math.min(1, this.clearT / 0.4);
      ctx.translate(0, -Math.sin(k * Math.PI) * 10);
    }
    if (p.spin > 0) ctx.rotate(p.facing * (1 - p.spin / 0.32) * Math.PI * 2);
    if (p.land > 0) ctx.scale(1.15, 0.85);
    ctx.scale(p.facing < 0 ? -1 : 1, 1);
    ctx.drawImage(this.comp, -6, -8);
    ctx.restore();

    if (this.chaiT > 0 && Math.floor(this.time * 10) % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(p.x - cx - p.facing * 4), Math.round(p.y - cy + 4 + Math.random() * 8), 3, 1);
    }

    if (p.attack > 0 && this.phase === "play") {
      const k = 1 - p.attack / ATTACK_TIME;
      const cxp = p.x + PW / 2 - cx + p.facing * 3;
      const cyp = p.y + PH / 2 - cy;
      const a0 = -1.3;
      const a1 = a0 + 2.6 * Math.min(1, k * 2.2);
      ctx.globalAlpha = 1 - k * 0.8;
      for (const [lw, color] of [
        [3, "#ffffff"],
        [1, "#4aa8ff"],
      ] as const) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = color;
        ctx.beginPath();
        if (p.facing > 0) ctx.arc(cxp, cyp, 14, a0, a1);
        else ctx.arc(cxp, cyp, 14, Math.PI - a1, Math.PI - a0);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
}

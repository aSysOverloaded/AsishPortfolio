export type Action = "left" | "right" | "up" | "down" | "jump" | "interact" | "attack";

const KEYMAP: Record<string, Action[]> = {
  ArrowLeft: ["left"],
  KeyA: ["left"],
  ArrowRight: ["right"],
  KeyD: ["right"],
  ArrowUp: ["up", "jump"],
  KeyW: ["up", "jump"],
  Space: ["jump"],
  KeyZ: ["jump"],
  ArrowDown: ["down"],
  KeyS: ["down"],
  KeyE: ["interact"],
  Enter: ["interact"],
  KeyX: ["attack"],
  KeyJ: ["attack"],
  KeyK: ["attack"],
};

/** Keyboard + on-screen buttons. `pressed` is an edge that lasts until the next simulation step consumes it. */
export class Input {
  private held = new Map<Action, number>();
  private edges = new Set<Action>();
  enabled = false;

  private onDown = (e: KeyboardEvent) => {
    const acts = KEYMAP[e.code];
    if (!acts) return;
    if (!this.enabled) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    e.preventDefault();
    if (e.repeat) return;
    for (const a of acts) this.press(a);
  };

  private onUp = (e: KeyboardEvent) => {
    const acts = KEYMAP[e.code];
    if (!acts) return;
    for (const a of acts) this.release(a);
  };

  private onBlur = () => this.clear();

  attach() {
    window.addEventListener("keydown", this.onDown);
    window.addEventListener("keyup", this.onUp);
    window.addEventListener("blur", this.onBlur);
  }

  detach() {
    window.removeEventListener("keydown", this.onDown);
    window.removeEventListener("keyup", this.onUp);
    window.removeEventListener("blur", this.onBlur);
  }

  press(a: Action) {
    if (!this.enabled) return;
    this.held.set(a, (this.held.get(a) ?? 0) + 1);
    this.edges.add(a);
  }

  release(a: Action) {
    const n = (this.held.get(a) ?? 0) - 1;
    if (n <= 0) this.held.delete(a);
    else this.held.set(a, n);
  }

  isHeld(a: Action) {
    return this.held.has(a);
  }

  wasPressed(a: Action) {
    return this.edges.has(a);
  }

  /** Called after each simulation step. */
  endStep() {
    this.edges.clear();
  }

  clear() {
    this.held.clear();
    this.edges.clear();
  }
}

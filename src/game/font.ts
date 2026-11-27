/* A 3x5 bitmap font. Each glyph is 15 bits, read row by row (3 per row, top to bottom). */

const GLYPHS: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
  E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
  I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
  M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100",
  Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
  Y: "101101010010010", Z: "111001010100111",
  "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
  "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010",
  "8": "111101111101111", "9": "111101111001110",
  " ": "000000000000000", ".": "000000000000010", ",": "000000000010100", ":": "000010000010000",
  "-": "000000111000000", "+": "000010111010000", "/": "001001010100100", "!": "010010010000010",
  "?": "110001010000010", "#": "101111101111101", _: "000000000000111", ">": "100010001010100",
  "<": "001010100010001", "(": "010100100100010", ")": "010001001001010", "%": "101001010100101",
  "*": "000101010101000", "=": "000111000111000", "'": "010010000000000", "|": "010010010010010",
  "[": "110100100100110", "]": "011001001001011", "~": "000011110000000", "$": "011110010011110",
  "&": "010101010101011", "@": "111101111100011", '"': "101101000000000",
};

const cache = new Map<string, HTMLCanvasElement>();

export function textWidth(text: string, scale = 1): number {
  return Math.max(0, text.length * 4 - 1) * scale;
}

/** Renders text once into an offscreen canvas and reuses it. */
export function textImage(text: string, color: string, scale = 1): HTMLCanvasElement {
  const key = `${text}|${color}|${scale}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = Math.max(1, textWidth(text, scale));
  c.height = 5 * scale;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  const up = text.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    const bits = GLYPHS[up[i]] ?? GLYPHS["?"];
    for (let b = 0; b < 15; b++) {
      if (bits[b] === "1") g.fillRect((i * 4 + (b % 3)) * scale, Math.floor(b / 3) * scale, scale, scale);
    }
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, c);
  return c;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  align: "left" | "center" | "right" = "left",
  shadow?: string,
) {
  const w = textWidth(text, scale);
  const ox = align === "center" ? Math.round(x - w / 2) : align === "right" ? Math.round(x - w) : Math.round(x);
  const oy = Math.round(y);
  if (shadow) ctx.drawImage(textImage(text, shadow, scale), ox + scale, oy + scale);
  ctx.drawImage(textImage(text, color, scale), ox, oy);
}

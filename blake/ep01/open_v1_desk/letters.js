/* letters.js — hand-authored stroke lettering (editable path data, no fonts).
 *
 * Every glyph is a list of single strokes in WRITING ORDER, in a unit box:
 *   cap height = 100 units, y grows downward, baseline at y = 100, w = advance width.
 * The scene writes each stroke on with stroke-dashoffset (pathLength = 1), so the storyboard
 * and the animation use the same paths. Edit a path here and both change.
 */

/* Black marker capitals: "I HATE STUDYING." — fast, pressed, slightly uneven. */
const MARKER = {
  // the hero "I" (the narrator): wide bars so it still reads as a letter when it lies alone
  I:  { w: 44, s: ["M3,6 Q21,2 41,4", "M22,5 Q19,50 23,96", "M2,97 Q22,93 43,98"] },
  H:  { w: 62, s: ["M8,2 Q5,48 9,98", "M55,0 Q59,52 56,99", "M9,53 Q31,47 56,49"] },
  A:  { w: 68, s: ["M4,99 Q21,46 34,2 Q50,52 65,98", "M17,67 Q35,62 54,64"] },
  T:  { w: 62, s: ["M1,7 Q30,1 61,3", "M32,4 Q29,50 33,98"] },
  E:  { w: 52, s: ["M50,3 L8,6 Q5,52 8,96 L51,94", "M8,51 Q26,47 44,48"] },
  S:  { w: 56, s: ["M51,16 C42,-4 5,-1 7,26 C9,51 52,45 51,75 C50,103 12,104 3,82"] },
  U:  { w: 60, s: ["M6,2 L7,62 C8,105 54,105 55,62 L57,0"] },
  D:  { w: 60, s: ["M10,3 Q7,50 9,97", "M3,5 C74,-4 80,99 4,97"] },
  Y:  { w: 62, s: ["M3,2 L31,51", "M60,0 L32,50 Q29,74 31,99"] },
  i:  { w: 34, s: ["M4,6 L31,3", "M17,4 Q16,50 19,96", "M3,97 L33,96"] },   // the plain I inside STUDYING
  N:  { w: 62, s: ["M8,98 Q6,50 9,3 L54,96 Q57,48 56,1"] },
  G:  { w: 64, s: ["M57,18 C46,-6 4,-1 4,50 C4,102 53,107 59,76 L59,57 L36,58"] },
  // the period: not a round dot, a hard pressed twist of the tip
  ".": { w: 16, s: ["M4,90 L11,94 L5,97 L10,89 L7,95"] },
};

/* Teacher's red felt pen: grades. Same unit box. */
const REDPEN = {
  A:     { w: 64, s: ["M5,99 Q22,50 35,3 Q49,50 62,97", "M16,65 Q36,58 57,61"] },
  plus:  { w: 44, s: ["M4,47 Q22,43 42,44", "M23,25 Q21,46 24,68"] },
  minus: { w: 40, s: ["M4,55 Q20,50 38,51"] },
};

/* Pencil handwriting for the NAME field: "Blake". Unit box as above (x-height about 45). */
const NAME_BLAKE = {
  w: 212,
  s: [
    "M11,8 Q8,52 10,98",
    "M8,11 C52,0 56,46 13,51 C64,49 62,100 8,96",
    "M76,3 C72,40 72,78 77,97",
    "M118,60 C104,48 87,60 89,80 C91,101 113,98 118,68 L119,58 C117,80 120,94 129,96",
    "M142,4 Q139,50 141,98",
    "M167,52 L142,76 L170,98",
    "M181,79 L207,72 C210,53 184,49 180,76 C178,101 202,101 212,89",
  ],
};

/* A hand-drawn loop (the teacher circles the grade twice and does not close it perfectly).
 * Returns one open path that goes round `turns` times, growing a little on the second pass. */
function penLoop({ cx, cy, rx, ry, start = -200, turns = 2.06, grow = 0.09, wob = 0.035, tilt = -8, seed = 1 }) {
  const pts = [], N = Math.round(turns * 28), ph = seed * 1.7, tl = tilt * Math.PI / 180;
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (start + u * turns * 360) * Math.PI / 180;
    const k = 1 + grow * (u * turns - 0.5) + wob * Math.sin(a * 2.3 + ph) + wob * 0.6 * Math.sin(a * 0.9 + ph * 2);
    const x = rx * k * Math.cos(a), y = ry * k * Math.sin(a);
    pts.push([cx + x * Math.cos(tl) - y * Math.sin(tl), cy + x * Math.sin(tl) + y * Math.cos(tl)]);
  }
  return smoothPath(pts);
}

/* Catmull-Rom -> cubic Bezier path through points (used by the loop and the drag path). */
function smoothPath(p) {
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)},${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)},${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  return d;
}

/* Scale absolute path data (all glyphs use absolute "x,y" pairs). The scale is baked into the
 * coordinates, not applied as a transform, so the marker keeps one line width in every direction. */
function scalePath(d, kx, ky) {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(x * kx).toFixed(1)},${+(y * ky).toFixed(1)}`);
}

/* Emit the strokes of one glyph as <path> elements (class "st", data-k = stroke key for the timeline).
 * h = cap height in desk units, wk = width scale (desk units per glyph unit), width = line width. */
function glyphPaths(g, key, { x = 0, y = 0, h = 100, wk = 1, rot = 0, width = 12 } = {}) {
  const paths = g.s.map((d, i) => `<path class="st" data-k="${key}.${i}" d="${scalePath(d, wk, h / 100)}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1"/>`).join("");
  return `<g data-g="${key}" transform="translate(${x},${y}) rotate(${rot} ${(g.w * wk / 2).toFixed(1)} ${h})" stroke-width="${width}">${paths}</g>`;
}

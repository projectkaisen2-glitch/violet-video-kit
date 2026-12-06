/* scene.js — the living scene. R(t) sets the full state of every element for time t (seconds).
 * One t = one frame. Nothing is baked into bitmaps, there are no CSS animations or transitions,
 * no Date, and randomness only through the seeded rng() in builders.js.
 *
 * Space: the desk is a 3D plane. Units are desk units (sheet = 1700 x 2200). The origin is the
 * top-left corner of answer sheet 1. +y runs toward the viewer.
 */

/* ============================================================================================
 * 1. TIMING TABLE — the only place where time lives.
 *    VO = estimated word starts (seconds). When the final WAV arrives, replace VO with the real
 *    word timings; every event below is keyed to a word, so the whole scene re-times itself.
 * ========================================================================================== */
const VO = {
  I: 0.00, hate: 0.22, studying: 0.72,                                              // "I hate studying."
  But: 2.05, I2: 2.26, got: 2.44, good: 2.70, grades: 3.02,                         // "But I got good grades."
  I3: 3.90, did: 4.02, well: 4.22, on: 4.50, my: 4.62, final: 4.80, exams: 5.16,    // "I did well on my final exams."
  I4: 5.80, passed: 5.94, my2: 6.32, college: 6.48, exams2: 6.86, too: 7.22,        // "I passed my college exams, too."
  I5: 7.75, just: 7.88, had: 8.08, to: 8.22, drag: 8.36, myself: 8.62,              // "I just had to drag myself"
  through: 9.05, every: 9.34, damn: 9.74, one: 10.10,                               // "through every damn one."
  END: 11.30,
};

const EV = {
  // Beat A — the marker writes the sentence. It starts before t=0: frame 0 is already mid-stroke.
  WRITE_HATE:     [VO.I - 0.27, VO.hate + 0.50],          // H, A, T, E
  WRITE_STUDYING: [VO.studying + 0.08, VO.studying + 0.68],
  PERIOD:         VO.studying + 0.72,                     // the tip is punched into the paper
  // Beat B — KEY TRANSITION: crane up, light and focus go to the header, the red pen grades
  CRANE:          [1.72, 2.92],
  GRADE1_A:       [VO.grades + 0.00, VO.grades + 0.17],
  GRADE1_PLUS:    [VO.grades + 0.18, VO.grades + 0.27],
  GRADE1_LOOP:    [VO.grades + 0.27, VO.grades + 0.50],   // circled twice
  // Beat C — two more answer sheets land, each gets its grade
  S2_LAND:        [VO.did - 0.10, VO.did + 0.40],
  GRADE2_A:       [VO.well + 0.24, VO.well + 0.50],
  S3_LAND:        [VO.final - 0.08, VO.final + 0.40],
  GRADE3_A:       [VO.exams - 0.03, VO.exams + 0.14],
  GRADE3_MINUS:   [VO.exams + 0.16, VO.exams + 0.27],
  // Beat D — two examination books land, each is stamped
  B1_LAND:        [VO.passed - 0.42, VO.passed + 0.00],
  STAMP1:         VO.passed + 0.04,
  B2_LAND:        [VO.college + 0.02, VO.exams2 + 0.16],
  STAMP2:         VO.too + 0.02,
  // Beat E — the "I" is yanked by its foot and slides out of its sentence
  CAM_BACK:       [7.50, 8.55],
  I_SLIDE:        [VO.drag - 0.02, VO.myself + 0.33],
  // Beat F — three heavy pulls, then the flop
  PULL1:          [VO.every, VO.every + 0.30],
  PULL2:          [VO.damn, VO.damn + 0.28],
  PULL3:          [VO.one, VO.one + 0.30],
  FLOP:           [VO.one + 0.24, VO.one + 0.50],
  CAM_TRAVEL:     [VO.through - 0.05, VO.one + 0.42],
};

/* Storyboard key frames (brief §7) */
const KEYS = [["k1", 0.00], ["k2", 1.50], ["k3", 2.30], ["k4", 3.55], ["k5", 5.40], ["k6", 7.30], ["k7", 8.90], ["k8", 10.80]];

/* Captions: highlighter plate, words appear with the voice. No caption while the scrawl says the line. */
const CAPS = [
  { lines: [["But", "I", "got", "good", "grades."]],                       at: [VO.But, VO.I2, VO.got, VO.good, VO.grades],                 out: VO.I3 - 0.20 },
  { lines: [["I", "did", "well", "on", "my"], ["final", "exams."]],        at: [VO.I3, VO.did, VO.well, VO.on, VO.my, VO.final, VO.exams],  out: VO.I4 - 0.20 },
  { lines: [["I", "passed", "my", "college"], ["exams,", "too."]],         at: [VO.I4, VO.passed, VO.my2, VO.college, VO.exams2, VO.too],   out: VO.I5 - 0.20 },
  { lines: [["I", "just", "had", "to"], ["drag", "myself"]],               at: [VO.I5, VO.just, VO.had, VO.to, VO.drag, VO.myself],         out: VO.through - 0.18 },
  { lines: [["through", "every"], ["damn", "one."]],                       at: [VO.through, VO.every, VO.damn, VO.one],                     out: 99 },
];
const CAP = { x: 60, bottom: 1400, lineH: 86, plateH: 92, padL: 30, padR: 34, lead: 0.06 };

/* ============================================================================================
 * 2. LAYOUT — where every real thing lies on the desk
 * ========================================================================================== */
const Q = 2;            // raster quality of the world (must equal #world{zoom})
const DESK_K = 4, SH_K = 8;   // the desk and the shadows are laid out smaller and scaled up (soft things, cheap to raster)
const PERSP = 1500;     // camera distance in screen px

/* Documents, bottom to top. land = arrival (offset it comes from, height it drops from).
 * shift = how the paper is tugged when the "I" is pulled over it. */
const DOCS = [
  { id: "s1", type: "sheet", x: 0,    y: 0,    rot: -1.0, z: 4,  seed: 11 },
  { id: "s2", type: "sheet", x: -690, y: 1730, rot: 2.6,  z: 10, seed: 23, land: { ev: "S2_LAND", dx: -160, dy: 1500, h: 520, dr: 9 },  shift: { ev: "PULL1", dx: 16, dy: 26, dr: 0.5 } },
  { id: "s3", type: "sheet", x: -560, y: 2290, rot: -2.2, z: 16, seed: 37, land: { ev: "S3_LAND", dx: 220, dy: 1500, h: 520, dr: -8 },  shift: { ev: "PULL2", dx: -12, dy: 30, dr: -0.6 } },
  { id: "b1", type: "book",  x: -140, y: 2880, rot: 1.8,  z: 26, land: { ev: "B1_LAND", dx: -140, dy: 1500, h: 560, dr: 7 },            shift: { ev: "PULL2", dx: -8, dy: 22, dr: 0.4 }, stamp: { ev: "STAMP1", x: 700, y: 408, rot: -8 } },
  { id: "b2", type: "book",  x: 60,   y: 3500, rot: -3.0, z: 36, land: { ev: "B2_LAND", dx: 180, dy: 1500, h: 560, dr: -8 },            shift: { ev: "PULL3", dx: 6, dy: 24, dr: -0.5 }, stamp: { ev: "STAMP2", x: 650, y: 610, rot: 5 } },
];

/* The scrawl on sheet 1 (sheet coordinates). One marker = one line width for both lines. */
const SCRAWL = {
  width: 46, slope: -1.6, pivot: [850, 1150],
  // h = cap height, wk = width scale. The letters are tall on purpose: the sheet is seen at a low angle.
  // glyph = [name, dx, dy, rot, width factor]
  lines: [
    { h: 560, wk: 4.0, x: 150, y: 596,  gap: 52, glyphs: [["I", 0, 0, -2.0, 1], [" ", 150], ["H", 0, 8, 1.5, 1], ["A", 0, -10, -1.5, 1.02], ["T", -6, 6, 2.2, 1], ["E", -4, -6, -2.5, 1.03]] },
    { h: 380, wk: 2.15, x: 392, y: 1262, gap: 22, glyphs: [["S", 0, 0, -3, 1], ["T", 0, -8, 2, 1], ["U", 0, 7, -1.5, 1], ["D", 0, -4, 2, 1.02], ["Y", -2, 8, -2, 1], ["i", 0, -6, 2.5, 1], ["N", 0, 6, -1, 1], ["G", 0, -7, 1.5, 1], [".", 4, 0, 0, 1]] },
  ],
};

/* Red grades (document coordinates). */
const GRADES = {
  // the teacher writes big: the grades spill out of the GRADE box
  s1: [["A", 1296, 172, 272, "GRADE1_A"], ["plus", 1484, 176, 232, "GRADE1_PLUS"]],
  s2: [["A", 1366, 186, 252, "GRADE2_A"]],
  s3: [["A", 1310, 190, 248, "GRADE3_A"], ["minus", 1494, 204, 224, "GRADE3_MINUS"]],
};
const GRADE1_LOOP = { cx: 1456, cy: 312, rx: 226, ry: 170, seed: 2 };
const PEN_W = 17;

/* The path the "I" is dragged along, as points on documents [doc id, x, y] (document coordinates).
 * It starts at the foot of the "I" and crosses every graded paper, touching each red mark. */
const DRAG = [
  ["s1", 222, 1420], ["s1", 208, 1690], ["s2", 918, 214, "SLIDE"],                        // straight down the margin, off its own sheet
  ["s2", 1200, 420, null], ["s2", 1452, 350, null], ["s3", 1372, 150, "PULL1"],            // "every": over the A
  ["s3", 1462, 330, null], ["b1", 772, 170, null], ["b1", 700, 410, null], ["b2", 566, 190, "PULL2"],   // "damn": over the A-, over stamp 1
  ["b2", 640, 600, null], ["b2", 520, 1150, "PULL3"],                                      // "one": over stamp 2, to the foreground
];
const HERO = { lie: 74, lean: -13 };            // lean = how far it tips off its track while it is towed (deg);   // lie = final angle of the slumped "I"
const PENCIL = { x: 1130, y: 1700, rot: 46 };   // point of the pencil, lying across the corner of sheet 1
const SMEAR = { W: 126, n: 15 };

/* Camera keys. x,y = desk point the camera looks at; ax,ay = where that point sits on screen;
 * s = scale; tilt = low angle (deg); roll = camera roll (deg).
 * far/near = [blur px, screen y where the blur starts] for depth of field. stop = the move rests here. */
const CAM = [
  { t: 0.00,              x: 640, y: 900,  s: 0.82, tilt: 36, roll: -4,   ax: 480, ay: 860,  far: [11, 690], near: [7, 1500] },
  { t: EV.WRITE_HATE[1],  x: 900, y: 1010, s: 0.60, tilt: 38, roll: -3.5, ax: 480, ay: 880,  far: [10, 700], near: [7, 1560] },
  { t: EV.PERIOD - 0.02,  x: 905, y: 1140, s: 0.518, tilt: 40, roll: -3,  ax: 452, ay: 890,  far: [10, 700], near: [6, 1640] },
  { t: EV.CRANE[0],       x: 905, y: 1140, s: 0.535, tilt: 40, roll: -3,  ax: 452, ay: 890,  far: [10, 700], near: [6, 1640] },
  { t: EV.CRANE[1],       x: 850, y: 1100, s: 0.47, tilt: 4,  roll: 2.2,  ax: 462, ay: 870,  far: [0, 200],  near: [3, 1740], stop: true },
  { t: VO.I3 - 0.10,      x: 850, y: 1100, s: 0.485, tilt: 4, roll: 2.2,  ax: 462, ay: 870,  far: [0, 200],  near: [3, 1740] },
  { t: EV.CAM_BACK[0],    x: 560, y: 3430, s: 0.46, tilt: 17, roll: -2.5, ax: 480, ay: 800,  far: [4, 420],  near: [5, 1640], stop: true },
  { t: EV.CAM_BACK[1],    x: 520, y: 1560, s: 0.74, tilt: 32, roll: 3,    ax: 470, ay: 840,  far: [7, 440],  near: [6, 1560] },
  { t: EV.CAM_TRAVEL[0],  x: 520, y: 1620, s: 0.76, tilt: 32, roll: 3,    ax: 470, ay: 840,  far: [7, 440],  near: [6, 1560] },
  { t: EV.CAM_TRAVEL[1],  x: 760, y: 4640, s: 0.82, tilt: 47, roll: -3,   ax: 480, ay: 1160, far: [3, 560],  near: [8, 1560], stop: true },
  { t: VO.END,            x: 760, y: 4640, s: 0.85, tilt: 47, roll: -3,   ax: 480, ay: 1160, far: [3, 560],  near: [8, 1560], stop: true },
];

/* Lamp pool: desk point it is centred on and its radius (desk units). It follows the action. */
const LIGHT = [
  { t: 0.00,             x: 640,  y: 1000, r: 1700 },
  { t: EV.CRANE[0],      x: 900,  y: 1250, r: 2150 },
  { t: EV.CRANE[1],      x: 1050, y: 620,  r: 1900, stop: true },
  { t: VO.I3 - 0.10,     x: 1050, y: 640,  r: 1900 },
  { t: EV.S3_LAND[1],    x: 620,  y: 2250, r: 2200 },
  { t: EV.CAM_BACK[0],   x: 560,  y: 3600, r: 2300, stop: true },
  { t: EV.CAM_BACK[1],   x: 420,  y: 1750, r: 1600 },
  { t: EV.CAM_TRAVEL[0], x: 420,  y: 1800, r: 1600 },
  { t: EV.CAM_TRAVEL[1], x: 720,  y: 4500, r: 1900, stop: true },
  { t: VO.END,           x: 720,  y: 4500, r: 1900, stop: true },
];

/* ============================================================================================
 * 3. HELPERS
 * ========================================================================================== */
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const prog = (t, w) => clamp((t - w[0]) / (w[1] - w[0]));
const eio = (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u, p = 3) => 1 - Math.pow(1 - u, p);
const press = (u) => 1 - Math.pow(1 - u, 1.7);            // hand pressure: starts fast, stops hard
const pull = (u) => 1 - Math.pow(1 - Math.pow(u, 1.4), 2.0);   // a heavy pull: leans in, moves, stops hard
const rad = (d) => d * Math.PI / 180;

/* Smooth track through keys (cubic Hermite, Catmull-Rom tangents; zero speed at keys marked stop). */
function track(keys, t, fields) {
  const n = keys.length, out = {};
  if (t <= keys[0].t) { /* extrapolate before the first key with its first-segment speed: frame 0 is moving */ }
  let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h);
  const get = (k, f) => (Array.isArray(f) ? k[f[0]][f[1]] : k[f]);
  const tan = (j, f) => {
    const k = keys[j]; if (k.stop) return 0;
    if (j === 0) return (get(keys[1], f) - get(k, f)) / (keys[1].t - k.t);
    if (j === n - 1) return 0;
    const d0 = (get(k, f) - get(keys[j - 1], f)) / (k.t - keys[j - 1].t), d1 = (get(keys[j + 1], f) - get(k, f)) / (keys[j + 1].t - k.t);
    if (d0 * d1 <= 0) return 0;                                  // no overshoot at turning points
    return 2 * d0 * d1 / (d0 + d1);                             // harmonic mean keeps the curve monotone
  };
  const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
  for (const f of fields) {
    const v = h00 * get(a, f) + h10 * h * tan(i, f) + h01 * get(b, f) + h11 * h * tan(i + 1, f);
    if (Array.isArray(f)) (out[f[0]] = out[f[0]] || [])[f[1]] = v; else out[f] = v;
  }
  return out;
}

/* document coordinates -> desk coordinates, for a pose {x,y,rot} */
function toDesk(p, lx, ly) { const c = Math.cos(rad(p.rot)), s = Math.sin(rad(p.rot)); return [p.x + lx * c - ly * s, p.y + lx * s + ly * c]; }
function toDoc(p, wx, wy) { const c = Math.cos(rad(-p.rot)), s = Math.sin(rad(-p.rot)), dx = wx - p.x, dy = wy - p.y; return [dx * c - dy * s, dx * s + dy * c]; }
const docSize = (d) => (d.type === "sheet" ? [SHEET.W, SHEET.H] : [BOOK.W, BOOK.H]);
const finalPose = (d) => ({ x: d.x + (d.shift ? d.shift.dx : 0), y: d.y + (d.shift ? d.shift.dy : 0), rot: d.rot + (d.shift ? d.shift.dr : 0) });

/* pose of a document at time t: landing (drop, shadow closes, one soft settle), then the tug of a pull */
function docPose(d, t) {
  const p = { x: d.x, y: d.y, rot: d.rot, z: d.z, h: 0, on: true };
  if (d.land) {
    const u = prog(t, EV[d.land.ev]);
    if (u <= 0) { p.on = false; return p; }
    const e = eOut(u, 3.2), drop = Math.pow(1 - clamp(u / 0.82), 1.8);     // touches down at 82 %, then settles sideways
    p.x += d.land.dx * (1 - e); p.y += d.land.dy * (1 - e); p.rot += d.land.dr * (1 - eOut(u, 2.4)); p.h = d.land.h * drop;
  }
  if (d.shift) { const e = eOut(prog(t, EV[d.shift.ev]), 2.2); p.x += d.shift.dx * e; p.y += d.shift.dy * e; p.rot += d.shift.dr * e; }
  if (d.stamp) { const dt = t - EV[d.stamp.ev]; if (dt > 0 && dt < 0.3) { const k = Math.exp(-dt * 16) * Math.sin(Math.min(1, dt / 0.05) * Math.PI / 2); p.y += 7 * k; p.rot += 0.22 * k; } }
  return p;
}

/* ============================================================================================
 * 4. BUILD (once): DOM for the desk, documents, inks, optics, caption, interface mock
 * ========================================================================================== */
const S = { strokes: {}, sched: {}, docs: {}, caps: [], last: {} };

function build() {
  const stage = $("stage");
  let w = `<div id="desk" style="${deskStyle()}"></div>`;
  w += `<div class="probe" id="pLight"></div>`;
  for (const d of DOCS) {
    const [W, H] = docSize(d);
    w += `<div class="sh" id="${d.id}-shA" style="width:${W / SH_K}px;height:${H / SH_K}px"></div><div class="sh" id="${d.id}-shC" style="width:${W / SH_K}px;height:${H / SH_K}px"></div>`;
    let ink = `<svg class="ink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><svg x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g filter="url(#f-smear)"><g id="${d.id}-smear" fill="none" stroke="${C.ink}" stroke-linecap="butt" stroke-linejoin="round"></g></g></svg>`;
    if (d.id === "s1") ink += scrawlMarkup();
    if (GRADES[d.id]) {
      ink += `<g fill="none" stroke="${C.red}" stroke-linecap="round" stroke-linejoin="round" filter="url(#f-pen)">`;
      for (const [g, x, y, size, ev] of GRADES[d.id]) ink += glyphPaths(REDPEN[g], ev, { x, y, h: size, wk: size / 100, width: PEN_W });
      if (d.id === "s1") ink += `<path class="st" data-k="GRADE1_LOOP.0" d="${penLoop(GRADE1_LOOP)}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1" stroke-width="${PEN_W * 0.9}"/>`;
      ink += `</g>`;
    }
    if (d.stamp) ink += `<g id="${d.id}-stamp">${stampPassed()}</g>`;
    ink += `</svg>`;
    const body = d.type === "sheet" ? answerSheet({ id: d.id, seed: d.seed }) : examBook();
    w += `<div class="doc ${d.type}" id="${d.id}">${body}${ink}<div class="fibre" style="background-image:${d.type === "sheet" ? fibreURL(d.seed, 0.16) : fibreURL(5, 0.3, "0.35 0.5")}"></div></div>`;
  }
  w += `<div class="sh" id="pencil-sh" style="width:${990 / SH_K}px;height:${40 / SH_K}px;border-radius:${20 / SH_K}px;background:rgba(10,5,2,.5);box-shadow:0 0 ${12 / SH_K}px ${5 / SH_K}px rgba(10,5,2,.5)"></div><div id="pencil">${pencil()}</div>`;
  w += `<svg id="heroI" width="900" height="900" viewBox="-450 -450 900 900"><g id="heroG" fill="none" stroke="${C.ink}" stroke-linecap="round" stroke-linejoin="round" filter="url(#f-marker)"></g></svg>`;

  let dof = ""; for (const side of ["F", "N"]) for (let i = 0; i < 3; i++) dof += `<div class="dof" id="dof${side}${i}"></div>`;
  stage.innerHTML = `<div id="world">${w}</div>${dof}<div id="light"></div><div id="cap"></div><div id="ui">${tiktokUI()}</div><div id="guides">${safeGuides()}</div>`;

  for (const d of DOCS) S.docs[d.id] = { el: $(d.id), shA: $(d.id + "-shA"), shC: $(d.id + "-shC"), smear: $(d.id + "-smear"), stamp: $(d.id + "-stamp"), fin: finalPose(d) };
  buildHero(); buildDrag(); buildCaptions();
  document.querySelectorAll(".st").forEach((el) => { S.strokes[el.dataset.k] = el; });
  schedule();
}

/* --- scrawl: every glyph of both lines except the hero "I", which lives on its own layer --- */
function scrawlMarkup() {
  let o = `<g id="scrawl" fill="none" stroke="${C.ink}" stroke-linecap="round" stroke-linejoin="round" filter="url(#f-marker)"><g transform="rotate(${SCRAWL.slope} ${SCRAWL.pivot[0]} ${SCRAWL.pivot[1]})">`;
  SCRAWL.lines.forEach((ln, li) => {
    let x = ln.x;
    ln.glyphs.forEach(([g, dx = 0, dy = 0, rot = 0, sx = 1], gi) => {
      if (g === " ") { x += dx; return; }
      const G = MARKER[g], key = `W${li}.${gi}`, wk = ln.wk * sx;
      if (!(li === 0 && gi === 0)) o += glyphPaths(G, key, { x: x + dx, y: ln.y + dy, h: ln.h, wk, rot, width: g === "." ? SCRAWL.width * 1.5 : SCRAWL.width });
      else S.heroRest = { x: x + dx, y: ln.y + dy, h: ln.h, wk, rot, w: G.w * wk };
      x += G.w * wk + ln.gap;
    });
  });
  return o + `</g></g>`;
}

/* --- the hero "I": the same hand-made glyph, on its own layer so that it can leave --- */
function buildHero() {
  const r = S.heroRest, s1 = DOCS[0], G = MARKER.I;
  $("heroG").innerHTML = `<g transform="translate(${-r.w / 2},${-r.h / 2})" stroke-width="${SCRAWL.width}">${G.s.map((d) => `<path d="${scalePath(d, r.wk, r.h / 100)}"/>`).join("")}</g>`;
  // rest position: glyph box -> scrawl slope -> sheet pose -> desk
  const sl = (x, y) => { const c = Math.cos(rad(SCRAWL.slope)), s = Math.sin(rad(SCRAWL.slope)), dx = x - SCRAWL.pivot[0], dy = y - SCRAWL.pivot[1]; return toDesk(s1, SCRAWL.pivot[0] + dx * c - dy * s, SCRAWL.pivot[1] + dx * s + dy * c); };
  const cx = r.x + r.w / 2, tilt = rad(r.rot);
  S.head0 = sl(cx + Math.sin(tilt) * r.h, r.y);  // top of the letter
  S.foot0 = sl(cx, r.y + r.h);                    // its foot
}

/* --- the drag path and the dry-marker smear ---
 * The "I" is towed by its foot along the path; its head follows on the same track (like a trailer).
 * The smear is a bundle of bristle streaks along the path. Each pull starts wet and ends dry. */
function buildDrag() {
  const pts = [S.foot0], marks = [];
  DRAG.forEach(([id, x, y, mark]) => { pts.push(toDesk(S.docs[id].fin, x, y)); if (mark) marks.push([mark, pts.length - 1]); });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", smoothPath(pts)); svg.appendChild(path); svg.style.cssText = "position:absolute;width:0;height:0"; document.body.appendChild(svg);
  const L = path.getTotalLength(), L0 = Math.hypot(S.foot0[0] - S.head0[0], S.foot0[1] - S.head0[1]), step = 6, P = [];
  // P = samples of [x, y, length]; first the letter itself (head -> foot), then the path
  for (let l = 0; l < L0; l += step) P.push([lerp(S.head0[0], S.foot0[0], l / L0), lerp(S.head0[1], S.foot0[1], l / L0), l]);
  for (let l = 0; l <= L; l += step) { const p = path.getPointAtLength(l); P.push([p.x, p.y, L0 + l]); }
  // length at each named waypoint (end of slide, end of each pull)
  const stops = { START: L0 };
  for (const [name, idx] of marks) { let best = 0, bd = 1e9; for (let l = 0; l <= L; l += 3) { const p = path.getPointAtLength(l), dd = Math.hypot(p.x - pts[idx][0], p.y - pts[idx][1]); if (dd < bd) { bd = dd; best = l; } } stops[name] = L0 + best; }
  svg.remove();
  S.drag = { P, L0, Ltot: L0 + L, step, stops };

  // which paper is on top under each sample (final poses): the ink breaks at every paper edge
  const topDoc = (x, y) => { for (let i = DOCS.length - 1; i >= 0; i--) { const [lx, ly] = toDoc(S.docs[DOCS[i].id].fin, x, y), [W, H] = docSize(DOCS[i]); if (lx >= 0 && ly >= 0 && lx <= W && ly <= H) return i; } return -1; };
  const edges = []; let prev = topDoc(P[0][0], P[0][1]);
  for (const p of P) { const d = topDoc(p[0], p[1]); if (d !== prev) { edges.push(p[2]); prev = d; } }

  // Every pull starts wet (the ink has pooled while the letter stood) and runs dry: the outer bristles give up
  // first, the middle ones last, and the gaps grow. dry(l) = 0 at the start of a pull, 1 at its end.
  const segs = [[stops.START, stops.SLIDE], [stops.SLIDE, stops.PULL1], [stops.PULL1, stops.PULL2], [stops.PULL2, stops.PULL3]];
  const dry = (l) => { for (const [a, b] of segs) if (l <= b) return clamp((l - a) / (b - a)); return 1; };
  const r = rng(77), n = SMEAR.n, streaks = [];
  for (let k = 0; k < n; k++) {
    const e = Math.abs(2 * k / (n - 1) - 1), off = (k / (n - 1) - .5) * SMEAR.W * 0.9 + (r() - .5) * 6;
    const wdt = (SMEAR.W / n) * (1.9 - 0.9 * e) * (0.8 + r() * .5), ph = r() * 9, runs = [];
    segs.forEach(([a, b], si) => {
      const q = clamp(1.04 - 0.6 * e * (0.55 + 0.8 * r()) - 0.16 * r(), 0.25, 1), end = a + (b - a) * q;   // where this bristle runs out
      let l = a - (si === 0 ? 24 : 30 * r()) + r() * 46 * e;
      while (l < end) {
        const u = clamp((l - a) / (end - a)), ink = (50 + 760 * Math.pow(1 - u, 2)) * (0.35 + 1.3 * r()), gap = (7 + 250 * Math.pow(u, 1.7)) * (0.25 + 1.5 * r()) * (0.4 + 0.6 * e);
        let x0 = l; const x1 = Math.min(end, l + ink);
        for (const ed of edges) { if (x0 < ed + 9 && x1 > ed - 9) { if (ed - 9 - x0 > 12) runs.push([x0, ed - 6 - r() * 12]); x0 = ed + 6 + r() * 14; } }   // the ink breaks at a paper edge
        if (x1 - x0 > 10) runs.push([x0, x1]);
        l += ink + gap;
      }
    });
    streaks.push({ off, wdt, ph, e, runs, op: 1 - 0.3 * e * r() });
  }
  S.streaks = streaks; S.dry = dry;
  // one <path> per streak in every document that the path crosses
  for (const d of DOCS) { const f = S.docs[d.id].fin; S.docs[d.id].smear.setAttribute("transform", `rotate(${-f.rot}) translate(${-f.x},${-f.y})`); S.docs[d.id].smear.innerHTML = streaks.map((s) => `<path stroke-width="${s.wdt.toFixed(1)}" stroke-opacity="${s.op.toFixed(2)}"/>`).join(""); }
}

/* point and direction on the drag track at length l */
function dragAt(l) {
  const D = S.drag, P = D.P; l = clamp(l, 0, D.Ltot - 0.01);
  let i = Math.min(P.length - 2, Math.floor(l / D.step)); while (i > 0 && P[i][2] > l) i--; while (i < P.length - 2 && P[i + 1][2] <= l) i++;
  const a = P[i], b = P[i + 1], u = clamp((l - a[2]) / Math.max(1e-6, b[2] - a[2]));
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), b[0] - a[0], b[1] - a[1]];
}

function smearPaths(to) {
  const D = S.drag, key = Math.round(to); if (S.last.smear === key) return; S.last.smear = key;
  const ds = S.streaks.map((s) => {
    let d = "";
    for (const [a, b0] of s.runs) {
      if (a >= to) break; const b = Math.min(b0, to);
      for (let l = a, first = true; ; l = Math.min(b, l + 14)) {
        const [x, y, tx, ty] = dragAt(l), tl = Math.hypot(tx, ty) || 1, wsc = 1.12 - 0.34 * S.dry(l), o = s.off * wsc + 3.2 * Math.sin(l / 160 + s.ph);
        d += `${first ? "M" : "L"}${(x - ty / tl * o).toFixed(1)},${(y + tx / tl * o).toFixed(1)}`; first = false;
        if (l >= b) break;
      }
    }
    return d;
  });
  for (const dc of DOCS) { const ps = S.docs[dc.id].smear.children; for (let i = 0; i < ps.length; i++) ps[i].setAttribute("d", ds[i]); }
}

/* --- captions --- */
function buildCaptions() {
  const host = $("cap");
  CAPS.forEach((c, ci) => {
    const n = c.lines.length; let wi = 0; const lines = [];
    c.lines.forEach((words, li) => {
      const el = document.createElement("div"); el.className = "capline"; el.style.top = (CAP.bottom - CAP.plateH - (n - 1 - li) * CAP.lineH) + "px";
      el.innerHTML = `<svg height="${CAP.plateH}"><path fill="${C.hi}"/></svg><div class="txt">${words.map((wd) => `<span class="w">${wd}</span>`).join(" ")}</div>`;
      host.appendChild(el);
      const spans = [...el.querySelectorAll(".w")], x0 = el.getBoundingClientRect().left;
      const ws = spans.map((sp) => { const r = sp.getBoundingClientRect(); return { el: sp, right: r.right - x0, at: c.at[wi++] }; });
      const width = Math.ceil(ws[ws.length - 1].right + CAP.padR);
      el.querySelector("svg").setAttribute("width", width + 8); el.querySelector("path").setAttribute("d", capPlatePath(width, CAP.plateH, (li + ci) % 2)); el.style.width = (width + 8) + "px";
      // the highlighter front: it reaches the end of each word just before the word is spoken
      const front = [[ws[0].at - 0.16, 0]]; ws.forEach((wd, k) => front.push([wd.at - 0.03 + (k === ws.length - 1 ? 0.07 : 0), k === ws.length - 1 ? width + 8 : wd.right + 16]));
      lines.push({ el, ws, front, width: width + 8 });
    });
    S.caps.push({ c, lines });
  });
}
function captionAt(t) {
  for (const { c, lines } of S.caps) for (const ln of lines) {
    const f = ln.front, on = t >= f[0][0] && t < c.out + 0.2;
    ln.el.style.visibility = on ? "visible" : "hidden"; if (!on) continue;
    let x = f[f.length - 1][1];
    for (let i = 0; i < f.length - 1; i++) if (t < f[i + 1][0]) { x = lerp(f[i][1], f[i + 1][1], press(clamp((t - f[i][0]) / (f[i + 1][0] - f[i][0])))); break; }
    const gone = eio(clamp((t - c.out) / 0.2)) * ln.width;         // exit: the plate is wiped off, left to right
    ln.el.style.clipPath = `inset(-40px ${Math.max(0, ln.width - x).toFixed(1)}px -40px ${gone.toFixed(1)}px)`;
    for (const wd of ln.ws) { const p = clamp((t - (wd.at - CAP.lead)) / 0.09); wd.el.style.opacity = p > 0 ? 1 : 0; wd.el.style.clipPath = p >= 1 ? "none" : `inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0)`; }
  }
}

/* --- write-on schedule: every stroke gets [t0, t1] from the timing table --- */
function schedule() {
  const lens = (keys) => keys.map((k) => { const el = S.strokes[k], c = el.parentNode.transform.baseVal.consolidate(); return el.getTotalLength() * (c ? Math.hypot(c.matrix.a, c.matrix.b) : 1); });
  const spread = (keys, win, lift) => {       // strokes share the window in proportion to their length, with a pen lift between them
    const L = lens(keys), total = L.reduce((a, b) => a + b, 0) + lift * (keys.length - 1); let t = win[0];
    keys.forEach((k, i) => { const d = (win[1] - win[0]) * L[i] / total; S.sched[k] = [t, t + d]; t += d + (win[1] - win[0]) * lift / total; });
  };
  const all = Object.keys(S.strokes), of = (p) => all.filter((k) => k.startsWith(p)).sort((a, b) => { const [, ga, sa] = a.match(/\.(\d+)\.(\d+)$/), [, gb, sb] = b.match(/\.(\d+)\.(\d+)$/); return ga - gb || sa - sb; });
  spread(of("W0."), EV.WRITE_HATE, 90);
  spread(of("W1.").filter((k) => !k.startsWith("W1.8.")), EV.WRITE_STUDYING, 70);
  S.sched["W1.8.0"] = [EV.PERIOD, EV.PERIOD + 0.05];
  for (const ev of ["GRADE1_A", "GRADE1_PLUS", "GRADE2_A", "GRADE3_A", "GRADE3_MINUS", "GRADE1_LOOP"]) { const ks = all.filter((k) => k.startsWith(ev + ".")).sort(); if (ks.length) spread(ks, EV[ev], 40); }
}

/* ============================================================================================
 * 5. R(t) — the whole picture at time t
 * ========================================================================================== */
function R(t) {
  /* camera */
  const c = track(CAM, t, ["x", "y", "s", "tilt", "roll", "ax", "ay", ["far", 0], ["far", 1], ["near", 0], ["near", 1]]);
  // The world is flat in the DOM (paint order = DOM order, bottom to top). Every element carries the whole
  // camera transform followed by its own place on the desk. Lengths are in world units (the zoom scales them).
  const CS = `translate(${(c.ax / Q).toFixed(3)}px,${(c.ay / Q).toFixed(3)}px) rotate(${c.roll.toFixed(3)}deg) perspective(${PERSP / Q}px) rotateX(${c.tilt.toFixed(3)}deg) scale(${(c.s / Q).toFixed(5)}) translate(${(-c.x).toFixed(2)}px,${(-c.y).toFixed(2)}px) `;
  const place = (el, x, y, z, rot, extra = "") => { el.style.transform = `${CS}translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)${extra}`; };
  place($("desk"), -6000, -6000, 0, 0, ` scale(${DESK_K})`);
  place($("pencil-sh"), PENCIL.x + 22, PENCIL.y + 34, 5, PENCIL.rot, ` translate(8px,-20px) scale(${SH_K})`);
  place($("pencil"), PENCIL.x, PENCIL.y, 30, PENCIL.rot, " translate(0,-30px)");

  /* documents: landing, shadow, tug */
  for (const d of DOCS) {
    const o = S.docs[d.id], p = docPose(d, t), [W, H] = docSize(d);
    o.el.style.visibility = o.shA.style.visibility = o.shC.style.visibility = p.on ? "visible" : "hidden"; if (!p.on) continue;
    const thick = d.type === "book" ? 9 : 0;
    place(o.el, p.x, p.y, p.z + p.h, p.rot);
    // the lamp stands up-left: the shadow falls down-right, far and soft while the paper is in the air, closing as it lands
    const sx = 4 + thick + p.h * 0.30, sy = 6 + thick + p.h * 0.42, bl = 9 + thick + p.h * 0.16, al = 0.42 / (1 + p.h / 260);
    const SC = ` scale(${SH_K})`, bs = (blur, spread, a) => `0 0 ${(blur / SH_K).toFixed(2)}px ${(spread / SH_K).toFixed(2)}px rgba(10,5,2,${a.toFixed(3)})`;
    place(o.shC, p.x + sx, p.y + sy, p.z - 2, p.rot, SC);
    o.shC.style.background = `rgba(10,5,2,${al.toFixed(3)})`; o.shC.style.boxShadow = bs(bl, bl * 0.3, al);
    place(o.shA, p.x + sx * 1.6 + 8, p.y + sy * 1.6 + 14, p.z - 3, p.rot, SC);
    o.shA.style.background = `rgba(10,5,2,${(al * 0.5).toFixed(3)})`; o.shA.style.boxShadow = bs(46 + p.h * 0.3, 16 + p.h * 0.08, al * 0.5);
    if (d.stamp) {   // the stamp comes down hard: big and soft -> seated in two frames
      const dt = t - EV[d.stamp.ev], k = clamp(dt / 0.07), sc = 1 + 0.2 * Math.pow(1 - k, 2);
      o.stamp.style.visibility = dt > 0 ? "visible" : "hidden";
      o.stamp.setAttribute("transform", `translate(${d.stamp.x},${d.stamp.y}) rotate(${d.stamp.rot}) scale(${sc.toFixed(4)})`); o.stamp.setAttribute("opacity", (0.35 + 0.57 * k).toFixed(3));
    }
  }

  /* marker and red pen: write-on */
  for (const k in S.sched) {
    const el = S.strokes[k], p = press(prog(t, S.sched[k]));
    if (S.last[k] === p) continue; S.last[k] = p;
    el.style.visibility = p > 0 ? "visible" : "hidden"; el.setAttribute("stroke-dashoffset", (1 - p).toFixed(4));
  }
  { // the period is punched: the dot spreads under pressure, then the tip lifts
    const dot = S.strokes["W1.8.0"], u = clamp((t - EV.PERIOD) / 0.14), base = SCRAWL.width * 1.5;
    dot.setAttribute("stroke-width", (base * (0.7 + 0.3 * eOut(u, 2))).toFixed(2));
  }

  /* the hero "I": at rest in the sentence, then towed by the foot, then it flops on its side */
  const D = S.drag, st = D.stops;
  let foot = st.START;
  foot = lerp(foot, st.SLIDE, pull(prog(t, EV.I_SLIDE)));
  foot = lerp(foot, st.PULL1, pull(prog(t, EV.PULL1)));
  foot = lerp(foot, st.PULL2, pull(prog(t, EV.PULL2)));
  foot = lerp(foot, st.PULL3, pull(prog(t, EV.PULL3)));
  const flop = eOut(prog(t, EV.FLOP), 2.6), left = clamp((foot - st.START) / 60);
  const f = dragAt(foot), h = dragAt(foot - D.L0);
  let ang = Math.atan2(f[1] - h[1], f[0] - h[0]) * 180 / Math.PI - 90;          // 0 = upright
  ang = lerp(ang + HERO.lean * eio(clamp((foot - st.START) / 260)), HERO.lie, flop);
  // centre of the letter: half its length up from the foot, along its own axis
  const cx = f[0] + Math.sin(rad(ang)) * D.L0 / 2, cy = f[1] - Math.cos(rad(ang)) * D.L0 / 2;
  place($("heroI"), cx, cy, lerp(5, 60, eio(left)), ang, " translate(-450px,-450px)");
  smearPaths(left > 0 ? lerp(foot - D.L0 * 0.9, foot - 30, flop) : 0);

  /* caption */
  captionAt(t);

  /* optics, measured from the picture itself: lamp pool and depth of field */
  const lt = track(LIGHT, t, ["x", "y", "r"]), pl = $("pLight");
  place(pl, lt.x - 50, lt.y - 50, 0, 0);
  const sr = $("stage").getBoundingClientRect(), b = pl.getBoundingClientRect(), k = b.width / 100;
  const lx = b.left + b.width / 2 - sr.left, ly = b.top + b.height / 2 - sr.top, rx = lt.r * k, ry = rx * (0.55 + 0.45 * Math.cos(rad(c.tilt)));
  $("light").style.background = `radial-gradient(ellipse ${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${lx.toFixed(0)}px ${ly.toFixed(0)}px, #FFFBF0 0%, #FFF3DA 26%, #F3D9AE 50%, #C29A6C 72%, #7C5B40 90%, #4E382A 100%)`;
  const lay = [[1, 1], [0.6, 0.45], [0.3, 0.2]];
  lay.forEach(([hk, bk], i) => {
    const F = $("dofF" + i), N = $("dofN" + i), fb = c.far[0] * bk * 1.9, nb = c.near[0] * bk * 1.9, fh = c.far[1] * hk, nh = (1920 - c.near[1]) * hk;
    F.style.display = c.far[0] > 0.2 ? "block" : "none"; F.style.top = "0"; F.style.height = fh.toFixed(0) + "px";
    F.style.backdropFilter = `blur(${fb.toFixed(2)}px)`; F.style.maskImage = F.style.webkitMaskImage = "linear-gradient(to bottom,#000 0%,#000 62%,transparent 100%)";
    N.style.display = c.near[0] > 0.2 ? "block" : "none"; N.style.top = (1920 - nh).toFixed(0) + "px"; N.style.height = nh.toFixed(0) + "px";
    N.style.backdropFilter = `blur(${nb.toFixed(2)}px)`; N.style.maskImage = N.style.webkitMaskImage = "linear-gradient(to top,#000 0%,#000 40%,transparent 100%)";
  });
  window.T_NOW = t;
}

/* ============================================================================================
 * 6. BOOT: scene.html?t=<seconds>[&ui=1]
 * ========================================================================================== */
function setUI(on) { $("ui").style.display = $("guides").style.display = on ? "block" : "none"; }
(async function boot() {
  const fonts = ['700 40px "TeX Gyre Heros Cn"', '400 40px "TeX Gyre Heros Cn"', '500 20px "IBM Plex Mono"', '600 20px "IBM Plex Mono"', '800 70px "Bricolage Grotesque"', '400 30px Inter', '600 30px Inter', '700 30px Inter'];
  await Promise.all(fonts.map((f) => document.fonts.load(f))); await document.fonts.ready;
  build();
  const q = new URLSearchParams(location.search);
  setUI(q.get("ui") === "1"); R(parseFloat(q.get("t") || "0"));
  window.R = R; window.setUI = setUI; window.KEYS = KEYS; window.VO = VO; window.EV = EV; window.READY = true;
})();

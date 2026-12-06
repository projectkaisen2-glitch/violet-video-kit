// Blake EP01 · opening v2 "The A inside HATE" · everything a director may want to change lives here.
// scene.js is the engine: it reads this file and renders R(t). Units: 1.0 = cap height of HATE.

// ---- key times (seconds of voice). Frame 1 and frame 2 are two times of the same scene.
export const KEYS = [['k1', 1.60], ['k2', 3.40]];

// ---- text
export const TEXT = {
  font: 'InterDisplayBlack',           // key in fonts.js (build.py): InterDisplayBlack | ArchivoBlack
  lines: [                             // far -> near; step = which tread the line stands on
    { id: 'I', text: 'I', step: 2, cap: 1.0, depth: 0.55, x: -1.96, z: -1.55, track: 0 },
    { id: 'HATE', text: 'HATE', step: 1, cap: 1.0, depth: 0.55, x: -1.90, z: 0, track: -18 },
    { id: 'STUDYING', text: 'STUDYING.', step: 0, cap: 0.434, depth: 0.26, x: -1.865, z: 0.95, track: -6 },
  ],
  // extra kerning on top of the font's own, in font units (1000 = 1 em), keyed by pair
  kern: { HA: -6, AT: 4, TE: -4, ST: -4, TU: -2, DY: -6, YI: 4, 'G.': -6 },
  hero: { line: 'HATE', index: 1 },    // the A
  plus: { size: 0.60, dx: -0.04, top: 0.03 },   // '+' glyph scaled to cap; dx = gap after the A's top-right; top = offset below cap line
  subtitle: { words: ['But', 'I', 'got', 'good', 'grades.'], size: 70, weight: 600, x: 480, y: 1338, color: '#F4F6F8' },
};

// ---- colours (sRGB hex). One accent only.
export const COLORS = {
  face: '#E4E6E9',        // letter fronts, cool off-white satin (lit result is about #E8ECF0)
  side: '#1B2028',        // letter sides and backs, graphite
  bevel: '#8E98A4',       // chamfer
  plinth: '#10141A',      // blue-black satin
  wall: '#07090C',
  accent: '#FF4A1C',      // vermilion: the system's verdict
  cold: '#F8FAFF',        // key / slit light colour
  lift: '#06080B',        // darkest value of the picture
};

// ---- geometry of the set
export const GEO = {
  steps: [0, 0.80, 2.42],       // tread heights: near, middle, far
  zFront: 4.25,                 // front edge of the plinth
  zR1: 0.50, zR2: -1.02,        // risers
  drop: 0.34,                   // plinth height above the studio floor
  zWall: -8.5,
  halfW: 16,
  edge: 0.014,                  // chamfer of the step edges
  bevel: 0.013,                 // chamfer of the letters
  slit: { x: 0.83, w: 0.11, y0: 2.5, y1: 10.5 },
  lightTarget: [-0.55, 1.35, 0.2],
};

// ---- the two states. R(t) holds S1 until KEYS[0], eases to S2 at KEYS[1], holds after.
// cam: az = degrees around the sculpture (minus = left), el = degrees above the target, shift = lens shift in NDC
export const STATES = {
  k1: {
    cam: { target: [0, 1.30, 0], az: -13, el: -2.5, dist: 7.75, fov: 57, shift: [-0.038, 0.148], aperture: 0.0, focus: 7.5 },
    key: { az: -62, el: 12, dist: 15, E: 9.6, radius: 0.09, angle: 14.5, penumbra: 1.0 },
    fill: { az: 10, el: 35, E: 0.0, angle: 13 },
    slit: { emit: 0.5, E: 0.6 },
    env: 0.08,
    a: { glow: 0, slide: 0 },
    plus: 0, ring: 0, sub: 0,
  },
  k2: {
    cam: { target: [0.1, 1.22, 0], az: 18, el: -3.6, dist: 7.9, fov: 57, shift: [0.07, 0.22], aperture: 0.022, focus: 7.9 },
    key: { az: -240, el: 24, dist: 15, E: 6.0, radius: 0.45, angle: 15, penumbra: 1.0 },
    fill: { az: 10, el: 35, E: 1.05, angle: 13 },
    slit: { emit: 0.3, E: 0.6 },
    env: 0.07,
    a: { glow: 1, slide: 1 },
    plus: 1, ring: 0, sub: 1,
  },
};

// ---- look
export const LOOK = {
  aGlow: { face: 1.7, side: 1.5, sideFall: 0.07, bevel: 2.2, lightFace: 5.0, lightSide: 1.3 },   // emissive levels and spill strength of the lit A
  slide: 1 / 3,                 // the A steps forward by this share of the letter depth
  ring: { r: 0.98, w: 0.016, turn: 0.85, start: 0.14 },
  mirror: { rough: 0.20, f0: 0.04, k: 0.36 },    // reflection on the near tread
  floor: { rough: 0.22, f0: 0.04, k: 0.55 },     // reflection on the studio floor in front of the plinth
  wash: { k: 0.05, falloff: 0.55 },             // glow of the wall beside the slit,   // reflection on the near tread
  exposure: 1.0,
  vignette: 0.32,
  grain: 0.9,                   // in 1/255 steps, hides banding in the darks
};

export const RENDER = { W: 1080, H: 1920, samples: 96, shadow: 4096 };

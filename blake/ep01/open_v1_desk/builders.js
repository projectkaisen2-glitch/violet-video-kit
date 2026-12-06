/* builders.js — document and prop builders. Each returns markup for one real thing with full anatomy.
 * All sizes are desk units (1700 units = 8.5 in, so 200 units = 1 inch). Nothing here depends on time.
 *
 * Invented page text (flag for the owner): FINAL EXAM, ANSWER SHEET, USE NO. 2 PENCIL ONLY,
 * EXAMINATION BOOK, the field labels, the name "Blake", the grades and the PASSED stamp.
 * No subject names, scores, dates or question text.
 */

const C = { paper: "#F4F0E6", ink: "#0E0E10", red: "#E3261C", hi: "#FFE83A", form: "#3E8F6E", book: "#BFD6EA", bookink: "#1F2F6B", graphite: "#47484F" };
const F_CN = `font-family="TeX Gyre Heros Cn"`, F_MONO = `font-family="IBM Plex Mono"`;

/* deterministic PRNG (mulberry32): no Math.random anywhere in the scene */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* paper fibre: a tiled, very low-contrast noise, multiplied onto the paper colour */
function fibreURL(seed, strength, freq) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq || "0.55 0.75"}" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.16  0 0 0 ${strength} ${-strength * 0.42}"/></filter><rect width="400" height="400" filter="url(#f)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* ------------------------------------------------------------------------------------------
 * 1. Bubble answer sheet — generic OMR sheet drawn from memory (not a copy of any branded form).
 *    1700 x 2200 (letter 8.5 x 11). Green print, timing marks, fields, GRADE box, 75 numbered rows.
 * ---------------------------------------------------------------------------------------- */
const SHEET = {
  W: 1700, H: 2200,
  grade: { x: 1290, y: 180, w: 350, h: 244, tab: 46 },      // GRADE box, top right
  name: { x: 110, y: 180, w: 1166, h: 116 },
  cols: [110, 628, 1146], colW: 494, rowsTop: 548, rowH: 63, rows: 25, bubbleX0: 112, bubbleDX: 82,
};

function answerSheet({ id, seed, blanks = 0.05 }) {
  const S = SHEET, G = C.form, o = [], r = rng(seed);
  const tint = "rgba(62,143,110,.12)";
  // header band with the title
  o.push(`<rect x="110" y="62" width="1530" height="94" fill="${G}"/>`);
  o.push(`<text x="136" y="134" ${F_CN} font-weight="700" font-size="84" letter-spacing="5" fill="${C.paper}">FINAL EXAM</text>`);
  o.push(`<text x="1614" y="125" text-anchor="end" ${F_CN} font-weight="400" font-size="40" letter-spacing="9" fill="${C.paper}">ANSWER SHEET</text>`);
  // fields
  const field = (x, y, w, h, label) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(255,255,255,.22)" stroke="${G}" stroke-width="2.6"/><text x="${x + 14}" y="${y + 33}" ${F_CN} font-weight="700" font-size="25" letter-spacing="2.5" fill="${G}">${label}</text>`;
  o.push(field(S.name.x, S.name.y, S.name.w, S.name.h, "NAME"));
  o.push(field(110, 308, 530, 116, "SUBJECT"), field(652, 308, 308, 116, "DATE"), field(972, 308, 304, 116, "SCORE"));
  // NAME is filled by hand, in pencil
  o.push(`<g fill="none" stroke="${C.graphite}" stroke-linecap="round" stroke-linejoin="round" filter="url(#f-graphite)"><g transform="translate(268,200) rotate(-2.5) scale(.82)" stroke-width="8.2">${NAME_BLAKE.s.map(d => `<path d="${d}"/>`).join("")}</g></g>`);
  // GRADE box
  const g = S.grade;
  o.push(`<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="rgba(255,255,255,.3)" stroke="${G}" stroke-width="5"/><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.tab}" fill="${G}"/><text x="${g.x + g.w / 2}" y="${g.y + 35}" text-anchor="middle" ${F_CN} font-weight="700" font-size="31" letter-spacing="8" fill="${C.paper}">GRADE</text>`);
  // instruction strip with a marking example
  o.push(`<text x="110" y="471" ${F_CN} font-weight="700" font-size="27" letter-spacing="3" fill="${G}">USE NO. 2 PENCIL ONLY</text>`);
  for (let j = 0; j < 5; j++) o.push(`<rect x="${470 + j * 76}" y="447" width="58" height="29" rx="14.5" fill="none" stroke="${G}" stroke-width="2.2"/>`);
  o.push(`<ellipse cx="${470 + 2 * 76 + 29}" cy="461.5" rx="27" ry="12.5" fill="${C.graphite}"/>`);
  // timing marks down the left edge (one per row) and three in the header
  let marks = "";
  for (const y of [98, 232, 360]) marks += `M30,${y}h46v14h-46z`;
  // answer blocks
  let scribble = "", bodies = "";
  S.cols.forEach((x0, ci) => {
    const top = S.rowsTop - 48, hgt = 48 + S.rows * S.rowH;
    o.push(`<rect x="${x0}" y="${top}" width="${S.colW}" height="40" fill="${G}"/>`);
    for (let j = 0; j < 5; j++) o.push(`<text x="${x0 + S.bubbleX0 + j * S.bubbleDX}" y="${top + 29}" text-anchor="middle" ${F_CN} font-weight="700" font-size="25" fill="${C.paper}">${"ABCDE"[j]}</text>`);
    for (let i = 0; i < S.rows; i++) {
      const y = S.rowsTop + i * S.rowH, cy = y + S.rowH / 2, q = ci * S.rows + i + 1;
      if (i % 2 === 0) o.push(`<rect x="${x0}" y="${y}" width="${S.colW}" height="${S.rowH}" fill="${tint}"/>`);
      o.push(`<text x="${x0 + 62}" y="${cy + 9.5}" text-anchor="end" ${F_MONO} font-weight="500" font-size="27" fill="${G}">${q}</text>`);
      for (let j = 0; j < 5; j++) {
        const cx = x0 + S.bubbleX0 + j * S.bubbleDX;
        o.push(`<rect x="${cx - 30}" y="${cy - 16}" width="60" height="32" rx="16" fill="rgba(255,255,255,.35)" stroke="${G}" stroke-width="2.2"/><text x="${cx}" y="${cy + 7.5}" text-anchor="middle" ${F_CN} font-size="22" fill="${G}" fill-opacity=".85">${"ABCDE"[j]}</text>`);
      }
      if (ci === 0) marks += `M30,${(cy - 7).toFixed(1)}h46v14h-46z`;
      // one pencil answer per row: back-and-forth graphite hatching, a little over the outline
      if (r() > blanks) {
        const j = Math.floor(r() * 5), cx = x0 + S.bubbleX0 + j * S.bubbleDX + (r() - .5) * 5, yy = cy + (r() - .5) * 3;
        const n = 7 + Math.floor(r() * 3), hw = 24 + r() * 5, hh = 9 + r() * 3, sl = 5 + r() * 4;
        bodies += `M${(cx - hw).toFixed(1)},${yy.toFixed(1)}a${hw.toFixed(1)},${(hh + 3).toFixed(1)} 0 1,0 ${(2 * hw).toFixed(1)},0a${hw.toFixed(1)},${(hh + 3).toFixed(1)} 0 1,0 ${(-2 * hw).toFixed(1)},0z`;
        for (let k = 0; k <= n; k++) {
          const px = cx - hw + (2 * hw) * k / n + (r() - .5) * 3, edge = Math.sqrt(Math.max(0.12, 1 - Math.pow((k / n) * 2 - 1, 2)));
          const py = yy + (k % 2 ? 1 : -1) * hh * edge + (r() - .5) * 3;
          scribble += `${k ? "L" : "M"}${(px + (k % 2 ? sl : -sl) * .5).toFixed(1)},${py.toFixed(1)}`;
        }
      }
    }
    o.push(`<rect x="${x0}" y="${top}" width="${S.colW}" height="${hgt}" fill="none" stroke="${G}" stroke-width="2.6"/>`);
  });
  o.push(`<path d="${marks}M30,2150h46v14h-46zM1594,2150h46v14h-46z" fill="#17171a"/>`);
  o.push(`<path d="${bodies}" fill="${C.graphite}" fill-opacity=".62"/><path d="${scribble}" fill="none" stroke="${C.graphite}" stroke-opacity=".9" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  return `<svg width="${S.W}" height="${S.H}" viewBox="0 0 ${S.W} ${S.H}">${o.join("")}</svg>`;
}

/* ------------------------------------------------------------------------------------------
 * 2. College examination book ("blue book", generic, from memory). 1400 x 1700 (7 x 8.5 in).
 *    Light blue cover stock, dark blue print, stapled on the fold (left).
 * ---------------------------------------------------------------------------------------- */
const BOOK = { W: 1400, H: 1700, grade: { x: 1010, y: 352, w: 280, h: 262, tab: 50 } };

function examBook() {
  const B = BOOK, K = C.bookink, o = [];
  // fold on the left: a soft crease, and two staples
  o.push(`<defs><linearGradient id="fold" x1="0" x2="1"><stop offset="0" stop-color="#7f9cba" stop-opacity=".55"/><stop offset=".35" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient><linearGradient id="staple" x1="0" x2="1"><stop offset="0" stop-color="#6d7379"/><stop offset=".45" stop-color="#eef1f3"/><stop offset="1" stop-color="#7c8288"/></linearGradient></defs>`);
  o.push(`<rect x="0" y="0" width="46" height="${B.H}" fill="url(#fold)"/>`);
  for (const y of [392, 1250]) o.push(`<rect x="7.5" y="${y + 3}" width="9" height="62" rx="4" fill="rgba(20,30,60,.35)"/><rect x="5" y="${y}" width="9" height="62" rx="4" fill="url(#staple)"/>`);
  // title between rules
  o.push(`<rect x="110" y="84" width="1180" height="9" fill="${K}"/><rect x="110" y="100" width="1180" height="2.5" fill="${K}"/>`);
  o.push(`<text x="700" y="252" text-anchor="middle" ${F_CN} font-weight="700" font-size="158" letter-spacing="3" fill="${K}" textLength="1150" lengthAdjust="spacingAndGlyphs">EXAMINATION BOOK</text>`);
  o.push(`<rect x="110" y="290" width="1180" height="2.5" fill="${K}"/><rect x="110" y="299" width="1180" height="9" fill="${K}"/>`);
  // fields
  const line = (x, y, w, label) => `<text x="${x}" y="${y}" ${F_CN} font-weight="700" font-size="36" letter-spacing="3" fill="${K}">${label}</text><rect x="${x}" y="${y + 14}" width="${w}" height="3" fill="${K}"/>`;
  o.push(line(110, 440, 840, "NAME"), line(110, 584, 840, "SUBJECT"), line(110, 728, 1180, "INSTRUCTOR"), line(110, 872, 560, "SECTION"), line(730, 872, 560, "DATE"));
  o.push(`<g fill="none" stroke="${C.graphite}" stroke-linecap="round" stroke-linejoin="round" filter="url(#f-graphite)"><g transform="translate(330,352) rotate(-3) scale(.95)" stroke-width="8">${NAME_BLAKE.s.map(d => `<path d="${d}"/>`).join("")}</g></g>`);
  // GRADE box
  const g = B.grade;
  o.push(`<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="rgba(255,255,255,.3)" stroke="${K}" stroke-width="5"/><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.tab}" fill="${K}"/><text x="${g.x + g.w / 2}" y="${g.y + 37}" text-anchor="middle" ${F_CN} font-weight="700" font-size="33" letter-spacing="8" fill="${C.book}">GRADE</text>`);
  // bottom rule and the small print of the stock
  o.push(`<rect x="110" y="1570" width="1180" height="9" fill="${K}"/><text x="110" y="1622" ${F_MONO} font-weight="500" font-size="27" letter-spacing="2" fill="${K}">8 LEAVES · 16 PAGES</text>`);
  return `<svg width="${B.W}" height="${B.H}" viewBox="0 0 ${B.W} ${B.H}">${o.join("")}</svg>`;
}

/* Rubber stamp PASSED: double frame, caps, uneven red ink. Centre at 0,0; about 580 x 210. */
function stampPassed() {
  return `<g filter="url(#f-stamp)" fill="none" stroke="${C.red}"><rect x="-290" y="-105" width="580" height="210" rx="16" stroke-width="11"/><rect x="-268" y="-83" width="536" height="166" rx="7" stroke-width="3.6"/><text x="0" y="57" text-anchor="middle" ${F_CN} font-weight="700" font-size="160" fill="${C.red}" stroke="none" textLength="470" lengthAdjust="spacingAndGlyphs">PASSED</text></g>`;
}

/* ------------------------------------------------------------------------------------------
 * 3. Props and surfaces
 * ---------------------------------------------------------------------------------------- */
/* Yellow No. 2 pencil seen from above, 1010 x 60, point at x=0. Hex body = three visible facets. */
function pencil() {
  return `<svg width="1010" height="60" viewBox="0 0 1010 60"><defs>
    <linearGradient id="pc-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9A90F"/><stop offset=".06" stop-color="#FFD84A"/><stop offset=".31" stop-color="#F9C62B"/><stop offset=".33" stop-color="#F0B414"/><stop offset=".66" stop-color="#EDAE10"/><stop offset=".68" stop-color="#D2920A"/><stop offset="1" stop-color="#B97C06"/></linearGradient>
    <linearGradient id="pc-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D3A6"/><stop offset=".5" stop-color="#DDB582"/><stop offset="1" stop-color="#B98C58"/></linearGradient>
    <linearGradient id="pc-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E949A"/><stop offset=".2" stop-color="#F1F4F6"/><stop offset=".5" stop-color="#B4BAC0"/><stop offset=".8" stop-color="#7A8087"/><stop offset="1" stop-color="#555B61"/></linearGradient>
    <linearGradient id="pc-rub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2B2AA"/><stop offset=".5" stop-color="#E4938B"/><stop offset="1" stop-color="#BE6C66"/></linearGradient></defs>
    <path d="M26,23.5 L128,2 L128,58 L26,36.5 Z" fill="url(#pc-wood)"/>
    <path d="M2,30 Q3,28 27,23 L27,37 Q3,32 2,30 Z" fill="#2E2E33"/>
    <path d="M128,2 L852,2 L852,58 L128,58 Q106,49 124,39.5 Q100,30 124,20.5 Q106,11 128,2 Z" fill="url(#pc-body)"/>
    <rect x="770" y="2" width="5" height="56" fill="#1F5A3C" opacity=".8"/><rect x="782" y="2" width="14" height="56" fill="#1F5A3C" opacity=".8"/>
    <rect x="850" y="1" width="88" height="58" rx="2" fill="url(#pc-metal)"/>
    <path d="M862,1v58M869,1v58M876,1v58M912,1v58M919,1v58M926,1v58" stroke="rgba(40,45,50,.55)" stroke-width="2.2"/>
    <path d="M938,3 L992,3 Q1008,6 1008,30 Q1008,54 992,57 L938,57 Z" fill="url(#pc-rub)"/>
  </svg>`;
}

/* Desk: dark warm wood, subtle grain along the desk, two board seams. Stylised on purpose. */
function deskStyle() {
  const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="700"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0022 0.055" numOctaves="3" seed="8" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.11  0 0 0 0 0.065  0 0 0 0 0.04  1.5 0.6 0 0 -0.62"/></filter><filter id="h" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0015 0.02" numOctaves="2" seed="31" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.42  0 0 0 0 0.27  0 1.3 0 0 -0.52"/></filter><rect width="1400" height="700" filter="url(#h)"/><rect width="1400" height="700" filter="url(#g)"/></svg>`;
  return `background-color:#5A3D2C;background-image:repeating-linear-gradient(180deg,rgba(0,0,0,0) 0,rgba(0,0,0,0) 348px,rgba(20,10,6,.55) 348.5px,rgba(20,10,6,.55) 349.5px,rgba(255,220,180,.07) 350px),url("data:image/svg+xml,${encodeURIComponent(grain)}");background-size:auto,350px 175px;`;   // laid out at 1/4 (DESK_K)
}

/* ------------------------------------------------------------------------------------------
 * 4. Caption line: one pass of a yellow highlighter (uneven ends), black text. Screen space.
 * ---------------------------------------------------------------------------------------- */
function capPlatePath(w, h, v) {
  // v = variant: the two lines of a caption are two different passes of the highlighter
  const a = v ? 5 : 2, b = v ? 1 : 6;
  return `M${9 + a},${4 + b * .4} C3,5 0,9 ${1 + a * .4},16 L${a * .6},${h - 16} C0,${h - 6} 4,${h - 2} 13,${h - 2 - b * .3} L${w - 16},${h - b * .5} C${w - 4},${h} ${w + 2},${h - 6} ${w + 1 - a * .3},${h - 15} L${w + 5 - b * .6},18 C${w + 6},8 ${w + 1},${2 + a * .4} ${w - 9},${1 + a * .5} Z`;
}

/* ------------------------------------------------------------------------------------------
 * 5. TikTok interface mock (for the readability check only, shown with ?ui=1) + safe-zone guides
 * ---------------------------------------------------------------------------------------- */
function tiktokUI() {
  const ic = {
    heart: `<path d="M50 88C22 66 8 50 8 32 8 18 19 9 30 9c8 0 15 4 20 11C55 13 62 9 70 9c11 0 22 9 22 23 0 18-14 34-42 56z" fill="#fff"/>`,
    comment: `<path d="M50 10c24 0 42 16 42 36 0 20-18 36-42 36-5 0-9-.6-13-1.8L18 90l5-17C13 66 8 57 8 46 8 26 26 10 50 10z" fill="#fff"/><circle cx="33" cy="46" r="5" fill="#777"/><circle cx="50" cy="46" r="5" fill="#777"/><circle cx="67" cy="46" r="5" fill="#777"/>`,
    save: `<path d="M24 10h52a6 6 0 0 1 6 6v74L50 68 18 90V16a6 6 0 0 1 6-6z" fill="#fff"/>`,
    share: `<path d="M56 14l38 34-38 34V62C34 60 19 67 8 84c2-28 18-46 48-50V14z" fill="#fff"/>`,
  };
  const rail = (y, k, label) => `<svg x="${990 - 48}" y="${y}" width="96" height="96" viewBox="0 0 100 100" style="position:absolute;left:${990 - 48}px;top:${y}px">${ic[k]}</svg><div class="sh1" style="position:absolute;left:${990 - 90}px;top:${y + 102}px;width:180px;text-align:center;font:600 34px Inter">${label}</div>`;
  const nav = (x, label, bold) => `<div style="position:absolute;left:${x - 110}px;top:1856px;width:220px;text-align:center;font:${bold ? 600 : 400} 30px Inter;opacity:${bold ? 1 : .75}">${label}</div>`;
  return `
  <div style="position:absolute;left:0;top:0;width:1080px;height:300px;background:linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,0))"></div>
  <div style="position:absolute;left:0;top:1380px;width:1080px;height:540px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.42))"></div>
  <div class="sh1" style="position:absolute;left:0;top:126px;width:1080px;text-align:center;font:600 48px Inter"><span style="opacity:.7;margin-right:54px">Following</span><span style="font-weight:700;border-bottom:7px solid #fff;padding-bottom:12px">For You</span></div>
  <svg width="72" height="72" viewBox="0 0 100 100" style="position:absolute;left:968px;top:118px"><circle cx="43" cy="43" r="29" fill="none" stroke="#fff" stroke-width="9"/><path d="M65 65l26 26" stroke="#fff" stroke-width="10" stroke-linecap="round"/></svg>
  <div style="position:absolute;left:${990 - 66}px;top:900px;width:132px;height:132px;border-radius:50%;background:#8a8f98;border:5px solid #fff"></div>
  <div style="position:absolute;left:${990 - 30}px;top:1000px;width:60px;height:60px;border-radius:50%;background:#FE2C55;font:700 50px/56px Inter;text-align:center">+</div>
  ${rail(1104, "heart", "24.3K")}${rail(1278, "comment", "512")}${rail(1452, "save", "3,104")}${rail(1626, "share", "1,208")}
  <div class="sh1" style="position:absolute;left:36px;top:1512px;font:700 46px Inter">@blake</div>
  <div class="sh1" style="position:absolute;left:36px;top:1580px;width:800px;font:400 40px/54px Inter">Video description line one goes here, then a second line… <b>more</b></div>
  <div class="sh1" style="position:absolute;left:36px;top:1706px;font:400 38px Inter">♫ original sound - blake</div>
  <div style="position:absolute;left:0;top:1790px;width:1080px;height:130px;background:#000"></div>
  ${nav(108, "Home", 1)}${nav(324, "Friends")}${nav(756, "Inbox")}${nav(972, "Profile")}
  <div style="position:absolute;left:${540 - 68}px;top:1808px;width:136px;height:84px;border-radius:24px;background:#fff;box-shadow:-9px 0 0 #25F4EE,9px 0 0 #FE2C55;color:#000;font:700 64px/78px Inter;text-align:center">+</div>
  <div style="position:absolute;left:108px;top:1812px;width:0;height:0"></div>`;
}
function safeGuides() {
  // must-read zone from the brief: x 60..900, y 240..1480; captions end above y 1400
  return `<div class="g" style="left:60px;top:240px;width:840px;height:1240px;border-width:3px"></div>
  <div class="g" style="left:60px;top:1400px;width:840px;height:0;border-top-width:2px;opacity:.7"></div>
  <div class="lab" style="left:66px;top:246px">safe zone x 60–900 · y 240–1480</div>
  <div class="lab" style="left:66px;top:1404px;opacity:.8">captions end above y 1400</div>`;
}

// Blake EP01 · opening v2 "The A inside HATE" · scene engine.
// One deterministic scene: R(t, samples) sets camera, lights, letters, plus, ring and subtitle for time t
// and renders the frame by accumulating jittered samples (anti-aliasing, soft shadows, glossy reflection, lens blur).
// All numbers a director may want to change are in params.js.
import * as THREE from 'three';
import opentype from './vendor/opentype.module.js';
import { toCreasedNormals } from './vendor/BufferGeometryUtils.js';
import { KEYS, TEXT, COLORS, GEO, STATES, LOOK, RENDER } from './params.js';

const { W, H } = RENDER;
const DPR = window.devicePixelRatio || 1;
const PW = Math.round(W * DPR), PH = Math.round(H * DPR);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = true;
renderer.setClearColor(0x000000, 1);

const lin = hex => new THREE.Color(hex);          // sRGB hex -> linear working colour
const scene = new THREE.Scene();
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ------------------------------------------------------------------ font -> solid letters
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const font = opentype.parse(b64(window.FONTS_B64[TEXT.font]));
const CAPH = font.tables.os2.sCapHeight;

function glyphShapes(g) {
  const paths = []; let p = null;
  for (const c of g.path.commands) {
    if (c.type === 'M') { p = new THREE.Path(); p.moveTo(c.x, c.y); paths.push(p); }
    else if (c.type === 'L') p.lineTo(c.x, c.y);
    else if (c.type === 'Q') p.quadraticCurveTo(c.x1, c.y1, c.x, c.y);
    else if (c.type === 'C') p.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
  }
  const areas = paths.map(q => THREE.ShapeUtils.area(q.getPoints(6)));
  let big = 0; areas.forEach((a, i) => { if (Math.abs(a) > Math.abs(areas[big])) big = i; });
  const sgn = Math.sign(areas[big]);
  const shapes = [];
  paths.forEach((q, i) => { if (Math.sign(areas[i]) === sgn) { const s = new THREE.Shape(); s.curves = q.curves; s.currentPoint = q.currentPoint; shapes.push(s); } });
  paths.forEach((q, i) => { if (Math.sign(areas[i]) !== sgn) shapes[0].holes.push(q); });   // the charset has single-body glyphs only
  return shapes;
}

// sort triangles into material groups by a classifier(normal, centroid) -> group index
function regroup(geo, nGroups, classify) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position.array, n = pos.length / 9;
  const buckets = Array.from({ length: nGroups }, () => []);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3(), ce = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    a.fromArray(pos, i * 9); b.fromArray(pos, i * 9 + 3); c.fromArray(pos, i * 9 + 6);
    ce.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    nn.copy(b).sub(a).cross(c.clone().sub(a));
    if (nn.lengthSq() < 1e-18) continue;
    nn.normalize();
    buckets[classify(nn, ce)].push(i);
  }
  const out = new Float32Array(buckets.reduce((s, q) => s + q.length, 0) * 9);
  const res = new THREE.BufferGeometry(); let o = 0;
  buckets.forEach((q, gi) => { res.addGroup(o / 3, q.length * 3, gi); for (const i of q) { out.set(pos.subarray(i * 9, i * 9 + 9), o); o += 9; } });
  res.setAttribute('position', new THREE.BufferAttribute(out, 3));
  return res;
}

function glyphGeometry(g, cap, depth) {
  const s = cap / CAPH, bU = GEO.bevel / s, dU = depth / s;
  const geo = new THREE.ExtrudeGeometry(glyphShapes(g), { depth: dU - 2 * bU, bevelEnabled: true, bevelThickness: bU, bevelSize: bU, bevelOffset: -bU, bevelSegments: 1, curveSegments: 22, steps: 1 });
  geo.translate(0, 0, -(dU - bU));
  geo.scale(s, s, s);
  // groups: 0 front face, 1 front chamfer, 2 sides and back
  const r = regroup(geo, 3, (n) => n.z > 0.999 ? 0 : (n.z > 0.25 ? 1 : 2));
  return toCreasedNormals(r, 0.62);
}

function layoutLine(line) {
  const s = line.cap / CAPH, chars = [...line.text], gs = chars.map(ch => font.charToGlyph(ch));
  let x = 0; const xs = [];
  gs.forEach((g, i) => {
    if (i > 0) x += font.getKerningValue(gs[i - 1], g) + line.track + (TEXT.kern[chars[i - 1] + chars[i]] || 0);
    xs.push(x); x += g.advanceWidth;
  });
  const left = xs[0] + gs[0].getMetrics().xMin;
  return gs.map((g, i) => { const m = g.getMetrics(); return { ch: chars[i], g, x: (xs[i] - left) * s, ink: [(xs[i] + m.xMin - left) * s, (xs[i] + m.xMax - left) * s] }; });
}

const mats = {
  face: new THREE.MeshStandardMaterial({ color: lin(COLORS.face), roughness: 0.58, metalness: 0.0 }),
  bevel: new THREE.MeshStandardMaterial({ color: lin(COLORS.bevel), roughness: 0.30, metalness: 0.55 }),
  side: new THREE.MeshStandardMaterial({ color: lin(COLORS.side), roughness: 0.42, metalness: 0.15 }),
};
const world = new THREE.Group(); scene.add(world);
const lines = {};           // id -> { group, letters:[{mesh, ink, ch}], cfg }
let hero = null;
for (const cfg of TEXT.lines) {
  const group = new THREE.Group();
  group.position.set(cfg.x, GEO.steps[cfg.step], cfg.z);
  const letters = layoutLine(cfg).map((L, i) => {
    const isHero = cfg.id === TEXT.hero.line && i === TEXT.hero.index;
    const m = isHero ? [mats.face.clone(), mats.bevel.clone(), mats.side.clone()] : [mats.face, mats.bevel, mats.side];
    const mesh = new THREE.Mesh(glyphGeometry(L.g, cfg.cap, cfg.depth), m);
    mesh.position.x = L.x; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    group.add(mesh);
    const rec = { mesh, ink: L.ink, ch: L.ch, cfg };
    if (isHero) hero = rec;
    return rec;
  });
  world.add(group);
  lines[cfg.id] = { group, letters, cfg };
}
// the lit A is a dark block with a light panel in front: its sides glow only at the front lip and fade toward the back
hero.mesh.material[2].onBeforeCompile = (sh) => {
  sh.vertexShader = 'varying float vLz;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLz = position.z;');
  sh.fragmentShader = 'varying float vLz;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance *= exp(vLz / ${LOOK.aGlow.sideFall.toFixed(4)});`);
};

// ------------------------------------------------------------------ the plus and the ring: flat vector graphics in the plane of the A's face
const accentHDR = (k) => lin(COLORS.accent).multiplyScalar(k);
const flatMat = new THREE.MeshBasicMaterial({ color: accentHDR(LOOK.aGlow.face), side: THREE.DoubleSide, transparent: true });
const heroGroup = lines[TEXT.hero.line].group, heroCfg = lines[TEXT.hero.line].cfg;
const plusG = font.charToGlyph('+'), pm = plusG.getMetrics();
const sP = heroCfg.cap / CAPH * TEXT.plus.size;
const plusGeo = new THREE.ShapeGeometry(glyphShapes(plusG), 4);
plusGeo.translate(-(pm.xMin + pm.xMax) / 2, -(pm.yMin + pm.yMax) / 2, 0); plusGeo.scale(sP, sP, 1);
const plus = new THREE.Mesh(plusGeo, flatMat); plus.frustumCulled = false;
const plusW = (pm.xMax - pm.xMin) * sP, plusH = (pm.yMax - pm.yMin) * sP;
const plusC = new THREE.Vector3(hero.ink[1] + TEXT.plus.dx + plusW / 2, heroCfg.cap * (1 - TEXT.plus.top) - plusH / 2, 0);
heroGroup.add(plus);
const ringC = new THREE.Vector3((hero.ink[0] + plusC.x + plusW / 2) / 2, heroCfg.cap * 0.5, 0);
let ring = null, ringTurn = -1;
function setRing(turn) {
  if (Math.abs(turn - ringTurn) < 1e-6) return; ringTurn = turn;
  if (ring) { heroGroup.remove(ring); ring.geometry.dispose(); ring = null; }
  if (turn <= 0) return;
  const R = LOOK.ring;
  ring = new THREE.Mesh(new THREE.RingGeometry(R.r - R.w / 2, R.r + R.w / 2, 360, 1, R.start * Math.PI * 2, turn * Math.PI * 2), flatMat);
  ring.frustumCulled = false; heroGroup.add(ring);
}

// ------------------------------------------------------------------ the set: stepped plinth, studio floor, back wall with the light slit
const plinthMat = new THREE.MeshStandardMaterial({ color: lin(COLORS.plinth), roughness: 0.44, metalness: 0.1 });
// a satin surface that also shows the world mirrored in it (the mirrored picture is rendered per sample, see sample())
function mirrorMaterial(color, roughness, cfg) {
  const m = new THREE.MeshStandardMaterial({ color: lin(color), roughness, metalness: 0.1 });
  m.userData.u = { tRefl: { value: null }, uRes: { value: new THREE.Vector2(PW, PH) }, uF0: { value: cfg.f0 }, uReflK: { value: cfg.k } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = 'uniform sampler2D tRefl; uniform vec2 uRes; uniform float uF0; uniform float uReflK;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      `{ vec2 suv = gl_FragCoord.xy / uRes; suv.x = 1.0 - suv.x;
         float cv = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
         float fr = uF0 + (1.0 - uF0) * pow(1.0 - cv, 5.0);
         outgoingLight += texture2D(tRefl, suv).rgb * fr * uReflK; }
       #include <opaque_fragment>`);
  };
  return m;
}
const mirrorMat = mirrorMaterial(COLORS.plinth, 0.40, LOOK.mirror);
const floorMat = mirrorMaterial('#050608', 0.6, LOOK.floor);
const edgeMat = new THREE.MeshStandardMaterial({ color: lin('#2A323D'), roughness: 0.28, metalness: 0.6 });
{
  const [s0, s1, s2] = GEO.steps, e = GEO.edge, P = [
    [GEO.zFront, -GEO.drop], [GEO.zFront, s0 - e], [GEO.zFront - e, s0], [GEO.zR1, s0], [GEO.zR1, s1 - e], [GEO.zR1 - e, s1],
    [GEO.zR2, s1], [GEO.zR2, s2 - e], [GEO.zR2 - e, s2], [GEO.zWall, s2], [GEO.zWall, -GEO.drop]];
  const sh = new THREE.Shape(P.map(p => new THREE.Vector2(-p[0], p[1])));
  let g = new THREE.ExtrudeGeometry(sh, { depth: GEO.halfW * 2, bevelEnabled: false, steps: 1 });
  g.rotateY(Math.PI / 2); g.translate(-GEO.halfW, 0, 0);
  g = regroup(g, 3, (n, c) => (n.y > 0.99 && Math.abs(c.y - s0) < 1e-3) ? 1 : ((Math.abs(n.y) > 0.3 && Math.abs(n.y) < 0.95) ? 2 : 0));
  g.computeVertexNormals();
  const plinth = new THREE.Mesh(g, [plinthMat, mirrorMat, edgeMat]);
  plinth.castShadow = plinth.receiveShadow = true; plinth.frustumCulled = false; world.add(plinth);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GEO.halfW * 2, 30), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -GEO.drop, GEO.zFront + 15 - 0.01); floor.receiveShadow = true; world.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(GEO.halfW * 2, 24), new THREE.MeshStandardMaterial({ color: lin(COLORS.wall), roughness: 0.7, metalness: 0.0 }));
  wall.position.set(0, 12 - GEO.drop, GEO.zWall); wall.receiveShadow = true; world.add(wall);
}
const slitMat = new THREE.MeshBasicMaterial({ color: lin(COLORS.cold) });
const slitMesh = new THREE.Mesh(new THREE.PlaneGeometry(GEO.slit.w, GEO.slit.y1 - GEO.slit.y0), slitMat);
slitMesh.position.set(GEO.slit.x, (GEO.slit.y0 + GEO.slit.y1) / 2, GEO.zWall + 0.02); world.add(slitMesh);
// the wall beside the slit catches its light: a soft wash that fades sideways
const washMat = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color() }, uFall: { value: LOOK.wash.falloff }, uH: { value: GEO.slit.y1 - GEO.slit.y0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vP; uniform vec3 uCol; uniform float uFall, uH; void main(){ float d = abs(vP.x); float e = max(abs(vP.y) - uH * 0.5, 0.0); float r = sqrt(d * d + e * e); gl_FragColor = vec4(uCol * (0.75 * exp(-r / uFall) + 0.25 * exp(-r / (uFall * 4.0))), 1.0); }' });
const washMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, GEO.slit.y1 - GEO.slit.y0 + 8), washMat);
washMesh.position.set(GEO.slit.x, (GEO.slit.y0 + GEO.slit.y1) / 2, GEO.zWall + 0.01); washMesh.frustumCulled = false; world.add(washMesh);

// ------------------------------------------------------------------ lights
const spot = (map, near, far) => {
  const l = new THREE.SpotLight(lin(COLORS.cold), 1, 0, 0.4, 0.8, 2);
  l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.camera.near = near; l.shadow.camera.far = far;
  l.shadow.bias = -0.00012; l.shadow.normalBias = 0.006; l.shadow.radius = 1.2;
  world.add(l); world.add(l.target); return l;
};
const keyL = spot(RENDER.shadow, 5, 30);
const slitL = spot(2048, 2, 26); slitL.angle = 0.42; slitL.penumbra = 1;
const aL = spot(2048, 0.004, 14); aL.color = lin(COLORS.accent); aL.angle = 1.36; aL.penumbra = 1; aL.shadow.normalBias = 0.003;

// a small neutral studio environment for soft reflections and a cold base fill
{
  const env = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.10, 0.125, 0.17), side: THREE.BackSide })); env.add(dome);
  const panel = (w, h, pos, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(COLORS.cold).multiplyScalar(k), side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(0, 0, 0); env.add(m); };
  panel(14, 9, new THREE.Vector3(-6, 16, 8), 5.5);       // big overhead soft box, front-left
  panel(1.2, 16, new THREE.Vector3(1, 6, -20), 7);       // the slit, far behind
  panel(3, 14, new THREE.Vector3(22, 3, 4), 0.9);        // a faint side strip so the right sides are not dead
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture; pm.dispose();
}

// ------------------------------------------------------------------ deterministic sample sequences
const frac = x => x - Math.floor(x);
const R2 = (i, k) => [frac(0.5 + (i + 1) * 0.7548776662466927 + k * 0.381966), frac(0.5 + (i + 1) * 0.5698402909980532 + k * 0.618034)];
function disc(u) { const r = Math.sqrt(u[0]), a = u[1] * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// surface sampler of the A (front face and side walls), so its glow is a real area light
function triSampler(mesh, groupIdx, keep) {
  const pos = mesh.geometry.attributes.position.array, grp = mesh.geometry.groups[groupIdx], tris = []; let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let v = grp.start; v < grp.start + grp.count; v += 3) {
    a.fromArray(pos, v * 3); b.fromArray(pos, v * 3 + 3); c.fromArray(pos, v * 3 + 6);
    n.copy(b).sub(a).cross(c.clone().sub(a)); const area = n.length() / 2; if (area < 1e-10) continue; n.normalize();
    if (keep && !keep(n, a, b, c)) continue;
    total += area; tris.push({ a: a.clone(), b: b.clone(), c: c.clone(), n: n.clone(), cum: total });
  }
  return (u, v, w) => {
    const x = u * total; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m].cum < x) lo = m + 1; else hi = m; }
    const T = tris[lo], s = Math.sqrt(v), p = new THREE.Vector3().addScaledVector(T.a, 1 - s).addScaledVector(T.b, s * (1 - w)).addScaledVector(T.c, s * w);
    return { p, n: T.n };
  };
}
const sampleFace = triSampler(hero.mesh, 0);
const sampleSide = triSampler(hero.mesh, 2, (n) => Math.abs(n.z) < 0.1);
const fillL = new THREE.SpotLight(lin(COLORS.cold), 0, 0, 0.5, 1, 2); world.add(fillL); world.add(fillL.target);

// ------------------------------------------------------------------ state at time t
const smooth = u => u * u * (3 - 2 * u);
function mix(a, b, u) {
  if (typeof a === 'number') return a + (b - a) * u;
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], u));
  const o = {}; for (const k in a) o[k] = mix(a[k], b[k], u); return o;
}
function stateAt(t) {
  const [, t1] = KEYS[0], [, t2] = KEYS[1];
  const u = smooth(Math.min(1, Math.max(0, (t - t1) / (t2 - t1))));
  return mix(STATES.k1, STATES.k2, u);
}

const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 80);
const vcam = new THREE.PerspectiveCamera(); vcam.matrixAutoUpdate = false; vcam.matrixWorldAutoUpdate = false;
const DEG = Math.PI / 180;
const orbit = (target, az, el, dist) => V3(target).add(new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG)).multiplyScalar(dist));

function setCamera(S, aa, lens) {
  const c = S.cam;
  camera.fov = c.fov; camera.aspect = W / H; camera.updateProjectionMatrix();
  camera.position.copy(orbit(c.target, c.az, c.el, c.dist)); camera.up.set(0, 1, 0); camera.lookAt(V3(c.target));
  camera.updateMatrixWorld(true);
  const e = camera.projectionMatrix.elements, lx = lens[0] * c.aperture, ly = lens[1] * c.aperture;
  if (lx || ly) {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, lx).addScaledVector(up, ly); camera.updateMatrixWorld(true);
  }
  e[8] += -c.shift[0] - aa[0] * 2 / W - e[0] * lx / c.focus;
  e[9] += -c.shift[1] - aa[1] * 2 / H - e[5] * ly / c.focus;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function applyState(S) {
  // letters
  const g = S.a.glow, G = LOOK.aGlow;
  hero.mesh.position.z = S.a.slide * LOOK.slide * hero.cfg.depth;
  const [mf, mb, ms] = hero.mesh.material;
  mf.color.copy(lin(COLORS.face)).lerp(lin('#2A1A16'), g); mf.emissive.copy(lin(COLORS.accent)); mf.emissiveIntensity = g * G.face;
  mb.color.copy(lin(COLORS.bevel)).lerp(lin('#2A1A16'), g); mb.emissive.copy(lin('#FF5A2C')); mb.emissiveIntensity = g * G.bevel;
  ms.emissive.copy(lin(COLORS.accent)); ms.emissiveIntensity = g * G.side;
  // plus and ring sit in the plane of the A's face
  const zf = hero.mesh.position.z;
  plus.visible = S.plus > 0.001; plus.position.copy(plusC).setZ(zf + 0.004); plus.scale.setScalar(0.6 + 0.4 * smooth(Math.min(1, S.plus)));
  flatMat.opacity = Math.min(1, S.plus * 1.5);
  setRing(S.ring * LOOK.ring.turn); if (ring) ring.position.copy(ringC).setZ(zf + 0.008);
  // lights
  slitMat.color.copy(lin(COLORS.cold)).multiplyScalar(S.slit.emit);
  washMat.uniforms.uCol.value.copy(lin(COLORS.cold)).multiplyScalar(S.slit.emit * LOOK.wash.k);
  fillL.angle = S.fill.angle * DEG;
  scene.environmentIntensity = S.env;
  keyL.angle = S.key.angle * DEG; keyL.penumbra = S.key.penumbra;
  aL.visible = g > 0.001;
  // subtitle (vector text in the page, above the canvas)
  const sub = document.getElementById('sub');
  sub.style.opacity = Math.min(1, S.sub * 1.5);
  const spoken = S.sub * TEXT.subtitle.words.length;
  [...sub.children].forEach((w, i) => { w.style.opacity = i < spoken - 1e-6 || S.sub >= 1 ? 1 : 0.4; });
  world.updateMatrixWorld(true);
}

// ------------------------------------------------------------------ render targets and passes
const rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, type: THREE.HalfFloatType };
const rtSample = new THREE.WebGLRenderTarget(PW, PH, rtOpts);
const rtMirror = new THREE.WebGLRenderTarget(PW, PH, rtOpts), rtMirror2 = new THREE.WebGLRenderTarget(PW, PH, rtOpts);
const accOpts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, type: THREE.FloatType };
let rtA = new THREE.WebGLRenderTarget(PW, PH, accOpts), rtB = new THREE.WebGLRenderTarget(PW, PH, accOpts);
const fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); fsQuad.frustumCulled = false; fsScene.add(fsQuad);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const accMat = new THREE.ShaderMaterial({ uniforms: { tPrev: { value: null }, tNew: { value: null }, k: { value: 1 }, first: { value: 1 } }, vertexShader: VS, depthTest: false, depthWrite: false,
  fragmentShader: 'varying vec2 vUv; uniform sampler2D tPrev, tNew; uniform float k, first; void main(){ vec3 a = first > 0.5 ? vec3(0.0) : texture2D(tPrev, vUv).rgb; gl_FragColor = vec4(a + min(texture2D(tNew, vUv).rgb, vec3(64.0)) * k, 1.0); }' });
const outMat = new THREE.ShaderMaterial({ uniforms: { tAcc: { value: null }, uExp: { value: LOOK.exposure }, uVig: { value: LOOK.vignette }, uLift: { value: lin(COLORS.lift) }, uGrain: { value: LOOK.grain } }, vertexShader: VS, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tAcc; uniform float uExp, uVig, uGrain; uniform vec3 uLift;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec3 c = texture2D(tAcc, vUv).rgb * uExp;
      vec2 q = (vUv - vec2(0.46, 0.60)) * vec2(1.0, 16.0 / 9.0 * 0.62);
      c *= 1.0 - uVig * smoothstep(0.30, 1.05, length(q));
      float pk = max(c.r, max(c.g, c.b));
      float m = pk <= 0.8 ? pk : 0.8 + 0.2 * (1.0 - exp(-(pk - 0.8) / 0.2));      // linear up to 0.8, soft shoulder, hue kept
      if (pk > 1e-6) c *= m / pk;
      c += uLift * (1.0 - m);
      vec3 o = enc(clamp(c, 0.0, 1.0));
      float n = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 17.31) - 1.0;      // triangular noise
      gl_FragColor = vec4(o + n * uGrain / 255.0, 1.0);
    }` });

const mirrorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(GEO.steps[0] + 0.0015)), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), GEO.drop - 0.0015);
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);

function sample(S, i, n, rnd) {
  // jitters: pixel, lens, key light, slit light, mirror roughness
  const aa = R2(i, 0).map(v => v - 0.5), lens = disc(R2((i * 7) % n, 1)), kd = disc(R2((i * 11) % n, 2)), sd = R2((i * 13) % n, 3), md = disc(R2((i * 5) % n, 4));
  setCamera(S, aa, lens);
  // key: a disc light of radius S.key.radius
  const kt = V3(GEO.lightTarget), kp = orbit(GEO.lightTarget, S.key.az, S.key.el, S.key.dist);
  const dir = kt.clone().sub(kp).normalize(), ku = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), kv = dir.clone().cross(ku);
  keyL.position.copy(kp).addScaledVector(ku, kd[0] * S.key.radius).addScaledVector(kv, kd[1] * S.key.radius); keyL.target.position.copy(kt);
  keyL.intensity = S.key.E * S.key.dist * S.key.dist;
  fillL.position.copy(orbit([0, 1.3, 0], S.fill.az, S.fill.el, 12)); fillL.target.position.copy(hero.mesh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.35, 0.45, 0))); fillL.intensity = S.fill.E * 144;
  // slit: a tall strip light in the back wall
  slitL.position.set(GEO.slit.x + (sd[0] - 0.5) * GEO.slit.w, GEO.slit.y0 + sd[1] * (GEO.slit.y1 - GEO.slit.y0), GEO.zWall + 0.05); slitL.target.position.set(0, 1.5, 0);
  slitL.intensity = S.slit.E * 80;
  // the lit A: one point of its surface per sample
  if (aL.visible) {
    const q = 0.72, onFace = rnd() < q; let s = (onFace ? sampleFace : sampleSide)(rnd(), rnd(), rnd());
    if (!onFace) s.p.z = -rnd() * LOOK.slide * hero.cfg.depth;
    const p = s.p.clone().applyMatrix4(hero.mesh.matrixWorld), nrm = s.n.clone().transformDirection(hero.mesh.matrixWorld);
    aL.position.copy(p).addScaledVector(nrm, 0.006); aL.target.position.copy(p).add(nrm);
    aL.intensity = S.a.glow * (onFace ? LOOK.aGlow.lightFace / q : LOOK.aGlow.lightSide / (1 - q));
  }
  world.updateMatrixWorld(true);
  renderer.shadowMap.needsUpdate = true;

  // 1. the world mirrored in the near tread and in the studio floor; a small random shear per sample makes the reflection glossy, sharp at contact
  mirrorMat.visible = floorMat.visible = false;
  const mirrorPass = (y0, rough, plane, rt) => {
    const a = md[0] * rough, b = md[1] * rough;
    const M = new THREE.Matrix4().set(1, -a, 0, a * y0, 0, -1, 0, 2 * y0, 0, -b, 1, b * y0, 0, 0, 0, 1);
    vcam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, M); vcam.matrixWorld.copy(vcam.matrixWorldInverse).invert();
    vcam.projectionMatrix.multiplyMatrices(FLIP, camera.projectionMatrix); vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
    renderer.clippingPlanes = [plane]; renderer.setRenderTarget(rt); renderer.render(scene, vcam);
  };
  mirrorPass(GEO.steps[0], LOOK.mirror.rough, mirrorPlane, rtMirror);
  mirrorPass(-GEO.drop, LOOK.floor.rough, floorPlane, rtMirror2);
  // 2. the frame
  mirrorMat.visible = floorMat.visible = true; renderer.clippingPlanes = [];
  mirrorMat.userData.u.tRefl.value = rtMirror.texture; floorMat.userData.u.tRefl.value = rtMirror2.texture;
  renderer.setRenderTarget(rtSample); renderer.render(scene, camera);
  // 3. accumulate
  accMat.uniforms.tPrev.value = rtA.texture; accMat.uniforms.tNew.value = rtSample.texture; accMat.uniforms.k.value = 1 / n; accMat.uniforms.first.value = i === 0 ? 1 : 0;
  fsQuad.material = accMat; renderer.setRenderTarget(rtB); renderer.render(fsScene, fsCam);
  [rtA, rtB] = [rtB, rtA];
}

function present() {
  outMat.uniforms.tAcc.value = rtA.texture; fsQuad.material = outMat;
  renderer.setRenderTarget(null); renderer.render(fsScene, fsCam);
}

// R(t): the whole picture as a function of time
window.R = async function (t, samples) {
  const n = samples || RENDER.samples, S = stateAt(t), rnd = mulberry(20261206);
  applyState(S);
  for (let i = 0; i < n; i++) { sample(S, i, n, rnd); if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
  present();
  renderer.getContext().finish();
  window.T = t;
  return true;
};

// screen boxes of the main objects at time t (px in the 1080x1920 frame), for composition checks without rendering
window.PROJECT = function (t) {
  const S = stateAt(t); applyState(S); setCamera(S, [0, 0], [0, 0]);
  const box = (o) => { const b = new THREE.Box3().setFromObject(o), r = [1e9, 1e9, -1e9, -1e9];
    for (let k = 0; k < 8; k++) { const v = new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
    return r.map(Math.round); };
  const face = (o) => { const b = new THREE.Box3().setFromObject(o), r = [1e9, 1e9, -1e9, -1e9];
    for (let k = 0; k < 4; k++) { const v = new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, b.max.z).project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
    return r.map(Math.round); };
  const out = { cam: camera.position.toArray().map(v => +v.toFixed(2)) };
  for (const id in lines) { out[id] = face(lines[id].group); out[id + '_all'] = box(lines[id].group); }
  out.A = face(hero.mesh); out.plus = box(plus); out.slit = box(slitMesh);
  const pt = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)]; };
  out.frontEdge = pt(0, GEO.steps[0], GEO.zFront); out.riser1 = [pt(0, GEO.steps[0], GEO.zR1), pt(0, GEO.steps[1], GEO.zR1)]; out.riser2top = pt(0, GEO.steps[2], GEO.zR2);
  return out;
};

window.KEYS = KEYS;
// subtitle text
{
  const sub = document.getElementById('sub'), c = TEXT.subtitle;
  sub.style.cssText += `left:${c.x}px;top:${c.y}px;font-size:${c.size}px;font-weight:${c.weight};color:${c.color};`;
  sub.innerHTML = c.words.map(w => `<span>${w}</span>`).join(' ');
}
await document.fonts.ready;
const q = new URLSearchParams(location.search);
if (q.has('t')) await window.R(parseFloat(q.get('t')), q.has('n') ? parseInt(q.get('n')) : 0);
window.READY = true;

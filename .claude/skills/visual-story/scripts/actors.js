// 3D cast: one skeleton for every character. An action sets where the hands, feet, hips and head should be,
// inverse kinematics bends the elbows and knees to get there, and actions blend into each other.
import * as T from './three.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, w) => a + (b - a) * w;
const {sin, cos, PI, abs, max} = Math;

// ---------------------------------------------------------------- looks
export const LOOKS = {
  clay: {wall: '#f6c9a8', floor: '#eeb48d', accent: '#7fb7a3', wood: '#b9764a', grass: '#a9cf8a', sky: '#bfe3ee', rough: .95, sun: 2.5, fill: 1.5, bump: true, soft: 1.35},
  toon: {wall: '#ffe08a', floor: '#ffc65c', accent: '#4aa3df', wood: '#c97b45', grass: '#8fd16a', sky: '#9fdcff', toon: true, sun: 2.6, fill: 1.7},
  cartoon: {wall: '#ffd9a0', floor: '#f2b872', accent: '#4fb0a5', wood: '#b8703f', grass: '#8ccf6b', sky: '#a9dff5', toon: true, two: true, sun: 0, fill: 0},
  toy: {wall: '#b9d3ff', floor: '#93b8f5', accent: '#ff7d92', wood: '#ffb45e', grass: '#7edb9a', sky: '#c4e6ff', rough: .22, env: .55, sun: 2.0, fill: 1.0},
  paper: {wall: '#e9dfcb', floor: '#d9c7a5', accent: '#cf6a4c', wood: '#a5764e', grass: '#9db87a', sky: '#cfe0dc', rough: 1, flat: true, sun: 2.7, fill: 1.3},
  popup: {wall: '#f6ead2', floor: '#eadbb8', accent: '#cf6a4c', wood: '#a5764e', grass: '#a9cc7e', sky: '#cfe0dc', rough: 1, bump: true, sun: 0, fill: 0}, // drawn by book.js
  night: {wall: '#4a56a6', floor: '#3a4488', accent: '#f2a65a', wood: '#6b4a78', grass: '#33597a', sky: '#1f2659', rough: .75, sun: 1.9, fill: 1.5, sunColor: '#a9b8ff', lamp: true},
};
// "night": true on a scene re-colours its set for the evening, whatever the look.
const NIGHT = {wall: '#4a4690', floor: '#37346f', sky: '#252a63', grass: '#2f5f66', lamp: true};
let look, mats, ramp;
export const useLook = name => { look = LOOKS[name]; mats = {}; };
function mat(color) {
  const k = color; if (mats[k]) return mats[k];
  let m;
  if (look.two) m = new T.MeshBasicMaterial({color});
  else if (look.toon) m = new T.MeshToonMaterial({color, gradientMap: ramp});
  else m = new T.MeshStandardMaterial({color, roughness: look.rough, flatShading: !!look.flat});
  if (look.bump) m.bumpMap = thumbprints(), m.bumpScale = 1.6;
  return mats[k] = m;
}
let bumpTex;
function thumbprints() { // soft uneven surface so clay does not look like plastic
  if (bumpTex) return bumpTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); let r = 7;
  const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) {
    const x = rnd() * 256, y = rnd() * 256, s = 10 + rnd() * 26, v = rnd() > .5 ? 255 : 0;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      q.addColorStop(0, `rgba(${v},${v},${v},.16)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x + dx - s, y + dy - s, 2 * s, 2 * s);
    }
  }
  bumpTex = new T.CanvasTexture(c); bumpTex.wrapS = bumpTex.wrapT = T.RepeatWrapping; return bumpTex;
}
const inkMat = () => mats.ink ||= Object.assign(new T.MeshBasicMaterial({color: '#3b2a2a', side: T.BackSide}), {
  onBeforeCompile: s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed,1.);
    mvPosition.xyz += normalize(normalMatrix*normal)*.016; gl_Position = projectionMatrix*mvPosition;`); }});

function mesh(geo, color, parent, {pos, scale, rot, line = true, shadow = true} = {}) {
  const m = new T.Mesh(geo, typeof color === 'string' ? mat(color) : color);
  if (pos) m.position.set(...pos); if (scale) m.scale.set(...[scale].flat().length === 1 ? [scale, scale, scale] : scale); if (rot) m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m);
  if (look.toon && line) { const o = new T.Mesh(geo, inkMat()); m.add(o); }
  return m;
}
const seg = () => look.flat ? [9, 7] : [40, 28];
const ball = (r = 1) => new T.SphereGeometry(r, ...seg());
const rbox = (w, h, d, r = .05) => look.flat ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (a, b, h, n = look.flat ? 9 : 40) => new T.CylinderGeometry(a, b, h, n);
const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const gloss = c => mats['g' + c] ||= look.toon ? new T.MeshBasicMaterial({color: c}) : new T.MeshStandardMaterial({color: c, roughness: .15});
const glow = c => mats['w' + c] ||= new T.MeshBasicMaterial({color: c});
const darker = (c, k = .8) => '#' + new T.Color(c).multiplyScalar(k).getHexString();

// ---------------------------------------------------------------- props
export const PROPS = {
  stool(g, p) { mesh(cyl(.33, .33, .09), p.color || look.wood, g, {pos: [0, .33, 0]}); for (const a of [45, 135, 225, 315]) mesh(cyl(.035, .045, .3), darker(p.color || look.wood), g, {pos: [.22 * cos(a * PI / 180), .15, .22 * sin(a * PI / 180)]}); },
  chair(g, p) { const c = p.color || look.wood; mesh(rbox(.7, .09, .6), c, g, {pos: [0, .33, 0]}); mesh(rbox(.7, .62, .08), c, g, {pos: [0, .82, -.3]}); for (const x of [-.29, .29]) for (const z of [-.25, .25]) mesh(rbox(.07, .3, .07), darker(c), g, {pos: [x, .15, z]}); for (const x of [-.25, .25]) mesh(rbox(.07, .25, .06), darker(c), g, {pos: [x, .46, -.3]}); },
  sofa(g, p) { const c = p.color || look.accent; mesh(rbox(2, .36, .8, .12), c, g, {pos: [0, .2, 0]}); mesh(rbox(2, .85, .28, .12), c, g, {pos: [0, .55, -.42]}); for (const x of [-1, 1]) mesh(rbox(.26, .62, .86, .12), darker(c, .9), g, {pos: [x, .32, 0]}); },
  table(g, p) { const w = p.w || 1.1, c = p.color || look.wood; mesh(rbox(w, .08, .62, .04), c, g, {pos: [0, .62, 0]}); for (const x of [-1, 1]) for (const z of [-.23, .23]) mesh(cyl(.04, .03, .6), darker(c), g, {pos: [x * (w / 2 - .09), .3, z]}); },
  bowl(g, p) { bowl(g, p.color || look.accent, p.food || '#fff6e6'); },
  plate(g, p) { mesh(cyl(.24, .16, .04), p.color || '#ffffff', g, {pos: [0, .02, 0]}); mesh(ball(), p.food || '#e9a04f', g, {pos: [0, .06, 0], scale: [.13, .06, .13]}); },
  cup(g, p) { cup(g, p.color || look.accent); },
  bed(g, p) { const c = p.color || look.wood; mesh(rbox(2.3, .3, 1, .06), c, g, {pos: [0, .2, 0]}); mesh(rbox(2.2, .16, .95, .08), '#fff7ee', g, {pos: [0, .42, 0]}); mesh(rbox(.12, .95, 1.05, .06), c, g, {pos: [-1.15, .5, 0]}); mesh(rbox(.5, .18, .7, .09), '#ffffff', g, {pos: [-.8, .56, 0]}); mesh(rbox(1.35, .2, 1, .1), look.accent, g, {pos: [.42, .46, 0]}); },
  plant(g, p) { mesh(cyl(.2, .14, .32), p.color || look.accent, g, {pos: [0, .16, 0]}); mesh(cyl(.17, .17, .02), '#6b4632', g, {pos: [0, .325, 0]}); g.leaves = [0, 1, 2, 3, 4].map(i => { const s = group(g, 0, .3, 0); s.rotation.y = i * 1.26; const l = mesh(ball(), i % 2 ? '#5fae63' : '#7cc46d', s, {pos: [.16, .3, 0], scale: [.09, .3, .035], rot: [0, 0, -.5]}); return l; }); },
  tree(g) { mesh(cyl(.09, .13, .9), look.wood, g, {pos: [0, .45, 0]}); for (const [x, y, z, s] of [[0, 1.35, 0, .55], [-.35, 1.1, .1, .38], [.36, 1.12, 0, .4]]) mesh(ball(), '#6fbd6a', g, {pos: [x, y, z], scale: s}); },
  clock(g, p) { mesh(cyl(.36, .36, .08), p.color || look.accent, g, {rot: [PI / 2, 0, 0]}); mesh(cyl(.29, .29, .03), '#fffaf0', g, {pos: [0, 0, .04], rot: [PI / 2, 0, 0], line: false}); g.hands = [[.2, .03], [.13, .04]].map(([l, w]) => { const h = group(g, 0, 0, .07); mesh(rbox(w, l, .02, .01), '#3a3340', h, {pos: [0, l / 2, 0], line: false}); return h; }); },
  window(g) { mesh(rbox(1.15, 1.3, .1, .05), '#fffaf0', g); for (const x of [-.26, .26]) for (const y of [-.3, .3]) mesh(rbox(.46, .54, .04, .02), look.lamp ? glow('#5a6bc0') : glow('#bfe8f7'), g, {pos: [x, y, .05], line: false, shadow: false}); },
  picture(g, p) { mesh(rbox(.62, .5, .06, .03), look.wood, g); mesh(rbox(.5, .38, .03, .02), p.color || '#fff4dc', g, {pos: [0, 0, .03], line: false}); mesh(ball(), look.accent, g, {pos: [-.08, -.03, .05], scale: [.09, .09, .02], line: false}); },
  lamp(g) { mesh(cyl(.17, .2, .05), look.wood, g, {pos: [0, .03, 0]}); mesh(cyl(.025, .025, 1.3), look.wood, g, {pos: [0, .68, 0]}); mesh(cyl(.17, .3, .34), look.lamp ? glow('#ffd98f') : '#fff0c9', g, {pos: [0, 1.42, 0], shadow: false}); },
  shelf(g) { mesh(rbox(1.1, .07, .26, .03), look.wood, g); ['#e2725b', '#f2c14e', '#5fa8a0', '#8b7fc7'].forEach((c, i) => mesh(rbox(.11, .32 + .05 * (i % 2), .2, .02), c, g, {pos: [-.38 + i * .13, .2 + .025 * (i % 2), 0]})); mesh(cyl(.09, .07, .16), look.accent, g, {pos: [.32, .12, 0]}); },
  phone(g) { mesh(rbox(.22, .38, .03, .03), '#2d2f3a', g); mesh(rbox(.18, .32, .01, .02), glow('#8fd3ff'), g, {pos: [0, 0, .016], line: false}); },
  laptop(g) { mesh(rbox(.62, .03, .4, .02), '#d5d8de', g, {pos: [0, .015, 0]}); const s = group(g, 0, .03, .2); s.rotation.x = .25; mesh(rbox(.62, .42, .03, .02), '#d5d8de', s, {pos: [0, .21, 0]}); },
  book(g, p) { mesh(rbox(.42, .06, .3, .02), p.color || look.accent, g, {pos: [0, .03, 0]}); mesh(rbox(.38, .04, .28, .01), '#fffaf0', g, {pos: [.015, .035, .015], line: false}); },
  box(g, p) { mesh(rbox(p.w || .5, p.h || .5, p.d || .5, .05), p.color || look.accent, g, {pos: [0, (p.h || .5) / 2, 0]}); },
  // Ceremony and desk things. "at" is when a flame starts or papers begin to arrive.
  candle(g, p) { mesh(cyl(.13, .15, .04), look.wood, g, {pos: [0, .02, 0]}); mesh(cyl(.065, .07, .24), p.color || '#fff3dc', g, {pos: [0, .16, 0]}); const f = flame(g, .3, .55); g.tick = (u, t) => f(u >= (p.at ?? -1) && u < (p.until ?? 1e9) ? ease((u - (p.at ?? -1)) / .3) : 0, t); },
  firebowl(g, p) { bowl(g, p.color || '#7d6a78', '#4a3b46'); g.food.scale.y = .03; g.food = null; const f = flame(g, .15, 1.15); g.tick = (u, t) => f(ease((u - (p.at ?? 0)) / .5) * ease(((p.until ?? 1e9) - u) / .6), t); },
  jar(g, p) {
    const n = p.count ?? 13, slips = [...Array(n)].map((_, i) => mesh(rbox(.1, .055, .05, .01), ['#fff8ea', '#ffe1e6', '#fff1b8'][i % 3], g, {pos: [.075 * cos(i * 2.4), .06 + .028 * Math.floor(i / 1.5), .075 * sin(i * 2.4)], rot: [0, i, .3 * sin(i * 5)]}));
    const glass = new T.MeshBasicMaterial({color: '#dff4ff', transparent: true, opacity: .28, depthWrite: false}); mesh(cyl(.17, .16, .38), glass, g, {pos: [0, .19, 0], line: false, shadow: false});
    for (const y of [.005, .38]) mesh(new T.TorusGeometry(.17, .012, 8, 40), '#8fb9cc', g, {pos: [0, y, 0], rot: [PI / 2, 0, 0], line: false});
    for (const x of [-.168, .168]) mesh(cyl(.009, .009, .38), '#8fb9cc', g, {pos: [x, .19, 0], line: false});
    g.tick = u => slips.forEach((m, i) => { m.visible = p.at == null || u > p.at + i / n * (p.for || 2); });
  },
  slips(g, p) { const n = p.count ?? 13, ms = [...Array(n)].map((_, i) => { const m = mesh(rbox(.15, .012, .11, .005), ['#fff8ea', '#ffe1e6', '#fff1b8'][i % 3], g, {pos: [((i % 5) - 2) * .18 + (i > 9 ? .18 : 0), .01, (Math.floor(i / 5) - 1) * .15], rot: [0, .25 * sin(i * 3), 0]}); return m; }); g.tick = u => ms.forEach((m, i) => { const w = p.at == null ? 1 : ease((u - p.at - i / n * (p.for || 2)) / .25); m.visible = w > .02; m.scale.setScalar(max(.02, w)); }); },
  paper(g, p) { mesh(rbox(.34, .012, .26, .005), p.color || '#fffaf0', g, {pos: [0, .01, 0]}); for (const z of [-.06, 0, .06]) mesh(rbox(.24, .004, .012, .002), '#9aa0b8', g, {pos: [0, .02, z], line: false}); },
  pen(g, p) { mesh(cyl(.018, .018, .28), p.color || '#e2574c', g, {pos: [0, .02, 0], rot: [0, 0, PI / 2]}); },
  notebook(g, p) { mesh(rbox(.44, .05, .32, .02), p.color || '#8b6fc0', g, {pos: [0, .025, 0]}); mesh(rbox(.05, .056, .325, .01), '#ffd76b', g, {pos: [-.14, .027, 0], line: false}); },
  moon(g) { mesh(ball(.34), glow('#fff0b8'), g); for (const [x, y, k] of [[-.1, .08, .06], [.12, -.06, .08], [.02, .17, .04]]) mesh(ball(k), glow('#f1dc93'), g, {pos: [x, y, .3], scale: [1, 1, .3], line: false}); },
  stars(g) { const st = [[-1.2, .3], [-.7, .75], [-.2, .2], [.35, .7], [.9, .15], [1.3, .6], [-1.35, .9], [.1, 1.05]].map(([x, y], i) => mesh(new T.OctahedronGeometry(.045 + .02 * (i % 3)), glow('#fff3c4'), g, {pos: [x, y, 0], line: false, shadow: false})); g.tick = (u, t) => st.forEach((m, i) => m.scale.setScalar(.75 + .35 * sin(t * 2.3 + i * 1.7))); },
  ball(g, p) { mesh(ball(p.r || .2), p.color || look.accent, g, {pos: [0, p.r || .2, 0]}); },
};
function flame(parent, y, k) { // returns a function that sets its size, 0..1, and flickers
  const g = group(parent, 0, y, 0), drop = new T.LatheGeometry([[0, 0], [.07, .03], [.1, .1], [.075, .2], [.03, .3], [0, .38]].map(p => new T.Vector2(...p)), 28), side = {side: T.DoubleSide};
  const out = mesh(drop, Object.assign(new T.MeshBasicMaterial({color: '#ff8a3c'}), side), g, {line: false, shadow: false}), mid = mesh(drop, Object.assign(new T.MeshBasicMaterial({color: '#ffd45e'}), side), g, {pos: [0, .01, .05], scale: [.62, .66, .62], line: false, shadow: false});
  return (w, t) => { g.visible = w > .02; const f = 1 + .13 * sin(t * 17) + .09 * sin(t * 29 + 1); g.scale.set(k * w, k * w * f, k * w); out.rotation.z = .09 * sin(t * 9); mid.rotation.z = -.1 * sin(t * 12); };
}
function bowl(g, color, food) {
  const pts = [[0, 0], [.1, 0], [.12, .02], [.2, .1], [.235, .17], [.215, .17], [.18, .1], [.1, .04], [0, .035]].map(p => new T.Vector2(...p));
  mesh(new T.LatheGeometry(pts, look.flat ? 9 : 40), color, g, {line: false}); if (look.toon) mesh(cyl(.235, .1, .17), inkMat(), g, {pos: [0, .085, 0], scale: [1.07, 1.05, 1.07], line: false});
  const f = g.food = mesh(ball(), food, g, {pos: [0, .13, 0], scale: [.2, .1, .2], line: false}); return f;
}
function cup(g, color) { mesh(cyl(.09, .07, .18), color, g, {pos: [0, .09, 0]}); mesh(cyl(.075, .075, .01), '#6d4330', g, {pos: [0, .18, 0], line: false}); mesh(new T.TorusGeometry(.05, .016, 10, 24), color, g, {pos: [.1, .09, 0], line: false}); }

// ---------------------------------------------------------------- characters
const KINDS = {
  cat: {color: '#f3a24f', ears: 'point', muzzle: true, tail: 'long', stripes: true},
  dog: {color: '#d9a066', ears: 'flop', muzzle: true, tail: 'short'},
  rabbit: {color: '#fbf3ee', ears: 'tall', muzzle: true, tail: 'puff'},
  bear: {color: '#a9714b', ears: 'round', muzzle: true, tail: 'puff'},
  girl: {color: '#ffd2b0', person: true, hair: '#4a2f2a', hairstyle: 'long', shirt: '#f27f8d', pants: '#5c6fb0'},
  boy: {color: '#f6c39c', person: true, hair: '#2f2a33', hairstyle: 'short', shirt: '#4fa3a5', pants: '#4a4f6e'},
};
export const KIND_NAMES = Object.keys(KINDS);
const UA = .31, FA = .3, TH = .33, SH = .33; // limb lengths

function limb(parent, r1, r2, r3, l1, l2, cUp, cLow) {
  const part = (a, b, l, c) => { const g = group(parent); mesh(cyl(b, a, l), c, g, {pos: [0, l / 2, 0]}); mesh(ball(b), c, g, {pos: [0, l, 0]}); return g; };
  const up = part(r1, r2, l1, cUp), low = part(r2, r3, l2, cLow);
  const a = V(), y = V(0, 1, 0);
  return (from, to, pole) => { // two-bone IK: elbow goes towards the pole
    const d = V().subVectors(to, from), L = clamp(d.length(), .05, l1 + l2 - .004); d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(max(0, l1 * l1 - x * x));
    a.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const elbow = V().copy(from).addScaledVector(d, x).addScaledVector(a, h), end = V().copy(from).addScaledVector(d, L);
    up.position.copy(from); up.quaternion.setFromUnitVectors(y, V().subVectors(elbow, from).normalize());
    low.position.copy(elbow); low.quaternion.setFromUnitVectors(y, V().subVectors(end, elbow).normalize());
    return {end, q: low.quaternion};
  };
}

export class Actor {
  constructor(scene, spec, place, acts, seed) {
    const k = {...KINDS[spec.kind], ...spec}; this.k = k; this.seed = seed; this.place = place; this.acts = acts;
    const fur = k.color, shirt = k.shirt || fur, pants = k.pants || fur, light = k.person ? fur : '#fff6ea';
    this.root = group(scene); const hips = this.hips = group(this.root);
    mesh(ball(), k.pants || shirt, hips, {pos: [0, .1, 0], scale: [.33, .27, .29]});
    const chest = this.chest = group(hips, 0, .2, 0);
    mesh(ball(), shirt, chest, {pos: [0, .1, 0], scale: [.335, .36, .29]});
    if (!k.shirt && !k.person) mesh(ball(), light, chest, {pos: [0, .06, .06], scale: [.24, .29, .25], line: false});
    if (k.scarf) { mesh(new T.TorusGeometry(.2, .07, 16, 40), k.scarf, chest, {pos: [0, .4, .01], rot: [PI / 2, 0, 0], scale: [1.05, 1, 1]}); mesh(rbox(.12, .28, .06, .03), k.scarf, chest, {pos: [.12, .24, .29], rot: [-.12, 0, .12]}); }
    const head = this.head = group(chest, 0, .4, .02), R = this.R = [.5, .44, .45]; this.hc = .36;
    const on = (th, ph, out = 1) => [R[0] * sin(th) * cos(ph) * out, this.hc + R[1] * sin(ph) * out, R[2] * cos(th) * cos(ph) * out];
    mesh(ball(), fur, head, {pos: [0, this.hc, 0], scale: R});
    // face
    this.eyes = [-1, 1].map(s => {
      const e = group(head, ...on(s * .42, -.02, .985)); e.rotation.y = s * .42;
      const b = group(e); mesh(ball(), gloss('#2b2230'), b, {scale: [.062, .082, .03], line: false, shadow: false}); mesh(ball(), glow('#ffffff'), b, {pos: [.02, .03, .026], scale: .02, line: false, shadow: false});
      const arc = mesh(new T.TorusGeometry(.055, .014, 8, 20, PI), gloss('#2b2230'), e, {pos: [0, -.02, .012], line: false, shadow: false});
      return {e, b, arc};
    });
    this.brows = [-1, 1].map(s => { const b = group(head, ...on(s * .42, .32, .995)); b.rotation.y = s * .42; mesh(new T.CapsuleGeometry(.014, .09, 4, 8), gloss(k.person ? k.hair : darker(fur, .6)), b, {rot: [0, 0, PI / 2], line: false, shadow: false}); return b; });
    this.cheeks = [-1, 1].map(s => mesh(ball(), '#ff9d9d', head, {pos: on(s * .72, -.24, .972), scale: [.075, .05, .03], rot: [0, s * .72, 0], line: false, shadow: false}));
    const my = k.muzzle ? -.3 : -.36, mz = k.muzzle ? 1.12 : .985;
    if (k.muzzle) { for (const s of [-1, 1]) mesh(ball(), light, head, {pos: [s * .07, this.hc - .1, .42], scale: [.1, .08, .075], line: false}); mesh(ball(), gloss(k.kind === 'dog' || k.kind === 'bear' ? '#3a2a2a' : '#e8788a'), head, {pos: [0, this.hc - .045, .485], scale: [.038, .027, .025], line: false}); }
    else mesh(ball(), darker(fur, .93), head, {pos: [0, this.hc - .06, .45], scale: [.03, .025, .03], line: false});
    this.mouth = group(head, ...on(0, my, mz)); this.mouth.rotation.x = .25;
    this.open = group(this.mouth); mesh(ball(), gloss('#7a2b3a'), this.open, {scale: [.075, .07, .025], line: false, shadow: false}); mesh(ball(), glow('#f28b95'), this.open, {pos: [0, -.03, .014], scale: [.045, .025, .015], line: false, shadow: false});
    this.smile = mesh(new T.TorusGeometry(.055, .011, 8, 20, PI), gloss('#4a2b33'), this.mouth, {pos: [0, .03, .005], rot: [0, 0, PI], line: false, shadow: false});
    // ears and hair
    this.ears = [];
    const ear = (s, x, y, z, rz, build) => { const g = group(head, s * x, this.hc + y, z); g.rotation.z = -s * rz; build(g, s); this.ears.push(g); };
    for (const s of [-1, 1]) {
      if (k.ears === 'point') ear(s, .29, .3, 0, .32, g => { const c = new T.ConeGeometry(.17, .3, look.flat ? 5 : 32); mesh(c, fur, g, {pos: [0, .12, 0], scale: [1, 1, .6]}); mesh(c, '#ffb3ae', g, {pos: [0, .1, .045], scale: [.6, .7, .4], line: false}); });
      if (k.ears === 'tall') ear(s, .17, .36, 0, .14, g => { mesh(ball(), fur, g, {pos: [0, .28, 0], scale: [.105, .34, .07]}); mesh(ball(), '#ffb9bd', g, {pos: [0, .28, .04], scale: [.055, .25, .045], line: false}); });
      if (k.ears === 'round') ear(s, .34, .29, 0, .4, g => { mesh(ball(), fur, g, {pos: [0, .06, 0], scale: [.15, .15, .09]}); mesh(ball(), light, g, {pos: [0, .06, .05], scale: [.085, .085, .06], line: false}); });
      if (k.ears === 'flop') ear(s, .43, .2, 0, .1, g => mesh(ball(), darker(fur, .5), g, {pos: [s * .07, -.2, .02], scale: [.09, .27, .16]}));
    }
    if (k.stripes) for (const x of [-.13, 0, .13]) mesh(new T.CapsuleGeometry(.036, x ? .12 : .18, 6, 14), darker(fur, .7), head, {pos: [x, this.hc + .415 - abs(x) * .3, .14 - abs(x) * .1], rot: [1.15, 0, x * -1.2], line: false});
    if (k.person) {
      const cap = new T.SphereGeometry(1, 40, 24, 0, PI * 2, 0, PI * .5);
      mesh(cap, k.hair, head, {pos: [0, this.hc + .05, -.04], scale: [.535, .45, .49], rot: [-.3, 0, 0], line: false});
      for (const s of [-1, 0, 1]) mesh(ball(), k.hair, head, {pos: [s * .22, this.hc + .3, .3 - abs(s) * .05], scale: [.19, .11, .12], rot: [.5, 0, -s * .45], line: false});
      if (k.hairstyle === 'flow') { mesh(ball(), k.hair, head, {pos: [0, this.hc - .12, -.2], scale: [.53, .55, .34]}); mesh(ball(), k.hair, head, {pos: [0, this.hc - .55, -.33], scale: [.47, .58, .17]}); for (const s of [-1, 1]) { mesh(ball(), k.hair, head, {pos: [s * .47, this.hc - .28, .02], scale: [.11, .5, .15], rot: [0, 0, s * .06]}); mesh(ball(), k.hair, head, {pos: [s * .4, this.hc - .7, -.12], scale: [.12, .32, .13], rot: [0, 0, -s * .2]}); } }
      if (k.hairstyle === 'long') { mesh(ball(), k.hair, head, {pos: [0, this.hc - .1, -.18], scale: [.5, .52, .35]}); for (const s of [-1, 1]) mesh(ball(), k.hair, head, {pos: [s * .46, this.hc - .14, .02], scale: [.1, .33, .15], line: false}); }
      for (const s of [-1, 1]) if (k.hairstyle !== 'long' && k.hairstyle !== 'flow') mesh(ball(), fur, head, {pos: [s * .5, this.hc - .04, 0], scale: [.06, .09, .06]});
      if (k.hairstyle === 'bun') mesh(ball(.19), k.hair, head, {pos: [0, this.hc + .52, -.08]});
      if (k.hairstyle === 'pony') { mesh(ball(.14), k.hair, head, {pos: [.3, this.hc + .36, -.3]}); mesh(ball(), k.hair, head, {pos: [.56, this.hc + .06, -.3], scale: [.15, .34, .15], rot: [0, 0, .5]}); mesh(ball(.075), shirt, head, {pos: [.4, this.hc + .3, -.26], line: false}); }
      if (k.hairstyle === 'twin') for (const s of [-1, 1]) { mesh(ball(.075), shirt, head, {pos: [s * .48, this.hc + .12, -.1], line: false}); mesh(ball(), k.hair, head, {pos: [s * .6, this.hc - .15, -.1], scale: [.16, .3, .15], rot: [0, 0, s * .3]}); }
      if (k.glasses) { const c = gloss(typeof k.glasses === 'string' ? k.glasses : '#2b2230'); for (const s of [-1, 1]) { const g = group(head, ...on(s * .42, -.02, 1.09)); g.rotation.y = s * .42; mesh(new T.TorusGeometry(.105, .014, 8, 32), c, g, {line: false, shadow: false}); } mesh(rbox(.14, .016, .016, .005), c, head, {pos: [0, this.hc + .01, .5], line: false, shadow: false}); }
    }
    // tail: a chain, so it curls
    this.tail = []; let tp = hips;
    if (k.tail === 'puff') mesh(ball(.11), light, hips, {pos: [0, .08, -.3]});
    else if (k.tail) { const n = k.tail === 'long' ? 9 : 4; for (let i = 0; i < n; i++) { const g = group(tp, 0, i ? .085 : .06, i ? 0 : -.25); mesh(ball(), i > n - 3 && k.stripes ? darker(fur, .7) : fur, g, {pos: [0, .04, 0], scale: [.065, .08, .065], line: i % 2 === 0}); this.tail.push(g); tp = g; } }
    // limbs
    this.arms = [-1, 1].map(s => ({s, ik: limb(chest, .085, .075, .062, UA, FA, shirt, k.sleeves ? shirt : fur), hand: (() => { const g = group(chest); mesh(ball(), k.person ? fur : light, g, {scale: [.088, .088, .08]}); return g; })()}));
    this.legs = [-1, 1].map(s => ({s, ik: limb(this.root, .12, .1, .085, TH, SH, pants, pants), foot: (() => { const g = group(this.root); mesh(ball(), k.shoes || (k.person ? '#fdf6ee' : light), g, {pos: [0, .01, .06], scale: [.115, .085, .175]}); return g; })()}));
    // things in the hands, visible only while an action uses them
    const hold = (arm, make) => { const g = group(this.arms[arm].hand); make(g); g.visible = false; return g; };
    this.held = {
      spoon: hold(0, g => { mesh(cyl(.013, .013, .24), '#c9ced6', g, {pos: [.02, 0, .15], rot: [PI / 2, 0, 0], line: false}); mesh(ball(), '#c9ced6', g, {pos: [.02, 0, .29], scale: [.045, .018, .06], line: false}); g.bite = mesh(ball(), k.food || '#fff6e6', g, {pos: [.02, .03, .29], scale: [.045, .035, .05], line: false}); }),
      cup: hold(0, g => { const c = group(g, .13, -.06, .08); cup(c, look.accent); }),
      bowl: hold(1, g => { const c = group(g, -.1, .02, .12); bowl(c, look.accent, k.food || '#fff6e6'); }),
      pen: hold(0, g => mesh(cyl(.02, .01, .26), '#e2574c', g, {pos: [.03, .06, .06], rot: [.6, 0, -.35]})),
      slip: hold(0, g => { g.sheet = group(g, .06, -.02, .1); mesh(rbox(.17, .15, .014, .005), '#fff8ea', g.sheet, {pos: [0, -.04, 0]}); }),
      broom: hold(0, g => { const c = group(g, .03, 0, .05); mesh(cyl(.022, .022, 1.05), '#c98a4f', c, {pos: [0, -.12, 0]}); mesh(cyl(.06, .17, .26), '#f0c75e', c, {pos: [0, -.72, 0]}); }),
      phone: hold(0, g => { const c = group(g, .02, .12, .05); c.rotation.set(-.3, PI, 0); PROPS.phone(c, {}); }),
      book: hold(1, g => { const c = group(g, -.2, .05, .1); c.rotation.x = .9; PROPS.book(c, {}); }),
    };
  }

  // Lasting state: where it stands, which way it faces, whether it sits.
  state(t) {
    const p = this.place, s = {x: p.x || 0, z: p.z || 0, yaw: p.face || 0, sit: p.sit ? 1 : 0, walk: 0, step: 0, rise: 0};
    for (const a of this.acts) {
      if (t < a.at) continue;
      const u = (t - a.at) / a.for, e = ease(u);
      if (a.do === 'sit') { s.rise = max(s.rise, sin(PI * clamp(u)) * (1 - s.sit)); s.sit = lerp(s.sit, 1, e); }
      if (a.do === 'stand') { s.rise = max(s.rise, sin(PI * clamp(u)) * s.sit); s.sit = lerp(s.sit, 0, e); }
      if (a.do === 'turn') s.yaw = lerp(s.yaw, a.to ?? 0, e);
      if (a.do === 'leap') { const m = clamp((u - .22) / .6); s.x = lerp(s.x, a.to ?? s.x, m); s.z = lerp(s.z, a.toz ?? s.z + 3, m); s.up = (a.high ?? 1.5) * 4 * m * (1 - m); }
      if (a.do === 'walk') {
        const dx = (a.to ?? 0) - s.x, dz = (a.toz ?? s.z) - s.z, dist = Math.hypot(dx, dz), dir = Math.atan2(dx, dz) * 180 / PI, w = ease(u * a.for / .35) * ease((1 - u) * a.for / .35);
        const m = clamp(u) - sin(2 * PI * clamp(u)) / (2 * PI) * .35; s.x += dx * m; s.z += dz * m; s.yaw = lerp(s.yaw, dir, w); s.walk = max(s.walk, w); s.step = dist * m / .62 * PI;
      }
    }
    return s;
  }

  update(t, env) {
    const s = this.state(t), sit = s.sit, sd = this.seed * 2.1, br = sin(t * 2.2 + sd);
    // Rising from a seat: feet under the body, chest forward, then up. That is what makes it read as weight.
    const P = {hipY: lerp(.68, .47, sit) + br * .006 - s.rise * .02, hipX: 0, hipZ: lerp(0, -.0, sit), lean: s.rise * .75 + .02 + .015 * br, side: 0, twist: 0, hy: .1 * sin(t * .7 + sd), hp: -s.rise * .35, hr: .035 * sin(t * .9 + sd),
      open: 0, wide: 1, lid: 0, happy: 0, brow: 0, puff: 0, tail: .5 * sin(t * 2.4 + sd), ear: 0,
      R: V(lerp(-.47, -.2, sit), lerp(-.14, -.04, sit) + .008 * br, lerp(.08, .33, sit)), L: V(lerp(.47, .2, sit), lerp(-.14, -.04, sit) + .008 * br, lerp(.08, .33, sit)),
      fR: V(-.17, .07, lerp(.02, .4, sit)), fL: V(.17, .07, lerp(.02, .4, sit)), tR: 0, tL: 0, jump: 0, spin: 0};
    if (s.rise) { P.R.lerp(V(-.26, .02, .36), s.rise * .7); P.L.lerp(V(.26, .02, .36), s.rise * .7); }
    if (s.walk) { const w = s.walk, a = s.step;
      for (const [f, q, h, ph] of [[P.fR, 'tR', P.L, 0], [P.fL, 'tL', P.R, PI]]) { f.z += w * .24 * cos(a + ph); f.y += w * .15 * max(0, sin(a + ph)) ; P[q] = w * .4 * -sin(a + ph); h.z += w * .24 * cos(a + ph); h.y += w * .06; }
      P.hipY += w * (.028 * abs(sin(a)) - .03); P.side += w * .05 * sin(a); P.twist += w * .14 * cos(a); P.lean += w * .08; }
    const bl = (t + sd * 1.3 + 1.2) % 3.4; P.lid = bl < .16 ? sin(bl / .16 * PI) : 0; // the 1.2 keeps eyes open on the first frame
    const hold = {};
    for (const a of this.acts) {
      const f = ACTIONS[a.do]; if (!f) continue;
      const u = t - a.at; if (u < 0 || u > a.for) continue;
      const k = Math.min(.35, a.for / 3), w = (a.at <= 0 && u < k ? 1 : ease(u / k)) * ease((a.for - u) / k);
      f(P, w, u, a.for, a, {hold, sit, env, lerp3: (h, x, y, z) => h.lerp(V(x, y, z), w)});
    }
    // apply
    const r = this.root; r.position.set(s.x, P.jump + (s.up || 0) + (this.place.y || 0), s.z); if (this.place.size) r.scale.setScalar(this.place.size); r.rotation.y = s.yaw * PI / 180 + P.spin;
    this.hips.position.set(P.hipX, P.hipY, P.hipZ - max(0, P.lean) * .16 * (1 - sit)); this.hips.rotation.set(P.lean * .5, P.twist * .5, P.side * .5, 'YXZ');
    this.chest.rotation.set(P.lean * .5, P.twist * .5, P.side * .5, 'YXZ'); this.head.rotation.set(P.hp, P.hy, P.hr, 'YXZ');
    this.arms.forEach(({s: S, ik, hand}) => { const {end, q} = ik(V(S * .26, .27, .02), S < 0 ? P.R : P.L, V(S * .75, -.6, -.5)); hand.position.copy(end); hand.quaternion.identity(); if (P.wrist && S < 0) hand.rotation.set(...P.wrist); });
    this.root.updateMatrixWorld(true);
    this.legs.forEach(({s: S, ik, foot}) => {
      const hip = V(S * .16, .06, 0).applyMatrix4(this.hips.matrix), to = S < 0 ? P.fR : P.fL, {end} = ik(hip, V(to.x, to.y + .05, to.z), V(S * .12, .25, 1)); foot.position.set(end.x, end.y - .05, end.z); foot.rotation.x = (S < 0 ? P.tR : P.tL) + sit * -.1; });
    this.eyes.forEach(({b, arc}) => { const h = P.happy > .5 || P.lid > .95; b.visible = !h; arc.visible = h; arc.rotation.z = P.happy > .5 ? 0 : PI; b.scale.set(P.wide, P.wide * max(.08, 1 - P.lid), 1); });
    this.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * P.brow * .5; b.position.y = this.hc + .135 + max(0, P.wide - 1) * .16; });
    const o = clamp(P.open); this.open.visible = o > .08; this.open.scale.set(.75 + .35 * o, max(.1, o), 1); this.smile.visible = o <= .08; const frown = P.brow > .4; this.smile.rotation.z = frown ? 0 : PI; this.smile.position.set(0, frown ? -.045 : .03, frown ? .022 : .005);
    this.cheeks.forEach((c, i) => { const q = 1 + P.puff * (i ? .9 : .5); c.scale.set(.075 * q, .05 * q, .03 * q); });
    this.tail.forEach((g, i) => { g.rotation.set(i ? .19 - .07 * i / 4 : -1.7, 0, P.tail * .16 * (1 + i * .12) * cos(t * 2.4 + sd - i * .35), 'XYZ'); });
    this.ears.forEach((g, i) => { g.rotation.x = -P.lean * .3 + .05 * sin(t * 1.7 + i) + P.ear; });
    for (const n in this.held) this.held[n].visible = (hold[n] || 0) > .35;
    if (this.held.spoon.visible) this.held.spoon.bite.visible = !!hold.bite;
    if (this.held.slip.visible) { this.held.slip.sheet.scale.setScalar(hold.size ?? 1); this.held.slip.sheet.position.y = -.02 - (hold.drop || 0); }
    if (this.held.book.visible) this.held.book.rotation.y = .2;
  }
}

// Each action: (pose, weight, seconds in, length, its story.json entry, helpers). Hands are in chest space: y 0 is the waist.
const add = (P, k, v, w) => { P[k] += v * w; };
const to = (P, k, v, w) => { P[k] = lerp(P[k], v, w); };
export const ACTIONS = {
  sit() {}, stand() {}, turn() {}, walk() {},
  // Crouch, fly with arms and knees up, land soft. Where it goes is worked out in state().
  leap(P, w, u, d, a, {lerp3}) { const q = u / d, dip = sin(PI * clamp(q / .22)) + .8 * sin(PI * clamp((q - .8) / .2)), air = ease((q - .2) / .12) * ease((.84 - q) / .12); P.hipY -= .16 * dip; P.lean += .35 * dip; lerp3(P.R, lerp(-.3, -.52, air), lerp(.05, .66, air), lerp(-.1, .16, air)); lerp3(P.L, lerp(.3, .52, air), lerp(.05, .66, air), lerp(-.1, .16, air)); P.fR.y += .2 * air; P.fL.y += .1 * air; P.fL.z -= .25 * air; P.fR.z += .15 * air; to(P, 'open', .8 * air, w); to(P, 'happy', air > .5 || q > .85 ? 1 : 0, w); },
  ride(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.3, .1, .4); lerp3(P.L, .4, .5 + .08 * sin(u * 3), .12); add(P, 'lean', .12, w); P.jump = (P.jump || 0) + .06 * sin(u * 2.2); add(P, 'hr', .08 * sin(u * 1.8), w); to(P, 'happy', sin(u * 1.1) > 0 ? 1 : 0, w); to(P, 'open', .35, w); },
  eat(P, w, u, d, a, {hold, sit, lerp3}) {
    const n = 1.7 / (a.speed || 1), q = (u / n) % 1, up = ease((q - .22) / .2) * (1 - ease((q - .56) / .2)), chew = q > .5 || q < .2 ? .5 + .5 * sin(u * 15) : 0;
    const seat = sit > .5; // seated: bowl is on the table; standing: it is in the other hand
    lerp3(P.R, lerp(-.13, -.25, up), lerp(seat ? .25 : .2, .53, up), lerp(.4, .46, up) + (seat ? .04 * (1 - up) : 0)); lerp3(P.L, .2, seat ? .02 : .06, seat ? .44 : .36);
    P.wrist = [lerp(.45, -.1, up) * w, lerp(.15, 1.35, up) * w, 0]; add(P, 'lean', .22 * (1 - up) + .06, w); add(P, 'hp', .24 * (1 - up) - .05, w); to(P, 'open', up > .7 && q < .58 ? 1 : chew * .22, w); to(P, 'puff', q > .5 || q < .2 ? .7 + .3 * sin(u * 15) : 0, w); if ((q > .6 || q < .15) && (a.speed || 1) <= 1.3) to(P, 'happy', 1, w); P.hr += .05 * w * sin(u * 7);
    hold.spoon = w; hold.bite = q > .2 && q < .54; if (!seat) hold.bowl = w;
  },
  drink(P, w, u, d, a, {hold, lerp3}) {
    const up = ease((u - .35) / .5) * ease((d - .4 - u) / .5); lerp3(P.R, lerp(-.2, -.17, up), lerp(.12, .47, up), lerp(.42, .49, up)); lerp3(P.L, .2, .04, .34);
    P.wrist = [-.75 * up * w, 0, 0]; add(P, 'hp', -.3 * up, w); to(P, 'open', up > .8 ? .35 : 0, w); to(P, 'happy', u > d - .8 || up > .8 ? 1 : 0, w); hold.cup = w;
  },
  bow(P, w, u, d, a, {lerp3}) { const k = ease(u / (d * .35)) * ease((d - u) / (d * .35)); P.lean += .82 * k; P.hp += .12 * k; P.hy *= 1 - k; P.R.lerp(V(-.12, -.06, .3), k); P.L.lerp(V(.12, -.06, .3), k); if (k > .5) P.lid = 1; },
  wave(P, w, u, d, a, {lerp3}) { const q = a.side === 'right' ? 1 : -1; lerp3(q > 0 ? P.L : P.R, q * (.62 + .13 * sin(u * 9)), .66, .2); add(P, 'side', q * .07, w); add(P, 'hr', -q * .1, w); to(P, 'open', .55, w); to(P, 'tail', 1.6, w); },
  look(P, w, u, d, a) { const y = {left: -1, right: 1, both: sin(u / d * 2 * PI) * -1.15}[a.side || 'both'] ?? 0; const v = clamp(y, -1, 1); if (a.side === 'up') add(P, 'hp', -.4, w); if (a.side === 'down') add(P, 'hp', .4, w); to(P, 'hy', v * .85, w); add(P, 'twist', v * .4, w); add(P, 'hr', -v * .08, w); },
  nod(P, w, u) { add(P, 'hp', .1 + .2 * sin(u * 8), w); to(P, 'happy', 1, w); },
  shake(P, w, u) { add(P, 'hy', .5 * sin(u * 9), w); to(P, 'brow', .7, w); },
  think(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.1, .31, .33); lerp3(P.L, .02, .06, .33); add(P, 'hr', -.2 + .04 * sin(u * 2), w); add(P, 'hp', -.12, w); to(P, 'hy', .35 * sin(u * 1.1), w); add(P, 'side', .06, w); to(P, 'brow', -.35, w); },
  idea(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.6, .72, .2); to(P, 'wide', 1.25, w); to(P, 'open', .7, w); P.jump += .16 * max(0, sin(clamp(u / .5) * PI)); add(P, 'hp', -.12, w); },
  surprise(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.4, .4, .3); lerp3(P.L, .4, .4, .3); to(P, 'wide', 1.35, w); to(P, 'open', .9, w); add(P, 'lean', -.18, w); P.jump += .12 * max(0, sin(clamp(u / .35) * PI)); add(P, 'ear', -.25, w); },
  sad(P, w, u, d, a, {lerp3}) { add(P, 'lean', .2, w); add(P, 'hp', .28, w); to(P, 'brow', .8, w); to(P, 'lid', .35, w); to(P, 'tail', 0, w); add(P, 'hipY', -.01, w); },
  rub(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.1 + .08 * cos(u * 5), .02 + .06 * sin(u * 5), .37); lerp3(P.L, .16, -.02, .35); add(P, 'lean', -.08, w); to(P, a.mood === 'full' ? 'happy' : 'brow', a.mood === 'full' ? 1 : .7, w); },
  point(P, w, u, d, a, {lerp3}) { const s = a.side || 'right'; const h = s === 'left' ? P.R : P.L, q = s === 'left' ? -1 : 1; if (s === 'up') lerp3(P.R, -.35, .88, .15); else lerp3(h, q * .82, .42 + .03 * sin(u * 6), .22); to(P, 'hy', s === 'up' ? 0 : q * .45, w); if (s === 'up') add(P, 'hp', -.2, w); to(P, 'open', .4, w); },
  cheer(P, w, u, d, a, {lerp3}) { const j = abs(sin(u * 6)); lerp3(P.R, -.6, .7 + .06 * j, .15); lerp3(P.L, .6, .7 + .06 * j, .15); P.jump += .2 * j * w; to(P, 'open', .9, w); to(P, 'happy', 1, w); to(P, 'tail', 1.6, w); },
  jump(P, w, u, d) { const n = .8, q = (u % n) / n, j = max(0, sin((q - .25) / .6 * PI)) * (q > .25 && q < .85 ? 1 : 0), c = q <= .25 ? sin(q * 4 * PI) : 0; P.jump += .42 * j * w; P.hipY -= .14 * c * w; P.lean += .3 * c * w; P.R.y += .5 * j * w; P.L.y += .5 * j * w; to(P, 'open', .7 * j, w); },
  clap(P, w, u, d, a, {lerp3}) { const c = .05 + .13 * abs(sin(u * 9)); lerp3(P.R, -c, .28, .4); lerp3(P.L, c, .28, .4); to(P, 'happy', 1, w); to(P, 'open', .5, w); },
  dance(P, w, u, d, a, {lerp3}) { const b = sin(u * 6.5); lerp3(P.R, -.45, .36 + .3 * b, .22); lerp3(P.L, .45, .36 - .3 * b, .22); add(P, 'hipX', .09 * b, w); add(P, 'side', -.16 * b, w); add(P, 'hr', .16 * b, w); add(P, 'twist', .25 * b, w); P.hipY -= .05 * abs(b) * w; to(P, 'happy', 1, w); to(P, 'open', .5, w); },
  sleep(P, w, u) { add(P, 'lean', .25, w); add(P, 'hp', .42 + .03 * sin(u * 1.6), w); add(P, 'hr', .15, w); to(P, 'lid', 1, w); to(P, 'open', .15 + .12 * sin(u * 1.6), w); to(P, 'tail', 0, w); },
  type(P, w, u, d, a, {lerp3}) { lerp3(P.R, -.14, .14 + .035 * sin(u * 17), .42); lerp3(P.L, .14, .14 + .035 * sin(u * 17 + 2), .42); add(P, 'lean', .12, w); add(P, 'hp', .18, w); to(P, 'hy', .1 * sin(u * 1.5), w); },
  phone(P, w, u, d, a, {hold, lerp3}) { lerp3(P.R, -.1, .22, .4); lerp3(P.L, .12, .16, .36); add(P, 'hp', .28, w); add(P, 'hr', .05 * sin(u), w); hold.phone = w; },
  read(P, w, u, d, a, {hold, lerp3}) { lerp3(P.R, -.2, .16, .4); lerp3(P.L, .2, .16, .4); add(P, 'hp', .26, w); to(P, 'hy', .18 * sin(u * 1.4), w); hold.book = w; },
  write(P, w, u, d, a, {hold, lerp3}) { const x = (u * .55) % 1; lerp3(P.R, -.16 + .16 * x, .17 + .014 * sin(u * 19), .43 + .02 * sin(u * 13)); lerp3(P.L, .2, .12, .42); add(P, 'lean', .13, w); add(P, 'hp', .24, w); to(P, 'hy', -.08 + .14 * x, w); if (u % 3.6 > 2.9) { add(P, 'hp', -.2, w); to(P, 'happy', 1, w); } hold.pen = w; },
  fold(P, w, u, d, a, {hold, lerp3}) { const c = .5 + .5 * sin(u * 5); lerp3(P.R, -.06 - .1 * c, .25 + .03 * c, .42); lerp3(P.L, .06 + .1 * c, .25 + .03 * c, .42); add(P, 'hp', .26, w); add(P, 'lean', .06, w); hold.slip = w; hold.size = .62 + .4 * c; },
  // Reach down for one slip, then lift it to look at the outside of it.
  pick(P, w, u, d, a, {hold, lerp3}) { const up = ease((u / d - .4) / .25), x = a.x ?? -.36; lerp3(P.R, lerp(x, -.16, up), lerp(.44 + .05 * sin(u * 8) * (1 - up), .36, up), .44); lerp3(P.L, .2, .1, .36); add(P, 'hp', lerp(.24, .1, up), w); to(P, 'hy', lerp(x, -.08, up), w); to(P, 'happy', up > .9 ? 1 : 0, w); if (up > .05) hold.slip = w; },
  // The paper is let go before anything burns: viewers copy what they see. Start the firebowl about 45% in.
  burn(P, w, u, d, a, {hold, lerp3}) { const q = u / d, fall = clamp((q - .3) / .12), back = ease((q - .42) / .15); lerp3(P.R, lerp(-.08, -.2, back), lerp(.4, .1, back), lerp(.5, .34, back)); lerp3(P.L, .22, .08, .34); add(P, 'hp', .16, w); if (q > .7) to(P, 'lid', 1, w); hold.slip = fall < 1 ? w : 0; hold.drop = fall * fall * .26; },
  pray(P, w, u, d, a, {lerp3}) { const b = sin(u * 1.9); lerp3(P.R, -.055, .3 + .02 * b, .36); lerp3(P.L, .055, .3 + .02 * b, .36); to(P, 'lid', 1, w); add(P, 'hp', .1 - .05 * b, w); P.hy *= 1 - w; P.hipY += .008 * b * w; to(P, 'open', 0, w); },
  heart(P, w, u, d, a, {lerp3}) { lerp3(P.R, .03, .23, .36); lerp3(P.L, -.02, .15, .38); to(P, 'happy', 1, w); add(P, 'side', .09 * sin(u * 2.2), w); add(P, 'hr', .1 * sin(u * 2.2), w); },
  release(P, w, u, d, a, {lerp3}) { const k = ease((u / d - .15) / .5); lerp3(P.R, lerp(-.06, -.62, k), lerp(.25, .6, k), lerp(.38, .2, k)); lerp3(P.L, lerp(.06, .62, k), lerp(.25, .6, k), lerp(.38, .2, k)); add(P, 'hp', lerp(.15, -.25, k), w); add(P, 'lean', -.08 * k, w); to(P, 'happy', 1, w); to(P, 'open', .3 * k, w); },
  sweep(P, w, u, d, a, {hold, lerp3}) { const b = sin(u * 4.2); lerp3(P.R, -.12 + .16 * b, .3, .42); lerp3(P.L, .06 + .14 * b, .1, .42); add(P, 'twist', .35 * b, w); add(P, 'lean', .2, w); add(P, 'hp', .1, w); P.wrist = [-.2 * w, 0, .32 * b * w]; hold.broom = w; },
  // Mouth follows the loudness of the real narration, so it is quiet when the voice is.
  talk(P, w, u, d, a, {env, lerp3}) { to(P, 'open', max(P.open, env), w); add(P, 'hp', .07 * sin(u * 3.1) - .04 * env, w); add(P, 'hr', .07 * sin(u * 2.1), w); add(P, 'twist', .1 * sin(u * 1.7), w); if (a.hands !== false) { lerp3(P.R, -.36, .2 + .12 * sin(u * 3.3), .34); lerp3(P.L, .36, .17 + .12 * sin(u * 2.7 + 1.5), .34); } },
};
export const LENGTH = {sit: 1, stand: 1.1, turn: .6, walk: 1.6, bow: 2, wave: 1.8, look: 1.8, nod: 1, shake: 1.1, idea: 1.4, surprise: 1.3, jump: .8, drink: 2.4, leap: 1.5};

// ---------------------------------------------------------------- world
const WALL = ['window', 'picture', 'shelf', 'clock'];
const SETS = {
  studio() {},
  room(add) { add('window', {x: -.95, y: 1.28}); add('picture', {x: 1.05, y: 1.5}); add('plant', {x: 1.35, z: -.75}); },
  kitchen(add) { add('shelf', {x: -1.05, y: 1.32}); add('window', {x: 1.0, y: 1.25}); add('plant', {x: -1.4, z: -.8}); },
  garden(add) { add('tree', {x: -1.25, z: -1.6}); add('tree', {x: 1.4, z: -2.1}); },
  bedroom(add) { add('window', {x: .95, y: 1.25}); add('lamp', {x: -1.3, z: -.8}); },
};
export const SCENERY = {}; // dense 2D sets, filled in by scenery.js
export const SET_NAMES = Object.keys(SETS);

export function makeWorld(canvas, name, scenes, cast, env, q = 1) {
  look = LOOKS[name]; mats = {};
  const g = new Uint8Array([150, 215, 255]); ramp = new T.DataTexture(g, 3, 1, T.RedFormat); ramp.needsUpdate = true;
  const R = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, alpha: true}); R.setSize(1080 * q, 1920 * q, false);
  R.shadowMap.enabled = !look.two; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = look.toon ? T.NoToneMapping : look.soft ? T.ACESFilmicToneMapping : T.NeutralToneMapping; R.toneMappingExposure = look.soft || 1;
  const envTex = look.env && new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), .04).texture;

  const worlds = scenes.map((s, si) => {
    if (!s.place) return null;
    look = s.night ? {...LOOKS[name], ...NIGHT} : LOOKS[name];
    const S = new T.Scene(), garden = s.set === 'garden'; S.background = s.backdrop ? null : new T.Color(garden ? look.sky : look.wall);
    const scenery = SCENERY[s.set]?.(S, s);
    if (envTex) { S.environment = envTex; S.environmentIntensity = look.env; }
    S.add(new T.HemisphereLight('#ffffff', garden ? look.grass : look.floor, look.fill));
    const sun = new T.DirectionalLight(look.sunColor || '#fff3e0', look.sun); sun.position.set(-2.6, 5.5, 4.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -3.4, right: 3.4, top: 4, bottom: -3, near: .5, far: 14}); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; S.add(sun);
    if (look.lamp) { const l = new T.PointLight('#ffb765', 9, 7, 1.6); l.position.set(1.4, 2.2, 1.6); S.add(l); }
    const flat = c => look.two ? new T.MeshBasicMaterial({color: c}) : look.toon ? new T.MeshToonMaterial({color: c, gradientMap: ramp}) : new T.MeshStandardMaterial({color: c, roughness: 1});
    // With a picture behind them the characters bring no floor, wall or set of their own.
    if (!s.backdrop && !scenery) mesh(new T.PlaneGeometry(40, 40), flat(garden ? look.grass : look.floor), S, {rot: [-PI / 2, 0, 0], line: false, shadow: false});
    if (s.backdrop || scenery) {} else if (garden) { for (const [x, y, k] of [[-1, 3.5, 1], [1.1, 3.9, .8]]) { const c = group(S, x, y, -4); for (const [a, b, r] of [[0, 0, .4], [-.4, -.08, .28], [.42, -.06, .32]]) mesh(ball(), glow(look.lamp ? '#49539a' : '#ffffff'), c, {pos: [a * k, b * k, 0], scale: r * k, line: false, shadow: false}); } S.fog = new T.Fog(look.sky, 13, 26); }
    else { mesh(new T.PlaneGeometry(40, 12), flat(look.wall), S, {pos: [0, 6, -1.35], line: false, shadow: false}); mesh(rbox(40, .16, .06, .02), '#fff8ee', S, {pos: [0, .08, -1.31], line: false, shadow: false});
      if (s.set && s.set !== 'studio') mesh(cyl(1.55, 1.55, .025, 64), look.accent, S, {pos: [0, .012, .15], scale: [1, 1, .62], line: false, shadow: false}); }
    const props = [], put = (kind, p) => { const q = group(S, p.x || 0, p.y || 0, p.z ?? (WALL.includes(kind) && p.y ? -1.25 : 0)); if (kind !== 'crumple') q.rotation.y = (p.turn || 0) * PI / 180; if (p.size) q.scale.setScalar(p.size); PROPS[kind](q, p); props.push({q, p, kind}); };
    if (!s.backdrop && !scenery) (SETS[s.set || 'studio'])(put); (s.props || []).forEach(p => put(p.kind, p));
    const actors = Object.entries(s.place).map(([id, p], i) => new Actor(S, cast[id], p, (s.do || []).filter(a => a.who === id), i + si * .37));
    // A flat camera with no perspective is what makes the cartoon look read as a drawing.
    const cam = look.two ? new T.OrthographicCamera(-1, 1, 1, -1, -30, 60) : new T.PerspectiveCamera(26, 1080 / 1920, .1, 60);
    if (look.two) actors.forEach(a => { a.shade = mesh(new T.CircleGeometry(.5, 40), new T.MeshBasicMaterial({color: '#1d1430', transparent: true, opacity: .2, depthWrite: false}), S, {rot: [-PI / 2, 0, 0], scale: [1, .6, 1], line: false, shadow: false}); });
    return {S, props, actors, cam, s, scenery};
  });
  return t => {
    const i = scenes.findIndex((s, k) => t < s.end || k === scenes.length - 1), w = worlds[i]; canvas.style.visibility = w ? 'visible' : 'hidden'; if (!w) return;
    const {s, cam} = w, u = t - s.start, len = s.end - s.start, c = {wide: [0, 13.2, .95], mid: [0, 11.5, 1.02], close: [0, 9.6, 1.12]}[s.camera || 'mid'], x = s.lookx || 0;
    const push = ease(u / len) * .5, sw = (s.orbit ?? 8) * PI / 180 * (u / len - .5), d = c[1] - push;
    if (cam.isOrthographicCamera) { const h = d * .2309; cam.top = h; cam.bottom = -h; cam.right = h * .5625; cam.left = -cam.right; cam.updateProjectionMatrix(); }
    cam.position.set(x + (cam.isOrthographicCamera ? 0 : 1) * sin(sw) * d, c[2] + 1.35, cos(sw) * d); cam.lookAt(x, c[2] + .12, 0);
    const e = env ? env[Math.round(t * 30)] || 0 : .5 + .5 * sin(t * 13) * sin(t * 5.3);
    w.actors.forEach(a => { a.update(u, e); if (a.shade) a.shade.position.set(a.root.position.x, .03, a.root.position.z); });
    w.scenery?.(u, len);
    w.props.forEach(({q, p, kind}) => {
      if (kind === 'clock') { const h = lerp(p.from ?? 12, p.to ?? p.from ?? 12, ease((u - (p.at || 0)) / (p.for || len - 1))); q.hands[1].rotation.z = -h / 12 * 2 * PI; q.hands[0].rotation.z = -h * 2 * PI; }
      if (q.tick) q.tick(u, t);
      if (q.leaves) q.leaves.forEach((l, k) => { l.rotation.z = -.5 + .05 * sin(t * 1.6 + k); });
      if (q.food && p.empty) { const f = 1 - ease((u - (p.at || 0)) / p.empty); q.food.scale.set(.2 * (.6 + .4 * f), .1 * max(.02, f), .2 * (.6 + .4 * f)); q.food.position.y = .06 + .07 * f; }
    });
    R.render(w.S, cam);
  };
}
export {mesh, group, ball, cyl, rbox, mat, glow, clamp, ease, lerp};

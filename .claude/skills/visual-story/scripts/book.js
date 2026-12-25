// The "popup" look: one storybook on one desk for the whole clip. The spine runs left to right, so the ground
// page lies flat and the sky page stands behind it; turning a sheet lifts the old ground up into the new sky.
// Units match actors.js: a character is about 2 tall. Times inside pieces are absolute seconds.
import * as T from './three.js';
import {LOOKS, PROPS, Actor, useLook, mesh, group, ball, cyl, rbox, mat, glow, clamp, ease, lerp} from './actors.js';

const {sin, cos, PI, abs, max, min} = Math;
const W = 4.5, D = 4.6, H = .34, UP = 97 * PI / 180; // page width, page depth, thickness of the pages, angle of the sky page
const TURN = 1.35, OPEN = 1.7;
const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }; // springs past, then settles
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- painted paper
export const SKIES = {
  dawn: ['#f7b7a3', '#fde3b5'], day: ['#8fcfe8', '#e3f4ee'], sunset: ['#c9749a', '#fcc27c'], night: ['#1d2350', '#4a4f94'], storm: ['#6d7c93', '#b9c1c6'], blank: ['#f8f3e6', '#fbf8ef'],
};
export const GROUNDS = {meadow: '#a9cc7e', sea: '#6db7c9', sand: '#efd29a', snow: '#e9f0f4', town: '#d9b48d', night: '#4d6f86', blank: '#fbf8ef'};
function paint(w, h, draw, seed = 5, grain = 5000) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(seed); draw(g, r); g.lineWidth = 1; g.setLineDash([]);
  for (let i = 0; i < grain; i++) { g.strokeStyle = r() > .5 ? '#ffffff14' : '#5b402a12'; const x = r() * w, y = r() * h, a = r() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9 * cos(a), y + 9 * sin(a)); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const wash = (g, r, w, h, color, n) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = 90 + r() * 210, q = g.createRadialGradient(x, y, s * .2, x, y, s); q.addColorStop(0, color + '30'); q.addColorStop(.85, color + '1c'); q.addColorStop(1, color + '00'); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s); } };
const fold = (g, w, y, h, flip) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(flip ? 1 : 0, '#3a241044'); q.addColorStop(flip ? 0 : 1, '#3a241000'); g.fillStyle = q; g.fillRect(0, y, w, h); };
const skyTex = name => paint(1024, 1024, (g, r) => {
  const [a, b] = SKIES[name] || [name, name], q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
  wash(g, r, 1024, 1024, '#ffffff', name === 'night' ? 5 : 16);
  if (name === 'night') for (let i = 0; i < 70; i++) { g.fillStyle = '#fff6cf' + (r() > .5 ? 'cc' : '77'); g.beginPath(); g.arc(r() * 1024, r() * 760, 1.5 + r() * 3, 0, 7); g.fill(); }
  fold(g, 1024, 900, 124, true);
}, 11);
const write = (g, text, x, y, size, color, font = 'Mali') => { g.fillStyle = color; g.font = `600 ${size}px "${font}"`; g.textAlign = 'center'; g.fillText(text, x, y); };
function groundTex(s) {
  const base = GROUNDS[s.ground] || s.ground || GROUNDS.meadow;
  return paint(1024, 1024, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); wash(g, r, 1024, 1024, '#ffffff', 12); wash(g, r, 1024, 1024, '#5a4a20', 5);
    if (s.path) { g.strokeStyle = '#f3dfb4'; g.lineCap = 'round'; g.lineWidth = 105; g.beginPath(); g.moveTo(s.path === 'left' ? 200 : 740, 40); g.bezierCurveTo(500, 330, 780, 560, 430, 1090); g.stroke(); }
    if (s.ground === 'sea') { g.strokeStyle = '#ffffff88'; g.lineWidth = 7; for (let i = 0; i < 26; i++) { const x = r() * 960, y = 60 + r() * 900; g.beginPath(); g.arc(x, y, 26, PI * 1.15, PI * 1.85); g.arc(x + 46, y, 26, PI * 1.15, PI * 1.85); g.stroke(); } }
    if (s.ground === 'blank') { g.strokeStyle = '#8a8f9c66'; g.lineWidth = 4; g.setLineDash([22, 18]); g.strokeRect(60, 60, 904, 904); g.setLineDash([]); }
    if (s.print) write(g, s.print, 512, s.printY || 900, s.printSize || 92, s.ground === 'blank' ? '#6c7180' : '#4a3526');
    fold(g, 1024, 0, 110);
  }, 23);
}
const coverTex = c => paint(1024, 1024, (g, r) => {
  g.fillStyle = c.color || '#8f2f3b'; g.fillRect(0, 0, 1024, 1024); wash(g, r, 1024, 1024, '#000000', 10); wash(g, r, 1024, 1024, '#ffb08a', 5);
  g.strokeStyle = '#e8c06a'; g.lineWidth = 12; g.strokeRect(58, 74, 908, 890); g.lineWidth = 4; g.strokeRect(84, 100, 856, 838);
  for (const [x, y] of [[84, 100], [940, 100], [84, 938], [940, 938]]) { g.fillStyle = '#e8c06a'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); }
  const lines = [c.title].flat(); lines.forEach((l, i) => write(g, l, 512, 420 + i * 150 - (lines.length - 1) * 40, c.size || 128, '#f7dc97')); if (c.sub) write(g, c.sub, 512, 800, 54, '#f3cf86');
  for (let i = 0; i < 5; i++) { const x = 392 + i * 60, y = 650; g.fillStyle = '#f3cf86'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, q = k % 2 ? 6 : i === 2 ? 24 : 15; g.lineTo(x + q * sin(a), y - q * cos(a)); } g.fill(); }
}, 31);
const woodTex = () => paint(1024, 1024, (g, r) => {
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#8a5533', '#7d4b2c', '#91603a', '#84512f'][i]; g.fillRect(0, i * 256, 1024, 256);
    g.save(); g.beginPath(); g.rect(0, i * 256, 1024, 256); g.clip();
    for (let k = 0; k < 46; k++) { const y = i * 256 + r() * 256, a = 4 + r() * 12, p = r() * 7; g.strokeStyle = r() > .4 ? '#3d1f0e30' : '#d39a6430'; g.lineWidth = 1 + r() * 4; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + a * sin(x / 1024 * 2 * PI + p)); g.stroke(); }
    g.restore(); g.fillStyle = '#2a140888'; g.fillRect(0, i * 256, 1024, 4);
  }
}, 41);
const roomTex = () => paint(1024, 1024, (g, r) => {
  const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, '#2b2438'); q.addColorStop(1, '#5b4040'); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
  g.filter = 'blur(16px)'; g.fillStyle = '#465a86'; g.fillRect(90, 180, 250, 420); g.fillStyle = '#2b2438'; g.fillRect(208, 180, 14, 420); g.fillRect(90, 380, 250, 14);
  ['#a2543f', '#c08a45', '#4e7a72', '#7a5a86', '#b56a4a', '#5a6f98', '#98764a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(610 + i * 46, 420 + 20 * (i % 3), 38, 190 - 20 * (i % 3)); }); g.fillStyle = '#6f4a33'; g.fillRect(580, 610, 390, 22);
  for (let i = 0; i < 12; i++) { g.fillStyle = '#ffd08a33'; g.beginPath(); g.arc(r() * 1024, 150 + r() * 500, 14 + r() * 22, 0, 7); g.fill(); } g.filter = 'none';
}, 43, 0);

// ---------------------------------------------------------------- pop-up pieces
// Each builds into g with its foot at y 0 and may return tick(t). `f` in tick is how far it has popped up, 0..1.
let sketching = false;
const outline = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
const smooth = (pts, n = 60) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0))).getPoints(n).map(p => [p.x, p.y]);
function card(g, pts, color, {z = 0, d = .05, y = 0, x = 0} = {}) { // one cut-out: coloured front, white cut edge
  const q = group(g, x, y, z), geo = new T.ExtrudeGeometry(outline(pts), {depth: d, bevelEnabled: false});
  const m = new T.Mesh(geo, [mat(sketching ? '#fdfaf1' : color), mat('#fffaf0')]); m.castShadow = m.receiveShadow = true; q.add(m);
  if (sketching) { const v = [...pts, pts[0]].map(p => new T.Vector3(p[0], p[1], d)), path = new T.CurvePath(); v.slice(1).forEach((p, i) => { if (p.distanceTo(v[i]) > 1e-4) path.add(new T.LineCurve3(v[i], p)); }); const l = new T.Mesh(new T.TubeGeometry(path, pts.length * 4, .017, 5), glow('#7d8290')); q.add(l); }
  return q;
}
const disc = (r, n = 48, sx = 1) => [...Array(n)].map((_, i) => [r * sx * cos(i / n * 2 * PI), r * sin(i / n * 2 * PI)]);
const star = (r, n = 5) => [...Array(n * 2)].map((_, i) => { const q = i % 2 ? r * .45 : r, a = i * PI / n; return [q * sin(a), q * cos(a)]; });
const puff = (w, h) => smooth([[-w, 0], [-w * .95, h * .5], [-w * .5, h * .62], [-w * .28, h], [w * .2, h * .98], [w * .42, h * .6], [w * .9, h * .55], [w, 0]], 50);
const string = (g, y, len = 6) => mesh(cyl(.011, .011, len, 6), '#e9dcc0', g, {pos: [0, y + len / 2, 0], shadow: false});
const at = (v, d = 1e9) => v ?? d;
// Things on strings come down over the top edge of the sky page; `y` is where they stop.
const hang = (g, p, y, make) => { const q = group(g); make(q); return (t, f) => { const w = back((t - at(p.at, p.t0 + .5)) / .9) * f; q.visible = w > .02; q.position.y = lerp(D + 1.2, p.y ?? y, w); q.rotation.z = .06 * sin(t * 1.9 + (p.x || 0)) + .3 * (1 - clamp(w)); q.scale.setScalar(clamp(w * 1.6)); }; };
export const PIECES = {
  hills(g, p) { const w = p.w || W * .96, h = p.h || 1.1, c = p.color || '#7fb069', k = p.bumps || 3, top = [...Array(41)].map((_, i) => { const u = i / 40; return [(u - .5) * w, h * (.55 + .45 * sin(u * PI * k + (p.phase || 0)) ** 2) * (.7 + .3 * sin(u * PI))]; }); card(g, [[-w / 2, 0], ...top, [w / 2, 0]], c); },
  mountain(g, p) { const h = p.h || 2.3, w = p.w || 2.2; card(g, [[-w / 2, 0], [-w * .16, h * .82], [0, h], [w * .2, h * .74], [w / 2, 0]], p.color || '#8a93b8'); card(g, [[-w * .16, h * .82], [0, h], [w * .2, h * .74], [w * .1, h * .7], [w * .03, h * .78], [-w * .07, h * .68]], '#ffffff', {z: .05, d: .03}); },
  tree(g, p) { const c = p.color || '#5f9e5c'; card(g, [[-.09, 0], [-.07, 1], [.07, 1], [.09, 0]], '#9a6a45'); card(g, smooth([[-.55, .75], [-.72, 1.2], [-.42, 1.62], [0, 1.95], [.42, 1.62], [.72, 1.2], [.55, .75], [0, .62], [-.55, .75]]), c, {z: .06}); card(g, smooth([[-.3, 1], [-.36, 1.28], [0, 1.6], [.3, 1.28], [.26, 1], [0, .92], [-.3, 1]]), new T.Color(c).offsetHSL(0, 0, .1).getStyle(), {z: .12}); },
  bush(g, p) { card(g, puff(.6, .55), p.color || '#6fae62'); },
  flowers(g, p) { for (const [x, h, c] of [[-.3, .5, '#f27f8d'], [0, .68, '#ffd05e'], [.3, .45, '#c88fe0']]) { card(g, [[x - .02, 0], [x - .02, h], [x + .02, h], [x + .02, 0]], '#5f9e5c'); card(g, star(.15, 6), p.color || c, {x, y: h, z: .05}); card(g, disc(.05, 16), '#fff3c0', {x, y: h, z: .1, d: .02}); } },
  cloud(g, p) { return hang(g, p, 3.5, q => { card(q, puff(.75, .55), p.color || '#ffffff'); string(q, .4); }); },
  moon(g, p) { return hang(g, p, 3.5, q => { const a = disc(.5, 60); card(q, p.full ? a : [...a.filter(([x, y]) => x < .18), ...disc(.44, 60).map(([x, y]) => [x + .22, y * .98]).filter(([x]) => x < .18).sort((m, n) => n[1] < m[1] ? 1 : -1)], p.color || '#ffe9a6'); string(q, .48); }); },
  stars(g, p) { const fs = [[-1.7, 3.0, .17], [-1.05, 3.9, .13], [-.3, 3.35, .2], [.5, 3.95, .14], [1.15, 3.1, .13], [1.8, 3.75, .18]].map(([x, y, r], i) => { const q = group(g, x, 0, .02 * i); return hang(q, {...p, x, y, at: at(p.at, p.t0 + .5) + i * .13}, y, s => { card(s, star(r), '#ffdf7e', {d: .04}); string(s, r); }); }); return (t, f) => fs.forEach(h => h(t, f)); },
  // A pull-tab sun: on a stick, up from behind the hills at `rise`, down again at `set`.
  sun(g, p) { const q = group(g), s = group(q, 0, 0, 0); card(s, star(.72, 14), '#ffb54a', {d: .04}); card(s, disc(.47), p.color || '#ffd862', {z: .05}); mesh(rbox(.09, 5, .03, .01), '#e2c79a', q, {pos: [0, -2.6, -.02]}); const hi = p.y ?? 3.1; return (t, f) => { const w = back((t - at(p.rise, p.t0 + .6)) / 1.3) * (1 - ease((t - at(p.set)) / 1.3)); q.position.y = lerp(-.9, hi, w) - (1 - f) * 4; s.rotation.z = t * .18; }; },
  // Three strips that slide against each other.
  waves(g, p) { const c = p.colors || ['#3f8fb0', '#57a9c4', '#86c9d6'], ws = c.map((k, i) => card(g, [[-W / 2 - .1, 0], ...[...Array(61)].map((_, j) => { const u = j / 60; return [(u - .5) * (W + .2), (p.h || .55) - i * .1 + .1 * abs(sin(u * PI * 7 + i))]; }), [W / 2 + .1, 0]], k, {z: i * (p.gap || .45)})); return t => ws.forEach((q, i) => { q.position.x = .16 * sin(t * 1.5 + i * 2); q.position.y = .03 * sin(t * 2.1 + i); }); },
  // A house whose door swings on its hinge at `open`.
  house(g, p) { const c = p.color || '#f3c9a0'; card(g, [[-.95, 0], [-.95, 1.75], [.95, 1.75], [.95, 0], [.38, 0], [.38, 1.32], [-.38, 1.32], [-.38, 0]], c, {d: .08}); card(g, [[-1.2, 1.68], [0, 2.75], [1.2, 1.68]], p.roof || '#cf5f4f', {z: .07}); card(g, disc(.2), '#fff0b8', {y: 2.08, z: .13, d: .03}); mesh(rbox(.8, 1.36, .02, .01), sketching ? '#e9e4d6' : '#6b4636', g, {pos: [0, .68, -.02]});
    const door = group(g, -.38, 0, .08); card(door, [[0, 0], [0, 1.3], [.74, 1.3], [.74, 0]], p.door || '#4f9a94', {d: .05}); mesh(ball(.05), '#ffd76b', door, {pos: [.62, .62, .07]}); return t => { door.rotation.y = -1.95 * back((t - at(p.open)) / .8); }; },
  sign(g, p) { card(g, [[-.06, 0], [-.06, .8], [.06, .8], [.06, 0]], '#9a6a45'); const q = card(g, [[-.8, 0], [-.8, .55], [.62, .55], [.85, .28], [.62, 0]], p.color || '#f0cf96', {y: .7, z: .05}); const tx = paint(512, 200, c => { c.clearRect(0, 0, 512, 200); write(c, p.text || '', 256, 125, p.textSize || 84, '#5a3b28'); }, 5, 0); mesh(new T.PlaneGeometry(1.4, .55), new T.MeshBasicMaterial({map: tx, transparent: true}), q, {pos: [-.05, .27, .056], shadow: false}); },
  // A crumpled ball with a grumpy face, opened out at `unfold`, a paper plane from `fold`, off at `fly`.
  crumple(g, p) { return sheet(g, p); },
};
// The paper ball also works as a prop in the other looks; its times then count from the start of the scene.
PROPS.crumple = (g, p) => { const f = sheet(g, {...p, x: 0, z: 0, flat: true}); g.tick = u => f(u); };
function sheet(g, p) {
  const N = 14, geo = new T.PlaneGeometry(1, 1, N, N).toNonIndexed(), uv = geo.attributes.uv, n = uv.count, r = seeded(77), rough = {}, B = [], F = [], P = [], S = p.size0 || 1;
  const jag = (i, j) => rough[i + ',' + j] ||= [r() - .5, r() - .5, r() - .5];
  for (let k = 0; k < n; k++) {
    const u = uv.getX(k) * 2 - 1, v = uv.getY(k) * 2 - 1, i = Math.round((u + 1) * N / 2), j = Math.round((v + 1) * N / 2), q = jag(i, j);
    const th = u * PI, ph = v * PI / 2 * .98, R = .5 + .11 * q[0] + .04 * sin(i * 2.1 + j * 1.3); B.push([R * cos(ph) * sin(th), .5 + R * sin(ph) * .92, R * cos(ph) * cos(th)]);
    F.push([u * .62, .8 + v * .74, .1 * q[2] + .06 * sin(u * 5 + v * 3)]);
    const a = abs(u), wd = (1 - v) / 2; P.push(a < .16 ? [Math.sign(u) * a * .5 * wd, -.3 * wd * (1 - a / .16), -v * .95] : [Math.sign(u) * (.08 + (a - .16) * .8) * wd, .2 * (a - .16) * wd, -v * .95]);
  }
  const body = new T.Mesh(geo, new T.MeshStandardMaterial({color: p.color || '#fff6e2', roughness: 1, flatShading: true, side: T.DoubleSide})); body.castShadow = body.receiveShadow = true;
  const q = group(g), tilt = group(q); tilt.add(body);
  // Without lights the facets are shaded by hand, with a dark copy behind as the ink line.
  const tint = p.flat && new T.BufferAttribute(new Float32Array(n * 3), 3), base = new T.Color(p.color || '#fff6e2'), line = p.flat && new T.Mesh(geo, new T.MeshBasicMaterial({color: '#3b2a4a', side: T.DoubleSide}));
  if (p.flat) { geo.setAttribute('color', tint); body.material = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}); q.add(line); } q.scale.setScalar(S);
  const face = group(tilt, 0, .55, .62); const eyes = [-1, 1].map(s => mesh(ball(), glow('#2b2230'), face, {pos: [s * .16, 0, 0], scale: [.05, .07, .03], shadow: false})), brows = [-1, 1].map(s => mesh(rbox(.17, .035, .03, .01), glow('#2b2230'), face, {pos: [s * .16, .14, .01], shadow: false})), mouth = mesh(new T.TorusGeometry(.08, .016, 8, 20, PI), glow('#2b2230'), face, {pos: [0, -.2, 0], shadow: false});
  q.where = new T.Vector3(); const home = [p.x || 0, 0, p.z ?? 2];
  const pos = geo.attributes.position;
  const tick = t => {
    const open = ease((t - at(p.unfold)) / 1.0), dart = ease((t - at(p.fold)) / .55), off = clamp((t - at(p.fly)) / (p.for || 3)), sq = sin(PI * clamp((t - at(p.fold)) / .55));
    for (let k = 0; k < n; k++) { const m = i => lerp(lerp(B[k][i], F[k][i], open), P[k][i], dart); pos.setXYZ(k, m(0), m(1), m(2)); } pos.needsUpdate = true; geo.computeVertexNormals();
    if (p.flat) { const m = geo.attributes.normal; for (let k = 0; k < n; k++) { const l = .7 + .3 * abs(m.getX(k) * -.35 + m.getY(k) * .75 + m.getZ(k) * .55); tint.setXYZ(k, base.r * l * l, base.g * l * l, base.b * l); } tint.needsUpdate = true; }
    const calm = max(open, dart), hop = (1 - calm) * .1 * abs(sin(t * 5)) * (sin(t * 1.3) > 0 ? 1 : .2);
    // Facing: the finished plane points along its path; `turn` sets which way it waits.
    const from = [0, dart * (p.rest ?? 1), 0], dst = p.to ? [p.to[0] - home[0], p.to[1], (p.to[2] ?? home[2]) - home[2]] : from, e = off < 1 && p.loop !== false && p.to ? off * off * (3 - 2 * off) : off;
    q.position.set(lerp(from[0], dst[0], e), lerp(from[1], dst[1], e) + (off ? .22 * sin(t * 2.4) * (1 - .3 * off) : dart * .06 * sin(t * 2.2)) + hop + sq * .35, lerp(from[2], dst[2], e));
    q.scale.setScalar(S * (1 + .25 * sq)); tilt.rotation.set(dart * .12, dart * (p.turn ?? 70) * PI / 180 + sq * 2, dart * .12 * sin(t * 1.8)); if (calm < .5) tilt.rotation.z = .07 * sin(t * 2.6) * (1 - calm);
    if (p.flat) { tilt.rotation.x += dart * .42; line.rotation.copy(tilt.rotation); line.scale.set(1.07, 1.06, 1.07); line.position.set(0, -.113 - .06 * lerp(lerp(.5, .8, open), 0, dart), -1.2); /* the camera looks down a little, so further back means lower */ }
    face.visible = dart < .3; face.position.set(0, lerp(.55, .9, open), lerp(.6, .2, open)); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * lerp(.45, -.25, open); }); mouth.rotation.z = open > .5 ? PI : 0; mouth.position.y = open > .5 ? -.12 : -.2;
    eyes.forEach(o => { o.scale.y = .07 * (t % 2.7 < .12 ? .1 : 1); });
  };
  tick.carrier = q; return tick;
}

// ---------------------------------------------------------------- the book
function leaf(flip) { // a sheet that bends along its depth; uv for a ground face or, flipped, a sky face
  const n = 40, geo = new T.PlaneGeometry(W, 1, 1, n), uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i <= n; i++) for (const k of [0, 1]) uv.setY(i * 2 + k, flip ? i / n : 1 - i / n);
  if (flip) geo.index.array.reverse(); // which side is the front
  return {geo, bend(angle, lift = 0) { let y = 0, z = 0; for (let i = 0; i <= n; i++) { for (const k of [0, 1]) pos.setXYZ(i * 2 + k, (k - .5) * W, y + lift, z); const a = angle((i + .5) / n); y += sin(a) * D / n; z += cos(a) * D / n; } pos.needsUpdate = true; geo.computeVertexNormals(); }};
}
const VIEWS = { // where the camera looks, how far away, how high (degrees)
  cover: [[0, .9, 1.9], 21, 50], wide: [[0, 2.15, 1.5], 21.5, 19], mid: [[0, 2.0, 1.7], 18.5, 17], close: [[0, 1.75, 2.2], 14.5, 14], edge: [[0, 1.5, 4.4], 17.5, 24], desk: [[0, 1.45, 5.9], 15, 17],
};
export const VIEW_NAMES = Object.keys(VIEWS);

export async function makeBook(canvas, scenes, cast, env, q, picture) {
  useLook('popup'); const look = LOOKS.popup;
  const R = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true}); R.setSize(1080 * q, 1920 * q, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.05;
  const S = new T.Scene(); S.background = new T.Color('#2f2636'); const paperM = (map, side = T.FrontSide) => new T.MeshStandardMaterial({map, roughness: 1, side});
  // The real room: desk, wall out of focus, lamp.
  const wood = woodTex(); wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2, 2.2);
  const desk = mesh(new T.BoxGeometry(26, .6, 22), new T.MeshStandardMaterial({map: wood, roughness: .62}), S, {pos: [0, -.3, 4]}); desk.castShadow = false;
  const wall = mesh(new T.PlaneGeometry(34, 34), new T.MeshBasicMaterial({map: roomTex()}), S, {pos: [0, 6, -15], shadow: false});
  const amb = new T.HemisphereLight('#dfe6ff', '#8a5c3c', 1.1), key = new T.DirectionalLight('#fff4e4', 1.7); S.add(amb, key); key.position.set(-5, 9, 10); key.target.position.set(0, 0, 2.4); S.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, {left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 28}); key.shadow.radius = 5; key.shadow.bias = -.0005; key.shadow.normalBias = .03;
  const lamp = group(S, 3.0, 0, -1.7), brass = new T.MeshStandardMaterial({color: '#c08a3e', roughness: .35, metalness: .4});
  mesh(cyl(.75, .85, .16), brass, lamp, {pos: [0, .08, 0]}); mesh(cyl(.06, .06, 6.2), brass, lamp, {pos: [0, 3.1, 0]}); const hd = group(lamp, -.45, 6.2, .55); hd.rotation.set(.5, 0, -.5); mesh(new T.CylinderGeometry(.3, .85, .95, 40, 1, true), new T.MeshStandardMaterial({color: '#2f6f68', roughness: .5, side: T.DoubleSide}), hd); const bulb = mesh(ball(.3), new T.MeshBasicMaterial({color: '#fff0c0'}), hd, {pos: [0, -.3, 0], shadow: false});
  const spot = new T.SpotLight('#ffc777', 0, 0, .72, .7, 0); spot.position.set(2.2, 9.2, 6.4); spot.target.position.set(-.1, .3, 3.6); S.add(spot, spot.target); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.camera.near = 1; spot.shadow.camera.far = 20; spot.shadow.bias = -.0006; spot.shadow.normalBias = .03; spot.shadow.radius = 5;
  // The book itself.
  const cov = scenes[0].cover || {title: ''}, book = group(S), leather = new T.MeshStandardMaterial({color: cov.color || '#8f2f3b', roughness: .7});
  mesh(rbox(W + .28, .09, D + .22, .04), leather, book, {pos: [0, .045, D / 2 + .02]}); mesh(new T.BoxGeometry(W, H - .1, D), mat('#efe4cb'), book, {pos: [0, .09 + (H - .1) / 2, D / 2]}); for (let i = 1; i < 6; i++) mesh(new T.BoxGeometry(W + .012, .008, D + .012), mat('#cdbf9f'), book, {pos: [0, .09 + i * (H - .1) / 6, D / 2], shadow: false});
  const board = group(book, 0, H, 0), slab = mesh(rbox(W + .28, .09, D + .22, .04), leather, board, {pos: [0, .075, D / 2 + .02]}); const front = leaf(false); front.bend(() => 0, .124); mesh(front.geo, paperM(coverTex(cov)), board, {shadow: false}); front.geo.scale(1.03, 1, 1.02);
  mesh(cyl(.13, .13, W + .28), leather, book, {pos: [0, .2, -.06], rot: [0, 0, PI / 2]});
  const skyFace = leaf(true); skyFace.bend(() => 0, .02); const sky = mesh(skyFace.geo, paperM(null), board), groundFace = leaf(false); groundFace.bend(() => 0, H + .004); const ground = mesh(groundFace.geo, paperM(null), book); ground.castShadow = false;
  const fA = leaf(false), fB = leaf(true), sA = mesh(fA.geo, paperM(null), book), sB = mesh(fB.geo, paperM(null), book);
  // Four slats that roll over: day on one side, night on the other.
  const slats = [0, 1, 2, 3].map(i => { const g = group(board, 0, -.03, (i + .5) * D / 4), mk = back => { const geo = new T.PlaneGeometry(W, D / 4 * .985), uv = geo.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, (i + uv.getY(k)) / 4); const m = mesh(geo, paperM(null), g, {rot: [PI / 2, 0, 0]}); if (back) { m.rotation.x = -PI / 2; m.position.y = .01; for (let k = 0; k < 4; k++) { uv.setX(k, uv.getX(k)); uv.setY(k, (2 * i + 1) / 4 - uv.getY(k)); } } else m.position.y = -.01; return m; }; return {g, a: mk(false), b: mk(true)}; });

  const skies = {}, tex = n => skies[n] ||= skyTex(n), pages = [];
  scenes.forEach((s, si) => {
    if (!s.spread) return;
    const p = s.spread, root = group(book, 0, H, 0), first = !pages.length, t0 = s.start + (first ? (s.cover?.open ?? .1) + .55 : TURN * .72);
    const pg = {s: p, start: s.start, root, sky: tex(p.sky || 'day'), sky2: p.skyTo && tex(p.skyTo), ground: groundTex(p), pieces: []};
    (p.pieces || []).forEach((e, k) => {
      e.t0 = t0; const g = group(root, e.x || 0, e.y && !PIECES[e.kind] ? e.y : 0, e.z ?? 1), hinge = group(g); if (e.kind !== 'crumple') g.rotation.y = (e.turn || 0) * PI / 180; if (e.size) g.scale.setScalar(e.size); sketching = !!e.sketch;
      const tick = PIECES[e.kind] ? PIECES[e.kind](hinge, e) : (PROPS[e.kind](hinge, e), hinge.tick && (t => hinge.tick(t - s.start, t))); sketching = false;
      pg.pieces.push({e, g, hinge, tick, from: e.pop ?? t0 + k * .09, flat: ['sun', 'cloud', 'moon', 'stars'].includes(e.kind)});
    });
    pages.push(pg);
  });
  pages.forEach((p, i) => { p.end = pages[i + 1]?.start ?? 1e9; });
  const cues = scenes.map((s, i) => ({s, page: pages.filter(p => p.start <= s.start).at(-1), actors: Object.entries(s.place || {}).map(([id, p], k) => { const a = new Actor(book, cast[id], p, (s.do || []).filter(d => d.who === id), k); a.k0 = p.size || 1; return a; })}));
  // Things that live on the desk, outside the story.
  const wares = [];
  for (const d of scenes[0].desk || []) {
    const g = group(S, d.x || 0, 0, d.z || 0); g.rotation.y = (d.turn || 0) * PI / 180; if (d.size) g.scale.setScalar(d.size); wares.push(g);
    if (d.kind === 'page') { const img = await picture(d.image), t = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.needsUpdate = true; const h = d.h || 3, w = h * img.naturalWidth / img.naturalHeight; mesh(new T.BoxGeometry(w + .06, .05, h + .06), mat('#fffdf8'), g, {pos: [0, .025, 0]}); mesh(new T.PlaneGeometry(w, h), paperM(t), g, {pos: [0, .054, 0], rot: [-PI / 2, 0, 0], shadow: false}); }
    else if (d.kind === 'pencil') { mesh(cyl(.07, .07, 2.4, 6), '#e9a83c', g, {pos: [0, .07, 0], rot: [0, 0, PI / 2]}); mesh(new T.ConeGeometry(.07, .26, 6), '#f0d3a4', g, {pos: [-1.33, .07, 0], rot: [0, 0, PI / 2]}); mesh(cyl(.072, .072, .16), '#e07a80', g, {pos: [1.27, .07, 0], rot: [0, 0, PI / 2]}); }
    else if (d.kind === 'mug') { const c = d.color || '#3f7f86'; mesh(new T.CylinderGeometry(.5, .45, 1.05, 40, 1, true), new T.MeshStandardMaterial({color: c, roughness: .3, side: T.DoubleSide}), g, {pos: [0, .53, 0]}); mesh(cyl(.47, .47, .02), '#5b3524', g, {pos: [0, .9, 0]}); mesh(new T.TorusGeometry(.27, .07, 12, 30), c, g, {pos: [.55, .52, 0]}); }
    else PROPS[d.kind](g, d);
  }
  const rs = seeded(9), bits = [...Array(34)].map(() => ({m: mesh(new T.PlaneGeometry(.09, .09), Object.assign(new T.MeshBasicMaterial({color: ['#ffe08a', '#fff6d6', '#ffb27a'][Math.floor(rs() * 3)]}), {side: T.DoubleSide}), book, {shadow: false}), a: rs() * 2 * PI, v: 1.6 + rs() * 2.4, r: .4 + rs() * 1.5, d: rs() * .35}));
  const cam = new T.PerspectiveCamera(24, 1080 / 1920, .5, 90), look3 = new T.Vector3();
  const view = s => { const [c, d, el] = VIEWS[s.view || (s.cover && !s.spread ? 'cover' : 'mid')]; return {c: [c[0] + (s.lookx || 0), c[1] + (s.looky || 0), c[2]], d: d / (s.zoom || 1), el}; };
  let level = .35; const lamps = scenes.map(s => { const from = level; if (s.lamp) level = s.lamp.to ?? 1; return {from, to: level, at: s.start + (s.lamp?.at ?? 0), len: s.lamp?.for ?? 1.2}; });

  return t => {
    const i = max(0, scenes.findIndex((s, k) => t < s.end || k === scenes.length - 1)), s = scenes[i], u = t - s.start, len = s.end - s.start;
    const k = max(0, pages.findLastIndex(p => t >= p.start)), pg = pages[k], old = k ? pages[k - 1] : null, opens = pages[0].start + (scenes.find(q => q.spread).cover?.open ?? .1);
    // The first page is met by lifting the cover, every later one by turning a sheet.
    const lid = ease((t - opens) / OPEN), pu = old ? clamp((t - pg.start - .28) / (TURN - .28)) : 1, turning = pu < 1;
    board.rotation.x = -UP * (lid + .035 * sin(PI * lid) * lid) - .0; board.position.y = H;
    const below = !turning || pu > .02;
    ground.material.map = (below ? pg : old).ground; const cur = turning ? old : pg, slat = cur.sky2 && lid > .98; sky.material.map = slat ? cur.sky2 : cur.sky;
    slats.forEach((q, n) => { q.g.visible = !!slat; if (!slat) return; q.a.material.map = cur.sky; q.b.material.map = cur.sky2; q.g.rotation.x = PI * ease((t - (cur.s.skyAt ?? cur.start + 2) - n * .16) / .7); });
    sA.visible = sB.visible = turning; if (turning) { sA.material.map = old.ground; sB.material.map = pg.sky; const a = x => UP * ease(clamp(pu * 1.65 - .65 * (1 - x) ** 1.2)) + .25 * sin(PI * pu) * (x - .3); fA.bend(a, H + .012); fB.bend(a, H + .008); }
    [ground, sky, sA, sB, ...slats.flatMap(q => [q.a, q.b])].forEach(m => { if (m.material.map && !m.material.ready) { m.material.needsUpdate = true; m.material.ready = true; } });
    pages.forEach((p, n) => {
      const live = p === pg && lid > .12, leaving = p === old && t - pg.start < .42; p.root.visible = live && (below || !old) || leaving; if (!p.root.visible) return;
      p.pieces.forEach(({e, g, hinge, tick, from, flat}) => { const f = leaving ? 1 - ease((t - pg.start) / .36) : back((t - from) / .6); if (!flat) { hinge.rotation.x = (1 - f) * PI / 2 * .985; hinge.scale.z = lerp(.15, 1, clamp(f)); g.position.y = (e.y && !PIECES[e.kind] ? e.y : 0) + .02 * (1 - clamp(f)); } if (tick) tick(t, clamp(f)); });
    });
    const e = env ? env[Math.round(t * 30)] || 0 : .5 + .5 * sin(t * 13) * sin(t * 5.3);
    // Dolls are flattened like cut-outs while they belong to the page, and fill out when they leap off it.
    const showing = old && t - pg.start < .42 && i ? i - 1 : i;
    cues.forEach((c, n) => c.actors.forEach(a => {
      a.root.visible = n === showing && (c.page !== pages[0] || lid > .3); if (!a.root.visible) return;
      const lt = n === i ? u : scenes[n].end - scenes[n].start - .01; a.update(lt, n === i ? e : 0); const leap = a.acts.find(d => d.do === 'leap'), real = c.s.place && a.place.real ? 1 : leap ? ease((lt - leap.at) / leap.for) : 0;
      a.root.position.y += H * (1 - real); const fresh = c.s.spread, born = c.page.pieces[0]?.from ?? c.page.start, f = n !== i ? 1 - ease((t - pg.start) / .36) : fresh ? back((t - (a.place.at != null ? c.s.start + a.place.at : born + .15)) / .6) : 1;
      a.root.scale.set(a.k0, a.k0, a.k0 * lerp(.55, 1, real) * lerp(.2, 1, clamp(f))); a.root.rotation.order = 'XYZ'; a.root.rotation.x = (1 - f) * PI / 2 * .97; a.root.visible = f > .01;
      const ride = a.acts.find(d => d.do === 'ride' && lt >= d.at && lt <= d.at + d.for); if (ride) { const pc = c.page.pieces.find(x => x.tick?.carrier); if (pc) { pc.hinge.updateWorldMatrix(true, true); const w = pc.tick.carrier.getWorldPosition(new T.Vector3()); a.root.position.set(w.x + (ride.x || 0), w.y - .22 * a.k0 + (ride.y || 0), w.z + (ride.z || 0)); } }
    }));
    bits.forEach(b => { const w = t - opens - .75 - b.d, on = w > 0 && w < 1.7; b.m.visible = on; if (on) { b.m.position.set(b.r * w * cos(b.a) * 1.3, H + .5 + b.v * w - 1.1 * w * w, 2 + b.r * w * sin(b.a)); b.m.rotation.set(w * 5 + b.a, w * 4, 0); b.m.scale.setScalar(sin(PI * w / 1.7)); } });
    const L = lamps[i], on = lerp(L.from, L.to, ease((t - L.at) / L.len)); spot.intensity = 4.2 * on; bulb.material.color.setRGB(lerp(.5, 1.6, on), lerp(.42, 1.35, on), lerp(.3, .9, on)); amb.intensity = lerp(2.3, 1.5, on); key.intensity = lerp(2.9, 1.7, on); wall.material.color.setScalar(lerp(1.15, .6, on));
    const a = i ? view(scenes[i - 1]) : view({view: 'cover'}), b = view(s), w = i ? ease(u / 1.25) : ease((t - opens + .15) / 1.9), mix = (x, y) => lerp(x, y, w), push = 1 - .05 * ease(u / len), el = mix(a.el, b.el) * PI / 180, d = mix(a.d * .95, b.d * push), yaw = (s.orbit ?? 5) * PI / 180 * sin(t * .35);
    look3.set(...[0, 1, 2].map(n => mix(a.c[n], b.c[n]))); cam.position.set(look3.x + d * cos(el) * sin(yaw), look3.y + d * sin(el), look3.z + d * cos(el) * cos(yaw)); cam.lookAt(look3); R.render(S, cam);
  };
}

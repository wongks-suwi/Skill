// The `sitcom` look: flat colour, thick ink lines that "boil", fast cuts and a fridge that opens on other worlds.
// Plain 2D canvas, 1080x1920. World units are pixels of the wide shot; feet stand near y 1430, sets run x -260..1340.
const {sin, cos, PI, abs, max, min, floor, hypot} = Math, TAU = PI * 2, INK = '#1b1420';
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = x => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x * x; };
const hash = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
let g, boil = 0, seed = 0, T = 0, far = false; // far: drawing the set, which gets thinner, softer lines than the cast
const HAZE = {kitchen: 'rgba(255,226,170,.42)', jelly: 'rgba(255,236,190,.38)', cats: 'rgba(48,58,130,.42)', sauce: 'rgba(226,84,84,.36)'}, SOFT = {kitchen: '#8a5a3a', jelly: '#7a5aa8', cats: '#1d2354', sauce: '#7a1a2c'};
let soft = INK;

// ---------------------------------------------------------------- pen
const jit = a => (hash(++seed * 1.37 + boil * 91.3) - .5) * 2 * a;
function trace(p, {smooth, open, amp = 2.2} = {}) {
  let q = p;
  if (!smooth) { q = []; p.forEach(([x, y], i) => { q.push([x, y]); if (open && i === p.length - 1) return; const [a, b] = p[(i + 1) % p.length], n = floor(hypot(a - x, b - y) / 110); for (let k = 1; k <= n; k++) q.push([lerp(x, a, k / (n + 1)), lerp(y, b, k / (n + 1))]); }); }
  q = q.map(([x, y]) => [x + jit(amp), y + jit(amp)]); g.beginPath(); const n = q.length;
  if (smooth && !open) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(q[n - 1], q[0])); q.forEach((a, i) => g.quadraticCurveTo(...a, ...m(a, q[(i + 1) % n]))); }
  else if (smooth) { g.moveTo(...q[0]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q[n - 1]); }
  else q.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a));
  if (!open) g.closePath();
}
function shape(p, fill, o = {}) {
  const {lw = 7, shade, ink = INK} = o; trace(p, o); if (fill) { g.fillStyle = fill; g.fill(); }
  if (shade) { const xs = p.map(a => a[0]), ys = p.map(a => a[1]), a = min(...xs), b = max(...xs), c = min(...ys), d = max(...ys); g.save(); g.clip(); g.fillStyle = 'rgba(20,0,40,.17)'; g.fillRect(lerp(a, b, shade === true ? .7 : shade), c - 20, b - a + 40, d - c + 40); g.restore(); }
  if (lw) { if (shade) { seed -= 0; } g.strokeStyle = far && ink === INK ? soft : ink; g.lineWidth = far ? lw * .6 : lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
}
const poly = (p, f, o) => shape(p, f, o), blob = (p, f, o) => shape(p, f, {smooth: true, ...o});
const oval = (x, y, a, b, f, o) => blob([...Array(12)].map((_, i) => [x + a * 1.035 * cos(i / 12 * TAU), y + b * 1.035 * sin(i / 12 * TAU)]), f, o);
const rect = (x, y, w, h, f, o = {}) => { const r = min(o.r ?? 8, w / 2, h / 2), c = r * .3; poly(r < 2 ? [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] : [[x + r, y], [x + w - r, y], [x + w - c, y + c], [x + w, y + r], [x + w, y + h - r], [x + w - c, y + h - c], [x + w - r, y + h], [x + r, y + h], [x + c, y + h - c], [x, y + h - r], [x, y + r], [x + c, y + c]], f, o); };
const line = (p, w = 6, c = INK, smooth = true) => { trace(p, {smooth: smooth && p.length > 2, open: true, amp: 1.6}); g.strokeStyle = far && c === INK ? soft : c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const tube = (p, w, c) => { const k = seed; line(p, w + 13); seed = k; line(p, w, c); };
const word = (s, x, y, size, c = INK, o = {}) => { g.save(); g.translate(x, y); g.rotate(o.r || 0); g.font = `600 ${size}px Mitr`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.ew || 12; g.strokeText(s, 0, 0); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
const at = (x, y, s, f, r = 0, sx = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s * sx, s); f(); g.restore(); };
const fillAll = (c, y = -300, h = 2700) => { g.fillStyle = c; g.fillRect(-700, y, 2500, h); };
const none = {lw: 0};

// ---------------------------------------------------------------- things
function bottle(x, y, s, {liquid = '#c9722b', cap = '#ffd23f', label = '#fff4d6', fish = true, r = 0} = {}) { // base at x,y; 200 tall
  at(x, y, s, () => { blob([[-42, 0], [42, 0], [46, -30], [45, -100], [38, -128], [18, -146], [16, -180], [-16, -180], [-18, -146], [-38, -128], [-45, -100], [-46, -30]], liquid, {shade: true}); rect(-20, -206, 40, 32, cap, {r: 6}); rect(-44, -98, 88, 62, label, {r: 3, lw: 5}); if (fish) { oval(-6, -67, 20, 12, '#3a9fc0', {lw: 4, amp: 1}); poly([[12, -67], [28, -80], [28, -54]], '#3a9fc0', {lw: 4, amp: 1}); } line([[-28, -110], [-26, -122]], 5, '#ffffffaa'); }, r);
}
function swirl(R, c = ['#ff4fa3', '#ffb13d', '#42e8e0', '#7a4dff']) { // a turning spiral, centred on 0,0
  const n = 8; g.fillStyle = c[0]; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  for (let i = 0; i < n; i++) { g.beginPath(); for (let k = 0; k <= 14; k++) { const q = k / 14, a = i / n * TAU + T * 2.4 + (1 - q) * 3.4; g.lineTo(q * R * cos(a), q * R * sin(a)); } for (let k = 14; k >= 0; k--) { const q = k / 14, a = (i + .55) / n * TAU + T * 2.4 + (1 - q) * 3.4; g.lineTo(q * R * cos(a), q * R * sin(a)); } g.fillStyle = c[1 + i % 3]; g.fill(); }
  const w = g.createRadialGradient(0, 0, 0, 0, 0, R * .45); w.addColorStop(0, '#ffffff'); w.addColorStop(1, '#ffffff00'); g.fillStyle = w; g.beginPath(); g.arc(0, 0, R * .45, 0, TAU); g.fill();
}
function fridge(x, y, s, open = 1) { // the way between worlds; base centre at x,y; 760 tall
  at(x, y, s, () => {
    if (open > .02) { const w = g.createRadialGradient(0, -400, 60, 0, -400, 640); w.addColorStop(0, `rgba(255,150,230,${.75 * open})`); w.addColorStop(1, 'rgba(120,230,255,0)'); g.fillStyle = w; g.fillRect(-660, -1060, 1320, 1320); }
    rect(-140, -26, 40, 30, '#4a4458'); rect(100, -26, 40, 30, '#4a4458'); rect(-170, -760, 340, 740, '#8ee0cf', {r: 44, lw: 9, shade: .8});
    word('เย็นเจี๊ยบ', 0, -716, 40, '#1d6f68'); rect(-138, -676, 276, 620, '#372a55', {r: 20});
    g.save(); g.beginPath(); g.roundRect(-132, -670, 264, 608, 18); g.clip(); g.translate(0, -366); if (open > .02) swirl(380); else { g.fillStyle = '#cfeef2'; g.fillRect(-140, -320, 280, 640); } g.restore();
    for (let i = 0; i < 12; i++) { const k = (T * .7 + hash(i)) % 1, a = hash(i + 40) * TAU; if (open > .02) oval(cos(a) * lerp(90, 330, k), -400 + sin(a) * lerp(120, 460, k), 9 * (1 - k) + 2, 9 * (1 - k) + 2, ['#fff', '#ffd23f', '#42e8e0'][i % 3], {lw: 3, amp: 1}); }
    const w = lerp(276, 96, open); poly([[-138, -684], [-138 - w * (open > .5 ? 1 : -1), -720 * 1.0 + 20], [-138 - w * (open > .5 ? 1 : -1), -20], [-138, -50]], '#a6ecdc', {lw: 9, shade: open < .5 && .8});
    if (open > .5) { for (const v of [-600, -430, -250]) { poly([[-150, v + 60], [-226, v + 66], [-226, v + 92], [-150, v + 84]], '#fff', {lw: 5}); oval(-206, v + 40, 16, 24, '#ffd9a0', {lw: 5}); oval(-170, v + 42, 13, 20, '#f2695c', {lw: 5}); } } else rect(96, -470, 20, 150, '#fff4d6', {r: 10});
    rect(60, -748, 30, 22, '#ffd23f', {r: 3, lw: 4}); oval(130, -560, 13, 13, '#f2695c', {lw: 4}); oval(136, -500, 12, 12, '#ffd23f', {lw: 4});
  });
}
const steam = (x, y, s = 1) => { for (let i = 0; i < 3; i++) { const u = (T * .6 + i / 3) % 1; g.globalAlpha = .8 * (1 - u); line([0, 1, 2, 3].map(k => [x + i * 34 * s - 34 * s + 14 * s * sin(k * 1.8 + T * 4 + i), y - u * 130 * s - k * 22 * s]), 7, '#fff'); } g.globalAlpha = 1; };
const plant = (x, y, s, pot = '#e2714a', leaf = '#4fae5a') => at(x, y, s, () => { for (let i = 0; i < 9; i++) { const a = (i - 4) * .3 + .04 * sin(T * 2 + i), l = 190 - abs(i - 4) * 14; blob([[0, -90], [sin(a) * l * .5 - cos(a) * 20, -90 - cos(a) * l * .5 - sin(a) * 20], [sin(a) * l, -90 - cos(a) * l], [sin(a) * l * .5 + cos(a) * 20, -90 - cos(a) * l * .5 + sin(a) * 20]], i % 2 ? leaf : shadeOf(leaf), {lw: 6}); } poly([[-62, -100], [62, -100], [46, 0], [-46, 0]], pot, {shade: true}); rect(-70, -120, 140, 30, pot); });
const shadeOf = (c, k = .82) => '#' + [1, 3, 5].map(i => floor(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const jar = (x, y, s, c, lid = '#e5533d') => at(x, y, s, () => { rect(-34, -86, 68, 86, c, {r: 14, lw: 6, shade: true}); rect(-30, -104, 60, 22, lid, {r: 5, lw: 6}); rect(-22, -60, 44, 30, '#fff4d6', {r: 3, lw: 4}); });

// ---------------------------------------------------------------- people: p = pose, feet at 0,0
function arm(sx, sy, hx, hy, w, c, skin, bend = 1, sleeve = 1) {
  const d = hypot(hx - sx, hy - sy) || 1, k = max(20, 150 - d * .35) * bend, ex = (sx + hx) / 2 + (hy - sy) / d * k, ey = (sy + hy) / 2 - (hx - sx) / d * k;
  const pts = [[sx, sy], [ex, ey], [hx, hy]]; tube(pts, w, sleeve ? c : skin); oval(hx, hy, w * .72, w * .68, skin, {lw: 6}); line([[hx - w * .2, hy - w * .1], [hx + w * .1, hy + w * .28]], 4);
}
const legs = (p, x, h, w, c, foot) => [-1, 1].forEach(s => { const a = p.walk ? sin(p.walk + (s > 0 ? PI : 0)) : 0, fx = s * x + a * 46, fy = -max(0, p.walk ? cos(p.walk + (s > 0 ? PI : 0)) : 0) * 34; tube([[s * x * .8, -h], [s * x + a * 24, -h / 2 + fy * .5], [fx, fy - 16]], w, c); foot(fx, fy); });
const sweat = (r, y, n = 5) => { for (let i = 0; i < n; i++) { const u = (T * 1.5 + i / n) % 1, s = i % 2 ? 1 : -1, x = s * (r + u * 80), v = y - 60 * sin(u * PI) + i * 18; blob([[x, v - 20], [x + 11, v + 4], [x, v + 14], [x - 11, v + 4]], '#aee8ff', {lw: 5, amp: 1}); } };
function mouth(x, y, w, o, sad, c = '#7a1f35') { // o = how open
  if (o < .12) return line([[x - w, y + sad * 10], [x, y - sad * 10], [x + w, y + sad * 10]], 8);
  blob([[x - w, y - 6], [x, y - 14 - o * 8], [x + w, y - 6], [x + w * .8, y + 26 * o + 12], [x, y + 58 * o + 8], [x - w * .8, y + 26 * o + 12]], c, {lw: 8}); if (o > .3) { rect(x - w * .55, y - 10 - o * 5, w * 1.1, 15, '#fff', {r: 4, lw: 4}); oval(x, y + 40 * o, w * .42, 12 * o + 3, '#f27a86', {lw: 0}); }
}
const eye = (x, y, a, b, lid, px, py, r, skin) => { oval(x, y, a, b, '#fff', {lw: 7}); const blink = (T * .37 + .3) % 1 > .965 ? 1 : lid; oval(x + px * (a - r - 4), y + py * (b - r - 4), r, r, INK, none); if (blink > .03) { g.save(); g.beginPath(); g.ellipse(x, y, a + 5, b + 5, 0, 0, TAU); g.clip(); g.fillStyle = skin; g.fillRect(x - a - 8, y - b - 8, a * 2 + 16, (b * 2 + 12) * blink + 2); g.restore(); const v = y - b + b * 2 * blink; line([[x - a * 1.02, v], [x + a * 1.02, v]], 7); oval(x, y, a, b, null, {lw: 7}); } };
const KINDS = {
  uncle(p) { // deadpan, curly perm, vest and sarong
    const S = '#d99a6c', D = '#b5784f', L = p.look; legs(p, 58, 130, 40, S, (x, y) => { rect(x - 38, y - 18, 100, 20, '#3f6fd0', {r: 9}); line([[x + 4, y - 20], [x + 30, y - 44], [x + 50, y - 18]], 9, '#ffd23f'); });
    arm(p.back.sx - 118, -540, p.L[0], p.L[1], 46, S, S, 1, 0);
    const sar = [[-132, -372], [132, -372], [150, -240], [138, -96], [-138, -96], [-150, -240]]; poly(sar, '#c23b4e', {lw: 8}); g.save(); trace(sar, {amp: 0}); g.clip(); for (let i = -3; i < 4; i++) { g.fillStyle = '#f4d9a6'; g.fillRect(i * 48 - 5, -380, 10, 300); g.fillStyle = '#4c2a6b88'; g.fillRect(i * 48 + 14, -380, 14, 300); } for (let i = 0; i < 6; i++) { g.fillStyle = '#f4d9a6'; g.fillRect(-160, -350 + i * 50, 320, 9); g.fillStyle = '#4c2a6b88'; g.fillRect(-160, -332 + i * 50, 320, 13); } g.restore(); poly(sar, null, {lw: 8});
    blob([[-96, -590], [0, -606], [96, -590], [136, -500], [158, -390], [120, -340], [0, -326], [-120, -340], [-158, -390], [-136, -500]], '#f7f3e6', {lw: 9, shade: .74}); blob([[-52, -600], [0, -604], [52, -600], [34, -540], [0, -522], [-34, -540]], S, {lw: 7}); line([[-14, -420], [0, -412], [14, -420]], 5, '#b9b3a4'); rect(-34, -386, 58, 40, '#c23b4e', {r: 10});
    at(0, -590, 1, () => { // head
      const H = '#5b4a66'; for (const [x, y, r] of [[-128, -110, 46], [128, -110, 46], [-134, -170, 50], [134, -170, 50]]) oval(x, y, r, r, H, {lw: 8});
      for (const [x, y, r] of [[-96, -240, 56], [-30, -276, 60], [44, -274, 60], [102, -236, 54]]) oval(x, y, r, r, H, {lw: 8}); if (p.bottle !== 0) bottle(26, -268, .82, {r: .16 + .03 * sin(T * 5)}); for (const [x, y, r] of [[-62, -232, 48], [8, -246, 52], [70, -230, 48]]) oval(x, y, r, r, H, {lw: 7});
      for (let i = 0; i < 9; i++) { const x = -110 + i * 28, y = -238 - 26 * sin(i / 8 * PI) + (i % 2) * 22; line([[x - 12, y], [x, y - 12], [x + 10, y], [x, y + 8]], 5, '#8f7b9c'); }
      blob([[-112, -196], [0, -216], [112, -196], [126, -120], [128, -50], [84, 14], [0, 30], [-84, 14], [-128, -50], [-126, -120]], S, {lw: 9, shade: .8});
      g.save(); g.globalAlpha = .55; blob([[-88, -58], [0, -46], [88, -58], [92, -20], [60, 12], [0, 20], [-60, 12], [-92, -20]], D, none); g.restore();
      eye(-48 + L * 22, -118 + p.nod, 44, 36, p.lid, p.px, p.py, 10, D); eye(50 + L * 22, -118 + p.nod, 44, 36, p.lid, p.px, p.py, 10, D); for (const s of [-1, 1]) line([[s * 50 - 46 + L * 22, -160 - p.brow * 26 + (s < 0 ? 4 : 0)], [s * 50 + L * 22, -172 - p.brow * 30], [s * 50 + 46 + L * 22, -160 - p.brow * 26 + (s > 0 ? 4 : 0)]], 20, '#3d3048'); for (const s of [-1, 1]) line([[s * 50 - 24 + L * 22, -72], [s * 50 + 22 + L * 22, -72]], 4);
      mouth(L * 26, -6, 34, p.mouth, p.smile ? -1 : .7); blob([[L * 26 - 74, -22], [L * 26 - 40, -50], [L * 26, -42], [L * 26 + 40, -50], [L * 26 + 74, -22], [L * 26 + 30, -20], [L * 26, -24], [L * 26 - 30, -20]], '#3d3048', {lw: 5}); oval(L * 36, -64, 32, 26, '#e8a57b', {lw: 7});
      if (p.mouth < .4) line([[L * 26 + 30, 0], [L * 26 + 96, 16]], 7, '#f0d9a0');
    }, p.tilt);
    arm(118, -540, p.R[0], p.R[1], 46, S, S, -1, 0);
  },
  nephew(p) { // all nerves: long neck, wide eyes, big hoodie
    const S = '#f0bd8f', D = '#cf9468', C = '#ff8a2b', L = p.look; legs(p, 42, 300, 26, S, (x, y) => { rect(x - 17, y - 82, 34, 56, x < 0 ? '#fff' : '#42c7bd', {r: 6, lw: 6}); blob([[x - 30, y - 34], [x + 14, y - 38], [x + 62, y - 14], [x + 60, y], [x - 32, y]], '#f7f3e6', {lw: 7}); line([[x - 28, y - 8], [x + 58, y - 8]], 5, '#e5533d'); });
    poly([[-82, -380], [82, -380], [92, -236], [8, -232], [0, -290], [-8, -232], [-92, -236]], '#3f5fb0', {lw: 8}); arm(-84, -590, p.L[0], p.L[1], 36, C, S, 1); tube([[0, -660], [0, -610]], 40, S);
    blob([[-70, -640], [0, -652], [70, -640], [104, -560], [108, -430], [92, -352], [0, -342], [-92, -352], [-108, -430], [-104, -560]], C, {lw: 9, shade: .72}); blob([[-66, -642], [0, -600], [66, -642], [40, -604], [0, -584], [-40, -604]], shadeOf(C), {lw: 6}); poly([[-58, -440], [58, -440], [76, -372], [-76, -372]], shadeOf(C, .9), {lw: 6}); line([[-18, -606], [-20, -550]], 6, '#fff'); line([[18, -606], [20, -540]], 6, '#fff'); word('ก', 0, -500, 60, '#fff', {edge: INK, ew: 9});
    at(0, -660, 1, () => {
      const H = '#16706e'; for (const s of [-1, 1]) oval(s * 102, -98, 24, 32, S, {lw: 7});
      blob([[-88, -180], [0, -204], [88, -180], [104, -100], [88, -20], [44, 22], [0, 30], [-44, 22], [-88, -20], [-104, -100]], S, {lw: 9, shade: .78});
      const q = p.panic * 16 * sin(T * 40); poly([[-110, -120], [-140, -186 - q], [-104, -190], [-128, -262 + q], [-70, -232], [-62, -300 - q], [-16, -246], [22, -316 + q], [42, -244], [100, -284 - q], [92, -214], [142, -206 + q], [108, -120], [78, -168], [44, -146], [12, -174], [-24, -146], [-58, -172], [-84, -142]], H, {lw: 9});
      const e = 1 + p.panic * .14; eye(-46 + L * 20, -92, 46 * e, 54 * e, p.lid, p.px, p.py, 9, D); eye(48 + L * 20, -92, 46 * e, 54 * e, p.lid, p.px, p.py, 9, D);
      for (const s of [-1, 1]) line([[s * 78 + L * 20, -146 - p.brow * 8], [s * 46 + L * 20, -164 - p.brow * 16], [s * 18 + L * 20, -172 - p.brow * 22]], 11, H); line([[L * 30 - 6, -44], [L * 30 + 12, -30], [L * 30 - 8, -26]], 7); mouth(L * 24, -4, 34 + p.panic * 10, p.mouth, .9); if (p.panic > .3) sweat(100, -150);
    }, p.tilt);
    arm(84, -590, p.R[0], p.R[1], 36, C, S, -1);
  },
  soy(p) { // a sauce bottle with opinions
    legs(p, 44, 120, 22, '#3a2430', (x, y) => blob([[x - 26, y - 26], [x + 18, y - 28], [x + 48, y - 10], [x + 46, y], [x - 28, y]], '#e5533d', {lw: 7})); arm(-120, -300, p.L[0], p.L[1], 22, '#3a2430', '#fff', 1);
    blob([[-128, -100], [128, -100], [138, -170], [134, -390], [104, -470], [52, -520], [48, -610], [-48, -610], [-52, -520], [-104, -470], [-134, -390], [-138, -170]], '#4a2433', {lw: 9, shade: .78}); rect(-60, -690, 120, 90, '#e5533d', {r: 12, lw: 9}); rect(-122, -262, 244, 140, '#ffe9b0', {r: 6}); word('ซีอิ๊ว', 0, -192, 78, '#a3202f');
    line([[-104, -420], [-112, -360], [-112, -300]], 10, '#ffffff88'); eye(-48 + p.look * 20, -400, 42, 46, p.lid, p.px, p.py, 10, '#6b3a4c'); eye(48 + p.look * 20, -400, 42, 46, p.lid, p.px, p.py, 10, '#6b3a4c'); line([[-88, -466], [-22, -446]], 13, '#ffe9b0'); line([[88, -466], [22, -446]], 13, '#ffe9b0'); mouth(p.look * 20, -318, 32, p.mouth, 1); arm(120, -300, p.R[0], p.R[1], 22, '#3a2430', '#fff', -1);
  },
};

// Acting: each action bends the pose while its weight w is up. u = seconds since it began.
const REST = {uncle: {L: [-150, -350], R: [150, -350], lid: .5, brow: 0, px: 0, py: 0}, nephew: {L: [-96, -380], R: [96, -380], lid: 0, brow: .3, px: 0, py: 0}, soy: {L: [-150, -190], R: [150, -190], lid: .25, brow: 0, px: 0, py: 0}};
const ACTIONS = {
  panic(P, u, w, k) { const h = P.kind === 'uncle' ? -680 : P.kind === 'soy' ? -520 : -860; mix(P, 'L', [-190 + 40 * sin(u * 23), h + 60 * sin(u * 19)], w); mix(P, 'R', [190 + 40 * sin(u * 21 + 1), h + 60 * cos(u * 20)], w); P.panic = max(P.panic, w); P.brow += w; P.x += w * 5 * sin(u * 47); P.tilt += w * .07 * sin(u * 13); P.jump += w * 34 * abs(sin(u * 9)); P.open = max(P.open, .35 * w); },
  point(P, u, w, k) { mix(P, 'R', [k.up ? 120 : 270, k.up ? P.top - 60 : -560 + 8 * sin(u * 9)], w); P.look = lerp(P.look, .8, w); P.px = lerp(P.px, .7, w); },
  you(P, u, w) { mix(P, 'R', [96, -470 + 12 * sin(u * 8)], w); P.lean += .05 * w; P.brow += .5 * w; },
  shrug(P, u, w) { mix(P, 'L', [-230, -520], w); mix(P, 'R', [230, -520], w); P.squash += .04 * w; P.brow += .6 * w; P.tilt += .08 * w; },
  think(P, u, w) { mix(P, 'R', [60, P.kind === 'uncle' ? -580 : -650], w); P.px = lerp(P.px, .5, w); P.py = lerp(P.py, -.7, w); P.tilt -= .06 * w; },
  lookup(P, u, w) { P.py = lerp(P.py, -1, w); P.lid = lerp(P.lid, .12, w); P.brow += .9 * w; P.tilt -= .03 * w; },
  stare(P, u, w) { P.px = lerp(P.px, 0, w); P.lid = lerp(P.lid, .56, w); P.look = lerp(P.look, 0, w); },
  peek(P, u, w, k) { P.look = lerp(P.look, k.side === 'left' ? -1 : 1, w); P.px = lerp(P.px, k.side === 'left' ? -.9 : .9, w); P.lean += (k.side === 'left' ? -.05 : .05) * w; },
  grab(P, u, w) { mix(P, 'R', [250, -430], w); mix(P, 'L', [40, -400], w); P.lean += .05 * w; P.look = lerp(P.look, .8, w); },
  hop(P, u, w) { P.jump += w * 150 * abs(sin(u * 5.2)); P.squash += w * .08 * cos(u * 10.4); },
  smile(P, u, w) { P.smile = w > .5; P.brow += .4 * w; },
  walk(P, u, w, k) { const f = ease(u / k.for); P.x += (k.to - P.x0) * f; if (u < k.for) { P.walk = u * 12 + .01; P.jump += 12 * abs(sin(u * 12)); P.look = lerp(P.look, .7, w); } },
  leave(P, u, w, k) { const f = clamp(u / k.for); P.x += (k.to - P.x0) * ease(f); P.jump += 260 * sin(f * PI) + 330 * f; P.spin += f * f * 7; P.scale *= 1 - .97 * f ** 1.6; P.hide = f >= 1; },
  arrive(P, u, w, k) { const f = clamp(u / k.for), b = 1 - f; P.x += ((k.from ?? 850) - P.x0) * (1 - ease(f)); P.jump += 420 * sin(f * PI) + 330 * b; P.spin += -b * 6; P.scale *= .05 + .95 * f ** .6; if (u > k.for) P.squash += .22 * Math.exp(-(u - k.for) * 9) * cos((u - k.for) * 22); },
};
const STAY = ['walk', 'leave', 'arrive'], mix = (P, k, v, w) => { P[k] = [lerp(P[k][0], v[0], w), lerp(P[k][1], v[1], w)]; };
function person(kind, pl, acts, u, say, seedNo) {
  const R = REST[kind], P = {kind, x: pl.x, x0: pl.x, jump: 0, look: pl.look || 0, nod: 0, tilt: .015 * sin(u * 2 + seedNo), lean: 0, squash: .012 * sin(u * 3.4 + seedNo), spin: 0, scale: pl.size || .8, panic: 0, open: 0, brow: R.brow, lid: R.lid, px: R.px, py: R.py, L: [...R.L], R: [...R.R], back: {sx: 0}, top: kind === 'uncle' ? -860 : -900};
  for (const k of acts) { const a = u - k.at; if (a < 0) { if (k.do === 'arrive') return; continue; } const w = STAY.includes(k.do) ? 1 : ease(a / .14) * (1 - ease((a - k.for + .16) / .16)); if (w > 0) ACTIONS[k.do](P, a, w, k); }
  if (P.hide) return; P.mouth = max(P.open, say); P.nod = say * -5; P.tilt += say * .03 * sin(u * 17); P.jump += say * 7;
  const y = pl.y ?? 1430; g.fillStyle = 'rgba(20,0,40,.22)'; const sh = P.scale * clamp(1 - P.jump / 700); g.beginPath(); g.ellipse(P.x, y + 2, 170 * sh, 26 * sh, 0, 0, TAU); g.fill(); seed = seedNo * 977;
  g.save(); g.translate(P.x, y - P.jump); if (P.spin) { g.translate(0, -330 * P.scale); g.rotate(P.spin); g.translate(0, 330 * P.scale); } g.rotate(P.lean); g.scale(P.scale * (pl.flip ? -1 : 1) * (1 + P.squash), P.scale * (1 - P.squash)); P.bottle = pl.bottle ?? 1; KINDS[kind](P); g.restore();
}

// ---------------------------------------------------------------- worlds. Pack them: nothing in the frame may stay bare.
const FRIDGE = {kitchen: [880, 1400, .98], jelly: [905, 1340, .8], cats: [905, 1350, .8], sauce: [930, 1340, .78]};
const WORLDS = {
  kitchen(t, s) {
    fillAll('#f2b84b'); for (let y = -120; y < 1330; y += 96) { g.fillStyle = 'rgba(190,100,20,.35)'; g.fillRect(-300, y, 1700, 5); for (let x = -260 + (y / 96 % 2 ? 48 : 0); x < 1360; x += 96) g.fillRect(x, y, 5, 96); } for (let i = 0; i < 40; i++) { const x = -250 + floor(hash(i) * 17) * 96, y = -120 + floor(hash(i + 60) * 14) * 96; at(x + 50, y + 50, 1, () => { for (let k = 0; k < 4; k++) oval(15 * cos(k * PI / 2), 15 * sin(k * PI / 2), 11, 11, '#e5793d', none); oval(0, 0, 7, 7, '#fff4d6', none); }); }
    rect(-300, -160, 1700, 120, '#2f8f89', {lw: 9}); for (let i = 0; i < 9; i++) { const x = -200 + i * 180; line([[x, -40], [x + 6 * sin(t * 2 + i), 30 + (i % 3) * 22]], 6, '#7a5230'); if (i % 3 === 0) for (let k = 0; k < 6; k++) oval(x + (k % 2 ? 18 : -18), 40 + k * 22, 24, 22, '#fff4e6', {lw: 6}); else if (i % 3 === 1) for (let k = 0; k < 7; k++) blob([[x, 46 + k * 16], [x + (k % 2 ? 34 : -34), 66 + k * 18], [x + (k % 2 ? 40 : -40), 92 + k * 18], [x + (k % 2 ? 12 : -12), 74 + k * 17]], '#e5333d', {lw: 5}); else at(x, 76, 1, () => { rect(-10, 0, 20, 100, '#7a5230'); oval(0, 160, 74, 70, '#6f7488', {lw: 8}); oval(0, 160, 52, 48, '#8f95aa', {lw: 5}); }, .05 * sin(t * 1.6 + i)); }
    for (const y of [420, 660]) { for (let i = 0; i < 12; i++) { const x = -230 + i * 92, k = (i * 5 + y) % 7; if (y === 660 && x < 340 && x > -60) continue; if (x > 640 && y === 660) continue; [() => jar(x, y, 1, '#e58a3c'), () => jar(x, y, .9, '#8bc34a', '#ffd23f'), () => { oval(x, y - 34, 40, 32, '#fff4e6'); line([[x - 24, y - 40], [x + 24, y - 40]], 6, '#3f7fd0'); }, () => jar(x, y, 1.1, '#c94f6d', '#42c7bd'), () => { rect(x - 30, y - 112, 60, 112, '#e5533d', {shade: true}); word('เกลือ', x, y - 60, 22, '#fff'); }, () => { for (let q = 0; q < 3; q++) rect(x - 38, y - 26 - q * 26, 76, 24, ['#42c7bd', '#fff4e6', '#ff9ab5'][q], {r: 10, lw: 6}); }, () => jar(x, y, .95, '#f6e27a', '#7a4dff')][k](); } rect(-300, y, y === 660 ? 940 : 1700, 26, '#8a5230', {lw: 8}); for (let x = -200; x < (y === 660 ? 600 : 1300); x += 260) poly([[x, y + 26], [x + 30, y + 26], [x, y + 66]], '#6b3c22', {lw: 6}); }
    at(130, 740, 1, () => { rect(-170, 0, 340, 300, '#fff4e6', {lw: 9}); rect(-150, 20, 300, 260, '#2b2f6b', {lw: 7}); oval(80, 80, 34, 34, '#ffe9a0', {lw: 5}); for (let i = 0; i < 5; i++) { const h = 70 + hash(i) * 90; rect(-150 + i * 60, 280 - h, 58, h, ['#4b4f9b', '#5b61b5'][i % 2], {lw: 5}); for (let k = 0; k < 4; k++) if (hash(i * 9 + k) > .3) { g.fillStyle = '#ffd76b'; g.fillRect(-138 + i * 60 + (k % 2) * 22, 296 - h + (k >> 1) * 32, 12, 16); } } line([[0, 20], [0, 280]], 9, '#fff4e6'); for (const q of [-1, 1]) blob([[q * 180, -16], [q * 60, -16], [q * 90, 120], [q * 150, 300], [q * 186, 300]], '#e5486d', {lw: 8}); rect(-196, -34, 392, 26, '#8a5230'); });
    at(420, 742, 1, () => { rect(-74, 0, 148, 210, '#fff', {shade: true}); rect(-74, 0, 148, 54, '#e5333d'); word('ธ.ค.', 0, 28, 36, '#fff'); word('24', 0, 116, 76, INK); for (let i = 0; i < 5; i++) line([[-54, 170 + (i % 2) * 18], [54, 170 + (i % 2) * 18]], 4, '#aaa'); }, .02 * sin(t * 2)); at(580, 850, 1, () => { oval(0, 0, 78, 78, '#fff4e6', {lw: 9}); for (let i = 0; i < 12; i++) line([[60 * cos(i * PI / 6), 60 * sin(i * PI / 6)], [68 * cos(i * PI / 6), 68 * sin(i * PI / 6)]], 5); line([[0, 0], [30, -26]], 8); line([[0, 0], [50 * sin(t), -50 * cos(t)]], 4, '#e5333d'); });
    at(250 + 40 * sin(t * .5), 1088 - 390, .8, () => { tube([[-60, 0], [0, 10 * sin(t * 6)], [60, 0]], 22, '#b9d36b'); oval(76, 0, 26, 18, '#b9d36b', {lw: 6}); oval(84, -6, 5, 5, INK, none); });
    rect(-300, 1090, 990, 260, '#3aa39b', {lw: 9}); for (let i = 0; i < 5; i++) { rect(-280 + i * 196, 1140, 176, 190, '#4fbdb3', {r: 12, shade: .82}); oval(-130 + i * 196, 1230, 10, 10, '#ffd23f', {lw: 5}); } rect(-320, 1064, 1030, 40, '#fff4e6', {lw: 9});
    at(60, 1062, 1, () => { rect(-140, -44, 280, 44, '#6f7488', {lw: 8}); for (let i = 0; i < 5; i++) blob([[-60 + i * 30, -44], [-46 + i * 30, -70 - 10 * sin(t * 20 + i)], [-32 + i * 30, -44]], '#42b4ff', {lw: 5}); blob([[-130, -110], [130, -110], [90, -62], [0, -46], [-90, -62]], '#4a4458', {lw: 9}); tube([[130, -104], [220, -130]], 18, '#8a5230'); blob([[-100, -114], [-50, -140], [0, -128], [60, -142], [104, -114]], '#ffd23f', {lw: 7}); }); steam(60, 900);
    at(330, 1062, 1, () => { rect(-76, -120, 152, 120, '#f7a9bd', {r: 26, lw: 8, shade: true}); oval(0, -122, 70, 18, '#fff4e6', {lw: 7}); oval(0, -48, 18, 18, '#fff', {lw: 5}); oval(0, -144, 12, 12, '#e5333d', {lw: 5}); }); steam(330, 910, .7); at(500, 1062, 1, () => { poly([[-66, -84], [66, -84], [44, 0], [-44, 0]], '#a3a7b8', {shade: true}); tube([[10, -90], [60, -190]], 20, '#c98a52'); }); for (const [x, c] of [[610, '#e5333d'], [650, '#8bc34a'], [576, '#ffd23f']]) oval(x, 1040, 27, 25, c, {lw: 6}); plant(-120, 1062, .9);
    fillAll('#c9543f', 1345, 900); for (let r = 0; r < 7; r++) { const y0 = 1350 + r * r * 11 + r * 34, y1 = 1350 + (r + 1) ** 2 * 11 + (r + 1) * 34; for (let i = -9; i < 10; i++) if ((i + r) % 2 === 0) { const f = y => 540 + (i) * (110 + (y - 1350) * .24), h = y => 540 + (i + 1) * (110 + (y - 1350) * .24); g.fillStyle = '#f7dfb4'; g.beginPath(); g.moveTo(f(y0), y0); g.lineTo(h(y0), y0); g.lineTo(h(y1), y1); g.lineTo(f(y1), y1); g.fill(); } } line([[-300, 1348], [1400, 1348]], 9);
  },
  jelly(t, s) {
    const J = (x, y, w, h, c, k = 0, face) => { const b = .035 * sin(t * 4 + k); at(x, y, 1, () => { g.scale(1 + b, 1 - b); blob([[-w, 0], [-w * .98, -h * .5], [-w * .74, -h * .92], [0, -h * 1.06], [w * .74, -h * .92], [w * .98, -h * .5], [w, 0], [0, 12]], c, {lw: 9, shade: .74}); oval(-w * .5, -h * .72, w * .16, h * .09, '#ffffffaa', none); if (face) { eye(-w * .28, -h * .55, 26, 30, 0, .3 * sin(t), 0, 8, c); eye(w * .28, -h * .55, 26, 30, 0, .3 * sin(t), 0, 8, c); mouth(0, -h * .34, 24, .15 + .2 * abs(sin(t * 3 + k)), -1); } }); };
    fillAll('#ffe27a'); fillAll('#ffd052', -300, 700); fillAll('#ffbf4a', -300, 380); oval(200, 230, 130, 130, '#ff6f91', {lw: 9}); oval(170, 200, 50, 40, '#ff9ab5', none);
    for (let i = 0; i < 9; i++) { const x = (i * 230 + t * 30) % 1900 - 380, y = 90 + hash(i) * 560; at(x, y, .8 + hash(i + 5) * .5, () => rect(-40, -40, 80, 80, ['#42e0c8', '#ff7ab8', '#a77bff', '#8be04e'][i % 4], {r: 18, lw: 8, shade: true}), .4 * sin(t * 1.2 + i)); }
    for (let i = 0; i < 9; i++) J(-240 + i * 190, 1010, 130, 330 + 190 * hash(i + 3), ['#b48bff', '#c79dff'][i % 2], i); for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) oval(-280 + i * 190 + (k % 2) * 80, 960 - (k >> 1) * 88, 19, 22, '#ffe27a', {lw: 5});
    for (let i = 0; i < 6; i++) { const x = -160 + i * 260; line([[x, 1180], [x + 10 * sin(t * 2 + i), 900]], 24, INK); line([[x, 1180], [x + 10 * sin(t * 2 + i), 900]], 12, '#dfe6f5'); oval(x + 10 * sin(t * 2 + i), 850, 50, 70, '#dfe6f5', {lw: 8, shade: true}); } for (let i = 0; i < 8; i++) J(-260 + i * 220, 1200, 150, 190 + 60 * hash(i), ['#2fc9b4', '#46dbc6'][i % 2], i * 2);
    for (let i = 0; i < 5; i++) { J(-190 + i * 330, 1300, 92, 170, ['#ff5d8f', '#ff9f3d', '#8be04e'][i % 3], i * 3, true); } at(500, 640, 1, () => { line([[-140, -100], [-140, -20]], 8); line([[140, -100], [140, -20]], 8); rect(-200, -30, 400, 120, '#ff5d8f', {r: 24, lw: 9}); word('ตลาดดึ๋งดึ๋ง', 0, 30, 60, '#fff', {edge: INK, ew: 12}); }, .03 * sin(t * 3));
    fillAll('#7a3fd0', 1330, 900); const wob = x => 1322 + 14 * sin(x * .012 + t * 4); blob([[-300, 2300], ...[...Array(18)].map((_, i) => [-300 + i * 100, wob(i * 100)]), [1400, 2300]], '#8f4fe6', {lw: 9}); for (let i = 0; i < 44; i++) { const x = -260 + hash(i) * 1600, y = 1390 + hash(i + 70) * 560; if (i % 3) oval(x, y, 26 + hash(i) * 34, 9 + hash(i) * 8, '#a874f2', none); else at(x, y, 1, () => rect(-26, -30, 52, 44, ['#ffd23f', '#ff7ab8', '#42e0c8'][i % 9 / 3 | 0], {r: 14, lw: 6, shade: true}), .3 * sin(t * 3 + i)); }
  },
  cats(t, s) {
    fillAll('#23306f'); fillAll('#33418c', 330, 500); fillAll('#4a4fa3', 640, 800); for (let i = 0; i < 60; i++) { const r = 4 + 4 * abs(sin(t * 2 + i)); oval(-280 + hash(i) * 1650, -140 + hash(i + 90) * 860, r, r, '#fff3c4', none); } oval(190, 200, 120, 120, '#ffe9a0', {lw: 9}); for (const [x, y] of [[160, 180], [226, 230], [180, 250]]) oval(x, y, 18, 15, '#ecd07c', none);
    const cat = (x, y, k, c, c2, n) => at(x, y, k, () => { const b = 8 * sin(t * 1.6 + n), bl = (t * .31 + n * .37) % 1 > .94; for (const q of [-1, 1]) { poly([[q * 210, -150 + b], [q * 196, -400 + b], [q * 60, -270 + b]], c, {lw: 14}); poly([[q * 180, -200 + b], [q * 176, -330 + b], [q * 96, -262 + b]], '#ff9ab5', {lw: 7}); } blob([[-250, 200], [-262, -60 + b], [-190, -230 + b], [0, -280 + b], [190, -230 + b], [262, -60 + b], [250, 200]], c, {lw: 14}); for (const q of [-1, 0, 1]) line([[q * 46, -256 + b], [q * 40, -186 + b]], 20, c2); for (const q of [-1, 1]) { if (bl) line([[q * 100 - 56, -70 + b], [q * 100, -50 + b], [q * 100 + 56, -70 + b]], 12); else { oval(q * 100, -80 + b, 62, 66, '#d8f05a', {lw: 11}); oval(q * 100 + 14 * sin(t * .9), -66 + b, 18, 44, INK, none); oval(q * 100 - 14, -106 + b, 11, 13, '#fff', none); } for (const v of [0, 1]) line([[q * 150, 4 + v * 34 + b], [q * 300, -12 + v * 54 + b]], 8); } poly([[-26, -10 + b], [26, -10 + b], [0, 16 + b]], '#ff7a9c', {lw: 7}); line([[-60, 34 + b], [-30, 56 + b], [0, 18 + b], [30, 56 + b], [60, 34 + b]], 10); });
    const tower = (x, w, h, c, n) => { rect(x, 1330 - h, w, h, c, {lw: 9, shade: .76}); for (let r = 0; r < floor(h / 92) - 1; r++) for (let k = 0; k < floor(w / 62); k++) { const on = hash(n * 31 + r * 7 + k) > .35; rect(x + 18 + k * 60, 1366 - h + r * 92, 36, 50, on ? '#ffd76b' : '#1d2452', {r: 4, lw: 5, amp: 1.2}); } };
    [[-280, 230, 760], [10, 170, 900], [700, 190, 860], [1090, 260, 940]].forEach(([x, w, h], i) => tower(x, w, h, ['#6a62c4', '#5b57b3'][i % 2], i)); cat(440, 800, 1.18, '#ff9a3d', '#d96f1e', 0); cat(1030, 620, .72, '#f3efe6', '#b9b3c4', 1); cat(-90, 640, .7, '#5d6078', '#3d4058', 2);
    [[-300, 200, 380], [-90, 190, 300], [110, 170, 240], [300, 220, 190], [540, 180, 260], [730, 200, 330], [940, 170, 260], [1120, 230, 400]].forEach(([x, w, h], i) => tower(x, w, h, ['#e0567a', '#2fa8a0', '#f08a3c', '#7d6be0'][i % 4], i + 9)); for (const q of [-1, 1]) at(440 + q * 230, 1130, 1, () => { oval(0, 0, 104, 76, '#ff9a3d', {lw: 12}); for (const k of [-34, 0, 34]) line([[k, 26], [k, 66]], 8); });
    [['ปลาทู', 60, 1060, '#e5333d'], ['อาบแดด 24 ชม.', 850, 1000, '#7a4dff'], ['เกาคาง', 1090, 850, '#2fa8a0']].forEach(([w, x, y, c], i) => at(x, y, 1, () => { const l = w.length * 24 + 50; rect(-l / 2, -40, l, 80, c, {r: 14}); word(w, 0, 2, 42, sin(t * 7 + i * 2) > -.7 ? '#fff' : '#ffd76b'); })); for (let i = 0; i < 3; i++) line([[-300, 900 + i * 26], [540, 960 + i * 30 + 6 * sin(t * 2)], [1400, 880 + i * 26]], 5);
    fillAll('#3d3f63', 1330, 900); line([[-300, 1330], [1400, 1330]], 9); for (let i = 0; i < 12; i++) { rect(-290 + i * 146, 1330, 136, 34, i % 2 ? '#fff' : '#e5333d', {lw: 6, r: 3}); } for (let i = 0; i < 8; i++) poly([[-260 + i * 230, 1700], [-120 + i * 230, 1700], [-130 + i * 232, 1734], [-280 + i * 232, 1734]], '#ffd76b', {lw: 6}); for (let i = 0; i < 26; i++) { const x = -250 + hash(i) * 1600, y = 1400 + hash(i + 33) * 520; if (i % 2) at(x, y, .8, () => { oval(0, 0, 26, 20, '#5b5d88', none); for (const k of [-24, 0, 24]) oval(k, -26, 10, 11, '#5b5d88', none); }); else at(x, y, .7, () => { oval(0, 0, 44, 22, '#8ee0f0', {lw: 6}); poly([[34, 0], [70, -24], [70, 24]], '#8ee0f0', {lw: 6}); oval(-22, -4, 4, 4, INK, none); }); }
    at((t * 210 + 300) % 2000 - 460, 1376, .8, () => { rect(-100, -110, 200, 80, '#42c7bd', {r: 18}); rect(-90, -170, 180, 26, '#ffd23f', {r: 10}); line([[-80, -150], [-80, -110]], 8); line([[80, -150], [80, -110]], 8); oval(-60, -24, 26, 26, '#2a2540'); oval(66, -24, 26, 26, '#2a2540'); });
  },
  sauce(t, s) {
    fillAll('#d8303f'); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#e24350' : '#c92736'; g.beginPath(); g.moveTo(540, 700); const a = i / 22 * TAU + t * .12; g.arc(540, 700, 1900, a, a + TAU / 22); g.fill(); } rect(-300, -160, 1700, 200, '#ffd23f', {lw: 9}); for (let i = 0; i < 10; i++) { const x = -260 + i * 180; line([[x, 40], [x, 110]], 7); oval(x, 160, 52, 58, '#ff6a3d', {lw: 8}); rect(x - 28, 98, 56, 16, '#ffd23f', {lw: 5}); rect(x - 24, 206, 48, 14, '#ffd23f', {lw: 5}); }
    const B = [['#4a2433', '#e5533d'], ['#e5533d', '#8bc34a'], ['#f2c14e', '#e5333d'], ['#6b8f3a', '#fff4e6'], ['#8a4a2a', '#42c7bd'], ['#fff1cf', '#3f6fd0']]; for (const [r, y] of [[0, 470], [1, 730], [2, 990]]) { for (let i = 0; i < 15; i++) bottle(-250 + i * 112, y, .98 + .1 * hash(i + r * 9), {liquid: B[(i + r * 2) % 6][0], cap: B[(i + r * 2) % 6][1], fish: false}); rect(-300, y, 1700, 30, '#fff4e6', {lw: 8}); for (let i = 0; i < 9; i++) rect(-240 + i * 190, y + 4, 84, 34, '#ffd23f', {r: 4, lw: 5}); }
    at(540, 1070, 1, () => { rect(-330, -40, 660, 104, '#2b2f6b', {r: 20, lw: 9}); word('นครเครื่องปรุง', 0, 14, 72, sin(t * 9) > -.8 ? '#ffe27a' : '#fff'); });
    const folk = (x, y, k, c, cap, n) => at(x, y - 16 * abs(sin(t * 4 + n)), k, () => { line([[-22, -4], [-24, 40]], 14); line([[22, -4], [24, 40]], 14); bottle(0, 0, 1.5, {liquid: c, cap, fish: false}); eye(-24, -98, 20, 22, .2, .4 * sin(t + n), 0, 6, c); eye(24, -98, 20, 22, .2, .4 * sin(t + n), 0, 6, c); mouth(0, -54, 16, .1 + .3 * abs(sin(t * 5 + n)), -1); }); [[-190, 1], [-20, 2], [160, 3], [330, 4], [520, 5], [690, 0], [1080, 1], [1240, 3]].forEach(([x, i], n) => folk(x, 1300, .92 + .16 * hash(n), ...B[i], n));
    fillAll('#fff1d0', 1336, 900); for (let r = 0; r < 7; r++) for (let i = -9; i < 10; i++) if ((i + r) % 2) { const y = k => 1340 + k * k * 11 + k * 34, f = (a, v) => 540 + a * (110 + (v - 1340) * .24); g.fillStyle = '#f2a65e'; g.beginPath(); g.moveTo(f(i, y(r)), y(r)); g.lineTo(f(i + 1, y(r)), y(r)); g.lineTo(f(i + 1, y(r + 1)), y(r + 1)); g.lineTo(f(i, y(r + 1)), y(r + 1)); g.fill(); } line([[-300, 1338], [1400, 1338]], 9);
  },
};
// Things nearest the viewer: they fill the bottom of the frame and slide a little against the rest.
const FRONT = {
  kitchen(t) { at(60, 1960, 1.25, () => { poly([[-190, -150], [190, -150], [150, 0], [-150, 0]], '#c98a52', {lw: 9}); for (let i = 0; i < 6; i++) line([[-170 + i * 66, -140], [-140 + i * 56, -8]], 6, '#8a5a30'); for (const [x, c] of [[-120, '#8bc34a'], [-40, '#e5333d'], [40, '#ff9a3d'], [120, '#7d4fa3']]) oval(x, -180, 52, 48, c, {lw: 8}); for (let i = 0; i < 4; i++) blob([[-20 + i * 14, -220], [-60 + i * 34, -330], [-30 + i * 34, -340], [6 + i * 14, -220]], '#5fb85a', {lw: 7}); }); at(990, 1950, 1.2, () => { rect(-110, -240, 220, 240, '#fff4e6', {r: 30, lw: 9, shade: true}); word('ข้าวสาร', 0, -120, 48, '#e5333d'); poly([[-90, -236], [-50, -290], [50, -290], [90, -236]], '#fff4e6', {lw: 9}); }); at(560, 1960, 1, () => { rect(-120, -96, 240, 34, '#e5486d', {r: 14, lw: 9}); line([[-90, -60], [-110, 20]], 16); line([[90, -60], [110, 20]], 16); for (let i = 0; i < 5; i++) blob([[-40 + i * 8, -100], [-90 + i * 32, -130], [-86 + i * 38, -196], [-56 + i * 32, -140]], '#ffd23f', {lw: 7}); }); },
  jelly(t) { for (let i = 0; i < 6; i++) at(-60 + i * 240, 1990, 1, () => { const b = .05 * sin(t * 4 + i); g.scale(1 + b, 1 - b); blob([[-130, 0], [-126, -110], [-80, -200 - 30 * (i % 2)], [80, -200 - 30 * (i % 2)], [126, -110], [130, 0]], ['#ff5d8f', '#ffd23f', '#42e0c8'][i % 3], {lw: 10, shade: true}); oval(-60, -140, 22, 14, '#ffffffbb', none); oval(0, -225 - 30 * (i % 2), 26, 26, '#e5333d', {lw: 7}); }); },
  cats(t) { for (let i = 0; i < 4; i++) at(40 + i * 340, 1980, 1, () => { oval(0, -60, 150, 100, ['#5d6078', '#ff9a3d', '#f3efe6', '#5d6078'][i], {lw: 10}); for (const q of [-1, 1]) poly([[q * 110, -100], [q * 104, -214], [q * 30, -150]], ['#5d6078', '#ff9a3d', '#f3efe6', '#5d6078'][i], {lw: 10}); tube([[130, -20], [190, -90], [170 + 24 * sin(t * 3 + i), -190]], 26, ['#5d6078', '#ff9a3d', '#f3efe6', '#5d6078'][i]); }); },
  sauce(t) { for (const [x, c, k, h] of [[60, '#8a4a2a', '#42c7bd', 1.5], [300, '#f2c14e', '#e5333d', 1.1], [800, '#6b8f3a', '#fff4e6', 1.15], [1030, '#e5533d', '#8bc34a', 1.55]]) bottle(x, 1980, h, {liquid: c, cap: k, fish: false}); for (let i = 0; i < 7; i++) blob([[430 + i * 44, 1960], [450 + i * 44, 1880 - 20 * (i % 2)], [476 + i * 44, 1960]], '#e5333d', {lw: 7}); },
};
export function makeSitcom(canvas, scenes, cast, env) {
  g = canvas.getContext('2d'); const HEAD = {uncle: -690, nephew: -740, soy: -390};
  return time => {
    const i = max(0, scenes.findIndex(q => time < q.end)), s = time >= scenes.at(-1).end ? scenes.at(-1) : scenes[i], u = time - s.start, len = s.end - s.start, volume = env ? env[floor(time * 30 + .5)] || 0 : .5 + .5 * sin(time * 18);
    T = time; boil = floor(time * 8) % 4; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    const on = s.place[s.on || s.who], kind = cast[s.on || s.who]?.kind, Z = {wide: 1, two: 1.28, close: 1.72}[s.camera || 'wide'] * (1 + .045 * ease(u / len)) * (1 + .05 * (1 - ease(u / .16)) * (s.camera === 'close' ? 1 : 0));
    let cx = 540, cy = 960; if (s.camera === 'close') { cx = on.x + (s.dx || 0); cy = (on.y ?? 1430) + HEAD[kind] * (on.size || .8) + 960 / Z - 960 / Z * .84; } else if (s.camera === 'two') { cx = s.cx ?? 540; cy = 1040; }
    const shakeIt = s.shake ? 7 : 1.6; cx += shakeIt * sin(time * (s.shake ? 31 : 1.3)); cy += shakeIt * cos(time * (s.shake ? 27 : 1.7)); const view = k => g.setTransform(Z, 0, 0, Z, 540 - (540 + (cx - 540) * k) * Z, 960 - cy * Z);
    view(.9); seed = 0; far = true; soft = SOFT[s.set]; WORLDS[s.set](time, s); far = false; view(1); g.fillStyle = HAZE[s.set]; g.fillRect(-900, -900, 3000, 3800); if (s.fridge !== false) { seed = 40000; const f = {...s.fridge}, d = FRIDGE[s.set]; fridge(f.x ?? d[0], f.y ?? d[1], f.size ?? d[2], f.open === undefined ? 1 : typeof f.open === 'number' && f.openAt === undefined ? f.open : ease((u - f.openAt) / .25)); }
    Object.entries(s.place).sort((a, b) => (a[1].y ?? 1430) - (b[1].y ?? 1430)).forEach(([id, p], n) => person(cast[id].kind, p, (s.do || []).filter(a => a.who === id), u, id === s.who ? clamp(volume * 1.15 - .08) : 0, Object.keys(cast).indexOf(id) + 1));
    if (s.camera !== 'close') { seed = 60000; view(1.15); FRONT[s.set](time); }
    g.setTransform(1, 0, 0, 1, 0, 0); seed = 80000;
    if (s.plate) { const k = back(u / .3), n = floor((u - .2) * 26), a = s.plate.map((x, j) => [...new Intl.Segmenter('th').segment(x)].map(q => q.segment).slice(0, max(0, n - j * 8)).join('')); at(80 + 210, 270, k, () => { rect(-215, -78, 470, 156, s.plateColor || '#ff6a3d', {r: 16, lw: 9}); word('▶ ' + a[0], -190, -28, 50, '#fff', {align: 'left'}); word(a[1] || '', -190, 36, 38, '#fff4d6', {align: 'left'}); }); }
    if (s.warp && u < .5) { const R = 1500 * ease(u / .5); g.save(); g.beginPath(); g.rect(0, 0, 1080, 1920); g.arc(540, 960, R, 0, TAU, true); g.clip(); g.translate(540, 960); swirl(1300); g.restore(); g.translate(540, 960); if (R > 20) oval(0, 0, R, R, null, {lw: 16}); g.setTransform(1, 0, 0, 1, 0, 0); }
  };
}

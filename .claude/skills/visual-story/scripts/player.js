// Runs in the page. Every movement is a paused Web Animation, so seek(t) always draws the same frame.
const {scenes, style, cast, env, q} = DATA;
import {makeWorld, LOOKS} from './actors.js';
import {makeBook} from './book.js';
import './scenery.js';
import {makeSitcom} from './sitcom.js';
const NS = 'http://www.w3.org/2000/svg';
const stage = document.getElementById('stage');
stage.className = style;
stage.innerHTML = '<div class="bg"></div>';
let draw3d = () => {}, bookCanvas;
if (style === 'sitcom') { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; stage.append(c); draw3d = makeSitcom(c, scenes, cast, env); }
if (LOOKS[style]) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; stage.append(c);
  if (style === 'popup') bookCanvas = c; // its pages carry lettering, so it waits for the fonts
  else draw3d = makeWorld(c, style, scenes, cast, env, q);
}
const anims = [], pics = [], alive = [];
const picture = (parent, file) => { const img = document.createElement('img'); img.src = 'shot/' + encodeURIComponent(file.split('/').pop()); parent.append(img); pics.push(img.decode()); return img; };
const run = (el, frames, at, dur, opt = {}) => {
  const a = el.animate(frames, {delay: at * 1000, duration: dur * 1000, fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)', ...opt});
  a.pause(); anims.push(a);
};
const POP = 'cubic-bezier(.3,1.6,.5,1)';
const IN = {
  pop: [{opacity: 0, transform: 'scale(.4)'}, {opacity: 1, offset: .4}, {opacity: 1, transform: 'scale(1)'}],
  rise: [{opacity: 0, transform: 'translateY(90px)'}, {opacity: 1, transform: 'none'}],
  drop: [{opacity: 0, transform: 'translateY(-140px)'}, {opacity: 1, transform: 'none'}],
  left: [{opacity: 0, transform: 'translateX(-220px)'}, {opacity: 1, transform: 'none'}],
  right: [{opacity: 0, transform: 'translateX(220px)'}, {opacity: 1, transform: 'none'}],
  fade: [{opacity: 0}, {opacity: 1}],
};
const LOOP = {
  float: [[{transform: 'translateY(-9px)'}, {transform: 'translateY(9px)'}], 1.5],
  wiggle: [[{transform: 'rotate(-4deg)'}, {transform: 'rotate(4deg)'}], .7],
  pulse: [[{transform: 'scale(1)'}, {transform: 'scale(1.07)'}], .7],
  spin: [[{transform: 'rotate(0)'}, {transform: 'rotate(360deg)'}], 6],
};
const el = (cls, parent, text) => {
  const e = document.createElement('div'); e.className = cls; parent.append(e);
  if (text) e.textContent = text;
  return e;
};
const wrap = (node, cls) => {
  const g = document.createElementNS(NS, 'g'); g.setAttribute('class', cls);
  node.replaceWith(g); g.append(node);
  g.style.transformBox = 'fill-box'; g.style.transformOrigin = node.dataset.origin || 'center';
  return g;
};

function build() {
  // Backdrops sit under the 3D canvas, so rigged characters can stand in front of them.
  scenes.forEach(s => {
    if (!s.backdrop) return;
    const layer = el('backdrop', stage); stage.insertBefore(layer, stage.children[1]);
    const img = picture(layer, s.backdrop);
    run(layer, [{opacity: 1}, {opacity: 1}], s.start, s.end - s.start, {fill: 'none'});
    run(img, [{transform: 'scale(1)'}, {transform: 'scale(1.05)'}], s.start, s.end - s.start, {easing: 'linear'});
  });
  scenes.forEach((s, i) => {
    const last = i === scenes.length - 1, box = el('scene', stage);
    // Scene 1 starts already on screen: frame 0 is what people see before they decide to stay.
    if (i) run(box, [{opacity: 0}, {opacity: 1}], s.start, .2);
    if (!last) run(box, [{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(-60px)'}], s.end - .2, .2, {fill: 'forwards', easing: 'ease-in'});
    (s.sprites || []).forEach((c, n) => {
      const {x = 540, y = 1420, h = 760} = c, spot = el('sprite', box);
      Object.assign(spot.style, {left: x + 'px', top: y + 'px'});
      c.poses.forEach((q, k) => {
        const from = s.start + q.at, to = k + 1 < c.poses.length ? s.start + c.poses[k + 1].at : s.end, pose = el('pose', spot), img = picture(pose, q.src);
        img.style.height = h + 'px';
        run(pose, [{opacity: 1}, {opacity: 1}], from, to - from, {fill: 'none'});
        // Squash and stretch on every change hides the jump between two drawings.
        if (i || k) run(img.parentNode, [{transform: 'scale(1.08,.9)'}, {transform: 'scale(.96,1.05)', offset: .5}, {transform: 'scale(1)'}], from, .3, {fill: 'none', easing: 'ease-out'});
        alive.push({img, from, to, phase: n * 1.7});
      });
    });
    if (s.tag) el('tag', box, s.tag);
    const title = el('title', box);
    const lines = (s.title || []).map(l => {
      const mark = l.startsWith('*');
      return el('line' + (mark ? ' mark' : ''), title, l.replace(/^\*/, ''));
    });
    let size = 112; // largest size at which every line fits its column and stays clear of the art
    do title.style.fontSize = --size + 'px';
    while (size > 40 && (lines.some(l => l.offsetWidth + l.offsetLeft > 920) || title.offsetHeight > 305));
    s.titleSize = size;
    lines.forEach((l, k) => run(l, IN.pop, i ? s.start + .1 + k * .22 : -.4, .45, {easing: POP}));

    if (s.art) {
      const art = el('art', box); art.innerHTML = s.art;
      if (!art.querySelector('svg')) run(art, IN.rise, s.start + .3, .5);
      art.querySelectorAll('[data-in],[data-loop]').forEach(n => {
        const at = s.start + Number(n.dataset.at || (i ? .5 : 0)), kind = n.dataset.in;
        if (LOOP[n.dataset.loop]) {
          const [f, d] = LOOP[n.dataset.loop], spin = n.dataset.loop === 'spin';
          run(wrap(n, ''), f, s.start, d, {iterations: 999, direction: spin ? 'normal' : 'alternate', easing: spin ? 'linear' : 'ease-in-out'});
        }
        const outer = wrap(n.dataset.loop ? n.parentNode : n, n.hasAttribute('data-flat') ? '' : 'piece');
        if (n.dataset.origin) outer.style.transformOrigin = n.dataset.origin;
        if (kind === 'draw') {
          const shapes = n.matches('path,line,polyline,circle') ? [n] : n.querySelectorAll('path,line,polyline,circle');
          run(outer, IN.fade, at, .05);
          shapes.forEach(p => { p.setAttribute('pathLength', 1); p.style.strokeDasharray = 1; run(p, [{strokeDashoffset: 1}, {strokeDashoffset: 0}], at, .9, {easing: 'ease-in-out'}); });
        } else if (IN[kind]) run(outer, IN[kind], at, .5, {easing: kind === 'pop' ? POP : undefined});
      });
    }
    // A picture of the real thing in a card; "moves" glide the view to each part: {at, x, y, w} in picture pixels.
    if (s.shot) {
      const {image, moves, x = 50, y = 640, w = 540, h = 764} = s.shot, card = el('shot', box), img = document.createElement('img');
      Object.assign(card.style, {left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'}); card.append(img);
      img.src = 'shot/' + encodeURIComponent(image);
      pics.push(img.decode().then(() => {
        const W = img.naturalWidth, H = img.naturalHeight, at = m => {
          const k = Math.max(w / (m?.w || W), w / W, h / H), tx = Math.min(0, Math.max(w - W * k, w / 2 - (m?.x ?? W / 2) * k)), ty = Math.min(0, Math.max(h - H * k, h / 2 - (m?.y ?? H / 2) * k));
          return `translate(${tx}px,${ty}px) scale(${k})`;
        };
        img.style.transform = at(moves?.[0]);
        (moves || []).slice(1).forEach((m, k) => run(img, [{transform: at(moves[k])}, {transform: at(m)}], s.start + m.at, .8, {easing: 'ease-in-out', fill: k ? 'forwards' : 'both'}));
      }));
      if (i) run(card, IN.left, s.start + .05, .45);
    }
    (s.labels || []).forEach(l => {
      const at = s.start + (l.at ?? .5), n = el('label', box, l.text); n.style.left = l.x + 'px'; n.style.top = l.y + 'px';
      const mid = l.align === 'left' ? 'translate(0,-50%)' : 'translate(-50%,-50%)'; if (l.size) n.style.fontSize = l.size + 'px'; if (l.align === 'left') n.style.transformOrigin = 'left';
      run(n, [{opacity: 0, transform: mid + ' scale(.3)'}, {opacity: 1, offset: .4}, {opacity: 1, transform: mid + ' scale(1)'}], at, .45, {easing: POP});
      if (l.until) run(n, [{opacity: 1}, {opacity: 0}], s.start + l.until, .2, {fill: 'forwards'});
    });
    const caps = el('caps', box);
    const who = style === 'sitcom' && cast[s.who];
    s.caps.forEach(c => { const e = el('cap', caps, c.text); if (who?.name) { const b = document.createElement('b'); b.textContent = who.name; b.style.background = who.color || '#e5533d'; e.prepend(b); } run(e, [{opacity: 1}, {opacity: 1}], c.start, c.end - c.start, {fill: 'none'}); });
    caps.querySelectorAll('.cap').forEach(c => { c.style.opacity = 0; });
  });
}
window.seek = t => {
  anims.forEach(a => { a.currentTime = t * 1000; }); draw3d(t);
  const voice = env ? env[Math.round(t * 30)] || 0 : 0;
  alive.forEach(a => { if (t >= a.from && t < a.to) { const b = .008 * Math.sin(t * 2.6 + a.phase) + .03 * voice; a.img.style.transform = `translateX(-50%) scale(${1 - b / 2},${1 + b})`; } });
};
window.ready = Promise.all(['Mitr', 'IBM Plex Sans Thai', 'Mali'].flatMap(f => ['ก', 'A'].map(c => document.fonts.load(`600 40px "${f}"`, c))))
  .then(async () => {
    if (bookCanvas) draw3d = await makeBook(bookCanvas, scenes, cast, env, q, async f => { const i = new Image(); i.src = 'shot/' + encodeURIComponent(f); await i.decode(); return i; });
    build(); await Promise.all(pics); seek(0); return scenes.map(s => s.titleSize); });

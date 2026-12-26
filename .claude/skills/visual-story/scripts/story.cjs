#!/usr/bin/env node
// Turns a story folder (story.json + art/) into a vertical video. Free: Chromium + ffmpeg, and Edge's voices for narration.
//   story.cjs voice  <dir>   computer narration, one file per scene -> voice/auto/
//   story.cjs styles <dir>   first scene in every look         -> out/styles.png
//   story.cjs sheet  <dir>   one still per scene               -> out/sheet.png
//   story.cjs cast   <dir>   every character, front, side and in a mood -> out/cast.jpg
//   story.cjs board  <dir>   storyboard: pictures, words, action -> out/board-1.jpg, ...
//   story.cjs motion <dir>   a frame every 0.4 s, to check acting -> out/motion.jpg
//   story.cjs video  <dir>   the clip and its cover            -> out/video.mp4, out/cover.jpg
const fs = require('fs'), path = require('path'), os = require('os');
const {spawnSync} = require('child_process');

const FLAT = ['sticker', 'sketch', 'pastel', 'comic', 'chalk'], SOLID = ['cartoon', 'clay', 'toon', 'toy', 'paper', 'night'], STYLES = [...SOLID, 'popup', 'sitcom', ...FLAT], FPS = 30, W = 1080, H = 1920;
const SKILL = path.join(__dirname, '..');
const die = m => { console.error('error: ' + m); process.exit(1); };
const [cmd, dirArg] = process.argv.slice(2);
if (!['voice', 'styles', 'cast', 'sheet', 'board', 'motion', 'video'].includes(cmd) || !dirArg) die('usage: story.cjs voice|styles|cast|sheet|board|motion|video <story folder>');
const dir = path.resolve(dirArg), out = path.join(dir, 'out');

function ff(bin, args) {
  const r = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 1 << 28});
  if (r.error) die(`${bin} is not installed`);
  if (r.status) die(`${bin} failed:\n${r.stderr.slice(-1500)}`);
  return r;
}
const seconds = f => Number(ff('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout);
const weight = s => [...s.replace(/[\s\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '')].length || 1; // skip marks: they take no time to say

// Thai has no spaces between words. A "|" in the script forces a caption break; otherwise break at spaces,
// and cut a clause that is still too long into even parts at dictionary words.
function phrases(say, max = 25) {
  const res = [];
  for (const part of say.split('|')) {
    const joined = [];
    for (const c of part.trim().split(/\s+/)) {
      if (joined.length && weight(joined.at(-1) + c) <= max) joined[joined.length - 1] += ' ' + c; else joined.push(c);
    }
    for (const c of joined) {
      const k = Math.ceil(weight(c) / max), goal = weight(c) / k; let cur = '';
      for (const {segment: w} of new Intl.Segmenter('th', {granularity: 'word'}).segment(c)) {
        if (weight(cur) + weight(w) / 2 > goal && cur && !/(การ|ความ|ไม่|ที่|ก่อน|อีก|ๆ)$/.test(cur)) { res.push(cur.trim()); cur = ''; }
        cur += w;
      }
      if (cur.trim()) res.push(cur.trim());
    }
  }
  return res;
}
const spoken = s => s.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();

// Computer narration. Each scene is its own file, so the pictures always land on the right sentence.
function narrate(story) {
  const v = story.narrator || {}, vd = path.join(dir, 'voice', 'auto');
  fs.rmSync(vd, {recursive: true, force: true}); fs.mkdirSync(vd, {recursive: true}); // only ever holds generated files
  const job = {voice: v.voice || 'th-TH-NiwatNeural', rate: v.rate, pitch: v.pitch, items: story.scenes.map((s, i) => ({text: spoken(s.tts || s.say), out: path.join(vd, `${i + 1}.mp3`), ...(story.cast?.[s.who]?.voice)}))}; // a speaker can have a pitch and pace of their own
  for (const k of ['rate', 'pitch']) if (!job[k]) delete job[k];
  const py = process.env.STORY_PYTHON || 'python3'; let r;
  // The user's own voice: for the whole story ("narrator"), or for one character ("cast": {"mali": {"clone", "cloneText"}}) while the rest keep a computer voice.
  const cloned = (v, items) => {
    const ref = path.join(dir, v.clone);
    if (!fs.existsSync(ref)) die(`voice sample ${v.clone} not found`);
    if (!v.cloneText) die('"cloneText" must hold exactly what is said in the voice sample');
    const wav = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'voice-')), 'sample.wav'); ff('ffmpeg', ['-y', '-v', 'error', '-i', ref, '-t', '12', '-ac', '1', '-ar', '24000', wav]);
    items = items.map(i => ({...i, out: i.out.replace(/mp3$/, 'wav')}));
    r = spawnSync(py, [path.join(__dirname, 'clone.py')], {input: JSON.stringify({ref: wav, refText: v.cloneText, speed: v.speed, seed: v.seed, items}, (k, x) => x), encoding: 'utf8', maxBuffer: 1 << 28});
    if (r.status) die(/ModuleNotFoundError/.test(r.stderr) ? 'f5-tts is missing. Run: pip install f5-tts  (or set STORY_PYTHON to a Python that has it)' : r.stderr.slice(-1500));
    console.log(`${items.length} files in ${vd} (voice of ${v.clone})`);
  };
  job.items.forEach((x, i) => { const m = story.scenes[i].mood; if (m) x.mood = m; if (story.scenes[i].speed) x.speed = story.scenes[i].speed; });
  if (v.clone) return cloned(v, job.items);
  for (const [id, c] of Object.entries(story.cast || {})) if (c.clone) { const own = job.items.filter((x, i) => story.scenes[i].who === id); if (own.length) cloned(c, own); job.items = job.items.filter(x => !own.includes(x)); }
  if (!job.items.length) return;
  const MOOD = {shock: [26, 14], panic: [22, 18], excited: [24, 12], curious: [12, 2], sad: [-12, -14]}, num = x => parseFloat(x) || 0, sign = x => (x < 0 ? '' : '+') + x; // Hz, % on top of the speaker's own
  for (const x of job.items) if (MOOD[x.mood] && !x.plain) { // "plain": true on a speaker's voice keeps it exactly as the service made it
    x.pitch = sign(num(x.pitch || job.pitch) + MOOD[x.mood][0]) + 'Hz'; x.rate = sign(num(x.rate || job.rate) + MOOD[x.mood][1]) + '%'; }
  // "phrased": true on the narrator: each "|" phrase is read on its own, then joined with a set breath, so pauses fall only where the script puts them.
  let scenesItems = null;
  if (v.phrased) {
    scenesItems = job.items;
    const th = /(?<=[\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/g;
    job.items = scenesItems.flatMap((x, i) => (story.scenes[i].tts || story.scenes[i].say).split('|').map((part, k) => ({...x, text: part.trim().replace(th, ''), out: x.out.replace(/mp3$/, `p${k}.mp3`), scene: i})));
  }
  for (let n = 0; n < 4; n++) { // the free service drops a connection now and then
    r = spawnSync(py, [path.join(__dirname, 'tts.py')], {input: JSON.stringify(job), encoding: 'utf8'});
    if (!r.status) break;
    if (/ModuleNotFoundError/.test(r.stderr)) die('edge-tts is missing. Run: pip install edge-tts  (or set STORY_PYTHON to a Python that has it)');
  }
  if (r.status) die(`the voice service did not answer for ${job.voice}:\n${r.stderr.slice(-500)}\nTry the other Thai voice, or use the user's own recording.`);
  let timings = JSON.parse(r.stdout);
  if (scenesItems) {
    const trim = 'silenceremove=start_periods=1:start_threshold=-45dB', breath = v.breath ?? .22;
    timings = scenesItems.map((x, i) => {
      const own = job.items.map((p, n) => [p, timings[n]]).filter(([p]) => p.scene === i), words = []; let at = 0;
      const wavs = own.map(([p, w], k) => {
        const wav = p.out.replace(/mp3$/, 'wav');
        ff('ffmpeg', ['-y', '-v', 'error', '-i', p.out, '-af', `${trim},areverse,${trim},areverse,apad=pad_dur=${k === own.length - 1 ? 0 : breath}`, '-ac', '1', '-ar', '24000', wav]);
        words.push(...w.map(q => [at + q[0] - w[0][0], q[1], q[2]])); at += seconds(wav); return wav;
      });
      const list = x.out.replace(/mp3$/, 'txt'); fs.writeFileSync(list, wavs.map(f => `file '${path.resolve(f)}'`).join('\n'));
      ff('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-b:a', '128k', x.out]);
      for (const f of [list, ...wavs, ...own.map(([p]) => p.out)]) fs.unlinkSync(f);
      return words;
    });
    job.items = scenesItems;
  }
  timings.forEach((w, i) => fs.writeFileSync(job.items[i].out.replace(/mp3$/, 'json'), JSON.stringify(w)));
  for (const x of job.items) if (x.clear) { // "clear": true on a speaker's voice: less boom, crisper consonants, steadier and louder; same length, so the word timings still fit
    const raw = x.out.replace(/mp3$/, 'raw.mp3'); fs.renameSync(x.out, raw);
    ff('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', 'highpass=f=130,equalizer=f=300:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=4,treble=g=2:f=8000,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=3,volume=3dB,alimiter=limit=0.9:level=0', '-b:a', '128k', x.out]); fs.unlinkSync(raw);
  }
  console.log(`${job.items.length} files in ${vd} (${job.voice})`);
}

// Per-scene files -> one track, trimmed of dead air, with a short breath between scenes.
function joinVoice(scenes, tmp) {
  const cuts = [0], wavs = [];
  scenes.forEach((s, i) => {
    const src = ['', 'auto'].flatMap(d => ['m4a', 'mp3', 'wav'].map(e => path.join(dir, 'voice', d, `${i + 1}.${e}`))).find( // a real recording wins
      f => fs.existsSync(f));
    if (!src) die(`voice/${i + 1}.mp3 not found: run "voice" first`);
    const wav = path.join(tmp, `v${i}.wav`), trim = 'silenceremove=start_periods=1:start_threshold=-45dB', gap = (i === scenes.length - 1 ? 1.8 : s.quick ? .1 : .3) + (s.pause || 0); // "pause" leaves room for a move after the words
    ff('ffmpeg', ['-y', '-v', 'error', '-i', src, '-af', `${trim},areverse,${trim},areverse,adelay=120:all=1,apad=pad_dur=${gap}`, '-ac', '1', '-ar', '48000', wav]);
    wavs.push(wav); s.gap = gap; s.auto = src.includes(path.join('voice', 'auto')); cuts.push(cuts.at(-1) + seconds(wav));
  });
  const list = path.join(tmp, 'list.txt'), all = path.join(tmp, 'voice.wav');
  fs.writeFileSync(list, wavs.map(w => `file '${w}'`).join('\n')); ff('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', all]);
  return {cuts, voice: all};
}
// Loudness of the narration at every frame, 0..1: characters that "talk" move their mouth with it.
function loudness(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '12000', '-f', 's16le', '-'], {maxBuffer: 1 << 29}).stdout, n = 12000 / FPS, e = [];
  for (let i = 0; i + n * 2 <= r.length; i += n * 2) { let q = 0; for (let k = 0; k < n; k++) q += r.readInt16LE(i + k * 2) ** 2; e.push(Math.sqrt(q / n)); }
  const top = [...e].sort((x, y) => x - y)[Math.floor(e.length * .93)] || 1;
  return e.map((x, i) => +Math.min(1, (x + (e[i - 1] || x)) / 2 / top).toFixed(2));
}

// One recording, several scenes: choose the pauses that are long and near where the script says the scene should end.
function splitVoice(file, scenes) {
  const total = seconds(file), n = scenes.length;
  const fixed = scenes.slice(1).map(s => s.start);
  if (fixed.every(x => x != null)) return [0, ...fixed, total];
  if (n === 1) return [0, total];
  const mean = Number(/mean_volume: (-?[\d.]+)/.exec(ff('ffmpeg', ['-i', file, '-af', 'volumedetect', '-f', 'null', '-']).stderr)?.[1] ?? -25);
  const log = ff('ffmpeg', ['-i', file, '-af', `silencedetect=noise=${mean - 14}dB:d=0.18`, '-f', 'null', '-']).stderr;
  const a = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => +m[1]), b = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  const gaps = a.map((s, i) => ({at: (s + (b[i] ?? total)) / 2, len: (b[i] ?? total) - s})).filter((g, i) => a[i] > .3 && (b[i] ?? total) < total - .3);
  if (gaps.length < n - 1) die(`heard ${gaps.length} pauses in ${path.basename(file)} but ${n} scenes need ${n - 1}. Re-record with a one-second pause between scenes, or give every scene after the first a "start" in seconds.`);
  const w = scenes.map(s => weight(s.say)), sum = w.reduce((x, y) => x + y);
  let acc = 0; const want = w.slice(0, -1).map(x => (acc += x) / sum * total);
  const cost = (g, k) => Math.abs(g.at - want[k]) / (total / n) - 1.5 * Math.min(g.len, 1.5);
  let best = gaps.map(g => ({c: cost(g, 0), p: [g.at]}));
  for (let k = 1; k < n - 1; k++) best = gaps.map((g, i) => {
    const prev = best.slice(0, i).filter(Boolean).sort((x, y) => x.c - y.c)[0];
    return prev && {c: prev.c + cost(g, k), p: [...prev.p, g.at]};
  });
  return [0, ...best.filter(Boolean).sort((x, y) => x.c - y.c)[0].p, total];
}

// Names are checked here, where a typo gets a clear message, rather than in the browser.
function import3d() {
  const src = fs.readFileSync(path.join(__dirname, 'actors.js'), 'utf8'), names = (from, to, re) => [...src.slice(src.indexOf(from), src.indexOf(to)).matchAll(re)].map(m => m[1]);
  const bk = fs.readFileSync(path.join(__dirname, 'book.js'), 'utf8'), keys = n => [...new RegExp(`const ${n} = \\{([\\s\\S]*?)\\n?\\};`).exec(bk)[1].matchAll(/(\w+): [\['"]/g)].map(m => m[1]);
  return {pieces: [...bk.slice(bk.indexOf('export const PIECES'), bk.indexOf('function sheet')).matchAll(/^  (\w+)\(g/gm)].map(m => m[1]), views: keys('VIEWS'),
    props: [...names('export const PROPS', 'function bowl', /^  (\w+)\(g/gm), 'crumple'], acts: names('export const ACTIONS', 'export const LENGTH', /(?:^  |}, |\) \{\}, )(\w+)\((?:P|\))/gm), kinds: names('const KINDS', 'export const KIND_NAMES', /^  (\w+): \{/gm), sets: [...names('const SETS', 'export const SET_NAMES', /^  (\w+)\(/gm), ...[...fs.readFileSync(path.join(__dirname, 'scenery.js'), 'utf8').matchAll(/^  (\w+)\(L, r, night\)/gm)].map(m => m[1])],
    length: Object.fromEntries([...src.slice(src.indexOf('export const LENGTH')).split('\n')[0].matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]]))};
}
function checkScene(A, story, s, i) {
  const at = `scene ${i + 1}`, one = (v, list, what) => list.includes(v) || die(`${at}: unknown ${what} "${v}". Use ${list.join(', ')}`);
  one(s.set || 'studio', A.sets, 'set'); (s.props || []).forEach(p => one(p.kind, A.props, 'prop'));
  for (const id in s.place) { if (!story.cast?.[id]) die(`${at}: "${id}" is not in "cast"`); one(story.cast[id].kind, A.kinds, 'kind'); }
  (s.do || []).forEach(a => { one(a.do, A.acts, 'action'); if (!s.place[a.who]) die(`${at}: ${a.do} is for "${a.who}", who is not in "place"`); a.at ??= 0; a.for ??= A.length[a.do]; });
}

// The pop-up book: scenes with a "spread" turn to a new page, the others stay on the page before.
const TIMES = ['at', 'until', 'for', 'rise', 'set', 'open', 'unfold', 'fold', 'fly', 'skyAt', 'pop', 'paint'];
function checkBook(A, scenes, need) {
  if (!scenes[0].spread) die('the popup look opens its book in scene 1, so scene 1 needs a "spread"');
  let page;
  scenes.forEach((s, i) => {
    const bad = (v, list, what) => { if (v && !list.includes(v)) die(`scene ${i + 1}: unknown ${what} "${v}". Use ${list.join(', ')}`); };
    bad(s.view, A.views, 'view'); if (s.spread) page = s.spread;
    (s.spread?.pieces || []).forEach(p => bad(p.kind, [...A.pieces, ...A.props], 'piece'));
    (s.cues || []).forEach(c => { c.target = page.pieces?.find(p => p.id === c.piece || p.kind === c.piece) || die(`scene ${i + 1}: no piece "${c.piece}" on this page`); });
    (s.desk || []).forEach(d => { bad(d.kind, ['page', 'pencil', 'mug', ...A.props], 'desk thing'); if (d.kind === 'page') { need(d.image, i); d.image = path.basename(d.image); } });
  });
}
// The sitcom look: one speaker per scene, so every line is its own shot.
function checkSitcom(story) {
  const src = fs.readFileSync(path.join(__dirname, 'sitcom.js'), 'utf8'), names = (a, b) => [...src.slice(src.indexOf(a), src.indexOf(b)).matchAll(/^  (\w+)\(/gm)].map(m => m[1]);
  const kinds = names('const KINDS', 'const REST'), acts = names('const ACTIONS', 'const STAY'), sets = names('const WORLDS', 'const FRONT');
  story.scenes.forEach((s, i) => {
    const one = (v, list, what) => list.includes(v) || die(`scene ${i + 1}: unknown ${what} "${v}". Use ${list.join(', ')}`), here = Object.keys(s.place || {});
    one(s.set, sets, 'set'); one(s.camera || 'wide', ['wide', 'two', 'close'], 'camera'); here.forEach(id => { one(id, Object.keys(story.cast || {}), 'cast member'); one(story.cast[id].kind, kinds, 'kind'); });
    if (s.camera === 'close') one(s.on || s.who, here, 'person for the close shot'); if (s.who) one(s.who, Object.keys(story.cast), 'speaker');
    (s.do || []).forEach(a => { one(a.do, acts, 'action'); one(a.who, here, 'person'); a.at ??= 0; if (['walk', 'leave', 'arrive'].includes(a.do)) a.for ??= .7; });
    s.quick = i < story.scenes.length - 1;
  });
}
// Swaps the story for one scene per character: front, side, and pleased.
function castSheet(story) {
  if (story.style === 'sitcom') { const people = Object.entries(story.cast); story.cast = Object.fromEntries(people.flatMap(([id, c]) => [0, 1, 2].map(i => [id + i, c]))); story.voice = null; story.scenes = people.map(([id, c]) => ({card: c, say: '-', seconds: 3, set: 'kitchen', fridge: false, place: {[id + 0]: {x: 190, size: .56}, [id + 1]: {x: 540, size: .56}, [id + 2]: {x: 890, size: .56}}, do: [{who: id + 1, do: 'point', at: 0}, {who: id + 2, do: 'panic', at: 0}]})); return; }
  const book = story.style === 'popup', found = story.scenes.flatMap(s => s.spread?.pieces || []).find(p => p.kind === 'crumple'), cast = {}, scenes = [];
  const add = (card, place, act, pieces = []) => scenes.push({card, say: '-', seconds: 4, view: 'mid', camera: 'mid', orbit: 0, place, do: act, ...(book && {spread: {sky: 'dawn', ground: 'meadow', pieces}, ...(!scenes.length && {cover: {title: '', open: -4}})})});
  for (const [id, c] of Object.entries(story.cast || {})) {
    if (!c.kind) continue;
    const at = [[-1.25, 0], [0, 75], [1.25, 0]].map(([x, face], i) => { cast[id + i] = c; return [id + i, {x: book ? x : x * .8, z: book ? 2.7 : 0, face, at: 0}]; });
    add(c, Object.fromEntries(at), [{who: id + 2, do: 'heart', at: 1}]);
  }
  if (book && found) add(found, {}, [], [{x: -1.4}, {x: .05, unfold: 1}, {x: 1.35, unfold: 1, fold: 1, turn: 125, size0: .8}].map(p => ({kind: 'crumple', z: 2.7, color: found.color, size0: .95, ...p})));
  Object.assign(story, {cast, scenes, voice: null});
}
function load(tmp) {
  const f = path.join(dir, 'story.json');
  if (!fs.existsSync(f)) die(`no story.json in ${dir}`);
  let story; try { story = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die('story.json: ' + e.message); }
  const toon = story.style === 'sitcom' && cmd !== 'styles';
  if (cmd === 'cast') castSheet(story);
  const {scenes} = story;
  if (!Array.isArray(scenes) || !scenes.length) die('story.json needs a "scenes" list');
  if (cmd !== 'styles' && !STYLES.includes(story.style)) die(`"style" must be one of ${STYLES.join(', ')}`);
  if (cmd === 'voice') return narrate(story);
  const A = import3d(), solid = SOLID.includes(story.style) || (cmd === 'styles' && scenes[0].place);
  const book = story.style === 'popup' && cmd !== 'styles';
  if (toon) checkSitcom(story);
  if (book) checkBook(A, scenes, (f, i) => (f && fs.existsSync(path.join(dir, path.basename(f)))) || die(`scene ${i + 1}: ${f} not found in the story folder`));
  scenes.forEach((s, i) => {
    if (!s.say) die(`scene ${i + 1} has no "say"`);
    if (solid && !s.place && !s.sprites && !s.backdrop) die(`scene ${i + 1}: the ${story.style} look is 3D, so every scene needs a "place"`);
    if (s.place && !toon) checkScene(A, story, s, i);
    // Pictures of the user's own: a backdrop, a product card, and characters drawn in several poses.
    const need = f => (f && fs.existsSync(path.join(dir, path.basename(f)))) || die(`scene ${i + 1}: ${f} not found in the story folder`);
    if (s.backdrop) need(s.backdrop);
    if (s.shot) need(s.shot.image);
    (s.sprites || []).forEach(c => {
      const poses = story.cast?.[c.who]?.poses || die(`scene ${i + 1}: "${c.who}" needs "poses" in "cast"`);
      if (!c.poses?.length) die(`scene ${i + 1}: ${c.who} needs a "poses" list such as [{"pose": "smile", "at": 0}]`);
      c.poses.forEach(q => { if (!poses[q.pose]) die(`scene ${i + 1}: ${c.who} has no pose "${q.pose}". Use ${Object.keys(poses).join(', ')}`); need(poses[q.pose]); q.src = path.basename(poses[q.pose]); q.at ??= 0; });
    });
    if (!s.art) return;
    const p = path.join(dir, s.art), ext = path.extname(p).slice(1).toLowerCase();
    if (!fs.existsSync(p)) die(`scene ${i + 1}: ${s.art} not found`);
    // Prefix ids so two drawings can both have, say, a clipPath called "cup".
    s.art = ext === 'svg'
      ? fs.readFileSync(p, 'utf8').replace(/<\?xml.*?\?>/s, '').replace(/\bid="/g, `id="s${i}-`).replace(/url\(#/g, `url(#s${i}-`).replace(/href="#/g, `href="#s${i}-`)
      : `<img src="data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${fs.readFileSync(p).toString('base64')}">`;
  });
  let cuts, voice = null;
  if (story.voice === 'scenes') ({cuts, voice} = joinVoice(scenes, tmp));
  else if (story.voice) {
    voice = path.join(dir, story.voice);
    if (!fs.existsSync(voice)) die(`voice file ${story.voice} not found`);
    cuts = splitVoice(voice, scenes);
  } else cuts = scenes.reduce((c, s) => [...c, c.at(-1) + (s.seconds || Math.max(2.5, weight(s.say) / 10.5 + .7))], [0]);
  const env = voice && loudness(voice);
  scenes.forEach((s, i) => {
    s.start = cuts[i]; s.end = cuts[i + 1];
    if (!(s.end > s.start)) die(`scene ${i + 1} ends before it starts: check the "start" values`);
    const ph = phrases(s.say), sum = ph.reduce((x, p) => x + weight(p), 0), from = s.start + .12, to = s.end - (s.gap || .22), f = path.join(dir, 'voice/auto', `${i + 1}.json`);
    // Real word times when the voice service gave them, otherwise in proportion to length.
    let clock = x => from + x * (to - from);
    if (s.auto && fs.existsSync(f)) {
      const w = JSON.parse(fs.readFileSync(f)), all = w.reduce((x, q) => x + weight(q[2]), 0); let acc = 0;
      if (w.length > 2) { const k = w.map(q => [acc / all, (acc += weight(q[2])) / all, q[0] - w[0][0], q[1]]); clock = x => { const q = k.find(q => x < q[1] - 1e-6) || k.at(-1); return Math.min(to, from + q[2] + q[3] * Math.max(0, Math.min(1, (x - q[0]) / (q[1] - q[0])))); }; }
    }
    let acc = 0; const marks = [0, ...ph.map(p => (acc += weight(p)) / sum)].map((x, k, l) => k === l.length - 1 ? to + .1 : clock(x));
    s.caps = ph.map((text, k) => ({text, start: marks[k], end: marks[k + 1]}));
    // "c3" means the moment caption 3 appears, "c3+0.5" half a second later. It survives a change of voice.
    for (const o of [...(s.do || []), ...(s.labels || []), ...(s.teach?.items || []), ...(s.props || []), ...(s.shot?.moves || []), ...(typeof s.paint === 'string' ? [s] : []), ...(s.sprites || []).flatMap(c => c.poses), ...(book ? [s.spread, s.cover, s.lamp, ...(s.spread?.pieces || []), ...(s.cues || []), ...Object.values(s.place || {})] : [])].filter(Boolean)) for (const k of TIMES) {
      const m = typeof o[k] === 'string' && /^c(\d+)([+-][\d.]+)?$/.exec(o[k]);
      if (typeof o[k] === 'string' && !m) die(`scene ${i + 1}: "${k}": "${o[k]}" should be seconds, or a caption such as "c2" or "c2+0.5"`);
      if (!m) continue;
      if (!s.caps[m[1] - 1]) die(`scene ${i + 1}: "${k}": "${o[k]}", but it has ${s.caps.length} captions`);
      o[k] = Math.max(0, s.caps[m[1] - 1].start - s.start + Number(m[2] || 0)); if (k === 'for') o[k] -= o.at || 0;
    }
    if (book) { // pieces outlive their scene, so they keep time from the start of the clip
      const abs = o => { for (const k of TIMES) if (k !== 'for' && typeof o?.[k] === 'number') o[k] += s.start; };
      abs(s.spread); (s.spread?.pieces || []).filter(p => A.pieces.includes(p.kind)).forEach(abs);
      (s.cues || []).forEach(({piece, target, ...c}) => { abs(c); Object.assign(target, c); }); delete s.cues;
    }
    (s.do || []).forEach(a => {
      a.for ??= s.end - s.start - a.at;
      if (a.at >= s.end - s.start) console.log(`note: scene ${i + 1} lasts ${(s.end - s.start).toFixed(1)}s, so ${a.who} never gets to ${a.do} at ${a.at}s`);
    });
  });
  return {story, scenes, voice, env, total: cuts.at(-1)};
}

function html({story, scenes, env}, style) {
  const uri = f => `data:font/woff2;base64,${fs.readFileSync(path.join(SKILL, 'assets/fonts', f)).toString('base64')}`;
  const face = (name, slug) => ['thai', 'latin'].map(s =>
    `@font-face{font-family:'${name}';font-weight:600;src:url(${uri(`${slug}-${s}-600-normal.woff2`)});unicode-range:${s === 'thai' ? 'U+0E00-0E7F,U+200C-200D,U+25CC' : 'U+0000-00FF,U+2013-2026,U+2122'}}`).join('');
  return `<!doctype html><html lang="th"><meta charset="utf-8"><style>${face('Mitr', 'mitr')}${face('IBM Plex Sans Thai', 'ibm-plex-sans-thai')}${face('Mali', 'mali')}
${fs.readFileSync(path.join(SKILL, 'assets/styles.css'), 'utf8')}</style>
<svg width="0" height="0" style="position:absolute"><filter id="cut" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">
<feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/><feGaussianBlur in="d" stdDeviation="1.6"/><feComponentTransfer result="o"><feFuncA type="linear" slope="6" intercept="-2.2"/></feComponentTransfer>
<feFlood flood-color="#fffdf6"/><feComposite in2="o" operator="in" result="w"/><feOffset in="o" dy="9"/><feGaussianBlur stdDeviation="6"/><feComponentTransfer result="s"><feFuncA type="linear" slope=".35"/></feComponentTransfer>
<feMerge><feMergeNode in="s"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>
<div id="stage"></div><script>const DATA=${JSON.stringify({scenes, style, cast: story.cast, env, q: cmd === 'motion' ? .35 : 1}).replace(/</g, '\\u003c')};</script><script type="module" src="player.js"></script></html>`;
}

async function open(browser, data, style) {
  const page = await browser.newPage({viewport: {width: W, height: H}});
  page.on('pageerror', e => die('page: ' + e.message));
  // Served from memory under a made-up address: modules need one, and nothing leaves the machine.
  await page.route('http://story.local/**', r => {
    const n = path.basename(new URL(r.request().url()).pathname);
    if (n === 'index.html') return r.fulfill({contentType: 'text/html; charset=utf-8', body: html(data, style)});
    if (r.request().url().includes('/shot/')) return r.fulfill({contentType: 'image/' + (/\.(png|webp)$/i.exec(n)?.[1].toLowerCase() || 'jpeg'), body: fs.readFileSync(path.join(dir, decodeURIComponent(n)))});
    const f = {'player.js': path.join(__dirname, n), 'actors.js': path.join(__dirname, n), 'book.js': path.join(__dirname, n), 'scenery.js': path.join(__dirname, n), 'sitcom.js': path.join(__dirname, n), 'three.js': path.join(SKILL, 'assets', n)}[n];
    return f ? r.fulfill({contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(f, 'utf8')}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto('http://story.local/index.html'); await page.waitForFunction(() => window.ready);
  const sizes = await page.evaluate(() => window.ready);
  return {page, sizes, shot: async (t, file, clip) => { await page.evaluate(x => window.seek(x), t); await page.screenshot({path: file, type: 'jpeg', quality: 93, clip}); }};
}

const esc = x => String(x).replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;');
// A page of cards, saved as a picture that reads well on a phone.
async function poster(browser, data, style, body, file) {
  const page = await browser.newPage({viewport: {width: 1080, height: 800}, deviceScaleFactor: 1.6}), faces = /<style>([\s\S]*?)\n/.exec(html(data, style))[1];
  await page.setContent(`<meta charset="utf-8"><style>${faces} *{box-sizing:border-box;margin:0}body{font-family:'IBM Plex Sans Thai';font-weight:600;background:#f4ecdc;color:#33261d;padding:36px;font-size:29px;line-height:1.6}h1{font-size:50px;margin-bottom:24px}section{background:#fffdf7;border-radius:26px;padding:26px;margin-bottom:28px}h2{font-size:36px;display:flex;gap:18px;align-items:center;margin-bottom:16px}h2 b{background:#8f2f3b;color:#fff;border-radius:50%;min-width:58px;height:58px;display:grid;place-items:center}h2 i{margin-left:auto;font-style:normal;color:#8a7460;font-size:27px;white-space:nowrap}section>img{width:100%;border-radius:18px;display:block;margin-bottom:16px}.p{display:flex;gap:14px}.p img{width:calc((100% - 28px)/3);border-radius:16px}.say{font-size:33px;color:#8f2f3b;margin:16px 0 4px}</style>${body}`);
  await page.evaluate(() => document.fonts.ready); await page.screenshot({path: file, fullPage: true, type: 'jpeg', quality: 88}); await page.close();
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'story-'));
  process.on('exit', () => fs.rmSync(tmp, {recursive: true, force: true}));
  const data = load(tmp); if (!data) return;
  const {story, scenes, voice, total} = data;
  let pw; try { pw = require('playwright'); } catch { die('Playwright is missing. Run: npm i -g playwright && npx playwright install chromium'); }
  fs.mkdirSync(out, {recursive: true});
  const browser = await pw.chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  try {
    const row = (n, file, cols = 4) => ff('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, '%05d.jpg'), '-vf', `scale=432:-2,tile=${Math.min(n, cols)}x${Math.ceil(n / cols)}:padding=16:color=white`, '-frames:v', '1', file]);
    const still = s => Math.max(s.start, s.end - .3);
    if (cmd === 'styles') {
      const list = scenes[0].place ? (scenes[0].art ? STYLES : SOLID) : FLAT;
      await Promise.all(list.map(async (st, i) => (await open(browser, data, st)).shot(still(scenes[0]), path.join(tmp, `${String(i).padStart(5, '0')}.jpg`))));
      row(list.length, path.join(out, 'styles.png'), list.length); console.log(path.join(out, 'styles.png'), '\nleft to right:', list.join(', '));
      return;
    }
    scenes.forEach((s, i) => console.log(`scene ${i + 1}: ${s.start.toFixed(1)}-${s.end.toFixed(1)}s  ${s.caps.map(c => c.text).join(' | ')}`));
    if (total > 60) console.log(`note: ${total.toFixed(0)}s is long for this format; 20-45s holds people better`);
    if (cmd === 'sheet') {
      const p = await open(browser, data, story.style);
      p.sizes.forEach((z, i) => z < 70 && console.log(`note: scene ${i + 1} title shrank to ${z}px; shorten its longest line`));
      for (const [i, s] of scenes.entries()) await p.shot(still(s), path.join(tmp, `${String(i).padStart(5, '0')}.jpg`));
      row(scenes.length, path.join(out, 'sheet.png')); console.log(path.join(out, 'sheet.png'));
      return;
    }
    if (cmd === 'cast') {
      const p = await open(browser, data, story.style), cards = [];
      await p.page.addStyleTag({content: '.caps{display:none!important}'});
      for (const [i, s] of scenes.entries()) { const f = path.join(tmp, `c${i}.jpg`); await p.shot(s.end - .6, f, {x: 0, y: 620, width: W, height: 860}); cards.push(`<section><img src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}"><h2>${esc(s.card.name || s.card.kind)}</h2><p>${esc(s.card.about || '')}</p></section>`); }
      await poster(browser, data, story.style, `<h1>${esc(story.name || '')} · ตัวละคร</h1>${cards.join('')}`, path.join(out, 'cast.jpg'));
      console.log(path.join(out, 'cast.jpg'));
      return;
    }
    if (cmd === 'board') { // one card per scene: up to three frames, the words, and what happens
      const p = await open(browser, data, story.style), cards = [];
      await p.page.addStyleTag({content: '.caps{display:none!important}'});
      for (const [i, s] of scenes.entries()) {
        const len = s.end - s.start, pics = [];
        for (const [k, f] of (s.board || [.5]).entries()) { const file = path.join(tmp, `b${i}-${k}.jpg`); await p.shot(s.start + f * len, file); pics.push(`<img src="data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}">`); }
        cards.push(`<section><h2><b>${i + 1}</b>${esc(s.name || (s.title || []).join(' ').replace(/\*/g, ''))}<i>${s.start.toFixed(0)}-${s.end.toFixed(0)} วิ</i></h2><div class="p">${pics.join('')}</div><p class="say">“${esc(spoken(s.say))}”</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}</section>`);
      }
      const per = 4, files = [];
      for (let k = 0; k * per < cards.length; k++) { const f = path.join(out, `board-${k + 1}.jpg`); await poster(browser, data, story.style, (k ? '' : `<h1>${esc(story.name || 'Storyboard')} · ${total.toFixed(0)} วินาที</h1>`) + cards.slice(k * per, k * per + per).join(''), f); files.push(f); }
      console.log(files.join('\n'));
      return;
    }
    if (cmd === 'motion') {
      const ts = []; for (let t = .1; t < total; t += .4) ts.push(t);
      const p = await open(browser, data, story.style);
      for (const [i, t] of ts.entries()) await p.shot(t, path.join(tmp, `${String(i).padStart(5, '0')}.jpg`));
      ff('ffmpeg', ['-y', '-v', 'error', '-i', path.join(tmp, '%05d.jpg'), '-vf', `crop=1080:1160:0:500,scale=230:-2,tile=8x${Math.ceil(ts.length / 8)}:padding=4:color=white`, '-frames:v', '1', path.join(out, 'motion.jpg')]);
      console.log(path.join(out, 'motion.jpg'));
      return;
    }
    const n = Math.round(total * FPS); let next = 0;
    await Promise.all(Array.from({length: Math.min(4, os.cpus().length)}, async () => {
      const p = await open(browser, data, story.style);
      while (next < n) { const i = next++; await p.shot(i / FPS, path.join(tmp, `${String(i).padStart(5, '0')}.jpg`)); if (i && i % 150 === 0) console.log(`${i}/${n} frames`); }
    }));
    const p = await open(browser, data, story.style);
    await p.page.addStyleTag({content: '.caps{display:none!important}'});
    await p.shot(still(scenes[0]), path.join(out, 'cover.jpg'));
    const audio = voice ? ['-i', voice] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
    ff('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(tmp, '%05d.jpg'), ...audio, '-map', '0:v', '-map', '1:a',
      ...(voice ? ['-af', 'highpass=f=80,loudnorm=I=-14:TP=-1.5:LRA=11,apad'] : []), '-t', String(n / FPS), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', path.join(out, 'video.mp4')]);
    console.log(path.join(out, 'video.mp4') + `  ${total.toFixed(1)}s\n` + path.join(out, 'cover.jpg'));
  } finally { await browser.close(); }
})().catch(e => die(e.message));

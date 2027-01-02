// Lunchbox shapes, colours and patterns. Used by the game and by the drawing scripts, so that the two always agree.
// Every lid is drawn on a sheet of 620 by 440 units with its middle at (310, 214), like the first three lunchboxes.
const BoxKit = (() => {
  const T2 = Math.PI * 2, rr2 = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const flower = (rx, ry) => { const p = new Path2D(); for (let i = 0; i <= 200; i++) { const t = i / 200 * T2, k = .8 + .2 * Math.pow(Math.abs(Math.cos(2.5 * t)), .62), x = 310 + Math.sin(t) * rx * k, y = 218 - Math.cos(t) * ry * k; i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); return p; };
  const CAT = 'M58 218C58 150 62 90 78 34C83 15 102 12 118 25L196 78C270 60 350 60 424 78L502 25C518 12 537 15 542 34C558 90 562 150 562 218C562 334 452 414 310 414C168 414 58 334 58 218Z';
  const MOON = 'M44 50H576Q606 50 604 82C598 276 474 396 310 396C146 396 22 276 16 82Q14 50 44 50Z';
  const scaled = (d, sx, sy, cx, cy) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([sx, 0, 0, sy, cx - cx * sx, cy - cy * sy])); return p; };
  // body: everything that takes the colour. panel: the flat top, where patterns and charms go. inner: the inside of the open box.
  // main and sides: clear places for food in the open box, as x, y, width and height from the middle. wall: x of the divider.
  const S = {
    classic: { body: rr2(24, 14, 572, 400, 82), panel: rr2(56, 46, 508, 336, 58), inner: rr2(52, 46, 516, 334, 54), main: [-98, 0, 292, 292], sides: [[166, -108, 164, 100], [166, 0, 164, 100], [166, 108, 164, 100]], wall: 68, colour: 'red' },
    cedar: { body: rr2(16, 14, 588, 400, 200), panel: rr2(34, 32, 552, 364, 182), inner: rr2(36, 34, 548, 360, 180), main: [-106, 0, 262, 262], sides: [[122, -104, 138, 90], [150, 0, 190, 100], [122, 104, 138, 90]], wall: 40, colour: 'wood' },
    jubako: { body: (() => { const p = rr2(16, 10, 588, 322, 24); p.addPath(rr2(26, 300, 568, 116, 20)); return p; })(), panel: rr2(38, 30, 544, 282, 12), inner: rr2(44, 34, 532, 278, 14), main: [-104, -41, 292, 256], sides: [[164, -129, 176, 86], [164, -41, 176, 86], [164, 47, 176, 86]], wall: 62, colour: 'black' },
    shokado: { body: rr2(104, 8, 412, 412, 22), panel: rr2(124, 28, 372, 372, 12), inner: rr2(126, 30, 368, 368, 12), main: [-92, -92, 170, 170], sides: [[92, -92, 168, 150], [-92, 92, 168, 150], [92, 92, 168, 150]], wall: 0, colour: 'purple' },
    bamboo: { body: rr2(16, 14, 588, 400, 74), panel: rr2(50, 48, 520, 332, 50), inner: rr2(48, 46, 524, 336, 50), main: [-98, 0, 288, 292], sides: [[168, -108, 164, 100], [168, 0, 164, 100], [168, 108, 164, 100]], wall: 68, colour: 'wood' },
    blossom: { body: flower(270, 208), panel: flower(244, 184), inner: flower(242, 182), main: [-90, 2, 208, 214], sides: [[84, -92, 114, 80], [130, -6, 178, 88], [98, 86, 140, 88]], wall: 22, colour: 'pink' },
    moon: { body: new Path2D(MOON), panel: scaled(MOON, .92, .88, 310, 200), inner: scaled(MOON, .92, .88, 310, 200), main: [-84, -14, 256, 236], sides: [[172, -96, 168, 90], [150, -4, 150, 88], [124, 78, 114, 74]], wall: 60, colour: 'blue' },
    cat: { body: new Path2D(CAT), panel: scaled(CAT, .9, .88, 310, 224), inner: scaled(CAT, .9, .88, 310, 224), main: [-86, 26, 250, 236], sides: [[132, -62, 144, 88], [140, 28, 156, 90], [112, 110, 114, 74]], wall: 44, colour: 'yellow' },
  };
  const COLOURS = { wood: '#e8bd80', red: '#d8443a', pink: '#f4a3b8', yellow: '#f5c044', green: '#86b765', blue: '#5b9fd0', purple: '#9d80c8', black: '#38302f' };
  const INK = { wood: '#c4503c', red: '#ffd98a', pink: '#fffafa', yellow: '#fff8e2', green: '#f8fbe6', blue: '#f4fbff', purple: '#ffeccb', black: '#f0c25c' };
  // ---- traditional Japanese patterns, drawn over the whole 620 by 440 sheet
  const five = (g, x, y, r, a = 0) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(a + i * T2 / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .5, -r * .3, -r * .62, -r * .92, -r * .13, -r); g.lineTo(0, -r * .86); g.lineTo(r * .13, -r); g.bezierCurveTo(r * .62, -r * .92, r * .5, -r * .3, 0, 0); g.fill(); g.restore(); } };
  const P = {
    plain() {},
    waves(g) { const r = 36; for (let j = 0, y = -10; y < 480; j++, y += r / 2) for (let x = j % 2 ? 0 : -r; x < 660; x += r * 2) for (const k of [1, .7, .4]) { g.save(); g.beginPath(); g.rect(x - r, y - r, r * 2, r); g.clip(); g.globalCompositeOperation = 'source-over'; if (k === 1) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r, 0, T2); g.fill(); g.globalCompositeOperation = 'source-over'; } g.beginPath(); g.arc(x, y, r * k - 2, Math.PI, T2); g.stroke(); g.restore(); } },
    hemp(g) { const s = 46, h = s * Math.sqrt(3) / 2; for (let j = -1; j < 14; j++) for (let i = -1; i < 16; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * h; for (const up of [1, -1]) { const A = up > 0 ? [[x, y], [x + s, y], [x + s / 2, y + h]] : [[x, y], [x + s, y], [x + s / 2, y - h]], cx = (A[0][0] + A[1][0] + A[2][0]) / 3, cy = (A[0][1] + A[1][1] + A[2][1]) / 3; g.beginPath(); g.moveTo(...A[0]); g.lineTo(...A[1]); g.lineTo(...A[2]); g.closePath(); for (const q of A) { g.moveTo(cx, cy); g.lineTo(...q); } g.stroke(); } } },
    checks(g) { const s = 44; g.globalAlpha *= .62; for (let j = 0; j < 11; j++) for (let i = 0; i < 15; i++) if ((i + j) % 2) g.fillRect(i * s - 8, j * s - 6, s, s); },
    circles(g) { const r = 34; for (let j = -1; j < 15; j++) for (let i = -1; i < 11; i++) { g.beginPath(); g.arc(i * r * 2 + (j % 2 ? r : 0) + 4, j * r + 6, r, 0, T2); g.stroke(); } },
    dots(g) { for (let j = 0; j < 13; j++) for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(i * 38 + (j % 2 ? 19 : 0), j * 36 + 6, 9.5, 9, 0, 0, T2); g.fill(); } },
    blossom(g) { const at = [[90, 90, 34, 0], [196, 170, 22, .5], [300, 84, 40, .3], [420, 150, 28, .8], [522, 92, 36, .1], [120, 262, 40, .4], [246, 300, 30, 0], [352, 226, 26, .6], [470, 280, 42, .2], [560, 214, 20, .9], [70, 360, 24, .3], [180, 376, 28, .7], [330, 374, 36, .5], [420, 380, 20, 0], [548, 372, 30, .4], [196, 46, 20, .2], [410, 40, 20, .7]]; for (const [x, y, r, a] of at) { g.save(); g.globalAlpha *= .92; five(g, x, y, r, a); g.restore(); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r * .1, 0, T2); g.fill(); g.lineWidth = Math.max(1, r * .035); for (let i = 0; i < 5; i++) { const t = a + i * T2 / 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(t) * r * .42, y - Math.cos(t) * r * .42); g.stroke(); } g.restore(); } },
    paws(g) { for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 88 + (j % 2 ? 44 : 0) + 6, j * 78 + 26); g.rotate((i * 7 + j * 5) % 5 * .22 - .44); g.beginPath(); g.ellipse(0, 8, 15, 12, 0, 0, T2); g.fill(); for (const [x, y] of [[-18, -6], [-7, -16], [7, -16], [18, -6]]) { g.beginPath(); g.ellipse(x, y, 5.6, 7.4, x * .02, 0, T2); g.fill(); } g.restore(); } },
  };
  const CLOTHS = { indigo: ['#3f5f9e', '#f1f5ff', 'hemp'], sakura: ['#f3a5b9', '#fffafa', 'blossom'], sea: ['#3f9a98', '#f0fbf6', 'waves'], sunny: ['#f3bd4a', '#fff8e4', 'checks'], berry: ['#c9444f', '#ffe9d2', 'dots'], plum: ['#8a6bb8', '#fbeede', 'paws'] };
  const BANDS = { red: ['#d8443a', '#fff3e2', 'stripe'], blue: ['#3f7fb8', '#ffffff', 'dots'], green: ['#6ba24c', '#f6f8dc', 'wave'], pink: ['#ee8fa8', '#ffffff', 'flower'], yellow: ['#f2b636', '#a8551f', 'paw'] };
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function pattern(name, ink, R = 2) { const c = canvasOf(620 * R, 440 * R), g = c.getContext('2d'); g.scale(R, R); g.fillStyle = g.strokeStyle = ink; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; (P[name] || P.plain)(g); return c; }
  return { CLOTHS, BANDS, SHAPES: S, COLOURS, INK, PATTERNS: P, pattern, canvasOf, five };
})();

// The pictures, with their size and anchor. They are loaded only when they are needed.
const BOX_META = {"bx_classic_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_classic_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_classic_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_classic_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_cedar_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_cedar_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_cedar_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_cedar_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_jubako_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_jubako_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_jubako_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_jubako_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_shokado_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_shokado_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_shokado_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_shokado_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_bamboo_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_bamboo_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_bamboo_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_bamboo_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_blossom_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_blossom_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_blossom_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_blossom_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_moon_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_moon_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_moon_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_moon_in":{"w":620,"h":440,"ax":310,"ay":214},"bx_cat_shade":{"w":620,"h":440,"ax":310,"ay":214},"bx_cat_over":{"w":620,"h":440,"ax":310,"ay":214},"bx_cat_tray":{"w":620,"h":440,"ax":310,"ay":214},"bx_cat_in":{"w":620,"h":440,"ax":310,"ay":214},"cloth_indigo":{"w":620,"h":620,"ax":310,"ay":310},"cloth_sakura":{"w":620,"h":620,"ax":310,"ay":310},"cloth_sea":{"w":620,"h":620,"ax":310,"ay":310},"cloth_sunny":{"w":620,"h":620,"ax":310,"ay":310},"cloth_berry":{"w":620,"h":620,"ax":310,"ay":310},"cloth_plum":{"w":620,"h":620,"ax":310,"ay":310},"wrap_indigo":{"w":620,"h":440,"ax":310,"ay":214},"wrap_sakura":{"w":620,"h":440,"ax":310,"ay":214},"wrap_sea":{"w":620,"h":440,"ax":310,"ay":214},"wrap_sunny":{"w":620,"h":440,"ax":310,"ay":214},"wrap_berry":{"w":620,"h":440,"ax":310,"ay":214},"wrap_plum":{"w":620,"h":440,"ax":310,"ay":214},"band_red":{"w":90,"h":440,"ax":45,"ay":214},"band_blue":{"w":90,"h":440,"ax":45,"ay":214},"band_green":{"w":90,"h":440,"ax":45,"ay":214},"band_pink":{"w":90,"h":440,"ax":45,"ay":214},"band_yellow":{"w":90,"h":440,"ax":45,"ay":214},"charm_sakura":{"w":150,"h":150,"ax":75,"ay":75},"charm_maple":{"w":150,"h":150,"ax":75,"ay":75},"charm_fan":{"w":150,"h":150,"ax":75,"ay":75},"charm_crane":{"w":150,"h":150,"ax":75,"ay":75},"charm_fuji":{"w":150,"h":150,"ax":75,"ay":75},"charm_koi":{"w":150,"h":150,"ax":75,"ay":75},"charm_lantern":{"w":150,"h":150,"ax":75,"ay":75},"charm_temari":{"w":150,"h":150,"ax":75,"ay":75},"charm_moon":{"w":150,"h":150,"ax":75,"ay":75},"charm_bow":{"w":150,"h":150,"ax":75,"ay":75},"charm_star":{"w":150,"h":150,"ax":75,"ay":75},"charm_heart":{"w":150,"h":150,"ax":75,"ay":75},"thumb_classic":{"w":620,"h":440,"ax":310,"ay":214},"thumb_cedar":{"w":620,"h":440,"ax":310,"ay":214},"thumb_jubako":{"w":620,"h":440,"ax":310,"ay":214},"thumb_shokado":{"w":620,"h":440,"ax":310,"ay":214},"thumb_bamboo":{"w":620,"h":440,"ax":310,"ay":214},"thumb_blossom":{"w":620,"h":440,"ax":310,"ay":214},"thumb_moon":{"w":620,"h":440,"ax":310,"ay":214},"thumb_cat":{"w":620,"h":440,"ax":310,"ay":214}};

// ================================================================ the lunchboxes
const Boxes = (() => {
  const { SHAPES, COLOURS, INK, PATTERNS, CLOTHS, BANDS } = BoxKit, W = 620, H = 440, CX = 310, CY = 214, shapes = Object.keys(SHAPES), pats = Object.keys(PATTERNS);
  const CHARMS = ['sakura', 'maple', 'fan', 'crane', 'fuji', 'koi', 'lantern', 'temari', 'moon', 'bow', 'star', 'heart', 'plum', 'pickle', 'toast', 'rumi'];
  const kinds = [
    { id: 'classic', name: 'Picnic box', based: 'the everyday Japanese plastic box with side clips' },
    { id: 'cedar', name: 'Cedar box', based: 'magewappa: thin cedar bent into an oval and stitched with cherry bark, from Akita' },
    { id: 'jubako', name: 'Stacking box', based: 'jubako: lacquered boxes in tiers for special days' },
    { id: 'shokado', name: 'Four-part box', based: 'shokado bento: a square lacquered box with a cross-shaped divider' },
    { id: 'bamboo', name: 'Bamboo box', based: 'ajiro: a box woven from strips of bamboo' },
    { id: 'blossom', name: 'Plum blossom box', based: 'the plum blossom shape of some bentwood boxes' },
    { id: 'moon', name: 'Half-moon box', based: 'hangetsu: the half-moon lunchbox' },
    { id: 'cat', name: 'Cat box', based: 'the animal-shaped boxes made for Japanese children' }];
  const FIRST_LOOK = { classic: ['red', 'paws'], cedar: ['wood', 'plain'], jubako: ['black', 'blossom'], shokado: ['purple', 'waves'], bamboo: ['wood', 'plain'], blossom: ['pink', 'circles'], moon: ['blue', 'hemp'], cat: ['yellow', 'dots'] };
  const start = id => ({ shape: id, colour: FIRST_LOOK[id][0], pattern: FIRST_LOOK[id][1], charms: [], band: null, cloth: 'indigo' }), presets = shapes.map(start), fresh = () => start('classic');
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
  function clean(l) {
    const b = fresh(); if (!l || typeof l !== 'object') return b; const o = has(SHAPES, l.shape) ? start(l.shape) : b;
    if (has(COLOURS, l.colour)) o.colour = l.colour; if (has(PATTERNS, l.pattern)) o.pattern = l.pattern; if (has(BANDS, l.band)) o.band = l.band; if (has(CLOTHS, l.cloth)) o.cloth = l.cloth;
    if (Array.isArray(l.charms)) o.charms = l.charms.filter(c => c && CHARMS.includes(c.k)).slice(-14).map(c => ({ k: c.k, x: num(c.x, -300, 300), y: num(c.y, -210, 210), r: num(c.r, -.6, .6) })); return o;
  }

  // ---- pictures arrive only when they are needed, and only two shapes stay in memory
  const busy = {}, recent = []; const pic = n => busy[n] || (busy[n] = loadPicture(n, BOX_META[n]).then(ok => { if (!ok) delete busy[n]; return ok; })), parts = id => ['shade', 'over', 'tray', 'in'].map(p => `bx_${id}_${p}`);
  function load(look) {
    const id = look.shape, i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.push(id); while (recent.length > 2) { const old = recent.shift(); for (const n of parts(old)) { delete ART[n]; delete busy[n]; } }
    return Promise.all([...parts(id), ...(look.band ? ['band_' + look.band] : []), ...look.charms.filter(c => !CAST[c.k]).map(c => 'charm_' + c.k)].map(pic)).then(r => r.every(Boolean));
  }
  const ready = (look, kind) => (kind === 'base' ? ['tray', 'in'] : ['shade', 'over']).every(p => ART[`bx_${look.shape}_${p}`]) && (kind === 'base' || ((!look.band || ART['band_' + look.band]) && look.charms.every(c => CAST[c.k] || ART['charm_' + c.k])));

  // a friend's face as a round sticker
  const faces = {}; function face(id) {
    if (faces[id]) return faces[id]; const R = 2, c = BoxKit.canvasOf(150 * R, 150 * R), g = c.getContext('2d'); g.scale(R, R); const disc = r => { g.beginPath(); g.arc(75, 75, r, 0, Math.PI * 2); };
    g.save(); g.shadowColor = 'rgba(50,25,8,.45)'; g.shadowBlur = 6; g.shadowOffsetY = 6; g.fillStyle = '#fffdf6'; disc(66); g.fill(); g.restore(); g.fillStyle = { rumi: '#bfe3d4', plum: '#e3d3f5', pickle: '#cfe5f3', toast: '#fbe3a6' }[id]; disc(59); g.fill(); g.save(); disc(59); g.clip();
    const a = new Actor(id, 75, 75 + 470 * .27, .27); a.noTail = true; Object.assign(a, { mood: 'happy', blinkT: 9 }); a.draw(g); g.restore(); return faces[id] = c;
  }
  function charm(g, k, x, y, s = .8, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); if (CAST[k]) g.drawImage(face(k), -75, -75, 150, 150); else if (ART['charm_' + k]) ART['charm_' + k].draw(g, 0, 0); g.restore(); }

  // ---- one box or lid, put together once and then kept
  const kept = new Map();
  function paint(look, kind, R) {
    const s = SHAPES[look.shape], c = BoxKit.canvasOf(Math.round(W * R), Math.round(H * R)), g = c.getContext('2d'); g.scale(R, R); const lay = n => { const a = ART[`bx_${look.shape}_${n}`]; if (a) g.drawImage(a.img, 0, 0, W, H); };
    g.fillStyle = COLOURS[look.colour]; g.fill(s.body);
    if (kind === 'lid' && look.pattern !== 'plain') { g.save(); g.clip(s.panel); g.drawImage(BoxKit.pattern(look.pattern, INK[look.colour], Math.max(1, R)), 0, 0, W, H); g.restore(); }
    g.globalCompositeOperation = 'multiply'; lay(kind === 'lid' ? 'shade' : 'tray'); g.globalCompositeOperation = 'source-over'; lay(kind === 'lid' ? 'over' : 'in');
    if (kind === 'lid') { for (const q of look.charms) charm(g, q.k, CX + q.x, CY + q.y, .8, q.r); if (look.band && ART['band_' + look.band]) band(g, look); } return c;
  }
  function band(g, look) { const s = SHAPES[look.shape], x = bandX(look); g.save(); const p = new Path2D(); p.addPath(s.body, new DOMMatrix([1.012, 0, 0, 1.012, -CX * .012, -CY * .012])); g.clip(p); ART['band_' + look.band].draw(g, CX + x, CY); g.restore(); }
  const bandX = look => ({ shokado: 118, blossom: 116, moon: 150, cat: 146, cedar: 160 }[look.shape] || 188);
  function get(look, kind, R = 2) {
    const id = kind + R + JSON.stringify(kind === 'base' ? [look.shape, look.colour] : [look.shape, look.colour, look.pattern, look.charms, look.band]); if (kept.has(id)) { const c = kept.get(id); kept.delete(id); kept.set(id, c); return c; }
    const ok = ready(look, kind); if (!ok) load(look); const c = paint(look, kind, R); if (ok) { kept.set(id, c); let big = [...kept.keys()].filter(k => !k.includes('0.5')); while (big.length > 5) kept.delete(big.shift()); if (kept.size > 40) kept.delete(kept.keys().next().value); } return c;
  }
  const put = (g, c) => g.drawImage(c, -CX, -CY, W, H), base = (g, look) => put(g, get(look, 'base')), lid = (g, look) => put(g, get(look, 'lid')), thumb = (g, look) => put(g, get(look, 'lid', .5));
  function wrapped(g, look) { const n = 'wrap_' + look.cloth; if (ART[n]) ART[n].draw(g, 0, 0); else pic(n); }
  const place = ([x, y, w, h]) => ({ x, y, w, h }), slots = look => { const s = SHAPES[look.shape]; return { main: place(s.main), sides: s.sides.map(place) }; };
  const REACH = { classic: [1, 1, 0], cedar: [.92, .92, 0], jubako: [1, .8, -42], shokado: [.7, 1, 0], bamboo: [.98, 1, 0], blossom: [.72, .78, 6], moon: [.8, .62, -34], cat: [.8, .74, 22] };
  const spots = look => { const [a, b, y0] = REACH[look.shape]; return [[-150, -70, -.2], [150, 80, .16], [0, -96, .1], [-160, 92, .14], [160, -86, -.12], [0, 104, -.1], [-60, 6, .1], [80, -4, -.16]].map(([x, y, r]) => [x * a, y * b + y0, r]); };
  const probe = document.createElement('canvas').getContext('2d'), on = (look, x, y, part = 'body') => probe.isPointInPath(SHAPES[look.shape][part], x + CX, y + CY);
  return { kinds, presets, start, fresh, clean, load, base, lid, thumb, wrapped, slots, spots, charm, on, pic, band, bandX, CHARMS, shapes, pats, colours: Object.keys(COLOURS), cloths: Object.keys(CLOTHS), bands: Object.keys(BANDS) };
})();

// ================================================================ make your own lunchbox
SCENES.boxes = { bg: 'bg_kitchen', music: ['plum', 'cl_minuet'], voice: ['bx_hello', 'bx_shape', 'bx_colour', 'bx_pattern', 'bx_charms'], async run(S) {
  const B = Boxes, look = B.clean(Game.box), rumi = S.actor('rumi', 0, 0, .74, { z: 1, counter: true }), pal = S.actor(Game.friend, 0, 0, .74, { z: 1, counter: true }); sides(S, rumi, pal);
  // the arrow at the top of the screen: one step back, like the arrow on the tray, and from the first step to where the child came from. The steps that are done stay done
  const away = () => { const to = Game.after; Game.after = null; Game.made = false; if (to) Back.to(to); else Back.dreams(); }; UI.back(Game.after ? 'box' : 'dream', away);
  if (!B.shapes.includes((Game.box || {}).shape)) Object.assign(look, B.start('classic'), { pattern: 'plain' }); await Promise.all([B.load(look), ...B.shapes.map(n => B.pic('thumb_' + n))]);
  let cells = [], step = 0, drag = null, live = true, shake = 0, turn = false; const turnBack = () => { if (S.w && S.w.back) S.w.back(); else if (S.w && S.w.kind === 'tap') S.answer(prev); else turn = true; };
  const lid = S.add(new Prop(null, 400, 300, { z: 20, w: 600, h: 410, shade: () => Shade.box({ look }), paint(g) { B.lid(g, live === 'charms' ? { ...look, charms: [], band: null } : look); if (live === 'charms') for (const c of look.charms) if (c !== (drag && drag.c)) B.charm(g, c.k, c.x, c.y, .8 * (c.big || 1), c.r); } }));
  const tray = S.add(new Prop(null, 400, 1300, { z: 22, w: 10, h: 10, tw: 700, th: 150, paint(g, p) { const w = p.tw, h = p.th; keep(g, p, [w, h].map(v => v.toFixed(1)).join(), [-w / 2 - 24, -h / 2 - 18, w / 2 + 24, h / 2 + 30], q => p.wood(q, w, h)); }, wood(g, w, h) { g.save(); g.shadowColor = 'rgba(50,25,8,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#b87a48'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34); g.fill(); g.restore(); g.fillStyle = '#fff4da'; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 26); g.fill(); g.strokeStyle = 'rgba(214,150,80,.5)'; g.lineWidth = 2.5; g.setLineDash([10, 9]); g.beginPath(); g.roundRect(-w / 2 + 17, -h / 2 + 17, w - 34, h - 34, 20); g.stroke(); g.setLineDash([]); } }));
  const roundButton = (kind) => (g, p) => sprite(g, p, kind, View.S * View.dpr * p.s, [-50, -50, 50, 56], q => roundFace(q, kind)), roundFace = (g, kind) => { const ok = kind === 'ok'; g.fillStyle = 'rgba(90,40,10,.3)'; g.beginPath(); g.arc(0, 6, 46, 0, TAU); g.fill(); const q = g.createLinearGradient(0, -46, 0, 46); q.addColorStop(0, ok ? '#9bd873' : '#fff6e4'); q.addColorStop(1, ok ? '#4f9f3d' : '#f1d3a0'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 41, 0, TAU); g.stroke(); g.strokeStyle = ok ? '#fff' : '#a8622c'; g.lineWidth = 12; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(-19, 2); g.lineTo(-5, 16); g.lineTo(20, -14); } else { g.moveTo(8, -18); g.lineTo(-11, 0); g.lineTo(8, 18); } g.stroke(); };
  const next = S.add(new Prop(null, 760, 1300, { z: 26, w: 92, h: 92, paint: roundButton('ok'), next: true })), prev = S.add(new Prop(null, 40, 1300, { z: 26, w: 92, h: 92, a: .001, paint: roundButton('back'), prev: true }));
  let geo = {}; const plan = n => { const room = View.r - View.l, nav = 104, cols0 = Math.max(3, Math.floor((room - 2 * nav - 20) / 96)), rows = Math.ceil(n / cols0), cols = Math.ceil(n / rows), w = Math.min(142, (room - 2 * nav - 20) / cols), h = rows === 1 ? 118 : Math.min(108, w), th = rows * h + 38, tw = cols * w + 2 * nav + 20, y = View.b - 4 - th / 2, top = y - th / 2, free = top - View.T - 26, s = Math.min(.95, free / 424, (View.vw - 40) / 620); return { rows, cols, w, h, tw, th, y, nav, s, ly: View.T + 14 + free / 2 + (free - s * 424 > 90 ? 20 : 0) }; };
  const spot = i => { const g = geo, r = i / g.cols | 0, inRow = Math.min(g.cols, cells.length - r * g.cols), c = i % g.cols; return [400 + (c - (inRow - 1) / 2) * g.w, g.y + (r - (g.rows - 1) / 2) * g.h]; };
  const settle = (now) => { if (live === 'wrap') return; geo = plan(cells.length || 8); Object.assign(tray, { tw: geo.tw, th: geo.th }); const go = (o, x, y, more = {}) => now ? (Object.assign(o, { x, y }, more), 0) : S.to(o, { x, y, ...more }, .5, Ease.back); go(tray, 400, geo.y); go(next, 400 + geo.tw / 2 - geo.nav / 2 - 12, geo.y); go(prev, 400 - geo.tw / 2 + geo.nav / 2 + 12, geo.y); go(lid, 400, geo.ly, { s: geo.s }); cells.forEach((q, i) => { const [x, y] = spot(i); go(q, x, y); }); };
  sides(S, rumi, pal); const stand = S.place; S.place = () => { stand(); if (cells.length || live !== 'wrap') settle(true); if (S.rewrap) S.rewrap(); };
  const deal = (list, pick0) => { for (const q of cells) S.to(q, { y: q.y + 260 }, .25, Ease.in).then(() => S.drop(q)); cells = list.map((q, i) => S.add(new Prop(null, 400, View.B + 200, { z: 24, w: 100, h: 92, ...q, over: null }))); for (const q of cells) q.on = q.v === pick0; settle(); };
  const cell = (v, draw, voice) => ({ v, voice, paint(g, p) { if (p.on) { g.save(); g.fillStyle = 'rgba(255,205,84,.85)'; g.beginPath(); g.roundRect(-geo.w / 2 + 5, -geo.h / 2 + 5, geo.w - 10, geo.h - 10, 22); g.fill(); g.restore(); } g.save(); draw(g, p); g.restore(); } });
  const mini = (g, l) => { const k = (geo.w - 20) / 620; g.scale(Math.min(k, .2), Math.min(k, .2)); B.thumb(g, l); };
  const bare = o => ({ ...look, charms: [], band: null, ...o });
  // ---- choose one thing from the tray; the lid shows it at once, and the green tick goes on
  async function choose(list, key, line, after) {
    live = true; deal(list, look[key]); await S.wait(.35); S.ask(line); let changed = false;
    for (;;) {
      const got = turn ? prev : await S.tapOn([...cells, next, ...(step ? [prev] : [])], { hint: changed ? next : { mid: () => cells[(S.t / 1.6 | 0) % cells.length].mid() } });
      if (got === next) { Sound.sfx('choose'); next.squish(3); return 1; } if (got === prev) { Sound.sfx('pop'); return -1; }
      if (look[key] !== got.v) { const l = { ...look, [key]: got.v }; if (after) after(l); await B.load(l); Object.assign(look, l); Sound.sfx(key === 'band' ? 'snap' : key === 'cloth' ? 'whoosh' : 'choose'); lid.squish(3); S.stars(lid.x, lid.y, 10); S.react(changed ? rumi : pal, pick(['happy', 'wow', 'giggle']), { vol: .6 }); } else { got.squish(2); }
      for (const q of cells) q.on = q === got; changed = true; S.line = line; next.glowTo = .6; if (got.voice) S.say(got.voice);
    }
  }
  // ---- charms: slide one on to the lid, or tap it and it hops there; slide it again to move it, or back to the tray to take it off
  function charms() {
    live = 'charms'; deal(B.CHARMS.map(k => cell(k, g => { const s = Math.min(geo.w, geo.h) / 158; B.charm(g, k, 0, 0, s); }))); S.wait(.35).then(() => S.ask('bx_charms'));
    return new Promise(done => {
      const old = [S.press, S.move, S.release], toLid = (x, y) => [(x - lid.x) / lid.s, (y - lid.y) / lid.s], inTray = y => y > geo.y - geo.th / 2; let first = true; const wait = () => { S.w = { kind: 'tap', list: [], hint: first ? { mid: () => cells[3].mid() } : next, ok() {}, back() { if (drag) { S.drop(drag.p); drag = null; } end(-1); } }; }; if (turn) return done(-1); wait();
      const end = v => { S.press = old[0]; S.move = old[1]; S.release = old[2]; S.w = null; for (const c of look.charms) delete c.big; done(v); };
      const fresh = c => { while (look.charms.length >= 14) look.charms.shift(); look.charms.push(c); };
      const stuck = c => { c.big = 1.25; S.to(c, { big: 1 }, .28, Ease.back); Sound.sfx('sticker'); lid.squish(1.4); S.stars(lid.x + c.x * lid.s, lid.y + c.y * lid.s, 7); next.glowTo = .6; if (first) { first = false; S.wait(.6).then(() => { if (live === 'charms') S.ask('bx_move'); }); } else if (look.charms.length % 3 === 0) S.react(pick([rumi, pal]), pick(['happy', 'giggle', 'wow']), { vol: .55 }); wait(); };
      // a sticker that is let go just beside the lid is pulled on to it
      const pull = (x, y, tray) => { if (!tray && !B.on(look, x, y)) for (let t = .96; t > .5; t -= .04) if (B.on(look, x * t, y * t)) return Math.hypot(x, y) * (1 - t) < 130 ? [x * t, y * t] : [x, y]; return [x, y]; };
      const flyer = (k, x, y) => S.add(new Prop(null, x, y, { z: 60, w: 1, h: 1, s: lid.s * .8, paint(g) { B.charm(g, k, 0, 0, 1); } }));
      S.press = (id, x, y) => {
        if (drag) return; S.touch.set(id, { x, y }); S.idle = 0; const near = q => q.far(x, y) < 1.02; if (near(next)) { Sound.sfx('choose'); next.squish(3); return end(1); } if (near(prev)) { Sound.sfx('pop'); return end(-1); }
        const [lx, ly] = toLid(x, y), hit = [...look.charms].reverse().find(c => Math.hypot(c.x - lx, c.y - ly) < 84);
        if (hit && !inTray(y)) { look.charms.splice(look.charms.indexOf(hit), 1); look.charms.push(hit); const p = flyer(hit.k, lid.x + hit.x * lid.s, lid.y + hit.y * lid.s); p.r = hit.r; S.to(p, { s: lid.s * .92 }, .12); drag = { id, c: hit, p, dx: p.x - x, dy: p.y - y, x0: x, y0: y, far: 0 }; Sound.sfx('pop', { vol: .6 }); return; }
        let best = null, d = 1.3; for (const q of cells) { const f = Math.max(Math.abs(x - q.x) / (geo.w / 2), Math.abs(y - q.y) / (geo.h / 2)); if (f < d) { d = f; best = q; } }
        if (best) { best.squish(2); const p = flyer(best.v, best.x, best.y); drag = { id, k: best.v, p, home: best, dx: 0, dy: -18, x0: x, y0: y, far: 0 }; Sound.sfx('pop', { vol: .6 }); return; }
        old[0].call(S, -id - 9, x, y); S.touch.delete(-id - 9);
      };
      S.move = (id, x, y) => { if (!drag || drag.id !== id) return; drag.far = Math.max(drag.far, Math.hypot(x - drag.x0, y - drag.y0)); if (drag.home && drag.far < 20) return; drag.p.x = x + drag.dx; drag.p.y = y + drag.dy; S.idle = 0; };
      S.release = async id => {
        S.touch.delete(id); if (!drag || drag.id !== id) return; const { c, k, p, home, far } = drag, [lx, ly] = pull(...toLid(p.x, p.y), inTray(p.y)), r = rand(-.16, .16);
        if (c) { drag = null; S.drop(p); if (B.on(look, lx, ly)) { c.x = lx; c.y = ly; if (far > 20) stuck(c); else { c.r = r; stuck(c); } } else if (inTray(p.y)) { look.charms.splice(look.charms.indexOf(c), 1); Sound.sfx('whoosh'); } return; }
        drag = null; if (far >= 20 && B.on(look, lx, ly)) { S.drop(p); const n = { k, x: lx, y: ly, r }; fresh(n); return stuck(n); }
        if (far < 20) { // a tap: it hops to the emptiest place
          let best = null, m = -1; for (let i = 0; i < 90; i++) { const x = rand(-230, 230), y = rand(-150, 150); if (![[0, 0], [54, 0], [-54, 0], [0, 54], [0, -54]].every(([a, b]) => B.on(look, x + a, y + b, 'panel')) || Math.abs(x - B.bandX(look)) < 78) continue; const e = Math.min(260, ...look.charms.map(q => Math.hypot(q.x - x, q.y - y))) - Math.hypot(x, y) * .12; if (e > m) { m = e; best = [x, y]; } }
          const n = { k, x: best ? best[0] : 0, y: best ? best[1] : 0, r }; Sound.sfx('whoosh', { vol: .6 }); await S.arc(p, lid.x + n.x * lid.s, lid.y + n.y * lid.s, .42, 90, { r, s: lid.s * .8 }); S.drop(p); if (live !== 'charms') return; fresh(n); return stuck(n);
        }
        await S.to(p, { x: home.x, y: home.y }, .3, Ease.io); S.drop(p);                                              // a miss slides home
      };
    });
  }
  // ---- the steps, forwards and backwards
  const bandCell = (g, n) => { g.beginPath(); g.roundRect(-30, -42, 60, 84, 14); g.save(); g.clip(); const a = ART['band_' + n]; if (a) a.draw(g, 0, 0, .9); g.restore(); g.strokeStyle = 'rgba(90,40,10,.35)'; g.lineWidth = 2; g.stroke(); };
  const clothCell = (g, n) => { g.rotate(Math.PI / 4); const a = ART['cloth_' + n]; g.save(); g.shadowColor = 'rgba(50,25,8,.4)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = BoxKit.CLOTHS[n][0]; g.fillRect(-32, -32, 64, 64); g.restore(); if (a) g.drawImage(a.img, 0, 0, a.img.width * .55, a.img.height * .55, -32, -32, 64, 64); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(-32, -32); g.lineTo(32, -32); g.lineTo(-32, 32); g.fill(); };
  const need = names => Promise.all(names.map(B.pic));
  const STEPS = [
    () => choose(B.shapes.map(n => cell(n, g => { const a = ART['thumb_' + n], k = Math.min(.2, (geo.w - 20) / 620); if (a) a.draw(g, 0, 0, k); }, 'bx_' + n)), 'shape', 'bx_shape', l => { const f = B.start(l.shape); l.colour = f.colour; l.charms = l.charms.filter(c => B.on(l, c.x, c.y)); }),
    () => choose(B.colours.map(n => cell(n, g => mini(g, bare({ colour: n, pattern: 'plain' })), 'bx_' + n)), 'colour', 'bx_colour'),
    () => choose(B.pats.map(n => cell(n, g => mini(g, bare({ pattern: n })), n === 'blossom' ? 'bx_flowers' : 'bx_' + n)), 'pattern', 'bx_pattern'),
    async () => { await need(B.CHARMS.filter(k => !CAST[k]).map(k => 'charm_' + k)); return charms(); },
    async () => { await need(B.bands.map(n => 'band_' + n)); return choose([cell(null, g => { g.strokeStyle = '#d9b27c'; g.lineWidth = 7; g.setLineDash([9, 9]); g.beginPath(); g.roundRect(-28, -38, 56, 76, 14); g.stroke(); }), ...B.bands.map(n => cell(n, g => bandCell(g, n)))], 'band', 'bx_band'); },
    async () => { await need(B.cloths.map(n => 'cloth_' + n)); return choose(B.cloths.map(n => cell(n, g => clothCell(g, n))), 'cloth', 'bx_cloth'); }];
  S.react(pal, 'hello'); settle(); await S.say('bx_hello');
  while (step < STEPS.length) { Game.step = String(step); next.glowTo = 0; prev.a = step ? 1 : .001; turn = false; if (step) UI.back('', turnBack); else UI.back(Game.after ? 'box' : 'dream', away); const d = await STEPS[step](); next.glowTo = 0; step = Math.max(0, step + d); for (const c of look.charms) delete c.big; Game.box = B.clean(look); Save.write(); }

  // ---- wrap it: slide each corner of the cloth on to the star
  UI.back(); live = 'wrap'; for (const o of [tray, next, prev, ...cells]) S.to(o, { y: o.y + 420 }, .4, Ease.in).then(() => S.drop(o)); cells = []; Game.step = 'wrap'; B.pic('wrap_' + look.cloth);
  const D = 430, hw = 186, hh = 128, tex = ART['cloth_' + look.cloth].img, N = [[0, -1], [0, 1], [-1, 0], [1, 0]], BASE = [hh, hh, hw, hw], GOAL = [[0, 62], [0, -62], [46, 0], [-46, 0]], tips = N.map(([x, y]) => ({ x: x * D, y: y * D }));
  const PART = [[[-(D - hh), -hh], [0, -D], [D - hh, -hh]], [[-(D - hh), hh], [0, D], [D - hh, hh]], [[-hw, -hh], [-(D - hh), -hh], [-D, 0], [-(D - hh), hh], [-hw, hh]], [[hw, -hh], [D - hh, -hh], [D, 0], [D - hh, hh], [hw, hh]]];
  const path = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; }, sheet = (g, light) => { g.save(); g.rotate(Math.PI / 4); const k = D * Math.SQRT1_2; g.drawImage(tex, -k, -k, 2 * k, 2 * k); g.restore(); if (light) { g.fillStyle = `rgba(255,250,240,${light})`; g.fillRect(-D, -D, 2 * D, 2 * D); } };
  const moved = i => Math.hypot(tips[i].x - N[i][0] * D, tips[i].y - N[i][1] * D) > 6;
  const flap = (g, i) => { // the corner turns over along the edge of the box, and the print turns with it
    const [nx, ny] = N[i], b = BASE[i], U = D - b, bx = nx * b, by = ny * b, tx = (tips[i].x - bx) / U, ty = (tips[i].y - by) / U, vx = -ny, vy = nx, a = vx * vx + tx * nx, bb = vy * vx + ty * nx, c = vx * vy + tx * ny, d = vy * vy + ty * ny, over = tx * nx + ty * ny < 0, p = path(PART[i]);
    const T = () => g.transform(a, bb, c, d, bx - (a * bx + c * by), by - (bb * bx + d * by)); if (over) { g.save(); g.translate(5, 9); T(); g.fillStyle = 'rgba(50,25,8,.26)'; g.fill(p); g.restore(); } g.save(); T(); g.clip(p); sheet(g, over ? .2 : 0); g.restore(); if (over) { g.save(); T(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke(p); g.restore(); } };
  const fit = () => Math.min((View.b - View.t - 104) / (2 * D), (View.r - View.l - 112) / (2 * D)), midY = () => (View.t + View.b) / 2 + 20, done = [0, 0, 0, 0]; let act = -1;
  const cloth = S.add(new Prop(null, 400, midY(), { z: 30, w: 1, h: 1, s: .02, box: 0, paint(g, p) { const mid = path([[-(D - hh), -hh], [D - hh, -hh], [D - hh, hh], [-(D - hh), hh]]), body = path([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]); g.save(); g.translate(5, 12); g.fillStyle = 'rgba(50,25,8,.25)'; const off = i => done[i] || act === i && moved(i), l = off(2) ? hw : D - hh, r = off(3) ? hw : D - hh; g.fill(path([...(off(2) ? [] : [[-D, 0]]), [-l, -hh], ...(off(0) ? [] : [[0, -D]]), [r, -hh], ...(off(3) ? [] : [[D, 0]]), [r, hh], ...(off(1) ? [] : [[0, D]]), [-l, hh]])); g.restore(); g.save(); g.clip(body); sheet(g); g.restore(); for (let i = 0; i < 4; i++) if (!done[i] && i !== act) flap(g, i); if (p.box) { g.save(); g.scale(.56, .56); B.lid(g, look); g.restore(); } const cl = off(2) ? hw : D, cr = off(3) ? hw : D; for (let i = 0; i < 4; i++) if (done[i] && i !== act) { g.save(); if (i < 2) { g.beginPath(); g.rect(-cl, -D, cl + cr, 2 * D); g.clip(); } flap(g, i); g.restore(); } if (act >= 0) flap(g, act); } }));
  S.rewrap = () => { cloth.y = midY(); cloth.s = fit(); }; Sound.sfx('whoosh'); S.to(lid, { y: View.T - 330 }, .45, Ease.in); S.to(rumi, { alpha: 1 }, .1); await S.to(cloth, { s: fit() }, .6, Ease.back); lid.s = cloth.s * .56; S.layer(lid, 34); await S.to(lid, { y: cloth.y }, .45, Ease.in); cloth.box = 1; S.drop(lid); Sound.sfx('plop'); cloth.squish(1.5);
  const star = S.prop('fx_star', 0, 0, { z: 40, s: 0 }), grip = S.prop(null, 0, 0, { z: 39, w: 90, h: 90, a: 0, paint(g, p) { const k = 1 + Math.sin(p.t * 5) * .08; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 34 * k, 0, TAU); g.stroke(); g.strokeStyle = '#ffcf54'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 34 * k, 0, TAU); g.stroke(); } });
  const world = p => [cloth.x + p.x * cloth.s, cloth.y + p.y * cloth.s], ways = ['down', 'up', 'right', 'left'];
  const fold = (i, line) => new Promise(ok => {
    const old = [S.press, S.move, S.release], goal = { x: GOAL[i][0], y: GOAL[i][1] }, tip = tips[i], start = { ...tip }, target = N[i][1] ? { x: 0, y: -N[i][1] * 62 } : { x: -N[i][0] * 40, y: 0 }; Object.assign(goal, target); act = i; let held = null;
    S.ask(line); const mark = () => { [star.x, star.y] = world(goal); star.s = 1.5 + Math.sin(S.t * 5) * .2; const h = held ? tip : { x: tip.x * .9, y: tip.y * .9 }; [grip.x, grip.y] = world(h); grip.a = held ? 0 : 1; }; S.tick = mark;
    const [ax, ay] = world(tip), [zx, zy] = world(goal); S.w = { kind: 'stroke', way: ways[i], zone: { x: (ax + zx) / 2, y: (ay + zy) / 2, rx: Math.abs(ax - zx) / 1.6 || 40, ry: Math.abs(ay - zy) / 1.6 || 40 }, need: 1e9, got: 0, snd: 0, gap: 1e9, ok() {} };
    const local = (x, y) => [(x - cloth.x) / cloth.s, (y - cloth.y) / cloth.s];
    S.press = (id, x, y) => { S.idle = 0; if (held) return; S.touch.set(id, { x, y }); const [lx, ly] = local(x, y); const along = lx * N[i][0] + ly * N[i][1]; if (Math.hypot(lx - tip.x, ly - tip.y) < 280 && along > BASE[i] - 60) { held = { id, dx: tip.x - lx, dy: tip.y - ly }; Sound.sfx('pop', { vol: .6 }); } else S.puff(null, x, y, { ring: true, life: .42, s: .5, s1: 1.5, z: 90 }); };
    S.move = (id, x, y) => { if (!held || held.id !== id) return; S.idle = 0; const [lx, ly] = local(x, y), k = clamp(1 - Math.hypot(tip.x - goal.x, tip.y - goal.y) / 300, 0, 1); held.k = Math.max(held.k || 0, k); tip.x = clamp(lx + held.dx * (1 - held.k), -D, D); tip.y = clamp(ly + held.dy * (1 - held.k), -D, D); };
    S.release = async id => { S.touch.delete(id); if (!held || held.id !== id) return; held = null; if (Math.hypot(tip.x - goal.x, tip.y - goal.y) < 150) { [S.press, S.move, S.release] = old; S.w = null; S.tick = null; star.s = 0; grip.a = 0; await S.to(tip, goal, .15); done[i] = 1; act = -1; Sound.sfx('spread'); S.stars(star.x, star.y, 12); cloth.squish(1.2); S.react(i % 2 ? pal : rumi, 'happy', { vol: .5 }); ok(); } else { Sound.sfx('whoosh', { vol: .4 }); await S.to(tip, start, .35, Ease.back); } };
  });
  await S.wait(.3); await fold(0, 'bx_fold1'); await fold(1, 'bx_fold2'); await fold(2, 'bx_fold3'); await fold(3, 'bx_fold4');
  await B.pic('wrap_' + look.cloth); const pack = S.prop(null, 400, cloth.y, { z: 36, w: 560, h: 360, s: cloth.s * .3, paint(g) { B.wrapped(g, look); } }); Sound.sfx('snap'); S.to(cloth, { a: 0 }, .25).then(() => S.drop(cloth, star, grip)); S.stars(400, cloth.y, 22); await S.to(pack, { s: Math.min(1, (View.vw - 60) / 620) }, .55, Ease.back); Sound.sfx('fanfare'); S.rewrap = null;
  S.layer(rumi, 3); S.react(rumi, 'happy'); S.react(pal, 'happy', { quiet: true }); for (let k = 0; k < 40; k++) S.wait(k * .03).then(() => S.puff(pick(['fx_star', 'fx_heart', 'fx_petal']), rand(View.L, View.R), View.T - 20, { vy: rand(120, 260), vx: rand(-40, 40), vr: rand(-4, 4), life: 3.4, s: rand(.4, .8), z: 70 }));
  await S.say('bx_done'); S.say('bx_saved'); const ok = S.add(new Prop(null, 400, View.B + 100, { z: 50, w: 92, h: 92, s: 1.35, paint: roundButton('ok') })); await enter(S, ok, 400, View.b - 66, .5); await S.tapOn(ok); Sound.sfx('choose'); await leave(S, pack, 0, -760, .45); const to = Game.after || 'meet'; Game.after = null; return to;
} };

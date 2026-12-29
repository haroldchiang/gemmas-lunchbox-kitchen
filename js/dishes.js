// Dishes that are played from recipe cards (dishes/<id>.json): find the food, cook it step by step, pack it, and share it.
// Every card uses the same few gestures: tap, stir, rub, swipe, cut, add and wait. The pictures show what really happens to the food.

// ---- loading one dish at a time, so that the iPad only holds the pictures it needs
const Dishes = {
  now: null, wait: {},
  get card() { return this.now && this.now.card; },
  load(id) {
    if (this.now && this.now.id === id) return Promise.resolve(this.now); if (this.wait[id]) return this.wait[id];
    const get = async tries => { try { const r = await fetch('dishes/' + id + '.json'); if (!r.ok) throw new Error(id + ' ' + r.status); return await r.json(); } catch (e) { if (tries) return get(tries - 1); throw e; } };
    return this.wait[id] = (async () => {
      try {
        const d = await get(2), old = this.now; this.now = null; if (old) for (const n of old.own) if (!(n in d.art)) delete ART[n]; for (const n in loading) if (/^(bg|counter)_|_table$/.test(n) && SHARED_META[n] && !d.needs.includes(n)) { delete loading[n]; delete ART[n]; }      // big pictures of other places are let go
       
        Object.assign(LINES, d.lines); Object.assign(VOICE_TIME, d.seconds); for (const [n, a] of Object.entries(d.at)) SOUND_AT['voice/' + n + '.mp3'] = ['dishes/' + id + '.mp3', ...a];
        await Promise.all([need(d.needs), ...Object.entries(d.art).map(([n, m]) => loadPicture(n, m))]); return this.now = { id, card: d.card, own: Object.keys(d.art) };
      } finally { delete this.wait[id]; }
    })();
  },
};
const dishInfo = id => MENU.find(m => m.id === id);
const line = (...a) => [Game.dish, ...a].join(':');

// ---- each dish is cooked and eaten to a folk tune from its own country
const TUNE = { Japan: 'asia_japan', Taiwan: 'asia_taiwan', Singapore: 'asia_singapore', China: 'asia_china', Korea: 'asia_korea', India: 'asia_india', Thailand: 'asia_thailand', Vietnam: 'asia_vietnam', Italy: 'folk_italy', Greece: 'folk_greece', France: 'folk_france', Spain: 'folk_spain', Poland: 'folk_poland', Britain: 'folk_britain', Jamaica: 'folk_jamaica', Mexico: 'folk_mexico', 'United States': 'folk_usa', Canada: 'folk_canada' };
const tuneOf = (c, meal) => c.id === 'hot_pot' || (meal && c.place === 'bg_palace') ? 'asia_palace' : TUNE[c.country.replace(/ \(.*/, '')] || 'spring';

// ---- what each station and tool is like
const ROOM = { st_bowl: [230, 118], st_wok: [230, 118], st_pan: [230, 118], st_pot: [215, 108], st_steamer: [220, 112], st_board: [300, 135], st_worktop: [320, 150], st_tray: [280, 130], st_dish: [230, 105], st_grill: [280, 130], st_griddle: [235, 120], st_mortar: [150, 78], st_oven_hot: [200, 100], st_bigbowl: [205, 104], st_plate: [215, 105], st_tamagopan: [210, 120], st_hotpot: [230, 112] };
const HOT = /^st_(pan|wok|pot|steamer|grill|griddle|oven_hot|tamagopan|hotpot)$/;
// where a paw holds each tool, measured from the working end
const GRIP = { wooden_spoon: [150, -226], whisk: [160, -250], ladle: [150, -226], spatula: [160, -236], tongs: [112, -196], brush: [120, -196], chopsticks: [120, -196], fork: [106, -170], spoon: [106, -176], pestle: [84, -180], masher: [140, -250], pizza_wheel: [92, -206], scissors_open: [60, -196], scissors_shut: [60, -196], cheese_block: [0, -40] };      // a knife and a scraper: blade.js
// how each food goes in: poured in a stream, tipped or sprinkled in bits, or dropped in whole
const HOW = {}; {
  const pour = { butter_chicken_cream: '#fbf3df', butter_chicken_tomato: '#d9432f', cab_black_vinegar: '#4a2414', kaya_toast_coconut: '#fdfaf0', kettle: '#d5ecf5', mapo_cornflour: '#f6f2e6', milk: '#ffffff', oil: '#e8c33c', ramen_mirin: '#f0cf74', stock: '#e6a93c', tamagoyaki_dashi: '#ecc46a', teriyaki_chicken_sake: '#f1efe2', soy_sauce: '#3b1a10', roti_prata_ghee: '#f6c63a', hp_sesame: '#c89a5e', lasagne_white_bowl: '#fbf4e4', tomato_tin: '#d23a28', beef_noodle_soup_paste: '#a5321c', scones_jam: '#c3202c', scones_cream: '#fff4d8' };
  const bits = { salt_jar: '#ffffff', sugar: '#ffffff', pepper_mill: '#3a2a20', mapo_pepper: '#7d2f22', elote_chilli: '#c8401f', macaroni_cheese_crumbs: '#e0b36a', prep_flour: '#ffffff', prep_cheese: '#f7cf5c', prep_garlic: '#f3e6bf', prep_ginger: '#f0d36a', prep_spring_onion: '#6fae3f', parmesan: '#f8e6a8', coriander: '#4f9a3c', basil: '#3f8d3a', cab_chillies: '#b3201c', hp_aromatics: '#e8c35a', ramen_bonito: '#eeb6a5', sd_jelly: '#f6d56a', sd_scoop: '#c9866b', poutine_curds: '#fffaf0', mapo_cubes_bowl: '#fffdf6', trofie_dry: '#efd79a', trofie_potato_cubes: '#f6e3a0', prep_butter: '#ffdf6b', pizza_mozzarella: '#ffffff', cab_bowl: '#b9d98a', macaroni_cheese_pasta: '#f3cf69', lasagne_ragu_bowl: '#8a3a22', hp_noodles: '#f3dda0', mapo_beanpaste: '#a5321c', hp_mushrooms: '#b98a5c', hp_base: '#c8281c' };
  for (const k in pour) HOW[k] = ['pour', pour[k]]; for (const k in bits) HOW[k] = ['bits', bits[k]];
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SWEET = ['scones', 'pineapple_cake', 'pain_au_chocolat', 'kaya_toast', 'coco_bread', 'koulouri'];
const SOUP = { ramen: '#c98a3c', beef_noodle_soup: '#8a4424', hot_pot: '#e6c07a' };

// ---- drawing the food: a card names one picture, or a list of pictures laid on top of each other
// Food that is cut live is drawn by cutting.js: k says how far the newest cut has opened since the picture "was".
const layers = (g, L, k = 1, was) => { [].concat(L ?? []).forEach((q, i) => { const o = typeof q === 'string' ? { pic: q } : q, a = ART[o.pic]; if (!a) return; g.save(); g.translate(o.x || 0, o.y || 0); if (o.r) g.rotate(o.r); if (o.split || o.clip) { if (o.s) g.scale(o.s, o.s); Cutting.draw(g, o, a, was ? Cutting.cuts([].concat(was)[i]) : 9, k); } else a.draw(g, 0, 0, o.s || 1); g.restore(); }); };
function foodProp(S, stages, station) {
  const [rx, ry] = ROOM[station] || [230, 118];
  return S.add(new Prop(null, 400, 596, { z: 12, w: rx * 2, h: ry * 2, stages, at: 0, sway: 0, extra: [], paint(g, p) {
    const i = Math.min(p.stages.length - 1, Math.floor(p.at + 1e-6)), k = p.at - i, B = p.stages[i + 1]; if (p.sway) { g.translate(Math.sin(p.sway) * 5, Math.cos(p.sway) * 2.5); g.rotate(Math.sin(p.sway) * .035); }
    if (!B || k < .01) layers(g, p.stages[i]); else if (Cutting.more(p.stages[i], B)) layers(g, B, k, p.stages[i]); else { const a = g.globalAlpha; g.globalAlpha = a * clamp(2 - 2 * k, 0, 1); layers(g, p.stages[i]); g.globalAlpha = a * clamp(2 * k, 0, 1); layers(g, B); g.globalAlpha = a; }
    for (const e of p.extra) { g.save(); g.translate(e.x, e.y - (e.drop || 0)); g.scale(1, 1 - (e.sq || 0)); if (e.r) g.rotate(e.r); ART[e.pic].draw(g, 0, 0, e.s || 1); g.restore(); }
    drawSpoilt(g, p); if (p.foam) froth(g, p.foam, rx * .98, ry * .98, p.t, p.froth);
  } }));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Things go in in any order, so a card says how the food looks for every set of things that are in: looks['02'] when the first and the third are in, or one picture
// for each thing (parts), laid down in the order in which they went in; those in "under", such as a sauce, always lie below the others.
const lookOf = (s, order) => {
  const L = s.looks; if (!L.parts) return L[order.join('')] || L[[...order].sort((a, b) => a - b).join('')]; if (L.full && order.length === L.parts.length) return L.full;
  const low = i => (L.under || []).includes(i); return [...L.base, ...order.filter(low), ...order.filter(i => !low(i))].map(q => typeof q === 'number' ? L.parts[q] : q);
};
// the next step starts with the food just as the child has left it
const relook = (K, st) => { const L = K.look, a = [].concat(st ?? []); return L && same(a.slice(0, L.std.length), L.std) ? [...L.now, ...a.slice(L.std.length)] : st; };
// The finished dish is shown the way the child has put it together: a tower in its own order, or another picture. The usual picture is kept, and comes back the next time.
function dressUp(s, order) {
  const T = s.tower, all = T ? Object.keys(T.shown) : [...new Set(Object.values(s.swap || {}).flatMap(Object.keys))]; if (!all.length) return; for (const k in eaten) delete eaten[k];
  for (const n of all) {
    const usual = ART[n].usual || ART[n], other = T ? null : ART[(s.swap[order.join('')] || {})[n]]; if (!T) { ART[n] = other ? Object.assign(new Picture(other.img, other), { usual }) : usual; continue; }
    const q = T.shown[n], R = usual.img.width / usual.w, c = canvas(usual.img.width, usual.img.height), g = c.getContext('2d'); g.scale(R, R); g.translate(usual.ax, usual.ay); if (q.on) ART[q.on].draw(g, 0, 0); g.translate(q.x, q.y); g.scale(q.s, q.s); g.translate(0, -T.foot);
    layers(g, s.stages[0]); let y = T.y; for (const i of order) { ART[s.items[i].pic].draw(g, s.items[i].to[0], y); y -= T.up[i]; } ART[T.lid].draw(g, 0, y); ART[n] = Object.assign(new Picture(c, usual), { usual });
  }
}
const stepPicture = (s, i) => { const c = canvas(260, 190), g = c.getContext('2d'); g.translate(130, 88); g.scale(.36, .36); if (ART[s.station]) ART[s.station].draw(g, 0, 0); layers(g, s.stages[s.stages.length - 1]); for (const it of s.items || []) if (it.to) { g.save(); g.translate(...it.to); ART[it.becomes || it.pic].draw(g, 0, 0, it.s || 1); g.restore(); } ART['step_' + i] = new Picture(c, { w: 260, h: 190 }); return 'step_' + i; };

// ---- a friend reaches over the worktop and holds the tool. Rumi, the grown-up, holds anything hot or sharp.
// With other, it is the arm on the far side of the friend, which holds the food.
function armFor(S, who, tool, grip, other) {
  const side = who.x > 400 ? 1 : -1, arm = other ? -side : side, id = who.id, M = ART[id + '_mitt'], R = ART[id + '_reach'], s = .36, N = 26;
  const hold = () => { if (tool.grab) return tool.grab(); const c = Math.cos(tool.r), d = Math.sin(tool.r), u = side * grip[0] * tool.s, v = grip[1] * tool.s; return [tool.x + u * c - v * d, tool.y + u * d + v * c]; };
  const place = () => { const [gx, gy] = hold(), sx = who.x - arm * 78 * who.s, sy = who.y - 292 * who.s, ex = (gx + sx) / 2 + side * 6, ey = (gy + sy) / 2 + 26; return { gx, gy, sx, sy, ex, ey, a: Math.atan2(ey - gy, ex - gx) - Math.PI / 2 }; };
  // the arm is bent along a curve, one thin slice after another, from the shoulder to the wrist
  const limb = S.add(new Prop(null, 0, 0, { z: tool.z - .4, w: 1, h: 1, paint(g) {
    if (tool.a < .01) return; const q = place(), P = t => [(1 - t) * (1 - t) * q.gx + 2 * t * (1 - t) * q.ex + t * t * q.sx, (1 - t) * (1 - t) * q.gy + 2 * t * (1 - t) * q.ey + t * t * q.sy], w = R.w * .8, h = R.img.height / N;
    g.save(); g.globalAlpha *= tool.a; for (let i = N - 1; i >= 0; i--) { const [x, y] = P(.03 + .97 * i / N), [u, v] = P(.03 + .97 * (i + 1) / N), d = Math.hypot(u - x, v - y); g.save(); g.translate(x, y); g.rotate(Math.atan2(v - y, u - x) - Math.PI / 2); g.drawImage(R.img, 0, i * h, R.img.width, Math.min(h * 1.3, R.img.height - i * h), -w / 2, 0, w, d * Math.min(1.3, N - i)); g.restore(); } g.restore();
  } }));
  const paw = S.add(new Prop(null, 0, 0, { z: tool.z + .4, w: 1, h: 1, paint(g) { if (tool.a < .01) return; const q = place(); g.save(); g.globalAlpha *= tool.a; if (other) Shade.spot(g, q.gx + 9, q.gy + 15, 62, 36, .5); g.translate(q.gx, q.gy); g.rotate(q.a); g.scale(s, s); g.beginPath(); g.rect(-140, -130, 280, 236); g.clip(); M.draw(g, 0, 0); g.restore(); } }));
  who.hidePaw = other ? 2 : -side; return [limb, paw];
}
// the hands for one step: they follow the finger, or press when it taps
function makeHands(S, step, K) {
  const { rumi, pal } = K, tool = step.tool, who = step.grownup ? rumi : pal, side = who === rumi ? -1 : 1, [rx, ry] = ROOM[step.station], H = { all: [], x: 400 + side * 40, y: 592, tool: null, who, side };
  const follow = (o, f, k = .34) => { o.tick = () => { if (o.held) return; const t = f(); o.x += (t.x - o.x) * k; o.y += (t.y - o.y) * k; if (o.turn !== undefined) o.r += (o.turn - o.r) * .2; }; };
  H.look = (x, y) => { if (H.tool && who.look) who.look(x, y); };
  if (Blade.is(tool)) {
    const t = H.tool = Blade.make(S, tool, step.z || 30, 400 + side * 560, 420), at = k => { const l = step.lines[k]; Blade.ready(t, l, step.deep); H.look(400 + l[0], 596); }; H.all.push(t, ...armFor(S, who, t));
    // the other paw holds the food, or waits beside the board
    if (step.hold) { const f = S.add(new Prop(null, 0, 0, { z: t.z - 1.2, a: 0, go: null, paint() {}, grab() { return [this.x, this.y]; }, tick() { const [x, y] = this.go || [who.x + 40, 540]; this.x += (x - this.x) * .2; this.y += (y - this.y) * .2; } })); H.other = f; f.x = who.x - 40; f.y = 520; S.to(f, { a: 1 }, .2); H.all.push(f, ...armFor(S, who, f, null, true)); H.grip = q => { f.go = q ? [400 + q[0], 596 + q[1]] : null; }; }
    H.wait = k => { at(k); Blade.press(t, false); }; H.press = async (x, y, k) => { at(k); Blade.press(t, true); await S.wait(.16); }; if (step.gesture === 'tap') { Blade.size(t, step.lines); H.wait(0); }
  } else if (tool && GRIP[tool]) {
    const t = H.tool = S.prop(tool, 400 + side * 560, 420, { z: step.z || 30, sx: side, s: (Cutting.TOOLS[tool] || {}).s || 1, turn: 0 }); follow(t, () => ({ x: H.x, y: H.y })); H.all.push(t, ...armFor(S, who, t, GRIP[tool])); H.lift = 74;
  } else if (tool === 'rolling_pin') {
    const t = H.tool = S.prop(tool, 400, 1200, { z: 30, s: .96 }), m = mitts(S, who.id, 31); follow(t, () => ({ x: 400 + (H.x - 400) * .3, y: H.y })); m.forEach(q => { q.s = .5; follow(q, () => ({ x: t.x + q.m * 268, y: t.y + 26 - q.m * 32 }), .6); q.r = q.m * -.3; }); H.all.push(t, ...m); H.lift = 60;
  } else if (tool) {
    const t = H.tool = S.prop(tool, 400, 1200, { z: 30, s: 1.05 }), m = S.prop(who.id + '_mitt', 400, 1300, { z: 31, s: .5 }), low = tool === 'cutter' ? 84 : 66; follow(t, () => ({ x: H.x, y: H.y })); follow(m, () => ({ x: t.x + 14, y: t.y + low }), .7); H.all.push(t, m); H.lift = 80;
  } else if (!step.grownup && !HOT.test(step.station)) {
    if (step.gesture === 'rub' || step.gesture === 'tap') { const m = mitts(S, pal.id, 31); m.forEach(q => { q.s = .56; q.r = q.m * -.22; follow(q, () => ({ x: clamp(H.x, 400 - rx * .5, 400 + rx * .5) + q.m * (H.wide || 108), y: H.y + 62 + (step.gesture === 'rub' ? q.m * Math.sin(S.t * 9) * 5 * (H.busy || 0) : 0) })); }); H.all.push(...m); H.lift = 60; }
    else { const m = S.prop(pal.id + '_mitt', 470, 1240, { z: 31, s: .54, r: -.14 }); follow(m, () => ({ x: H.x + 16, y: H.y + 66 })); H.all.push(m); H.lift = 60; }
  }
  H.to = (x, y) => { H.x = x; H.y = y; H.look(x, y); };
  H.press ||= async (x, y) => { H.to(x, y - (H.lift || 0)); await S.wait(.07); H.to(x, y); await S.wait(.09); };
  H.end = () => { who.hidePaw = 0; if (H.other) S.to(H.other, { a: 0 }, .18); for (const o of H.all) o.tick = null; const gone = H.all.filter(o => o.pic), rest = H.all.filter(o => !o.pic); return Promise.all(gone.map(o => S.to(o, GRIP[o.pic] || o.grab ? { x: 400 + side * 620, y: 330, a: 0 } : { y: o.y + 640 }, .42, Ease.in))).then(() => S.drop(gone, rest)); };
  return H;
}

// ================================================================ find the food on the shelves
// The shelves are in pantry.js.

// ================================================================ cook it, one step after another
SCENES.make = { get bg() { return Dishes.card.kitchen; }, get counter() { return Dishes.card.counter; }, get music() { return tuneOf(Dishes.card); }, voice: ['wash_tap', 'wash_rub', 'wash_rinse', 'wash_done'], async run(S) {
  const card = Dishes.card, rumi = S.actor('rumi', 0, 0, .74, { z: 1, counter: true }), pal = S.actor(Game.friend, 0, 0, .74, { z: 1, counter: true }); sides(S, rumi, pal); const K = { S, card, rumi, pal, friend: Game.friend, told: Game.told = Game.told || {} };
  S.strip = new Strip(['soap', ...card.steps.map(stepPicture)]); let from = Game.from || 0; Game.from = 0; const lines = i => card.steps[i] ? ['say', ...(card.steps[i].ends ? Object.keys(card.steps[i].ends).map(k => 'done' + k) : ['done']), ...(card.steps[i].items || []).map((_, k) => 'i' + k)].map(k => line(card.steps[i].id, k)) : [];
  if (!from) { Game.step = 'washHands'; await washHands(K); leave(S, [K.sink, K.tap, K.handle], 0, 640); S.drop(K.water); await Surprises.between(K, { id: 'wash' }, card.steps[0]); from = 1; }
  for (let i = from - 1; i < card.steps.length; i++) { const s = card.steps[i]; S.strip.next(i + 1); Game.step = s.id; Sound.ready([...lines(i), ...lines(i + 1)]); await playStep(K, s, card.steps[i + 1]); await Garnish.after(K, s); await Surprises.between(K, s, card.steps[i + 1]); }
  Game.step = ''; const hot = K.food; await clearTable(K); const d = served(S, card, 400, 760, { z: 20, s: .2 }); Sound.sfx('success'); S.stars(400, 600, 24); S.hearts(400, 480, 6); await S.to(d, { s: Math.min(1.06, 500 / d.art.w), y: 742 }, .55, Ease.back); S.react(pal, 'happy'); S.react(rumi, 'happy', { quiet: true }); if (hot) for (let k = 0; k < 6; k++) S.wait(k * .3).then(() => S.steam(400, 560, 110, .9));
  await S.say(pick(['brilliant', 'well_done', 'lovely'])); await S.wait(.8); S.react(pal, 'purr'); await S.wait(.7); return 'lunch';
} };
// the finished dish. Food that the child has cut stays cut, and one slice goes with every portion: left is how many slices are still there
function served(S, card, x, y, o) {
  const q = card.serve.slices; if (!q) return S.prop(card.serve.pic, x, y, o);
  return S.prop(q.under, x, y, { left: q.n, all: q.n, over: (g, p) => { g.save(); g.translate(0, q.y); g.scale(q.k, q.k); Cutting.draw(g, q, ART[q.pic], q.split.n, 1, p.left); g.restore(); }, ...o });
}
async function clearTable(K, dx = -900) { const { S, st, food, lid } = K; K.st = K.food = K.lid = null; const all = [st, food, lid].filter(Boolean); if (all.length) await leave(S, all, dx, 0, .5); }

// a move is explained once in a visit, the first time that the child meets it
const teach = (S, K, id) => { if (K.told[id] || !S.w || S.w.held || S.w.down) return; K.told[id] = true; S.say(id); };
// a plain white shape of a picture, to show where a thing belongs
const shapes = {}; function shapeOf(n) { if (shapes[n] && shapes[n].of === ART[n]) return shapes[n]; const a = ART[n], c = canvas(Math.ceil(a.w), Math.ceil(a.h)), g = c.getContext('2d'); a.draw(g, a.ax, a.ay); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffdf2'; g.fillRect(0, 0, a.w, a.h); c.of = a; return shapes[n] = c; }

// ---- pouring to the mark. The jug tips for as long as the finger holds it over the pan, and a measuring glass fills up. Let go when it reaches the star.
// The glass fills more slowly in the green part, and more slowly after each spill. After the third spill Rumi pours.
const MEASURE = ['kettle', 'milk', 'stock', 'kaya_toast_coconut', 'butter_chicken_cream', 'tamagoyaki_dashi', 'mapo_cornflour', 'lasagne_white_bowl', 'oil', 'soy_sauce'];
const GOOD = [.5, 1.04], FULL = 1.17, FLOW = [[.27, .15], [.23, .13], [.2, .11]];
function glassPaint(g, p) {
  const W = 46, H = 172, top = -H / 2, y = v => H / 2 - 12 - v / 1.2 * (H - 26), w = v => W * (.8 + .2 * v / 1.2), v = p.v, c = p.c, lit = v >= GOOD[0] && v <= FULL; g.save(); g.fillStyle = 'rgba(60,34,16,.24)'; g.beginPath(); g.ellipse(6, H / 2 + 2, W * 1.15, 13, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(214,238,246,.9)'; g.lineWidth = 11; g.beginPath(); g.moveTo(W * .9, -46); g.bezierCurveTo(W * 2, -50, W * 1.9, 46, W * .84, 40); g.stroke(); g.strokeStyle = 'rgba(120,160,176,.55)'; g.lineWidth = 2; g.stroke();
  const jug = () => { g.beginPath(); g.moveTo(-W - 9, top - 5); g.quadraticCurveTo(-W, top + 6, -W, top + 14); g.lineTo(-W * .8, H / 2 - 12); g.quadraticCurveTo(-W * .8, H / 2, -W * .62, H / 2); g.lineTo(W * .62, H / 2); g.quadraticCurveTo(W * .8, H / 2, W * .8, H / 2 - 12); g.lineTo(W, top); g.closePath(); };
  jug(); g.fillStyle = 'rgba(232,247,252,.62)'; g.fill(); g.save(); jug(); g.clip(); g.fillStyle = lit ? 'rgba(126,214,88,.6)' : 'rgba(150,214,120,.38)'; g.fillRect(-W * 1.2, y(GOOD[1]), W * 2.4, y(GOOD[0]) - y(GOOD[1]));
  if (v > .01) { const q = g.createLinearGradient(-W, 0, W, 0); q.addColorStop(0, rgba([...mixC(c, [255, 255, 255], .28), .93])); q.addColorStop(.5, rgba([...c, .95])); q.addColorStop(1, rgba([...c.map(u => u * .8), .95])); g.fillStyle = q; g.fillRect(-W * 1.2, y(v), W * 2.4, H); g.fillStyle = rgba([...mixC(c, [255, 255, 255], .4), .98]); g.beginPath(); g.ellipse(0, y(v), w(v), 8, 0, 0, TAU); g.fill(); } g.restore();
  g.strokeStyle = 'rgba(110,150,168,.9)'; g.lineWidth = 3; jug(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-W * .72, top + 24); g.lineTo(-W * .62, H / 2 - 30); g.stroke(); g.strokeStyle = 'rgba(70,100,120,.7)'; g.lineWidth = 3; for (let i = 1; i <= 5; i++) { const yy = y(i * .2); g.beginPath(); g.moveTo(W * .3, yy); g.lineTo(W * .72, yy); g.stroke(); }
  const t = p.t, k = lit ? 1.2 + Math.sin(t * 10) * .14 : .92; g.save(); g.translate(-W - 14, y(.8)); if (lit) { g.globalAlpha = .9; g.drawImage(glow, -56, -56, 112, 112); g.globalAlpha = 1; } star(g, 0, 0, .66 * k, !lit); g.restore(); g.restore();
}
function measured(K, s, p, z) {
  const { S, food, pal, rumi } = K, how = HOW[p.pic] || ['pour', '#d5ecf5'], c = hex(how[1]), side = p.side, a = p.art, top = a.ay * p.s, tilt = side * -1.95, mx = 400 + side * 26, my = 462, px = mx - Math.sin(tilt) * top, py = my + Math.cos(tilt) * top, hx = 400 + side * 150, hy = 470; let glass = null, stream = null, on = false, v = 0, miss = 0, tries = 0, lit = false, from = 0, at = 0, begun = false;
  const jet = want => { if (want === on) return; on = want; if (on) { stream = stream || waterStream(S, mx, my + 4, 124, 39, { c, thick: p.pic !== 'kettle', wide: /sauce|mirin|sake|oil|vinegar|ghee/.test(p.pic) ? 9 : 14 }); flow(S, stream, true); Sound.sfx('pour', { vol: .8, gap: .4 }); Sound.loop('pour_loop', true, .5); } else { flow(S, stream, false); Sound.loop('pour_loop', false); } };
  const level = x => { v = x; if (glass) glass.v = x; food.at = from + (at - from) * Math.min(1, v / .8); };
  const spill = () => { jet(false); miss++; Sound.sfx('miss'); Sound.sfx('splash'); S.react(pal, 'oops'); if (miss < 3) S.say('pour_much'); for (let i = 0; i < 16; i++) S.puff(null, glass.x + rand(-40, 40), glass.y - 90, { dot: rgba([...c, 1]), vx: rand(-130, 130), vy: rand(-210, -60), g: 760, s: rand(1.4, 2.8), life: .6, z: 46 }); p.home = { ...p.home, x: hx, y: hy, r: 0, z: 40 }; if (S.w) { S.w.held = null; S.w.list = [p]; S.w.hint = p; S.idle = 0; } p.tip = 0; S.to(p, { x: hx, y: hy, r: 0, s: p.home.s }, .3); lit = false; const q = { v }; S.to(q, { v: 0 }, .5); const drain = S.every(.02, () => { level(q.v); if (q.v <= .001) drain.stop(); }); if (miss > 2) rescue(); };
  const star = () => { lit = true; Sound.sfx('ding', { vary: 0 }); glass.squish(1.4); S.stars(glass.x - 40, glass.y - 30, 6); };
  // Rumi takes the jug, pours up to the star and stops
  const rescue = async () => {
    const w = S.w; if (w) { w.list = []; w.quiet = true; } S.line = null; Sound.ready(['help_done']); rumi.act('nod'); S.noise(rumi, 'happy', .7); S.say('help_pour'); await S.wait(.9);
    const arm = armFor(S, rumi, p, [0, -a.ay * .52]), q = { v: 0 }; await S.wait(.4); await S.to(p, { x: px, y: py, r: tilt }, .6, Ease.io); jet(true); const run = S.every(.02, () => { level(q.v); if (q.v >= GOOD[0] && !lit) star(); }); await S.to(q, { v: .8 }, 3.1, t => t); run.stop(); level(.8); jet(false);
    await S.to(p, { x: hx, y: hy, r: 0 }, .45, Ease.io); await S.say('help_done'); S.drop(arm); rumi.hidePaw = 0; S.noise(rumi, 'happy', .7); if (S.w === w) S.answer(p);
  };
  return {
    over(q, inn, dt, aim) {
      if (!begun && inn) { begun = true; [from, at] = aim(); } if (!glass && inn) { glass = S.add(new Prop(null, 400 - side * (View.wide ? 292 : 250), 392, { z: 25, s: .2, a: 0, v: 0, c, w: 120, h: 180, paint: glassPaint })); S.to(glass, { s: 1, a: 1 }, .3, Ease.back); }
      const w = S.w, near = inn || (on && Math.hypot((w.x - z.x) / (z.rx * 1.8), (w.y - z.y) / (z.ry * 2.6)) < 1); q.tip = clamp((q.tip || 0) + (near ? dt : -dt) * 6, 0, 1); const e = Ease.io(q.tip); q.x += (px - q.x) * e; q.y += (py - q.y) * e; q.r = tilt * e; if (q.tip < .8) { jet(false); return; }
      if (!near) { jet(false); return; } if (!on && !K.told.pour_first) { K.told.pour_first = true; S.say('pour_first'); } jet(true); const rate = FLOW[Math.min(miss, 2)][v < GOOD[0] ? 0 : 1]; level(v + dt * rate); if (Math.random() < .3) S.steam(400, 520, 60, .3); if (v >= GOOD[0] && !lit) star();
      if (v >= FULL) spill();
    },
    let(inn) {
      jet(false); if (v < .03) { if (begun) level(0); begun = false; return 'home'; } p.home = { ...p.home, x: hx, y: hy, r: 0, z: 40 }; if (v >= GOOD[0]) return 'done'; tries++; S.to(p, { x: hx, y: hy, r: 0 }, .25); p.tip = 0; S.w.list = [p]; S.w.hint = p; S.idle = 3; S.say('pour_more'); return 'stay';
    },
    async end() { jet(false); food.at = at; p.glowTo = 0; Sound.sfx('sparkle', { vol: .7 }); food.squish(1.6); S.stars(glass.x, glass.y - 40, 8); const g = glass, w = stream; S.to(p, { x: 400 + side * 900, y: 480, r: 0 }, .5, Ease.in).then(() => S.drop(p)); S.wait(.7).then(() => S.to(g, { a: 0, s: .6 }, .3)).then(() => S.drop(g)); S.wait(.3).then(() => S.drop(w)); await S.wait(.55); },
  };
}

async function playStep(K, s, next) {
  const { S, rumi, pal } = K, [rx, ry] = ROOM[s.station] || [230, 118], hot = HOT.test(s.station), stages = (s.stages.length ? s.stages : [[]]).map(q => relook(K, q)), m = stages.length - 1;
  // ---- bring out the right pot, pan or board. If the food is still in it, the cooking simply goes on.
  const stay = K.st && K.st.pic === s.station && s.join !== 'swap';
  if (stay && s.join === 'lift') { const old = K.food; S.to(old, { x: -260, y: 250, r: -.5, s: .7 }, .5, Ease.in).then(() => S.drop(old)); K.food = foodProp(S, stages, s.station); K.food.y = 180; K.food.a = 0; S.to(K.food, { a: 1 }, .2); await S.to(K.food, { y: 596 }, .5, Ease.in); Sound.sfx('plop'); K.st.squish(1.4); }
  else if (stay) { const f = K.food, last = f.stages[f.stages.length - 1]; if (!same(last, stages[0]) || f.extra.length) { f.stages = [last, stages[0]]; f.at = 0; await S.to(f, { at: 1 }, .45); f.extra = []; } f.stages = stages; f.at = 0; }
  else { const out = clearTable(K), x = 1300; await S.wait(K.first ? .18 : 0); K.st = S.prop(s.station, x, 596, { z: 10 }); K.food = foodProp(S, stages, s.station); K.food.x = x; S.to(K.st, { x: 400 }, .6, Ease.back); await S.to(K.food, { x: 400 }, .6, Ease.back); K.first = true; await out; }
  const { food, st } = K, heat = []; if (hot && s.station !== 'st_oven_hot') heat.push(S.every(s.station === 'st_grill' ? .5 : .34, () => S.steam(400, 520, rx * .55, .62)));
  const loopName = s.sound === 'sizzle' || /pan|wok|griddle|grill/.test(s.station) ? 'sizzle_loop' : s.station === 'st_oven_hot' ? 'oven_loop' : 'boil_loop', cook = (on, v = .5) => { if (hot) Sound.loop(loopName, on, v); };
  // ---- the first hot step and the first sharp step of a visit come with a word about safety
  const why = /^knife/.test(s.tool) ? 'part_sharp' : /^(pizza_wheel|scissors|cheese_block)/.test(s.tool) ? 'part_sharp_tool' : hot ? 'part_hot' : null; if (s.grownup && why && !K.told[why]) { K.told[why] = true; rumi.act('nod'); await S.say(why); }
  const say = line(s.id, 'say'), H = s.gesture === 'add' || s.gesture === 'wait' ? null : makeHands(S, s, K), n = s.times || 1, sound = s.sound || 'pop'; if (hot) pal.act('sniff');
  const cheer = (o = {}) => S.react(pick([pal, pal, rumi]), pick(['happy', 'giggle', 'happy', 'wow']), { vol: .6, ...o });

  if (s.gesture === 'stir' || s.gesture === 'rub') {
    const stir = s.gesture === 'stir'; let started = false, half = false; S.ask(say).then(() => { if (stir && !started) teach(S, K, 'ring_first'); }); pal.look(400, 560);
    await S.stroke({ way: stir ? 'circle' : 'any', zone: { x: 400, y: 596, rx: Math.min(rx, 230) * .86, ry: ry * .86 }, need: n * (stir ? 720 : 480), sound, gap: stir ? 270 : 235, on: (p, d, x, y) => {
      if (!started) { started = true; cook(true, .36); } H.busy = 1; food.at = p * m; food.sway += d * .012; const ux = (x - 400) / rx, uy = (y - 596) / ry, q = Math.min(1, Math.hypot(ux, uy)) || 1, a = Math.atan2(uy, ux);
      if (stir) H.to(400 + Math.cos(a) * rx * .58 * q, 596 + Math.sin(a) * ry * .56 * q); else H.to(clamp(x, 400 - rx * .5, 400 + rx * .5), clamp(y, 596 - ry * .45, 596 + ry * .5));
      if (hot && Math.random() < .2) S.puff(null, H.x + rand(-60, 60), H.y - 10, { dot: 'rgba(255,240,190,.9)', vx: rand(-70, 70), vy: rand(-190, -80), g: 620, s: rand(.5, 1), life: .5, z: 32 }); if (p > .5 && !half) { half = true; cheer({ vol: .5 }); }
    } }); food.at = m; food.sway = 0;
  } else if (s.gesture === 'cut') await Cutting.step(K, s, { H, say, cook, cheer, sound });
  else if (s.gesture.startsWith('swipe')) {
    const way = s.gesture.slice(6), flip = sound === 'flip'; let k = 0, begun = false; const path = p => { const e = p * 2 - 1; return way === 'down' ? [400, 596 + e * ry * .5] : way === 'up' ? [400, 600 - e * ry * .55] : [400 + (way === 'left' ? -e : e) * rx * .5, 600]; };
    S.ask(say).then(() => { if (!begun) teach(S, K, 'line_first'); }); pal.look(400, 560); if (H) H.to(...path(0));
    for (; k < n; k++) {
      if (H) H.to(...path(0)); const from = food.at, to = (k + 1) / n * m;
      await S.trace({ path, loose: true, width: 260, start: Math.max(rx * 1.4, ry * 2), touch: () => { begun = true; }, on: p => { if (H) H.to(...path(p)); if (!flip) food.at = from + (to - from) * p * .7; }, slip: () => { if (H && H.tool) H.tool.wobble(.7); Sound.sfx('miss', { vol: .5 }); S.react(pal, 'oops', { vol: .5 }); if (Sound.speaking !== 'line_first') S.say('line_first'); } });
      cook(true, .36); Sound.sfx(sound, { rate: 1 + k * .02, gap: 0 });
      if (flip) { S.to(food, { y: 520 }, .16, Ease.out); await S.to(food, { sy: .06 }, .16, Ease.in); food.at = to; S.to(food, { y: 596 }, .2, Ease.in); await S.to(food, { sy: 1 }, .2, Ease.out); st.squish(1.4); }
      else { if (!H) { await S.to(food, { y: 536 }, .16, Ease.out); S.to(food, { y: 596 }, .2, Ease.in); } await S.to(food, { at: to }, .22); }
      food.squish(1.2); if (k < n - 1) { if (k === 0 && n > 2) cheer({ vol: .5 }); S.line = say; await S.wait(.12); }
    } food.at = m;
  } else if (s.gesture === 'tap') {
    const ease = k => { if (H) if (H.wait) H.wait(k); else H.to(400, 596 - (H.lift || 0)); }; ease(0); const spots = s.spots || (n > 1 ? [[-.36, -.1], [.32, .12], [0, 0], [-.2, .2], [.3, -.2]].map(([u, v]) => [u * rx * .8, v * ry]) : [[0, 0]]); let begun = false; S.ask(say).then(() => { if (!begun) teach(S, K, 'spot_first'); });
    for (let k = 0; k < n; k++) {
      const [u, v] = spots[k % spots.length], q = { x: 400 + u, y: 596 + v }; const hit = S.tapAt(q.x, q.y); if (H && H.wait) S.layer(S.spot, H.tool.z + 1); await hit; begun = true; if (H) await H.press(q.x, q.y, k);
      Sound.sfx(sound, { rate: 1 + k * .03, gap: 0 }); if (n > 1) S.say(['one', 'two', 'three', 'count_4', 'count_5'][k]); food.squish(-3); st.squish(.8); for (let i = 0; i < 7; i++) S.puff(null, q.x + rand(-40, 40), q.y - 10, { dot: 'rgba(255,250,235,.85)', vx: rand(-110, 110), vy: rand(-150, -50), g: 620, s: rand(.5, 1.1), life: .45, z: 29 }); S.to(food, { at: (k + 1) / n * m }, .28); if (H) { await S.wait(.1); ease(Math.min(k + 1, n - 1)); } if (hot) cook(true, .36);
      if (k < n - 1) { S.line = say; await S.wait(.2); }
    } await S.wait(.25);
  } else if (s.gesture === 'add') {
    const W = waiting(s.items.length), items = s.items.map((q, i) => { const [x, y] = W.at[i], side = x > 400 ? 1 : -1, a = ART[q.pic], sc = Math.min(q.side || 1, W.w / a.w, W.h / a.h) * .96; const p = S.prop(q.pic, x + side * 340, y + a.ay * sc - a.h * sc / 2, { z: 24 + i * .1, s: sc, i, q, side }); S.wait(i * .1).then(() => { S.to(p, { x }, .5, Ease.back); Sound.sfx('pop', { rate: 1 + i * .08, vol: .5, gap: 0 }); }); return p; });
    for (const p of items) p.home = { x: W.at[p.i][0], y: p.y, s: p.s, r: 0, z: p.z };
    // Any order will do. inn: what is in already, in the order in which it went in. Only where the recipe needs it, a thing waits for another one.
    const inn = [], needs = p => ((s.after || {})[p.i] || []).filter(i => !inn.includes(i)), ready = p => !needs(p).length; let look = stages[0], k = 0, begun = false;
    const zone = p => p.q.to ? { x: 400 + p.q.to[0], y: 596 + p.q.to[1], rx: 96, ry: 82 } : s.zone ? { x: 400 + s.zone[0], y: 596 + s.zone[1], rx: s.zone[2], ry: s.zone[3] } : { x: 400, y: 592, rx: rx * .94, ry: Math.max(98, ry) }, ghost = (g, p) => { if (p.q.to) { const sh = shapeOf(p.q.becomes || p.pic), a = ART[p.q.becomes || p.pic], z = p.q.s || 1; g.save(); g.globalAlpha *= .5 + Math.sin(S.t * 4) * .1; g.translate(400 + p.q.to[0], 596 + p.q.to[1]); if (p.q.r) g.rotate(p.q.r); g.drawImage(sh, -a.ax * z, -a.ay * z, a.w * z, a.h * z); g.restore(); } };
    // the food changes from what is in now to what will be in with p
    const aim = p => { if (!s.looks) return [k / items.length * m, (k + 1) / items.length * m]; food.stages = [look, lookOf(s, [...inn, p.i])]; food.at = 0; return [0, 1]; };
    // too early for this one: it slides back, the narrator says why, and the ones that can go in now light up
    const notYet = p => { Sound.sfx('miss', { vol: .6 }); rumi.act('no', { sec: 1.4 }); S.noise(pal, 'oops', .5); S.slideHome(p); p.glowTo = 0; S.say(line(s.id, 'not' + p.i)); const now = left.filter(ready); for (const q of left) q.glowTo = now.includes(q) ? .6 : 0; now[0].wobble(.8); if (S.w) S.w.hint = now[0]; S.idle = -2; };
    const left = [...items], main = MEASURE.map(n => items.find(p => p.pic === n)).find(Boolean), glass = main && measured(K, s, main, zone(main)); if (s.after) Sound.ready(Object.keys(s.after).map(i => line(s.id, 'not' + i)));
    const height = () => { let y = s.tower.y; for (const i of inn) y -= s.tower.up[i]; for (const p of left) p.q = { ...p.q, to: [s.items[p.i].to[0], y] }; }; if (s.tower) height();
    await S.wait(.35); S.ask(say).then(() => { if (!begun) teach(S, K, 'drag_first'); });
    while (left.length) {
      const got = await S.dragTo(left, { to: zone, hint: left.find(ready), ghost, over: (p, over, dt) => { begun = true; if (p === main && ready(p)) glass.over(p, over, dt, () => aim(p)); }, calm: p => !ready(p) ? .5 : p === main ? 0 : 1, let: (p, over) => { if (!ready(p)) { if (!over) return 'home'; notYet(p); return 'stay'; } return p === main ? glass.let(over) : over ? 'done' : 'home'; } });
      left.splice(left.indexOf(got), 1); S.say(line(s.id, 'i' + got.i)); if (got === main) await glass.end(); else { const [from, to] = aim(got); food.at = from; await putIn(K, s, got, to, k + 1); }
      k++; inn.push(got.i); if (s.looks) look = food.stages[1]; if (s.tower) height(); if (hot) cook(true, .36); S.line = say; if (left.length && k === 1) cheer({ vol: .5 });
    }
    const std = q => [].concat(q ?? []); if (s.looks) K.look = { std: std(s.stages[s.stages.length - 1]), now: std(look) }; if (s.tower) { let y = s.tower.y; const put = (q, y) => ({ pic: q.pic, s: 1, x: q.to[0], y }), b = std(s.stages[0]); K.look = { std: [...b, ...s.items.map(q => put(q, q.to[1]))], now: [...b, ...inn.map(i => { const e = put(s.items[i], y); y -= s.tower.up[i]; return e; })] }; }
    if (s.tower || s.swap) dressUp(s, inn); K.end = s.ends && s.ends[inn.join('')] ? line(s.id, 'done' + inn.join('')) : null;
    food.at = s.looks ? 1 : m;
  } else {
    // ---- waiting: the child starts the clock, watches the food, and stops it at the right moment
    const clock = makeClock(S, View.wide ? 742 : 672, 1240, .56, 26), oven = s.station === 'st_oven_hot', steamer = s.station === 'st_steamer', bad = s.late; let busy = null, jig = null;
    const lidOn = async () => { const l = K.lid = S.prop('st_steamer_lid', 400, 180, { z: 14, a: 0 }); S.to(l, { a: 1 }, .2); await S.to(l, { y: 560 }, .4, Ease.in); Sound.sfx('lid'); st.squish(1.2); };
    const lidOff = async () => { const l = K.lid; K.lid = null; Sound.sfx('lid_off'); Sound.sfx('steam'); for (let i = 0; i < 26; i++) S.wait(i * .04).then(() => S.steam(400, 540, 170, 1.1)); await S.to(l, { x: 960, y: 260, r: .5 }, .6, Ease.in); S.drop(l); };
    const puffs = (k = 1) => { if (oven) smoke(S, 400, 400, 170, k); else smoke(S, 400, 540, rx * .6, k); }, mild = () => { food.burn = food.soggy = food.foam = 0; food.sx = food.sy = 1; }; food.froth = SOUP[K.card.id] && s.station !== 'st_hotpot' ? hex(SOUP[K.card.id]).map(v => v + (255 - v) * .55) : undefined;
    await enter(S, clock, clock.x, 640, .55); if (steamer) await lidOn();
    await timed(S, { clock, say, minutes: s.minutes || 20, targets: [food], late: bad,
      start() {
        Sound.sfx(oven ? 'oven' : hot ? sound === 'oven' ? 'pop' : sound : 'pop'); cook(true, .62); busy = S.every(oven ? .8 : .3, () => { if (hot && !oven) S.steam(400, 510, rx * .5, .9); else if (oven) S.puff('fx_steam', 400 + rand(-160, 160), 380, { vy: -40, life: 1.4, s: .3, s1: .8, a: .4, z: 13 }); }); jig = hot && !oven ? S.every(.42, () => food.squish(.9)) : null;
        S.wait(.7).then(() => pal.act(hot ? 'sniff' : 'peek', { dir: -1 })); S.wait(2.1).then(() => { rumi.act(hot ? 'nod' : 'sniff'); });
      },
      show(p) { food.at = m * Ease.soft(p); },
      rang() { food.at = m; pal.act('point', { dir: pal.x > clock.x ? -1 : 1 }); S.noise(pal, 'wow', .7); },
      warn(k, dt) { if (bad === 'burn') { food.burn = k * .3; if (Math.random() < dt * 9 * k) puffs(.7); } else if (bad === 'spill') food.foam = k * .42; else if (bad === 'soggy') { food.soggy = k * .35; if (steamer && Math.random() < dt * 14) S.steam(400, 480, 150, 1.3); } else if (bad === 'sink') { food.sx = 1 + .12 * k; food.sy = 1 + .24 * k; } },
      stop() { if (busy) busy.stop(); if (jig) jig.stop(); cook(false); },
      async fail(kind) {
        const late = kind === 'late', words = line(s.id, late ? 'late' : 'soon'); if (steamer) lidOff();
        if (late) { if (bad === 'burn') { S.to(food, { burn: 1 }, .3); Sound.sfx('smoke'); for (let i = 0; i < 26; i++) S.wait(i * .06).then(() => puffs(1.1)); } else if (bad === 'spill') { S.to(food, { foam: 1, soggy: .5 }, .5, Ease.out); Sound.sfx('spill'); for (let i = 0; i < 16; i++) S.wait(i * .07).then(() => S.steam(400, 640, rx * .9, 1.1)); } else if (bad === 'sink') { Sound.sfx('sink'); S.to(food, { sx: 1.1, sy: .5 }, .7, Ease.io); } else { Sound.sfx('sink'); S.to(food, { soggy: 1, sx: 1.05, sy: .84 }, .4); } }
        else food.squish(2); S.react(pal, 'oops'); if (late && bad === 'burn') { rumi.act('fan', { sec: 2.2 }); S.noise(rumi, 'oops', .7); } else rumi.act(late ? 'oops' : 'no', { sec: 1.6 }); const said = S.say(LINES[words] ? words : late ? 'too_late' : 'too_soon'); await S.wait(late ? 1.9 : 1.2);
        // fresh food, or the same food back on the heat
        if (late) { cloud(S, 400, oven ? 520 : 590, rx * .8, ry * .8); Sound.sfx('whoosh'); await S.wait(.2); mild(); food.at = 0; food.squish(3); Sound.sfx('pop'); } else await S.to(food, { at: 0 }, .3); S.react(pal, 'giggle', { vol: .5 }); if (steamer) await lidOn(); await said;
      } });
    food.at = m; mild(); leave(S, clock, 320, 0, .4); if (K.lid) await lidOff();
  }
  // ---- what has changed?
  if (H) H.end(); cook(false); heat.forEach(h => h.stop()); S.line = null; Sound.sfx('sparkle'); S.stars(400, 540, 11); food.squish(2); S.react(pal, pick(['happy', 'purr', 'giggle', 'wow']), { vol: .8 }); rumi.act(pick(['clap', 'nod', 'cheer']));
  if (s.wash) { K.end = null; const said = S.say(line(s.id, 'done')); await S.wait(1.4); await rinse(K, s.wash === 'rumi' ? rumi : pal); await said; } else { const end = K.end || line(s.id, 'done'); K.end = null; await S.say(end); } await S.wait(.25);
}

// after raw meat the paws are washed: the table is cleared, and two paws rub each other under a cloud of bubbles
async function rinse(K, who) {
  const { S } = K, m = mitts(S, who.id, 34), suds = []; await clearTable(K); m.forEach(q => { q.s = .7; q.x = 400 + q.m * 96; }); Sound.sfx('splash'); await Promise.all(m.map(q => S.to(q, { y: 640, r: q.m * -.3 }, .4, Ease.back)));
  suds.push(S.every(.03, () => { const big = Math.random() < .4; S.puff('fx_bubble', 400 + rand(-130, 130), rand(566, 690), { vx: rand(-40, 40), vy: big ? rand(-130, -50) : rand(-40, 0), life: rand(.7, 1.2), s: big ? rand(.4, .7) : rand(.3, .5), s1: big ? rand(.8, 1.15) : rand(.5, .8), z: 36 }); }));
  for (let i = 0; i < 5; i++) { if (i % 2 === 0) Sound.sfx('rub', { vol: .8 }); await Promise.all(m.map(q => S.to(q, { x: 400 + q.m * (i % 2 ? 100 : 62), y: 640 + (i % 2 ? 1 : -1) * q.m * 20 }, .24))); }
  suds[0].stop(); Sound.sfx('splash', { vol: .8 }); await S.wait(.25); Sound.sfx('sparkle'); m.forEach(q => S.stars(q.x, 600, 7)); S.react(who, 'happy', { vol: .7 }); await S.wait(.3); Promise.all(m.map(q => S.to(q, { y: 1240 }, .4, Ease.in))).then(() => S.drop(m));
}

// Where things wait on the worktop: beside the pot when the screen is wide, in a row below it when the screen is tall.
function waiting(n) {
  if (!View.wide) { const y = Math.min(View.B - 84, 868), gap = Math.min(190, 700 / n); return { w: gap - 16, h: 150, at: Array.from({ length: n }, (_, i) => [400 + (i - (n - 1) / 2) * gap, n === 2 ? y - 40 : y]) }; }
  if (View.R - 400 > 530) return { w: 168, h: 168, at: [[66, 640], [734, 640], [-86, 640], [886, 640], [-10, 540], [810, 540]].slice(0, n) };
  return { w: 150, h: n > 2 ? 124 : 168, at: (n > 2 ? [[70, 556], [730, 556], [70, 696], [730, 696]] : [[70, 640], [730, 640]]).slice(0, n) };
}

// one thing goes into the food: a stream, a shower of bits, or the thing itself
async function putIn(K, s, p, at, k) {
  const { S, food, st } = K, how = HOW[p.pic], q = p.q, side = p.side, sound = s.sound || 'plop'; Sound.sfx('pop', { vol: .6, rate: 1 + k * .06 }); S.layer(p, 40); p.glowTo = 0;
  if (q.to || !how) {
    const e = { pic: q.becomes || p.pic, x: q.to ? q.to[0] : rand(-50, 50), y: q.to ? q.to[1] : 6, s: q.to ? q.s || 1 : p.s * .8, r: q.r || 0 };
    if (q.to) { await S.arc(p, 400 + e.x, 596 + e.y, .55, 150, { s: e.s, r: e.r }); S.drop(p); e.sq = .12; e.z = s.tower ? k : p.i; food.extra.push(e); food.extra.sort((a, b) => a.z - b.z); S.to(e, { sq: 0 }, .3, Ease.back); }
    else { const h = p.art.ay * p.s * .5; await S.arc(p, 400 + e.x, 596 + h * .8, .55, 170, { s: e.s, r: side * -.3 }); S.to(p, { s: e.s * .5, a: 0, y: p.y + 16 }, .3); S.wait(.35).then(() => S.drop(p)); }
    Sound.sfx(sound); if (sound !== 'plop') Sound.sfx('plop', { vol: .6 }); food.squish(2.4); st.squish(1); if (/pot|bigbowl|hotpot|bowl/.test(s.station)) for (let i = 0; i < 8; i++) S.puff('fx_drop', 400 + e.x + rand(-40, 40), 590 + e.y, { vx: rand(-110, 110), vy: rand(-200, -90), g: 680, life: .55, s: rand(.22, .42), z: 41 }); await S.to(food, { at }, .35); return;
  }
  // tip it over the middle: the opening of the bottle, jug or bowl ends up above the food
  const a = p.art, top = a.ay * p.s, r = side * -(how[0] === 'pour' ? 1.95 : 1.75), mx = 400 + side * 26, my = 462, x = mx - Math.sin(r) * top, y = my + Math.cos(r) * top; await S.arc(p, x, y, .5, 60, { r }); const c = hex(how[1]);
  if (how[0] === 'pour') { const w = waterStream(S, mx, my + 4, 124, 39, { c, thick: p.pic !== 'kettle', wide: /sauce|mirin|sake|oil|vinegar|ghee/.test(p.pic) ? 9 : p.pic === 'kettle' ? 11 : 15 }); if (k > 1 || sound !== 'pour') Sound.sfx('pour', { vol: .8 }); Sound.sfx(sound, { vol: .8 }); flow(S, w, true); S.to(food, { at }, .95); S.to(p, { r: r + side * -.2 }, .8); await S.wait(.95); await flow(S, w, false); S.drop(w); }
  else { const leafy = /coriander|basil/.test(p.pic), big = /cubes|curds|bowl|noodles|mushrooms|pasta|dry|butter|mozzarella|base|jelly|scoop/.test(p.pic), num = big ? 22 : 40; Sound.sfx(sound); for (let i = 0; i < num; i++) S.wait(i * .75 / num).then(() => S.puff(null, mx + rand(-34, 34), my + rand(-6, 8), { dot: rgba([...c.map(v => clamp(v + rand(-16, 12), 0, 255)), 1]), vx: rand(-46, 46), vy: rand(40, 120), g: 620, s: big ? rand(2, 3.4) : leafy ? rand(1.4, 2.2) : rand(.7, 1.4), long: leafy ? 1.7 : 1, r: rand(0, 3), life: rand(.4, .5), z: 39 })); S.wait(.3).then(() => Sound.sfx(sound === 'sprinkle' ? 'sprinkle' : 'plop', { vol: .6 })); S.to(p, { y: y - 14 }, .12).then(() => S.to(p, { y }, .12)); S.wait(.38).then(() => S.to(p, { y: y - 14 }, .1).then(() => S.to(p, { y }, .1))); S.wait(.3).then(() => S.to(food, { at }, .6)); await S.wait(.95); }
  food.squish(1.6); S.to(p, { x: 400 + side * 900, y: 520, r: 0 }, .5, Ease.in).then(() => S.drop(p)); await S.wait(.2);
}

// ================================================================ pack the lunchbox
// ================================================================ eat together
// Bowls get emptier; everything else loses a bite at a time. "rim" is the middle of the bowl's opening in the picture: y, half-width, half-height.
const BOWL = { beef_noodle_soup: [36, 55, 13], ramen: [38, 57, 13], teriyaki_chicken: [48, 57, 13], chicken_rice: [58, 50, 12], cabbage: [54, 55, 12], hot_pot: [44, 57, 13], mapo_tofu: [54, 57, 12], bibimbap: [58, 57, 14], butter_chicken: [56, 55, 12], pad_thai: [60, 57, 13], ravioli: [66, 57, 11], spaghetti: [58, 56, 12], trofie_pesto: [56, 57, 12], macaroni_cheese: [52, 58, 13], poutine: [56, 55, 13] };
const eaten = {};
function portion(card, bites) {
  const id = card.id, key = id + bites; if (eaten.id !== id) { for (const k in eaten) delete eaten[k]; eaten.id = id; } if (eaten[key]) return eaten[key];
  const a = ART[card.serve.hold], R = 3, c = canvas(a.w * R, a.h * R), g = c.getContext('2d'); g.scale(R, R); const cx = a.ax, W = a.w, Hh = a.h, bowl = BOWL[id];
  if (!bites) a.draw(g, a.ax, a.ay);
  else if (bowl) {
    const [y, rx, ry] = bowl, k = [1, .72, .42, 0][bites]; g.save(); g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.clip(); const q = g.createLinearGradient(0, y - ry, 0, y + ry); q.addColorStop(0, '#cfc4b2'); q.addColorStop(1, '#fbf6ea'); g.fillStyle = q; g.fillRect(0, y - ry, W, ry * 2); g.restore();
    if (k) { g.save(); g.beginPath(); g.rect(0, -40, W, y + 40); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.clip(); g.translate(cx, y + 4 + (1 - k) * 6); g.scale(.62 + .38 * k, k); g.beginPath(); g.rect(-W, -y - 40, W * 2, y + 40); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip(); a.draw(g, a.ax - cx, a.ay - y); g.restore(); }
    g.save(); g.beginPath(); g.moveTo(-2, y); g.lineTo(cx - rx, y); g.ellipse(cx, y, rx, ry, 0, Math.PI, 0, true); g.lineTo(W + 2, y); g.lineTo(W + 2, Hh + 2); g.lineTo(-2, Hh + 2); g.closePath(); g.clip(); a.draw(g, a.ax, a.ay); g.restore(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.stroke();
  } else {
    const floor = { lasagne: 96, soup_dumplings: 84, elote: 88 }[id] || 999, b = opaqueBox(a), bw = b.x1 - b.x0, bh = Math.min(floor, b.y1) - b.y0; a.draw(g, a.ax, a.ay); g.save(); g.beginPath(); g.rect(0, 0, W, Math.min(Hh, b.y0 + bh)); g.clip(); g.globalCompositeOperation = 'destination-out';
    const cuts = [[[.5, .02, .2], [.32, .0, .15], [.68, .0, .15]], [[.74, .28, .24], [.95, .2, .22], [.9, .42, .14], [.55, .2, .2], [.98, 0, .3]], [[.2, .3, .26], [.05, .1, .3], [.42, .42, .2], [.02, .46, .14], [.3, 0, .34]]], u = Math.max(bw, bh);
    for (let i = 0; i < bites; i++) for (const [x, y, r] of cuts[i]) { g.beginPath(); g.arc(b.x0 + x * bw, b.y0 + y * bh, r * u, 0, TAU); g.fill(); } g.restore();
  }
  return eaten[key] = c;
}
const boxes = {}; function opaqueBox(a) { const c = canvas(a.w, a.h), g = c.getContext('2d', { willReadFrequently: true }); a.draw(g, a.ax, a.ay); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; }
const holdFood = (card, a) => g => { if (a.bites >= 3 && !BOWL[card.id]) return; const p = ART[card.serve.hold], k = card.serve.holdS || 1; g.drawImage(portion(card, a.bites), -p.ax * k, 74 - p.ay * k, p.w * k, p.h * k); };
const CRUMB = { slurp: 'rgba(214,150,70,.9)', munch: '#fff3da', crunch: '#e9b866' };

SCENES.table = { get bg() { return Dishes.card.place; }, get music() { return tuneOf(Dishes.card, true); }, get voice() { const c = Dishes.card; return ['picnic', 'taste', line('serve'), 'yum', c.serve.eat === 'slurp' ? 'slurp_2' : 'bite_2', ...(c.spicy ? ['chilli', 'chilli_yes', 'chilli_no', 'spicy', 'milk_hot', 'better'] : []), 'all_gone', 'sticker', 'again']; }, async run(S) {
  const card = Dishes.card, sv = card.serve, outdoors = /picnic|garden/.test(card.place), order = ALL.filter(i => i !== Game.friend); order.splice(1, 0, Game.friend); const cast = order.map((id, i) => S.actor(id, 0, 606, .66, { z: 3 + (i % 2) * .1, busy: false }));
  const table = card.place === 'bg_palace' ? S.prop('palace_table', 400, 900, { z: 8, s: .94 }) : null, dish = served(S, card, 400, 736, { z: 10, s: sv.s || 1, pad: 20 }); if (table) for (const a of cast) a.noTail = true;
  const look = lookNow(), at = Boxes.slots(look), lunch = boxProp(S, 400, 1300, { z: 11, s: .36, look, food: SOUP[card.id] ? 0 : 1, sides: [...(Game.sides || [])], sideSlots: mealSlots(at.sides, at.main), over: boxFood(card) }); await Boxes.load(look);
  S.place = () => { const d = View.wide ? 246 : 200, s = View.wide ? .68 : .58; cast.forEach((a, i) => a.pose({ x: 400 + (i - 1.5) * d, y: View.wide ? 578 : 584, s })); dish.y = View.wide ? 744 : 760; if (table) dish.y = 742; const w = View.wide; lunch.pose = w ? [Math.min(View.R - 124, 850), 690, .36] : View.B > 850 ? [400, View.B - 58, .27] : [716, 710, .26]; [lunch.x, lunch.y, lunch.s] = lunch.pose; }; S.place(); if (outdoors) S.every(.5, () => S.puff('fx_petal', rand(View.L, View.R), View.T - 20, { vx: rand(-30, 10), vy: rand(50, 90), vr: rand(-2, 2), life: 9, s: rand(.5, .9), z: 2 }));
  cast.forEach((a, i) => S.wait(.3 + i * .16).then(() => S.react(a, i % 2 ? 'happy' : 'hello', { vol: .7, quiet: i === 3 }))); await S.say(line('serve'));
  await Mealtime.play(S, { card, cast, dish, box: lunch, food: (g, n) => { if (n >= 3 && !BOWL[card.id]) return; const p = ART[sv.hold], k = sv.holdS || 1; g.drawImage(portion(card, n), -p.ax * k, -p.ay * k, p.w * k, p.h * k); } });
  cast.forEach(a => { a.busy = false; }); Sound.sfx('success'); cast.forEach((a, i) => S.wait(i * .12).then(() => S.react(a, 'happy', { quiet: i > 2 }))); S.hearts(400, 300, 8); await S.say('all_gone'); Game.cooked[card.id] = (Game.cooked[card.id] || 0) + 1; return await stickerTime(S, cast, 'sticker_' + card.id);
} };

// ---- a sticker of the dish for the lunchbox lid, and then round again
async function stickerTime(S, cast, kind) {
  const look = lookNow(); await Boxes.load(look); const K = .7, u = Math.min(1, 190 / ART[kind].w), top = lidProp(S, 400, 1240, { z: 40, s: K, look, stuck: Game.stickers.slice(-7) }), st = S.prop(kind, 640, 250, { z: 44, s: 0 }); await enter(S, top, 400, 590, .7); Sound.sfx('sparkle'); S.stars(640, 250, 14); await S.to(st, { s: .95 * u }, .5, Ease.back);
  // the child slides it to the star, in the next free place on the lid
  const i = top.stuck.length % 8, [x, y, r] = Boxes.spots(look)[i], spot = { x: 400 + x * K, y: 590 + y * K }; S.ask('sticker'); await S.dragTo([st], { to: { ...spot, rx: 104, ry: 88 } }); S.line = null; S.layer(st, 44); await S.to(st, { ...spot, s: lidStick(kind) * K, r }, .24, Ease.out); S.drop(st); top.stuck = [...top.stuck, kind]; Game.stickers.push(kind); Save.write(); Sound.sfx('sticker'); S.stars(spot.x, spot.y, 10); top.squish(3); Sound.sfx('fanfare'); cast.forEach((a, k) => S.wait(k * .1).then(() => S.react(a, 'happy', { quiet: k > 1 })));
  for (let k = 0; k < 40; k++) S.wait(k * .03).then(() => S.puff(pick(['fx_star', 'fx_heart', 'fx_petal']), rand(View.L, View.R), View.T - 20, { vy: rand(120, 260), vx: rand(-40, 40), vr: rand(-4, 4), life: 3.4, s: rand(.4, .8), z: 70 })); await S.wait(1.6);
  await S.to(top, { x: 236 }, .5, Ease.io); UI.show('again'); S.ask('again'); S.every(2.4, () => pick(cast).act(pick(['wave', 'cheer', 'clap', 'giggle']))); await new Promise(ok => { UI.onPlay = ok; }); UI.hide('again'); Sound.sfx('choose'); return 'meet';
}

// ================================================================ the picture menu: every dish on a few pages
const PAGES = [['onigiri', 'ramen', 'tamagoyaki', 'teriyaki_chicken', 'bibimbap', 'spring_rolls'], ['mapo_tofu', 'cabbage', 'hot_pot', 'soup_dumplings', 'pad_thai', 'butter_chicken'], ['beef_noodle_soup', 'scallion_pancake', 'pineapple_cake', 'chicken_rice', 'kaya_toast', 'roti_prata'], ['spaghetti', 'lasagne', 'ravioli', 'trofie_pesto', 'pizza', 'pan_con_tomate'], ['scones', 'pain_au_chocolat', 'pierogi', 'koulouri'], ['macaroni_cheese', 'hamburger', 'elote', 'poutine', 'coco_bread']];
const arrowPaint = way => (g, p) => { g.save(); g.scale(way, 1); g.fillStyle = 'rgba(90,40,10,.3)'; g.beginPath(); g.arc(0, 7, 52, 0, TAU); g.fill(); const q = g.createLinearGradient(0, -52, 0, 52); q.addColorStop(0, '#ffab5c'); q.addColorStop(1, '#ec6a2c'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); g.strokeStyle = '#fff6e4'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 47, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-10, -22); g.lineTo(15, 0); g.lineTo(-10, 22); g.stroke(); g.restore(); };
SCENES.menu = { bg: 'bg_pantry', music: 'twinkle', voice: ['menu', 'menu_more'], async run(S) {
  let page = Game.page || 0, shown = []; S.add(new Prop(null, 400, 400, { z: 1, w: 780, h: 640, paint(g) { g.save(); g.shadowColor = 'rgba(50,25,8,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = '#a8673a'; g.beginPath(); g.roundRect(-392, -326, 784, 652, 44); g.fill(); g.restore(); g.fillStyle = '#fff6e0'; g.beginPath(); g.roundRect(-374, -308, 748, 616, 32); g.fill(); g.strokeStyle = 'rgba(214,150,80,.5)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.roundRect(-360, -294, 720, 588, 24); g.stroke(); g.setLineDash([]); PAGES.forEach((_, i) => { g.fillStyle = i === page ? '#ec6a2c' : '#e7cf9f'; g.beginPath(); g.arc((i - (PAGES.length - 1) / 2) * 34, 272, i === page ? 10 : 7, 0, TAU); g.fill(); }); } }));
  const left = S.add(new Prop(null, 64, 400, { z: 12, w: 104, h: 104, paint: arrowPaint(-1), arrow: -1 })), right = S.add(new Prop(null, 736, 400, { z: 12, w: 104, h: 104, paint: arrowPaint(1), arrow: 1 })); S.place = () => { left.x = View.wide ? -62 : 46; right.x = View.wide ? 862 : 754; left.y = right.y = View.wide ? 400 : 770; if (!View.wide) { left.x = 250; right.x = 550; } }; S.place();
  const show = dir => { const ids = PAGES[page], two = ids.length < 5; shown = ids.map((id, i) => { const pic = 'sticker_' + id, a = ART[pic] || ART.sticker_onigiri, s = Math.min(208 / a.w, 172 / a.h), col = two ? i % 2 : i % 3, row = two ? i / 2 | 0 : i / 3 | 0, last = !two && ids.length === 5 && row === 1, x = two ? 250 + col * 300 : last ? 280 + col * 240 : 160 + col * 240, y = 262 + row * 256; const p = S.prop(pic, x + dir * 900, y, { z: 6, s, id, bob: 2.5, over(g, q) { const u = 1 / s; g.save(); g.scale(u, u); if (Game.cooked[id]) star(g, 88, -66, .44); const m = dishInfo(id); if (m && m.spicy === true) ART.fx_flame.draw(g, -88, -58, .34); g.fillStyle = '#6b3f22'; g.font = '700 21px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; g.textAlign = 'center'; const t = m ? m.name.replace(/ \(.*/, '').replace('Stir-fried hand-torn', 'Stir-fried').replace('Taiwanese beef', 'Beef') : 'Onigiri'; g.fillText(t, 0, 112, 226); g.restore(); } }); S.to(p, { x }, .55, Ease.back); return p; }); };
  show(0); S.ask('menu');
  for (;;) {
    const fresh = shown.find(p => !Game.cooked[p.id]) || shown[0], got = await S.tapOn([...shown, left, right], { hint: fresh });
    if (got.arrow) { const d = got.arrow; Sound.sfx('whoosh'); got.squish(3); for (const p of shown) S.to(p, { x: p.x - d * 900 }, .4, Ease.in).then(() => S.drop(p)); page = (page + d + PAGES.length) % PAGES.length; Game.page = page; show(d); S.line = 'menu'; await S.wait(.45); continue; }
    Sound.sfx('choose'); S.stars(got.x, got.y, 16); S.layer(got, 20); S.to(got, { x: 400, y: 400, s: got.s * 1.7 }, .5, Ease.back); for (const p of shown) if (p !== got) S.to(p, { a: 0 }, .3); Game.dish = got.id; if (got.id !== 'onigiri') await withDish(got.id); else Game.filling = FILLING[Game.friend]; await S.say(got.id === 'onigiri' ? 'onigiri' : line('intro')); return got.id === 'onigiri' ? 'gather' : 'find';
  }
} };
// load a dish, with the little pot on the screen if the network is slow
async function withDish(id) { const slow = setTimeout(() => el('load').classList.remove('gone'), 1500); try { await Dishes.load(id); } finally { clearTimeout(slow); el('load').classList.add('gone'); } }

// three wishes for three cats: dishes that have not been cooked yet come first, and Toast hopes for something spicy
function wishes() {
  const all = ['onigiri', ...MENU.map(m => m.id)], few = Math.min(...all.map(i => Game.cooked[i] || 0)), pool = all.filter(i => (Game.cooked[i] || 0) === few && !(Game.seen || []).includes(i)), from = pool.length >= 3 ? pool : all, take = f => { const c = from.filter(i => !out.includes(i) && (!f || f(i))), i = pick(c.length ? c : all.filter(q => !out.includes(q))); out.push(i); return i; }, out = [];
  if (!Object.keys(Game.cooked).length && !Game.seen) { Game.seen = ['ramen', 'onigiri', 'mapo_tofu']; return { plum: 'ramen', pickle: 'onigiri', toast: 'mapo_tofu' }; }
  const hot = i => i === 'onigiri' || (dishInfo(i) || {}).spicy, w = { toast: take(hot), plum: take(i => i === 'onigiri' || (dishInfo(i) || {}).spicy !== true), pickle: take(i => (dishInfo(i) || {}).spicy !== true) }; Game.seen = [...(Game.seen || []), ...out].slice(-18); return w;
}

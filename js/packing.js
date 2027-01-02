// Packing the lunch. The child picks a lunchbox (or goes off to decorate one), slides the food in, chooses the sides and puts the lid on, and a cloth ties itself round it.
// Load it after boxes.js and onigiri.js, and before friends.js. It also draws the lunchbox at the picnic and at the table.
const BOX_K = .76, lookNow = () => Boxes.clean(Game.look || Game.box || Boxes.presets[0]);
const boxProp = (S, x, y, p) => S.add(new Prop(null, x, y, { w: 620, h: 440, shade: Shade.box, paint: (g, q) => Boxes.base(g, q.look), ...p }));
const lidProp = (S, x, y, p) => S.add(new Prop(null, x, y, { w: 620, h: 440, shade: Shade.box, paint: (g, q) => Boxes.lid(g, q.look), over: lidOver, stuck: [], ...p }));
const wrapProp = (S, x, y, p) => S.add(new Prop(null, x, y, { w: 620, h: 440, shade: Shade.cloth, paint: (g, q) => Boxes.wrapped(g, q.look), ...p }));

// ---- what is in the box. Every lunchbox has its own places for the main dish and the sides.
const mainFit = (a, m) => Math.min(1.02, Math.min(m.w, m.h) / Math.max(a.w, a.h));
const boxFood = c => (g, p) => { const a = ART[c.serve.pack], q = Boxes.slots(p.look), m = q.main; if (p.food && a) { const k = p.food * mainFit(a, m); a.draw(g, m.x + (a.ax - a.w / 2) * k, m.y + (a.ay - a.h / 2) * k, k); } drawSides(g, p.sides, p.sideSlots || q.sides); };
// four rice balls in the main place; in a box with curved walls they move in until their corners are inside
const RICE_AT = [[-80, -14], [80, -14], [-80, 148], [80, 148]], riceFit = {};
function riceAt(look, i) {
  const key = look.shape + i; if (riceFit[key]) return riceFit[key]; const m = Boxes.slots(look).main, k = Math.min(m.w, m.h) / 292, q = { x: m.x + RICE_AT[i][0] * k, y: m.y + RICE_AT[i][1] * k, s: .56 * k };
  for (let n = 0; n < 12 && ![[-104, 8], [104, 8], [-60, -110], [60, -110]].every(([x, y]) => Boxes.on(look, q.x + x * q.s, q.y + y * q.s, 'inner')); n++) { q.x += (m.x - q.x) * .035; q.y += (m.y + 26 * k - q.y) * .05; q.s *= .985; } return riceFit[key] = q;
}
const underneath = (g, x, y, rx, ry) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(60,34,16,.42)'); q.addColorStop(.6, 'rgba(60,34,16,.24)'); q.addColorStop(1, 'rgba(60,34,16,0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
const boxOver = f => (g, p) => { for (let i = 0; i < p.n; i++) { const q = riceAt(p.look, i); underneath(g, q.x + 10 * q.s, q.y - 50 * q.s, 150 * q.s, 108 * q.s); onigiri(g, q.x, q.y, f, q.s); } drawSides(g, p.sides, p.sideSlots || Boxes.slots(p.look).sides); };

// ---- the stickers that the child has earned sit between the child's own decorations
const lidStick = k => ART[k] ? 104 / Math.max(ART[k].w, ART[k].h) : .4;
const lidOver = (g, p) => { const at = Boxes.spots(p.look); for (const [i, k] of (p.stuck || []).entries()) { if (!ART[k]) continue; const [x, y, r] = at[i % 8]; g.save(); g.translate(x, y); g.rotate(r); ART[k].draw(g, 0, 0, lidStick(k)); g.restore(); } };

// ---- the last choice on the shelf: a plain lid, dabs of paint and a brush
function paintTile(g, p) {
  const k = View.S * View.dpr * p.s; sprite(g, p, 'tile', k, [-326, -230, 326, 262], tilePaint); g.save(); g.translate(70, 34); g.rotate(-.78 + Math.sin((p.t || 0) * 2.2) * .07); sprite(g, p.brush || (p.brush = {}), 'brush', k, [-160, -52, 262, 62], brushPaint); g.restore();
}
function tilePaint(g) {
  g.save(); g.shadowColor = 'rgba(50,25,8,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 12; g.fillStyle = '#fff8e8'; g.beginPath(); g.roundRect(-286, -200, 572, 400, 82); g.fill(); g.restore();
  g.strokeStyle = '#d79a52'; g.lineWidth = 9; g.setLineDash([30, 24]); g.lineCap = 'round'; g.beginPath(); g.roundRect(-256, -170, 512, 340, 60); g.stroke(); g.setLineDash([]);
  [['#e0554a', -160, -74], ['#f3b63c', -34, -106], ['#7fb45c', 92, -88], ['#5b9fd0', -176, 58], ['#b48ad8', -62, 98]].forEach(([c, x, y], i) => { const q = g.createRadialGradient(x - 14, y - 16, 4, x, y, 52); q.addColorStop(0, rgba([...hex(c).map(v => Math.min(255, v + 60)), 1])); q.addColorStop(.5, c); q.addColorStop(1, c); g.fillStyle = q; g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, r = 46 + Math.sin(a * 3 + i * 2) * 5; k ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + r, y); } g.fill(); });
}
function brushPaint(g) {
  g.shadowColor = 'rgba(50,25,8,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 8; let q = g.createLinearGradient(0, -20, 0, 20); q.addColorStop(0, '#f0b26a'); q.addColorStop(1, '#a95f26'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(150, -26, 226, -7); g.quadraticCurveTo(238, 0, 226, 7); g.quadraticCurveTo(150, 26, 0, 17); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  q = g.createLinearGradient(0, -20, 0, 20); q.addColorStop(0, '#fbfbf8'); q.addColorStop(.5, '#b9bcc0'); q.addColorStop(1, '#83878d'); g.fillStyle = q; g.beginPath(); g.roundRect(-46, -20, 50, 40, 5); g.fill(); q = g.createLinearGradient(-130, 0, -46, 0); q.addColorStop(0, '#ea6f91'); q.addColorStop(.55, '#f08fa9'); q.addColorStop(.72, '#e8cfa6'); q.addColorStop(1, '#cfa873'); g.fillStyle = q; g.beginPath(); g.moveTo(-44, -20); g.quadraticCurveTo(-96, -34, -138, 2); g.quadraticCurveTo(-96, 30, -44, 20); g.closePath(); g.fill();
}

// ---- choosing: the child's own box comes first, then two or three from the shelf, and the brush. Gives the open box, or nothing when the child wants to decorate one.
// From then on the arrow leads back to the shelf, until the sides are chosen.
const otherBox = S => () => { if (S.firstBox !== undefined) Game.shelf = S.firstBox; Game.made = false; Game.after = null; Back.to(S.name); };
async function openBox(S, rumi, pal, after, more) {
  let look, from;
  if (Game.made && Game.box) { Game.made = false; look = Boxes.clean(Game.box); await Boxes.load(look); from = lidProp(S, 400, 1240, { z: 10, s: .5, look, over: null }); Sound.sfx('whoosh'); UI.back('box', otherBox(S)); S.say('box_own'); await S.to(from, { y: 610 }, .6, Ease.back); S.stars(400, 600, 16); S.react(pal, 'wow'); await S.wait(1.1); }
  else {
    const own = Game.box ? Boxes.clean(Game.box) : null, n = own ? 2 : 3, all = Boxes.presets, list = [...(own ? [{ look: own, own }] : [])]; Game.shelf ??= Math.random() * all.length | 0; for (let i = 0; i < n; i++) list.push({ look: { ...all[(Game.shelf + i) % all.length], cloth: Boxes.cloths[(Game.shelf + i) % Boxes.cloths.length] } }); list.push({ brush: true });
    await Promise.all([own && Boxes.load(own), ...list.filter(q => q.look && !q.own).map(q => Boxes.pic('thumb_' + q.look.shape))]);
    const tiles = list.map((q, i) => S.add(new Prop(null, 106 + i * 196, 1240, { z: 10, s: .29, w: 620, h: 440, pad: 6, pickOne: q, shade: () => q.look && !q.brush && Shade.box(q), paint: q.brush ? paintTile : q.own ? g => Boxes.thumb(g, q.own) : g => { const a = ART['thumb_' + q.look.shape]; if (a) a.draw(g, 0, 0); } })));
    tiles.forEach((q, i) => S.wait(i * .12).then(() => { Sound.sfx('pop', { rate: 1 + i * .1 }); S.to(q, { y: 610 }, .55, Ease.back); })); await S.wait(.7); S.ask(S.again ? 'back_box' : 'box'); S.line = 'box'; let k = 0; const hint = { mid: () => tiles[(S.t / 1.8 | 0) % tiles.length].mid() }, beat = S.every(1.1, () => tiles[k++ % tiles.length].squish(1.6)), got = await S.tapOn(tiles, { hint }); beat.stop();
    Sound.sfx('choose'); S.stars(got.x, got.y, 12); got.squish(3); for (const q of tiles) if (q !== got) leave(S, q, 0, 640);
    UI.back('box', otherBox(S)); if (got.pickOne.brush) { S.react(pal, 'wow'); Game.after = after; Game.made = true; await S.wait(.7); return null; }
    S.firstBox = Game.shelf; Game.shelf = (Game.shelf + n) % all.length; look = got.pickOne.look; S.react(pal, 'happy'); await Boxes.load(look); from = lidProp(S, got.x, got.y, { z: 10, s: got.s, look, over: null }); S.drop(got);
  }
  Game.look = look; S.layer(from, 12); await S.to(from, { x: 400, y: 610, s: BOX_K }, .55, Ease.back); const box = boxProp(S, 400, 610, { z: 9, s: BOX_K, look, ...more }); Sound.sfx('snap', { rate: 1.2 }); await leave(S, from, 0, -760, .5); return box;
}
// where something goes in the open box, for sliding it there
const inBox = (box, q) => ({ x: box.x + q.x * box.s, y: box.y + q.y * box.s });

// ---- the lid goes on, and the cloth goes round it
async function closeBox(S, box, rumi, pal, line) {
  const k = box.s, lid = lidProp(S, 400, View.T - 260, { z: 40, s: k, look: box.look, stuck: Game.stickers.slice(-8) }), wrap = Boxes.pic('wrap_' + box.look.cloth); await S.to(lid, { y: 300, r: -.08 }, .6, Ease.back); lid.home = { x: 400, y: 300, s: k, r: -.08, z: 40 };
  S.ask('close'); await S.dragTo([lid], { to: { x: box.x, y: box.y, rx: 170, ry: 104 } }); S.line = null; await S.to(lid, { x: box.x, y: box.y, r: 0, s: k }, .22, Ease.in); Sound.sfx('snap'); lid.squish(3); S.stars(box.x, box.y, 18); S.react(pal, 'happy'); S.react(rumi, 'happy', { quiet: true }); await S.wait(.8); await wrap;
  const w = wrapProp(S, box.x, box.y, { z: 41, s: k * .7, a: 0, look: box.look }); Sound.sfx('whoosh'); S.to(w, { a: 1 }, .16); await S.to(w, { s: k }, .4, Ease.back); S.drop(lid); box.a = 0; Sound.sfx('spread', { vol: .7 }); w.squish(3); S.stars(box.x, box.y - 60, 10); await S.say(line); return w;
}

// what goes into the box waits to the left of it, clear of the edge of the screen
const besideBox = () => View.wide ? 60 : 104;
// ---- soup travels in a flask, so that it stays warm
async function fillFlask(S, soup, X, pal) {
  const f = S.prop('flask_open', X - 10, 1240, { z: 14, s: .62 }), c = hex(soup); await enter(S, f, X - 10, 730, .6); const l = S.prop('ladle', 470, 1200, { z: 34, s: .8, r: 0 }); await enter(S, l, 470, 500, .55); S.ask('flask');
  await S.dragTo([l], { to: { x: X, y: 452, rx: 104, ry: 96 } }); S.line = null; S.layer(l, 34); await S.to(l, { x: X + 40, y: 420, r: -.7, s: .8 }, .3); const w = waterStream(S, X - 8, 426, 120, 33, { c, thick: true, wide: 13 }); Sound.sfx('pour'); flow(S, w, true); for (let i = 0; i < 8; i++) S.wait(.2 + i * .12).then(() => S.steam(X, 480, 26, .6)); await S.wait(1.1); await flow(S, w, false); S.drop(w); S.to(l, { x: X + 260, y: 140, a: 0 }, .4).then(() => S.drop(l)); f.squish(2); S.react(pal, 'purr', { vol: .6 }); await S.wait(.3);
  S.ask('flask_lid'); let shut = false; await S.stroke({ way: 'circle', zone: { x: X, y: 500, rx: View.wide ? 130 : 110, ry: 120 }, need: 950, sound: 'rub', gap: 150, on: p => { if (!shut) { shut = true; f.pic = 'flask_shut'; Sound.sfx('pop'); } f.r = Math.sin(p * 26) * .035; } }); f.pic = 'flask_shut'; f.r = 0; Sound.sfx('snap'); f.squish(3); S.stars(X, 600, 10); S.react(pal, 'happy', { vol: .7 }); await S.wait(.6); return f;
}

// ================================================================ packing the rice balls
SCENES.pack = { bg: 'bg_kitchen', music: ['spring', 'cl_soldiers'], voice: ['box', 'back_box', 'pack', 'one', 'two', 'three', 'four', 'close', 'packed', 'lovely'], async run(S) {
  const f = Game.filling, rumi = S.actor('rumi', 0, 0, .74, { z: 1, counter: true }), pal = S.actor(Game.friend, 0, 0, .74, { z: 1, counter: true }); sides(S, rumi, pal);
  const box = await openBox(S, rumi, pal, 'pack', { n: 0, over: boxOver(f) }); if (!box) return 'boxes';
  // four rice balls in a little pile, and one slides into each place
  const X = besideBox(), pile = [[-46, 118], [46, 118], [0, 34], [0, 126]].map(([x, y], i) => S.add(new Prop(null, X + x * (View.wide ? 1 : .84), 1240 + y, { z: 14 + i * .1, w: 210, h: 190, s: View.wide ? .47 : .43, up: 620 + y, paint(g) { onigiri(g, 0, 95, f, 1); } }))); const count = ['one', 'two', 'three', 'four'];
  pile.forEach((p, i) => { p.up -= 45; S.wait(i * .08).then(() => enter(S, p, p.x, p.up, .55)); }); await S.wait(.9); S.ask('pack'); const todo = [...pile].reverse();
  while (todo.length) {
    const i = box.n, q = riceAt(box.look, i), to = inBox(box, { x: q.x, y: q.y - 95 * q.s }), p = await S.dragTo(todo, { hint: todo[0], to: { ...to, rx: 92, ry: 80 } }); todo.splice(todo.indexOf(p), 1); S.say(count[i]); await S.to(p, { ...to, s: q.s * box.s, r: 0 }, .2, Ease.out); S.drop(p); box.n++; Sound.sfx('plop', { rate: 1 + i * .06 }); box.squish(2); S.stars(to.x, to.y, 6); if (todo.length) { S.react(pick([rumi, pal]), pick(['happy', 'giggle']), { vol: .55 }); S.line = 'pack'; }
  }
  await S.wait(.5); await chooseSides(S, box, { rumi, pal, country: 'Japan', slots: Boxes.slots(box.look).sides, back: otherBox(S) }); await S.wait(.3); await closeBox(S, box, rumi, pal, 'packed'); return 'share';
} };

// ================================================================ packing any other dish
SCENES.lunch = { get bg() { return Dishes.card.kitchen; }, get counter() { return Dishes.card.counter; }, music: ['spring', 'cl_soldiers'], voice: ['box', 'back_box', 'pack_dish', 'flask', 'flask_lid', 'close', 'packed_dish'], async run(S) {
  const card = Dishes.card, soup = SOUP[card.id], rumi = S.actor('rumi', 0, 0, .74, { z: 1, counter: true }), pal = S.actor(Game.friend, 0, 0, .74, { z: 1, counter: true }); sides(S, rumi, pal);
  const box = await openBox(S, rumi, pal, 'lunch', { food: 0, over: boxFood(card) }); if (!box) return 'boxes';
  const X = besideBox(), q = Boxes.slots(box.look), flask = soup ? await fillFlask(S, soup, X, pal) : null;
  if (!soup) {
    const a = ART[card.serve.pack], s = Math.min(.72, (View.wide ? 210 : 170) / Math.max(a.w, a.h)), p = S.prop(null, X, 1240, { z: 14, s, w: a.w, h: a.h, paint: g => a.draw(g, a.ax - a.w / 2, a.ay - a.h / 2) }), to = inBox(box, q.main); await enter(S, p, X, 620, .6); S.ask('pack_dish');
    await S.dragTo([p], { to: { ...to, rx: Math.max(100, q.main.w * box.s * .56), ry: Math.max(90, q.main.h * box.s * .56) } }); S.line = null; S.say(pick(['lovely', 'brilliant', 'thats_it'])); await S.to(p, { ...to, s: mainFit(a, q.main) * box.s, r: 0 }, .22, Ease.out); S.drop(p); box.food = 1; Sound.sfx('plop'); box.squish(2.4); S.stars(to.x, to.y, 10); S.react(pal, 'happy', { vol: .6 }); await S.wait(.7);
  }
  if (flask) await S.to(flask, { y: 1240 }, .45, Ease.in); // the flask makes room for the choices
  await chooseSides(S, box, { rumi, pal, country: card.country, slots: q.sides, big: soup && q.main, back: otherBox(S) });
  if (flask) S.to(flask, { y: 730 }, .5, Ease.back);
  await S.wait(.3); await closeBox(S, box, rumi, pal, 'packed_dish'); return 'table';
} };

// The onigiri round: choose a friend, gather the food, cook it, pack it and eat it together.
const Game = { friend: 'plum', filling: 'salmon', box: null, look: null, stickers: [], dish: 'onigiri', cooked: {}, page: 0 };
const FILLING = { plum: 'salmon', pickle: 'tuna', toast: 'mentaiko' }, CATS = ['plum', 'pickle', 'toast'], ALL = ['plum', 'rumi', 'pickle', 'toast'];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---- a finished rice ball, whole or with bites taken out of it
const oniCache = {};
function oniPicture(f, bites, nori = 1) {
  const key = f + bites + nori + Garnish.faceKey(); if (oniCache[key]) return oniCache[key];
  const c = canvas(600, 600), g = c.getContext('2d'); g.scale(2, 2); ART.rb3.draw(g, 150, 260); if (f) ART['top_' + f].draw(g, 150, 46, .82);
  if (nori) { g.save(); g.beginPath(); g.moveTo(102, 148); g.lineTo(198, 148); g.lineTo(200, 266); g.lineTo(100, 266); g.clip(); ART.nori_sheet.draw(g, 150, 268, .92, .72); g.restore(); }
  if (nori) { g.save(); g.translate(150, 260); Garnish.face(g, bites); g.restore(); }
  const cut = [[[150, 26, 30], [118, 40, 24], [182, 40, 24], [150, 52, 30]], [[188, 92, 34], [160, 86, 30], [212, 122, 30], [130, 78, 22], [204, 62, 30]], [[104, 62, 44], [70, 100, 24], [96, 118, 34], [126, 116, 34], [160, 128, 32], [78, 160, 34], [110, 158, 32]]];
  if (bites) {
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < bites; i++) for (const [x, y, r] of cut[i]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-atop'; if (f && bites < 3) { ART['top_' + f].draw(g, bites === 1 ? 150 : 138, bites === 1 ? 88 : 122, .74); }                    // the filling hidden inside
    g.strokeStyle = 'rgba(150,112,60,.35)'; g.lineWidth = 5; for (const [x, y, r] of cut[bites - 1]) { g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.stroke(); }
  }
  return oniCache[key] = c;
}
const onigiri = (g, x, y, f, s, bites = 0) => g.drawImage(oniPicture(f, bites), x - 150 * s, y - 260 * s, 300 * s, 300 * s);

// ---- the row of little pictures that shows how far the cooking has got
class Strip {
  // the steps of a recipe, one after another; or, as a list, things that are ticked off in any order
  constructor(pics, list = false) { this.pics = pics; this.at = 0; this.pop = 0; this.list = list; this.got = new Set(); }
  next(i) { this.at = i; this.pop = 1; }
  tick(i) { this.got.add(i); if (this.at === i) this.at = -1; }
  draw(g) {
    // it stands between the buttons; when the arrow beside the house needs its place, it moves to the right, and on a very narrow screen it goes below them
    const n = this.pics.length, u = View.S, small = View.h <= 520, house = 108, arrow = UI.onBack ? small ? 178 : 218 : house, low = arrow > house && (View.w - arrow - house) / n < 30, from = View.L + (low ? 14 : arrow) / u + 8, to = View.R - (low ? house - 4 : house) / u - 8, d = Math.min(62, (to - from) / n), x0 = clamp(400 - d * n / 2, from, Math.max(from, to - d * n)), y = View.T + (low ? (small ? 90 : 108) / u + d * .5 : Math.min(50, d * .5 + 16)); this.pop = Math.max(0, this.pop - beat * 1.8);
    keep(g, this, [this.at, this.pop, this.got.size, this.pics.every(p => ART[p]), x0, y].join(), [x0 - 16, y - d * .7 - 8, x0 + d * n + 16, y + d * .7 + 12], q => this.paint(q, n, d, x0, y));
  }
  paint(g, n, d, x0, y) {
    g.save(); g.fillStyle = 'rgba(255,250,238,.88)'; g.strokeStyle = 'rgba(150,100,50,.4)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x0 - 9, y - d * .5 - 5, d * n + 18, d + 10, d * .55); g.fill(); g.stroke();
    this.pics.forEach((p, i) => {
      const x = x0 + d * (i + .5), now = i === this.at, a = ART[p]; if (!a) return; if (now) { g.fillStyle = '#ffd35c'; g.beginPath(); g.arc(x, y, d * (.47 + this.pop * .16), 0, TAU); g.fill(); }
      const s = d * (this.list ? .78 : .7) / Math.max(a.w, a.h) * (now ? 1.08 + this.pop * .3 : 1), done = this.list ? this.got.has(i) : i < this.at; g.globalAlpha = this.list ? done ? .55 : 1 : i > this.at ? .5 : 1; a.draw(g, x + (a.ax - a.w / 2) * s, y + (a.ay - a.h / 2) * s, s); g.globalAlpha = 1; if (done) star(g, x + d * .28, y + d * .28, d / 190);
    }); g.restore();
  }
}

// ---- things painted by code: running water, water in a bowl, clock hands, flames
const mixC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgba = c => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`;
const CLEAR = [170, 215, 232, .34], CLOUDY = [247, 245, 238, .93];
function waterStream(S, x, y, len, z, o = {}) {
  return S.add(new Prop(null, x, y, { z, w: 1, h: 1, on: 0, fall: 0, c: [165, 212, 238], ...o, paint(g, p) {
    if (p.on < .02) return; const w = (p.wide || 16) * p.on, H = len * p.fall, c = p.c, thick = p.thick, q = g.createLinearGradient(-w, 0, w, 0); if (thick) { q.addColorStop(0, rgba([...c, .96])); q.addColorStop(.34, rgba([...mixC(c, [255, 255, 255], .3), .96])); q.addColorStop(1, rgba([...c.map(v => v * .78), .96])); } else { q.addColorStop(0, rgba([...c, .55])); q.addColorStop(.36, 'rgba(240,251,255,.92)'); q.addColorStop(1, rgba([...c.map(v => v * .82), .62])); } g.fillStyle = q;
    g.beginPath(); g.moveTo(-w * .8, 0); for (let i = 1; i <= 8; i++) g.lineTo(-w * (.8 + .14 * Math.sin(i * 1.7 - p.t * 15)), H * i / 8); if (p.lip) g.ellipse(0, H, w * .84, w * .42, 0, Math.PI, 0, true); for (let i = p.lip ? 7 : 8; i >= (p.lip ? 1 : 0); i--) g.lineTo(w * (.8 + .14 * Math.sin(i * 1.9 - p.t * 14 + 2)), H * i / 8); if (p.lip) g.ellipse(0, 0, w * .8, w * .62, 0, 0, Math.PI, true); g.fill();      // lip: it comes over an edge, so both its ends are round
    g.fillStyle = thick ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const k = (p.t * 1.8 + i / 5) % 1; g.beginPath(); g.ellipse(Math.sin(i * 9.1) * w * .42, H * k, Math.min(2.6, w * .17), 15, 0, 0, TAU); g.fill(); }
    if (p.fall > .95) { g.strokeStyle = thick ? rgba([...mixC(c, [255, 255, 255], .45), .75]) : 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = (p.t * 1.7 + i / 3) % 1; g.globalAlpha = p.on * (1 - k); g.beginPath(); g.ellipse(0, H, 14 + k * 46, 5 + k * 17, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
  } }));
}
const flow = async (S, w, on) => { if (on) { S.to(w, { on: 1 }, .15); await S.to(w, { fall: 1 }, .28, Ease.in); } else await S.to(w, { on: 0 }, .22).then(() => { w.fall = 0; }); };
// the inside of the washing bowl: rice, then water that is cloudy or clear
function bowlInside(g, p) {
  g.save(); g.beginPath(); g.ellipse(0, 3, 252, 129, 0, 0, TAU); g.clip();
  if (p.rice) { g.save(); g.translate(0, 26); g.scale(1, .535); g.rotate(p.spin); g.scale(1, 1 / .535); ART.rice_raw.draw(g, 0, 0, 1.02 * p.swell, 1.02 * p.swell); g.restore(); }
  if (p.level > .02) {
    const c = mixC(CLEAR, CLOUDY, p.cloud), k = .72 + .28 * p.level; g.globalAlpha *= Math.min(1, p.level * 1.6); g.fillStyle = rgba(c); g.beginPath(); g.ellipse(0, 3 + (1 - p.level) * 22, 252 * k, 129 * k, 0, 0, TAU); g.fill();
    g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = p.spin * 1.35 + i * TAU / 6, r = .34 + (i % 3) * .2; g.strokeStyle = `rgba(255,255,255,${(.28 + p.speed * .5) * (.5 + p.cloud * .5)})`; g.lineWidth = 7 - (i % 3) * 1.6; g.beginPath(); g.ellipse(0, 6, 238 * r, 118 * r, 0, a, a + .9 + p.speed * .7); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.beginPath(); g.ellipse(-30, -6, 190, 92, 0, Math.PI * 1.06, Math.PI * 1.42); g.stroke();
  }
  g.restore();
}
function clockHands(g, p) {                                              // the minute hand really does turn as far as the time that passes
  const hand = (a, len, w, c) => { g.save(); g.rotate(a); g.strokeStyle = 'rgba(60,30,10,.25)'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, 5); g.lineTo(3, -len + 5); g.stroke(); g.strokeStyle = c; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -len); g.stroke(); g.restore(); };
  hand((p.min / 720) * TAU, 58, 11, '#5a3420'); hand((p.min / 60) * TAU, 88, 7.5, '#d9554a'); g.fillStyle = '#5a3420'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
}
async function passTime(S, clock, minutes, sec) { const tick = S.every(CLOCK.tick, () => Sound.sfx('tick', { vary: 0, vol: CLOCK.soft })); clock.wobble(.3); await S.to(clock, { min: clock.min + minutes }, sec, Ease.soft); tick.stop(); Sound.sfx('ding', { vary: 0 }); clock.wobble(.8); S.stars(clock.x, clock.y - 40, 8); }
const makeClock = (S, x, y, s, z = 24) => S.prop('clock', x, y, { s, z, min: 9 * 60, over: clockHands });

// ---- the paws of the friend who is helping, seen close up from the front of the picture
const mitts = (S, id, z = 32) => [-1, 1].map(m => S.prop(id + '_mitt', 400 + m * 140, 1240, { z, s: .86, r: m * -.14, m, wet: 0, over(g, p) { if (p.wet > .02) { g.fillStyle = `rgba(255,255,255,${p.wet * .75})`; for (const [x, y, r] of [[-52, -44, 5], [-14, -66, 6], [30, -58, 5], [58, -30, 4.5], [-34, 6, 4.5], [18, 14, 5.5], [44, 20, 3.6]]) { g.beginPath(); g.ellipse(x, y, r * .8, r * (1.1 + .25 * Math.sin(p.t * 3 + x)), 0, 0, TAU); g.fill(); } } } }));
// an arm that reaches over the worktop: the forearm is repeated so that it is long enough
const longArm = (S, id, x, y, r, s, z) => S.prop(id + '_mitt', x, y, { z, s, r, paint(g, p) { const m = ART[id + '_mitt'], k = m.img.height / m.h; for (let i = 4; i >= 1; i--) g.drawImage(m.img, 0, 292 * k, m.w * k, 170 * k, -130, 182 + i * 158, m.w, 170); Picture.prototype.draw.call(m, g, 0, 0); }, draw(g) { g.save(); g.beginPath(); g.rect(View.L - 50, 449, View.vw + 100, 900); g.clip(); Prop.prototype.draw.call(this, g); g.restore(); } });
const enter = (S, o, x, y, sec = .6) => S.to(o, { x, y }, sec, Ease.back);
const leave = async (S, list, dx = 0, dy = 640, sec = .5) => { list = [].concat(list); await Promise.all(list.map(o => S.to(o, { x: o.x + dx, y: o.y + dy }, sec, Ease.in))); S.drop(list); };

// a friend who stands beside the action: at the edge on a wide screen, closer in on a tall one
const sides = (S, left, right, o = {}) => { for (const a of [left, right]) if (a) a.noTail = true; S.place = () => { const w = View.wide; if (left) left.pose(w ? { x: Math.max(View.L + 120, -70), y: 640, s: .74 } : { x: 112, y: 594, s: .62 }); if (right) right.pose(w ? { x: Math.min(View.R - 120, 870), y: 640, s: .74 } : { x: 688, y: 594, s: .62 }); if (o.more) o.more(w); }; S.place(); };

const SCENES = {};

// ================================================================ opening picture
SCENES.title = { bg: 'bg_garden', music: 'morning', async run(S) {
  Game.chosen = false; Friends.load(FRIENDS);
  const cast = ALL.map((id, i) => S.actor(id, 0, 610, .62, { z: i === 1 || i === 2 ? 3 : 2 })); S.place = () => { const d = View.wide ? 236 : 196; cast.forEach((a, i) => a.pose({ x: 400 + (i - 1.5) * d, y: View.wide ? 612 : 640, s: View.wide ? .64 : .56 })); }; S.place(); cast.forEach(a => a.setRest({ armL: .14, armR: .14, mood: 'calm' }));
  UI.show('play'); let n = 0; S.every(3.4, () => { const a = cast[n++ % 4]; a.act(pick(['wave', 'cheer', 'wave', 'giggle'])); });
  await new Promise(ok => { UI.onPlay = ok; }); UI.hide('play'); Sound.sfx('choose'); cast.forEach((a, i) => S.wait(i * .12).then(() => S.react(a, 'happy', { quiet: i > 1 }))); await S.wait(.9); return 'meet';
} };

// ================================================================ who shall we cook for?
// All eight friends wait at the garden fence, four behind it and four in front. The one that the child taps comes forward and dreams of three dishes.
const AT_FENCE = [['pickle', 'radish', 'boba', 'toast'], ['plum', 'pip', 'bramble', 'sesame']];
async function chooseFriend(S) {
  const rows = AT_FENCE.map((ids, r) => ids.map(id => S.actor(id, 0, 0, .54, { z: r ? 3 : 1, counter: !r, noShadow: !r }))), all = rows.flat(), line = S.again ? 'back_friend' : Game.met ? 'all_here' : 'welcome'; Game.met = true;
  S.place = () => { const w = View.wide, d = w ? Math.min(264, (View.vw - 240) / 3.5) : 176; rows.forEach((l, r) => l.forEach((a, i) => a.pose({ x: 400 + (i - 1.5) * d + (r ? d : -d) / 4, y: r ? w ? 750 : Math.min(View.b, 800) : w ? 590 : 580, s: w ? r ? .53 : .55 : .5 }))); }; S.place();
  let open = true, n = 0; S.wait(.2).then(() => S.say(line)).then(() => { if (open) S.ask('choose'); }); all.forEach((a, i) => S.wait(.35 + (i * 3 % 8) * .32).then(() => { if (open) S.react(a, 'hello', { vol: .45, quiet: i % 2 > 0 }); }));
  const beat = S.every(2.6, () => { const a = all[n++ * 3 % 8]; if (S.t > 4 && !a.gest) a.hop(26); }), a = await S.tapOn(all, { hint: { mid: () => all[(S.t / 1.5 | 0) * 3 % 8].mid() } }); open = false; beat.stop();
  Game.friend = a.id; Game.filling = FILLING[a.id]; S.line = null; UI.back('friend', Back.friends); Sound.sfx('choose'); S.stars(a.x, a.y - 420 * a.k, 14); S.hearts(a.x, a.y - 600 * a.k, 5); S.react(a, 'happy', { sure: true }); const others = all.filter(b => b !== a); for (const b of others) b.act('clap', { sec: 1.4 }); const said = S.say('hungry_' + a.id); await S.wait(.85);
  // the others make room: they duck behind the fence, or hop away over the lawn
  S.place = null; const gone = Promise.all(others.map(b => { b.idles = false; if (b.counter) { b.noPaws = true; return S.to(b, { y: b.y + 340 }, .8, Ease.in); } const hop = S.every(.3, () => b.hop(30)); return S.to(b, { x: b.x + (b.x < 400 ? -1 : 1) * 900 }, 1.7, Ease.in).then(() => hop.stop()); })).then(() => { S.drop(others); Friends.join(a.id); });
  const p = dreamer(); if (a.counter) { a.noPaws = true; a.act('cheer', { plain: true }); await S.to(a, { y: 440 }, .22, Ease.out); a.counter = false; S.layer(a, 4); Sound.sfx('hop', { vol: .6 }); await S.arc(a, p.x, p.y, .6, 130, { s: p.s }); a.noPaws = a.noShadow = false; a.squashV = -3; } else { S.layer(a, 4); Sound.sfx('hop', { vol: .6 }); a.hop(90); await S.to(a, p, .55); }
  await gone; return { a, said };
}
const dreamer = () => View.wide ? { x: 400, y: 744, s: .62 } : { x: 400, y: Math.min(View.b, 806), s: .72 };                    // where the friend who was chosen stands
SCENES.meet = { bg: 'bg_garden', music: 'morning', async run(S) {
  const back = Game.chosen; Game.chosen = false; Game.after = null; Game.made = false; if (Game.box) Boxes.load(Game.box); else Boxes.pic('thumb_' + Boxes.presets[0].shape); await stickerBook; S.prop('garden_fence', 400, 450, { z: .5, shade: 0 });
  const { a, said } = back ? { a: S.actor(Game.friend, 400, 744, .62, { z: 4 }) } : await chooseFriend(S); UI.back('friend', Back.friends);
  // three dreams, and beside them the picture menu with every dish and the table for decorating a lunchbox
  // whoever comes back from the menu, the pantry or the decorating table finds the same three dreams again
  const dreamt = back && Game.dreamt && Game.dreamt.id === a.id ? Game.dreamt : Game.dreamt = { id: a.id, list: Friends.dreams(a.id) }, dreams = dreamt.list.map((dish, i) => S.add(new Prop(null, 0, 0, { z: 8, s: 0, w: 210, h: 164, bob: 5, dish, paint(g) { dreamBubble(g, dish, Game.filling, i); } })));
  const book = S.add(new Prop(null, 0, 0, { z: 9, s: 0, w: 170, h: 124, paint: bookPaint })), bento = S.add(new Prop(null, 0, 0, { z: 9, s: 0, w: 190, h: 136, paint: bentoPaint }));
  S.place = () => { const w = View.wide; a.pose(dreamer()); dreams.forEach((q, i) => { q.x = 400 + (i - 1) * (w ? 308 : 264); q.y = w ? i === 1 ? 116 : 200 : Math.max(View.T + 190, 20) + (i === 1 ? -40 : 30); }); book.x = w ? View.r - 92 : 690; bento.x = w ? View.l + 96 : 112; book.y = bento.y = w ? 676 : Math.min(View.b - 64, 806); }; S.place();
  a.setRest({ mood: 'calm', lookY: -1 }); dreams.forEach((q, i) => S.wait(i * .22).then(() => { Sound.sfx('pop', { rate: 1 + i * .12 }); S.to(q, { s: View.wide ? 1.3 : 1.14 }, .5, Ease.back); })); for (const q of [book, bento]) S.wait(.7).then(() => S.to(q, { s: 1 }, .45, Ease.back));
  let open = true, n = 0; Promise.resolve(said).then(() => { if (open) { S.ask(S.again ? 'back_dish' : 'dreams'); S.line = 'dreams'; } });
  // once, when the child looks and waits, the narrator tells what the arrow is for
  const tip = S.every(.5, () => { if (Game.tipped || !open) return tip.stop(); if (S.line && S.idle > 6 && !Sound.speaking) { Game.tipped = true; S.idle = 0; UI.look(); S.say('back_tip'); } }); const beat = S.every(2.8, () => dreams[n++ % 3].wobble(.6)), got = await S.tapOn([...dreams, book, bento], { hint: { mid: () => dreams[(S.t / 1.6 | 0) % 3].mid() } }); open = false; beat.stop(); Sound.sfx('choose'); S.stars(got.x, got.y, 14); S.line = null;
  UI.back('dream', Back.dreams); if (got === book || got === bento) { got.squish(3); a.act('clap'); Game.chosen = got === bento; await S.wait(.5); return got === book ? 'menu' : 'boxes'; }
  Game.via = 'meet'; Game.dish = got.dish; const rice = got.dish === 'onigiri', loading = rice ? null : withDish(got.dish); if (loading) loading.catch(() => {}); S.react(a, 'happy'); S.hearts(a.x, a.y - 600 * a.k, 5); for (const q of dreams) if (q !== got) S.to(q, { s: 0 }, .35, Ease.in); S.to(got, { s: got.s * 1.18 }, .5, Ease.back);
  if (rice) await S.say(a.id); else { await S.wait(.4); await loading; } S.react(a, 'purr'); await S.say(rice ? 'onigiri' : got.dish + ':intro'); return rice ? 'gather' : 'find';
} };
// a dream: small bubbles lead from it to the friend below, who stands in the middle (i is 0 for the left one, 1 and 2)
function dreamBubble(g, dish, f, i) {
  const m = 1 - i; g.save(); g.shadowColor = 'rgba(90,60,30,.28)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = 'rgba(255,253,247,.96)'; g.beginPath(); g.ellipse(0, 0, 104, 80, 0, 0, TAU); for (const [x, y, r] of m ? [[74, 78, 13], [100, 102, 9], [118, 122, 5.5]] : [[0, 97, 13], [4, 121, 9], [0, 140, 5.5]]) { g.moveTo((m || 1) * x + r, y); g.ellipse((m || 1) * x, y, r, r * .85, 0, 0, TAU); } g.fill(); g.restore(); g.strokeStyle = ['#b48ad8', '#5fa7c4', '#dba33c'][i]; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 97, 73, 0, 0, TAU); g.stroke();
  const a = ART['sticker_' + dish]; if (dish === 'onigiri' || !a) onigiri(g, 0, 50, f, .42); else a.draw(g, 0, 0, Math.min(166 / a.w, 122 / a.h)); if (dish === 'onigiri' ? f === 'mentaiko' : (dishInfo(dish) || {}).spicy === true) ART.fx_flame.draw(g, 74, 44, .36);
}
// the way to the decorating table: the child's own lunchbox, or a plain one, with a paintbrush
function bentoPaint(g, p) {
  const look = Game.box || Boxes.presets[0], ready = ART['bx_' + look.shape + '_shade']; g.save(); g.scale(.28, .28); if (Game.box && ready) Boxes.thumb(g, look); else { const a = ART['thumb_' + look.shape]; if (a) a.draw(g, 0, 0); } g.restore();
  g.save(); g.translate(34, 26); g.rotate(-.7 + Math.sin(p.t * 2.2) * .08); g.scale(.44, .44); brushPaint(g); g.restore();
}
// the picture menu, as an open book
function bookPaint(g) {
  g.save(); g.shadowColor = 'rgba(60,30,10,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.fillStyle = '#b2532f'; g.beginPath(); g.roundRect(-86, -56, 172, 116, 14); g.fill(); g.restore(); for (const m of [-1, 1]) { const q = g.createLinearGradient(0, 0, m * 78, 0); q.addColorStop(0, '#e9d6ae'); q.addColorStop(.25, '#fff8e6'); q.addColorStop(1, '#fff3d6'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -44); g.quadraticCurveTo(m * 34, -58, m * 78, -48); g.lineTo(m * 78, 46); g.quadraticCurveTo(m * 34, 38, 0, 52); g.closePath(); g.fill(); }
  g.strokeStyle = 'rgba(150,100,50,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 52); g.stroke(); for (const [n, x, y] of [['ramen', -40, -20], ['pizza', -40, 22], ['scones', 40, -22], ['hamburger', 40, 22]]) { const a = ART['sticker_' + n]; if (a) a.draw(g, x, y, Math.min(60 / a.w, 42 / a.h)); }
}

// ================================================================ cooking
SCENES.cook = { bg: 'bg_kitchen', music: 'asia_japan', voice: ['wash_tap', 'wash_rub', 'wash_rinse', 'wash_done', 'rinse', 'rinse_1', 'rinse_2'], async run(S) {
  const f = Game.filling, rumi = S.actor('rumi', 0, 0, .74, { z: 1, counter: true }), pal = S.actor(Game.friend, 0, 0, .74, { z: 1, counter: true }); sides(S, rumi, pal);
  S.strip = new Strip(['soap', 'wash_bowl', 'clock', 'pot', 'salt_jar', 'bowl_' + f, 'rb3', 'scissors_shut', 'nori_sheet']); const K = { S, f, rumi, pal, friend: Game.friend, told: Game.told = Game.told || {} };
  const steps = [washHands, washRice, soakRice, cookRice, wetAndSalt, fillRice, pressRice, cutNori, wrapRice]; Sound.ready(SCENES.cook.voice);
  for (let i = Game.from || 0; i < steps.length; i++) { S.strip.next(i); Game.step = steps[i].name; await steps[i](K); await Garnish.rice(K, steps[i].name); await Surprises.rice(K, steps[i].name, steps[i + 1]); } Game.from = 0; Game.step = ''; return 'pack';
} };

async function washHands(K) {
  const { S, rumi, pal, friend } = K, sink = S.prop('sink', 400, 1240, { z: 10, s: .95 }), tap = S.prop('tap', 400, 880, { z: 12 }), handle = S.prop('tap_handle', 534, 944, { z: 13, s: 1.45, r: .1, pad: 26 }), soap = S.prop('soap', 118, 1160, { z: 11, s: 1 }), water = waterStream(S, 400, 318, 330, 14);
  Object.assign(K, { sink, tap, handle, water }); enter(S, sink, 400, 658); enter(S, tap, 400, 312, .7); enter(S, handle, 534, 374, .7); enter(S, soap, 112, 640, .8); await S.wait(.3);
  rumi.act('point', { dir: 1 }); S.ask('wash_tap'); await S.tapOn(handle, { hint: handle });
  Sound.sfx('handle'); S.to(handle, { r: -.75 }, .3, Ease.back); Sound.loop('water_loop', true, .7); flow(S, water, true); S.react(pal, 'wow', { vol: .7 }); await S.wait(.45);
  const [l, r] = mitts(S, friend, 16); l.y = r.y = 1200; S.to(l, { x: 300, y: 640, r: .32 }, .6, Ease.out); S.to(r, { x: 500, y: 640, r: -.32 }, .6, Ease.out); await S.wait(.5); Sound.sfx('splash'); Sound.sfx('bubble');
  S.arc(soap, 300, 470, .45, 60, { r: .5 }).then(() => { soap.squish(4); Sound.sfx('squish', { rate: 1.3, vol: .6 }); for (let i = 0; i < 6; i++) S.puff('fx_bubble', 300 + rand(-20, 60), 540, { vy: rand(20, 90), vx: rand(-40, 60), life: 1, s: .3, s1: .6, z: 34 }); S.arc(soap, 112, 640, .5, 40, { r: 0 }); });
  // rubbing: the paws slide against each other and the bubbles grow
  const suds = []; for (let i = 0; i < 46; i++) suds.push({ m: i % 2 ? l : r, x: rand(-88, 88), y: rand(-84, 96), s: rand(.22, .62), at: i / 46 * .9, k: 0 });
  const foam = S.add(new Prop(null, 0, 0, { z: 18, w: 1, h: 1, p: 0, wash: 0, paint(g, q) { for (const b of suds) { b.k += ((q.p > b.at ? 1 : 0) * (1 - q.wash) - b.k) * .16; if (b.k > .02) ART.fx_bubble.draw(g, b.m.x + b.x * .86, b.m.y + b.y * .86 + q.wash * 70, b.s * b.k * (1 + Math.sin(q.t * 3 + b.x) * .06)); } } }));
  let ph = 0, face = 0; S.ask('wash_rub');
  await S.stroke({ way: 'any', zone: { x: 400, y: 620, rx: 170, ry: 100 }, need: 2300, sound: 'rub', gap: 230, on: (p, d, x, y) => { foam.p = p; ph += d * .016; l.x = 336 + Math.sin(ph) * 30; r.x = 464 + Math.sin(ph) * 30; l.y = 636 + Math.cos(ph) * 26; r.y = 636 - Math.cos(ph) * 26; if (Math.random() < .3) S.puff('fx_bubble', x + rand(-50, 50), y + rand(-40, 20), { vx: rand(-50, 50), vy: rand(-130, -50), life: rand(.8, 1.5), s: rand(.2, .5), z: 40 }); if (p > .5 && !face) { face = 1; S.react(pal, 'giggle', { vol: .7 }); } } });
  Sound.sfx('splash'); S.say('wash_rinse'); S.to(foam, { wash: 1 }, 1.5); for (let i = 0; i < 9; i++) S.wait(i * .13).then(() => S.puff('fx_bubble', rand(300, 500), rand(560, 700), { vy: rand(60, 170), vx: rand(-40, 40), life: 1, s: rand(.3, .6), z: 40 }));
  await S.wait(1.9); flow(S, water, false); Sound.loop('water_loop', false); S.to(handle, { r: .1 }, .3); l.wet = r.wet = 0; Sound.sfx('sparkle'); S.stars(l.x, l.y - 40, 9); S.stars(r.x, r.y - 40, 9); S.react(pal, 'happy'); rumi.act('clap'); await S.say('wash_done');
  leave(S, [l, r], 0, 620); leave(S, soap, -300, 60); S.drop(foam); await S.wait(.35);
}

const washBowl = (S, y, more) => S.prop('wash_bowl', 400, y, { z: 15, s: .84, rice: true, level: 0, cloud: .1, spin: 0, speed: 0, swell: 1, over: bowlInside, tick(dt) { this.speed = Math.max(0, this.speed - dt * 1.4); }, ...more });
async function washRice(K) {
  const { S, rumi, pal, friend, water, handle } = K; Sound.ready(['rinse_3', 'soak', 'soak_nap', 'soak_done']); const bowl = K.bowl = washBowl(S, 1240);
  S.layer(water, 17); water.len = 0; await enter(S, bowl, 400, 612, .7); Sound.sfx('plop'); const paw = S.prop(friend + '_mitt', 480, 1240, { z: 18, s: .56, r: -.12 });
  const fill = async () => { Sound.sfx('handle'); S.to(handle, { r: -.75 }, .25); Sound.loop('water_loop', true, .6); flow(S, water, true); await S.to(bowl, { level: 1 }, 1.3); flow(S, water, false); Sound.loop('water_loop', false); S.to(handle, { r: .1 }, .25); };
  const target = [.95, .5, .1], start = [.12, .08, .05], lines = ['rinse_1', 'rinse_2', 'rinse_3'];
  for (let i = 0; i < 3; i++) {
    bowl.cloud = start[i]; await fill(); S.to(paw, { x: 470, y: 640 }, .4, Ease.out); if (i === 0) S.ask('rinse'); else S.line = 'rinse'; pal.act('peek', { dir: -1 });
    await S.stroke({ way: 'circle', zone: { x: 400, y: 612, rx: 196, ry: 96 }, need: i ? 1500 : 1900, sound: 'swirl', gap: 260, on: (p, d, x, y) => { bowl.spin += d * .0052; bowl.speed = Math.min(1, bowl.speed + d * .004); bowl.cloud = start[i] + (target[i] - start[i]) * p; const a = Math.atan2((y - 612) / 96, (x - 400) / 196), q = Math.min(1, Math.hypot((x - 400) / 196, (y - 612) / 96)); paw.x += (400 + Math.cos(a) * 150 * q - paw.x) * .4; paw.y += (642 + Math.sin(a) * 58 * q - paw.y) * .4; } });
    S.to(paw, { y: 1240 }, .4, Ease.in); Sound.sfx(i < 2 ? 'bubble' : 'success'); if (i === 2) { S.stars(400, 590, 14); S.react(pal, 'happy'); rumi.act('cheer'); S.line = null; await S.say('rinse_3'); break; }
    S.say(lines[i]); (i ? rumi : pal).act(i ? 'nod' : 'wow'); await S.wait(i ? .4 : 1); S.line = null; await S.to(bowl, { r: -.42, x: 420, y: 580 }, .45); Sound.sfx('pour'); const c = bowl.cloud;
    for (let k = 0; k < 40; k++) S.wait(k * .022).then(() => S.puff(null, 226 + rand(-10, 16), 660 + rand(-8, 8), { dot: rgba(mixC([200, 228, 238, .8], [246, 244, 236, .95], c)), vx: rand(-60, -10), vy: rand(30, 110), g: 620, s: rand(1.6, 3.6), long: 1.5, life: rand(.3, .5), z: 16 })); await S.to(bowl, { level: 0 }, .9); await S.to(bowl, { r: 0, x: 400, y: 612 }, .4, Ease.back); await S.wait(.15);
  }
  S.drop(paw); leave(S, [K.sink, K.tap, K.handle], 0, 640); S.drop(water); await S.wait(.2);
}

async function soakRice(K) {
  const { S, rumi, pal } = K, bowl = K.bowl = K.bowl || washBowl(S, 612, { level: 1 }); Sound.ready(['lid_on', 'heat_on', 'boil', 'cook_clock']); S.to(bowl, { x: View.wide ? 210 : 196, y: 610, s: .62 }, .6); const clock = K.clock = makeClock(S, 450, 1240, .8); await enter(S, clock, 470, 610, .7);
  const mine = pal.id === 'pickle', nap = new Actor('pickle', 0, 0, .5); nap.mood = 'calm'; if (mine) { pal.noPaws = true; S.to(pal, { y: 1040 }, .5, Ease.in); }          // Pickle settles down on the worktop, with a paw under one cheek
  const bed = S.add(new Prop(null, 1180, 655, { z: 22, w: 260, h: 210, actor: nap, breath: 0, paint(g, p) {
    const s = .5; g.save(); g.fillStyle = 'rgba(60,34,16,.2)'; g.beginPath(); g.ellipse(0, 62, 128, 20, 0, 0, TAU); g.fill(); ART.pickle_paw.draw(g, -58, 52, .62); g.translate(0, 0); g.rotate(p.up ? 0 : .2); g.scale(s, s); g.translate(0, 436 + Math.sin(p.t * 1.7) * (p.up ? 0 : 6)); nap.head(g, CAST.pickle, 0); g.restore(); ART.pickle_paw.draw(g, 60, 60, .62);
    if (p.breath > .02) { const k = p.breath * (.62 + .38 * Math.sin(p.t * 1.7)); g.save(); g.translate(26, 34); g.fillStyle = 'rgba(214,240,250,.72)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; g.beginPath(); g.arc(16 * k, 10 * k, 24 * k, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(9 * k, 2 * k, 5 * k, 3.4 * k, -.6, 0, TAU); g.fill(); g.restore(); }
  }, tick(dt) { nap.update(dt); } }));
  S.to(bed, { x: 694 }, .7, Ease.out); await S.wait(.4); S.tint = { c: '#3b4a86', a: 0 }; let snore = null;
  await timed(S, { clock, say: 'soak', during: 'soak_nap', minutes: 30, targets: [bowl], quiet: true,
    start(miss) { Sound.music('lullaby'); S.to(S.tint, { a: .3 }, 1.2); Sound.sfx('pickle_sleepy', { vol: .8 }); nap.mood = 'sleep'; bed.up = false; S.to(bed, { breath: 1 }, 1.4); snore = S.every(2.3, () => Sound.sfx('pickle_sleepy', { vol: .6 })); if (!miss) { rumi.act('yawn'); S.wait(2.4).then(() => { if (!mine) pal.act('yawn'); }); } },
    show(p) { bowl.level = 1 - .16 * p; bowl.swell = 1 + .05 * p; },
    stop() { snore.stop(); },
    async fail() { bed.breath = 0; bed.up = true; nap.mood = 'oops'; Sound.sfx('pickle_oops'); S.arc(bed, 694, 655, .3, 20); rumi.act('no', { sec: 1.6 }); await S.say('soak_soon'); nap.mood = 'calm'; S.to(bowl, { level: 1, swell: 1 }, .4); },
  });
  S.to(S.tint, { a: 0 }, .6); bed.breath = 0; for (let i = 0; i < 5; i++) S.puff(null, 720, 700, { dot: 'rgba(255,255,255,.9)', vx: rand(-90, 90), vy: rand(-120, -20), g: 300, life: .4, s: 1.4 });
  bed.up = true; nap.mood = 'wow'; Sound.sfx('pickle_wow'); S.arc(bed, 694, 655, .4, 46); Sound.music(SCENES.cook.music); S.wait(.9).then(() => { nap.mood = 'happy'; }); await S.say('soak_done'); S.to(bed, { x: View.R + 260 }, .6, Ease.in).then(() => S.drop(bed)); if (mine) S.to(pal, { y: 640 }, .6, Ease.out).then(() => { pal.noPaws = false; }); leave(S, clock, 0, 640); await S.wait(.3);
}

async function cookRice(K) {
  const { S, rumi, pal } = K, X = 400, bowl = K.bowl = K.bowl || washBowl(S, 610, { level: 1, x: 200, s: .62 }), hob = S.prop('hob', X, 1300, { z: 8, s: .92 }), gas = S.add(new Prop(null, X, 622, { z: 9, w: 1, h: 1, f: 0, paint(g, p) { if (p.f < .02) return; for (let i = 0; i < 9; i++) ART.fx_gas.draw(g, -84 + i * 21, 0, .62, p.f * (.4 + .07 * Math.sin(p.t * 21 + i * 2.1))); } }));
  const knob = S.prop('knob', X, 1270, { z: 9, s: .62, r: -.9 }), pot = S.prop('pot', X, 1190, { z: 10, s: .84, water: 0, flat: 0, fluffy: 0, boil: 0, burn: 0, over(g, p) {
    g.save(); g.translate(0, -212); if (p.water > .01) { g.fillStyle = `rgba(214,234,240,${.75 * p.water})`; g.beginPath(); g.ellipse(0, 12, 196, 54, 0, 0, TAU); g.fill(); }
    const a = g.globalAlpha; if (p.flat > .01) { g.globalAlpha = a * p.flat; ART.rice_flat.draw(g, 0, 9, .88, .44); } if (p.fluffy > .01) { g.globalAlpha = a * p.fluffy; ART.rice_fluffy.draw(g, 0, 0, .93, .6); } g.globalAlpha = a; if (p.burn > .01) { g.save(); g.beginPath(); g.ellipse(0, 9, 190, 52, 0, 0, TAU); g.clip(); g.globalAlpha = a * p.burn; g.fillStyle = 'rgba(48,24,12,.74)'; g.fillRect(-200, -60, 400, 140); for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(16,8,4,.55)' : 'rgba(168,92,40,.5)'; g.beginPath(); g.ellipse(Math.cos(i * 2.4) * 170 * Math.sqrt(i / 26), 9 + Math.sin(i * 2.4) * 44 * Math.sqrt(i / 26), 20 + i % 5 * 5, 8 + i % 4 * 2, i, 0, TAU); g.fill(); } g.restore(); } g.restore();
  } });
  enter(S, hob, X, 716, .7); enter(S, knob, X, 689, .7); await enter(S, pot, X, 610, .7);
  await S.arc(bowl, 360, 356, .7, 40, { r: .5, s: .56, z: 40 }); Sound.sfx('pour'); for (let k = 0; k < 26; k++) S.wait(k * .03).then(() => S.puff(null, 452 + rand(-14, 14), 400, { dot: k % 3 ? '#fbf6e8' : 'rgba(200,228,238,.9)', vy: rand(60, 120), g: 500, s: rand(1, 1.8), long: 1.7, life: .26, z: 30 })); S.to(pot, { water: 1, flat: .92 }, .9); await S.to(bowl, { level: 0, swell: .1 }, .9); bowl.rice = false; leave(S, bowl, 80, -700);
  const lid = S.prop('lid', View.wide ? 730 : 700, 1240, { z: 26, s: .66 }); await enter(S, lid, View.wide ? 730 : 690, 700, .6); S.ask('lid_on'); await S.tapOn(lid); S.layer(lid, 26); await S.arc(lid, X, 448, .55, 190, { s: .89 }); Sound.sfx('lid'); pot.squish(1.6); await S.wait(.35);
  // a grown-up turns on the heat
  const home = rumi.x; rumi.act('nod'); S.say('heat_on'); await S.to(rumi, { x: 196 }, .7); const arm = longArm(S, 'rumi', 252, 300, 2.62, .48, 14); rumi.noPaws = true; await S.wait(1); await S.to(arm, { x: 368, y: 676 }, .6, Ease.out); Sound.sfx('click'); S.to(knob, { r: .9 }, .35); S.to(arm, { r: 2.44 }, .35); await S.wait(.3); Sound.sfx('flame'); await S.to(gas, { f: 1 }, .4); await S.to(arm, { x: 252, y: 300, r: 2.62 }, .45, Ease.in); S.drop(arm); rumi.noPaws = false; S.react(rumi, 'happy', { vol: .6 }); await S.wait(1); S.to(rumi, { x: home }, .7).then(() => S.place()); await S.wait(.6);
  const clock = makeClock(S, 712, 1240, .56); let hot = 1; const steam = S.every(.16, () => { if (Math.random() < hot) S.steam(X + 74, 398, 10, .5); }), shake = S.every(.36, () => { if (hot > .6) { lid.wobble(.16); Sound.sfx('rattle', { vol: .4, gap: .7 }); } }); Sound.loop('boil_loop', true, .6); pal.look(X, 420);
  await S.say('boil'); S.to(gas, { f: .52 }, .5); Sound.sfx('click', { vol: .7 }); hot = .45; Sound.loop('boil_loop', true, .32); await enter(S, clock, View.wide ? 730 : 676, 600, .6);
  const lift = () => { Sound.sfx('lid_off'); return S.arc(lid, X + 150, 372, .32, 50, { r: .34 }); }, shut = async () => { await S.arc(lid, X, 448, .32, 60, { r: 0 }); Sound.sfx('lid'); pot.squish(1.2); };
  await timed(S, { clock, say: 'cook_clock', minutes: 13, targets: [pot], late: true,
    start() { S.to(gas, { f: .52 }, .3); hot = .45; Sound.loop('boil_loop', true, .32); pal.act('sniff'); },
    show(p) { pot.water = 1 - p; },
    warn(k, dt) { if (Math.random() < dt * 10 * k) smoke(S, X + 74, 392, 26, .55); },
    stop() { Sound.loop('boil_loop', false); hot = .22; },
    async fail(kind) {
      const late = kind === 'late'; S.to(gas, { f: 0 }, .2); if (late) { pot.water = 0; pot.burn = 1; } lift(); S.react(pal, 'oops'); if (late) { Sound.sfx('smoke'); rumi.act('fan', { sec: 2.2 }); for (let i = 0; i < 24; i++) S.wait(i * .06).then(() => smoke(S, X, 420, 120, 1)); } else rumi.act('no', { sec: 1.6 }); const said = S.say(late ? 'cook_late' : 'cook_soon'); await S.wait(late ? 2 : 1.4);
      if (late) { cloud(S, X, 430, 130, 40); Sound.sfx('whoosh'); await S.wait(.2); pot.burn = 0; pot.flat = .92; pot.water = 1; Sound.sfx('pop'); } else S.to(pot, { water: 1 }, .3); await shut(); S.react(pal, 'giggle', { vol: .5 }); await said;
    },
  });
  Sound.sfx('click'); S.to(gas, { f: 0 }, .4); S.to(knob, { r: -.9 }, .3); Sound.loop('boil_loop', false); hot = .22; Sound.ready(['no_peek', 'lid_off', 'steam', 'fluff', 'fluffed']); await S.say('heat_off'); pal.act('peek', { dir: -1, sec: 2.6 }); S.noise(pal, 'wow', .7); await S.wait(.5); rumi.act('no', { sec: 2 }); S.say('no_peek');
  // the lid is the thing to leave alone now: lifting it lets the steam out, and the rest starts again
  await timed(S, { clock, auto: true, say: 'no_peek', minutes: 10, only: [lid], hint: lid, quiet: true, ready: 5.6,
    start(miss, help) { if (miss && !help) { rumi.act('no', { sec: 1.6 }); S.say('no_peek'); } }, show() {}, stop() {}, rang(help) { if (!help) S.ask('lid_off'); },
    async fail() { lift(); Sound.sfx('steam'); for (let i = 0; i < 26; i++) S.wait(i * .03).then(() => S.steam(X, 415, 110, 1.1)); S.react(pal, 'oops'); await S.say('peek_soon'); await shut(); },
  });
  leave(S, clock, 300, 0); shake.stop(); steam.stop(); Sound.sfx('lid_off'); Sound.sfx('steam'); S.arc(lid, View.wide ? 60 : 96, 730, .7, 150, { s: .56, r: -.2 }); for (let i = 0; i < 34; i++) S.wait(i * .035).then(() => S.steam(X, 420, 130, 1.15)); S.to(pot, { water: 0 }, .8); S.react(pal, 'wow'); rumi.act('wow'); await S.say('steam'); rumi.act('sniff'); pal.act('sniff');
  const paddle = S.prop('paddle', 560, 330, { z: 30, s: .74, r: 2.7 }), wisp = S.every(.3, () => S.steam(X, 415, 110, .8)); S.ask('fluff'); paddle.tick = dt => { const w = S.w, e = soft(.3, dt); if (w && w.kind === 'stroke') { paddle.x += (clamp(w.x, 270, 530) + 6 - paddle.x) * e; paddle.y += (clamp(w.y, 396, 452) - paddle.y) * e; } };
  await S.stroke({ way: 'any', zone: { x: X, y: 430, rx: 150, ry: 60 }, need: 1700, sound: 'fluff', gap: 230, on: (p, d) => { pot.fluffy = Math.min(1, p * 1.2); pot.flat = p > .85 ? 0 : .92; paddle.r = 2.7 + Math.sin(S.t * 14) * .16; if (Math.random() < .5) S.puff(null, paddle.x + rand(-40, 40), 420, { dot: '#fffdf4', vx: rand(-60, 60), vy: rand(-190, -80), g: 640, s: rand(.8, 1.5), long: 1.8, r: rand(0, 3), life: .55, z: 31 }); } });
  paddle.tick = null; pot.fluffy = 1; pot.flat = 0; Sound.sfx('success'); S.stars(X, 410, 14); S.react(pal, 'purr'); rumi.act('clap'); await S.say('fluffed'); wisp.stop(); K.pot = pot; leave(S, [lid], -300, 0); leave(S, paddle, 200, -500); await leave(S, [hob, gas, knob, pot], 0, 700, .6);
}

async function wetAndSalt(K) {
  const { S, pal, rumi, friend, f } = K; Sound.ready(['wet', 'salt', 'scoop', 'fill_' + f, 'is_salmon', 'is_tuna', 'is_mentaiko', 'cover', 'press']); const paws = K.paws = mitts(S, friend, 34), [l, r] = paws, water = S.prop('water_bowl', -300, 610, { z: 20, s: 1.12 });
  for (const q of paws) q.w = q.h = 220; S.to(l, { x: 284, y: 704 }, .6, Ease.out); S.to(r, { x: 516, y: 704 }, .6, Ease.out); await enter(S, water, 400, 580, .6); S.ask('wet').then(() => teach(S, K, 'drag_first')); await S.dragTo(paws, { to: { x: 400, y: 506, rx: 156, ry: 84 }, hint: l });
  S.layer(l, 34); S.layer(r, 34); S.to(l, { x: 350, y: 566, r: .25, s: .86 }, .35); await S.to(r, { x: 450, y: 566, r: -.25, s: .86 }, .35); Sound.sfx('dip'); for (let i = 0; i < 12; i++) S.puff('fx_drop', 400 + rand(-90, 90), 500, { vx: rand(-150, 150), vy: rand(-240, -110), g: 700, life: .7, s: rand(.3, .6), z: 36 }); l.wet = r.wet = 1; S.react(pal, 'giggle', { vol: .7 }); await S.wait(.4);
  S.to(l, { x: 292, y: 742, r: .14 }, .4); S.to(r, { x: 508, y: 742, r: -.14 }, .4); leave(S, water, -560, 0); const salt = S.prop('salt_jar', 980, 640, { z: 20, s: 1.05 }); await enter(S, salt, 640, 610, .6); S.ask('salt'); await S.dragTo(salt, { to: { x: 400, y: 700, rx: 190, ry: 104 } }); S.layer(salt, 38);
  await S.arc(salt, 356, 470, .4, 30, { r: 2.3, s: .9 }); for (let k = 0; k < 3; k++) { Sound.sfx('shake', { gap: 0 }); S.to(salt, { y: 446 }, .08).then(() => S.to(salt, { y: 470 }, .1)); for (let i = 0; i < 16; i++) S.puff(null, rand(320, 480), rand(480, 520), { dot: '#ffffff', vy: rand(120, 260), g: 420, s: rand(.55, 1), life: rand(.45, .62), z: 37 }); await S.wait(.26); } S.stars(l.x, l.y - 60, 5); S.stars(r.x, r.y - 60, 5); await S.arc(salt, 980, 640, .5, 40, { r: 0 }); S.drop(salt); rumi.act('nod');
}

const ballPaint = { over(g, p) { if (p.fill > .02 && p.pic === 'rb0') { g.globalAlpha *= p.fill; ART['top_' + p.f].draw(g, 0, -122, 1.15); } } };
async function fillRice(K) {
  const { S, pal, rumi, f, paws: [l, r] } = K, tub = S.prop('tub', 400, 1240, { z: 18, s: 1 }); await enter(S, tub, 400, 590, .6); const wisp = S.every(.32, () => S.steam(400, 430, 90, .7)), ball = K.ball = S.prop('rb0', 400, 520, { z: 30, s: .1, f, fill: 0, ...ballPaint }); await S.to(ball, { s: .5 }, .35, Ease.back); S.ask('scoop'); await S.dragTo(ball, { to: { x: 400, y: 736, rx: 190, ry: 84 } }); S.layer(ball, 30); wisp.stop();
  Sound.sfx('fluff'); S.to(l, { x: 232, y: 716, r: .3 }, .4); S.to(r, { x: 568, y: 716, r: -.3 }, .4); leave(S, tub, 0, -560, .5); S.layer(tub, 12); await S.arc(ball, 400, 744, .5, 120, { s: 1.12 }); Sound.sfx('plop'); ball.squish(4); S.react(pal, 'wow', { vol: .7 }); await S.wait(.3);
  const names = ['salmon', 'tuna', 'mentaiko'], bowls = names.map((n, i) => S.prop('bowl_' + n, 165 + i * 235, 1200, { z: 16, s: .84, id: n })); bowls.forEach((b, i) => { S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .1, vol: .6 }); enter(S, b, 165 + i * 235, 586, .5); }); }); await S.wait(.6); const right = bowls[names.indexOf(f)]; S.ask('fill_' + f);
  await S.dragTo(bowls, { to: { x: 400, y: 676, rx: 130, ry: 96 }, hint: right, let(b, inn) { if (!inn) return 'home'; if (b === right) return 'done'; b.wobble(.8); const said = S.line; S.say('is_' + b.id).then(() => { if (S.line === said && S.w) S.ask('fill_' + f); }); return 'home'; } });      // any bowl is fine to explore: it is named, and it slides home
  S.layer(right, 40); await S.to(right, { x: 520, y: 520, r: -.5 }, .25); const bit = S.prop('top_' + f, 440, 500, { z: 41, s: .8 }); Sound.sfx('choose'); await S.arc(bit, 400, 610, .4, 40, { s: 1.28 }); S.slideHome(right); Sound.sfx('plop', { rate: 1.2 }); S.drop(bit); ball.fill = 1; ball.squish(3); S.react(pal, f === 'mentaiko' ? 'wow' : 'happy', { vol: .8 }); await S.wait(.5);
  bowls.forEach((b, i) => S.wait(i * .06).then(() => leave(S, b, 0, -420, .45))); S.say('cover'); await S.wait(.7); const more = S.prop('rb0', 400, 330, { z: 31, s: .5, r: .4 }); await S.arc(more, 400, 690, .5, 30, { s: .9, r: 0 }); S.drop(more); ball.pic = 'rb1'; ball.fill = 0; Sound.sfx('plop'); ball.squish(5); for (let i = 0; i < 8; i++) S.puff(null, 400 + rand(-90, 90), 600, { dot: '#fffdf4', vx: rand(-130, 130), vy: rand(-170, -60), g: 640, s: 1.1, long: 1.8, r: rand(0, 3), life: .55, z: 33 }); await S.wait(1.2);
}

async function pressRice(K) {
  const { S, pal, rumi, ball, paws: [l, r] } = K; Sound.ready(['press_1', 'press_2', 'pressed', 'wrap', 'wrapped']); S.to(ball, { s: 1.22, y: 748 }, .4); S.to(l, { x: 204, y: 690, r: .4 }, .4); S.to(r, { x: 596, y: 690, r: -.4 }, .4);
  for (let i = 0; i < 3; i++) {
    if (i === 0) S.ask('press'); else S.line = 'press'; await S.tapAt(...[[306, 640], [494, 640], [400, 492]][i]); Sound.sfx('squish', { rate: 1 + i * .08 }); S.to(l, { x: 252 }, .13, Ease.out); await S.to(r, { x: 548 }, .13, Ease.out); ball.squish(-5); ball.pic = ['rb1', 'rb2', 'rb3'][i]; S.react(i % 2 ? rumi : pal, ['giggle', 'happy', 'happy'][i], { vol: .6 }); await S.wait(.16); S.to(l, { x: 204 }, .25); S.to(r, { x: 596 }, .25);
    if (i < 2) { const y = ball.y; S.say('press_' + (i + 1)); S.to(ball, { y: y - 46 }, .22, Ease.out); await S.to(ball, { r: .55 }, .24); ball.r = -.4; Sound.sfx('whoosh', { vol: .5 }); await S.to(ball, { r: 0, y }, .26, Ease.out); ball.squish(2); }
  }
  Sound.sfx('sparkle'); S.stars(400, 600, 14); await S.say('pressed');
}

// Rumi cuts the sheet of seaweed into three strips, and the rice ball waits beside the board
const THIRDS = { big: 1.7, art: [[-62, -114, 62, -114], [-62, -54, 62, -54]], line: [[51, -105, 51, 105], [-51, -105, -51, 105]] };      // the sheet lies on its side: where the cuts are in the picture, and on the board
async function cutNori(K) {
  const { S, pal, rumi, ball, paws: [l, r] } = K, stage = n => [{ pic: 'nori_sheet', x: -84 * THIRDS.big, r: Math.PI / 2, s: THIRDS.big, split: { lines: THIRDS.art, n, gap: 9 } }]; await need(['st_board', 'scissors_open', 'scissors_shut']); Sound.ready(['cut_nori', 'cut_nori_done', 'part_sharp_tool', 'wrap', 'wrapped']);
  S.to(l, { y: 1300 }, .4, Ease.in); S.to(r, { y: 1300 }, .4, Ease.in); S.layer(ball, 9); S.to(ball, View.wide ? { x: Math.min(View.R - 90, 812), y: 640, s: .6 } : { x: 676, y: Math.min(View.b - 58, 824), s: .46 }, .5); const board = K.board = S.prop('st_board', 400, 1300, { z: 12 }), food = K.sheet = foodProp(S, [stage(0), stage(1), stage(2)], 'st_board'); food.y = 1300; food.z = 13; S.layer(food, 13); S.to(board, { y: 604 }, .55, Ease.back); await S.to(food, { y: 596 }, .55, Ease.back); Sound.sfx('nori');
  if (!K.told.part_sharp_tool) { K.told.part_sharp_tool = true; rumi.act('nod'); await S.say('part_sharp_tool'); }
  const H = makeHands(S, { tool: 'scissors_open', grownup: true, station: 'st_board' }, K); let begun = false; S.ask('cut_nori').then(() => { if (!begun) teach(S, K, 'line_first'); }); pal.look(400, 560);
  await Cutting.along(S, THIRDS.line, { food, H, sound: 'snip', crumb: '#2f5a3c', touch: () => { begun = true; }, slip: () => { S.react(pal, 'oops', { vol: .5 }); if (Sound.speaking !== 'line_first') S.say('line_first'); }, cut: () => { board.squish(.7); S.line = 'cut_nori'; } });
  H.end(); S.line = null; Sound.sfx('sparkle'); S.stars(400, 540, 11); S.react(pal, 'wow', { vol: .8 }); rumi.act('clap'); await S.say('cut_nori_done'); S.layer(ball, 30);
}

async function wrapRice(K) {
  const { S, pal, rumi, ball, f, paws: [l, r] } = K;
  // one strip comes along to the rice ball, and the other two leave with the board
  const a = ART.nori_sheet, c = canvas(60 * 2, 124 * 2), q = c.getContext('2d'); q.scale(2, 2); q.translate(30, 62); q.rotate(Math.PI / 2); a.draw(q, 0, 84); ART.nori_strip = new Picture(c, { w: 60, h: 124 }); const sheet = S.prop('nori_strip', 400, 596, { z: 29, s: THIRDS.big }), rest = [K.board, K.sheet].filter(Boolean); K.board = K.sheet = null; if (rest.length) { rest[1].stages = rest[1].stages.slice(-1); rest[1].at = 0; leave(S, rest, 0, 720, .5); } S.to(ball, { x: 400, s: 1.22 }, .45); S.to(l, { x: 176, y: 712 }, .4); S.to(r, { x: 624, y: 712 }, .4); S.to(ball, { y: 616 }, .4);
  ball.wrap = 0; ball.top = 0; ball.over = (g, p) => { const W = 50, H = 118; g.save(); const up = H * p.wrap, down = (H + 12) * (1 - p.wrap); if (p.laid) { g.save(); g.beginPath(); g.rect(-W, 8, 2 * W, down); g.clip(); ART.nori_sheet.draw(g, 0, 8 + H + 12, .82, .76); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-W, 8, 2 * W, down); g.restore(); if (up > 1) { g.save(); g.beginPath(); g.rect(-W, 10 - up, 2 * W, up); g.clip(); ART.nori_sheet.draw(g, 0, 10, .82, .74); g.restore(); if (p.wrap < .98) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-W, 10 - up, 2 * W, 5); } } } if (p.top > .01) ART['top_' + f].draw(g, 0, -210, .82 * p.top); g.restore(); };
  await S.arc(sheet, 400, 659, .6, 40, { s: 2.03 }); Sound.sfx('nori'); ball.laid = true; S.drop(sheet); S.ask('wrap'); await S.trace({ path: p => [400, 720 - p * 214], loose: true, width: 260, start: 310, touch: () => Sound.sfx('nori', { vol: .6 }), on: p => { ball.wrap = p; } });
  await S.to(ball, { wrap: 1 }, .15); ball.squish(3); Sound.sfx('nori'); await S.to(ball, { top: 1 }, .4, Ease.back); Sound.sfx('success'); S.stars(400, 560, 22); S.hearts(400, 480, 6); S.react(pal, 'happy'); S.react(rumi, 'happy', { quiet: true }); S.to(ball, { y: 650, s: 1.34 }, .5, Ease.back); await S.say('wrapped'); S.react(pal, 'purr'); await S.wait(.7);
}

// ================================================================ packing the lunchbox
// The rice balls are packed in packing.js.

// ================================================================ eating together
SCENES.share = { bg: 'bg_picnic', music: 'asia_japan', get voice() { return ['picnic', 'bite', 'yum', 'bite_2', ...(Game.filling === 'mentaiko' ? ['spicy', 'milk_hot'] : ['milk']), 'better', 'all_gone', 'sticker', 'again']; }, async run(S) {
  const f = Game.filling, hot = f === 'mentaiko', order = ALL.filter(i => i !== Game.friend); order.splice(1, 0, Game.friend); const cast = order.map((id, i) => S.actor(id, 0, 606, .66, { z: 3 + (i % 2) * .1, busy: false }));
  const look = lookNow(); await Boxes.load(look); const at = Boxes.slots(look), box = boxProp(S, 400, 662, { z: 10, s: .45, look, n: 4, sides: [...(Game.sides || [])], sideSlots: mealSlots(at.sides, at.main), over: boxOver(f) }), lid = lidProp(S, 400, 662, { z: 11, s: .45, look, stuck: Game.stickers.slice(-8) });
  S.place = () => { const d = View.wide ? 246 : 200, s = View.wide ? .68 : .58; cast.forEach((a, i) => a.pose({ x: 400 + (i - 1.5) * d, y: View.wide ? 578 : 584, s })); }; S.place(); S.every(.5, () => S.puff('fx_petal', rand(View.L, View.R), View.T - 20, { vx: rand(-30, 10), vy: rand(50, 90), vr: rand(-2, 2), life: 9, s: rand(.5, .9), z: 2 }));
  cast.forEach((a, i) => S.wait(.3 + i * .16).then(() => S.react(a, i % 2 ? 'happy' : 'hello', { vol: .7, quiet: i === 3 }))); await S.say('picnic'); S.ask('bite'); const eaters = [box, ...cast]; box.pad = 30; await S.tapOn(eaters, { hint: lid }); Sound.sfx('lid_off'); S.arc(lid, View.wide ? 760 : 700, View.B + 260, .7, 160, { r: .8 }).then(() => S.drop(lid)); await S.wait(.35);
  await Mealtime.play(S, { card: { id: 'onigiri', country: 'Japan', spicy: hot, serve: { eat: 'munch' } }, cast, dish: box, box, food: (g, n) => { if (n < 3) onigiri(g, 0, 0, f, .5, n); } });
  cast.forEach(a => { a.busy = false; }); Sound.sfx('success'); cast.forEach((a, i) => S.wait(i * .12).then(() => S.react(a, 'happy', { quiet: i > 2 }))); S.hearts(400, 300, 8); await S.say('all_gone');
  Game.cooked.onigiri = (Game.cooked.onigiri || 0) + 1; return await stickerTime(S, cast, ['sticker_onigiri', 'sticker_star', 'sticker_heart'][(Game.cooked.onigiri - 1) % 3]);
} };
function milkGlass(g, full) { const a = ART.milk; g.save(); g.scale(.95, .95); a.draw(g, 0, 60, .9); const h = 92 * (1 - full); g.beginPath(); g.moveTo(-41, -50); g.lineTo(41, -50); g.lineTo(39, -50 + h); g.lineTo(-39, -50 + h); g.closePath(); g.fillStyle = 'rgba(226,238,242,.92)'; g.fill(); g.restore(); }

// Something spicy: rosy cheeks, a few drops of sweat and a merry little puff of fire. Always cheerful, never sore.
function spice(S, a, k = 1) {
  a.heatTo = 1; a.mood = 'hot'; a.spicy = k; Sound.sfx('fire', { rate: rand(.9, 1), vol: .7, gap: .9 }); S.wait(.25).then(() => S.noise(a, 'hot', .8)); a.hop(30);
  for (let i = 0; i < 5; i++) S.wait(i * .16).then(() => { const m = a.mouthAt(), side = a.x < 400 ? 1 : -1; S.puff('fx_flame', m.x + side * 16 * a.s, m.y - 4, { vx: side * rand(130, 210) * k, vy: rand(-70, -20), life: rand(.5, .7), s: .26, s1: rand(.75, 1.05) * k, r: side * 1.35, a: .96, fade: .45, z: 34 }); });
  for (let i = 0; i < 8; i++) S.wait(i * .22).then(() => { const h = a.headAt(), side = i % 2 ? 1 : -1; S.puff('fx_drop', h.x + side * rand(120, 150) * a.s, h.y - rand(20, 60) * a.s, { vx: side * rand(16, 44), vy: rand(-30, 20), g: 210, life: .95, s: rand(.4, .66), z: 33 }); });
  S.wait(1.1).then(() => { S.puff('fx_steam', a.x, a.y - 700 * a.s, { vy: -50, life: 1.2, s: .4, s1: 1, a: .6, z: 33 }); S.noise(a, 'giggle', .8); });
}

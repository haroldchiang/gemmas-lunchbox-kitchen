// The stage: layout, drawing loop, touch, movement, particles and gentle hints.
const cv = document.getElementById('stage'), cx = cv.getContext('2d', { alpha: false });
const back = document.createElement('canvas'), bx = back.getContext('2d', { alpha: false });
const View = { w: 0, h: 0, dpr: 1, S: 1, L: 0, R: 800, T: 0, B: 760, vw: 800, vh: 760, wide: true };
const Ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, lin: t => t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, soft: t => .5 - Math.cos(t * Math.PI) / 2 };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
let scene = null, clockLast = 0;

// An area of 800 by 760 units is always in view. A wider or taller screen shows more of the picture round it.
function layout() {
  const box = document.documentElement, w = Math.max(240, box.clientWidth), h = Math.max(240, window.innerHeight || box.clientHeight), dpr = Math.min(2, window.devicePixelRatio || 1);
  const S = Math.min(w / 800, h / 760), vw = w / S, vh = h / S, extra = vh - 760;
  Object.assign(View, { w, h, dpr, S, vw, vh, L: 400 - vw / 2, R: 400 + vw / 2, T: -extra * .6, B: 760 + extra * .4, wide: vw > 1060 });
  for (const c of [cv, back]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } cv.style.width = w + 'px'; cv.style.height = h + 'px';
  paintBack(); if (scene && scene.place) scene.place();
}
function paintBack() {
  const { S, dpr, L, T, B, vw } = View, a = scene && ART[scene.bg]; bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = '#e8d3ac'; bx.fillRect(0, 0, back.width, back.height); if (!a) return;
  const f = Math.max(1, (vw + 4) / 1760, (454 - T) / 740, (B + 4 - 450) / 580), k = S * dpr; bx.setTransform(k * f, 0, 0, k * f, (400 - 400 * f - L) * k, (450 - 450 * f - T) * k); a.draw(bx, -480 + a.ax, -290 + a.ay);
  if (scene.counter && ART[scene.counter]) ART[scene.counter].draw(bx, 400, 450);
  bx.setTransform(k, 0, 0, k, -L * k, -T * k); Shade.room(bx, scene);
}
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,250,200,.95)'); q.addColorStop(.55, 'rgba(255,232,130,.5)'); q.addColorStop(1, 'rgba(255,220,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return c; })();

// Anything that stands on the stage: a picture, or a small painting made by code.
class Prop {
  constructor(pic, x, y, p) { Object.assign(this, { pic, x, y, s: 1, sx: 1, sy: 1, r: 0, a: 1, z: 0, glow: 0, glowTo: 0, bob: 0, wob: 0, squash: 0, sqV: 0, t: Math.random() * 9, pad: 0, paint: null, over: null }, p); }
  get art() { return ART[this.pic]; }
  box() { const a = this.art, w = this.w || (a ? a.w : 160), h = this.h || (a ? a.h : 160), ax = this.w ? w / 2 : a ? a.ax : 80, ay = this.w ? h / 2 : a ? a.ay : 80, s = this.s; return { x0: this.x - ax * s, y0: this.y - ay * s, x1: this.x + (w - ax) * s, y1: this.y + (h - ay) * s }; }
  mid() { const b = this.box(); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; }
  far(x, y) { const b = this.box(), min = 66 / View.S, c = this.mid(), hw = Math.max((b.x1 - b.x0) / 2 + 12, min) + this.pad, hh = Math.max((b.y1 - b.y0) / 2 + 12, min) + this.pad, dx = Math.abs(x - c.x) / hw, dy = Math.abs(y - c.y) / hh; return Math.max(dx, dy) <= 1 ? Math.hypot(dx, dy) : Infinity; }
  wobble(k = 1) { this.wob = k; return this; }
  squish(k = 3) { this.sqV = -k; return this; }
  update(dt) {
    this.t += dt; this.wob = Math.max(0, this.wob - dt * 1.7); this.glow += (this.glowTo - this.glow) * (1 - Math.exp(-dt * 5));
    this.sqV += (-this.squash * 230 - this.sqV * 13) * dt; this.squash = clamp(this.squash + this.sqV * dt, -.3, .3); if (this.tick) this.tick(dt);
  }
  draw(g) {
    if (this.a <= .003) return; g.save(); g.globalAlpha *= this.a; Shade.prop(g, this);
    if (this.glow > .02) { const c = this.mid(), b = this.box(), k = (1.5 + Math.sin(this.t * 4) * .1) * Math.max(b.x1 - b.x0, b.y1 - b.y0, 120) * .62; const old = g.globalAlpha; g.globalAlpha = old * this.glow * (.72 + Math.sin(this.t * 4) * .2); g.drawImage(glow, c.x - k, c.y - k, 2 * k, 2 * k); g.globalAlpha = old; }
    g.translate(this.x, this.y + (this.bob ? Math.sin(this.t * 3.2) * this.bob : 0)); g.rotate(this.r + Math.sin(this.wob * 26) * .16 * this.wob); g.scale(this.s * this.sx * (1 - this.squash * .7), this.s * this.sy * (1 + this.squash));
    if (this.paint) this.paint(g, this); else if (this.art) this.art.draw(g, 0, 0); if (this.over) this.over(g, this); g.restore();
  }
}

class Scene {
  constructor(o = {}) { Object.assign(this, { bg: 'bg_garden', items: [], tw: [], tm: [], fx: [], t: 0, w: null, idle: 0, line: null, hand: { a: 0, x: 0, y: 0, p: 0 }, tint: null, asks: 0, order: 0, strip: null, place: null }, o); this.touch = new Map(); this.pokeT = 0; this.mark = this.add({ z: 21, k: 0, near: 0, update(dt) { markTick(this, dt); }, draw(g) { markDraw(g, this); } }); }
  // ---- cast and props
  add(o, z) { if (z !== undefined) o.z = z; o.z = o.z || 0; o.seq = this.order++; o.scene = this; this.items.push(o); this.items.sort((a, b) => a.z - b.z || a.seq - b.seq); return o; }
  prop(pic, x, y, p = {}) { return this.add(new Prop(pic, x, y, p)); }
  actor(id, x, y, s, p = {}) { const a = new Actor(id, x, y, s); a.rest = { armL: .14, armR: .14, mood: 'calm' }; Object.assign(a, p); return this.add(a); }
  drop(...list) { for (const o of list.flat()) { o.gone = true; const i = this.items.indexOf(o); if (i >= 0) this.items.splice(i, 1); } }
  layer(o, z) { o.z = z; this.items.sort((a, b) => a.z - b.z || a.seq - b.seq); }
  // ---- time
  to(o, props, sec = .5, ease = Ease.io) {
    return new Promise(ok => { const keys = Object.keys(props); this.tw = this.tw.filter(w => { if (w.o !== o || !w.keys.some(k => keys.includes(k))) return true; w.ok(); return false; }); const from = {}; for (const k of keys) from[k] = o[k]; this.tw.push({ o, props, keys, from, t: 0, sec: Math.max(.001, sec), ease, ok }); });
  }
  arc(o, x, y, sec = .6, high = 120, more = {}) { const x0 = o.x, y0 = o.y; const c = { k: 0 }; const p = this.to(c, { k: 1 }, sec, Ease.soft); o.fly = () => { o.x = x0 + (x - x0) * c.k; o.y = y0 + (y - y0) * c.k - Math.sin(c.k * Math.PI) * high; }; if (Object.keys(more).length) this.to(o, more, sec); return p.then(() => { o.x = x; o.y = y; o.fly = null; }); }
  wait(sec) { return new Promise(ok => this.tm.push({ t: sec, ok })); }
  every(sec, fn) { const me = { t: 0, sec, fn, rep: true }; this.tm.push(me); me.stop = () => { me.dead = true; }; return me; }
  // ---- narrator
  say(id) { return Sound.say(id); }                                    // a remark
  ask(id) { this.line = id; this.idle = 0; this.asks = 0; return Sound.say(id); }     // an instruction, repeated if the child pauses
  // ---- particles
  puff(pic, x, y, p = {}) { this.fx.push(Object.assign({ pic, x, y, vx: 0, vy: 0, g: 0, life: 1, t: 0, s: 1, s1: null, r: 0, vr: 0, a: 1, z: 60, fade: .4 }, p)); if (this.fx.length > 260) this.fx.shift(); }
  burst(pic, x, y, n = 10, p = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-.3, .3), v = rand(.6, 1.1) * (p.v || 260); this.puff(pic, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - (p.up || 60), g: p.g ?? 380, life: rand(.7, 1.1), s: rand(.4, .9) * (p.s || 1), vr: rand(-4, 4), z: p.z || 60 }); } }
  steam(x, y, w = 60, s = 1) { this.puff('fx_steam', x + rand(-w, w), y + rand(-8, 8), { vx: rand(-10, 10), vy: rand(-80, -50), life: rand(1.6, 2.4), s: rand(.5, .9) * s, s1: rand(1.3, 1.9) * s, a: .62, fade: .6, z: 55 }); }
  stars(x, y, n = 12) { this.burst('fx_star', x, y, n, { s: .85 }); }
  hearts(x, y, n = 4) { for (let i = 0; i < n; i++) this.puff('fx_heart', x + rand(-50, 50), y + rand(-20, 20), { vx: rand(-20, 20), vy: rand(-110, -70), life: rand(1.1, 1.6), s: rand(.4, .75), vr: rand(-.6, .6), fade: .5 }); }
  // ---- waiting for the child
  tapOn(list, o = {}) { list = [].concat(list); return new Promise(ok => { this.w = { kind: 'tap', list, ok, hint: o.hint || list[0], wrong: o.wrong, quiet: o.quiet }; if (!o.quiet) for (const q of list) if ((o.hint ? q === o.hint : true) && 'glowTo' in q) q.glowTo = .55; this.idle = 0; }); }
  stroke(o) { return new Promise(ok => { this.w = Object.assign({ kind: 'stroke', way: 'any', zone: { x: 400, y: 600, rx: 210, ry: 110 }, need: 1200, got: 0, snd: 0, gap: 170, ok, x: o.zone ? o.zone.x : 400, y: o.zone ? o.zone.y : 600, on: null, down: false }, o); this.idle = 0; }); }
  // Dragging: the child moves one of the things to a place and lets go. A miss slides home, and each miss makes the place a little more forgiving.
  // o.to is { x, y, rx, ry }, or a function that gives the place for each thing. o.over(thing, inside, dt) runs while it is held; o.let(thing, inside) decides what happens when it is let go.
  dragTo(list, o) {
    list = [].concat(list); for (const q of list) if (!q.home) q.home = { x: q.x, y: q.y, s: q.s, r: q.r, z: q.z };
    return new Promise(ok => { this.w = { kind: 'drag', list, ok, hint: o.hint || list[0], to: typeof o.to === 'function' ? o.to : () => o.to, ghost: o.ghost, over: o.over, let: o.let, hands: o.hands, mark: o.mark !== false, held: null, miss: 0 }; this.idle = 0; });
  }
  hold(id, q, x, y) {
    const w = this.w; this.tw = this.tw.filter(t => { if (t.o !== q || !t.keys.some(k => 'xyrs'.includes(k))) return true; t.ok(); return false; }); q.fly = null; const c = q.mid(), up = Math.min(56, (q.box().y1 - q.box().y0) * .3); w.held = q; w.id = id; w.far = 0; w.x0 = x; w.y0 = y; w.dx = q.x - c.x; w.dy = q.y - c.y - up; w.gx = q.x - x; w.gy = q.y - y; w.k = 0; w.x = x; w.y = y;
    this.layer(q, 70); this.to(q, { s: q.home.s * 1.1, r: 0 }, .14); Sound.sfx('pop', { vol: .45, rate: 1.25 }); this.idle = 0; if (o_look(this)) for (const a of this.items) if (a instanceof Actor && a.counter) a.look(x, y);
  }
  inside(q, slack = 1) { const w = this.w, t = w.to(q), c = q.mid(), k = (1 + Math.min(4, w.miss) * .14) * slack, f = (x, y) => Math.hypot((x - t.x) / (t.rx * k), (y - t.y) / (t.ry * k)) <= 1; return f(c.x, c.y) || f(w.x, w.y); }
  letGo() {
    const w = this.w, q = w.held; if (!q) return; const inn = this.inside(q); w.held = null; if (w.let) { const r = w.let(q, inn); if (r === 'stay') return; if (r === 'done') return this.answer(q); } else if (inn) return this.answer(q);
    if (w.far > 40) { w.miss++; this.idle = 1.5; } else { this.idle = 4.2; q.squish && q.squish(1.6); } this.slideHome(q);
  }
  slideHome(q) { const h = q.home; return this.to(q, { x: h.x, y: h.y, s: h.s, r: h.r }, .38, Ease.back).then(() => { if (!q.gone && !(this.w && this.w.held === q)) this.layer(q, h.z); }); }
  // Following a line: the finger starts at one end and goes along to the star. o.path(p) gives the point for p from 0 to 1. If it wanders off, or lets go early, the line starts again.
  trace(o) { return new Promise(ok => { this.w = Object.assign({ kind: 'trace', ok, p: 0, best: 0, on: null, slip: null, width: 86, start: 120, down: false, miss: 0, mark: true }, o); const a = o.path(0), b = o.path(1); this.w.len = Math.hypot(b[0] - a[0], b[1] - a[1]); this.w.ux = (b[0] - a[0]) / this.w.len; this.w.uy = (b[1] - a[1]) / this.w.len; this.idle = 0; }); }
  tracing(x, y, first) {
    const w = this.w, a = w.path(0), k = 1 + Math.min(4, w.miss) * .16, dx = x - a[0], dy = y - a[1], along = (dx * w.ux + dy * w.uy) / w.len, off = Math.abs(dx * w.uy - dy * w.ux);
    if (first) { if (w.loose ? Math.hypot(x - (a[0] + w.ux * w.len / 2), y - (a[1] + w.uy * w.len / 2)) > w.start * k : off > w.width * k || Math.abs(along) * w.len > w.start * k) return false; w.down = true; w.p0 = along; w.off0 = off; this.idle = 0; if (w.touch) w.touch(); return true; }
    if (!w.down) return; const p = clamp(w.loose ? along - w.p0 : along - Math.max(0, w.p0) * (1 - along), 0, 1); if (off - (w.loose ? w.off0 : 0) > w.width * k) { w.down = false; w.miss++; this.idle = 2.5; if (w.slip) w.slip(w.p); this.ease(w, 0); return; }
    if (p > w.p) { w.p = Math.min(p, w.p + .34); this.idle = 0; if (w.on) w.on(w.p, x, y); if (w.p >= .93) { if (w.on) w.on(1, x, y); this.answer(true); } }
  }
  ease(w, to) { const go = () => { if (this.w !== w || w.down) return; w.p = Math.max(to, w.p - .09); if (w.on) w.on(w.p); if (w.p > to) this.wait(.016).then(go); }; go(); }
  // A spot to press: a tap counts when it lands on the star.
  tapAt(x, y, r = 64, o = {}) { const p = this.spot && !this.spot.gone ? this.spot : this.spot = this.add(new Prop(null, x, y, { z: 22, a: 0, paint(g, q) { starSpot(g, q.t, r); } })); Object.assign(p, { x, y, w: r * 2 - 24, h: r * 2 - 24 }); this.to(p, { a: 1 }, .2); return this.tapOn(p, { hint: p, wrong: o.wrong }).then(() => { this.to(p, { a: 0 }, .1); }); }
  answer(v) { const w = this.w; if (!w) return; this.w = null; this.idle = 0; if (w.list) for (const q of w.list) if ('glowTo' in q) q.glowTo = 0; w.ok(v); }
  progress(d, x, y) {
    const w = this.w; if (!w || w.kind !== 'stroke') return; w.got = Math.min(w.need, w.got + d); w.snd += d; this.idle = 0; if (w.sound && w.snd > w.gap) { w.snd = 0; Sound.sfx(w.sound, { pan: (x - 400) / 700 }); }
    if (w.on) w.on(w.got / w.need, d, x, y); if (w.got >= w.need) this.answer(true);
  }
  press(id, x, y) {
    this.touch.set(id, { x, y, x0: x, y0: y }); this.puff(null, x, y, { ring: true, life: .42, s: .5, s1: 1.5, z: 90 }); const w = this.w;
    if (w && w.kind === 'tap') { let best = null, d = Infinity; for (const q of w.list) { const f = q.far(x, y); if (f < d) { d = f; best = q; } } if (best) return this.answer(best); if (w.wrong && w.wrong(x, y)) return; }
    if (w && w.kind === 'drag') { if (w.held) return; let best = null, d = Infinity; for (const q of w.list) { const f = q.far(x, y); if (f < d) { d = f; best = q; } } if (best) return this.hold(id, best, x, y); }
    if (w && w.kind === 'trace') { if (w.down) return; w.id = id; if (this.tracing(x, y, true)) return; }
    if (w && w.kind === 'stroke') { w.down = true; w.x = x; w.y = y; w.ang = null; if (w.tap) this.progress(w.need * w.tap, x, y); return; }
    if (this.pokeT <= 0) for (const a of [...this.items].reverse()) if (a instanceof Actor && !a.busy && a.hit(x, y) && !(a.counter && y > 452)) { a.act('trick'); this.pokeT = a.gest.d + .4; this.noise(a, 'trick'); this.hearts(a.headAt().x, a.headAt().y - 70, 3); return; }
    if (w && w.kind === 'tap' && w.hint && w.hint.wobble) w.hint.wobble(.6);
  }
  move(id, x, y) {
    const p = this.touch.get(id); if (!p) return; const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 1) return; p.x = x; p.y = y; const w = this.w; if (!w) return;
    if (w.kind === 'drag') { if (w.held && w.id === id) { w.x = x; w.y = y; w.far = Math.max(w.far, Math.hypot(x - w.x0, y - w.y0)); this.idle = 0; } return; }
    if (w.kind === 'trace') { if (w.id === id || !w.down) { w.id = id; if (w.down) this.tracing(x, y); else if (this.touch.has(id)) this.tracing(x, y, true); } return; }
    if (w.kind !== 'stroke') return; w.down = true; w.x = x; w.y = y;
    // stirring counts when the finger really goes round the middle, inside the bowl
    if (w.way === 'circle') { const z = w.zone, u = (x - z.x) / z.rx, v = (y - z.y) / z.ry, q = Math.hypot(u, v), a = Math.atan2(v, u); if (q > 1.45 || q < .16) { w.ang = null; return; } if (w.ang !== null && w.ang !== undefined) { let t = a - w.ang; t -= Math.round(t / TAU) * TAU; w.turn = (w.turn || 0) * .9 + t; if (Math.abs(t) < 1.2 && Math.abs(w.turn) > .05) this.progress(Math.min(Math.abs(t), .5) * CIRCLE, x, y); } w.ang = a; return; }
    if (w.way === 'any' && Math.hypot((x - w.zone.x) / w.zone.rx, (y - w.zone.y) / w.zone.ry) > 1.4) return;
    const v = { up: -dy, down: dy, left: -dx, right: dx }[w.way], gain = v === undefined ? d : Math.max(0, v); if (gain > 0) this.progress(Math.min(gain, 120), x, y);
  }
  release(id) { this.touch.delete(id); const w = this.w; if (!w) return; if (w.kind === 'drag') { if (w.held && w.id === id) this.letGo(); return; } if (w.kind === 'trace') { if (w.down && w.id === id) { w.down = false; if (w.p < .93) { if (w.p > .12) this.idle = 2.5; this.ease(w, 0); } } return; } if (!this.touch.size) w.down = false; }
  // ---- friends: a gesture, a face and a noise together
  react(a, kind, o = {}) { a.act({ hello: 'wave', happy: 'cheer', wow: 'wow', giggle: 'giggle', munch: 'eat', sleepy: 'yawn', purr: 'tummy', hot: 'fan' }[kind] || kind, o); if (!o.quiet) this.noise(a, kind, o.vol); }
  noise(a, kind, vol = 1) { Sound.sfx(a.id + '_' + kind, { vol, pan: clamp((a.x - 400) / 620, -1, 1), vary: .05, gap: .3 }); if (kind !== 'munch' && kind !== 'purr') a.voiceT = .5; }
  // ---- each frame
  update(dt) {
    this.t += dt; this.pokeT -= dt;
    for (const w of [...this.tw]) { w.t += dt; const k = Math.min(1, w.t / w.sec), e = w.ease(k); for (const n of w.keys) w.o[n] = w.from[n] + (w.props[n] - w.from[n]) * e; if (k >= 1) { const i = this.tw.indexOf(w); if (i >= 0) this.tw.splice(i, 1); w.ok(); } }
    for (const m of [...this.tm]) { if (m.dead) { this.tm.splice(this.tm.indexOf(m), 1); continue; } if (m.rep) { m.t += dt; if (m.t >= m.sec) { m.t -= m.sec; m.fn(); } } else if ((m.t -= dt) <= 0) { this.tm.splice(this.tm.indexOf(m), 1); m.ok(); } }
    for (const o of [...this.items]) { if (o.fly) o.fly(); o.update(dt); }
    for (const p of this.fx) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } this.fx = this.fx.filter(p => p.t < p.life);
    { const w = this.w, q = w && w.kind === 'drag' && w.held; if (q) { w.k = Math.min(1, w.k + dt * 9); const e = w.k, tx = w.x + w.gx * (1 - e) + w.dx * e, ty = w.y + w.gy * (1 - e) + w.dy * e; q.x += (tx - q.x) * Math.min(1, dt * 34); q.y += (ty - q.y) * Math.min(1, dt * 34); if (w.over) w.over(q, this.inside(q), dt); } }
    if (this.tick) this.tick(dt); this.help(dt);
  }
  // After a pause a hand shows the move, and then the narrator says it again.
  help(dt) {
    const w = this.w, h = this.hand; if (!w || w.quiet) { h.a = Math.max(0, h.a - dt * 5); this.idle = 0; return; }
    if (!Sound.speaking && !w.held) this.idle += dt; const show = this.idle > (this.asks ? 2 : 4) && !this.touch.size; h.a = clamp(h.a + (show ? dt * 3 : -dt * 6), 0, 1); h.p += dt; if (!show && h.a <= 0) h.p = 0;
    if (this.idle > 9.5 && this.line && !Sound.speaking) { this.idle = 0; this.asks++; Sound.say(this.line); }
    if (w.kind === 'tap') { const c = w.hint.mid ? w.hint.mid() : w.hint, k = (h.p % 1.25) / 1.25, push = k < .5 ? 1 - Ease.io(k * 2) : Ease.io(k * 2 - 1); h.x = c.x + 8 + push * 26; h.y = c.y + 10 + push * 40; h.s = 1 + push * .08; h.ring = k > .46 && k < .85 ? (k - .46) / .39 : 0; h.rx = c.x + 8; h.ry = c.y + 10; }
    else if (w.kind === 'drag' || w.kind === 'trace') { const k = h.p / 2 % 1, e = Ease.io(clamp((k - .16) / .58, 0, 1)), q = w.hint, a = w.kind === 'drag' ? q.mid() : (([x, y]) => ({ x, y }))(w.path(0)), t = w.kind === 'drag' ? w.to(q) : (([x, y]) => ({ x, y }))(w.path(1)); h.x = a.x + (t.x - a.x) * e + 8; h.y = a.y + (t.y - a.y) * e + 10; h.s = k < .1 ? 1.1 - k : k > .8 ? 1 + (k - .8) * .5 : 1; h.ring = k > .04 && k < .16 ? (k - .04) / .12 : 0; h.rx = a.x + 8; h.ry = a.y + 10; h.f = Math.min(1, k * 14, (1 - k) * 9); }
    else { const z = w.zone, k = h.p / 1.7 % 1, e = Ease.io(k), fade = Math.min(1, Math.min(k, 1 - k) * 7); h.ring = 0; h.s = 1; h.f = 1; if (w.way === 'circle') { h.x = z.x + Math.cos(h.p * 3.4) * z.rx * .7; h.y = z.y + Math.sin(h.p * 3.4) * z.ry * .7; } else if (w.way === 'any') { h.x = z.x + Math.sin(h.p * 5.2) * z.rx * .6; h.y = z.y + Math.sin(h.p * 2.6) * z.ry * .2; } else { const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[w.way]; h.x = z.x + v[0] * z.rx * (e * 1.6 - .8); h.y = z.y + v[1] * z.ry * (e * 1.6 - .8); h.f = fade; } }
  }
  draw(g) {
    const { S, dpr, L, T, vw, vh } = View; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back, 0, 0); g.setTransform(S * dpr, 0, 0, S * dpr, -L * S * dpr, -T * S * dpr);
    if (this.tint && this.tint.a > .003) { g.globalAlpha = this.tint.a; g.fillStyle = this.tint.c; g.fillRect(L - 2, T - 2, vw + 4, vh + 4); g.globalAlpha = 1; }
    let k = 0; const fx = [...this.fx].sort((a, b) => a.z - b.z), upTo = z => { while (k < fx.length && fx[k].z < z) this.puffDraw(g, fx[k++]); };
    for (const o of this.items) {
      upTo(o.z); if (!o.counter) { o.draw(g); continue; }
      g.save(); g.beginPath(); g.rect(L - 60, T - 200, vw + 120, 452 - T + 200); g.clip(); o.draw(g); g.restore();                      // a friend who stands behind the worktop
      const paw = ART[o.id + '_paw']; for (const m of [-1, 1]) { const arm = m < 0 ? o.armL : o.armR; if (o.alpha > .5 && Math.abs(arm - .14) < .5 && !o.noPaws && o.hidePaw !== m) { Shade.spot(g, o.x + m * 84 * o.s + 9, 474, 56 * o.s / .74, 17, .5); paw.draw(g, o.x + m * 84 * o.s, 455 + (o.hopT > 0 ? -6 : 0), .72 * o.s); } }
    }
    upTo(1e9); if (this.strip) this.strip.draw(g);
    const h = this.hand; if (h.a > .01) { if (h.ring) { g.globalAlpha = h.a * (1 - h.ring) * .9; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(h.rx, h.ry, 18 + h.ring * 46, 0, TAU); g.stroke(); } g.globalAlpha = h.a * (this.w && this.w.kind !== 'tap' ? h.f ?? 1 : 1); ART.hand.draw(g, h.x, h.y, .82 * h.s); g.globalAlpha = 1; }
  }
  puffDraw(g, p) {
    const k = p.t / p.life, s = p.s1 === null ? p.s : p.s + (p.s1 - p.s) * k, a = p.a * Math.min(1, (1 - k) / p.fade) * Math.min(1, p.t / .06); g.globalAlpha = Math.max(0, a);
    if (p.ring) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 34 * s, 0, TAU); g.stroke(); } else if (p.dot) { g.fillStyle = p.dot; g.beginPath(); g.ellipse(p.x, p.y, 3.4 * s, 3.4 * s * (p.long || 1), p.r, 0, TAU); g.fill(); } else if (ART[p.pic]) { g.save(); g.translate(p.x, p.y); g.rotate(p.r); ART[p.pic].draw(g, 0, 0, p.flip ? -s : s, s); g.restore(); }
    g.globalAlpha = 1;
  }
}

// ---- the star that shows the right place: over the pan for a drag, at the end of a line, round the bowl for stirring
// It is golden and has a small face, so that a child can tell it from the sparkles. On the clock it sleeps until it is time.
const starPic = {}; function star(g, x, y, k = 1, asleep = false) {
  const key = asleep ? 'zz' : 'on'; let c = starPic[key];
  if (!c) {
    c = starPic[key] = document.createElement('canvas'); c.width = c.height = 330; const q = c.getContext('2d'); q.scale(3, 3); q.translate(55, 57); q.lineJoin = q.lineCap = 'round';
    const path = () => { q.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 19 : 35; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); }, skin = q.createLinearGradient(-20, -40, 18, 36); for (const [o, v] of [[0, '#fff2a0'], [.42, '#ffd23c'], [.8, '#ffb01f'], [1, '#f58f12']]) skin.addColorStop(o, v);
    q.save(); q.shadowColor = 'rgba(80,36,0,.5)'; q.shadowBlur = 14; q.shadowOffsetY = 7; path(); q.strokeStyle = '#a4501a'; q.lineWidth = 21; q.stroke(); q.restore(); path(); q.strokeStyle = '#fffbe6'; q.lineWidth = 16; q.stroke(); path(); q.strokeStyle = q.fillStyle = skin; q.lineWidth = 9; q.stroke(); q.fill();
    q.fillStyle = 'rgba(255,255,255,.6)'; q.beginPath(); q.ellipse(-10, -17, 3.4, 8, .5, 0, TAU); q.fill(); q.fillStyle = 'rgba(244,110,70,.42)'; for (const m of [-1, 1]) { q.beginPath(); q.ellipse(m * 13, 7, 4.4, 3, 0, 0, TAU); q.fill(); }
    q.strokeStyle = q.fillStyle = '#6b3512'; q.lineWidth = 2.5; for (const m of [-1, 1]) { q.beginPath(); if (asleep) { q.arc(m * 8, -1, 3.8, .25, Math.PI - .25); q.stroke(); } else { q.ellipse(m * 8, 0, 2.7, 3.7, 0, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(m * 8 + 1, -1.4, 1.1, 0, TAU); q.fill(); q.fillStyle = '#6b3512'; } } q.beginPath(); q.arc(0, asleep ? 9 : 5.4, asleep ? 1.9 : 4.6, asleep ? 0 : .3, asleep ? TAU : Math.PI - .3); asleep ? q.fill() : q.stroke();
  }
  g.drawImage(c, x - 55 * k, y - 57 * k, 110 * k, 110 * k);
}
// a dashed ring with a brown edge, so that it shows on pale dough as well as on dark pans
const dashes = (g, shape, c, w, dash, off) => { g.lineCap = 'round'; g.setLineDash(dash); g.lineDashOffset = off; g.strokeStyle = 'rgba(96,52,20,.42)'; g.lineWidth = w + 5; shape(); g.stroke(); g.strokeStyle = c; g.lineWidth = w; shape(); g.stroke(); g.setLineDash([]); };
const CIRCLE = 200, o_look = S => !S.w.hands;
function starSpot(g, t, r, k = 1) { const u = r * (1 + Math.sin(t * 5) * .05); g.save(); g.globalAlpha *= .92 * k; g.fillStyle = 'rgba(255,250,214,.55)'; g.beginPath(); g.arc(0, 0, u, 0, TAU); g.fill(); dashes(g, () => { g.beginPath(); g.arc(0, 0, u, 0, TAU); }, '#fff', 6, [15, 15], -t * 22); star(g, 0, 0, r / 78 * (1 + Math.sin(t * 5 + .6) * .09)); g.restore(); }
function markTick(m, dt) { const S = m.scene, w = S.w, on = w && w.mark && !w.quiet && (w.kind === 'drag' || w.kind === 'trace') || w && w.kind === 'stroke' && w.way === 'circle'; if (on) m.w = w; m.k = clamp(m.k + (on ? dt : -dt) * 4, 0, 1); m.t = (m.t || 0) + dt; const near = on && w.held && S.inside(w.held); m.near += ((near ? 1 : 0) - m.near) * Math.min(1, dt * 12); }
function markDraw(g, m) {
  const w = m.w; if (!w || m.k < .02) return; const t = m.t; g.save(); g.globalAlpha *= m.k;
  if (w.kind === 'drag') {
    const q = w.held || w.hint, c = w.to(q), n = m.near; if (w.ghost) w.ghost(g, q, m); g.translate(c.x, c.y); g.fillStyle = `rgba(255,250,214,${.2 + .3 * n})`; g.beginPath(); g.ellipse(0, 0, c.rx * .9, c.ry * .9, 0, 0, TAU); g.fill(); dashes(g, () => { g.beginPath(); g.ellipse(0, 0, c.rx * .9, c.ry * .9, 0, 0, TAU); }, n > .5 ? '#ffe27a' : '#fff', 6 + n * 4, [19, 19], -t * 26); star(g, 0, Math.sin(t * 4) * 5, (.84 + .36 * n) * (1 + Math.sin(t * 5) * .07));
  } else if (w.kind === 'trace') {
    const a = w.path(0), b = w.path(1), n = Math.max(3, Math.round(w.len / 25)); g.strokeStyle = 'rgba(96,52,20,.5)'; g.lineCap = 'round'; g.lineWidth = 13; g.setLineDash([1, w.len / n]); const line = () => { g.beginPath(); g.moveTo(...w.path(Math.min(.98, w.p))); for (let i = 1; i <= 12; i++) g.lineTo(...w.path(Math.max(w.p, i / 12))); g.stroke(); }; line(); g.strokeStyle = '#fff'; g.lineWidth = 8.5; line(); g.setLineDash([]);
    if (w.p < .06) { const u = 24 + Math.sin(t * 5) * 4; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(a[0], a[1], u + 12, 0, TAU); g.fill(); g.fillStyle = '#ff9d2e'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(a[0], a[1], u, 0, TAU); g.fill(); g.stroke(); } g.save(); g.translate(...b); star(g, 0, 0, .8 * (1 + Math.sin(t * 6) * .1)); g.restore();
  } else {
    // stirring: a dotted ring, with the star running just ahead of the finger
    const z = w.zone, k = .66, a = (w.down && w.ang != null ? w.ang : t * 1.5 % TAU) + ((w.turn || 1) < 0 ? -1 : 1) * (w.down ? .9 : 0); g.strokeStyle = 'rgba(96,52,20,.4)'; g.lineCap = 'round'; g.lineWidth = 12; g.setLineDash([1, 24]); const ring = () => { g.beginPath(); g.ellipse(z.x, z.y, z.rx * k, z.ry * k, 0, 0, TAU); g.stroke(); }; ring(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; ring(); g.setLineDash([]); star(g, z.x + Math.cos(a) * z.rx * k, z.y + Math.sin(a) * z.ry * k, .74 * (1 + Math.sin(t * 6) * .08));
  }
  g.restore();
}

// ---- a round window closes over one scene and opens on the next
const Wipe = { k: 0, to: 0, x: 400, y: 400, done: null };
function wipeDraw(g, dt) {
  const w = Wipe; if (w.k !== w.to) { w.k = clamp(w.k + Math.sign(w.to - w.k) * dt / .48, 0, 1); if (w.k === w.to && w.done) { const d = w.done; w.done = null; d(); } } if (w.k <= 0) return;
  const { S, dpr, L, T, vw, vh } = View; g.setTransform(S * dpr, 0, 0, S * dpr, -L * S * dpr, -T * S * dpr); g.globalAlpha = 1; const r = Math.hypot(vw, vh) * .72 * (1 - Ease.io(w.k)); g.fillStyle = '#2f7f74'; g.beginPath(); g.rect(L - 4, T - 4, vw + 8, vh + 8); if (r > 1) g.arc(w.x, w.y, r, 0, TAU, true); g.fill();
  if (r > 1) { g.strokeStyle = '#ffe9b8'; g.lineWidth = 13; g.beginPath(); g.arc(w.x, w.y, r, 0, TAU); g.stroke(); }
}
const wipe = (to, x = 400, y = 400) => new Promise(ok => { Object.assign(Wipe, { to, x, y, done: ok }); if (Wipe.k === to) { Wipe.done = null; ok(); } });

function frame(now) {
  const dt = Math.min(.05, Math.max(.001, (now - clockLast) / 1000)); clockLast = now;
  if (scene) { try { scene.update(dt); scene.draw(cx); } catch (e) { console.error('frame', e); } } else { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2f7f74'; cx.fillRect(0, 0, cv.width, cv.height); }
  wipeDraw(cx, dt); requestAnimationFrame(frame);
}

// ---- touch: every finger counts, because small hands often rest on the screen
const at = e => [e.clientX / View.S + View.L, e.clientY / View.S + View.T];
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (scene && Wipe.k < .5) scene.press(e.pointerId, ...at(e)); });
cv.addEventListener('pointermove', e => { if (!scene) return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of list.length ? list : [e]) scene.move(e.pointerId, ...at(q)); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(n, e => { if (scene) scene.release(e.pointerId); });
for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250)); if (window.ResizeObserver) new ResizeObserver(() => { if (document.documentElement.clientWidth !== View.w || window.innerHeight !== View.h) layout(); }).observe(document.documentElement);

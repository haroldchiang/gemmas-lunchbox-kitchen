// The stage: layout, drawing loop, touch, movement, particles and gentle hints.
const cv = document.getElementById('stage'), cx = cv.getContext('2d', { alpha: false });
const back = document.createElement('canvas'), bx = back.getContext('2d', { alpha: false });
// L, R, T and B are the edges of the whole picture; l, r, t and b are the edges of the part where a finger may have to touch.
const View = { w: 0, h: 0, dpr: 1, S: 1, L: 0, R: 800, T: 0, B: 760, l: 0, r: 800, t: 0, b: 760, vw: 800, vh: 760, wide: true };
const Ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, lin: t => t, back: t => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2, soft: t => .5 - Math.cos(t * Math.PI) / 2 };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
let scene = null, clockLast = 0, beat = 1 / 60;                          // beat: seconds since the picture before this one
// a movement that comes nearer by the part k in every sixtieth of a second, however many pictures there are
const soft = (k, dt) => 1 - (1 - k) ** (dt * 60);

// ---- The whole game is meant to calm. These few numbers set its pace: how many stars fly and how fast, how high the friends hop, and how long it is quiet before the narrator asks for the next thing.
const CALM = {
  few: .55,    // so many of the stars and hearts are left; 1 would be all of them
  fly: .62,    // how fast they fly,
  fall: .18,   // how much they are pulled down,
  stay: 1.7,   // and how much longer they stay
  hop: .62,    // how high a friend hops,
  land: 1.6,   // and how soon the hop is over; 2.3 is a quick one
  move: .84,   // the speed of a gesture
  habit: 1.7,  // how much longer a friend waits before the next little habit
  breath: .78, // how fast the friends breathe
  wipe: .8,    // seconds in which the round window closes, or opens
  cross: 820,  // nothing crosses the stage faster than so many units in a second; the stage is 800 wide
  pause: .6,   // seconds of quiet before the narrator asks for something
};

// The rim. A tablet keeps the edges of its screen for itself: a finger that comes down there can open the Dock, another app, the controls or the page before.
// So everything that has to be touched stands inside a rim, in points on the screen, and only the background goes on to the edge. The narrator's words stand at the foot of it.
const Rim = { probe: document.body.appendChild(Object.assign(document.createElement('i'), { ariaHidden: 'true' })) };
Rim.probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
function rim(w, h) { const q = getComputedStyle(Rim.probe), px = n => parseFloat(q[n]) || 0; Rim.side = Math.max(clamp(w * .03, 12, 30), px('paddingLeft') + 10, px('paddingRight') + 10); Rim.head = Math.max(clamp(h * .017, 6, 14), px('paddingTop')); Rim.foot = Math.max(clamp(h * .086, 34, 64), px('paddingBottom') + 40); }
// Inside the rim an area of 800 by 760 units is always in view. A wider or taller screen shows more of the picture round it.
function layout() {
  const box = document.documentElement, w = Math.max(240, box.clientWidth), h = Math.max(240, window.innerHeight || box.clientHeight), dpr = Math.min(2, window.devicePixelRatio || 1);
  rim(w, h); const { side, head, foot } = Rim, S = Math.min((w - 2 * side) / 800, (h - head - foot) / 760), vw = w / S, vh = h / S, more = (h - head - foot) / S - 760, L = 400 - vw / 2, R = 400 + vw / 2, t = -more * .66, b = 760 + more * .34;
  Object.assign(View, { w, h, dpr, S, vw, vh, L, R, l: L + side / S, r: R - side / S, t, b, T: t - head / S, B: b + foot / S, wide: vw > 1060 });
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr); for (const c of [cv, back]) if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } cv.style.width = w + 'px'; cv.style.height = h + 'px';      // a new size empties the picture, so it is only set when it has changed: otherwise the screen would be black for one frame at every new scene
  paintBack(); if (scene && scene.place) scene.place(); Nap.again();
}
function paintBack() {
  const { S, dpr, L, T, B, vw } = View, a = scene && ART[scene.bg]; bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = '#e8d3ac'; bx.fillRect(0, 0, back.width, back.height); if (!a) return;
  const f = Math.max(1, (vw + 4) / 1760, (454 - T) / 740, (B + 4 - 450) / 580), k = S * dpr; bx.setTransform(k * f, 0, 0, k * f, (400 - 400 * f - L) * k, (450 - 450 * f - T) * k); a.draw(bx, -480 + a.ax, -290 + a.ay);
  if (scene.counter && ART[scene.counter]) ART[scene.counter].draw(bx, 400, 450);
  bx.setTransform(k, 0, 0, k, -L * k, -T * k); Shade.room(bx, scene);
}
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,250,200,.95)'); q.addColorStop(.55, 'rgba(255,232,130,.5)'); q.addColorStop(1, 'rgba(255,220,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return c; })();

// ---- How forgiving the game is. A little finger seldom lands where it aims, wanders on the way and lifts too soon, so every place reaches well beyond what is drawn.
// Lengths are in stage units. On a 10.9-inch iPad held sideways, about 59 of them are 1 cm.
const EASY = {
  reach: 48,   // a tap or a pick-up counts this far outside the thing itself
  least: 92,   // and never less than this far from its middle, in points on the screen
  more: 38,    // each tap that misses adds this much
  drop: 44,    // a thing may be let go this far outside its place
  ring: 20,    // and the ring that shows the place is this much larger than the place
  grow: .25,   // each miss makes a place, or the lane along a line, a quarter larger
  lane: 128,   // a finger may be this far beside a line
  start: 166,  // and may start this far before it
};

// Anything that stands on the stage: a picture, or a small painting made by code.
class Prop {
  constructor(pic, x, y, p) { Object.assign(this, { pic, x, y, s: 1, sx: 1, sy: 1, r: 0, a: 1, z: 0, glow: 0, glowTo: 0, bob: 0, wob: 0, squash: 0, sqV: 0, t: Math.random() * 9, pad: 0, paint: null, over: null }, p); }
  get art() { return ART[this.wear || this.pic]; }
  box() { const a = this.art, w = this.w || (a ? a.w : 160), h = this.h || (a ? a.h : 160), left = this.w ? w / 2 : a ? a.ax : 80, ax = this.sx < 0 ? w - left : left, ay = this.w ? h / 2 : a ? a.ay : 80, s = this.s; return { x0: this.x - ax * s, y0: this.y - ay * s, x1: this.x + (w - ax) * s, y1: this.y + (h - ay) * s }; }
  mid() { const b = this.box(); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; }
  // how far a finger is from the thing: up to 1 on the thing itself, a little more beside it, and Infinity when it is out of reach
  far(x, y, more = 0) {
    const b = this.box(), c = this.mid(), hw = Math.max(1, (b.x1 - b.x0) / 2), hh = Math.max(1, (b.y1 - b.y0) / 2), dx = Math.abs(x - c.x), dy = Math.abs(y - c.y); if (dx <= hw && dy <= hh) return Math.hypot(dx / hw, dy / hh) / 1.42;
    const u = Math.max(0, dx - hw), v = Math.max(0, dy - hh), least = EASY.least / View.S, r = EASY.reach + this.pad + more; return u <= Math.max(r, least - hw) && v <= Math.max(r, least - hh) ? 1 + Math.hypot(u, v) / 1000 : Infinity;
  }
  wobble(k = 1) { this.wob = k; return this; }
  squish(k = 3) { this.sqV = -k; return this; }
  update(dt) {
    this.t += dt; this.wob = Math.max(0, this.wob - dt * 1.7); this.glow += (this.glowTo - this.glow) * (1 - Math.exp(-dt * 5));
    this.sqV += (-this.squash * 230 - this.sqV * 13) * dt; this.squash = clamp(this.squash + this.sqV * dt, -.3, .3); if (this.tick) this.tick(dt);
  }
  draw(g) {
    if (this.a <= .003) return; g.save(); g.globalAlpha *= this.a; Shade.prop(g, this);
    if (this.glow > .02) { const c = this.mid(), b = this.box(), k = (1.5 + Math.sin(this.t * 2.6) * .1) * Math.max(b.x1 - b.x0, b.y1 - b.y0, 120) * .62; const old = g.globalAlpha; g.globalAlpha = old * this.glow * (.72 + Math.sin(this.t * 2.6) * .2); g.drawImage(glow, c.x - k, c.y - k, 2 * k, 2 * k); g.globalAlpha = old; }
    g.translate(this.x, this.y + (this.bob ? Math.sin(this.t * 3.2) * this.bob : 0)); g.rotate(this.r + Math.sin(this.wob * 17) * .1 * this.wob); g.scale(this.s * this.sx * (1 - this.squash * .7), this.s * this.sy * (1 + this.squash));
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
    sec = Math.max(sec, Math.hypot('x' in props ? props.x - o.x : 0, 'y' in props ? props.y - o.y : 0) / CALM.cross || 0);
    return new Promise(ok => { const keys = Object.keys(props); this.tw = this.tw.filter(w => { if (w.o !== o || !w.keys.some(k => keys.includes(k))) return true; w.ok(); return false; }); const from = {}; for (const k of keys) from[k] = o[k]; this.tw.push({ o, props, keys, from, t: 0, sec: Math.max(.001, sec), ease, ok }); });
  }
  arc(o, x, y, sec = .6, high = 120, more = {}) { const x0 = o.x, y0 = o.y; sec = Math.max(sec, Math.hypot(x - x0, y - y0) / CALM.cross); o.goal = { x, y }; const c = { k: 0 }; const p = this.to(c, { k: 1 }, sec, Ease.soft); o.fly = () => { o.x = x0 + (x - x0) * c.k; o.y = y0 + (y - y0) * c.k - Math.sin(c.k * Math.PI) * high; }; if (Object.keys(more).length) this.to(o, more, sec); return p.then(() => { o.x = x; o.y = y; o.fly = o.goal = null; }); }
  wait(sec) { return new Promise(ok => this.tm.push({ t: sec, ok })); }
  every(sec, fn) { const me = { t: 0, sec, fn, rep: true }; this.tm.push(me); me.stop = () => { me.dead = true; }; return me; }
  // ---- narrator
  say(id, pause) { return this.over ? new Promise(() => {}) : Sound.say(id, pause); }                    // a remark. A scene that has been left (over) says no more, and whatever waits for its words waits for ever
  ask(id) { this.line = id; this.idle = 0; this.asks = 0; return this.say(id, CALM.pause); }     // an instruction, repeated if the child pauses
  // ---- particles
  puff(pic, x, y, p = {}) { this.fx.push(Object.assign({ pic, x, y, vx: 0, vy: 0, g: 0, life: 1, t: 0, s: 1, s1: null, r: 0, vr: 0, a: 1, z: 60, fade: .4 }, p)); if (this.fx.length > 260) this.fx.shift(); }
  // drops of water fall as water does. Stars and petals float out, slow down and fade
  burst(pic, x, y, n = 10, p = {}) { const wet = pic === 'fx_drop', m = wet || p.all ? n : Math.max(3, Math.round(n * CALM.few)); for (let i = 0; i < m; i++) { const a = i / m * TAU + rand(-.3, .3), v = rand(.6, 1.1) * (p.v || 260) * (wet ? 1 : CALM.fly), g = p.g ?? 380; this.puff(pic, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - (p.up || 60) * (wet ? 1 : CALM.fly), life: rand(.7, 1.1), s: rand(.4, .9) * (p.s || 1), z: p.z || 60, ...(wet ? { g, vr: rand(-4, 4) } : { g: g * CALM.fall, vr: rand(-1.2, 1.2), life: rand(.8, 1.1) * CALM.stay, drag: 1.3, rise: .25, fade: .7 }) }); } }
  steam(x, y, w = 60, s = 1) { this.puff('fx_steam', x + rand(-w, w), y + rand(-8, 8), { vx: rand(-10, 10), vy: rand(-80, -50), life: rand(1.6, 2.4), s: rand(.5, .9) * s, s1: rand(1.3, 1.9) * s, a: .62, fade: .6, z: 55 }); }
  stars(x, y, n = 12) { this.burst('fx_star', x, y, n, { s: .85 }); }
  hearts(x, y, n = 4) { for (let i = 0; i < Math.max(1, Math.round(n * CALM.few)); i++) this.puff('fx_heart', x + rand(-50, 50), y + rand(-20, 20), { vx: rand(-14, 14), vy: rand(-72, -46), life: rand(1.1, 1.5) * CALM.stay, s: rand(.4, .75), vr: rand(-.3, .3), rise: .25, fade: .6 }); }
  // ---- waiting for the child
  // the nearest thing in reach of a finger
  nearest(list, x, y, more = 0, most = Infinity) { let best = null, d = Infinity; for (const q of list) { const f = q.far(x, y, more); if (f < d && f <= most) { d = f; best = q; } } return best && { q: best, d }; }
  tapOn(list, o = {}) { list = [].concat(list); return new Promise(ok => { this.w = { kind: 'tap', list, ok, hint: o.hint || list[0], wrong: o.wrong, quiet: o.quiet, accept: o.accept, miss: 0 }; if (!o.quiet) for (const q of list) if ((o.hint ? q === o.hint : true) && 'glowTo' in q) q.glowTo = .55; this.idle = 0; }); }
  stroke(o) { return new Promise(ok => { this.w = Object.assign({ kind: 'stroke', way: 'any', zone: { x: 400, y: 600, rx: 210, ry: 110 }, need: 1200, got: 0, snd: 0, gap: 170, ok, x: o.zone ? o.zone.x : 400, y: o.zone ? o.zone.y : 600, on: null, down: false }, o); this.idle = 0; }); }
  // Dragging: the child moves one of the things to a place and lets go. A miss slides home, and each miss makes the place a little more forgiving.
  // o.to is { x, y, rx, ry }, or a function that gives the place for each thing. o.over(thing, inside, dt) runs while it is held; o.let(thing, inside) decides what happens when it is let go.
  // o.calm(thing) gives the seconds after which a thing that is held still over the place goes in by itself; 0 is never.
  dragTo(list, o) {
    list = [].concat(list); for (const q of list) if (!q.home) q.home = this.restOf(q);
    return new Promise(ok => { this.w = { kind: 'drag', list, ok, hint: o.hint || list[0], to: typeof o.to === 'function' ? o.to : () => o.to, ghost: o.ghost, over: o.over, let: o.let, calm: o.calm, hands: o.hands, mark: o.mark !== false, held: null, miss: 0, vx: 0, vy: 0 }; this.idle = 0; });
  }
  // Where a thing comes to rest: the place it is still moving to, or else the place where it is. A thing that is taken while it comes in from outside must not go back there.
  restOf(q) { const h = { x: q.x, y: q.y, s: q.s, r: q.r, z: q.z }; for (const t of this.tw) if (t.o === q) for (const k of t.keys) if (k in h) h[k] = t.props[k]; return q.fly && q.goal ? Object.assign(h, q.goal) : h; }
  // and wherever that is, its middle stays in the picture, so that it can always be taken again
  inView(q, h) { const c = q.mid(), dx = c.x - q.x, dy = c.y - q.y, m = 60; return { ...h, x: clamp(h.x + dx, View.L + m, View.R - m) - dx, y: clamp(h.y + dy, View.T + m, View.B - m) - dy }; }
  hold(id, q, x, y) {
    const w = this.w, f = this.touch.get(id); if (f) f.w = null; this.tw = this.tw.filter(t => { if (t.o !== q || !t.keys.some(k => 'xyrs'.includes(k))) return true; t.ok(); return false; }); q.fly = null; q.lag = (q.lag || 0) + 1; const c = q.mid(), up = Math.min(56, (q.box().y1 - q.box().y0) * .3); w.held = q; w.id = id; w.far = 0; w.x0 = x; w.y0 = y; w.dx = q.x - c.x; w.dy = q.y - c.y - up; w.gx = q.x - x; w.gy = q.y - y; w.k = 0; w.x = w.px = x; w.y = w.py = y; w.vx = w.vy = 0;
    this.layer(q, 70); this.to(q, { s: q.home.s * 1.1, r: 0 }, .14); Sound.sfx('pop', { vol: .45, rate: 1.25 }); this.idle = 0; if (o_look(this)) for (const a of this.items) if (a instanceof Actor && a.counter) a.look(x, y);
  }
  // the place where a thing may be let go. It is larger than the ring that is drawn, and larger again after each miss, but it never reaches as far as the place the thing came from
  room(q) {
    const w = this.w, t = w.to(q), rx = Math.max(t.rx, 84) + EASY.drop, ry = Math.max(t.ry, 78) + EASY.drop, h = q.home, c = q.mid(); let k = 1 + Math.min(4, w.miss) * EASY.grow;
    if (h) k = Math.min(k, Math.max(.75 * Math.hypot((h.x + c.x - q.x - t.x) / rx, (h.y + c.y - q.y - t.y) / ry), Math.min(t.rx / rx, t.ry / ry))); return { x: t.x, y: t.y, rx: rx * k, ry: ry * k };
  }
  inside(q) { const w = this.w, t = this.room(q), c = q.mid(), f = (x, y) => Math.hypot((x - t.x) / t.rx, (y - t.y) / t.ry) <= 1; return f(c.x, c.y) || f(w.x, w.y); }
  // a quick flick towards the place carries the thing there
  thrown(q) { const w = this.w, v = Math.hypot(w.vx, w.vy); if (v < 600) return false; const t = this.room(q); for (let d = 30; d <= Math.min(360, v * .3); d += 15) if (Math.hypot((w.x + w.vx / v * d - t.x) / t.rx, (w.y + w.vy / v * d - t.y) / t.ry) <= .9) return true; return false; }
  letGo() {
    const w = this.w, q = w.held; if (!q) return; const inn = w.far > 30 && (this.inside(q) || this.thrown(q)); w.held = null; if (w.let) { const r = w.let(q, inn); if (r === 'stay') return; if (r === 'done') return this.answer(q); } else if (inn) return this.answer(q);
    if (w.far > 40) { w.miss++; this.idle = 1.5; this.linger(q); } else { this.idle = 4.2; q.squish && q.squish(1.6); this.slideHome(q); }
  }
  // let go on the way: the thing waits there for a moment, so that the finger can take it again and go on
  linger(q) { const n = q.lag = (q.lag || 0) + 1; this.wait(1.1).then(() => { if (!q.gone && q.lag === n) this.slideHome(q); }); }
  slideHome(q) { const h = this.inView(q, q.home); return this.to(q, { x: h.x, y: h.y, s: h.s, r: h.r }, .38, Ease.back).then(() => { if (!q.gone && !(this.w && this.w.held === q)) this.layer(q, h.z); }); }
  // Following a line: the finger starts near one end, or near the tool, and goes along to the star. o.path(p) gives the point for p from 0 to 1.
  // If it lifts or wanders off, the tool waits where it is, and the finger goes on from there: short strokes add up. A loose line can be drawn anywhere, as long as the way is right.
  // o.flip() turns the line round, for a finger that starts at the star.
  trace(o) { return new Promise(ok => { this.w = Object.assign({ kind: 'trace', ok, p: 0, on: null, slip: null, width: EASY.lane, start: EASY.start, down: false, miss: 0, mark: true }, o); this.lay(this.w); this.idle = 0; }); }
  lay(w) { const a = w.path(0), b = w.path(1); w.len = Math.hypot(b[0] - a[0], b[1] - a[1]); w.ux = (b[0] - a[0]) / w.len; w.uy = (b[1] - a[1]) / w.len; w.done = Math.max(.62, 1 - 44 / w.len); w.enough = clamp(1 - 75 / w.len, .45, .66); }
  tracing(x, y, first) {
    const w = this.w; if (w.ends) return true; let [ax, ay] = w.path(0), dx = x - ax, dy = y - ay, along = (dx * w.ux + dy * w.uy) / w.len; const k = 1 + Math.min(4, w.miss) * EASY.grow, wide = w.width * k, off = Math.abs(dx * w.uy - dy * w.ux);
    if (first) {
      if (w.loose) { if (Math.hypot(x - (ax + w.ux * w.len / 2), y - (ay + w.uy * w.len / 2)) > w.start * k) return false; }
      else {
        if (off > wide * .9 || along * w.len < -w.start * k || (along - 1) * w.len > w.start * k) return false;
        if (along > .62 && w.p < .05 && w.flip) { w.flip(); this.lay(w); along = 1 - along; } if (along > w.p + .62 * (1 - w.p)) return false;
      }
      w.down = true; w.p0 = w.p; w.a0 = w.last = along; w.off0 = off; this.idle = 0; if (w.touch) w.touch(); return true;
    }
    if (!w.down) return; if (off - (w.loose ? w.off0 : 0) > wide) { w.down = false; w.miss++; this.idle = 2.5; if (w.slip) w.slip(w.p); return; }
    const p = clamp(w.loose ? w.p + Math.max(0, along - w.last) : w.a0 > w.p0 ? w.p0 + (along - w.a0) * (1 - w.p0) / (1 - w.a0) : along, 0, 1); w.last = along;
    if (p > w.p) { w.p = Math.min(p, w.p + .34); this.idle = 0; if (w.on) w.on(w.p, x, y); if (w.p >= w.done) this.finish(w); }
  }
  // the last bit of a line goes by itself: from about 1 cm before the star while the finger moves, and from a little earlier when it lifts
  finish(w) { w.ends = true; w.down = false; const go = () => { if (this.w !== w) return; w.p = Math.min(1, w.p + beat * 4.8); if (w.on) w.on(w.p); if (w.p >= 1) this.answer(true); else this.wait(.001).then(go); }; go(); }
  // A spot to press: a tap counts when it lands on the star.
  tapAt(x, y, r = 78, o = {}) { const p = this.spot && !this.spot.gone ? this.spot : this.spot = this.add(new Prop(null, x, y, { z: 22, a: 0, paint(g, q) { starSpot(g, q.t, r); } })); Object.assign(p, { x, y, w: r * 2, h: r * 2 }); this.to(p, { a: 1 }, .2); return this.tapOn(p, { hint: p, wrong: o.wrong }).then(() => { this.to(p, { a: 0 }, .1); }); }
  answer(v) { const w = this.w; if (!w) return; this.w = null; this.idle = 0; if (w.list) for (const q of w.list) if ('glowTo' in q) q.glowTo = 0; w.ok(v); }
  progress(d, x, y) {
    const w = this.w; if (!w || w.kind !== 'stroke') return; w.got = Math.min(w.need, w.got + d); w.snd += d; this.idle = 0; if (w.sound && w.snd > w.gap) { w.snd = 0; Sound.sfx(w.sound, { pan: (x - 400) / 700 }); }
    if (w.on) w.on(w.got / w.need, d, x, y); if (w.got >= w.need) this.answer(true);
  }
  press(id, x, y) {
    Pace.touch(); this.touch.set(id, { x, y, x0: x, y0: y, w: this.w }); this.puff(null, x, y, { ring: true, life: .42, s: .5, s1: 1.5, z: 90 }); const w = this.w;
    if (w && w.kind === 'tap') { const got = this.nearest(w.list, x, y, (w.miss + (w.list.length < 2 ? 1 : 0)) * EASY.more); if (got && (!w.accept || w.accept(got.q, got.d))) return this.answer(got.q); if (w.wrong && w.wrong(x, y)) return; }
    if (w && w.kind === 'drag') { if (w.held) return; const got = this.nearest(w.list, x, y, w.list.length < 2 ? EASY.more : 0); if (got) return this.hold(id, got.q, x, y); }
    if (w && w.kind === 'trace') { if (w.down) return; w.id = id; if (this.tracing(x, y, true)) return; }
    if (w && w.kind === 'stroke') { w.down = true; w.x = x; w.y = y; w.ang = null; if (w.tap) this.progress(w.need * w.tap, x, y); return; }
    if (this.pokeT <= 0) for (const a of [...this.items].reverse()) if (a instanceof Actor && !a.busy && a.hit(x, y) && !(a.counter && y > 452)) { a.act('trick'); this.pokeT = a.gest.d + .4; this.noise(a, 'trick'); this.hearts(a.headAt().x, a.headAt().y - 70, 3); return; }
    if (w && w.kind === 'tap') { if (!w.timed) w.miss = Math.min(4, w.miss + 1); if (w.hint && w.hint.wobble) w.hint.wobble(.6); }
  }
  move(id, x, y) {
    const p = this.touch.get(id); if (!p) return; const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 1) return; if (Nap.on) Nap.wake(); else Pace.touch(); p.x = x; p.y = y; const w = this.w; if (!w) return;
    // a finger that came down beside a thing can still slide on to it
    if (w.kind === 'tap') { if (p.w === w && !w.timed && w.list.length < 3) { const got = this.nearest(w.list, x, y, 0, 1); if (got) this.answer(got.q); } return; }
    if (w.kind === 'drag') { if (w.held && w.id === id) { w.x = x; w.y = y; w.far = Math.max(w.far, Math.hypot(x - w.x0, y - w.y0)); this.idle = 0; } else if (!w.held && p.w === w) { const got = this.nearest(w.list, x, y, 0, 1); if (got) this.hold(id, got.q, x, y); } return; }
    if (w.kind === 'trace') { if (w.id === id || !w.down) { w.id = id; if (w.down) this.tracing(x, y); else if (this.touch.has(id)) this.tracing(x, y, true); } return; }
    if (w.kind !== 'stroke') return; w.down = true; w.x = x; w.y = y;
    // stirring counts most when the finger goes round the middle of the bowl. Going to and fro helps too, only less.
    if (w.way === 'circle') {
      const z = w.zone, u = (x - z.x) / z.rx, v = (y - z.y) / z.ry, q = Math.hypot(u, v), a = Math.atan2(v, u); if (q > 2.2) { w.ang = null; return; } let gain = q < 1.8 ? Math.min(d, 120) * .8 : 0;
      if (q < .08) w.ang = null; else { if (w.ang !== null && w.ang !== undefined) { let t = a - w.ang; t -= Math.round(t / TAU) * TAU; w.turn = (w.turn || 0) * .9 + t; if (Math.abs(t) < 1.2 && Math.abs(w.turn) > .05) gain = Math.max(gain, Math.min(Math.abs(t), .5) * CIRCLE); } w.ang = a; } if (gain > 0) this.progress(gain, x, y); return;
    }
    if (w.way === 'any' && Math.hypot((x - w.zone.x) / w.zone.rx, (y - w.zone.y) / w.zone.ry) > 2) return;
    const v = { up: -dy, down: dy, left: -dx, right: dx }[w.way], gain = v === undefined ? d : Math.max(d * .25, v); if (gain > 0) this.progress(Math.min(gain, 120), x, y);
  }
  release(id) { Pace.touch(); this.touch.delete(id); const w = this.w; if (!w) return; if (w.kind === 'drag') { if (w.held && w.id === id) this.letGo(); return; } if (w.kind === 'trace') { if (w.down && w.id === id) { w.down = false; if (w.p >= w.enough) this.finish(w); else if (w.p > .12) this.idle = 2.5; } return; } if (!this.touch.size) w.down = false; }
  // ---- friends: a gesture, a face and a noise together
  react(a, kind, o = {}) { a.act({ hello: 'wave', happy: 'cheer', wow: 'wow', giggle: 'giggle', munch: 'eat', sleepy: 'yawn', purr: 'tummy', hot: 'fan' }[kind] || kind, o); if (!o.quiet) this.noise(a, kind, o.vol, o.sure); }
  noise(a, kind, vol = 1, sure = kind === 'trick') { if (this.over) return; const heard = Sound.sfx(a.id + '_' + kind, { vol, pan: clamp((a.x - 400) / 620, -1, 1), vary: .05, gap: sure ? 0 : .3 }); if (heard !== false && kind !== 'munch' && kind !== 'purr') a.voiceT = .5; }
  // ---- each frame
  update(dt) {
    this.t += dt; this.pokeT -= dt;
    for (const w of [...this.tw]) { w.t += dt; const k = Math.min(1, w.t / w.sec), e = w.ease(k); for (const n of w.keys) w.o[n] = w.from[n] + (w.props[n] - w.from[n]) * e; if (k >= 1) { const i = this.tw.indexOf(w); if (i >= 0) this.tw.splice(i, 1); w.ok(); } }
    for (const m of [...this.tm]) { if (m.dead) { this.tm.splice(this.tm.indexOf(m), 1); continue; } if (m.rep) { m.t += dt; if (m.t >= m.sec) { m.t -= m.sec; m.fn(); } } else if ((m.t -= dt) <= 0) { this.tm.splice(this.tm.indexOf(m), 1); m.ok(); } }
    for (const o of [...this.items]) { if (o.fly) o.fly(); o.update(dt); }
    for (const p of this.fx) { p.t += dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } this.fx = this.fx.filter(p => p.t < p.life);
    if (this.w && this.w.kind === 'drag' && this.w.held && !this.touch.has(this.w.id)) this.letGo();
    { const w = this.w, q = w && w.kind === 'drag' && w.held; if (q) { const f = Math.min(1, dt * 14); w.vx += ((w.x - w.px) / dt - w.vx) * f; w.vy += ((w.y - w.py) / dt - w.vy) * f; w.px = w.x; w.py = w.y; w.k = Math.min(1, w.k + dt * 9); const e = w.k, tx = w.x + w.gx * (1 - e) + w.dx * e, ty = w.y + w.gy * (1 - e) + w.dy * e; q.x += (tx - q.x) * Math.min(1, dt * 34); q.y += (ty - q.y) * Math.min(1, dt * 34); if (w.over) w.over(q, this.inside(q), dt); if (w.calm && w.held === q) { const c = w.calm(q); q.still = c && w.far > 30 && Math.hypot(w.vx, w.vy) < 130 && this.inside(q) ? (q.still || 0) + dt : 0; if (q.still > c) { q.still = 0; this.letGo(); } } } }
    if (this.tick) this.tick(dt); this.help(dt);
  }
  // After a pause a hand shows the move, and then the narrator says it again.
  help(dt) {
    const w = this.w, h = this.hand; if (!w || w.quiet) { h.a = Math.max(0, h.a - dt * 5); this.idle = 0; return; }
    if (!Sound.speaking && !w.held) this.idle += dt; const show = this.idle > (this.asks ? 2 : 4) && !this.touch.size; h.a = clamp(h.a + (show ? dt * 3 : -dt * 6), 0, 1); h.p += dt; if (!show && h.a <= 0) h.p = 0;
    if (this.idle > 9.5 && this.line && !Sound.speaking) { this.idle = 0; this.asks++; this.say(this.line); }
    if (w.kind === 'tap') { const c = w.hint.mid ? w.hint.mid() : w.hint, k = (h.p % 1.25) / 1.25, push = k < .5 ? 1 - Ease.io(k * 2) : Ease.io(k * 2 - 1); h.x = c.x + 8 + push * 26; h.y = c.y + 10 + push * 40; h.s = 1 + push * .08; h.ring = k > .46 && k < .85 ? (k - .46) / .39 : 0; h.rx = c.x + 8; h.ry = c.y + 10; }
    else if (w.kind === 'drag' || w.kind === 'trace') { const k = h.p / 2 % 1, e = Ease.io(clamp((k - .16) / .58, 0, 1)), q = w.hint, a = w.kind === 'drag' ? q.mid() : (([x, y]) => ({ x, y }))(w.path(w.loose ? 0 : w.p)), t = w.kind === 'drag' ? w.to(q) : (([x, y]) => ({ x, y }))(w.path(1)); h.x = a.x + (t.x - a.x) * e + 8; h.y = a.y + (t.y - a.y) * e + 10; h.s = k < .1 ? 1.1 - k : k > .8 ? 1 + (k - .8) * .5 : 1; h.ring = k > .04 && k < .16 ? (k - .04) / .12 : 0; h.rx = a.x + 8; h.ry = a.y + 10; h.f = Math.min(1, k * 14, (1 - k) * 9); }
    else { const z = w.zone, k = h.p / 1.7 % 1, e = Ease.io(k), fade = Math.min(1, Math.min(k, 1 - k) * 7); h.ring = 0; h.s = 1; h.f = 1; if (w.way === 'circle') { h.x = z.x + Math.cos(h.p * 3.4) * z.rx * .7; h.y = z.y + Math.sin(h.p * 3.4) * z.ry * .7; } else if (w.way === 'any') { h.x = z.x + Math.sin(h.p * 5.2) * z.rx * .6; h.y = z.y + Math.sin(h.p * 2.6) * z.ry * .2; } else { const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[w.way]; h.x = z.x + v[0] * z.rx * (e * 1.6 - .8); h.y = z.y + v[1] * z.ry * (e * 1.6 - .8); h.f = fade; } }
  }
  draw(g) {
    const { S, dpr, L, T, vw, vh } = View; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back, 0, 0); g.setTransform(S * dpr, 0, 0, S * dpr, -L * S * dpr, -T * S * dpr);
    if (this.tint && this.tint.a > .003) { g.globalAlpha = this.tint.a; g.fillStyle = this.tint.c; g.fillRect(L - 2, T - 2, vw + 4, vh + 4); g.globalAlpha = 1; }
    let k = 0; const fx = [...this.fx].sort((a, b) => a.z - b.z), upTo = z => { while (k < fx.length && fx[k].z < z) this.puffDraw(g, fx[k++]); };
    for (const o of this.items) {
      upTo(o.z); if (!o.counter) { o.draw(g); continue; }
      o.front = this.items.filter(q => q.pic === o.id + '_mitt' && q.a > .05 && q.y - 110 * q.s < View.B).length;                       // how many of this friend's paws are at work at the front of the picture
      g.save(); g.beginPath(); g.rect(L - 60, T - 200, vw + 120, 452 - T + 200); g.clip(); o.draw(g); g.restore();                      // a friend who stands behind the worktop
      const paw = ART[o.id + '_paw']; for (const m of [-1, 1]) { const arm = m < 0 ? o.armL : o.armR; if (o.alpha > .5 && Math.abs(arm - .14) < .5 && !o.noPaws && !o.away(m)) { Shade.spot(g, o.x + m * 84 * o.s + 9, 474, 56 * o.s / .74, 17, .5); paw.draw(g, o.x + m * 84 * o.s, 455 + (o.hopT > 0 ? -6 : 0), .72 * o.s); } }
    }
    upTo(1e9); if (this.strip) this.strip.draw(g);
    const h = this.hand; if (h.a > .01) { if (h.ring) { g.globalAlpha = h.a * (1 - h.ring) * .9; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(h.rx, h.ry, 18 + h.ring * 46, 0, TAU); g.stroke(); } g.globalAlpha = h.a * (this.w && this.w.kind !== 'tap' ? h.f ?? 1 : 1); ART.hand.draw(g, h.x, h.y, .82 * h.s); g.globalAlpha = 1; }
  }
  puffDraw(g, p) {
    const k = p.t / p.life, s = p.s1 === null ? p.s : p.s + (p.s1 - p.s) * k, a = p.a * Math.min(1, (1 - k) / p.fade) * Math.min(1, p.t / (p.rise || .06)); g.globalAlpha = Math.max(0, a);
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
function starSpot(g, t, r, k = 1) { const u = r * (1 + Math.sin(t * 5) * .05); g.save(); g.globalAlpha *= .92 * k; g.fillStyle = 'rgba(255,250,214,.55)'; g.beginPath(); g.arc(0, 0, u, 0, TAU); g.fill(); dashes(g, () => { g.beginPath(); g.arc(0, 0, u, 0, TAU); }, '#fff', 6, [15, 15], -t * 22); star(g, 0, 0, r / 74 * (1 + Math.sin(t * 5 + .6) * .09)); g.restore(); }
function markTick(m, dt) { const S = m.scene, w = S.w, on = w && w.mark && !w.quiet && (w.kind === 'drag' || w.kind === 'trace') || w && w.kind === 'stroke' && w.way === 'circle'; if (on) m.w = w; m.k = clamp(m.k + (on ? dt : -dt) * 4, 0, 1); m.t = (m.t || 0) + dt; const near = on && w.held && S.inside(w.held); m.near += ((near ? 1 : 0) - m.near) * Math.min(1, dt * 12); }
function markDraw(g, m) {
  const w = m.w; if (!w || m.k < .02) return; const t = m.t; g.save(); g.globalAlpha *= m.k;
  if (w.kind === 'drag') {
    const q = w.held || w.hint, c = w.to(q), n = m.near, big = 1 + .1 * Math.min(4, w.miss), erx = Math.max(c.rx * .9 + EASY.ring, 98) * big, ery = Math.max(c.ry * .9 + EASY.ring, 88) * big; if (w.ghost) w.ghost(g, q, m); g.translate(c.x, c.y); g.fillStyle = `rgba(255,250,214,${.2 + .3 * n})`; g.beginPath(); g.ellipse(0, 0, erx, ery, 0, 0, TAU); g.fill(); dashes(g, () => { g.beginPath(); g.ellipse(0, 0, erx, ery, 0, 0, TAU); }, n > .5 ? '#ffe27a' : '#fff', 6 + n * 4, [19, 19], -t * 26); star(g, 0, Math.sin(t * 4) * 5, (1.06 + .34 * n) * (1 + Math.sin(t * 5) * .07));
  } else if (w.kind === 'trace') {
    const a = w.path(w.loose ? 0 : w.p), b = w.path(1), n = Math.max(3, Math.round(w.len / 25)); g.lineCap = 'round'; for (const [size, tone] of [[88, 'rgba(255,250,214,.2)'], [64, 'rgba(255,250,214,.2)']]) { g.strokeStyle = tone; g.lineWidth = size; g.beginPath(); g.moveTo(...a); for (let i = 1; i <= 12; i++) g.lineTo(...w.path(Math.max(w.p, i / 12))); g.stroke(); } g.strokeStyle = 'rgba(96,52,20,.5)'; g.lineWidth = 13; g.setLineDash([1, w.len / n]); const line = () => { g.beginPath(); g.moveTo(...w.path(Math.min(.98, w.p))); for (let i = 1; i <= 12; i++) g.lineTo(...w.path(Math.max(w.p, i / 12))); g.stroke(); }; line(); g.strokeStyle = '#fff'; g.lineWidth = 8.5; line(); g.setLineDash([]);
    if (!w.down && !w.ends) { const u = 30 + Math.sin(t * 5) * 4; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(a[0], a[1], u + 12, 0, TAU); g.fill(); g.fillStyle = '#ff9d2e'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(a[0], a[1], u, 0, TAU); g.fill(); g.stroke(); } g.save(); g.translate(...b); star(g, 0, 0, 1.04 * (1 + Math.sin(t * 6) * .1)); g.restore();
  } else {
    // stirring: a dotted ring, with the star running just ahead of the finger
    const z = w.zone, k = .66, a = (w.down && w.ang != null ? w.ang : t * 1.5 % TAU) + ((w.turn || 1) < 0 ? -1 : 1) * (w.down ? .9 : 0); g.strokeStyle = 'rgba(96,52,20,.4)'; g.lineCap = 'round'; g.lineWidth = 12; g.setLineDash([1, 24]); const ring = () => { g.beginPath(); g.ellipse(z.x, z.y, z.rx * k, z.ry * k, 0, 0, TAU); g.stroke(); }; ring(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; ring(); g.setLineDash([]); star(g, z.x + Math.cos(a) * z.rx * k, z.y + Math.sin(a) * z.ry * k, .96 * (1 + Math.sin(t * 6) * .08));
  }
  g.restore();
}

// ---- a round window closes over one scene and opens on the next
const Wipe = { k: 0, to: 0, x: 400, y: 400, done: null };
function wipeDraw(g, dt) {
  const w = Wipe; if (w.k !== w.to) { w.k = clamp(w.k + Math.sign(w.to - w.k) * dt / CALM.wipe, 0, 1); if (w.k === w.to && w.done) { const d = w.done; w.done = null; d(); } } if (w.k <= 0) return;
  const { S, dpr, L, T, vw, vh } = View; g.setTransform(S * dpr, 0, 0, S * dpr, -L * S * dpr, -T * S * dpr); g.globalAlpha = 1; const r = Math.hypot(vw, vh) * .72 * (1 - Ease.soft(w.k)); g.fillStyle = '#2f7f74'; g.beginPath(); g.rect(L - 4, T - 4, vw + 8, vh + 8); if (r > 1) g.arc(w.x, w.y, r, 0, TAU, true); g.fill();
  if (r > 1) { g.strokeStyle = '#ffe9b8'; g.lineWidth = 13; g.beginPath(); g.arc(w.x, w.y, r, 0, TAU); g.stroke(); }
}
const wipe = (to, x = 400, y = 400) => new Promise(ok => { Object.assign(Wipe, { to, x, y, done: ok }); if (Wipe.k === to) { Wipe.done = null; ok(); } });

// ---- How often the picture is painted. Painting is what empties the battery.
// Sixty pictures a second are only needed while a finger moves, or while something moves so fast that the eye would see the steps. The rest of the time thirty are enough: the friends breathe and the star twinkles just the same.
// Never more than sixty, also on a screen that could show 120. (In Low Power Mode the iPad itself allows a web page thirty.)
const Pace = {
  FAST: 60, CALM: 30, SLOW: 20, STILL: 2.5,                               // pictures a second
  tick: 1000 / 60, seen: [], heard: 0,                                    // the screen itself gives the beat: about every 17 milliseconds on most iPads, every 8 on an iPad Pro, and every 33 in Low Power Mode
  until: 0, last: 0, SLOWER: 20000,                                       // last: when the screen was touched for the last time. After twenty seconds without a touch twenty pictures are enough
  want(now) { return this.shut() ? this.STILL : now < this.until ? this.FAST : now - this.last < this.SLOWER ? this.CALM : this.SLOW; },
  // is it time for a picture? Always after a whole number of beats, so that the pictures come evenly, also when a beat is a little early or late
  due(now) {
    const d = now - this.heard, seen = this.seen; this.heard = now; if (d > 4 && d < 60 && seen.push(d) > 23) { this.tick = clamp(seen.sort((a, b) => a - b)[6], 6, 34); seen.length = 0; }
    return now - clockLast >= (Math.max(1, Math.round(1000 / this.want(now) / this.tick)) - .5) * this.tick;
  },
  // under the grown-ups' corner, or while the game asks whether to stop, everything waits
  shut: () => !el('parents').hidden || !el('ask').hidden,
  // a finger comes down, moves or lifts. One that only rests on the screen does not count
  touch() { this.last = performance.now(); this.until = this.last + 200; },
  // does anything move faster than 240 stage units (4 cm) a second?
  lively(S, dt) {
    let go = Wipe.k !== Wipe.to; const far = 240 * dt;
    for (const o of S.items) { const x = o.x || 0, y = (o.y || 0) - (o.hopT > 0 ? o.hopUp() * o.k : 0), s = o.s || 0, b = o.was; if (!b) o.was = { x, y, s }; else { if (!go && (o.a ?? o.alpha ?? 1) > .03 && (Math.abs(x - b.x) + Math.abs(y - b.y) > far || Math.abs(s - b.s) * 120 > far || o instanceof Actor && o.spin)) go = true; b.x = x; b.y = y; b.s = s; } }
    return go;
  },
};
function frame(now) {
  Nap.next = requestAnimationFrame(frame); if (!Pace.due(now)) return; const dt = beat = Math.min(.07, Math.max(.001, (now - clockLast) / 1000)), shut = Pace.shut(); clockLast = now;
  if (scene) { const S = scene; try { if (!shut) { S.update(dt); if (Pace.lively(S, dt)) Pace.until = Math.max(Pace.until, now + 120); UI.beat(S.t); } scene.draw(cx); } catch (e) { console.error('frame', e); } } else { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2f7f74'; cx.fillRect(0, 0, cv.width, cv.height); }
  wipeDraw(cx, shut ? 0 : dt); Nap.tick(now, dt);
}

// ---- The nap. When nobody has touched the screen for a minute and a half, the light goes down, the star falls asleep and the music fades. Then nothing is painted and nothing sounds, so that an iPad that was left on the table saves its battery.
// The next touch only wakes the game up, and the narrator says again what there is to do.
const Nap = {
  AFTER: 90000, k: 0, on: false, still: false, next: 0, heard: 0,
  tick(now, dt) {
    if (Sound.speaking) this.heard = now; if (!this.on && scene && !Wipe.k && !Wipe.to && !Pace.shut() && now - this.heard > 1500 && now - Pace.last > this.AFTER) { this.on = true; Sound.rest(true); }
    this.k = clamp(this.k + (this.on ? dt / 1.8 : -dt / .5), 0, 1); if (this.k > 0) this.draw(cx); if (this.k >= 1) { this.still = true; cancelAnimationFrame(this.next); document.documentElement.classList.add('nap'); }
  },
  // gives true when the touch has woken the game
  wake() {
    Pace.touch(); if (!this.on) return false; this.on = false; Sound.rest(false); document.documentElement.classList.remove('nap'); if (this.still) { this.still = false; clockLast = performance.now(); this.next = requestAnimationFrame(frame); }
    const S = scene; if (S && S.w && S.line && !S.w.quiet) { S.idle = 0; Sound.say(S.line); } return true;
  },
  // the picture is lost when the screen turns round or when the iPad has put the page away: paint it once more
  again() { if (this.still && scene) { scene.draw(cx); this.draw(cx); } },
  draw(g) {
    const { S, dpr, L, T, vw, vh } = View, k = Ease.soft(this.k); g.setTransform(S * dpr, 0, 0, S * dpr, -L * S * dpr, -T * S * dpr); g.globalAlpha = .6 * k; g.fillStyle = '#1f2c4a'; g.fillRect(L - 4, T - 4, vw + 8, vh + 8); g.globalAlpha = k; const y = 420 - 14 * (1 - k); g.drawImage(glow, 210, y - 190, 380, 380); star(g, 400, y, 1.75, true);
    g.strokeStyle = '#fff6dc'; g.lineCap = g.lineJoin = 'round'; for (const [x, up, s] of [[476, 74, 11], [512, 116, 15], [556, 170, 20]]) { g.lineWidth = s * .42; g.beginPath(); g.moveTo(x - s, y - up - s); g.lineTo(x + s, y - up - s); g.lineTo(x - s, y - up + s); g.lineTo(x + s, y - up + s); g.stroke(); } g.globalAlpha = 1;
  },
};
addEventListener('pointerdown', e => { Nap.woke = Nap.wake(); if (Nap.woke && e.target === cv) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// the touch that wakes the game does nothing else: a round button under the finger waits for the next touch
addEventListener('click', e => { if (Nap.woke && e.target.closest && e.target.closest('.round')) { e.preventDefault(); e.stopImmediatePropagation(); } Nap.woke = false; }, true); addEventListener('keydown', () => Nap.wake(), true);
// back from another app: whoever comes back wants to play, so the time without a touch starts anew
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (Nap.on) Nap.again(); else Pace.touch(); });

// ---- touch: every finger counts, because small hands often rest on the screen
const at = e => [e.clientX / View.S + View.L, e.clientY / View.S + View.T];
// The iPad can take a finger away without saying so, for example when the Dock or a message slides in. The first finger that comes down again, or the page going out of sight, ends every older touch.
const letAllGo = but => { if (scene) for (const id of [...scene.touch.keys()]) if (id !== but) scene.release(id); };
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (e.isPrimary) letAllGo(e.pointerId); if (scene && !scene.over && Wipe.k < .5) scene.press(e.pointerId, ...at(e)); });
for (const n of ['blur', 'pagehide']) addEventListener(n, () => letAllGo()); document.addEventListener('visibilitychange', () => { if (document.hidden) letAllGo(); });
cv.addEventListener('pointermove', e => { if (!scene || scene.over) return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of list.length ? list : [e]) scene.move(e.pointerId, ...at(q)); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(n, e => { if (scene) scene.release(e.pointerId); });
for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250)); if (window.ResizeObserver) new ResizeObserver(() => { if (document.documentElement.clientWidth !== View.w || window.innerHeight !== View.h) layout(); }).observe(document.documentElement);

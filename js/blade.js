// The knife and the dough scraper. Their pictures show them from the side: the cutting edge lies along y = 0, and the handle of the knife is on the left.
// Here the whole edge is laid along the line of the cut. The blade leans a little, so that its side can be seen from above, and the part that is inside the food is hidden.
// A cook does not push the point of a knife down into the food. The front of the edge comes down first, the back of it begins a little higher, and the knife goes forward while it sinks.
const Blade = (() => {
  // foot: the place on the edge that comes down first, and that the tool turns on. hold: where the paw is. rock: how high the back begins. air: how high the tool waits.
  const KIND = { knife_side: { foot: 196, hold: [-52, -44], rock: .19, air: 60 }, scraper_side: { foot: 88, hold: [54, -100], rock: 0, air: 52 } }, is = pic => !!KIND[pic], SOFT = .34;

  // how the tool lies on the screen when it points in the direction d: along the edge (u), and up the blade (h). A line that goes away from us looks shorter.
  const axes = (d, lean = 1) => { const q = Math.abs(Math.sin(d)), f = 1 - .24 * q; return { f, ux: Math.cos(d) * f, uy: Math.sin(d) * f, hx: .62 * q * q * lean, hy: .5 * q - .92 }; };
  // where a point of the picture is on the screen
  const at = (t, x, y) => { const A = axes(t.dir, t.lean), c = Math.cos(t.up), s = Math.sin(t.up), u = (x - KIND[t.pic].foot) * t.k, v = y * t.k, p = u * c - v * s, q = u * s + v * c - t.high; return [t.x + A.ux * p - A.hx * q, t.y + A.uy * p - A.hy * q]; };

  function paint(g, t) {
    const K = KIND[t.pic], a = ART[t.pic], A = axes(t.dir, t.lean), m = Shade.off ? null : Shade.of(t.pic), c = t.cut; if (!a) return;
    const lay = (hx, hy, f) => {
      g.save(); if (c) { const X = c.x - t.x, Y = c.y - t.y, ex = c.ux * c.l, ey = c.uy * c.l, D = 170; g.beginPath(); g.rect(-3000, -3000, 6000, 6000); g.moveTo(X, Y); g.lineTo(X + ex, Y + ey); g.lineTo(X + ex - hx * D, Y + ey - hy * D); g.lineTo(X - hx * D, Y - hy * D); g.closePath(); g.clip('evenodd'); }
      g.transform(A.ux, A.uy, -hx, -hy, 0, 0); g.translate(0, -t.high); g.rotate(t.up); g.scale(t.k, t.k); g.translate(-K.foot, 0); f(); g.restore();
    };
    if (m) lay(.5, .34, () => { g.globalAlpha *= .3; g.drawImage(m.c, -m.ax, -m.ay, m.w, m.h); });
    lay(A.hx, A.hy, () => a.draw(g, 0, 0));
  }

  // a tool for one step. go is where it wants to be, and it follows quickly but softly
  function make(S, pic, z, x, y) {
    const K = KIND[pic]; return S.add(new Prop(pic, x, y, { z, dir: Math.PI / 2, high: K.air, up: K.rock, lean: 1, k: 1, cut: null, shade: 0, paint, go: { x, y, dir: Math.PI / 2, high: K.air, up: K.rock, lean: 1 }, grab() { return at(this, ...K.hold); }, tick(dt) { const e = soft(SOFT, dt); for (const n in this.go) this[n] += (this.go[n] - this[n]) * e; } }));
  }
  // as long as the longest cut needs, but never much smaller or larger than usual
  function size(t, lines) { t.k = t.pic !== 'knife_side' ? 1.2 : clamp(Math.max(...lines.map(([x0, y0, x1, y1]) => (Math.hypot(x1 - x0, y1 - y0) + 26) / axes(Math.atan2(y1 - y0, x1 - x0)).f)) / KIND[t.pic].foot, .95, 1.3); }

  // gets ready for one cut. The line is the part that lies on the food, measured from the middle of the board; deep says how far the edge goes down into it.
  // The handle is on the left, or on the far side of the board, where the cook stands. A finger that comes the other way pulls the knife back.
  // The blade leans to the right. On an upright iPad the friend stands close by on that side, so there it leans to the left, and the knife stays away from every face.
  function ready(t, [x0, y0, x1, y1], deep = 26) {
    const l = Math.hypot(x1 - x0, y1 - y0), back = Math.abs(x1 - x0) > l * .6 ? x1 < x0 : y1 < y0, [ax, ay, bx, by] = back ? [x1, y1, x0, y0] : [x0, y0, x1, y1], dir = Math.atan2(by - ay, bx - ax), long = KIND[t.pic].foot * t.k * axes(dir).f, end = l + 16;
    return t.way = { x: 400 + ax, y: 596 + ay, ux: (bx - ax) / l, uy: (by - ay) / l, l, back, dir, deep, lean: !View.wide && Math.abs(by - ay) > l * .8 && ax > 40 ? -1 : 1, end, from: Math.min(end - 62, long - 8) };
  }
  const spot = (c, s, o) => ({ x: c.x + c.ux * s, y: c.y + c.uy * s, dir: c.dir, lean: c.lean, ...o });
  // the finger has come as far as p (0 to 1): the knife is this far forward, and this deep
  function push(t, p) { const c = t.cut = t.way, q = c.back ? 1 - p : p; t.go = spot(c, c.from + (c.end - c.from) * q, { high: 7 - (7 + c.deep) * p, up: KIND[t.pic].rock * (1 - p) }); }
  // the scraper goes straight down, over the middle of the line
  function press(t, down) { const c = t.cut = t.way; t.go = spot(c, c.l / 2, { high: down ? -c.deep : KIND[t.pic].air, up: 0 }); }
  const raise = t => { t.go = { ...t.go, high: KIND[t.pic].air, up: KIND[t.pic].rock }; };
  return { KIND, is, axes, at, make, size, ready, push, press, raise };
})();

// Soft shadows. In every room the light comes from the upper left, so shade falls to the lower right.
// Each picture has one small, blurred, dark copy of its shape. It is made once and then only drawn, so that it stays quick on an iPad.
const Shade = (() => {
  const off = new URLSearchParams(location.search).get('shade') === '0', K = .25, PAD = 30, INK = 'rgb(62,32,18)', made = new Map();
  // the blurred shape of a painting: paint(g) draws it in stage units round (0, 0); the shape reaches from (-ax, -ay) to (w - ax, h - ay)
  function shape(key, w, h, ax, ay, paint, blur = 13) {
    const cw = Math.ceil((w + 2 * PAD) * K), ch = Math.ceil((h + 2 * PAD) * K), src = canvas(cw, ch), q = src.getContext('2d'); q.scale(K, K); q.translate(PAD + ax, PAD + ay); paint(q);
    const c = canvas(cw, ch), g = c.getContext('2d'); g.shadowColor = INK; g.shadowBlur = blur * K * 2; g.shadowOffsetX = cw + 40; g.drawImage(src, -cw - 40, 0); const m = { c, w: cw / K, h: ch / K, ax: ax + PAD, ay: ay + PAD }; made.set(key, m); return m;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const of = n => { const a = ART[n]; if (!a) return null; const m = made.get(n); if (m && m.of === a) return m; const f = a.fill, q = a.long ? shape(n, a.w, a.long, a.ax, a.ay, g => a.draw(g, 0, 0)) : shape(n, f.w, f.h, -f.x, -f.y, g => a.draw(g, 0, 0)); q.of = a; return q; };

  // how a shadow lies: it leans by c and is flattened to d, it is moved by (x, y), and a is its strength. The second set is for a thing that is lifted.
  const LIE = {
    stand: [{ c: -.62, d: .36, x: 3, y: 0, a: .36 }, { c: -.4, d: .42, x: 30, y: 62, a: .24 }],          // a jar on the worktop: a long shadow to the right
    flat: [{ c: 0, d: 1, x: 7, y: 9, a: .34 }, { c: 0, d: 1, x: 24, y: 42, a: .22 }],                    // a sheet or a plate that lies on the worktop
    pan: [{ c: -.1, d: .98, x: 26, y: 10, a: .34 }, { c: -.1, d: .98, x: 34, y: 48, a: .22 }],            // a wide bowl, a pan or a dish
    hold: [{ c: 0, d: 1, x: 20, y: 34, a: .24 }, { c: 0, d: 1, x: 20, y: 34, a: .24 }],                  // a tool or a paw over the worktop
    wall: [{ c: 0, d: 1, x: 13, y: 7, a: .34 }, { c: 0, d: 1, x: 30, y: 30, a: .22 }],                   // food on a shelf: the wall is just behind it
    box: [{ c: 0, d: 1, x: 30, y: 26, a: .42 }, { c: 0, d: 1, x: 64, y: 96, a: .24 }],                   // a lunchbox: it is as tall as a cup
  };
  const NONE = /^(fx_|sticker_|charm_|band_|bg_|counter_|thumb_|wrap_|top_|bx_|hand$|hat$|knob$|soap$|sink$|tap_handle$|lid$|basket_front$|palace_table$|st_steamer_lid$|sur_(smudge|puddle|puff|bubble|shoot|yolks|shell))/;
  const TOOL = /^(wooden_spoon|whisk|ladle|spatula|tongs|knife|brush|chopsticks|fork|spoon|pestle|masher|rolling_pin|cutter|paddle|side_cutter|pizza_wheel|scissors_open|scissors_shut|cheese_block)$|_mitt$/, sort = {};
  const kind = n => sort[n] || (sort[n] = NONE.test(n) ? 'none' : TOOL.test(n) ? 'hold' : /^(st_|hob$|basket_back$|clock$)/.test(n) ? 'pan' : ART[n].ay / ART[n].h > .78 ? (ART[n].w / ART[n].h > 1.18 ? 'pan' : 'stand') : 'flat');
  function lay(g, m, x, y, sx, sy, r, how, up, a) {
    const [p, q] = LIE[how], f = k => p[k] + (q[k] - p[k]) * up; g.save(); g.globalAlpha *= f('a') * a; g.translate(x + f('x') * Math.abs(sy), y + f('y') * Math.abs(sy)); g.transform(1, 0, f('c'), f('d'), 0, 0); if (r) g.rotate(r); g.scale(sx, sy); g.drawImage(m.c, -m.ax, -m.ay, m.w, m.h); g.restore();
  }
  // under anything on the stage. A painted thing gives its own shape: shade: { key, w, h, ax, ay, paint, how }
  function prop(g, q) {
    if (off || q.shade === 0) return; const mine = typeof q.shade === 'function' ? q.shade(q) : q.shade, own = mine && mine.key ? mine : null; if (typeof q.shade === 'function' && !own) return; if (!own && (!q.pic || !ART[q.pic])) return; const S = q.scene, how = own ? own.how || 'pan' : typeof mine === 'string' ? mine : S && S.shelf && !TOOL.test(q.pic) && kind(q.pic) !== 'none' ? S.shelf : kind(q.pic); if (how === 'none') return;
    const held = q.fly || (S && S.w && S.w.held === q) ? 1 : 0; q.up = (q.up || 0) + (held - (q.up || 0)) * soft(.2, beat); const k = own ? own.key : q.pic, m = own ? made.get(k) || shape(k, own.w, own.h, own.ax, own.ay, own.paint) : of(q.pic); if (!m) return;
    lay(g, m, q.x, q.y, q.s * q.sx * (1 - q.squash * .7), q.s * q.sy * (1 + q.squash), how === 'stand' ? 0 : q.r, how, q.up, 1);
  }

  // a lunchbox or a lid, and a lunchbox tied in its cloth
  const box = q => ({ key: 'box_' + q.look.shape, w: 620, h: 440, ax: 310, ay: 214, how: 'box', paint: g => { g.translate(-310, -214); g.fill(BoxKit.SHAPES[q.look.shape].body); } });
  const cloth = q => { const n = 'wrap_' + q.look.cloth, a = ART[n]; return a && { key: 'cloth_' + q.look.cloth, w: a.w, h: a.h, ax: a.ax, ay: a.ay, how: 'box', paint: g => a.draw(g, 0, 0) }; };

  // ---- friends. Their shape is put together once from tail, body, arms and head.
  const PARTS = ['tail', 'body', 'arm', 'head'];
  function friend(id) {
    const key = 'friend_' + id, m = made.get(key); if (m) return m; if (PARTS.some(n => !ART[id + '_' + n])) return null; const c = CAST[id], A = n => ART[id + '_' + n], B = [0, 0, 0, 0];
    // the box that holds all the parts: a part at (x, y), turned by r, s times its size
    const add = (p, x, y, r, s) => { const f = p.fill, u = Math.cos(r) * s, v = Math.sin(r) * s; for (const px of [f.x, f.x + f.w]) for (const py of [f.y, f.y + f.h]) for (const q of p === A('arm') || p === ART[id + '_ear'] ? [-1, 1] : [1]) { const X = x + (px * u - py * v) * q, Y = y + px * v + py * u; B[0] = Math.min(B[0], X); B[1] = Math.min(B[1], Y); B[2] = Math.max(B[2], X); B[3] = Math.max(B[3], Y); } };
    add(A('tail'), ...c.tail, .92); add(A('body'), 0, 0, 0, 1); for (const s of [-98, 98]) add(A('arm'), s, -270, .14, .98); add(A('head'), 0, -436, 0, 1); if (ART[id + '_ear']) for (const s of [-1, 1]) add(ART[id + '_ear'], s * 62, -564, s < 0 ? .1 : .34, .96); if (id === 'rumi' && ART.hat) add(ART.hat, 4, -574, 0, 1.02);
    const more = 36; return shape(key, B[2] - B[0] + 2 * more, B[3] - B[1] + 2 * more, more - B[0], more - B[1], g => {      // the soft edge needs some room
      g.save(); g.translate(c.tail[0], c.tail[1]); g.rotate(c.tail[2]); A('tail').draw(g, 0, 0, .92); g.restore(); A('body').draw(g, 0, 0); for (const s of [-1, 1]) { g.save(); g.translate(s * 98, -270); g.scale(-s, 1); g.rotate(.14); A('arm').draw(g, 0, 0, .98); g.restore(); }
      g.translate(0, -436); if (ART[id + '_ear']) for (const s of [-1, 1]) { g.save(); g.translate(s * 62, -128); g.scale(s, 1); g.rotate(s < 0 ? .1 : .34); ART[id + '_ear'].draw(g, 0, 0, .96); g.restore(); } A('head').draw(g, 0, 0); if (id === 'rumi' && ART.hat) ART.hat.draw(g, 4, -138, 1.02);
    }, 24);
  }
  const blob = (() => { const c = canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 3, 32, 32, 32); q.addColorStop(0, 'rgba(56,28,14,1)'); q.addColorStop(.45, 'rgba(56,28,14,.62)'); q.addColorStop(1, 'rgba(56,28,14,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return c; })();
  const spot = (g, x, y, rx, ry, a) => { if (off) return; const o = g.globalAlpha; g.globalAlpha = o * a; g.drawImage(blob, x - rx, y - ry, 2 * rx, 2 * ry); g.globalAlpha = o; };
  // drawn in the friend's own space, before the friend: on the wall behind the worktop, or along the ground
  function actor(g, a, hop) {
    if (off) return false; const m = friend(a.id), ball = a.counter ? 0 : a.curl; if (!m) return false; const fl = a.flip ? -1 : 1;
    if (a.counter) { if (a.noShadow) return true; g.save(); g.globalAlpha *= a.scene && a.scene.bg && OPEN.test(a.scene.bg) ? .13 : .24; g.translate(34 * fl, 20 - hop * .8 + a.curl * 168); g.rotate(a.lean); g.drawImage(m.c, -m.ax, -m.ay, m.w, m.h); g.restore(); return true; }
    if (a.noShadow) return true; const k = 1 - Math.min(.4, hop / 400); g.save(); g.globalAlpha *= .42 * k; g.translate(fl * (10 + hop * .5), 2); g.transform(fl * (1 + ball * .1), 0, -.62 * (1 - ball * .5), .3 * (1 - ball * .55), 0, 0); g.drawImage(m.c, -m.ax, -m.ay, m.w, m.h); g.restore();
    spot(g, fl * 14, -2, (232 - hop * .5) * k, 46 * k, .72 * k); return true;
  }
  const OUT = /garden|picnic|seaside|harbour/, OPEN = /night_market|italian_courtyard|river_market|seaside|veranda|garden|picnic|harbour/;
  // the arm's own shadow on the body, and the paws on the edge of the worktop
  const arm = (g, id, side, a, sx, sy, x = 98, y = -270) => { const m = !off && of(id + '_arm'); if (!m) return; g.save(); g.globalAlpha *= .26; g.translate(side * x + 9, y + 12); if (side > 0) g.scale(-1, 1); g.rotate(a); g.drawImage(m.c, -m.ax * sx, -m.ay * sy, m.w * sx, m.h * sy); g.restore(); };

  // ---- the room, painted once behind everything: warm light from the upper left, and shade at the lower right and where the wall meets the worktop
  function room(g, S) {
    if (off) return; const { L, R, T, B, vw, vh } = View, big = Math.max(vw, vh), air = OUT.test(S.bg || ''), fill = q => { g.fillStyle = q; g.fillRect(L - 4, T - 4, vw + 8, vh + 8); }; g.save();
    let q = g.createRadialGradient(L + vw * .16, T + vh * .02, 20, L + vw * .16, T + vh * .02, big * .82); q.addColorStop(0, 'rgba(255,246,214,.62)'); q.addColorStop(.5, 'rgba(255,240,200,.2)'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.globalCompositeOperation = 'soft-light'; fill(q);
    g.globalCompositeOperation = 'multiply'; q = g.createLinearGradient(L + vw * .3, T + vh * .1, R, B); q.addColorStop(0, air ? 'rgba(120,132,150,0)' : 'rgba(176,112,74,0)'); q.addColorStop(1, air ? 'rgba(120,132,150,.26)' : 'rgba(176,112,74,.42)'); fill(q);
    q = g.createRadialGradient(400, 380, big * .36, 400, 380, big * .78); q.addColorStop(0, air ? 'rgba(110,122,140,0)' : 'rgba(150,92,66,0)'); q.addColorStop(1, air ? 'rgba(110,122,140,.2)' : 'rgba(150,92,66,.36)'); fill(q);
    if (S.counter) { q = g.createLinearGradient(0, 356, 0, 452); q.addColorStop(0, 'rgba(110,68,48,0)'); q.addColorStop(1, 'rgba(110,68,48,.4)'); g.fillStyle = q; g.fillRect(L - 4, 356, vw + 8, 96); q = g.createLinearGradient(0, 455, 0, 520); q.addColorStop(0, 'rgba(110,68,48,.34)'); q.addColorStop(1, 'rgba(110,68,48,0)'); g.fillStyle = q; g.fillRect(L - 4, 455, vw + 8, 65); }
    g.restore();
  }
  return { prop, actor, arm, spot, room, of, kind, box, cloth, clear() { made.clear(); }, get size() { return made.size; }, off };
})();

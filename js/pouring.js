// How each jug, bottle, jar and bowl is poured: from its spout or over its edge, leaning only as far as in a real kitchen, and without its lid.
const Pouring = (() => {
  // Places are given in the picture, from its left and upper edge.
  // lip: the place where the liquid leaves, for a jug that pours to the left. turn: it has a spout, a handle or a hinge, so it is turned round when it pours to the right.
  // lean: how far it leans at the first drop and at the last one (1 is 57 degrees). size: how much larger it is while it pours. wide: half the width of the stream.
  // cap: the middle of the lid. A thing with a lid, or one that is seen through, has a second picture without it: <name>_open. The lid is <name>_cap.
  const T = {
    kettle: { lip: [78, 158], turn: 1, lean: [.46, .66], size: 1.25, wide: 11, clear: 1 },
    tamagoyaki_dashi: { lip: [17, 32], turn: 1, lean: [.78, 1.05] }, kaya_toast_jug: { lip: [15, 20], turn: 1, lean: [.8, 1.05] },
    // seen through: the liquid stays level while the glass leans. rest: where it stands at first; foot: the bottom
    stock: { lip: [46, 54], mid: 95, lean: [1.02, 1.3], cap: [95, 42], rest: 92, foot: 205, full: 'stock_full', inside: 'M46 54V64C30 70 24 82 24 98V190Q24 208 42 210Q95 220 148 210Q166 208 166 190V98C166 82 160 70 144 64V54Z' },
    milk: { lip: [18, 24], mid: 60, lean: [1, 1.28], rest: 52, foot: 148, full: '#fdfbf4', inside: 'M20 24L29 144Q60 158 91 144L100 24Z' },
    // bottles
    oil: { lip: [62, 32], mid: 74, lean: [1.62, 1.86], cap: [74, 25], wide: 9 }, ramen_mirin: { lip: [42, 32], mid: 55, lean: [1.62, 1.86], cap: [55, 22], wide: 9 }, teriyaki_chicken_flask: { lip: [57, 16], mid: 75, lean: [1.5, 1.76], wide: 9 },
    cab_black_vinegar: { lip: [61, 58], mid: 85, lean: [1.52, 1.78], cap: [85, 42], wide: 9 }, soy_sauce: { lip: [66, 27], turn: 1, lean: [1.55, 1.8], wide: 9 },
    // jars and a tin
    hp_sesame: { lip: [35, 62], mid: 90, lean: [1.4, 1.66], cap: [90, 54] }, scones_jam: { lip: [40, 56], mid: 100, lean: [1.36, 1.62], cap: [100, 60] }, beef_noodle_soup_paste: { lip: [35, 57], mid: 90, lean: [1.3, 1.55] }, roti_prata_ghee: { lip: [43, 63], mid: 92, lean: [1.3, 1.55], wide: 9 }, tomato_tin: { lip: [30, 50], turn: 1, lean: [1.2, 1.46] },
    // bowls. mouth: the inside of the rim; wall: the colour of the empty bowl
    butter_chicken_cream: { lip: [13, 52], mid: 90, lean: [.84, 1.12], mouth: [90, 51, 73, 28], wall: '#dba980' }, butter_chicken_tomato: { lip: [13, 52], mid: 90, lean: [.84, 1.12], mouth: [90, 51, 73, 28], wall: '#9fc9c3' },
    mapo_cornflour: { lip: [17, 58], mid: 100, lean: [.84, 1.12], mouth: [100, 57, 77, 25], wall: '#bcd6b6' }, lasagne_white_bowl: { lip: [15, 77], mid: 110, lean: [.84, 1.12], mouth: [110, 73, 90, 31], wall: '#e3b0a0' },
    scones_cream: { lip: [19, 68], mid: 100, lean: [.98, 1.22] }, tea_icing: { lip: [15, 86], mid: 95, lean: [.84, 1.1] },
  };
  // where the stream falls when that is not the middle: x, height of the lip, length of the stream
  const PLACE = { 'mild_broth/stock': [322, 462, 126], 'spicy_broth/stock': [486, 462, 126], 'fill/scones_jam': [330, 438, 100], 'fill/scones_cream': [330, 438, 100], 'ice/tea_icing': [400, 470, 136] };
  const of = n => T[n] || null, back = {}, soul = n => back[n] || (back[n] = new Path2D(T[n].inside));
  // which way the thing faces while it waits: a spout always points to the pan
  const face = (n, side) => T[n] && T[n].turn && side < 0 ? -1 : 1;
  // from the foot of the thing to its lip, when it leans by r and has the size s
  function reach(p, t, r, s) {
    const a = ART[p.pic], f = p.sx < 0 ? -1 : 1, x = ((t.turn || p.side > 0 ? t.lip[0] : 2 * t.mid - t.lip[0]) - a.ax) * f * s, y = (t.lip[1] - a.ay) * s, c = Math.cos(r), n = Math.sin(r); return [x * c - y * n, x * n + y * c];
  }
  // everything under the level of the liquid, or over it. The level is flat in the room, whatever the jug does: down is its distance below the lip
  function cut(g, p, t, down, over) {
    const a = ART[p.pic], x = (p.side > 0 ? t.lip[0] : 2 * t.mid - t.lip[0]) - a.ax, y = t.lip[1] - a.ay; g.translate(x, y); g.rotate(-p.r); g.beginPath(); g.rect(-900, over ? down - 1800 : down, 1800, 1800); g.clip(); g.fillStyle = 'rgba(255,255,255,.6)'; const line = () => { g.save(); g.translate(x, y); g.rotate(-p.r); g.fillRect(-900, down - (over ? 3 : 0), 1800, 4); g.restore(); }; g.rotate(p.r); g.translate(-x, -y); return line;
  }
  // a glass or a jar that is seen through
  function glass(g, p) {
    const t = T[p.pic], a = ART[p.pic], o = ART[p.pic + '_open'], x = p.side > 0 ? t.mid - t.lip[0] : t.lip[0] - t.mid, y = t.rest + (t.foot - t.rest) * .62 * (p.used || 0) - t.lip[1], down = Math.max(0, x * Math.sin(p.r) + y * Math.cos(p.r));
    g.save(); g.translate(-a.ax, -a.ay); g.clip(soul(p.pic)); g.translate(a.ax, a.ay); const line = cut(g, p, t, down); if (t.full[0] === '#') { g.fillStyle = t.full; g.fillRect(-a.ax, -a.ay, a.w, a.h); g.fillStyle = 'rgba(255,255,255,.9)'; } else ART[t.full].draw(g, 0, 0); line(); g.restore(); o.draw(g, 0, 0);
  }
  // a bowl: the more has run out, the more of the empty bowl is seen
  function bowl(g, p) {
    const t = T[p.pic], a = ART[p.pic], [x, y, rx, ry] = t.mouth, u = p.used || 0; a.draw(g, 0, 0); if (u < .02) return; const high = 2 * rx * Math.abs(Math.sin(p.r)) + ry;
    g.save(); g.beginPath(); g.ellipse(x - a.ax, y - a.ay, rx, ry, 0, 0, TAU); g.clip(); const line = cut(g, p, t, -high * (1.04 - .8 * u), true); g.fillStyle = t.wall; g.fillRect(-a.ax, -a.ay, a.w, a.h); g.fillStyle = 'rgba(70,34,14,.2)'; g.fillRect(-a.ax, -a.ay, a.w, a.h); g.fillStyle = t.wall; g.beginPath(); g.ellipse(x - a.ax, y - a.ay + ry * .34, rx * .92, ry * .86, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(x - a.ax + rx * .1, y - a.ay + ry * .5, rx * .5, ry * .36, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; line(); g.restore();
  }
  // the lid hops off and waits where the jar stood
  function open(S, p, t) {
    const n = p.pic + '_open', lid = p.pic + '_cap', a = ART[p.pic]; if (ART[n]) { p.wear = n; if (t.full) p.paint = glass; } if (t.mouth) p.paint = bowl; if (!t.cap || !ART[n] || !ART[lid]) return null;
    const c = S.prop(lid, p.x + (t.cap[0] - a.ax) * p.s, p.y + (t.cap[1] - a.ay) * p.s, { z: 41, s: p.s, r: p.r }), h = p.home; Sound.sfx('pop', { rate: 1.4, vol: .7, gap: 0 }); S.to(c, { r: p.side * TAU }, .55); S.arc(c, h.x, h.y - 16, .55, 150).then(() => { c.r = 0; c.squish(1.4); S.layer(c, 25); }); return c;
  }
  // over the pan: the jug comes, leans until the liquid runs from its lip, and leans a little further while it runs
  async function over(K, s, p, at, k) {
    const { S, food } = K, a = ART[p.pic], t = T[p.pic] || { lip: [a.ax - 12, 10], mid: a.ax, lean: [1.5, 1.75] }, side = p.side, [x, y, long] = PLACE[s.id + '/' + p.pic] || (s.station === 'st_teapot' ? [400 + side * 26, 410, 168] : [400 + side * 26, 462, 126]), c = hex(HOW[p.pic][1]), sound = s.sound || 'plop', [r0, r1] = t.lean.map(v => v * -side), z = p.s * (t.size || 1);
    const cup = p.measured && measuringGlass(S, side, c), lid = open(S, p, t), [u, v] = reach(p, t, r0, z); await S.arc(p, x - u, y - v, lid ? .4 : .34, 30, { r: r0, s: z });
    p.tick = () => { const [u, v] = reach(p, t, p.r, p.s); p.x = x - u; p.y = y - v; };            // the lip stays where it is
    const w = waterStream(S, x - side * 2, y - 3, long + 3, 39, { c, lip: 1, thick: !t.clear, wide: t.wide || 15 }); if (k > 1 || sound !== 'pour') Sound.sfx('pour', { vol: .8 }); Sound.sfx(sound, { vol: .8 }); flow(S, w, true); S.to(food, { at }, POUR); S.to(p, { r: r1 }, POUR); p.used = 0; S.to(p, { used: 1 }, POUR, t => t);
    await (cup ? fillGlass(S, cup) : S.wait(POUR)); flow(S, w, false).then(() => S.drop(w)); p.tick = null; if (lid) S.to(lid, { a: 0, s: lid.s * .6 }, .3).then(() => S.drop(lid));
  }
  return { of, face, over };
})();

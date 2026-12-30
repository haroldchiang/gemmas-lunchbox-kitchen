// Afternoon tea. The child chooses one of six teas, and the choice goes on: into the glass teapot, on to the table and into the friends' cups.
//   await Tea.choose(K, step)    the step with the gesture "tea"
//   Tea.before(K, step)          before every step: the end of the brewing step has words of its own for each tea
//   Tea.dress()                  pours the tea into the picture of the finished table
//   await Tea.pour(M, tools)     the opening of this meal: the child fills the cups
// Load it after dishes.js and before main.js.
const Tea = (() => {
  // liq: the colour in the cup. minutes: how long the clock runs. herb: waiting longer does no harm. bit: the colour of the falling leaves
  const T = {
    assam: { liq: '#8e3414', minutes: 4, bit: '#4a2a1c' }, earl_grey: { liq: '#a95a20', minutes: 4, bit: '#4a2a1c', bit2: '#4a68d8' }, darjeeling: { liq: '#e09c2c', minutes: 3, bit: '#7a6a3a' },
    green: { liq: '#c2cd62', minutes: 3, bit: '#5f8f3c' }, rooibos: { liq: '#b42c16', minutes: 5, bit: '#b9502a', herb: true }, camomile: { liq: '#f3cc44', minutes: 5, bit: '#fffdf2', herb: true },
  }, IDS = Object.keys(T), DISH = 'afternoon_tea', L = (...a) => [DISH, ...a].join(':'), NAME = new RegExp('(tea_(?:dry|wet)_)(?:' + IDS.join('|') + ')', 'g');
  const now = () => T[Game.tea] ? Game.tea : 'assam';
  // the steps after the choice show the leaves and the colour of this tea
  function brew(card, id) { Game.tea = id; card.steps = JSON.parse(JSON.stringify(card.steps).replace(NAME, '$1' + id)); const s = card.steps.find(q => q.id === 'brew'); s.minutes = T[id].minutes; if (T[id].herb) delete s.late; else s.late = 'strong'; dress(); }
  let made = null; function dress() {
    const a = ART['dish_' + DISH], id = now(); if (!a || !ART['tea_wet_' + id + '_2']) return; const base = a.empty || a; if (a.tea === id) return; const R = base.img.width / base.w, c = canvas(base.img.width, base.img.height), g = c.getContext('2d'); g.scale(R, R); base.draw(g, base.ax, base.ay);
    ART['tea_wet_' + id + '_2'].draw(g, 502, 388, .5); ART.tea_lid.draw(g, 502, 388, .5); g.fillStyle = T[id].liq; g.beginPath(); g.ellipse(420, 434, 27, 7.4, 0, 0, TAU); g.fill(); ART['dish_' + DISH] = made = Object.assign(new Picture(c, base), { empty: base, tea: id });
  }
  const before = (K, s) => { if (K.card.id === DISH && s.id === 'brew') K.end = L('brew', 'done_' + now()); };

  // ================================================================ the choice
  async function choose(K, s) {
    const { S, card, pal, rumi } = K; await clearTable(K); const Y = 594, shelf = S.prop('tea_shelf', 400, 1300, { z: 10 }), jars = IDS.map((id, i) => S.prop('tea_jar_' + id, 400 + (i % 3 - 1) * 196, 1300, { z: 12 + (i > 2 ? 1 : 0) + i * .01, s: .64, tea: id, foot: Y + (i > 2 ? 126 : -22) }));
    Sound.ready([L(s.id, 'say'), ...IDS.map(i => L('tea', i))]); S.to(shelf, { y: Y }, .55, Ease.back); await Promise.all(jars.map((j, i) => S.wait(.1 + i * .07).then(() => { Sound.sfx('pop', { rate: 1 + i * .06, vol: .5, gap: 0 }); return S.to(j, { y: j.foot }, .5, Ease.back); })));
    pal.act('peek', { dir: 1 }); S.ask(L(s.id, 'say')); let k = 0; const beat = S.every(1.1, () => jars[k++ % 6].squish(1.4)), hint = { mid: () => jars[(S.t / 1.8 | 0) % 6].mid() }, got = await S.tapOn(jars, { hint }); beat.stop(); S.line = null;
    // the friend has a sniff at it, and the narrator tells what it is
    const id = got.tea; Sound.sfx('choose'); S.layer(got, 24); S.stars(got.x, got.y - 60, 12); for (const j of jars) if (j !== got) S.to(j, { a: .35 }, .3); S.to(got, { x: 400, y: 706, s: .98 }, .45, Ease.back); pal.act('sniff'); rumi.act('nod'); brew(card, id); const words = S.say(L('tea', id)); await S.wait(1.1); S.react(pal, 'happy', { vol: .6 }); await words;
    leave(S, [shelf, ...jars.filter(j => j !== got)], 0, 760, .5); await S.to(got, { s: .2, a: 0 }, .25, Ease.in); S.drop(got);
    // a scoop of leaves goes into the glass pot, so that everybody can watch them
    const step = card.steps.find(q => q.id === s.id), st = K.st = S.prop('st_teapot', 1300, 596, { z: 10 }), food = K.food = foodProp(S, step.stages, 'st_teapot'); food.x = 1300; S.to(st, { x: 400 }, .6, Ease.back); await S.to(food, { x: 400 }, .6, Ease.back);
    const W = waiting(2).at[0], p = S.prop('tea_scoop_' + id, W[0] - 340, W[1], { z: 26, s: .92 }); p.home = { x: Math.max(W[0], View.l + 74), y: W[1], s: .92, r: 0, z: 26 }; await S.to(p, { x: p.home.x }, .5, Ease.back); S.ask(L(s.id, 'scoop')); S.wait(.1).then(() => teach(S, K, 'drag_first'));
    await S.dragTo([p], { hint: p, to: { x: 400, y: 500, rx: 190, ry: 130 } }); S.line = null; S.layer(p, 40); await S.to(p, { x: 372, y: 424, r: .1 }, .28); S.to(p, { r: .95 }, .3); Sound.sfx('sprinkle'); const q = T[id], big = id === 'camomile';
    for (let i = 0; i < (big ? 26 : 54); i++) S.wait(.12 + i * .8 / (big ? 26 : 54)).then(() => S.puff(null, 402 + rand(-26, 26), 462, { dot: q.bit2 && i % 5 === 0 ? q.bit2 : q.bit, vx: rand(-34, 34), vy: rand(40, 110), g: 640, s: big ? rand(1.8, 2.8) : rand(.7, 1.3), long: big ? 1 : 2, r: rand(0, 3), life: rand(.5, .62), z: 39 }));
    S.wait(.55).then(() => S.to(food, { at: 1 }, .5)); S.wait(.6).then(() => Sound.sfx('sprinkle', { vol: .6 })); await S.wait(1.15); food.squish(1.4); S.to(p, { x: -320, y: 420, r: 0 }, .5, Ease.in).then(() => S.drop(p)); food.at = 1;
    Sound.sfx('sparkle'); S.stars(400, 560, 10); S.react(pal, 'wow', { vol: .7 }); rumi.act('clap'); await S.say(L(s.id, 'done')); await S.wait(.2);
  }

  // ================================================================ at the table
  // a cup of this tea, standing on (0, 0). full: 1 to 0
  function cup(g, full = 1) { const a = ART.tea_cup; if (!a) return; a.draw(g, 0, 0); if (full > .03) { const k = .72 + .28 * full; g.save(); g.beginPath(); g.ellipse(0, -63, 44, 12, 0, 0, TAU); g.clip(); g.fillStyle = T[now()].liq; g.beginPath(); g.ellipse(0, -63 + (1 - full) * 7, 43 * k, 11.4 * k, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(-15 * k, -66 + (1 - full) * 7, 13, 2.6, -.1, 0, TAU); g.fill(); g.restore(); } }
  // the child pours two cups, and Rumi fills the others. u: what mealtime.js lends: clear, drink and help
  async function pour(M, u) {
    const { S, cast } = M, id = now(), wide = View.wide, y = () => View.wide ? 734 : 744, back = u.clear(M), X = i => cast[i].x, c = hex(T[id].liq);
    const cups = cast.map((a, i) => S.add(new Prop(null, X(i), 1240, { z: 24, w: 140, h: 120, s: 1, full: 0, paint: (g, p) => cup(g, p.full) }))), pot = S.add(new Prop(null, 400, 1240, { z: 32, w: 330, h: 240, s: wide ? .62 : .56, paint: g => { ART.st_teapot.draw(g, 0, 0); ART['tea_wet_' + id + '_2'].draw(g, 0, 0); ART.tea_lid.draw(g, 0, 0); } }));
    cups.forEach((q, i) => S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .08, vol: .6, gap: 0 }); S.to(q, { y: y() }, .5, Ease.back); })); await S.wait(.5); pot.home = { x: 400, y: 520, s: pot.s, r: 0, z: 32 }; await S.to(pot, { y: 520 }, .5, Ease.back);
    // the end of the spout, when the pot leans over by r
    const tip = r => { const a = 276 * pot.s, b = -79 * pot.s; return [a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r)]; };
    const fill = async (i, quick) => { const q = cups[i], r = .42, [tx, ty] = tip(r); S.layer(pot, 40); await S.to(pot, { x: q.x - tx, y: q.y - 158 - ty, r }, quick ? .34 : .26, Ease.io); const [ux, uy] = tip(r), w = waterStream(S, pot.x + ux, pot.y + uy + 2, 92, 39, { c, wide: 8, thick: true }); Sound.sfx('pour', { vol: .8 }); flow(S, w, true); await S.to(q, { full: 1 }, quick ? .6 : .85, t => t); flow(S, w, false).then(() => S.drop(w)); q.squish(1.6); S.stars(q.x, q.y - 80, 6); S.steam(q.x, q.y - 80, 18, .5); S.react(cast[i], 'happy', { vol: .55 }); pot.r = r; S.to(pot, { r: 0 }, .2); };
    const order = [1, 2]; for (const i of order) { S.ask(L('pour', i === 1 ? 'say' : 'more')); await S.dragTo([pot], { hint: pot, to: () => ({ x: cups[i].x, y: cups[i].y - 130, rx: 112, ry: 120 }) }); S.line = null; await fill(i); if (i === 1) { S.to(pot, { ...pot.home, x: 400 }, .3); await S.wait(.32); } }
    for (const i of [0, 3]) await fill(i, true); S.to(pot, { x: 400, y: 1240 }, .5, Ease.in).then(() => S.drop(pot)); S.line = null; Sound.sfx('success'); await S.say(L('pour', 'done')); await u.drink(M, cups, 'tea'); await back(); await Promise.all(cast.map((a, i) => S.wait(i * .16).then(() => u.help(M, a, i)))); await S.wait(.2);
  }
  // sandwiches come first, then the scones, and the cakes last: what a friend holds after each bite
  const hold = n => ART[['hold_' + DISH, 'tea_hold1', 'tea_hold2'][n]];
  return { choose, before, brew, dress, pour, cup, hold, teas: T, id: DISH, get now() { return now(); } };
})();

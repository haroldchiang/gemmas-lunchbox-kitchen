// Choosing the toppings. In some dishes the child decides what goes on top, and where. Whole pieces are dragged on and stay exactly where
// they are let go; small things are shaken from their dish and fall under the finger. A bell says "it is ready".
// The choice is painted into the pictures of that dish, so it is also there on the plate, in the lunchbox and in the friends' paws.
//   await Garnish.after(K, step)     after a step in SCENES.make
//   await Garnish.rice(K, name)      after a step in the rice ball round
// Load it after dishes.js and sides.js (it uses waiting, foodProp, clearTable, shapeOf and saucer) and before main.js.
const Garnish = (() => {
  const META = /*META*/{"gar_smegg":{"w":116,"h":100,"ax":58,"ay":48},"gar_smradish":{"w":108,"h":96,"ax":54,"ay":46},"gar_mushroom":{"w":120,"h":120,"ax":60,"ay":60},"gar_pepper":{"w":124,"h":116,"ax":62,"ay":58},"gar_olive":{"w":100,"h":96,"ax":50,"ay":48},"gar_naruto":{"w":124,"h":116,"ax":62,"ay":58},"gar_butter":{"w":104,"h":90,"ax":52,"ay":45},"gar_sprouts":{"w":116,"h":92,"ax":58,"ay":46},"gar_fishball":{"w":100,"h":104,"ax":50,"ay":52},"gar_lotus":{"w":124,"h":112,"ax":62,"ay":56},"gar_corn":{"w":96,"h":100,"ax":48,"ay":50},"gar_dumpling":{"w":116,"h":88,"ax":58,"ay":44},"gar_tomato":{"w":126,"h":112,"ax":63,"ay":56},"gar_broccoli":{"w":96,"h":112,"ax":48,"ay":56},"gar_cucumber":{"w":112,"h":104,"ax":56,"ay":52},"gar_gim":{"w":116,"h":100,"ax":58,"ay":50},"gar_kimchi":{"w":116,"h":92,"ax":58,"ay":46},"gar_ham":{"w":128,"h":104,"ax":64,"ay":52},"gar_cheese":{"w":112,"h":88,"ax":56,"ay":44},"gar_anchovy":{"w":120,"h":80,"ax":60,"ay":40},"gar_chicken":{"w":116,"h":92,"ax":58,"ay":46},"gar_strawberry":{"w":104,"h":120,"ax":52,"ay":60},"gar_raspberry":{"w":92,"h":108,"ax":46,"ay":54},"gar_eyes":{"w":130,"h":60,"ax":65,"ay":30},"gar_happyeyes":{"w":130,"h":54,"ax":65,"ay":27},"gar_mouth":{"w":100,"h":56,"ax":50,"ay":28},"gar_whiskers":{"w":200,"h":60,"ax":100,"ay":30},"gar_ears":{"w":200,"h":84,"ax":100,"ay":42},"gar_cheeks":{"w":150,"h":50,"ax":75,"ay":25},"gar_b_corn":{"w":26,"h":26,"ax":13,"ay":13},"gar_b_pea":{"w":26,"h":26,"ax":13,"ay":13},"gar_b_sesame":{"w":18,"h":18,"ax":9,"ay":9},"gar_b_onion":{"w":24,"h":24,"ax":12,"ay":12},"gar_b_almond":{"w":40,"h":30,"ax":20,"ay":15},"gar_bell":{"w":150,"h":130,"ax":75,"ay":72}}/*END*/;
  Object.assign(window.SHARED_META = window.SHARED_META || {}, META);

  // ---- the toppings: s is the size on the food. A bit is shaken; n is how many fall in one go.
  const T = {
    mushroom: { s: .62, name: 'Mushrooms' }, pepper: { s: .62, name: 'Yellow pepper' }, olive: { s: .56, name: 'Olives' }, corn_bits: { bit: 'b_corn', s: .62, n: 16, name: 'Sweetcorn', sound: 'sprinkle' },
    naruto: { s: .72, name: 'Fish cake' }, butter: { s: .74, name: 'Butter' }, sprouts: { s: .82, name: 'Bean sprouts' },
    fishball: { s: .62, name: 'Fish balls' }, lotus: { s: .66, name: 'Lotus root' }, corn: { s: .62, name: 'Corn on the cob' }, dumpling: { s: .66, name: 'Dumplings' },
    tomato: { s: .72, name: 'Tomato' }, broccoli: { s: .62, name: 'Broccoli' }, peas: { bit: 'b_pea', s: .66, n: 14, name: 'Peas', sound: 'sprinkle' },
    cucumber: { s: .62, name: 'Cucumber' }, gim: { s: .8, name: 'Seaweed' }, kimchi: { s: .66, name: 'Kimchi' }, sesame: { bit: 'b_sesame', s: .72, n: 26, name: 'Sesame seeds', sound: 'sprinkle' },
    smegg: { s: .8, name: 'Egg' }, smradish: { s: .7, name: 'Radish' }, ham: { s: .78, name: 'Ham' }, cheese: { s: .7, name: 'Cheese' }, anchovy: { s: .76, name: 'Anchovies' }, chicken: { s: .66, name: 'Chicken' },
    strawberry: { s: .56, name: 'Strawberries' }, raspberry: { s: .56, name: 'Raspberries' }, almonds: { bit: 'b_almond', s: .62, n: 16, name: 'Flaked almonds', sound: 'sprinkle' },
    sugar: { bit: 'snow', s: 1, n: 46, name: 'Icing sugar', sound: 'sprinkle' }, onion: { bit: 'b_onion', s: .74, n: 18, name: 'Spring onion', sound: 'sprinkle' },
  };
  const picOf = t => 'gar_' + (T[t] && T[t].bit || t);

  // ---- the dishes. step: the choice comes after it. zone: the clear space on the food, from the middle of the station (or, with out, from the foot of the finished dish).
  // maps: where the toppings go in every picture that is shown later. With at, a few pieces go to fixed places; without it, everything keeps its own place.
  const D = {
    pizza: { step: 'top', items: ['mushroom', 'pepper', 'olive', 'corn_bits'], work: 'pizza_top2', zone: [0, -2, 165, 88], maps: { pizza_top2: [{ z: [0, -2, 165, 88] }], pizza_oven0: [{ z: [0, 22, 104, 25], k: .6, sq: .5, brown: .1 }], pizza_oven1: [{ z: [0, 22, 104, 25], k: .6, sq: .5, brown: .5 }], pizza_oven2: [{ z: [0, 22, 104, 25], k: .6, sq: .5, brown: 1 }], cut_pizza: [{ z: [0, -6, 165, 86], brown: 1 }], hold_pizza: [{ z: [0, -66, 20, 16], at: [[-14, -68], [14, -54]], k: .42, bits: 8, brown: 1 }], pack_pizza: [{ z: [-68, -14, 32, 30], at: [[-80, -28], [-58, 16]], k: .72, bits: 12, brown: 1 }, { z: [56, 12, 32, 30], at: [[46, -12], [76, 26]], k: .72, bits: 12, from: 2, brown: 1 }] } },
    macaroni_cheese: { step: 'crumbs', items: ['tomato', 'broccoli', 'peas', 'pepper'], work: 'macaroni_cheese_crumbed', zone: [0, 0, 186, 76], maps: { macaroni_cheese_crumbed: [{ z: [0, 0, 186, 76] }], macaroni_cheese_baked: [{ z: [0, 0, 186, 76], brown: 1 }], dish_macaroni_cheese: [{ z: [0, -186, 166, 60], k: .92, brown: 1 }], hold_macaroni_cheese: [{ z: [0, -66, 34, 14], at: [[-24, -72], [22, -66], [0, -54]], k: .46, bits: 10, brown: 1 }], pack_macaroni_cheese: [{ z: [0, 0, 100, 58], k: .68, brown: 1 }] } },
    hot_pot: { step: 'noodles', items: ['fishball', 'lotus', 'corn', 'dumpling'], zone: [0, 0, 186, 78], maps: { dish_hot_pot: [{ z: [0, -212, 146, 58], k: .82 }], hold_hot_pot: [{ z: [0, -60, 34, 12], at: [[-30, -60], [28, -58], [0, -52]], k: .46 }] } },
    ramen: { step: 'toppings', out: true, bell: 396, items: ['naruto', 'corn_bits', 'butter', 'sprouts'], zone: [0, -192, 160, 62], maps: { hold_ramen: [{ z: [0, -56, 36, 11], at: [[-34, -54], [34, -56], [4, -49]], k: .4, bits: 9 }] } },
    bibimbap: { step: 'mix', out: true, items: ['cucumber', 'gim', 'kimchi', 'sesame'], zone: [0, -176, 160, 76], maps: { hold_bibimbap: [{ z: [0, -66, 40, 22], at: [[-34, -56], [35, -58], [2, -46]], k: .44, bits: 12 }], pack_bibimbap: [{ z: [0, 0, 100, 92], k: .72 }] } },
    smorrebrod: { step: 'own', bell: 392, items: ['smegg', 'tomato', 'cucumber', 'smradish'], work: 'smor_own2', zone: [0, -4, 112, 72], maps: { smor_own2: [{ z: [0, -4, 112, 72] }], dish_smorrebrod: [{ z: [92, -114, 61, 44], k: .56 }], hold_smorrebrod: [{ z: [0, -60, 34, 24], at: [[-27, -72], [26, -68], [1, -44]], k: .6 }], pack_smorrebrod: [{ z: [72, 60, 50, 35], k: .46 }] } },
    pan_con_tomate: { step: 'top', out: true, items: ['ham', 'cheese', 'anchovy'], zone: [-8, -128, 158, 88], maps: { hold_pan_con_tomate: [{ z: [0, -58, 30, 18], at: [[-19, -66], [20, -48]], k: .72 }], pack_pan_con_tomate: [{ z: [0, 0, 90, 90], at: [[-68, -76], [72, -76], [-65, 62], [70, 62]], k: .98 }] } },
    poutine: { step: 'curds', out: true, bell: 392, items: ['chicken', 'peas', 'mushroom'], zone: [0, -178, 146, 62], maps: { hold_poutine: [{ z: [0, -60, 36, 15], at: [[-26, -58], [24, -62], [0, -48]], k: .44, bits: 10 }], pack_poutine: [{ z: [0, 0, 92, 62], k: .78 }] } },
    scones: { step: 'fill', out: true, bell: 368, items: ['strawberry', 'raspberry'], zone: [-10, -92, 170, 62], maps: { hold_scones: [{ z: [0, -54, 30, 14], at: [[-24, -50], [25, -48], [2, -62]], k: .6 }], pack_scones: [{ z: [64, 62, 30, 30], at: [[38, 62], [90, 58], [64, 92]], k: .78 }] } },
    pain_au_chocolat: { step: 'bake', out: true, items: ['almonds', 'sugar'], zone: [2, -158, 160, 96], maps: { hold_pain_au_chocolat: [{ z: [0, -54, 34, 11], k: .7, bits: 26 }], pack_pain_au_chocolat: [{ z: [0, -108, 62, 20], k: .8, bits: 40 }, { z: [0, -10, 62, 20], k: .8, bits: 40 }, { z: [0, 82, 62, 20], k: .8, bits: 40 }] } },
    teriyaki_chicken: { step: 'slice', out: true, items: ['sesame', 'onion'], zone: [-22, -112, 126, 44], maps: { hold_teriyaki_chicken: [{ z: [-8, -72, 32, 15], k: .6, bits: 16 }], pack_teriyaki_chicken: [{ z: [0, 44, 98, 38], k: .84 }] } },
  };
  for (const id in D) if (D[id].out) D[id].maps['dish_' + id] = [{ z: D[id].zone }];
  const MAX = 8, MAXBITS = 120;

  // ---- drawing
  // food from the oven has browned edges
  const browned = {}; function brown(name, k) {
    const a = ART[name], key = name + k; if (!a || !k) return a; if (browned[key]) return browned[key]; const R = a.img.width / a.w, c = canvas(a.img.width, a.img.height), g = c.getContext('2d'); g.scale(R, R); a.draw(g, a.ax, a.ay); g.globalCompositeOperation = 'source-atop';
    const q = g.createRadialGradient(a.ax, a.ay, a.w * .1, a.ax, a.ay, a.w * .55); q.addColorStop(0, `rgba(196,104,20,${.1 * k})`); q.addColorStop(.7, `rgba(150,72,12,${.24 * k})`); q.addColorStop(1, `rgba(84,34,6,${.5 * k})`); g.fillStyle = q; g.fillRect(0, 0, a.w, a.h); return browned[key] = new Picture(c, a);
  }
  function snow(g, e, k) { const r = (2.2 + e.r % 1 * 3) * k; g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.arc(0, 0, r * 1.8, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }
  function one(g, e, x, y, k, sq = 1, b = 0) { const t = T[e.id], p = picOf(e.id); g.save(); g.translate(x, y); if (sq !== 1) g.scale(1, sq); if (t.bit === 'snow') snow(g, e, k); else { const a = brown(p, b); if (a) { g.rotate(e.r); a.draw(g, 0, 0, t.s * k * (e.flip ? -1 : 1), t.s * k); } } g.restore(); }
  // different toppings first, so that a small portion shows everything that was chosen
  const mixed = list => { const by = {}; for (const e of list) (by[e.id] = by[e.id] || []).push(e); const all = Object.values(by), out = []; for (let i = 0; out.length < list.length; i++) for (const q of all) if (q[i]) out.push(q[i]); return out; };
  // draws the toppings on the picture called name; the canvas is at its anchor
  function draw(g, id, name, on = Game.garnish && Game.garnish.dish === id ? Game.garnish.on : []) {
    const d = D[id], M = d && d.maps[name]; if (!M || !on.length) return; const bits = on.filter(e => T[e.id].bit), whole = on.filter(e => !T[e.id].bit), fair = mixed(whole);
    for (const m of M) { const [x, y, rx, ry] = m.z, k = m.k || 1, b = m.brown || 0;
      if (!m.at && !m.bits) { for (const e of on) one(g, e, x + e.u * rx, y + e.v * ry, k, m.sq, b); continue; }
      if (m.at) m.at.slice(0, fair.length).map((p, i) => [p, fair[(i + (m.from || 0)) % fair.length]]).sort((a, c) => a[0][1] - c[0][1]).forEach(([p, e]) => one(g, e, p[0], p[1], k, m.sq, b));
      const some = mixed(bits), n = Math.min(some.length, m.bits || 0); for (let i = 0; i < n; i++) { const e = some[i]; one(g, e, x + e.u * rx, y + e.v * ry, Math.max(k, T[e.id].bit === 'snow' ? .5 : .52), m.sq, b); } }
  }

  // ---- the choice goes into the pictures of the dish. The plain ones are kept, and come back when the dish is cooked again.
  let keep = {}, made = {};
  const forget = () => { for (const k in eaten) delete eaten[k]; };
  function plain() { for (const n in keep) if (ART[n] === made[n]) ART[n] = keep[n]; keep = {}; made = {}; Game.garnish = null; forget(); }
  function paint(id) {
    for (const n in D[id].maps) { const a = ART[n]; if (!a || made[n] === a) continue; const R = a.img.width / a.w, c = canvas(a.img.width, a.img.height), g = c.getContext('2d'); g.scale(R, R); a.draw(g, a.ax, a.ay); g.translate(a.ax, a.ay); draw(g, id, n); keep[n] = a; ART[n] = made[n] = new Picture(c, a); }
    forget();
  }

  // ---- the little dishes on the worktop
  const heaps = {}; function heap(t) {
    if (heaps[t]) return heaps[t]; const q = T[t], c = canvas(400, 320), g = c.getContext('2d'); g.scale(2.5, 2.5); g.translate(80, 70); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    if (q.bit) { const L = []; if (q.bit === 'b_sesame') { const w = g.createRadialGradient(0, -6, 6, 0, 0, 58); w.addColorStop(0, '#5f7f7a'); w.addColorStop(1, '#3d5a57'); g.fillStyle = w; g.beginPath(); g.ellipse(0, 0, 54, 32, 0, 0, TAU); g.fill(); } for (let i = 0; i < (q.bit === 'b_almond' ? 46 : 80); i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), h = (1 - r) * 22; L.push([Math.cos(a) * r * 46, Math.sin(a) * r * 26 - h, rnd() * 6]); } L.sort((a, b) => a[1] - b[1]); if (q.bit === 'snow') { const w = g.createRadialGradient(-14, -20, 4, 0, -4, 52); w.addColorStop(0, '#ffffff'); w.addColorStop(.7, '#f4f3f6'); w.addColorStop(1, '#d6d3dc'); g.fillStyle = w; g.beginPath(); g.moveTo(-50, 6); g.bezierCurveTo(-36, -8, -20, -38, 2, -38); g.bezierCurveTo(22, -38, 38, -8, 50, 6); g.bezierCurveTo(40, 28, -40, 28, -50, 6); g.fill(); } for (const [x, y, r] of L) one(g, { id: t, r }, x, y, q.bit === 'snow' ? .7 : 1); }
    else for (const [x, y, r] of [[-22, -8, -.2], [22, -10, .2], [0, 8, 0]]) { const k = T[t].s * .8, a = ART[picOf(t)]; g.save(); g.translate(x, y); g.rotate(r); a.draw(g, 0, 0, k); g.restore(); }
    return heaps[t] = c;
  }
  function plates(S, ids, look) {
    const at = () => waiting(ids.length), W = at(), list = ids.map((t, i) => {
      const [x, y] = W.at[i], r = Math.min(W.w * .47, 76), bit = look ? false : !!T[t].bit, side = x > 400 ? 1 : -1, under = S.add(new Prop(null, x + side * 340, y + 14, { z: 20, w: 150, h: 106, r0: r, paint: g => { saucer(g, r); if (!look && !bit) g.drawImage(heap(t), -80 * r / 76, (-70 - 12) * r / 76, 160 * r / 76, 128 * r / 76); } }));
      const p = S.add(new Prop(look || bit ? null : picOf(t), x + side * 340, y, { z: 24 + i * .1, s: look ? look(t).s0 : bit ? r / 76 : T[t].s, gar: t, bit, under, pad: 12, tip: 0, acc: 0, shed: 0 })); if (bit) Object.assign(p, { w: 130, h: 100, paint: (g, q) => { if (q.scene.w && q.scene.w.held === q) saucer(g, 62); g.drawImage(heap(t), -80, -78, 160, 128); } }); if (look) p.pic = 'gar_' + t;
      p.back = { x, y, s: p.s, r: 0, z: p.z }; p.home = { ...p.back }; S.wait(i * .1).then(() => { S.to(p, { x }, .5, Ease.back); S.to(under, { x }, .5, Ease.back); Sound.sfx('pop', { rate: 1 + i * .08, vol: .5, gap: 0 }); }); return p; });
    const old = S.place; S.place = () => { if (old) old(); const N = at(); list.forEach((p, i) => { const [x, y] = N.at[i]; Object.assign(p.home, { x, y }); Object.assign(p.back, { x, y }); Object.assign(p.under, { x, y: y + 14 }); if (!(S.w && S.w.held === p)) Object.assign(p, { x, y }); }); };
    list.away = () => { S.place = old; for (const p of list) { S.to(p.under, { y: p.under.y + 640 }, .4, Ease.in).then(() => S.drop(p.under)); if (!p.gone) S.to(p, { y: p.y + 640 }, .4, Ease.in).then(() => S.drop(p)); } }; return list;
  }
  // the bell comes down when there is something on the food
  function bell(S, y = 412) { const b = S.prop('gar_bell', 400, View.T - 120, { z: 40, s: .8, bell: true, pad: 8 }); b.home = { x: 400, y, s: .8, r: 0, z: 40 }; S.to(b, { y }, .55, Ease.back).then(() => { b.squish(2); }); Sound.sfx('whoosh', { vol: .5 }); return b; }
  const ring = (S, b, pal, rumi) => { Object.assign(b, { x: 400, y: b.home.y, s: .8, glowTo: 0 }); b.squish(-5); Sound.sfx('ding', { vary: 0, gap: 0 }); S.stars(400, b.home.y - 12, 14); S.react(pal, 'happy'); S.react(rumi, 'happy', { quiet: true }); S.wait(.5).then(() => S.to(b, { y: View.T - 160 }, .4, Ease.in)).then(() => S.drop(b)); };
  const loaded = ids => need([...new Set(ids)].filter(n => n !== 'gar_snow'));

  // ================================================================ after a step of a dish from a card
  async function after(K, step) {
    const { S, card, pal, rumi } = K, id = card.id, d = D[id]; if (step === card.steps[0]) plain(); if (!d || d.step !== step.id) return;
    try { await loaded([...d.items.map(picOf), 'gar_bell']); if (d.items.some(t => T[t].bit !== 'snow' && !ART[picOf(t)]) || !ART.gar_bell) return; } catch (e) { return; }
    const names = d.items.map(t => 'gar_' + t); Sound.ready(['gar_' + id, 'gar_more', 'gar_done', ...names]);
    // the finished dish comes to the front, or the choice is made on the food where it is
    if (d.out) { await clearTable(K, -1100); K.food = foodProp(S, [[{ pic: 'dish_' + id, y: 152 }]], 'st_plate'); K.food.x = 1300; await S.to(K.food, { x: 400 }, .6, Ease.back); }
    const food = K.food, [zx, zy, rx, ry] = d.zone, oy = d.out ? 152 : 0, Z = { x: 400 + zx, y: 596 + oy + zy, rx, ry }, on = []; Game.garnish = { dish: id, on };
    food.over = g => { for (const e of on) one(g, e, zx + e.u * rx, oy + zy + e.v * ry + (e.up || 0), e.k ?? 1); };
    // a place on the food for a point on the stage, never over the edge
    const spot = (x, y) => { let u = (x - Z.x) / rx, v = (y - Z.y) / ry; const q = Math.hypot(u, v); if (q > .92) { u *= .92 / q; v *= .92 / q; } return { u, v }; };
    // a piece that comes down on another one slides to the nearest clear place, so that everything that was chosen can be seen
    const free = (t, q) => {
      const a = ART[picOf(t)], need = T[t].s * (a.w + a.h) * .36, whole = on.filter(e => e.goal).map(e => e.goal), gap = (u, v) => Math.min(999, ...whole.map(e => Math.hypot((u - e.u) * rx, (v - e.v) * ry))); let best = q, most = gap(q.u, q.v); if (most >= need) return q; const turn = Math.random() * TAU;
      for (let r = 14; r < 150; r += 10) for (let i = 0; i < 12; i++) { const u = q.u + Math.cos(turn + i * TAU / 12) * r / rx, v = q.v + Math.sin(turn + i * TAU / 12) * r / ry; if (Math.hypot(u, v) > .92) continue; const g = gap(u, v); if (g >= need) return { u, v }; if (g > most) { most = g; best = { u, v }; } }
      return best;
    };
    const list = plates(S, d.items), told = {}; let count = 0, b = null, bits = 0; await S.wait(.8); S.ask('gar_' + id); pal.act('peek', { dir: 1 });
    const over = (p, inn, dt) => { // a dish of small things is tipped and shaken for as long as it is over the food
      if (!p.bit) return; const live = inn && p.shed < T[p.gar].n && bits < MAXBITS; p.r += ((live ? Math.sin(S.t * 26) * .13 + .3 : 0) - p.r) * Math.min(1, dt * 14); if (!live) return; p.acc += dt * 26;
      while (p.acc > 1 && p.shed < T[p.gar].n && bits < MAXBITS) { p.acc--; p.shed++; bits++; const q = spot(p.x + rand(-46, 46), p.y + 62 + rand(-22, 22)), e = { id: p.gar, ...q, r: rand(0, 6), up: -70, k: 1.15 }; on.push(e); S.to(e, { up: 0, k: 1 }, .24, Ease.in); if (p.shed % 5 === 1) Sound.sfx(T[p.gar].sound, { vol: .55, rate: rand(.95, 1.1), gap: .12 }); }
      if (p.shed >= T[p.gar].n) { p.full = true; S.w.held = null; S.answer(p); }
    };
    for (;;) {
      const got = await S.dragTo(b ? [...list, b] : list, { to: Z, hint: b && count > 3 ? b : list[count % list.length], mark: !count, hands: true, over, let: (p, inn) => p.bell ? 'done' : p.bit ? p.shed > 5 ? 'done' : 'home' : inn ? 'done' : 'home' });
      if (got.bell) { ring(S, b, pal, rumi); break; }
      count++; S.line = null;
      if (got.bit) { got.shed = got.acc = 0; S.to(got, { r: 0 }, .15); S.slideHome(got); }
      else {
        const m = got.mid(), q = spot(m.x, m.y), e = { id: got.gar, ...q, r: rand(-.35, .35), flip: Math.random() < .5, k: 1.16, goal: free(got.gar, q) }; if (/broccoli|corn|strawberry|raspberry|butter|cheese/.test(got.gar)) { e.r *= .4; e.flip = false; } on.push(e); S.to(e, { k: 1, ...e.goal }, .3, Ease.back); Sound.sfx(id === 'hot_pot' || id === 'ramen' ? 'plop' : 'squish', { vol: .75, rate: 1 + count * .03 });
        if (id === 'hot_pot') for (let i = 0; i < 7; i++) S.puff('fx_drop', m.x + rand(-24, 24), m.y, { vx: rand(-90, 90), vy: rand(-180, -80), g: 680, life: .5, s: rand(.2, .36), z: 41 });
        Object.assign(got, { x: got.back.x, y: got.back.y, r: 0, s: 0 }); S.layer(got, got.back.z); S.to(got, { s: got.back.s }, .35, Ease.back);
      }
      food.squish(1.4); S.stars(Z.x + on[on.length - 1].u * rx, Z.y + on[on.length - 1].v * ry, 5); if (count === 1 || count % 3 === 0) S.react(pick([pal, pal, rumi]), pick(['happy', 'giggle', 'wow']), { vol: .55 });
      if (count >= MAX) { S.say('gar_' + got.gar); await S.wait(.5); break; }
      const first = !told[got.gar]; told[got.gar] = true; if (first) { const said = S.say('gar_' + got.gar); if (count === 1) said.then(() => { if (S.w && !S.w.held && Game.garnish && Game.garnish.on === on && !S.line) S.ask('gar_more'); }); }
      if (!b) b = bell(S, d.bell); if (count > 1) S.line = 'gar_more';
    }
    S.line = null; if (b && count >= MAX && !b.gone) ring(S, b, pal, rumi); list.away(); for (const e of on) Object.assign(e, { up: 0, k: 1 }, e.goal); await S.wait(.25); food.squish(2); S.hearts(400, 470, 4); await S.say('gar_done'); paint(id); if (d.out || d.work) food.over = null; await S.wait(.2);
  }

  // ================================================================ a face for the rice balls, cut from nori, carrot and ham. Every piece has its own place on the rice.
  const FACE = { eyes: { at: [0, -154], s: .82, s0: .95 }, happyeyes: { at: [0, -154], s: .82, s0: .95 }, mouth: { at: [0, -123], s: .62, s0: 1.1 }, whiskers: { at: [0, -132], s: .92, s0: .7 }, ears: { at: [0, -222], s: .86, s0: .66 }, cheeks: { at: [0, -128], s: .92, s0: .86 } }, ORDER = ['ears', 'cheeks', 'whiskers', 'eyes', 'happyeyes', 'mouth'];
  // the first bite takes the top of the rice ball, so the ears go with it
  const face = (g, bites = 0, on = Game.face) => { if (on) for (const f of ORDER) if (on.includes(f) && !(bites && f === 'ears') && ART['gar_' + f]) ART['gar_' + f].draw(g, ...FACE[f].at, FACE[f].s); };
  const faceKey = () => Game.face ? Game.face.join() : '';
  async function rice(K, name) {
    if (name === 'washHands') Game.face = null; if (name !== 'wrapRice') return; const { S, pal, rumi, ball } = K, all = Object.keys(FACE);
    try { await loaded([...all.map(f => 'gar_' + f), 'gar_bell']); if (all.some(f => !ART['gar_' + f])) return; } catch (e) { return; }
    Sound.ready(['gar_eyes', 'gar_face', 'gar_more', 'gar_face_done']); const on = Game.face = [], was = ball.over; ball.over = (g, p) => { if (was) was(g, p); face(g, 0, on); }; if (K.paws) for (const m of K.paws) S.to(m, { y: 1300 }, .4, Ease.in); await S.to(ball, { x: 400, y: 706, s: 1.2 }, .45, Ease.back);
    const spot = p => { const f = FACE[p.gar]; if (!f) return { x: ball.x, y: ball.y - 150, rx: 118, ry: 76 }; return { x: ball.x + f.at[0] * ball.s, y: ball.y + f.at[1] * ball.s, rx: 118, ry: 76 }; }, ghost = (g, p) => { if (p.bell) return; const f = FACE[p.gar], a = ART[p.pic], c = spot(p), z = f.s * ball.s; g.save(); g.globalAlpha *= .5 + Math.sin(S.t * 4) * .12; g.translate(c.x, c.y); g.drawImage(shapeOf(p.pic), -a.ax * z, -a.ay * z, a.w * z, a.h * z); g.restore(); };
    const put = async p => { const f = FACE[p.gar], c = spot(p); S.line = null; S.layer(p, 40); await S.to(p, { x: c.x, y: c.y, s: f.s * ball.s, r: 0 }, .16, Ease.out); S.drop(p); on.push(p.gar); Sound.sfx('nori', { vol: .7 }); Sound.sfx('plop', { vol: .5 }); ball.squish(1.8); S.stars(c.x, c.y, 8); S.react(pick([pal, rumi]), pick(['giggle', 'happy', 'wow']), { vol: .6 }); };
    const look = t => FACE[t]; let list = plates(S, ['eyes', 'happyeyes'], look); await S.wait(.7); S.ask('gar_eyes'); await put(await S.dragTo(list, { to: spot, ghost, hint: list[0], mark: false })); list.away(); await S.wait(.5);
    list = plates(S, ['mouth', 'whiskers', 'ears', 'cheeks'], look); let left = [...list], b = null; await S.wait(.7); S.ask('gar_face');
    while (left.length) { const got = await S.dragTo(b ? [...left, b] : left, { to: spot, ghost, hint: left[0], mark: false, let: (p, inn) => p.bell || inn ? 'done' : 'home' }); if (got.bell) break; left = left.filter(p => p !== got); await put(got); S.line = 'gar_more'; if (!b && left.length) b = bell(S, 366); }
    S.line = null; if (b) ring(S, b, pal, rumi); list.away(); await S.wait(.3); ball.squish(3); S.hearts(400, 430, 6); S.react(pal, 'wow'); await S.say('gar_face_done'); for (const k in oniCache) delete oniCache[k]; await S.wait(.3);
  }

  return { after, rice, face, faceKey, draw, paint, plain, dishes: D, toppings: T };
})();

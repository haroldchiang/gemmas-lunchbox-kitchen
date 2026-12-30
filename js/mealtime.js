// Mealtime: how the friends eat together, for the picnic (rice balls) and for the table (all other dishes).
// A meal is: an opening, the first bite (eaten the way that food is really eaten), one or two moments, and an ending.
// Each part is picked from a small pack of cards. What was seen longest ago comes first, so two meals in a row are never the same.
// Every move by the child ends in a bite for everybody, so there are no taps that only say "again".
//   await Mealtime.play(S, { card, cast, dish, box, food })
// Load it after friends.js and before main.js.
// For testing: ?meal=cheers,napkin,photo puts those parts into the meal.
const Mealtime = (() => {
  const KEY = 'lunchbox-kitchen-mealtime', force = (new URLSearchParams(location.search).get('meal') || '').split(',').filter(Boolean);
  let seen = []; try { const d = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(d)) seen = d.filter(n => typeof n === 'string').slice(-60); } catch (e) { /* private browsing */ }
  const note = n => { seen = [...seen.filter(q => q !== n), n]; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* private browsing */ } };
  // the card that was seen longest ago; cards that were never seen come first, in any order
  function draw(names, not = []) {
    const f = names.find(n => force.includes(n) && !not.includes(n)); if (f) return note(f), f;
    const all = names.filter(n => !not.includes(n)), age = n => seen.indexOf(n), low = Math.min(...all.map(age)), n = pick(all.filter(q => age(q) === low)); if (n) note(n); return n;
  }

  // ---- how each food is eaten
  const LIFT = { ramen: '#f0cf7c', beef_noodle_soup: '#ecd6a0', pad_thai: '#dc9a50', hot_pot: '#f1dca2' };
  const TOOL = { teriyaki_chicken: 'chopsticks', cabbage: 'chopsticks', ravioli: 'fork', trofie_pesto: 'fork', poutine: 'fork', macaroni_cheese: 'fork' };      // other bowls: a spoon
  const way = id => LIFT[id] ? 'lift' : id === 'spaghetti' ? 'twirl' : BOWL[id] ? 'feed' : 'chomp';
  const COOL = ['onigiri', 'smorrebrod', 'afternoon_tea', 'scones', 'pineapple_cake', 'pain_au_chocolat', 'kaya_toast', 'coco_bread', 'koulouri', 'pan_con_tomate', 'tamagoyaki', 'spring_rolls'];      // nothing to blow on
  // sauce round a messy mouth: always orange, yellow, green, brown or white, so that it can never look like a scratch
  const SAUCE = { spaghetti: '#f08a3c', lasagne: '#f08a3c', pizza: '#f08a3c', ravioli: '#f08a3c', trofie_pesto: '#7fa838', butter_chicken: '#f0983a', mapo_tofu: '#ee8a3a', bibimbap: '#ee8a3a', hamburger: '#f4bd3a', macaroni_cheese: '#f6bd42', elote: '#fbeec6', poutine: '#96602f', scones: '#fff6e4', afternoon_tea: '#fff6e4', pan_con_tomate: '#f0984a', smorrebrod: '#fdf0c0', pierogi: '#fbf0d8', kaya_toast: '#a9b84c', ramen: '#c88a42', beef_noodle_soup: '#a8693a', pad_thai: '#d98f42', hot_pot: '#c88a42', cabbage: '#a8733c', teriyaki_chicken: '#8f5426' };

  // ================================================================ the meal
  // o: card, cast, dish (the food on the table), box (the lunchbox with box.sides; on the picnic it is the dish as well),
  // food(g, bites) paints one portion standing on (0, 0). The scene has greeted everybody and set S.place; it says "all gone" afterwards.
  async function play(S, o) {
    const { card, cast, dish, box, food } = o, id = card.id, table = S.items.some(q => q.pic === 'palace_table'), theirs = S.place;
    const M = { S, card, cast, dish, box, food, id, table, near: null, hot: card.spicy === true, slurp: card.serve.eat === 'slurp' };
    let seats = []; M.front = () => { const s = View.wide ? 1 : .94, a = ART[dish.pic] || { ay: dish.h * .62 }, y = View.wide ? 762 : 770; return { x: 400, s, y: M.gone ? y : Math.min(y, dish.y - a.ay * dish.s + 300 * s) }; };      // the mouth stays above the food
    // when one friend leans in, the others make room
    M.spot = a => { const p = seats[cast.indexOf(a)]; if (!M.near) return p; if (a === M.near) return M.front(); const k = cast.filter(q => q !== M.near).indexOf(a); return { ...p, x: [View.wide ? -70 : 60, View.wide ? 868 : 740, View.wide ? 118 : 196][k] }; };
    const onTable = [...new Set([dish, box])]; S.place = () => { if (M.gone) for (const q of onTable) q.y = M.base.get(q); theirs(); M.base = new Map(onTable.map(q => [q, q.y])); if (M.gone) for (const q of onTable) q.y = below(q, q.y); seats = cast.map(a => ({ x: a.x, y: a.y, s: a.s })); for (const a of cast) a.pose(M.spot(a)); if (M.also) M.also(); }; S.place();
    const plan = S.meal = [], did = n => plan.push(n); await needArt();
    const warm = COOL.includes(id) ? null : S.every(.5, () => { if (!M.cooled) S.steam(dish.x, dish.y - 190 * dish.s, 90, .7); });

    // the opening, and everybody has some food
    const first = id === Tea.id ? 'tea' : draw(['pass', 'cheers', ...(COOL.includes(id) ? [] : ['blow'])]); did(first); await PART[first](M);
    // the first bite
    did(way(id)); await PART[way(id)](M); await munch(M, 1, M.hot);
    if (M.hot) { await S.say('spicy'); await S.wait(.8); } else { cast.forEach(a => S.hearts(a.x, a.y - 620 * a.s, 2)); S.react(cast[2], 'purr'); await S.say('yum'); }
    // the child decides whether there is chilli: that is one moment of this meal
    let turns = 2; if (card.spicy === 'optional' && id !== 'onigiri') { await chilli(M); turns = 1; }
    const own = 'own_' + pick(cast.filter(a => OWN[a.id]).sort((a, b) => seen.indexOf('own_' + a.id) - seen.indexOf('own_' + b.id)).slice(0, 1)).id, used = [];
    for (let t = 0; t < turns; t++) {
      const left = (box.sides || []).filter(Boolean), names = ['napkin', 'share', 'band', cast.map(a => 'own_' + a.id).find(n => force.includes(n)) || own, ...(left.length > 1 ? ['side'] : [])];
      const n = draw(names, used); used.push(n); did(n); await (n.startsWith('own_') ? OWN[n.slice(4)](M, cast.find(a => a.id === n.slice(4))) : PART[n](M)); await home(M);
      const last = t === turns - 1; munch(M, last ? 3 : 2, M.hot && !t); eatSide(S, box, cast, last ? 3 : 2); await S.wait(M.hot && !t ? 2.6 : 1.5);
    }
    if (warm) warm.stop(); cast.forEach(a => { a.setRest({ mood: M.hot ? 'hot' : 'happy' }); a.hold = null; a.settle(); a.act('lick'); }); await S.wait(.7); leave(S, [dish, box].filter((q, i, l) => l.indexOf(q) === i), 0, 520);
    const end = M.hot ? 'milk' : draw(['photo', 'wipe', 'stack', ...(id === 'onigiri' ? ['milk'] : [])]); did(end); await PART[end](M);
    S.place = theirs; return plan;
  }

  // ---- shared pieces
  const kOf = a => a.k || a.s, mouth = a => { const h = a.mouthAt(); return { x: h.x, y: h.y + (a.nod || 0) * kOf(a) }; };
  const NAMES = ['meal_napkin', 'meal_water', 'meal_camera', 'meal_plate', 'meal_tray'];
  const needArt = () => need([...NAMES, 'spoon', 'fork', 'chopsticks', 'milk', 'tomato']);
  const holding = (M, a) => { a.busy = true; if (!a.bites) a.bites = 0; a.hold = g => { g.save(); g.translate(0, 74); M.food(g, a.bites); g.restore(); }; a.heavy = !!BOWL[M.id]; a.holdW = M.id === 'elote' ? 45 : 62; a.setRest({ armL: -2.72, armR: -2.72, mood: 'calm' }); };
  const empty = a => { a.hold = null; a.busy = true; a.setRest({ mood: 'calm' }); };
  // food in slices: one slice goes with every portion, and Rumi brings more when there are not enough
  const take = M => { const d = M.dish; if (d.left === undefined) return; if (!d.left) d.left = d.all; d.left--; };
  async function more(M, n) { const { S, dish } = M; if (!(dish.left < n)) return; const { s } = dish; await S.to(dish, { s: 0 }, .25, Ease.in); dish.left = dish.all; Sound.sfx('pop'); await S.to(dish, { s }, .5, Ease.back); }
  // one portion hops from the dish to a friend
  async function help(M, a, i) { const { S, dish } = M; take(M); Sound.sfx('pop', { rate: 1 + i * .1, gap: 0 }); const o = S.add(new Prop(null, dish.x + (i - 1.5) * 40, dish.y - 90, { z: 20, w: 120, h: 120, s: .4, paint: g => M.food(g, 0) })); await S.arc(o, a.x, a.y - 256 * kOf(a), .55, 90, { s: kOf(a) }); S.drop(o); a.bites = 0; holding(M, a); }
  // a friend leans in close, over the food; the others make room
  async function lean(M, a, z = 7) { M.near = a; M.S.layer(a, M.table ? 7 : z); a.busy = true; await Promise.all(M.cast.map(q => M.S.to(q, M.spot(q), .55, q === a ? Ease.back : Ease.io))); }
  async function home(M) { const a = M.near; if (!a) return; M.near = null; M.S.line = null; await Promise.all(M.cast.map(q => M.S.to(q, M.spot(q), .45))); M.S.layer(a, 3 + (M.cast.indexOf(a) % 2) * .1); if (!a.hold) holding(M, a); }
  // the food on the table slides down for a moment, and comes back to where the scene wants it. Tall things, such as the cake stand, go down until nothing of them is to be seen
  const below = (q, y) => Math.max(y + 460, View.B + 40 + q.y - q.box().y0);
  function clear(M) { const { S, dish, box } = M, l = [...new Set([dish, box])], base = q => M.base.get(q); const was = M.cooled; M.cooled = M.gone = true; const go = Promise.all(l.map(q => S.to(q, { y: below(q, base(q)) }, .45, Ease.in))); return async () => { await go; M.cooled = was; M.gone = false; await Promise.all(l.map(q => S.to(q, { y: base(q) }, .5, Ease.back))); S.place(); }; }
  const crumbs = (M, a, n = 6) => { const m = mouth(a), k = kOf(a); for (let i = 0; i < n; i++) M.S.puff(null, m.x + rand(-26, 26) * k, m.y + 8, { dot: CRUMB[M.card.serve.eat] || '#fff3da', vx: rand(-90, 90), vy: rand(-70, 10), g: 520, s: 1.1 * k + .3, r: rand(0, 3), life: .6, z: 30 }); };
  const noise = M => Sound.sfx(M.slurp ? 'slurp' : M.card.serve.eat === 'crunch' || M.id === 'onigiri' ? 'crunch' : 'squish', { vol: .8 });
  async function munch(M, n, spicy) { const { S, cast } = M; cast.forEach((a, i) => S.wait(i * .13).then(() => { a.bites = n; a.chew = 1.5; a.mood = 'yum'; S.noise(a, 'munch', .8); crumbs(M, a, 5); })); noise(M); if (M.id === 'onigiri') Sound.sfx('nori', { vol: .6 }); await S.wait(1.5); if (spicy) cast.forEach((a, i) => S.wait(i * .18).then(() => spice(S, a, a.id === 'toast' ? 1.25 : 1))); }
  const yum = (M, a) => { a.mouthTo = 0; a.chew = 1.4; a.mood = 'yum'; M.S.noise(a, 'munch', .9); crumbs(M, a); };
  const well = async (M, line, x = 400, y = 420) => { const { S } = M; S.line = null; Sound.sfx('success'); S.stars(x, y, 14); if (line) await S.say(line); };
  // a friend that the child has not helped for a while
  const guest = (M, no = []) => { const l = M.cast.filter(a => a.id !== 'rumi' && !no.includes(a)); M.turn = (M.turn ?? (Math.random() * 3 | 0)) + 1; return l[M.turn % l.length]; };
  const flowTo = (o, f, k = .4) => { o.tick = dt => { const t = f(), e = soft(k, dt); o.x += (t.x - o.x) * e; o.y += (t.y - o.y) * e; }; };
  const thing = (S, x, y, w, h, z, paint, p = {}) => S.add(new Prop(null, x, y, { z, w, h, paint, ...p }));
  // drags one thing to a friend's mouth; the mouth opens as it comes near
  async function toMouth(M, a, q, line, r = 1) { const { S } = M; S.ask(line); await S.dragTo([q], { hint: q, to: () => { const m = mouth(a); return { x: m.x, y: m.y, rx: 88 * r, ry: 80 * r }; }, over: p => { const m = mouth(a), d = Math.hypot(p.mid().x - m.x, p.mid().y - m.y); a.mouthTo = clamp(1.15 - d / 300, 0, 1); a.lookToX = clamp((p.x - m.x) / 200, -1, 1); a.lookToY = clamp((p.y - m.y) / 200, -1, 1); } }); S.line = null; a.lookToX = a.lookToY = 0; }

  const PART = {
    // ================================================================ openings
    // the child hands the first plate to a friend who is waving, and then the others help themselves
    async pass(M) {
      const { S, cast, dish } = M, a = guest(M), q = thing(S, dish.x, dish.y - 30, 150, 130, 24, g => { g.translate(0, 58); M.food(g, 0); }, { s: .3 }); take(M); cast.forEach(c => { c.idles = false; }); a.act('bigwave'); S.noise(a, 'hello'); Sound.sfx('pop'); await S.to(q, { s: 1.1 }, .4, Ease.back);
      const beat = S.every(1.9, () => { if (!a.gest) a.act('wave'); }); S.ask('meal_pass'); await S.dragTo([q], { hint: q, to: () => ({ x: a.x, y: a.y - 300 * kOf(a), rx: 105, ry: 150 }) }); beat.stop(); cast.forEach(c => { c.idles = true; }); await S.to(q, { x: a.x, y: a.y - 314 * kOf(a), s: kOf(a) }, .2); S.drop(q); a.bites = 0; holding(M, a); a.mood = 'happy'; S.hearts(a.x, a.y - 600 * a.s, 4); S.noise(a, 'happy'); Sound.sfx('choose');
      await S.say('meal_pass_done'); await Promise.all(cast.filter(q => q !== a).map((q, i) => S.wait(i * .16).then(() => help(M, q, i)))); await S.wait(.2);
    },
    // steam means hot: the child blows it away with a finger
    async blow(M) {
      const { S, cast, dish } = M, clouds = []; for (let i = 0; i < 15; i++) { const x = rand(-170, 170), y = rand(-150, 40); clouds.push(S.prop('fx_steam', dish.x + x, dish.y - 200 * dish.s + y - 40, { z: 23 + i * .01, s: 0, a: .85, bob: 7, r: rand(-1, 1), k: rand(1.5, 2.1) })); S.wait(i * .03).then(() => S.to(clouds[i], { s: clouds[i].k }, .6, Ease.out)); }
      Sound.sfx('steam'); cast.forEach((a, i) => S.wait(i * .1).then(() => S.react(a, 'wow', { quiet: i > 0 }))); S.ask('meal_blow'); let gone = 0, puffT = 0, dir = 1, lx = 400;
      await S.stroke({ way: 'any', zone: { x: dish.x, y: dish.y - 130, rx: 260, ry: 170 }, need: 1500, tap: 0, sound: 'whoosh', gap: 420, on: (p, d, x) => { if (Math.abs(x - lx) > 3) { dir = Math.sign(x - lx); lx = x; } while (gone < Math.floor(p * clouds.length)) { const c = clouds[gone++]; S.to(c, { x: c.x + dir * rand(260, 420), y: c.y - rand(40, 160), a: 0, s: c.k * 1.5 }, .8, Ease.out).then(() => S.drop(c)); } if (S.t - puffT > .45) { puffT = S.t; for (const a of cast) { a.mood = 'wow'; a.mouthTo = .3; const m = mouth(a); S.puff('fx_steam', m.x, m.y, { vx: (dish.x - m.x) * .5, vy: 150, life: .7, s: .12, s1: .5, a: .4, z: 22 }); } } } });
      M.cooled = true; cast.forEach(a => a.settle()); await well(M, 'meal_blow_done', dish.x, dish.y - 150); await Promise.all(cast.map((a, i) => S.wait(i * .16).then(() => help(M, a, i)))); await S.wait(.2);
    },
    // afternoon tea: the child pours it (tea.js)
    async tea(M) { await Tea.pour(M, { clear, drink, help }); },
    // cheers: the child's cup meets the others in the middle
    async cheers(M) {
      const { S, cast } = M, y = () => View.wide ? 700 : 716, back = clear(M);
      const cups = cast.map((a, i) => S.prop('meal_water', a.x, 1200, { z: 24, s: .86 })); cups.forEach((c, i) => S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .08, vol: .6, gap: 0 }); enter(S, c, c.x, y(), .5); })); await S.wait(.7);
      const mine = cups[1], C = { x: 400, y: 545 }; cups.forEach((c, i) => { if (c !== mine) S.arc(c, C.x + [-92, 0, 30, 104][i], C.y + [0, 0, -46, 6][i] + 40, .6, 40, { r: [.12, 0, 0, -.12][i] }); }); cast.forEach((a, i) => { if (i !== 1) a.setRest({ armL: -.62, armR: -.62, mood: 'happy' }); }); S.ask('meal_cheers'); await S.dragTo([mine], { hint: mine, to: { x: C.x - 20, y: C.y + 14, rx: 105, ry: 100 } });
      S.line = null; await S.to(mine, { x: C.x - 28, y: C.y + 62, r: .05 }, .14); Sound.sfx('ding'); Sound.sfx('splash', { vol: .35 }); cups.forEach(c => c.squish(2)); S.stars(C.x, C.y - 40, 16); for (let i = 0; i < 12; i++) S.puff('fx_drop', C.x + rand(-60, 60), C.y - 60, { vx: rand(-150, 150), vy: rand(-260, -120), g: 700, life: .8, s: rand(.2, .45), z: 40 }); cast.forEach((a, i) => { a.setRest({ mood: 'happy' }); S.wait(i * .08).then(() => S.react(a, 'happy', { quiet: i > 2 })); }); await S.say('meal_cheers_done');
      await drink(M, cups, 'meal_water'); await back(); await Promise.all(cast.map((a, i) => S.wait(i * .16).then(() => help(M, a, i)))); await S.wait(.2);
    },

    // ================================================================ the first bite, as that food is really eaten
    // noodle soup: lift the noodles high with chopsticks, then slurp
    async lift(M) {
      const { S, dish } = M, a = guest(M), col = LIFT[M.id]; empty(a); await lean(M, a); const end = { v: 0 }, B = () => ({ x: dish.x, y: dish.y - 205 * dish.s }), tip = { x: B().x, y: B().y + 6, k: 0 }, rope = thing(S, 0, 0, 1, 1, 26, g => noodles(g, col, tip, M.sip ? mouth(a) : null, B(), tip.k, S.t, end.v)), st = S.prop('chopsticks', B().x, B().y, { z: 27, s: .8, a: 0 }); st.tick = () => { st.x = tip.x + 4; st.y = tip.y; }; S.to(st, { a: 1 }, .3); S.to(tip, { k: .12 }, .3); S.ask('meal_lift');
      await S.stroke({ way: 'up', zone: { x: 400, y: 520, rx: 190, ry: 170 }, need: 420, tap: 0, sound: 'swirl', gap: 160, on: p => { tip.k = Math.max(.12, p); const m = mouth(a); tip.y = lerp(B().y + 6, m.y + 6, p); tip.x = lerp(B().x, m.x, p); a.mouthTo = p; a.lookToY = 1 - p; } });
      S.line = null; a.mouthTo = .5; a.mood = 'yum'; Sound.sfx('slurp'); S.to(st, { a: 0 }, .25); M.sip = true; S.wait(.55).then(() => Sound.sfx('slurp', { rate: 1.1 })); await S.to(end, { v: 1 }, 1.15, Ease.in); M.sip = false; S.drop(rope, st); for (let i = 0; i < 8; i++) S.puff(null, mouth(a).x, mouth(a).y, { dot: 'rgba(214,150,70,.9)', vx: rand(-130, 130), vy: rand(-90, 10), g: 520, s: 1.6, life: .6, z: 30 }); yum(M, a); S.hearts(a.x, 240, 3);
      await S.say(M.card.country === 'Japan' ? 'meal_lift_japan' : 'meal_lift_done'); await home(M); 
    },
    // spaghetti: twirl it round the fork
    async twirl(M) {
      const { S, dish } = M, a = guest(M); empty(a); await lean(M, a); const c = { x: dish.x, y: dish.y - 210 * dish.s }, F = { t: 0, n: 0, x: c.x, y: c.y - 6 }, f = thing(S, c.x, c.y, 110, 100, 27, g => { ART.fork.draw(g, 0, 0, .72); nest(g, F.n, F.t); }, { s: 1 }); f.tick = () => { if (!f.free) { f.x = F.x + Math.cos(F.t) * 44; f.y = F.y + Math.sin(F.t) * 20; } }; S.ask('meal_twirl');
      await S.stroke({ way: 'circle', zone: { x: c.x, y: c.y, rx: 185, ry: 125 }, need: 2100, tap: 0, sound: 'swirl', gap: 330, on: (p, d) => { F.t += d * .011; F.n = p; a.lookToY = .9; } }); f.free = true; f.tick = null; await toMouth(M, a, f, 'meal_open'); await S.to(f, { x: mouth(a).x, y: mouth(a).y + 8 }, .12); F.n = 0; yum(M, a); noise(M); S.to(f, { x: 700, y: 900, a: 0 }, .5).then(() => S.drop(f)); S.hearts(a.x, 240, 3); await S.wait(.6); await home(M);
    },
    // rice, curry, small pasta: fill the spoon and bring it to a friend's open mouth
    async feed(M) {
      const { S, dish } = M, a = guest(M), tool = TOOL[M.id] || 'spoon'; empty(a); await lean(M, a); const q = thing(S, dish.x, dish.y - 200 * dish.s, 120, 96, 27, g => { if (tool === 'chopsticks') { morsel(g, M, q.full); ART.chopsticks.draw(g, 4, 4, .72); } else { ART[tool].draw(g, 0, tool === 'spoon' ? 8 : 4, .78); morsel(g, M, q.full); } }, { s: 1, full: 1, a: 0 }); S.to(q, { a: 1 }, .25); Sound.sfx('dip'); await S.to(q, { y: q.y - 46, x: q.x + 96 }, .4, Ease.back);
      await toMouth(M, a, q, 'meal_feed'); await S.to(q, { x: mouth(a).x, y: mouth(a).y + 6 }, .12); q.full = 0; yum(M, a); noise(M); S.hearts(a.x, 240, 3); S.to(q, { x: 760, y: 900, a: 0 }, .5).then(() => S.drop(q)); await S.say('meal_feed_done'); await home(M);
    },
    // food for paws: the mouth opens and shuts, and the bite works when it is wide open. A miss is only a funny snap, and after three of them Rumi helps.
    async chomp(M) {
      const { S } = M, a = guest(M), back = clear(M); holding(M, a); a.bites = 0; await lean(M, a); a.setRest({ armL: -1.45, armR: -1.45, mood: 'calm' }); let t = 0, open = 0, easy = 0, miss = 0, stop = false, wide = false; const star = thing(S, 0, 0, 1, 1, 29, g => starSpot(g, S.t, 48), { a: 0 });
      a.tick = dt => { if (stop) return; t += dt; const k = (t % 3.5) / 3.5; open = wide ? Math.min(1, open + dt * 4) : bumpy(k, .16, .29, .88 + easy, .97); a.mouthTo = open * 1.05; a.mood = open > .5 ? 'wow' : 'calm'; const m = mouth(a); star.x = m.x + 150 * kOf(a); star.y = m.y - 10; star.a = open > .72 ? 1 : 0; }; S.ask('meal_chomp');
      for (;;) { await S.tapOn([a, star], { hint: { mid: () => mouth(a) } }); if (open > .35) break; miss++; easy = Math.min(.08, easy + .04); Sound.sfx('snap', { vol: .6, rate: 1.3 }); a.hop(22); S.noise(a, 'giggle', .6); t = .35; if (miss > 2) { wide = true; const r = M.cast.find(q => q.id === 'rumi'); if (r) { r.act('nod'); S.noise(r, 'happy', .6); } S.line = null; await S.say('help_bite'); break; } await S.say('meal_chomp_miss'); S.line = 'meal_chomp'; }
      stop = true; a.tick = null; S.drop(star); S.line = null; a.mouthTo = 1; a.rest.armL = a.rest.armR = -2.72; await S.wait(.2); a.setRest({ armL: -2.72, armR: -2.72, mood: 'calm' }); a.bites = 1; yum(M, a); noise(M); S.stars(a.x, mouth(a).y, 10); await S.say('meal_chomp_done'); await back(); await home(M);
    },

    // ================================================================ moments between two bites
    // a messy face: rub it clean with the napkin
    async napkin(M) {
      const { S } = M, a = guest(M), back = clear(M); empty(a); const mess = smear(M), P = () => { const m = mouth(a); return { x: m.x, y: m.y - 8 * kOf(a) }; }, spot = thing(S, 0, 0, 1, 1, 7.5, g => { const p = P(); g.translate(p.x, p.y - (a.hopT > 0 ? Math.sin((1 - a.hopT) * Math.PI) * a.hopH * kOf(a) : 0)); g.rotate(a.tilt); g.scale(kOf(a), kOf(a)); g.drawImage(mess.c, -mess.w / 2, -mess.h / 2, mess.w, mess.h); }); S.layer(a, 7); S.layer(spot, 7.5);
      await lean(M, a); S.react(a, 'giggle'); const n = S.prop('meal_napkin', 620, 1100, { z: 30, s: .8 }), H = { x: 600, y: 560 }; flowTo(n, () => H); S.ask('meal_napkin'); const z = P(); let half = 0;
      await S.stroke({ way: 'any', zone: { x: z.x, y: z.y, rx: 165, ry: 110 }, need: 1900, tap: 0, sound: 'rub', gap: 230, on: (p, d, x, y) => { H.x = x; H.y = y + 24; const q = P(), k = kOf(a); mess.rub((x - q.x) / k + mess.w / 2, (y - q.y) / k + mess.h / 2, 46); a.tiltTo = clamp((x - q.x) / 900, -.12, .12); a.mood = 'yum'; if (p > .55 && !half) { half = 1; S.noise(a, 'giggle', .5); } } });
      S.to(spot, { a: 0 }, .3).then(() => S.drop(spot)); n.tick = null; S.to(n, { y: 1200 }, .5, Ease.in).then(() => S.drop(n)); a.settle(); S.react(a, 'happy', { quiet: true }); await well(M, 'meal_napkin_done', a.x, P().y); await back();
    },
    // one friend has nothing left: share a piece
    async share(M) {
      const { S, dish } = M, a = guest(M); a.bites = 3; a.hold = null; a.idles = false; a.setRest({ armL: -.5, armR: -.5, mood: 'oops', lookY: .8 }); S.noise(a, 'oops'); a.hop(14); const glow = S.every(1.7, () => a.hop(10)); await S.wait(.5); await more(M, 1); take(M);
      const plate = S.prop('meal_plate', dish.x, dish.y + 420, { z: 23, s: .82, over: g => { g.save(); g.translate(0, 26); M.food(g, 0); g.restore(); } }); await S.to(plate, { y: dish.y - 60 }, .5, Ease.back); S.ask('meal_share'); await S.dragTo([plate], { hint: plate, to: () => ({ x: a.x, y: a.y - 270 * kOf(a), rx: 115, ry: 165 }) }); glow.stop();
      S.line = null; S.arc(plate, a.x, a.y - 250 * kOf(a), .2, 10, { s: .6, a: 0 }).then(() => S.drop(plate)); a.idles = true; a.bites = 1; holding(M, a); a.hop(50); a.mood = 'star'; S.noise(a, 'happy'); S.hearts(a.x, a.y - 560 * a.s, 8); for (const q of M.cast) if (q !== a) S.hearts(q.x, q.y - 600 * q.s, 1); await well(M, 'meal_share_done', a.x, a.y - 380 * a.s);
    },
    // munching music: the friends chew one after another, and the child plays them
    async band(M) {
      const { S, cast } = M, tune = [0, 1, 2, 3, 1, 3].map(i => cast[i]), rate = [1, 1.122, 1.26, 1.498]; S.ask('meal_band'); let quick = 0;
      const crowd = a => { const i = cast.indexOf(a); a.chew = .55; a.mood = 'yum'; a.hop(34); Sound.sfx('crunch', { rate: .8 + i * .18, vol: .7, gap: 0 }); Sound.sfx('ding', { rate: rate[i], vary: 0, vol: .55, gap: 0 }); crumbs(M, a, 5); const h = a.headAt(); S.puff('fx_star', h.x, h.y - 120 * a.s, { vy: -90, life: .8, s: .7, vr: 2 }); };
      const mark = thing(S, 0, 0, 1, 1, 31, g => star(g, 0, 0, .9), { a: 0, bob: 9 }); for (const a of tune) { const h = a.headAt(); S.to(mark, { x: h.x, y: h.y - 190 * a.s }, quick ? .18 : .01); mark.a = 1; await S.tapOn([a], { hint: a, wrong: () => { quick++; return false; } }); S.line = 'meal_band'; crowd(a); quick++; await S.wait(.16); }
      S.drop(mark); S.line = null; for (const i of [0, 1, 2, 3, 2, 1, 0]) { crowd(cast[i]); await S.wait(.2); } await well(M, 'meal_band_done');
    },
    // a thought bubble shows a side dish: the child finds the same one
    async side(M) {
      const { S, box } = M, a = guest(M), on = box.sides.map((id, i) => id && i).filter(i => i !== null && i !== undefined && i !== false && box.sides[i]).slice(0, 3), want = pick(on); await need(on.map(i => sideOf(box.sides[i]).pic));
      const wide = View.wide, back = clear(M), X = i => 400 + (i - (on.length - 1) / 2) * (wide ? 256 : 244), Y = 686; empty(a); await lean(M, a);
      const trays = on.map((n, i) => { const s = sideOf(box.sides[n]), pic = ART[s.pic], f = 160 / Math.max(160, pic.w), pl = S.prop('meal_plate', X(i), 1200, { z: 20, s: .9 }), p = thing(S, X(i), 1190, 200, 140, 25, g => pic.draw(g, (pic.ax - pic.w / 2) * f, (pic.ay - pic.h / 2) * f, f), { n, pl }); S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .1, gap: 0 }); S.to(pl, { y: Y }, .5, Ease.back); S.to(p, { y: Y - 12 }, .5, Ease.back); }); return p; });
      const pic = ART[sideOf(box.sides[want]).pic], side = 1, bub = thing(S, wide ? 694 : 628, wide ? 150 : Math.max(View.T + 110, 40), 200, 150, 28, g => bubble(g, pic, -side), { s: 0, bob: 5 }); S.to(bub, { s: 1 }, .5, Ease.back); Sound.sfx('sparkle', { vol: .5 }); a.act('point', { dir: side }); S.noise(a, 'hello', .7); await S.wait(.6); for (const p of trays) p.home = { x: p.x, y: Y - 12, s: 1, r: 0, z: 25 }; S.ask('meal_side'); const good = trays.find(p => p.n === want);
      await S.dragTo(trays, { hint: good, mark: false, to: () => ({ x: a.x, y: a.y - 330 * kOf(a), rx: 175, ry: 190 }), let(q, inn) { if (!inn) return; if (q === good) return 'done'; S.slideHome(q); a.act('no'); S.noise(a, 'giggle', .6); bub.wobble(.7); S.say('meal_side_no'); return 'stay'; } });
      S.line = null; await S.to(good, { x: mouth(a).x, y: mouth(a).y, s: .4 }, .2); S.drop(good); box.sides[want] = null; S.to(bub, { s: 0 }, .25).then(() => S.drop(bub)); yum(M, a); Sound.sfx('crunch', { vol: .7 }); S.hearts(a.x, a.y - 600 * a.s, 6); await well(M, 'meal_side_done', a.x, mouth(a).y); S.drop(good.pl); for (const p of trays) if (p !== good) leave(S, [p, p.pl], 0, 560); await S.wait(.4); await back(); await home(M);
    },

    // ================================================================ endings
    async photo(M) {
      const { S, cast } = M, c = S.prop('meal_camera', 400, 1240, { z: 30, s: 1 }); await enter(S, c, 400, 650, .6); S.ask('meal_photo'); cast.forEach((a, i) => S.wait(i * .2).then(() => a.act(['cheer', 'wave'][i % 2]))); await S.tapOn(c); S.line = null; c.squish(3); Sound.sfx('click'); for (const n of ['three', 'two', 'one']) { cast.forEach(a => a.hop(12)); await S.say(n); }
      cast.forEach((a, i) => { a.settle(); a.idles = false; a.mood = 'happy'; a.act({ bramble: 'tinyclap', pickle: 'stretch' }[a.id] || 'trick'); a.hop(i % 2 ? 40 : 20); }); await S.wait(.75); c.a = 0; await S.wait(.06); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
      // a real photograph of the stage as it is now
      const w = Math.min(View.vw, 1010), y0 = View.wide ? 60 : 120, h = w * .591, k = View.S * View.dpr, pic = canvas(Math.min(900, w * k), Math.min(900, w * k) * h / w); pic.getContext('2d').drawImage(cv, (400 - w / 2 - View.L) * k, (y0 - View.T) * k, w * k, h * k, 0, 0, pic.width, pic.height); c.a = 1;
      Sound.sfx('snap'); const flash = thing(S, 400, 380, 1, 1, 95, g => { g.fillStyle = '#fff'; g.fillRect(-1400, -1400, 2800, 2800); }); await S.to(flash, { a: 0 }, .7, Ease.out); S.drop(flash); const f = thing(S, 400, 700, 480, 340, 40, g => frame4(g, pic), { s: .1, r: -.3 }); Sound.sfx('whoosh'); leave(S, c, 0, 560); await S.to(f, { x: 400, y: 380, s: View.wide ? 1.12 : 1.2, r: -.05 }, .7, Ease.back); S.stars(400, 260, 16); cast.forEach(a => { a.idles = true; }); await S.say('meal_photo_done'); await S.wait(1); await S.to(f, { y: View.T - 420, r: .2 }, .6, Ease.in); S.drop(f);
    },
    // crumbs on the table: wipe them up
    async wipe(M) {
      const { S, cast } = M, cx = 400, cy = 690, bits = [], cols = M.id === 'onigiri' ? ['#fffdf4', '#f4eedd', '#33432f'] : [CRUMB[M.card.serve.eat] || '#f3d9a8', '#d99a4c', '#b8702f']; for (let i = 0; i < 46; i++) { const t = rand(0, TAU), u = Math.sqrt(Math.random()); bits.push({ x: Math.cos(t) * u * 270, y: Math.sin(t) * u * 62, r: rand(5, 11), c: pick(cols), t: rand(0, 3), a: 1 }); } bits.sort((a, b) => a.y - b.y);
      const p = thing(S, cx, cy, 1, 1, 12, g => { for (const b of bits) if (b.a > .02) crumb(g, b); }, { a: 0 }); await S.to(p, { a: 1 }, .4); const n = S.prop('meal_napkin', 640, 1200, { z: 30, s: .86 }), H = { x: 640, y: 720 }; flowTo(n, () => H); S.ask('meal_wipe');
      await S.stroke({ way: 'any', zone: { x: cx, y: cy, rx: 290, ry: 100 }, need: 2300, tap: 0, sound: 'rub', gap: 230, on: (k, d, x, y) => { H.x = clamp(x, 100, 700); H.y = clamp(y, 610, 745); for (const b of bits) if (b.a && Math.hypot(cx + b.x - H.x, (cy + b.y - H.y) * 1.3) < 88) b.a = 0; for (let i = 0; i < bits.length * Math.max(0, k - .7) * 3.3; i++) bits[i].a = 0; } }); for (const b of bits) b.a = 0; n.tick = null; S.to(n, { y: 1240 }, .5, Ease.in).then(() => S.drop(n)); S.drop(p); for (let i = 0; i < 6; i++) S.puff('fx_star', cx + (i - 2.5) * 80, cy + rand(-30, 30), { life: .9, s: .5, vr: 2 }); cast[0].act('nod'); await well(M, 'meal_wipe_done', cx, cy - 40);
    },
    // empty bowls go on the tray, and they are counted
    async stack(M) {
      const { S, cast } = M, wide = View.wide, T = { x: 400, y: wide ? 672 : 640 }, bowl = !!BOWL[M.id] && M.id !== 'onigiri', lift = bowl ? 38 : 13, tray = S.prop('meal_tray', T.x, 1240, { z: 11, s: .82 }), low = Math.min(View.b - 56, 850), xs = wide ? [30, 770, 30] : [140, 400, 660], ys = wide ? [706, 706, 590] : [low, low, low]; await enter(S, tray, T.x, T.y, .5);
      const make = (x, y) => bowl ? thing(S, x, y, 130, 110, 20, g => { g.translate(0, 52); M.food(g, 3); }, { s: 1 }) : S.prop('meal_plate', x, y, { z: 20, s: .84 }); const put = (q, i) => S.to(q, { x: T.x, y: T.y - 8 - (bowl ? 40 : 4) - i * lift, s: q.s0 }, .16);
      const all = [[400, 420], ...xs.map((x, i) => [x, ys[i]])].map(([x, y], i) => Object.assign(make(i ? x : 400, 1240), { s0: bowl ? 1 : .84, go: [x, y] })); await S.to(all[0], { y: T.y - 8 - (bowl ? 40 : 4) }, .5, Ease.back); S.layer(all[0], 12); await Promise.all(all.slice(1).map((q, i) => S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .1, gap: 0 }); return S.to(q, { x: q.go[0], y: q.go[1] }, .5, Ease.back); })));
      const todo = all.slice(1); M.also = () => { const w = View.wide, l = Math.min(View.b - 56, 850), at = w ? [[30, 706], [770, 706], [30, 590]] : [[140, l], [400, l], [660, l]]; for (const q of todo) { const [x, y] = at[all.indexOf(q) - 1]; Object.assign(q, { x, y }); if (q.home) Object.assign(q.home, { x, y }); } }; S.ask('meal_stack'); let n = 0; while (todo.length) { const q = await S.dragTo(todo, { hint: todo[0], to: { x: T.x, y: T.y - 60, rx: 170, ry: 130 } }); todo.splice(todo.indexOf(q), 1); n++; await put(q, n); S.layer(q, 12 + n * .1); Sound.sfx('click', { rate: 1 + n * .1 }); q.squish(2); S.stars(T.x, q.y - 20, 7); S.say(['one', 'two', 'three'][n - 1]); S.line = 'meal_stack'; if (todo.length) S.react(pick(cast), 'happy', { vol: .5 }); }
      M.also = null; S.line = null; await S.wait(.7); await well(M, 'meal_stack_done', T.x, T.y - 120); leave(S, [tray, ...all], wide ? 1100 : 900, 0, .7); await S.wait(.5);
    },
    // a drink of milk; after spicy food it helps, too
    async milk(M) {
      const { S, cast } = M, hot = M.hot, milk = cast.map((a, i) => S.prop('milk', a.x + (i - 1.5) * -14, 1150, { z: 12, s: .95 })); milk.forEach((m, i) => S.wait(i * .1).then(() => { Sound.sfx('pop', { rate: 1 + i * .08, vol: .6, gap: 0 }); enter(S, m, m.x, 742, .5); })); await S.wait(.6); S.ask(hot ? 'milk_hot' : 'milk'); await S.tapOn(milk, { hint: milk[1] }); Sound.sfx('choose');
      await drink(M, milk, 'milk'); if (hot) cast.forEach(a => S.steam(a.x, a.y - 420 * a.s, 20, .6)); await S.say('better');
    },
  };

  async function drink(M, cups, pic) {
    const { S, cast } = M; await Promise.all(cups.map((m, i) => S.arc(m, cast[i].x, cast[i].y - 300 * cast[i].s, .5, 60, { s: .5, r: 0 }).then(() => { S.drop(m); const a = cast[i]; a.full = 1; a.hold = g => pic === 'milk' ? milkGlass(g, a.full) : pic === 'tea' ? (g.translate(0, 62), Tea.cup(g, a.full)) : waterCup(g, a.full); a.heavy = false; a.holdW = pic === 'milk' ? 54 : 60; a.setRest({ armL: -2.72, armR: -2.72, mood: 'yum' }); S.to(a, { full: .06 }, pic === 'milk' ? 2 : 1.3); })));
    Sound.sfx('gulp', { gap: 0 }); S.wait(.85).then(() => Sound.sfx('gulp')); cast.forEach(a => { a.heatTo = 0; a.spicy = 0; }); await S.wait(pic === 'milk' ? 2.1 : 1.5); cast.forEach(a => { a.hold = null; a.setRest({ mood: 'calm' }); a.settle(); a.act('tummy'); }); S.noise(cast[1], 'purr');
  }
  async function chilli(M) {
    const { S, cast } = M, c = S.prop('chilli', 170, 1200, { z: 24, s: .95 }), m = S.prop('milk', 640, 1200, { z: 24, s: 1.05 }); enter(S, c, 170, 700, .5); enter(S, m, 640, 716, .6); await S.wait(.4); S.ask('chilli'); const got = await S.tapOn([c, m], { hint: { mid: () => ((S.t / 1.6 | 0) % 2 ? c : m).mid() } }); M.hot = got === c; leave(S, M.hot ? m : c, 0, 500); Sound.sfx('choose');
    if (M.hot) { S.say('chilli_yes'); S.layer(got, 40); await S.arc(got, 400, 380, .5, 60, { s: .8, r: .4 }); Sound.sfx('sprinkle'); for (let i = 0; i < 46; i++) S.wait(i * .016).then(() => { const a = cast[i % 4]; S.puff(null, a.x + rand(-34, 34), a.y - 430 * a.s, { dot: pick(['#c8281c', '#e2502c', '#f0b04a']), vy: rand(60, 140), g: 260, s: rand(.8, 1.4), r: rand(0, 3), life: .55, z: 41 }); }); await S.wait(.7); leave(S, got, 0, -600); await munch(M, 1, true); await S.say('spicy'); await S.wait(.8); }
    else { S.react(cast[1], 'happy', { vol: .7 }); await S.say('chilli_no'); leave(S, got, 0, 500); }
  }

  // ================================================================ moments that belong to one friend
  // the smell of food wakes a sleepy friend, coaxes a shy one, and wins over a proud one
  async function offer(M, a, name, before, after) {
    const { S } = M, back = clear(M); empty(a); a.idles = false; await lean(M, a); before(a); take(M); const q = thing(S, View.wide ? 690 : 640, 700, 150, 130, 27, g => { g.translate(0, 58); M.food(g, 0); }, { s: .2 }); Sound.sfx('pop'); await S.to(q, { s: 1.25 }, .4, Ease.back); S.ask('meal_' + name);
    const waft = S.every(.35, () => S.steam(q.x, q.y - 40, 30, .45)); await S.dragTo([q], { hint: q, to: () => { const m = a.curl > .5 ? { x: a.x, y: a.y - 190 * kOf(a) } : mouth(a); return { x: m.x, y: m.y, rx: 135, ry: 120 }; }, over: (p, inn) => { if (inn && !a.gest) a.act('sniff', { sec: .8 }); } }); waft.stop(); S.line = null;
    await after(a, q); const m = mouth(a); await S.to(q, { x: m.x, y: m.y + 40, s: .9 }, .2); S.drop(q); a.idles = true; a.bites = 1; holding(M, a); yum(M, a); noise(M); S.hearts(a.x, m.y - 120, 7); await well(M, 'meal_' + name + '_done', a.x, m.y); await back();
  }
  async function catchThree(M, a, name, pic, s, act) {
    const { S, cast } = M; empty(a); a.idles = false; if (a.x !== 400) await lean(M, a); const c = () => ({ x: a.x, y: a.y - 560 * kOf(a) }), all = [0, 1, 2].map(i => S.prop(pic, a.x, a.y - 300 * kOf(a), { z: 28, s: .1, i, pad: 26, bob: 0 })); act(a); S.noise(a, 'trick'); Sound.sfx('whoosh'); const T0 = S.t;
    for (const q of all) { S.to(q, { s }, .4, Ease.back); q.tick = () => { const u = (S.t - T0) * .85 + q.i / 3 * TAU, w = View.wide ? 300 : 250; q.x = c().x + Math.cos(u) * w; q.y = Math.max(View.t + 80, 330 + Math.sin(u) * 150); if (pic === 'tomato') q.r = u * 2; }; } const beat = S.every(1.7, () => { if (!a.gest) act(a); }); S.ask('meal_' + name); const others = cast.filter(q => q !== a), left = [...all];
    let n = 0; while (left.length) { const q = await S.tapOn(left, { hint: left[0] }); left.splice(left.indexOf(q), 1); q.tick = null; const to = others[n++], m = mouth(to); Sound.sfx('pop', { rate: 1 + n * .12 }); S.stars(q.x, q.y, 6); S.say(['one', 'two', 'three'][n - 1]); S.line = 'meal_' + name; await S.arc(q, m.x, m.y, .5, 70, { s: s * .5 }); S.drop(q); if (pic === 'fx_heart') { S.hearts(m.x, m.y - 90, 4); to.hop(30); to.mood = 'happy'; S.noise(to, 'happy', .7); } else { to.chew = 1; S.noise(to, 'munch', .8); Sound.sfx('squish', { vol: .6 }); } }
    beat.stop(); S.line = null; a.idles = true; S.react(a, 'happy'); await S.wait(.3); await well(M, 'meal_' + name + '_done', a.x, 260);
  }
  async function count(M, a, name) {
    const { S, dish } = M; empty(a); await more(M, 3); await lean(M, a); S.react(a, 'purr'); S.ask('meal_' + name); dish.pad = 40; for (let n = 1; n <= 3; n++) { await S.tapOn([dish], { hint: dish }); take(M); dish.squish(2); S.line = 'meal_' + name; Sound.sfx('pop', { rate: 1 + n * .12 }); const q = thing(S, dish.x, dish.y - 90, 130, 130, 27, g => { g.translate(0, 58); M.food(g, 0); }, { s: .5 }); a.mouthTo = 1; await S.arc(q, mouth(a).x, mouth(a).y, .5, 130, { s: .55 }); S.drop(q); yum(M, a); noise(M); S.say(['one', 'two', 'three'][n - 1]); await S.wait(.45); }
    dish.pad = 20; S.line = null; a.act('trick'); S.noise(a, 'trick'); await S.wait(.5); await well(M, 'meal_' + name + '_done', a.x, 300);
  }
  const OWN = {
    pickle: (M, a) => offer(M, a, 'pickle', b => { b.setRest({ mood: 'sleep', tilt: .16 }); b.lidTo = 1; b.nodTo = 22; M.S.noise(b, 'sleepy'); b.tick = () => { b.bubble = .45 + .35 * Math.sin(b.t * 2.2); }; }, async b => { b.tick = null; b.bubble = 0; b.setRest({ mood: 'calm' }); M.S.react(b, 'wow'); await M.S.wait(.6); }),
    bramble: (M, a) => offer(M, a, 'bramble', b => { b.tick = dt => { b.curl += (1 - b.curl) * soft(.12, dt); b.peep = Math.sin(b.t * 1.4) > -.2; b.roll = Math.sin(b.t * 5) * .03; }; M.S.noise(b, 'sleepy', .5); }, async b => { b.tick = null; await M.S.to(b, { curl: 0, roll: 0 }, .5); b.peep = false; M.S.noise(b, 'happy'); b.hop(24); await M.S.wait(.3); }),
    sesame: (M, a) => offer(M, a, 'sesame', b => { b.setRest({ armL: -.6, armR: -.6, mood: 'sniffy', tilt: -.12 }); b.nodTo = -12; M.S.noise(b, 'trick'); }, async b => { b.setRest({ mood: 'peep' }); await M.S.wait(.7); b.setRest({ mood: 'star' }); M.S.noise(b, 'wow'); await M.S.wait(.6); }),
    radish: async (M, a) => { const { S } = M; empty(a); a.idles = false; await lean(M, a); const hic = () => { a.hop(46); a.earV = -9; a.mood = 'wow'; a.mouthTo = .5; S.noise(a, 'oops', .7); Sound.sfx('hop', { vol: .6, rate: 1.3 }); S.puff('fx_bubble', mouth(a).x + 20, mouth(a).y, { vx: 40, vy: -120, life: 1, s: .4, s1: .8 }); S.wait(.4).then(() => { a.mouthTo = 0; a.mood = 'oops'; }); }; hic(); const beat = S.every(1.5, hic), c = S.prop('meal_water', 640, 1200, { z: 27, s: 1.05 }); await enter(S, c, 640, 700, .5); await toMouth(M, a, c, 'meal_radish', 1.3); beat.stop(); a.mood = 'yum'; await S.to(c, { x: a.x + 34, y: mouth(a).y + 86, r: -.35 }, .2); Sound.sfx('gulp', { gap: 0 }); await S.wait(.7); Sound.sfx('gulp', { gap: 0 }); await S.wait(.5); leave(S, c, 420, 300); a.idles = true; a.settle(); a.mood = 'happy'; await well(M, 'meal_radish_done', a.x, 330); },
    pip: (M, a) => catchThree(M, a, 'pip', 'tomato', .82, b => { b.act('bigwave', { plain: true }); }),
    plum: (M, a) => catchThree(M, a, 'plum', 'fx_heart', 1.55, b => { b.act('blowkiss', { plain: true }); }),
    toast: (M, a) => count(M, a, 'toast'), boba: (M, a) => count(M, a, 'boba'),
  };

  // ================================================================ small paintings
  const bumpy = (k, a, b, c, d) => k < a || k > d ? 0 : k < b ? Ease.soft((k - a) / (b - a)) : k > c ? 1 - Ease.soft((k - c) / (d - c)) : 1;
  const tone = (c, k) => { const v = hex(c).map(q => Math.round(clamp(k > 0 ? q + (255 - q) * k : q * (1 + k), 0, 255))); return `rgb(${v})`; };
  function noodles(g, col, tip, lips, bowl, k, t, gone) {
    const top = lips ? { x: lips.x, y: lips.y + 8 } : tip, end = lerp(bowl.y + 18, top.y + 6, gone); const n = 11; g.save(); g.lineCap = 'round';
    if (!lips || end - top.y > 6) for (const pass of [0, 1, 2]) for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2, w = (lips ? 13 : 26) + 6 * k, x0 = top.x + u * w, x1 = lerp(top.x, bowl.x, .9) + u * (w + 26 + 10 * Math.sin(i * 2.1)), sway = Math.sin(t * 5 + i) * 5 * k, my = (top.y + end) / 2; g.strokeStyle = pass === 0 ? tone(col, -.42) : pass === 1 ? tone(col, -.04 + (i % 3) * .05) : 'rgba(255,255,255,.55)'; g.lineWidth = pass === 0 ? 9 : pass === 1 ? 6.6 : 1.7; const o = pass === 2 ? -1.6 : 0; g.beginPath(); g.moveTo(x0 + o, top.y - 10 + Math.abs(u) * 9); g.bezierCurveTo(x0 + o + u * 6 + sway, lerp(top.y, my, .7), x1 + o + sway, my + 10, x1 + o, end + (i % 2) * 5); g.stroke(); }
    g.restore();
  }
  function nest(g, n, t) { if (n < .04) return; const rx = 14 + n * 34, ry = 12 + n * 26; g.save(); g.translate(0, -10); g.fillStyle = '#b5521f'; g.beginPath(); g.ellipse(0, 3, rx + 3, ry + 3, 0, 0, TAU); g.fill(); for (let i = 0; i < 7 + n * 12; i++) { const y = -ry + (i * 7.3 % (ry * 2)), h = Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) * rx, tilt = Math.sin(i * 2.4 + t) * 5; for (const [c, w] of [['#a8481c', 7], [['#e39a4a', '#eeae5e', '#d9853a'][i % 3], 5], ['rgba(255,255,255,.5)', 1.3]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-h, y - tilt); g.quadraticCurveTo(0, y + 12, h, y + tilt); g.stroke(); } } g.fillStyle = 'rgba(200,55,31,.8)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(Math.cos(i * 2.4) * rx * .5, Math.sin(i * 2.4) * ry * .5, 7, 4.5, i, 0, TAU); g.fill(); } g.restore(); }
  // a mouthful: the top of the real bowl of food, heaped up on the spoon
  function morsel(g, M, full) { if (!full) return; const a = ART[M.card.serve.hold], [y, rx, ry] = BOWL[M.id]; g.save(); g.translate(0, -8); g.fillStyle = 'rgba(60,30,10,.3)'; g.beginPath(); g.ellipse(2, 9, 44, 17, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 0, 43, 25, 0, 0, TAU); g.clip(); const k = 43 / (rx * .72); a.draw(g, 0, (a.ay - y) * k * 1.9, k, k * 1.9); const q = g.createRadialGradient(-12, -12, 6, 0, 0, 46); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,20,0,.42)'); g.fillStyle = q; g.fillRect(-60, -40, 120, 80); g.restore(); }
  // sauce, crumbs or rice round a mouth, on a canvas that a finger can rub clean
  function smear(M) {
    const w = 330, h = 210, q = 2, c = canvas(w * q, h * q), g = c.getContext('2d'); g.scale(q, q); const col = SAUCE[M.id], put = [[84, 96, 27], [118, 138, 21], [246, 100, 26], [208, 142, 22], [164, 152, 17], [62, 62, 12], [270, 64, 11]];
    if (M.id === 'onigiri' || !col) { const rice = M.id === 'onigiri' || M.id === 'chicken_rice', base = rice ? '#fffaf0' : '#dba45a'; for (const [x, y, r] of put) for (let i = 0; i < r * .42; i++) { const t = i * 2.4, u = r * Math.sqrt(i / (r * .42)); g.save(); g.translate(x + Math.cos(t) * u * 1.15, y + Math.sin(t) * u); g.rotate(i * 1.7); g.fillStyle = 'rgba(70,35,10,.35)'; g.beginPath(); g.ellipse(1, 2, 8, 5, 0, 0, TAU); g.fill(); g.fillStyle = tone(base, (i % 3 - 1) * .13); g.beginPath(); g.ellipse(0, 0, rice ? 8 : 4 + i * 1.3 % 4, rice ? 4.6 : 3.4 + i * 1.7 % 3, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-2, -1.6, 3, 1.3, 0, 0, TAU); g.fill(); g.restore(); } }
    else for (const [x, y, r] of put) { const blob = (k, dx, dy) => { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26 * TAU, u = r * k * (1 + .17 * Math.sin(t * 3 + x) + .1 * Math.sin(t * 5 + y)); g.lineTo(x + dx + Math.cos(t) * u * 1.22, y + dy + Math.sin(t) * u * .84); } g.closePath(); }; g.fillStyle = tone(col, -.4); blob(1.04, 0, 1.6); g.fill(); const f = g.createRadialGradient(x - r * .4, y - r * .4, 1, x, y, r * 1.3); f.addColorStop(0, tone(col, .3)); f.addColorStop(.45, col); f.addColorStop(1, tone(col, -.18)); g.fillStyle = f; blob(1, 0, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x - r * .42, y - r * .34, r * .26, r * .12, -.5, 0, TAU); g.fill(); }
    let last = null; return { c, w, h, rub(x, y, r) { const p = last && Math.hypot(x - last[0], y - last[1]) < 200 ? last : [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - p[0], y - p[1]) / 14)); g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 1; i <= n; i++) { const u = lerp(p[0], x, i / n), v = lerp(p[1], y, i / n), z = g.createRadialGradient(u, v, r * .4, u, v, r); z.addColorStop(0, '#000'); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); } g.restore(); last = [x, y]; } };
  }
  function crumb(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t); g.fillStyle = 'rgba(60,30,10,.28)'; g.beginPath(); g.ellipse(1.5, 3, b.r, b.r * .62, 0, 0, TAU); g.fill(); g.fillStyle = b.c; g.beginPath(); g.moveTo(-b.r, 1); g.quadraticCurveTo(-b.r * .7, -b.r * .7, 0, -b.r * .62); g.quadraticCurveTo(b.r, -b.r * .5, b.r, 2); g.quadraticCurveTo(b.r * .3, b.r * .75, -b.r, 1); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-b.r * .25, -b.r * .2, b.r * .4, b.r * .18, 0, 0, TAU); g.fill(); g.restore(); }
  function bubble(g, pic, side) { g.save(); g.shadowColor = 'rgba(60,30,10,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#fffdf6'; for (const [x, y, rx, ry] of [[0, 0, 108, 78], [side * 78, 84, 15, 12], [side * 98, 108, 9, 7]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); } g.restore(); g.strokeStyle = '#e8cfa2'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 102, 72, 0, 0, TAU); g.stroke(); const f = Math.min(150 / pic.w, 112 / pic.h); pic.draw(g, (pic.ax - pic.w / 2) * f, (pic.ay - pic.h / 2) * f, f); }
  function frame4(g, pic) { const W = 480, H = 340; g.save(); g.shadowColor = 'rgba(40,20,5,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = '#fffcf4'; g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, 10); g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(-W / 2 + 20, -H / 2 + 20, W - 40, H - 80, 5); g.clip(); const k = Math.max((W - 40) / pic.width, (H - 80) / pic.height); g.drawImage(pic, -pic.width * k / 2, -30 - pic.height * k / 2, pic.width * k, pic.height * k); g.restore(); g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 2; g.beginPath(); g.roundRect(-W / 2 + 20, -H / 2 + 20, W - 40, H - 80, 5); g.stroke(); [-44, 0, 44].forEach((x, i) => ART[i % 2 ? 'fx_star' : 'fx_heart'].draw(g, x, H / 2 - 29, .5)); }
  function waterCup(g, full) { const a = ART.meal_water; g.save(); g.beginPath(); const top = -78 + 96 * (1 - full); a.draw(g, 0, 60, .86); g.restore(); if (full < .97) { g.save(); g.globalAlpha = .55 * (1 - full); g.fillStyle = '#eef6f8'; g.beginPath(); g.roundRect(-35, -52, 70, Math.max(0, top + 78), 8); g.fill(); g.restore(); } }

  return { play, PART, OWN, draw, way, get seen() { return seen; } };
})();

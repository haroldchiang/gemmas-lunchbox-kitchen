// The pantry. The strip at the top is the shopping list, and the foods on it may go into the basket in any order. Other foods stand on the shelves as well; those slide back.
// The narrator helps by describing one food that is still needed. A moment later its picture appears above the friend, and after two wrong tries the friend points at it.
// Load it after dishes.js and before friends.js.
// Foods that are not in the recipe, each with the foods that look too much like it to stand on the same shelf.
const SPARE = {
  apple: ['tomato', 'tomatoes'], strawberries: ['scones_jam'], cucumber: ['hamburger_gherkins'], tomatoes: ['tomato', 'tomato_tin', 'pizza_sauce_bowl'], milk: ['cream', 'yoghurt', 'kaya_toast_coconut', 'coco_bread_coconut', 'roti_prata_milk'],
  pan_honey: ['honey', 'roti_prata_ghee', 'stock'], pan_sweetcorn: ['sweetcorn'], pan_carrot: ['carrot'], pan_bread: ['bread', 'pan_con_tomate_loaf', 'hamburger_buns', 'smor_rye'], pan_mushrooms: ['mushrooms', 'hp_mushrooms'],
  pan_cheddar: ['cheddar', 'parmesan', 'butter', 'mozzarella', 'elote_cotija', 'poutine_curds', 'ravioli_ricotta', 'tofu'], pan_lemon: ['lemon', 'lime'], pan_eggs: ['egg', 'eggs'], pan_potato: ['potato', 'ginger'], pan_prawns: ['prawns', 'spring_rolls_prawns', 'smor_in_prawn'] };
const mixed = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const spares = have => mixed(Object.keys(SPARE).filter(k => !have.includes(k) && !SPARE[k].some(q => have.includes(q)))).map(pic => ({ pic, no: 'no_' + pic.replace('pan_', '') }));

// a bubble with the picture of the food that is needed
function needBubble(g, pic) {
  g.save(); g.shadowColor = 'rgba(60,30,10,.32)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = 'rgba(255,253,247,.97)'; g.beginPath(); g.ellipse(0, 0, 96, 82, 0, 0, TAU); g.moveTo(23, 94); g.ellipse(10, 94, 13, 11, 0, 0, TAU); g.moveTo(25, 117); g.ellipse(18, 117, 7, 6, 0, 0, TAU); g.fill(); g.restore();
  g.strokeStyle = '#f0b94a'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, 89, 75, 0, 0, TAU); g.stroke(); const a = ART[pic]; if (a) { const s = Math.min(130 / a.w, 112 / a.h); a.draw(g, (a.ax - a.w / 2) * s, (a.ay - a.h / 2) * s, s); }
}

// list: the foods of the recipe, each { pic, k (its size), find, got, no (what the narrator says) }. extra: the foods that are not needed.
async function shopping(S, list, extra) {
  const spare = [...extra], ROOMY = 10, FEW = 4, letGo = keep => { for (const n in SPARE) if (n.startsWith('pan_') && !keep.includes(n)) { delete ART[n]; delete loading[n]; } }; letGo(spare.map(q => q.pic)); await need(spare.slice(0, 7).map(q => q.pic));
  const back = S.prop('basket_back', 400, 776, { s: .86, z: 10 }), front = S.prop('basket_front', 400, 776, { s: .86, z: 20 }), rumi = S.actor('rumi', 0, 0, .7, { z: 24 }), pal = S.actor(Game.friend, 0, 0, .7, { z: 24 }), want = {}; S.strip = new Strip(list.map(q => q.pic), true);
  const bubble = S.add(new Prop(null, 0, 0, { z: 26, s: 0, w: 170, h: 170, bob: 4, paint: (g, p) => sprite(g, p, want.pic + !!ART[want.pic], View.S * View.dpr, [-116, -100, 116, 148], q => needBubble(q, want.pic)) }));
  // two shelves of five. On a wide screen the friends stand in front of the ends of the lower one, and the bubble has the right end of the upper one
  // The upper row begins to the right of the arrow (beside the house) as far as there is room for that, and otherwise its first food is not so tall
  const stand = p => { const low = p.at > 4, i = p.at % 5, arrow = View.L + (View.h <= 520 ? 180 : 214) / View.S, from = View.wide ? low ? View.L + 236 : Math.max(-142, Math.min(arrow, View.R - 1126)) : 20, step = View.wide ? low ? (View.vw - 474) / 5 : 180 : 152, w = Math.min(168, step - 10), a = p.art, x = from + (i + .5) * step, tall = View.wide && !p.at && from + 6 < arrow ? clamp(254 - View.T - 110 / View.S, 120, 178) : 178, s = Math.min((p.food.k || 1) * .98, w / a.w, tall / a.h); return { x: x + (a.ax - a.w / 2) * s, y: (low ? 492 : 254) - Math.max(0, a.h - a.ay - 34) * s, s, r: 0, z: 5 }; };
  const items = [], put = (food, at, pop) => { const p = S.prop(food.pic, 0, 0, { z: 5, food, at }); p.home = stand(p); Object.assign(p, p.home); items.push(p); if (pop) { p.s = 0; S.to(p, { s: p.home.s }, .4, Ease.back); } return p; };
  const places = mixed([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); for (const q of list) q.p = put(q, places.shift()); for (let i = Math.min(4, ROOMY - list.length); i > 0 && spare.length; i--) put(spare.shift(), places.shift());
  S.place = () => {
    const w = View.wide; rumi.pose({ x: w ? View.L + 112 : 96, y: w ? 806 : View.b + 122, s: w ? .64 : .56 }); pal.pose({ x: w ? View.R - 112 : 704, y: w ? 806 : View.b + 122, s: w ? .64 : .56 }); const h = pal.headAt(); bubble.x = w ? h.x - 24 : 690; bubble.y = w ? 220 : pal.y - 640 * pal.s - 74;
    for (const p of items) { p.home = stand(p); if (!(S.w && S.w.held === p)) Object.assign(p, p.home); }
  }; S.place();
  const show = on => S.to(bubble, { s: on ? (View.wide ? .88 : .8) : 0 }, on ? .4 : .2, on ? Ease.back : Ease.in);
  // the arrow leads back to where the dish was chosen. The game asks first when there is something in the basket
  const left = [...list], asked = new Set(); UI.back(Game.via === 'menu' ? 'menu' : 'dream', Back.dish, () => left.length < list.length);
  // the child may start at once, while the narrator is still telling what to do
  S.react(pal, 'hello'); const hello = Promise.race([S.say('gather'), S.wait(8)]);
  for (let n = 0; left.length; n++) {
    // there are always a few foods to choose from
    for (const at of mixed([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).filter(i => !items.some(p => p.at === i))) if (items.length < FEW && spare.length) put(spare.shift(), at, true);
    // the narrator goes through the list. What the child leaves out is asked for again at the end
    const q = left.find(o => !asked.has(o)) || left[0]; asked.add(q);
    let miss = 0, open = true; want.pic = q.pic; const ask = () => { S.strip.next(list.indexOf(q)); S.ask(q.find); };
    if (n) ask(); else hello.then(() => S.wait(.2)).then(() => { if (open && !miss) ask(); }); S.wait(n ? 4.2 : 12).then(() => { if (open) show(true); });
    const wrong = p => {
      miss++; Sound.sfx('miss'); pal.act('no'); S.noise(pal, 'oops', .7); S.slideHome(p); show(true); const mine = miss;
      S.say(p.food.no).then(() => { if (open && mine === miss) { ask(); S.idle = -4; } }); if (miss > 1) { q.p.glowTo = .6; q.p.wobble(.8); const c = q.p.mid(); S.wait(.9).then(() => { if (open) { pal.act('point', { dir: c.x < pal.x ? -1 : 1 }); pal.look(c.x, c.y); } }); }
    };
    const got = S.dragTo([...items], { hint: q.p, to: { x: 400, y: 672, rx: 206, ry: 118 }, calm: () => 1.2, let: (p, inn) => { if (!inn) return ''; if (left.some(o => o.p === p)) return 'done'; wrong(p); return 'stay'; } }); S.idle = -4.5;
    // it is on the list: in it goes
    const p = await got, f = left.find(o => o.p === p), a = p.art, s = p.home.s * Math.min(.76, 120 / (a.w * p.home.s)), up = a.ay * s; open = false; show(false); q.p.glowTo = 0; left.splice(left.indexOf(f), 1); if (!left.length) UI.back(); items.splice(items.indexOf(p), 1); p.glowTo = 0; S.strip.tick(list.indexOf(f)); Sound.sfx('pop', { rate: 1 + n * .05 }); S.stars(p.mid().x, p.mid().y, 8); S.layer(p, 14); const said = S.say(f.got);
    await S.arc(p, 400 + [-100, 96, -40, 44, -78, 78, 0][n], 670 + Math.min(20, 90 - up * .3), .42, 70, { s, r: [-.16, .14, .06, -.08, .2, -.2, .04][n] }); Sound.sfx('basket', { rate: 1 + n * .03 }); back.squish(2.4); front.squish(2.4); S.react(n % 2 ? pal : rumi, pick(['happy', 'giggle', 'happy']), { vol: .7 }); await S.wait(.6); await Promise.race([said, S.wait(.9)]);
  }
  S.strip.next(-1); S.react(pal, 'happy'); S.react(rumi, 'happy', { quiet: true }); Sound.sfx('success'); S.stars(400, 600, 18); await S.say('gathered'); letGo([]);
}

// rice balls: the two other fillings stand on the shelf as well
SCENES.gather = { bg: 'bg_pantry', music: 'twinkle', get voice() { return ['gather', 'gathered', ...['rice', 'nori', 'salt', Game.filling].flatMap(n => ['find_' + n, 'got_' + n, 'no_' + n])]; }, async run(S) {
  const f = Game.filling, food = (n, pic, k) => ({ pic, k, find: 'find_' + n, got: 'got_' + n, no: 'no_' + n }), bowls = ['salmon', 'tuna', 'mentaiko'].filter(n => n !== f).map(n => food(n, 'bowl_' + n, .86));
  await shopping(S, [food('rice', 'rice_sack', .76), food('nori', 'nori_pack', .86), food('salt', 'salt_jar', .86), food(f, 'bowl_' + f, .86)], [...bowls, ...spares(['rice_sack'])]); return 'cook';
} };
SCENES.find = { bg: 'bg_pantry', music: 'twinkle', get voice() { return ['gather', 'gathered', ...Dishes.card.gather.flatMap((q, i) => [line('find' + i), line('got' + i), line('no' + i)])]; }, async run(S) {
  const list = Dishes.card.gather; await shopping(S, list.map((q, i) => ({ pic: q.pic, k: q.s, find: line('find' + i), got: line('got' + i), no: line('no' + i) })), spares(list.map(q => q.pic))); return 'make';
} };

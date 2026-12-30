// Side dishes: the child chooses a vegetable, something savoury and a fruit, and drags each one into the lunchbox.
// Needs stage.js, onigiri.js (enter, leave), dishes.js (arrowPaint) and sides_data.js. Everything here can be called from any packing scene.
const sideOf = id => SIDES.find(s => s.id === id);
const TRAYS = { veg: 'side_veg', savoury: 'side_savoury', fruit: 'side_fruit' };
// the side places of today's red, yellow and blue boxes, from the centre of the box
const SIDE_SLOTS = [{ x: 168, y: -98, w: 164, h: 100 }, { x: 168, y: 8, w: 164, h: 100 }, { x: 168, y: 114, w: 164, h: 100 }], MAIN_SLOT = { x: -96, y: 0, w: 290, h: 320 };
const sideFit = (id, q) => { const a = ART[(sideOf(id) || {}).pic]; return a ? Math.min(q.w / 192, q.h / 120, 1.35) * 192 / Math.max(192, a.w) : .5; };
// draws the chosen sides in their places; the canvas is at the centre of the box
function drawSides(g, chosen, slots = SIDE_SLOTS) { (chosen || []).forEach((id, i) => { const q = slots[i], s = id && sideOf(id), a = s && ART[s.pic]; if (q && a) { const k = sideFit(id, q); a.draw(g, q.x + (a.ax - a.w / 2) * k, q.y + (a.ay - a.h / 2) * k, k); } }); }
const loadSides = () => need([...SIDES.map(s => s.pic), 'side_carrot_flowers_1', 'side_carrot_flowers_2', 'side_cutter', 'side_apple_rabbits_1', 'side_apple_rabbits_2', 'side_apple_rabbits_3', 'st_board', 'knife_side']);
const SIDE_LINES = [...Object.values(TRAYS), 'side_fruit2', 'sides_done', 'carrot_put', 'carrot_press', 'apple_lines', 'apple_ears', 'line_first'];

// a little saucer under each choice
function saucer(g, r) {
  g.save(); g.fillStyle = 'rgba(60,34,16,.25)'; g.beginPath(); g.ellipse(4, 11, r * 1.02, r * .7, 0, 0, TAU); g.fill();
  let q = g.createLinearGradient(-r, -r * .6, r, r * .6); q.addColorStop(0, '#ffffff'); q.addColorStop(.6, '#fbf4e6'); q.addColorStop(1, '#dccdb2'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, r, r * .69, 0, 0, TAU); g.fill();
  g.strokeStyle = '#7fa9c6'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, r * .92, r * .625, 0, 0, TAU); g.stroke();
  q = g.createLinearGradient(-r, -r * .5, r, r * .5); q.addColorStop(0, '#e6dac4'); q.addColorStop(1, '#fffdf6'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 1, r * .8, r * .53, 0, 0, TAU); g.fill(); g.restore();
}

// where the choices stand: two columns on each side of the box on a wide screen; beside and below it on a tall one
function sidePlaces(half) {
  const { l: L, r: R, b: B, wide } = View, inner = 400 - half - 6, out = [];
  if (wide) { const w = Math.min(186, (inner - L - 14) / 2), x = [inner - w * 1.5, inner - w * .5], y = [Math.min(544, B - 216), Math.min(692, B - 68)]; for (const v of y) { out.push([x[0], v, w], [x[1], v, w], [800 - x[1], v, w], [800 - x[0], v, w]); } return out; }
  const w = Math.min(158, inner - L - 4), x = inner - w / 2; for (const v of [530, 668]) out.push([x, v, w], [800 - x, v, w]);
  if (B > 848) for (let i = 0; i < 4; i++) out.push([(R - L) / 4 * (i + .5) + L, B - 50, Math.min(178, (R - L) / 4 - 10)]); return out;
}

// S: the scene. box: the open lunchbox on the worktop; its over() should call drawSides(g, box.sides, slots).
// o.country: the dish's own country, whose sides come first. o.slots: places for the sides. o.big: a place for a fourth side when the main place is empty (soup). o.back: where the arrow beside the house leads from the first tray.
async function chooseSides(S, box, o = {}) {
  const slots = (o.slots || SIDE_SLOTS).slice(0, 3), rounds = ['veg', 'savoury', 'fruit'].slice(0, slots.length).map((t, i) => ({ t, line: TRAYS[t], slot: i })); if (o.big) { slots.push(o.big); rounds.splice(1, 1, { t: 'savoury', line: TRAYS.savoury, slot: slots.length - 1 }); rounds.push({ t: 'fruit', line: 'side_fruit2', slot: 1 }); }
  const friends = [o.rumi, o.pal].filter(Boolean), chosen = box.sides = []; box.sideSlots = slots; Game.sides = []; Game.sideBig = !!o.big; await loadSides(); Sound.ready([...SIDE_LINES, 'pack_cucumber', 'pack_strawberries']);
  const land = (o.country || '').replace(/ \(.*/, ''), half = 310 * box.s, put = i => ({ x: box.x + slots[i].x * box.s, y: box.y + slots[i].y * box.s });
  // the arrow leads one tray back: the side that was chosen last hops out of the box, and the child chooses again
  let undo = false; const turnBack = () => { const w = S.w; if (w && w.kind === 'drag') { w.held = null; S.answer(null); } else undo = true; }, takeOut = async r => {
    const s = sideOf(chosen[r.slot]), c = put(r.slot), p = S.prop(s.pic, c.x, c.y, { z: 30, s: sideFit(s.id, slots[r.slot]) * box.s }); chosen[r.slot] = null; Sound.sfx('pop', { rate: 1.2 }); box.squish(1.5); await S.arc(p, c.x + 90, View.B + 160, .5, 130, { r: .5 }); S.drop(p); };
  for (let i = 0; i < rounds.length || undo;) {
    if (undo) { undo = false; const r = rounds[--i]; UI.back(i ? '' : 'box', i ? turnBack : o.back); await takeOut(r); continue; }
    const r = rounds[i++]; UI.back(i > 1 ? '' : 'box', i > 1 ? turnBack : o.back);
    const all = SIDES.filter(s => s.tray === r.t && !chosen.includes(s.id)).sort((a, b) => b.suits.includes(land) - a.suits.includes(land));
    let page = 0, shown = [], arrow = null; const per = () => sidePlaces(half).length;
    const lay = move => { const at = sidePlaces(half); shown.forEach((p, i) => { const [x, y, w] = at[i % at.length], s = w / 214; p.home = { x, y, s, r: 0 }; p.plate.s = w / 100; if (move) { Object.assign(p, p.home); p.plate.x = x; p.plate.y = y + 6; } }); if (arrow) { arrow.x = 400; arrow.y = 424; } };
    const show = () => { const n = per(), at = sidePlaces(half); shown = all.slice(page * n, page * n + n).map((s, i) => {
        const [x, y, w] = at[i], k = w / 214, plate = S.add(new Prop(null, x, 1300, { z: 12, w: 100, h: 70, s: w / 100, paint: g => saucer(g, 48) })), a = ART[s.pic], p = S.prop(null, x, 1300, { z: 14, s: k, w: 200, h: 150, side: s, plate, pad: 4, paint: g => { const f = 192 / Math.max(192, a.w); a.draw(g, (a.ax - a.w / 2) * f, (a.ay - a.h / 2) * f - 4, f); } });
        p.home = { x, y, s: k, r: 0 }; S.wait(i * .06).then(() => { Sound.sfx('pop', { rate: 1 + i * .05, vol: .5, gap: 0 }); S.to(plate, { y: y + 6 }, .5, Ease.back); S.to(p, { y }, .5, Ease.back); }); return p; });
      if (all.length > n && !arrow) arrow = S.add(new Prop(null, 400, 424, { z: 40, w: 104, h: 104, s: .8, paint: arrowPaint(1), arrow: true })); };
    const clear = keep => { for (const p of shown) { S.to(p.plate, { y: p.plate.y + 640 }, .4, Ease.in).then(() => S.drop(p.plate)); if (p !== keep) S.to(p, { y: p.y + 640 }, .4, Ease.in).then(() => S.drop(p)); } };
    const old = S.place; S.place = () => { if (old) old(); lay(true); };
    show(); await S.wait(.75); S.ask(r.line); let p = null;
    for (;;) { if (undo) { undo = false; p = null; } else p = await S.dragTo(arrow ? [...shown, arrow] : shown, { to: { ...put(r.slot), rx: Math.max(92, slots[r.slot].w * box.s * .62), ry: Math.max(70, slots[r.slot].h * box.s * .72) }, hint: shown[0], let: (q, inn) => q === arrow || inn ? 'done' : '' }); if (!p || p !== arrow) break; Sound.sfx('whoosh'); arrow.squish(3); clear(); page = (page + 1) % Math.ceil(all.length / per()); await S.wait(.3); show(); await S.wait(.5); }
    S.place = old; if (arrow) S.drop(arrow); S.line = null; if (!p) { clear(); i--; undo = true; continue; } const id = p.side.id; p.glowTo = 0; clear(p); UI.back('', turnBack);
    if (id === 'carrot_flowers' || id === 'apple_rabbits') { UI.back(); S.to(p, { a: 0 }, .25); await (id === 'carrot_flowers' ? carrotJob : appleJob)(S, box, friends); Object.assign(p, { x: 400, y: 600, a: 1 }); UI.back('', turnBack); }
    S.layer(p, 30); S.say(p.side.line); const c = put(r.slot); await S.arc(p, c.x, c.y, .35, id === 'carrot_flowers' || id === 'apple_rabbits' ? 90 : 26, { s: sideFit(id, slots[r.slot]) * box.s, r: 0 });
    S.drop(p); chosen[r.slot] = id; Sound.sfx(p.side.sound, { vol: .8 }); box.squish(2); S.stars(c.x, c.y, 9); friends.forEach((a, i) => S.wait(i * .15).then(() => S.react(a, i ? 'happy' : 'giggle', { vol: .55 }))); while (Sound.speaking === p.side.line) await S.wait(.1); await S.wait(.35);
  }
  UI.back(); Game.sides = chosen.slice(); Sound.sfx('sparkle'); S.stars(box.x, box.y, 16); await S.say('sides_done'); return chosen;
}

// ---- two small jobs on the chopping board
// (the board stands in front of everything, so the star and the dotted line move in front of it too)
async function board(S, fn) { const b = S.prop('st_board', 400, 1300, { z: 31, s: .9 }), z = S.mark.z; S.layer(S.mark, 35.5); await S.to(b, { y: 604 }, .5, Ease.back); await fn(b); S.line = null; S.layer(S.mark, z); S.to(b, { y: 1300 }, .4, Ease.in).then(() => S.drop(b)); }
// press a flower out of a round of carrot: put the cutter on it, then push down
const carrotJob = (S, box, friends) => board(S, async () => {
  const c = S.prop('side_carrot_flowers_1', 330, 1300, { z: 33, s: 1.15 }), k = S.prop('side_cutter', 580, 1300, { z: 35, s: 1.08, pad: 14 }); S.to(c, { y: 612 }, .45, Ease.back); await S.to(k, { y: 610 }, .55, Ease.back); k.home = { x: 580, y: 610, s: 1.08, r: 0 }; S.ask('carrot_put');
  await S.dragTo([k], { to: { x: 330, y: 594, rx: 82, ry: 74 }, hint: k }); Sound.sfx('snap', { vol: .5 }); await S.to(k, { x: 330, y: 574 }, .2, Ease.out); S.ask('carrot_press');
  await S.stroke({ way: 'down', zone: { x: 330, y: 590, rx: 130, ry: 120 }, need: 240, sound: 'squish', gap: 110, on: p => { k.y = 574 + p * 32; c.sy = 1 - p * .07; } }); c.sy = 1;
  Sound.sfx('pop'); const f = S.prop('side_carrot_flowers_2', 330, 610, { z: 36, s: 1.1 }); S.stars(330, 590, 12); S.to(k, { y: 300, a: 0 }, .4).then(() => S.drop(k)); S.to(c, { a: 0 }, .3).then(() => S.drop(c)); await S.arc(f, 400, 600, .5, 90, { s: 1.35 }); f.squish(3); friends.forEach(a => S.react(a, 'wow', { vol: .5 })); await S.wait(.7); S.drop(f);
});
// Rumi holds the knife. The child draws the two sides of a little shape in the peel, and then lifts the ears.
const APPLE = { lines: [[-25, -27, 150, -45], [-25, -27, 172, 16]], hold: [[-108, 14], [-108, 14]], bit: [[-12, -18.5], [74, -28], [98, -26], [98, 5], [85, 3]] };
const appleJob = (S, box, friends) => board(S, async () => {
  const a = S.prop('side_apple_rabbits_1', 400, 1300, { z: 33, s: 2 }); await S.to(a, { y: 606 }, .5, Ease.back); const [rumi, pal = rumi] = friends, H = makeHands(S, { tool: 'knife_side', grownup: true, station: 'st_board', z: 36, hold: APPLE.hold }, { rumi, pal });
  const peel = S.add(new Prop(null, 400, 596, { z: 34, w: 1, h: 1, at: 0, paint(g, p) { g.strokeStyle = 'rgba(92,20,12,.75)'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const [x0, y0, x1, y1] of APPLE.lines.slice(0, Math.round(p.at))) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } } }));
  let begun = false; S.ask('apple_lines'); await Cutting.along(S, APPLE.lines, { food: peel, H, deep: 12, hold: APPLE.hold, sound: 'slice', crumb: '#e2503c', touch: () => { begun = true; }, slip: () => { S.react(pal, 'oops', { vol: .5 }); if (Sound.speaking !== 'line_first') S.say('line_first'); } });
  S.line = null; H.end(); S.drop(peel); a.pic = 'side_apple_rabbits_2'; a.squish(1.5); Sound.sfx('pop'); const bit = S.add(new Prop(null, 400, 606, { z: 35, s: 2, w: 1, h: 1, paint: g => Cutting.draw(g, { clip: APPLE.bit }, ART.side_apple_rabbits_1, 0, 1) })); S.arc(bit, 610, 660, .5, 120, { r: .5, a: 0 }).then(() => S.drop(bit)); await S.wait(.45); S.ask('apple_ears');
  await S.stroke({ way: 'up', zone: { x: 440, y: 596, rx: 150, ry: 120 }, need: 260, sound: 'rub', gap: 120, on: p => { a.r = -p * .06; } }); a.pic = 'side_apple_rabbits_3'; a.r = 0; a.squish(3); Sound.sfx('pop'); S.stars(440, 570, 12); friends.forEach(q => S.react(q, 'wow', { vol: .5 })); await S.wait(.7); S.drop(a);
});

// ---- at the meal: a friend takes one side out of the box
async function eatSide(S, box, cast, n = 0) {
  const i = (box.sides || []).findIndex(Boolean); if (i < 0) return; const id = box.sides[i], q = (box.sideSlots || SIDE_SLOTS)[i], s = sideOf(id), a = cast[n % cast.length], k = sideFit(id, q) * box.s, x = box.x + q.x * box.s, y = box.y + q.y * box.s; box.sides[i] = null;
  const p = S.prop(s.pic, x, y, { z: 28, s: k }); Sound.sfx('pop', { rate: 1.2 }); await S.arc(p, a.x, a.y - 330 * a.s, .5, 70, { s: k * .8 }); Sound.sfx(s.sound === 'crunch' ? 'crunch' : 'squish', { vol: .7 }); S.hearts(a.x, a.y - 600 * a.s, 2); await S.to(p, { s: 0 }, .25, Ease.in); S.drop(p); if (n >= 3) await eatSide(S, box, cast, n + 1); // the last bite finishes the sides
}
// the slots that go with Game.sides on the picnic cloth and at the table
const mealSlots = (slots = SIDE_SLOTS, main = MAIN_SLOT) => Game.sideBig ? [...slots.slice(0, 3), main] : slots;

// the side dishes in the grown-ups' corner, with allergens, recipes and the cutting advice
function sideList(box, make) {
  make('h3', 'Side dishes', box); const p = make('p', '', box); p.append('Small children can choke on round or hard pieces of food. The '); const a = make('a', 'NHS', p); a.href = 'https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/preparing-food-safely/'; a.target = '_blank'; a.rel = 'noopener';
  p.append(' advises cutting small round fruit such as cherry tomatoes and strawberries into quarters, vegetables such as cucumber and carrot into narrow batons, and sausages into short, thin strips. Some pictures in the game show bigger or rounder pieces, so cut them smaller at home, and give edamame beans without the pod.');
  for (const s of SIDES) { const d = make('details', '', box), t = make('summary', '', d); if (ART[s.pic]) { const i = make('img', '', t); i.src = ART[s.pic].img.src; i.alt = ''; } make('span', s.name, t); make('span', s.suits[0] === 'any' ? '' : s.suits[0], t, 'where'); make('p', s.allergens.length ? 'Allergens: ' + s.allergens.join(', ') + '.' : 'None of the 14 regulated allergens is in the ingredients listed.', d); const q = make('p', 'Source: ', d); for (const o of s.sources) { const l = make('a', o.title, q); l.href = o.url; l.target = '_blank'; l.rel = 'noopener'; } q.append('.'); }
}

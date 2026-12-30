// Surprises: now and then something small and funny happens between two cooking steps. The child puts it right with one or two
// moves, nobody can fail, and each one teaches one true thing. In the first three rounds there is at most one; after that every
// round has one or two. Never two in a row, never the same one twice in a round, and never just before serving.
//   await Surprises.between(K, step, next)   after a step in SCENES.make (and { id: 'wash' } after the hands are washed)
//   await Surprises.rice(K, name, next)      after a step in the rice ball round
// For testing: ?surprise=steam (or spill, sneeze, tomato, rainbow, bubbles, garlic, egg) plays that one at the first chance.
const Surprises = (() => {
  const KEY = 'lunchbox-kitchen-surprises', force = new URLSearchParams(location.search).get('surprise');
  let mem = { seen: [], dry: 0, rounds: 0 }; try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); if (Array.isArray(d.seen)) mem.seen = d.seen.filter(n => typeof n === 'string').slice(-20); mem.dry = d.dry > 0 ? 1 : 0; mem.rounds = Math.min(99, d.rounds | 0); } catch (e) { /* private browsing */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* private browsing */ } };

  // ---- small helpers
  const oops = (S, a, o) => S.react(a, GESTURES.oops ? 'oops' : 'wow', o);
  // the pot or board slides off the worktop while something else happens there, and comes back to exactly where it was
  async function aside(K) { const { S } = K, all = [K.st, K.food, K.lid].filter(o => o && !o.gone), x = all.map(o => o.x); await Promise.all(all.map(o => S.to(o, { x: o.x - 1300 }, .5, Ease.in))); return () => Promise.all(all.map((o, i) => S.to(o, { x: x[i] }, .6, Ease.back))); }
  // drag a thing to a star. Without the drag helper a tap sends it there.
  async function bring(S, o, to) {
    if (S.dragTo) { const z = o.z; await S.dragTo([o], { to, hint: o }); S.layer(o, z); return; }
    const star = S.add(new Prop('fx_star', to.x, to.y, { z: 38, s: .9, tick() { this.s = .85 + Math.sin(this.t * 5) * .14; } })); await S.tapOn(o); S.drop(star); await S.arc(o, to.x, to.y, .6, 90);
  }
  const follow = (o, f, k = .4) => { o.tick = dt => { const t = f(), e = soft(k, dt); o.x += (t.x - o.x) * e; o.y += (t.y - o.y) * e; }; };
  const done = async (S, K, id, x = 400, y = 540) => { S.line = null; Sound.sfx('success'); S.stars(x, y, 14); S.react(K.pal, 'happy', { vol: .8 }); K.rumi.act('clap'); await S.say(id); await S.wait(.3); };
  // a picture that a finger can rub away
  function rubOut(w, h, paint, q = 1) { const c = canvas(w * q, h * q), g = c.getContext('2d'); g.scale(q, q); paint(g); let last = null; return { c, w, h, lift() { last = null; }, rub(x, y, r, a = 1) { const p = last && Math.hypot(x - last[0], y - last[1]) < 260 ? last : [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - p[0], y - p[1]) / (r * .3))); g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 1; i <= n; i++) { const u = p[0] + (x - p[0]) * i / n, v = p[1] + (y - p[1]) * i / n, z = g.createRadialGradient(u, v, r * .35, u, v, r); z.addColorStop(0, `rgba(0,0,0,${a})`); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); } g.restore(); last = [x, y]; } }; }

  // ================================================================ a glass of milk tips over: wipe it up
  async function spill(K) {
    const { S, rumi, pal } = K, back = await aside(K), glass = S.prop('milk', 640, 1240, { z: 16, s: 1.15 }); await S.to(glass, { y: 640 }, .5, Ease.back); await S.wait(.25);
    Sound.sfx('rattle', { vol: .5 }); glass.wobble(1); await S.wait(.45); const art = ART.sur_puddle, mask = rubOut(art.w, art.h, g => art.draw(g, art.ax, art.ay), 1.5), X = 392, Y = 622;
    await S.to(glass, { r: -1.2, x: 626 }, .22, Ease.in); glass.a = 0; const tipped = S.prop('sur_tipped', 610, 652, { z: 16, s: .92 }); tipped.squish(2); Sound.sfx('splash'); oops(S, pal); rumi.act('wow');
    const pud = S.add(new Prop(null, X + 120, Y, { z: 11, w: 1, h: 1, s: .2, a: .9, paint(g) { g.drawImage(mask.c, -art.ax, -art.ay, art.w, art.h); } })); for (let i = 0; i < 14; i++) S.puff(null, 580, 640, { dot: '#fffdf6', vx: rand(-260, -20), vy: rand(-190, -40), g: 620, life: .5, s: rand(1, 2.4), z: 30 });
    S.to(pud, { x: X, s: 1, a: 1 }, .9, Ease.out); await S.say('sur_spill'); S.to(tipped, { x: View.R + 260 }, .5, Ease.in).then(() => S.drop(tipped)); S.drop(glass);
    const cloth = S.prop('cloth', 560, 1200, { z: 30, s: .46 }), paw = S.prop(pal.id + '_mitt', 560, 1300, { z: 31, s: .5, r: -.1 }), H = { x: 560, y: 690 }; follow(cloth, () => H); follow(paw, () => ({ x: cloth.x + 14, y: cloth.y + 22 }), .8); S.ask('sur_spill_rub'); let half = 0;
    await S.stroke({ way: 'any', zone: { x: X, y: Y, rx: 300, ry: 125 }, need: 2600, tap: 0, sound: 'rub', gap: 230, on: (p, d, x, y) => { H.x = clamp(x, 110, 690); H.y = clamp(y, 530, 735); mask.rub(H.x - X + art.ax, H.y - Y + art.ay, 60); if (p > .5 && !half) { half = 1; S.react(pal, 'giggle', { vol: .5 }); } } });
    S.to(pud, { a: 0 }, .4); cloth.tick = paw.tick = null; S.to(cloth, { y: 1200 }, .45, Ease.in); S.to(paw, { y: 1260 }, .45, Ease.in).then(() => S.drop(cloth, paw)); await done(S, K, 'sur_spill_done', X, Y - 40); S.drop(pud); await back();
  }

  // ================================================================ flour tickles a nose: a sneeze goes into the elbow
  async function sneeze(K) {
    const { S, rumi, pal } = K, art = ART.sur_smudge; const cloud = (n, x, y, v) => { for (let i = 0; i < n; i++) S.puff('sur_puff', x + rand(-40, 40), y + rand(-24, 24), { vx: rand(-v, v), vy: rand(-v * .7, v * .1), life: rand(1.1, 2), s: rand(.25, .5), s1: rand(.9, 1.5), a: .85, vr: rand(-.5, .5), fade: .7, z: 34 }); };
    Sound.preload(['sur_sneeze']); const dir = pal.x > 400 ? 1 : -1; Sound.sfx('whoosh', { vol: .6 }); cloud(12, 400, 520, 130); for (let i = 0; i < 7; i++) S.wait(i * .1).then(() => S.puff('sur_puff', 400 + dir * 60, 470, { vx: dir * rand(230, 300), vy: rand(-110, -60), life: 1.5, s: .3, s1: .9, a: .8, fade: .6, z: 34 })); pal.act('sniff', { sec: 2.2 }); rumi.look(pal.x, pal.y - 300); await S.say('sur_sneeze'); 
    GESTURES.sneeze = { d: 2, start: a => { a.mood = 'calm'; }, f: (a, t) => { if (t < .75) { a.nodTo = -26 * t; a.tiltTo = -.08; a.mouthTo = t * .9; a.armRTo = -2.1; } else { a.mood = 'hot'; a.mouthTo = 0; a.nodTo = t < 1 ? 34 : 8; a.tiltTo = .06; a.armRTo = -2.12; a.armLTo = .14; } } };
    pal.act('sneeze'); await S.wait(.2); Sound.sfx('sur_sneeze', { rate: { plum: 1.06, pickle: .98, toast: .9 }[pal.id] || 1 }); await S.wait(.66); pal.hop(26); K.food && !K.food.gone && K.food.squish(1.4); cloud(10, 400, 500, 170); const side = rumi.x > pal.x ? 1 : -1; for (let i = 0; i < 12; i++) S.wait(i * .04).then(() => S.puff('sur_puff', 400 + side * 120, 470, { vx: (rumi.x - 400 - side * 120) / .75 + rand(-60, 60), vy: rand(-190, -110), life: 1.1, s: .35, s1: 1.1, a: .9, fade: .5, z: 34 }));
    // the bump sends the flour into Rumi's face: rub it off
    const m = rubOut(330, 260, g => { for (const [x, y, k, r] of [[106, 96, 1.05, 0], [224, 128, .95, .6], [150, 196, .8, 0], [190, 60, .7, .3], [84, 168, .7, 1]]) { g.save(); g.translate(x, y); g.rotate(r); art.draw(g, 0, 0, k); art.draw(g, 0, 0, k * .9); g.restore(); } }, 1.5), P = () => { const h = rumi.headAt(); return { x: h.x, y: h.y + 40 * rumi.s }; };
    const dust = S.add(new Prop(null, 0, 0, { z: 5, w: 1, h: 1, a: 0, paint(g) { const p = P(); g.translate(p.x, p.y + rumi.nod * rumi.s - (rumi.hopT > 0 ? Math.sin((1 - rumi.hopT) * Math.PI) * rumi.hopH * rumi.s : 0)); g.rotate(rumi.tilt); g.drawImage(m.c, -165 * .8, -130 * .8, 330 * .8, 260 * .8); } })); await S.wait(.6); S.to(dust, { a: 1 }, .25); rumi.setRest({ mood: 'happy' }); S.react(rumi, 'wow'); await S.wait(1);
    const c = P(), dirR = side, cloth = S.prop('cloth', c.x - dirR * 100, 1200, { z: 40, s: .3 }), H = { x: c.x - dirR * 110, y: c.y + 130 }; follow(cloth, () => H); S.react(pal, 'giggle', { vol: .6 }); S.ask('sur_sneeze_rub');
    await S.stroke({ way: 'any', zone: { x: c.x, y: c.y, rx: 150, ry: 125 }, need: 1700, tap: 0, sound: 'rub', gap: 230, on: (p, d, x, y) => { H.x = x; H.y = y; m.rub((x - c.x) / .8 + 165, (y - c.y) / .8 + 130, 52); if (Math.random() < .12) S.puff('sur_puff', x, y, { vy: 40, vx: rand(-40, 40), life: .8, s: .1, s1: .3, a: .7, z: 41 }); } });
    cloth.tick = null; S.to(dust, { a: 0 }, .3); S.to(cloth, { y: 1200 }, .5, Ease.in).then(() => S.drop(cloth)); rumi.setRest({});
    // and a quick wash, because hands come next
    Sound.sfx('bubble'); for (let i = 0; i < 16; i++) S.wait(i * .06).then(() => S.puff('fx_bubble', pal.x + rand(-90, 90) * 1, 450 + rand(-10, 16), { vx: rand(-30, 30), vy: rand(-110, -40), life: rand(.9, 1.6), s: rand(.25, .6), z: 36 })); await done(S, K, 'sur_sneeze_done', c.x, c.y); S.drop(dust);
  }

  // ================================================================ a tomato rolls away: catch it, then rinse it
  async function tomato(K) {
    const { S, rumi, pal } = K, back = await aside(K), Y = 640, s = .8, R0 = 78 * s, lo = 90, hi = 710; Sound.ready(['sur_tomato_rinse', 'sur_tomato_done']);
    const t = S.add(new Prop(null, View.L - 120, Y, { z: 20, w: 170, h: 170, pad: 46, v: 330, roll: true, wet: 0, paint(g, p) {
      g.save(); g.fillStyle = 'rgba(60,34,16,.26)'; g.beginPath(); g.ellipse(6, 66, 66, 13, 0, 0, TAU); g.fill(); g.save(); g.rotate(p.turn || 0); ART.sur_tomato.draw(g, 0, 0, s); g.restore();
      g.beginPath(); g.arc(0, 2, 62, 0, TAU); g.clip(); let q = g.createRadialGradient(-22, -26, 20, 0, 0, 80); q.addColorStop(0, 'rgba(90,0,0,0)'); q.addColorStop(.6, 'rgba(90,0,0,0)'); q.addColorStop(1, 'rgba(80,0,8,.4)'); g.fillStyle = q; g.fillRect(-90, -90, 180, 180); q = g.createRadialGradient(-24, -27, 1, -24, -27, 22 + p.wet * 6); q.addColorStop(0, `rgba(255,255,255,${.82 + p.wet * .18})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-90, -90, 180, 180); g.restore();
      if (p.wet > .1) { g.fillStyle = `rgba(255,255,255,${p.wet * .8})`; for (const [x, y, r] of [[20, -30, 4], [38, 4, 5], [-6, 26, 4], [-38, 14, 3.6], [14, 40, 3.4]]) { g.beginPath(); g.ellipse(x, y, r * .8, r * 1.2, 0, 0, TAU); g.fill(); } }
    }, tick(dt) { if (!this.roll) return; const v = this.v * clamp(Math.min(this.x - lo + 60, hi + 60 - this.x) / 120, .35, 1); this.x += v * dt; this.turn = (this.turn || 0) + v * dt / R0; if (this.x > hi) this.v = -Math.abs(this.v); if (this.x < lo && this.v < 0) this.v = Math.abs(this.v); } }));
    Sound.sfx('roll'); oops(S, pal); const watch = S.every(.12, () => { pal.look(t.x, t.y); rumi.look(t.x, t.y); }), rumble = S.every(1.5, () => Sound.sfx('roll', { vol: .5 })); S.wait(1.2).then(() => { t.v = Math.sign(t.v) * 210; }); S.ask('sur_tomato'); await S.tapOn(t); watch.stop(); rumble.stop(); t.roll = false; t.pad = 0;
    Sound.sfx('pop'); S.stars(t.x, t.y, 12); S.react(pal, 'giggle'); const sink = S.prop('sink', 400, 1240, { z: 10, s: .95 }), tap = S.prop('tap', 400, 880, { z: 12 }), water = waterStream(S, 400, 318, 262, 18); enter(S, sink, 400, 658); S.to(t, { turn: 0 }, .5); S.arc(t, 400, 560, .8, 110); await enter(S, tap, 400, 312, .7);
    Sound.sfx('handle'); Sound.loop('water_loop', true, .6); flow(S, water, true); const paws = mitts(S, pal.id, 24); paws.forEach(q => { q.s = .56; q.r = q.m * -.3; }); let ph = 0; for (const q of paws) S.to(q, { x: 400 + q.m * 88, y: 640 }, .5, Ease.out); S.ask('sur_tomato_rinse');
    await S.stroke({ way: 'any', zone: { x: 400, y: 590, rx: 170, ry: 110 }, need: 1500, tap: 0, sound: 'rub', gap: 240, on: (p, d) => { t.wet = p; ph += d * .016; t.turn = Math.sin(ph) * .16; for (const q of paws) q.y = 640 + q.m * Math.sin(ph) * 20; if (Math.random() < .4) S.puff('fx_drop', 400 + rand(-50, 50), 540, { vx: rand(-150, 150), vy: rand(-160, -50), g: 700, life: .6, s: rand(.2, .4), z: 26 }); } });
    flow(S, water, false); Sound.loop('water_loop', false); for (const q of paws) S.to(q, { y: 1240 }, .4, Ease.in); await done(S, K, 'sur_tomato_done', 400, 540); leave(S, [sink, tap, t], 0, 640); S.drop(water, paws); await S.wait(.3); await back();
  }

  // ================================================================ the picture steams up: rub it clear
  async function steam(K) {
    const { S, rumi, pal } = K; Sound.sfx('steam'); for (let i = 0; i < 34; i++) S.wait(i * .04).then(() => S.steam(400 + rand(-260, 260), 560, 120, 1.7));
    const m = rubOut(1760, 1320, g => { g.fillStyle = 'rgba(226,236,238,.86)'; g.fillRect(0, 0, 1760, 1320); for (let i = 0; i < 90; i++) { const x = rand(0, 1760), y = rand(0, 1320), r = rand(90, 260), q = g.createRadialGradient(x, y, 0, x, y, r), w = Math.random() < .5; q.addColorStop(0, w ? 'rgba(255,255,255,.3)' : 'rgba(176,200,208,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 1500; i++) { const x = rand(0, 1760), y = rand(0, 1320), r = rand(1.2, 4.4) * (Math.random() < .06 ? 2 : 1); g.fillStyle = 'rgba(120,160,176,.34)'; g.beginPath(); g.ellipse(x + r * .2, y + r * .3, r, r * 1.15, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .42, 0, TAU); g.fill(); } }, .6);
    const fog = S.add(new Prop(null, 0, 0, { z: 70, w: 1, h: 1, a: 0, paint(g) { g.drawImage(m.c, -480, -290, 1760, 1320); } })); await S.to(fog, { a: 1 }, 1.7); rumi.act('wow'); oops(S, pal, { vol: .7 }); await S.say('sur_steam'); S.ask('sur_steam_rub'); let seen = 0;
    await S.stroke({ way: 'any', zone: { x: 400, y: 380, rx: 520, ry: 420 }, need: 4200, tap: 0, on: (p, d, x, y) => { if (!S.w || !S.w.down) m.lift(); m.rub(x + 480, y + 290, 92); if (Math.random() < .16) S.puff('fx_drop', x + rand(-50, 50), y + 50, { vy: rand(50, 130), g: 90, life: rand(.7, 1.2), s: rand(.25, .5), z: 72 }); if (p - seen > .24) { seen = p; Sound.sfx('swirl', { vol: .5 }); S.react(pick([pal, rumi]), pick(['giggle', 'happy']), { vol: .5 }); } } });
    S.to(fog, { a: 0 }, .7).then(() => S.drop(fog)); await done(S, K, 'sur_steam_done', 400, 400);
  }

  // ================================================================ a glass of water in the sun makes a rainbow
  const BOW = [[236, 64, 58], [250, 142, 44], [255, 214, 64], [92, 190, 92], [70, 160, 232], [84, 96, 200], [158, 98, 208]];
  // the second at which the narrator says each colour in "sur_rainbow_colours", and a note of the scale for it
  const NAMED = [.88, 1.12, 1.56, 1.95, 2.37, 2.8, 3.16], SCALE = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8].map(v => v * .8);
  async function rainbow(K) {
    const { S, rumi, pal } = K, back = await aside(K), L = S.add(new Prop(null, 0, 0, { z: .4, w: 1, h: 1, a: 0, paint(g, p) { const q = g.createLinearGradient(120, 0, 420, 620); q.addColorStop(0, 'rgba(255,246,196,.85)'); q.addColorStop(1, 'rgba(255,238,160,.12)'); g.fillStyle = q; for (const [a, b, c, d] of [[30, 200, 170, 430], [60, 170, 200, 390], [210, 300, 440, 560]]) { g.beginPath(); g.moveTo(a, View.T - 20); g.lineTo(b, View.T - 20); g.lineTo(d, 452); g.lineTo(c, 452); g.fill(); } } }));
    const pool = S.add(new Prop(null, 360, 650, { z: 6, w: 1, h: 1, a: 0, paint(g) { g.scale(1, .34); const q = g.createRadialGradient(0, 0, 20, 0, 0, 230); q.addColorStop(0, 'rgba(255,250,205,.95)'); q.addColorStop(.6, 'rgba(255,240,165,.5)'); q.addColorStop(1, 'rgba(255,235,150,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 230, 0, TAU); g.fill(); } }));
    Sound.ready(['sur_rainbow_colours', 'sur_rainbow_done']); S.to(L, { a: .8 }, .8); S.to(pool, { a: 1 }, .8); Sound.sfx('sparkle'); const glass = S.prop('sur_glass', 650, 1240, { z: 14, s: .92 }); enter(S, glass, 650, 706, .6); pal.act('peek', { dir: -1 }); S.ask('sur_rainbow'); await bring(S, glass, { x: 360, y: 690, rx: 95, ry: 80 }); S.line = null; S.to(glass, { x: 360, y: 690 }, .2); glass.squish(2); Sound.sfx('ding'); S.stars(360, 560, 9);
    // that was the only move. A pale rainbow opens, and each colour lights up when the narrator says its name
    const bow = S.add(new Prop(null, 400, 470, { z: .6, w: 1, h: 1, k: 0, paint(g, p) { const a = g.globalAlpha; g.save(); g.beginPath(); g.rect(-900, -900, 1800, 882); g.clip(); g.lineCap = 'butt'; BOW.forEach((c, i) => { const v = p['c' + i]; for (const [from, to, f] of [[v, p.k, .3], [0, v, 1]]) if (to > from) for (const [w, o] of [[25, .35], [16, .62]]) { g.lineWidth = w; g.globalAlpha = a * o * f; g.strokeStyle = `rgb(${c})`; g.beginPath(); g.arc(0, 10, 318 - i * 16.5, Math.PI * (1 + from), Math.PI * (1 + to)); g.stroke(); } }); g.restore(); } }));
    BOW.forEach((c, i) => { bow['c' + i] = 0; }); S.react(pal, 'wow', { vol: .6 }); S.react(rumi, 'wow', { quiet: true }); const said = S.say('sur_rainbow_colours'); S.to(bow, { k: 1 }, .8);
    await Promise.all([said, ...BOW.map((c, i) => S.wait(NAMED[i]).then(() => { Sound.sfx('ding', { rate: SCALE[i], vary: 0, vol: .3, gap: 0 }); for (let j = 0; j < 9; j++) S.wait(j * .05).then(() => { const q = Math.PI * (1 + (j + 1) / 9), r = 318 - i * 16.5; S.puff('fx_star', 400 + Math.cos(q) * r, 480 + Math.sin(q) * r, { vx: rand(-40, 40), vy: rand(-50, 30), life: .6, s: rand(.16, .34), z: 8 }); }); return S.to(bow, { ['c' + i]: 1 }, .45, Ease.out); }))]);
    await done(S, K, 'sur_rainbow_done', 400, 300); for (const o of [L, pool, bow]) S.to(o, { a: 0 }, .6).then(() => S.drop(o)); await leave(S, glass, 0, 640); await back();
  }

  // ================================================================ runaway soap bubbles: pop five and count them
  async function bubbles(K) {
    const { S, rumi, pal } = K, all = []; Sound.sfx('bubble'); for (let i = 0; i < 5; i++) { const s = [.95, .72, 1.1, .82, .66][i], b = S.prop('sur_bubble', 400 + (i - 2) * 40, 700, { z: 45, s: s * .4, pad: 26, i, a: 0 }); b.home = [[180, 300], [330, 190], [410, 420], [520, 250], [640, 380]][i]; S.to(b, { x: b.home[0], y: b.home[1], s, a: 1 }, 1.5 + i * .15, Ease.out).then(() => { if (!b.gone) b.tick = () => { b.x = b.home[0] + Math.sin(b.t * .9 + i) * 26; b.y = b.home[1] + Math.cos(b.t * 1.2 + i * 2) * 20; b.sx = 1 + Math.sin(b.t * 5) * .025; b.sy = 1 - Math.sin(b.t * 5) * .025; }; b.t = 0; }); all.push(b); }
    S.react(pal, 'wow'); rumi.act('giggle'); await S.wait(1); S.ask('sur_bubbles'); await S.wait(.9); const left = [...all]; let n = 0;
    while (left.length) { const b = await S.tapOn(left, { hint: left[0] }); left.splice(left.indexOf(b), 1); Sound.sfx('pop', { rate: 1 + n * .09, gap: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; S.puff('fx_drop', b.x + Math.cos(a) * 50 * b.s, b.y + Math.sin(a) * 50 * b.s, { vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, g: 260, life: .5, s: .26, z: 46 }); } S.stars(b.x, b.y, 5); S.drop(b); S.say(['one', 'two', 'three', 'count_4', 'count_5'][n++]); if (n === 3) S.react(pal, 'giggle', { vol: .6 }); S.line = 'sur_bubbles'; if (left.length) await S.wait(.25); }
    await S.wait(.7); await done(S, K, 'sur_bubbles_done', 400, 330);
  }

  // ================================================================ a clove of garlic has sprouted: plant it and water it
  async function garlic(K) {
    const { S, rumi, pal } = K, back = await aside(K), Y = 566, s = .88, pot = S.prop('sur_pot', 400, 1240, { z: 12, s }), clove = S.prop('sur_clove', 140, 1240, { z: 16, s: .74 }); Sound.ready(['sur_garlic_water', 'sur_garlic_done']); enter(S, pot, 400, Y); await enter(S, clove, 140, 710, .7); S.react(pal, 'wow'); clove.wobble(.8); S.ask('sur_garlic');
    await bring(S, clove, { x: 400, y: Y + 8, rx: 105, ry: 90 }); S.drop(clove); const plant = S.add(new Prop(null, 400, Y + 2, { z: 13, w: 1, h: 1, dig: 0, one: 0, two: 0, paint(g, p) {
      g.save(); g.beginPath(); g.rect(-200, -420, 400, 420); g.clip(); if (p.two < .5) ART.sur_clove.draw(g, 0, 2 + p.dig * 84, .74); g.restore(); if (p.one > .01) { g.save(); g.globalAlpha *= clamp(1.6 - p.two * 2, 0, 1); ART.sur_shoot1.draw(g, 0, 3, .55 + p.one * .3, .85 * p.one); g.restore(); } if (p.two > .01) { g.save(); g.rotate(Math.sin(p.t * 1.6) * .02); ART.sur_shoot2.draw(g, 0, 3, .4 + .38 * p.two, .3 + .48 * p.two); g.restore(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = ['#4a2c1a', '#6d4a2e', '#38200f'][i % 3]; g.beginPath(); g.ellipse(-36 + i * 9, 3 + (i % 2) * 4 - p.dig * 2, 6, 4.4, 0, 0, TAU); g.fill(); }
    } })); Sound.sfx('squish'); pot.squish(2); await S.to(plant, { dig: 1 }, .7); S.stars(400, Y - 40, 8);
    const can = S.prop('sur_can', View.R + 200, 420, { z: 20, s: .82, pad: 16 }); await S.to(can, { x: 520, y: 440 }, .6, Ease.back); S.ask('sur_garlic_water'); await S.tapOn(can); S.line = null; await S.to(can, { r: -.42, x: 470, y: 440 }, .35); Sound.sfx('pour'); rumi.act('nod');
    const rain = S.every(.03, () => S.puff('fx_drop', 462 + rand(-26, 10), 452 + rand(-10, 10), { vx: rand(-90, -20), vy: rand(60, 130), g: 460, life: .52, s: rand(.16, .3), z: 19 })); await S.wait(1.2); rain.stop(); S.to(can, { r: 0, x: View.R + 240 }, .5, Ease.in).then(() => S.drop(can));
    // days go by: the light turns gold and the leaves come up
    S.tint = { c: '#ffd978', a: 0 }; S.to(S.tint, { a: .22 }, .7); S.say('sur_garlic_grow'); Sound.sfx('swirl', { rate: 1.2 }); await S.to(plant, { one: 1 }, 1.4, Ease.out); await S.wait(.3); Sound.sfx('swirl', { rate: 1.5 }); S.react(pal, 'wow'); await S.to(plant, { two: 1 }, 1.7, Ease.back); S.to(S.tint, { a: 0 }, .8); await done(S, K, 'sur_garlic_done', 400, 380); await leave(S, [pot, plant], 0, 760); await back();
  }

  // ================================================================ one egg, two yolks
  async function egg(K) {
    const { S, rumi, pal } = K, back = await aside(K), bowl = S.prop('sur_bowl', 400, 1240, { z: 12, s: 1.12 }), e = S.prop('egg', 640, 1240, { z: 18, s: .72, pad: 14 }); enter(S, bowl, 400, 610); await enter(S, e, 640, 716, .7); e.wobble(1); Sound.sfx('rattle', { vol: .4 }); S.ask('sur_egg'); await S.tapOn(e); S.line = null;
    await S.arc(e, 400, 560, .6, 150); Sound.sfx('crack'); e.wobble(.5); await S.wait(.3); Sound.sfx('crack', { rate: 1.2 }); const a = S.prop('sur_shell1', 400, 470, { z: 19, s: .84 }), b = S.prop('sur_shell2', 400, 520, { z: 18, s: .84 }); S.drop(e); S.to(a, { x: 300, y: 400, r: -.7 }, .4, Ease.out); S.to(b, { x: 505, y: 420, r: .7 }, .4, Ease.out);
    const drop = S.add(new Prop(null, 400, 470, { z: 17, w: 1, h: 1, paint(g) { g.fillStyle = 'rgba(255,250,220,.75)'; g.beginPath(); g.ellipse(0, 0, 58, 40, 0, 0, TAU); g.fill(); for (const x of [-24, 24]) { const q = g.createRadialGradient(x - 8, -8, 2, x, 0, 27); q.addColorStop(0, '#ffe27a'); q.addColorStop(.5, '#ffb11f'); q.addColorStop(1, '#ec8407'); g.fillStyle = q; g.beginPath(); g.arc(x, 0, 25, 0, TAU); g.fill(); } } })); await S.to(drop, { y: 600 }, .32, Ease.in); S.drop(drop); bowl.pic = 'sur_yolks'; bowl.squish(3); Sound.sfx('plop'); S.react(pal, 'wow'); rumi.act('wow'); S.stars(400, 580, 12); leave(S, [a, b], 0, -560, .7);
    await S.say('sur_egg_two'); const spots = [[128, 86], [212, 84]].map(([x, y]) => ({ x: 400 + (x - 170) * 1.12, y: 610 + (y - 84) * 1.12, glowTo: 0, far(u, v) { const d = Math.hypot(u - this.x, v - this.y); return d < 150 ? d / 150 : Infinity; }, mid() { return { x: this.x, y: this.y }; }, wobble() {} })), left = [...spots]; S.ask('sur_egg_count'); let n = 0;
    while (left.length) { const q = await S.tapOn(left, { hint: left[0] }); left.splice(left.indexOf(q), 1); Sound.sfx('pop', { rate: 1 + n * .2 }); bowl.squish(1.6); S.stars(q.x, q.y, 7); S.say(['one', 'two'][n++]); await S.wait(.5); } S.line = null; await S.wait(.4); await done(S, K, 'sur_egg_done', 400, 540); await leave(S, bowl); await back();
  }

  // ---- which one fits the moment
  const uses = (K, re) => K.card && K.card.gather.some(q => re.test(q.pic)), hotStep = s => !!s.hot || HOT.test(s.station || ''), after = s => s.id !== 'wash' && !s.rice;
  const LIST = {
    bubbles: { run: bubbles, fits: (K, s) => s.id === 'wash' }, steam: { run: steam, fits: (K, s) => hotStep(s) }, sneeze: { run: sneeze, fits: (K, s) => after(s) && s.station === 'st_worktop' }, spill: { run: spill, fits: (K, s) => after(s) && !hotStep(s) }, tomato: { run: tomato, fits: (K, s) => after(s) && !hotStep(s) },
    garlic: { run: garlic, fits: (K, s) => after(s) && uses(K, /garlic|aromatics/) }, egg: { run: egg, fits: (K, s) => after(s) && uses(K, /^eggs?$/) }, rainbow: { run: rainbow, fits: (K, s) => after(s) && !/night_market|palace/.test(K.card ? K.card.kitchen : '') },
  };
  const ART_NEED = { bubbles: ['sur_bubble'], steam: [], sneeze: ['sur_puff', 'sur_smudge', 'cloth'], spill: ['sur_puddle', 'sur_tipped', 'cloth'], tomato: ['sur_tomato'], garlic: ['sur_pot', 'sur_clove', 'sur_shoot1', 'sur_shoot2', 'sur_can'], egg: ['egg', 'sur_bowl', 'sur_yolks', 'sur_shell1', 'sur_shell2'], rainbow: ['sur_glass'] };
  async function play(K, name) { const had = new Set(ART_NEED[name].filter(n => ART[n])); await need(ART_NEED[name]); if (ART_NEED[name].some(n => !ART[n])) return; const { S } = K, line = S.line; S.line = null; await LIST[name].run(K); S.line = line; for (const n of ART_NEED[name]) if (!had.has(n)) { delete ART[n]; delete loading[n]; } }
  // how many surprises this round has. The first rounds are calm, so that the child learns the game: none or one, and one at least every second round. Later there are one or two.
  const CALM = 3;
  function plan() { mem.rounds = Math.min(99, mem.rounds + 1); const n = force ? 1 : mem.rounds <= CALM ? (mem.dry > 0 || Math.random() < .5 ? 1 : 0) : Math.random() < .6 ? 2 : 1; mem.dry = n ? 0 : 1; keep(); return n; }
  // their places among the steps are left to chance, but there is always a cooking step between two of them
  async function between(K, step, next, gaps) {
    if (!next) return; if (!K.surprises) { K.surprises = []; K.surprisesLeft = plan(); } if (K.surpriseRest) { K.surpriseRest = false; return; } if (!K.surprisesLeft) return;
    let can = Object.keys(LIST).filter(n => LIST[n].fits(K, step) && !K.surprises.includes(n)); if (force) can = can.filter(n => n === force); else can = can.filter(n => n !== mem.seen[mem.seen.length - 1]); if (!can.length) return;
    if (!force) { const at = K.card ? K.card.steps.indexOf(step) : -1, left = gaps ?? (K.card ? K.card.steps.length - 1 - at : 1); if (Math.random() > K.surprisesLeft / Math.max(1, left - (K.surprisesLeft - 1))) return; const age = n => mem.seen.lastIndexOf(n), old = Math.min(...can.map(age)); can = can.filter(n => age(n) === old); }
    const name = pick(can); K.surprises.push(name); K.surprisesLeft--; K.surpriseRest = true; mem.seen.push(name); mem.seen = mem.seen.slice(-20); keep(); try { await play(K, name); } catch (e) { console.error('surprise ' + name, e); }
  }
  const rice = (K, name, next) => { const at = { washHands: { id: 'wash', gaps: 2 }, cookRice: { id: 'cookRice', hot: true, rice: true, gaps: 1 } }[name]; return at ? between(K, at, next, at.gaps) : Promise.resolve(); };
  return { between, rice, play, names: Object.keys(LIST) };
})();

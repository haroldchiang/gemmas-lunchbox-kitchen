// Steps where time matters. The child starts the clock, watches the food, and taps again when the star shines.
// Too soon, and the food isn't ready. Too late, and it is spoilt. Either way the same step starts again straight away, with more time than before.
// After the third miss Rumi, the grown-up, helps and finishes the step.

// ---- grey smoke, for food that has been in the heat too long
ART.fx_smoke = (() => {
  const c = canvas(200, 200), g = c.getContext('2d');
  for (const [x, y, r, a] of [[100, 104, 78, .42], [66, 92, 48, .4], [132, 82, 52, .4], [92, 60, 42, .34], [118, 128, 46, .34], [62, 130, 40, .3]]) { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(82,72,68,${a})`); q.addColorStop(.6, `rgba(92,82,78,${a * .6})`); q.addColorStop(1, 'rgba(110,100,96,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  return new Picture(c, { w: 150, h: 150 });
})();
const smoke = (S, x, y, w = 60, s = 1) => S.puff('fx_smoke', x + rand(-w, w), y + rand(-10, 10), { vx: rand(-16, 16), vy: rand(-110, -64), r: rand(0, 6), vr: rand(-.6, .6), life: rand(1.2, 1.9), s: rand(.4, .75) * s, s1: rand(1.1, 1.7) * s, a: .95, fade: .6, z: 56 });
// a white cloud that hides the food for a moment, while fresh food takes its place
const cloud = (S, x, y, rx = 150, ry = 70) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; S.puff('fx_steam', x + Math.cos(a) * rx * rand(.2, .9), y + Math.sin(a) * ry * rand(.2, .9), { vx: Math.cos(a) * 60, vy: Math.sin(a) * 40 - 20, life: rand(.55, .85), s: rand(.8, 1.2), s1: rand(1.5, 2), a: 1, fade: .5, z: 50 }); } };

// ---- the ring round the clock. Orange runs up to the star at the top. Green means now, and red means too late.
const RING = { r: 176, w: 31, run: 3.1, from: -Math.PI / 2 - 3.1, good: 2.42, late: .76 };
// For the first, second and third try: how many seconds the right moment lasts, and how long before the star a tap already counts.
const MOMENT = [6, 8, 10], EARLY = [.9, 1.1, 1.3], TRIES = 3;
// The clock never hurries the child: it ticks softly, once a second from the first moment to the last, and its bell sounds again only now and then. Nothing flashes.
const CLOCK = { tick: 1, soft: .5, bell: 2.8 };
const ringAt = R => R.t <= R.ready ? RING.from + RING.run * R.t / R.ready : -Math.PI / 2 + (R.good === Infinity ? 0 : Math.min(RING.good + RING.late, RING.good * (R.t - R.ready) / R.good));
function ringPaint(g, p) {
  const R = p.ring; if (!R || !R.a) return; const top = -Math.PI / 2, r = RING.r, bow = (a, b, c, w = RING.w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); }, red = R.good !== Infinity, now = ringAt(R), on = R.rang && !R.end, t = p.t;
  g.save(); g.globalAlpha *= R.a; g.lineCap = 'round'; bow(0, TAU, 'rgba(70,36,14,.28)', RING.w + 17); bow(0, TAU, '#7d4a26', RING.w + 9); bow(0, TAU, '#fff4da');
  g.lineCap = 'butt'; if (red) bow(top + RING.good, top + RING.good + RING.late, on && R.t > R.ready + R.good * .7 ? `hsl(${12 + 4 * Math.sin(t * 3)} 74% ${62 + 6 * Math.sin(t * 3)}%)` : '#e4694b'); bow(top - Math.max(.1, RING.run * (R.early || 0) / R.ready), top + (red ? RING.good : .5), on ? '#6fd04a' : '#a9dc8c');
  g.lineCap = 'round'; if (R.t > .02) bow(RING.from + .06, Math.max(RING.from + .08, Math.min(now, top + .02)), '#ffab2e'); if (R.rang && red) { g.lineCap = 'butt'; bow(top, now, R.end === 'late' ? '#b7341f' : '#39a52b'); }
  // the star, asleep until it is time
  const k = R.rang && R.end !== 'late' ? 1.62 + Math.sin(t * 3.4) * .13 : 1.02; g.save(); g.translate(0, -r); if (R.rang && R.end !== 'late') { const u = 104 + Math.sin(t * 3.4) * 10; g.globalAlpha *= .95; g.drawImage(glow, -u, -u, 2 * u, 2 * u); g.globalAlpha = R.a; } g.rotate(R.rang ? Math.sin(t * 2.6) * .13 : 0); g.fillStyle = '#7d4a26'; g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.fill(); g.fillStyle = R.rang ? '#fff2b0' : '#fff9e8'; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.fill(); star(g, 0, 0, .62 * k, !R.rang || R.end === 'late'); g.restore();
  if (R.t > .02 && !(R.rang && !red)) { const x = Math.cos(now) * r, y = Math.sin(now) * r; g.fillStyle = '#7d4a26'; g.beginPath(); g.arc(x, y, 21, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.fillStyle = R.rang ? (now > top + RING.good ? '#d5452c' : '#39a52b') : '#ff9820'; g.beginPath(); g.arc(x, y, 9.5, 0, TAU); g.fill(); }
  g.restore();
}

// ---- one timed step. Everything that happens to the food is handed over by the step itself:
// start() heat on, show(p) from raw to ready, warn(k) nearly too long, stop() heat off, fail(kind) the mishap, and fresh food.
const paused = () => !el('ask').hidden || !el('parents').hidden;
async function timed(S, o) {
  const { clock } = o, told = Game.told = Game.told || {}, hours = clock.min; let miss = 0; clock.over = (g, p) => { clockHands(g, p); ringPaint(g, p); };
  for (;;) {
    const help = miss >= TRIES, teach = !miss && (o.during || (!told.star && 'star_first')), ready = Math.max(o.ready || rand(4.6, 5.6), teach ? (VOICE_TIME[teach] || 3) + 1.5 : 0), R = clock.ring = { t: 0, ready, good: o.late ? MOMENT[Math.min(miss, TRIES - 1)] : Infinity, early: EARLY[Math.min(miss, TRIES - 1)], a: o.auto && miss ? 1 : 0, miss, help, rang: false, end: '' };
    S.to(R, { a: 1 }, .3); const paw = help && await rumiHelps(S, o, R); if (help) await paw.tap(); else if (!o.auto) { S.ask(miss ? miss % 2 ? 'try_again' : 'try_again_2' : o.say); await S.tapOn(clock); } else S.line = o.say;
    clock.squish(1.6); clock.pad = 40; o.start(miss, help); if (teach) { told.star = true; S.say(teach); } if (!o.auto && !help) S.line = 'star_first';
    const got = await watch(S, o, R, paw); R.end = got; clock.glowTo = 0; clock.pad = 0; S.line = null;
    if (got === 'good') { o.stop(got); Sound.sfx('choose'); clock.squish(3); S.stars(clock.x, clock.y - 90, 14); if (help) { await S.say('help_done'); paw.leave(); } else if (!o.quiet) await S.say('just_right'); S.to(R, { a: 0 }, .3); return miss; }
    miss++; o.stop(got); Sound.sfx('miss'); clock.wobble(1.3); await o.fail(got, miss); S.to(clock, { min: hours }, .45); if (!o.auto || miss >= TRIES) await S.to(R, { t: 0 }, .35); R.rang = false; R.end = '';
  }
}
function watch(S, o, R, paw) {
  const { clock } = o, from = clock.min; let tock = 0, beat = 0; return new Promise(ok => {
    const end = got => { if (R.over) return; R.over = true; clock.tick = null; if (S.w && S.w.timed === R) S.w = null; ok(got); };
    // before the green part only a tap on the clock itself is too soon, so a stray touch does no harm. In the green part a tap near it counts, and so does a tap on the food.
    const accept = (q, d) => R.t >= R.ready - R.early || d <= 1 && (o.only || q === clock);
    const open = () => { if (R.over) return; const list = [clock, ...(o.targets || [])], w = S.tapOn(o.only || list, { hint: o.hint || clock, accept, quiet: !R.rang || (R.good !== Infinity && !R.miss) }); S.w.timed = R; w.then(() => end(R.t >= R.ready - R.early ? 'good' : 'soon')); };
    clock.tick = dt => {
      if (paused()) return; R.t += dt; tock += dt; const p = R.t / R.ready, late = R.good === Infinity ? 0 : (R.t - R.ready) / R.good; clock.min = from + (o.minutes || 20) * Math.min(1.3, p);
      if (tock > CLOCK.tick) { tock = 0; Sound.sfx('tick', { vary: 0, vol: CLOCK.soft }); }
      if (!R.rang) { o.show(Math.min(1, p)); if (p < 1) return; R.rang = true; Sound.sfx('ding', { vary: 0 }); clock.wobble(.9); clock.glowTo = 1; S.stars(clock.x, clock.y - 100, 9); if (o.rang) o.rang(R.help); if (paw) { S.say('help_now'); S.wait(1.1).then(() => paw.tap()).then(() => end('good')); return; } if (S.w && S.w.timed === R && (R.miss || R.good === Infinity)) { S.w.quiet = false; S.idle = R.miss ? 4.2 : 0; S.asks = 0; if (!o.auto) S.line = 'star_now'; if (R.miss && !o.auto) S.say('star_now'); } return; }
      beat += dt; if (beat > CLOCK.bell) { beat = 0; clock.wobble(.4); Sound.sfx('ding', { vary: 0, vol: .4 }); }
      if (paw) return; if (late > .62 && o.warn) o.warn(Math.min(1, (late - .62) / .38), dt); if (late >= 1) end('late');
    }; if (!paw) S.wait(1.5).then(open);
  });
}

// ---- Rumi walks over behind the worktop and works the clock with one paw, while the child watches how it is done
async function rumiHelps(S, o, R) {
  const { clock } = o, rumi = S.items.find(a => a instanceof Actor && a.id === 'rumi' && !a.gone), home = rumi.x, x = clock.x - 172, line = o.auto ? 'help_lid' : 'help_clock'; S.line = null; Sound.ready(['help_now', 'help_done']); rumi.act('nod'); S.noise(rumi, 'happy', .7); const said = S.say(line); R.ready = Math.max(R.ready, (VOICE_TIME[line] || 4) + .6);
  await S.to(rumi, { x }, .8, Ease.io); const arm = longArm(S, 'rumi', x + 56, 300, 2.62, .48, clock.z + 2), rest = { x: clock.x - 58, y: clock.y - 96 }; rumi.noPaws = true; await S.to(arm, rest, .5, Ease.out); if (o.auto) await said;
  return {
    async tap() { await S.to(arm, { x: clock.x + 6, y: clock.y + 14 }, .24, Ease.out); clock.squish(3); Sound.sfx('click'); S.to(arm, rest, .4, Ease.io); },
    async leave() { S.noise(rumi, 'happy', .7); await S.to(arm, { x: x + 56, y: 300 }, .4, Ease.in); S.drop(arm); rumi.noPaws = false; rumi.act('nod'); await S.to(rumi, { x: home }, .7, Ease.io); S.place && S.place(); },
  };
}

// ---- how food looks when it has had too long. The finished picture is painted over: black for burnt, pale for soggy, evenly dark for tea that is too strong.
// What lies over the food, such as the lid of a teapot (over: true), stays as it was.
const things = (L, on) => [].concat(L ?? []).filter(q => !!q.over === on);
function spoilt(p, how) {
  const key = how, C = p.bad || (p.bad = {}); if (C[key] && C[key].of === p.stages) return C[key].c; const K = 1.4, c = canvas(1000 * K, 700 * K), g = c.getContext('2d'); g.scale(K, K); g.translate(500, 380); layers(g, things(p.stages[p.stages.length - 1], false)); for (const e of p.extra) { g.save(); g.translate(e.x, e.y); if (e.r) g.rotate(e.r); ART[e.pic].draw(g, 0, 0, e.s || 1); g.restore(); }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = how === 'burn' ? 'rgba(44,22,12,.7)' : how === 'strong' ? 'rgba(38,16,6,.66)' : 'rgba(222,206,164,.5)'; g.fillRect(-500, -380, 1000, 700);
  if (how !== 'strong') for (let i = 0; i < 70; i++) { const x = rand(-300, 300), y = rand(-170, 170), r = rand(12, 44), q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, how === 'burn' ? i % 3 ? 'rgba(14,8,6,.6)' : 'rgba(150,74,30,.3)' : 'rgba(170,150,110,.3)'); q.addColorStop(1, 'rgba(20,10,6,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  C[key] = { of: p.stages, c }; return c;
}
const drawSpoilt = (g, p) => { for (const how of ['burn', 'soggy', 'strong']) if (p[how] > .01) { const a = g.globalAlpha; g.globalAlpha = a * Math.min(1, p[how]); g.drawImage(spoilt(p, how), -500, -380, 1000, 700); g.globalAlpha = a; layers(g, things(p.stages[Math.min(p.stages.length - 1, Math.floor(p.at + 1e-6))], true)); } };
// froth that climbs over the rim of a pot and runs down the side
function froth(g, k, rx, ry, t, c = [252, 246, 230]) {
  if (k < .01) return; const tone = (d, a = 1) => rgba([...c.map(v => clamp(v + d, 0, 255)), a]); g.save();
  for (const [u, l, w, d] of [[-.72, .7, 24, 0], [-.3, 1, 30, .12], [.16, .8, 26, .2], [.55, 1.05, 32, .06], [.84, .55, 20, .16]]) { const q = clamp((k - .4 - d) / .5, 0, 1); if (q <= 0) continue; const x = u * rx, y0 = Math.sqrt(1 - u * u) * ry * .92, y1 = y0 + q * l * 108; const h = g.createLinearGradient(x - w, 0, x + w, 0); h.addColorStop(0, tone(4)); h.addColorStop(.6, tone(-6)); h.addColorStop(1, tone(-40)); g.fillStyle = h; g.beginPath(); g.roundRect(x - w / 2, y0 - 16, w, y1 - y0 + 16, w / 2); g.fill(); g.beginPath(); g.arc(x, y1, w * .66, 0, TAU); g.fill(); }
  const lift = 58 * k; for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 46), x = Math.cos(a) * rx * .97 * q, y = Math.sin(a) * ry * .95 * q - lift * (1 - q * q) + Math.sin(t * 5 + i) * 2.4 * k, r = (24 + (i * 7 % 17)) * (.35 + .65 * k); const h = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); h.addColorStop(0, '#ffffff'); h.addColorStop(.55, tone(0)); h.addColorStop(1, tone(-34, .96)); g.fillStyle = h; g.globalAlpha = Math.min(1, k * 2.2); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.restore();
}

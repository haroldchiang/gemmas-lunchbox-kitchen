// Cutting. The finger follows a line over the food to the star, and the blade goes along with it. How a knife lies and moves is in blade.js.
// The lane beside the line is wide. When the finger lifts or slips off, the blade waits where it is, and the cut goes on from there. A finger that starts at the star turns the line round.
// A step with the gesture "cut" has one line for each cut, [x0, y0, x1, y1], from the first to the last point of the food, measured from the middle of the board. It has one picture more than it has lines.
// Flat food is cut live: { pic, split: { lines, n, gap, wall } } draws the picture cut along its first n lines, with the pieces moved apart. { pic, clip } draws only the part of a picture that lies inside a shape.
const Cutting = (() => {
  // how each tool is held: s is its size, lean says how far it turns with the line, and at says when it is heard
  const TOOLS = { knife_side: { slit: 1, at: [1] }, pizza_wheel: { s: .95, lean: .5, slit: 1, at: [.22] }, scissors_open: { s: .84, lean: .6, slit: 1, at: [.3, .8] }, cheese_block: { s: .9, lean: 0, at: [.2] } };

  // ---- one flat picture, cut into pieces. The pieces are painted once, and then only moved.
  const kept = new Map(), shape = (g, P) => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); }, frame = a => [[-a.ax, -a.ay], [a.w - a.ax, -a.ay], [a.w - a.ax, a.h - a.ay], [-a.ax, a.h - a.ay]];
  const half = (P, [x0, y0, x1, y1], m) => {
    const f = q => m * ((q[0] - x0) * (y1 - y0) - (q[1] - y0) * (x1 - x0)), out = [];
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = f(a), v = f(b); if (u >= 0) out.push(a); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return out;
  };
  const size = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  function pieces(o, a) {
    const { lines, n, wall = [] } = o.split, key = o.pic + JSON.stringify([lines, n, o.clip]), had = kept.get(key); if (had && had.of === a) return had.list; if (kept.size > 14) kept.clear();
    let L = [{ P: o.clip || frame(a), m: [] }]; for (const l of lines.slice(0, n)) L = L.flatMap(q => [1, -1].map(s => ({ P: half(q.P, l, s), m: [...q.m, s] })).filter(q => q.P.length > 2 && size(q.P) > 80));
    const R = a.img.width / a.w, deep = wall.reduce((s, q) => s + q[0], 0), list = L.map(({ P, m }) => {
      const X = P.map(q => q[0]), Y = P.map(q => q[1]), x = Math.floor(Math.min(...X)) - 1, y = Math.floor(Math.min(...Y)) - 1, w = Math.ceil(Math.max(...X)) + 1 - x, h = Math.ceil(Math.max(...Y)) + deep + 1 - y, c = canvas(Math.ceil(w * R), Math.ceil(h * R)), g = c.getContext('2d'); g.scale(R, R); g.translate(-x, -y);
      // the cut side that faces us: a few layers below the edge, kept inside the outline of the food
      if (deep) { let d = deep; for (const [t, col] of [...wall].reverse()) { g.save(); g.translate(0, d); shape(g, P); g.fillStyle = col; g.fill(); g.restore(); d -= t; } g.globalCompositeOperation = 'destination-in'; a.draw(g, 0, 0); g.globalCompositeOperation = 'source-over'; }
      g.save(); shape(g, P); g.clip(); a.draw(g, 0, 0); g.restore();
      g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round'; for (const [x0, y0, x1, y1] of lines.slice(0, n)) for (const [t, col] of [[5, 'rgba(84,40,14,.22)'], [2.4, 'rgba(84,40,14,.5)']]) { g.strokeStyle = col; g.lineWidth = t; g.beginPath(); g.moveTo(x0 * 2 - x1, y0 * 2 - y1); g.lineTo(x1 * 2 - x0, y1 * 2 - y0); g.stroke(); }
      return { c, x, y, w: c.width / R, h: c.height / R, m, low: Math.max(...Y) };
    }).sort((p, q) => p.low - q.low);
    kept.set(key, { of: a, list }); return list;
  }
  // the first "from" lines are quite open, and the others are k open. When some pieces are eaten, left is how many are still there: the ones at the back go first
  function draw(g, o, a, from, k, left) {
    if (!o.split || !o.split.n) { g.save(); if (o.clip) { shape(g, o.clip); g.clip(); } a.draw(g, 0, 0); g.restore(); return; }
    const { lines, gap = 14 } = o.split; const all = pieces(o, a); for (const q of left === undefined ? all : all.slice(all.length - left)) { let dx = 0, dy = 0; q.m.forEach((s, j) => { const [x0, y0, x1, y1] = lines[j], v = s * gap / 2 * (j < from ? 1 : k) / Math.hypot(x1 - x0, y1 - y0); dx += (y1 - y0) * v; dy -= (x1 - x0) * v; }); g.drawImage(q.c, q.x + dx, q.y + dy, q.w, q.h); }
  }
  // is B the same food as A, with one more cut in it?
  const list = L => [].concat(L ?? []), cuts = q => q && q.split ? q.split.n : 0;
  const more = (A, B) => { A = list(A); B = list(B); return A.length === B.length && B.some((q, i) => cuts(q) > cuts(A[i])) && B.every((q, i) => (q.pic || q) === (A[i].pic || A[i]) && cuts(q) >= cuts(A[i])); };

  // ---- the opening behind the blade: narrow at both ends
  function slit(g, q) {
    if (!q || q.a < .01 || q.t < .03) return; const [x0, y0, x1, y1] = q.line, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, X = x0 + (x1 - x0) * q.t, Y = y0 + (y1 - y0) * q.t, mx = (x0 + X) / 2, my = (y0 + Y) / 2, w = 7 * Math.min(1, q.t * l / 60);
    g.save(); g.globalAlpha *= q.a; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, X, Y); g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); g.fillStyle = 'rgba(66,30,12,.6)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * (w + 2), my + ny * (w + 2), X, Y); g.stroke(); g.restore();
  }

  // ---- the move itself. The line is a little longer than the food, so the finger starts beside it and ends beside it.
  function way([x0, y0, x1, y1]) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, all = Math.max(l + 28, 124), a = Math.max(16, (all - l) * .55); return { l, a, all, path: p => [400 + x0 + ux * (p * all - a), 596 + y0 + uy * (p * all - a)], t: p => clamp((p * all - a) / l, 0, 1), turn: Math.atan2(uy, ux) - Math.PI / 2 }; }
  // the tool turns with the line, and turns further when the paw would hide the face of the friend who holds it
  function lean(H, W, T) {
    const t = H.tool, [u, v] = GRIP[t.pic], f = H.who.headAt(), near = 158 * H.who.s, r = W.turn * T.lean; for (let more = 0; more < 1.1; more += .12) {
      const a = r - H.side * more, c = Math.cos(a), d = Math.sin(a), px = (H.side * u * c - v * d) * T.s, py = (H.side * u * d + v * c) * T.s; if ([0, .5, 1].every(p => { const [x, y] = W.path(p); return Math.hypot(x + px - f.x, y + py - f.y) > near; })) return a;
    } return r;
  }
  // on: { food, H: the hands, sound, crumb, grow, and what else happens: touch(), slip(), cut(k) }
  async function along(S, lines, on) {
    const { food, H } = on, t = H.tool, pic = t.pic, T = TOOLS[pic], edge = Blade.is(pic), q = { a: 0, t: 0, line: lines[0] }, was = food.over, top = S.mark.z; food.over = (g, p) => { if (was) was(g, p); slit(g, q); };
    if (edge) { Blade.size(t, lines); S.layer(S.mark, t.z + 1); }      // the dotted line and the star stay in sight
    const go = (W, p) => { if (edge) { Blade.push(t, p); H.look(...W.path(p)); } else H.to(...W.path(p)); };
    for (let k = 0; k < lines.length; k++) {
      let W = way(lines[k]), heard = 0; const from = food.at; if (edge) Blade.ready(t, lines[k], on.deep); else t.turn = lean(H, W, T); go(W, 0); if (H.grip) { const h = on.hold[k]; H.grip(h && t.way.lean < 0 ? [h[0] - 30, h[1]] : h); } Object.assign(q, { line: lines[k], t: 0, a: T.slit ? 1 : 0 });
      const hear = p => { if (heard < T.at.length && p >= T.at[heard]) { heard++; Sound.sfx(on.sound, { rate: 1 + k * .03 + heard * .02, gap: 0 }); } };
      await S.trace({
        path: p => W.path(p), touch: () => on.touch && on.touch(), flip: () => { const [x0, y0, x1, y1] = q.line; q.line = [x1, y1, x0, y0]; W = { ...way(q.line), turn: W.turn }; if (edge) Blade.ready(t, q.line, on.deep); go(W, 0); },
        on: p => {
          go(W, p); q.t = W.t(p); if (p < 1) hear(p); if (pic === 'scissors_open') H.tool.pic = p < .98 && Math.sin(p * 15.7) > 0 ? 'scissors_open' : 'scissors_shut';
          if (on.grow) { food.at = from + p * .9; H.tool.s = T.s * (1 - (k + p) / lines.length * .3); if (Math.random() < .5) { const [x, y] = W.path(p); S.puff(null, x + rand(-34, 34), y + rand(0, 16), { dot: on.crumb, vx: rand(-20, 20), vy: rand(10, 70), g: 620, s: rand(.8, 1.3), long: 3.2, r: rand(-.8, .8), life: .42, z: 29 }); } }
        },
        slip: () => { H.tool.wobble(.7); Sound.sfx('miss', { vol: .5 }); on.slip && on.slip(); },
      });
      // cut through, right down to the board: a few crumbs or drops, and the pieces come apart
      hear(1); if (edge) await S.wait(.12); const [x0, y0, x1, y1] = lines[k]; if (!on.grow) for (let i = 0; i < 9; i++) { const t = Math.random(); S.puff(null, 400 + x0 + (x1 - x0) * t, 596 + y0 + (y1 - y0) * t, { dot: on.crumb || 'rgba(255,250,235,.9)', vx: rand(-80, 80), vy: rand(-130, -30), g: 560, s: rand(.5, 1), life: .42, z: 31 }); }
      S.to(q, { a: 0 }, .2); food.squish(1.2); const [ex, ey] = W.path(1), last = k === lines.length - 1; if (edge) Blade.raise(t); else H.to(ex, ey - 46); if (H.grip && !(on.hold[k + 1] && Math.hypot(on.hold[k + 1][0] - (on.hold[k] || [999, 0])[0], on.hold[k + 1][1] - (on.hold[k] || [999, 0])[1]) < 40)) H.grip(null); on.cut && on.cut(k); await S.to(food, { at: k + 1 }, on.grow ? .12 : .24, Ease.out); if (!last) await S.wait(.1);
    }
    food.over = was || null; if (edge) S.layer(S.mark, top);
  }
  // a step from a recipe card
  async function step(K, s, { H, say, cook, cheer, sound }) {
    const { S, pal, food, st } = K, n = s.lines.length; let begun = false; if (H.tool.pic === 'cheese_block') H.tool.z = 30; S.ask(say).then(() => { if (!begun) teach(S, K, 'line_first'); }); pal.look(400, 560);
    await along(S, s.lines, { food, H, sound, crumb: s.crumb, deep: s.deep, hold: s.hold, grow: s.tool === 'cheese_block', touch: () => { begun = true; }, slip: () => { S.react(pal, 'oops', { vol: .5 }); if (Sound.speaking !== 'line_first') S.say('line_first'); }, cut: k => { cook(true, .36); st.squish(.7); if (k < n - 1) { if (k === 0 && n > 2) cheer({ vol: .5 }); S.line = say; } if (!k && s.hold && s.hold[1] && !K.told.other_paw) { K.told.other_paw = true; S.say('other_paw'); } } });
    food.at = n;
  }
  return { TOOLS, draw, more, cuts, along, step, way };
})();

// Pictures. Each one knows its size in stage units and the point that it hangs from (its anchor).
const ART = {};
// Many pictures have a wide empty margin. It costs as much to paint as the rest, so only the part that holds something is painted: cut is that part in the pixels of the picture, and fill is where it lies, in stage units from the anchor.
class Picture {
  constructor(img, m, cut) {
    this.img = img; this.w = m.w; this.h = m.h; this.ax = m.ax ?? m.w / 2; this.ay = m.ay ?? m.h / 2; const kx = m.w / img.width, ky = m.h / img.height; this.cut = cut && cut[0] + cut[2] <= img.width && cut[1] + cut[3] <= img.height ? cut : null;
    const [x, y, w, h] = this.cut || [0, 0, img.width, img.height]; this.fill = { x: x * kx - this.ax, y: y * ky - this.ay, w: w * kx, h: h * ky };
  }
  draw(g, x, y, sx = 1, sy = sx) { const c = this.cut, f = this.fill; if (c) g.drawImage(this.img, c[0], c[1], c[2], c[3], x + f.x * sx, y + f.y * sy, f.w * sx, f.h * sy); else g.drawImage(this.img, x - this.ax * sx, y - this.ay * sy, this.w * sx, this.h * sy); }
}
// A paw seen close up has an arm that has to reach past the lower edge of every screen. Below its picture the same fur goes on, upside down and then the right way up again, as wide as the arm is there.
class Arm extends Picture {
  get long() { return this.h + 520; }
  rest() {
    if (this.more) return this.more; const k = this.img.height / this.h, W = this.img.width, c = document.createElement('canvas'); c.width = W; c.height = Math.round(520 * k); const g = c.getContext('2d');
    for (let y = 0; y < c.height; y++) { const d = y / k, r = 469 - (d < 260 ? d : 520 - d), w = 91 / (75 + (r - 190) * .0574); g.drawImage(this.img, 0, Math.min(this.img.height - 1, Math.floor(r * k)), W, 1, W / 2 * (1 - w), y, W * w, 1); }
    return this.more = c;
  }
  draw(g, x, y, sx = 1, sy = sx) { super.draw(g, x, y, sx, sy); for (const n of [0, 1]) g.drawImage(this.rest(), x - this.ax * sx, y + (this.h - this.ay - 1 + n * 519) * sy, this.w * sx, 520 * sy); }
}
// ---- Paintings made by code are kept as pictures while they stay the same, so that the iPad does not paint every line and every shadow again thirty times a second. The owner keeps the picture, and sign says what it shows.
// keep: for something that stands still. After a moment it is painted once more, on a canvas of its own and on exactly the same points of the screen, and then only copied. b is the box it lies in: [left, top, right, bottom].
function keep(g, owner, sign, b, paint) {
  const f = owner.copy || (owner.copy = { key: '', made: '', n: 0, c: null }), m = g.getTransform(), key = [m.a, m.b, m.c, m.d, m.e, m.f].map(v => v.toFixed(3)).join() + '|' + sign; if (key !== f.key) { f.key = key; f.n = 0; }
  if (f.made !== key) {
    if (++f.n < 4 || g.globalAlpha < .99) return paint(g); const X = [], Y = []; for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { X.push(m.a * x + m.c * y + m.e); Y.push(m.b * x + m.d * y + m.f); }
    f.x = Math.max(0, Math.floor(Math.min(...X))); f.y = Math.max(0, Math.floor(Math.min(...Y))); const w = Math.min(g.canvas.width, Math.ceil(Math.max(...X))) - f.x, h = Math.min(g.canvas.height, Math.ceil(Math.max(...Y))) - f.y; if (w < 1 || h < 1) return;
    const p = blank(f, w, h); p.setTransform(m.a, m.b, m.c, m.d, m.e - f.x, m.f - f.y); paint(p); f.made = key;
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(f.c, f.x, f.y); g.setTransform(m);
}
// sprite: for something that moves about as a whole. It is kept a little finer than the screen shows it; k is how many points of the screen one unit takes up.
function sprite(g, owner, sign, k, b, paint) {
  if (!(k > .02)) return; const f = owner.copy || (owner.copy = { made: '', c: null }), u = 1.25 ** Math.ceil(Math.log(k) / Math.log(1.25) - .01), key = u.toFixed(3) + '|' + sign; if (f.made !== key) { const p = blank(f, Math.ceil((b[2] - b[0]) * u), Math.ceil((b[3] - b[1]) * u)); p.setTransform(u, 0, 0, u, -b[0] * u, -b[1] * u); paint(p); f.made = key; f.u = u; }
  g.drawImage(f.c, b[0], b[1], f.c.width / f.u, f.c.height / f.u);
}
// an empty canvas of this size, the old one if it fits
function blank(f, w, h) { const c = f.c || (f.c = document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const p = c.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.clearRect(0, 0, w, h); return p; }

// After an update a browser may still hold recipes and joined pictures of the version before, for some minutes. So in the first quarter of an hour with a new version it asks the server whether its copy is still the newest.
const fresh = (() => {
  const KEY = 'lunchbox-kitchen-version'; let since = 0;
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.v === GAME_VERSION) since = +o.since || 0; else { since = Date.now(); localStorage.setItem(KEY, JSON.stringify({ v: GAME_VERSION, since })); } } catch (e) { /* private browsing */ }
  const ask = (url, how) => fetch(url, how).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r; });
  return url => Date.now() - since < 9e5 ? ask(url, { cache: 'no-cache' }).catch(() => ask(url)) : ask(url);
})();
// Some families of small pictures lie together in one file: art/<family>.json holds them by name. ART_PACK says which picture is in which file.
const packs = new Map();
function packed(file) { if (!packs.has(file)) { const p = fresh('art/' + file + '.json').then(r => r.json()); packs.set(file, p); p.catch(() => packs.delete(file)); setTimeout(() => packs.delete(file), 3e4); } return packs.get(file); }      // the joined file is forgotten once its pictures are out
function loadPicture(name, m, base = 'art/') {
  return new Promise((done) => {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { ART[name] = new (/_mitt$/.test(name) ? Arm : Picture)(img, m, (window.TRIM || {})[name]); done(true); };
    img.onerror = () => { console.error('Picture did not load: ' + name); done(false); };
    const file = !m.src && (window.ART_PACK || {})[name]; if (file) packed(file).then(o => { img.src = o[name]; }).catch(() => img.onerror()); else img.src = m.src || base + name + '.webp';
  });
}

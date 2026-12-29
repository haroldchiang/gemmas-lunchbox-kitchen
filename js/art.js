// Pictures. Each one knows its size in stage units and the point that it hangs from (its anchor).
const ART = {};
class Picture {
  constructor(img, m) { this.img = img; this.w = m.w; this.h = m.h; this.ax = m.ax ?? m.w / 2; this.ay = m.ay ?? m.h / 2; }
  draw(g, x, y, sx = 1, sy = sx) { g.drawImage(this.img, x - this.ax * sx, y - this.ay * sy, this.w * sx, this.h * sy); }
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
function loadPicture(name, m, base = 'art/') {
  return new Promise((done) => {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { ART[name] = new (/_mitt$/.test(name) ? Arm : Picture)(img, m); done(true); };
    img.onerror = () => { console.error('Picture did not load: ' + name); done(false); };
    img.src = m.src || base + name + '.webp';
  });
}

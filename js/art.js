// Pictures. Each one knows its size in stage units and the point that it hangs from (its anchor).
const ART = {};
class Picture {
  constructor(img, m) { this.img = img; this.w = m.w; this.h = m.h; this.ax = m.ax ?? m.w / 2; this.ay = m.ay ?? m.h / 2; }
  draw(g, x, y, sx = 1, sy = sx) { g.drawImage(this.img, x - this.ax * sx, y - this.ay * sy, this.w * sx, this.h * sy); }
}
function loadPicture(name, m, base = 'art/') {
  return new Promise((done) => {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { ART[name] = new Picture(img, m); done(true); };
    img.onerror = () => { console.error('Picture did not load: ' + name); done(false); };
    img.src = m.src || base + name + '.webp';
  });
}

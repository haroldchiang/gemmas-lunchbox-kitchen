// Buttons, the grown-ups' corner, saving, loading, and moving from one scene to the next.
const el = id => document.getElementById(id);
const Save = {
  key: 'lunchbox-kitchen-1',
  read() { try { const d = JSON.parse(localStorage.getItem(this.key) || '{}'); if (Array.isArray(d.stickers)) Game.stickers = d.stickers.filter(s => /^sticker_[a-z_]+$/.test(s)).slice(-60); if (d.cooked && typeof d.cooked === 'object') for (const [k, v] of Object.entries(d.cooked)) if (/^[a-z_]+$/.test(k) && v > 0) Game.cooked[k] = Math.min(99, v | 0); if (d.box) Game.box = Boxes.clean(d.box); for (const k of ['music', 'voice', 'sfx']) if (typeof d[k] === 'boolean') Sound.set(k, d[k]); UI.words = d.subtitles !== false; } catch (e) { /* private browsing */ } },
  write() { try { localStorage.setItem(this.key, JSON.stringify({ stickers: Game.stickers.slice(-60), cooked: Game.cooked, box: Game.box, ...Sound.on, subtitles: UI.words })); } catch (e) { /* private browsing */ } },
};
const UI = {
  onPlay: null, words: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  beat(t) { if (!this.calm) for (const id of ['play', 'again']) { const e = el(id); if (!e.hidden) e.style.scale = (1.035 - .035 * Math.cos(t * TAU / 1.7)).toFixed(4); } },
  show(id) { el(id).hidden = false; if (id === 'play') el('title').hidden = false; UI.put(); }, put() { if (View.S) { el('again').style.left = (600 - View.L) * View.S + 'px'; el('again').style.top = (592 - View.T) * View.S + 'px'; } }, hide(id) { el(id).hidden = true; if (id === 'play') el('title').hidden = true; },
  scene(name) { const on = name !== 'title'; el('home').hidden = el('repeat').hidden = !on; el('grown').hidden = false; el('again').hidden = true; if (on) { el('play').hidden = true; el('title').hidden = true; } },
  // The arrow beside the house leads one choice back, so that the child can choose again. to: what waits there (friend, dream, menu or box; nothing when it is only one step back), and act: what to do.
  // lost: gives true when something would be lost, and then the game asks first. Without an act there is no arrow.
  onBack: null, lost: null, TO: { friend: 'Go back and choose another friend', dream: 'Go back and choose another dish', menu: 'Go back to the picture menu', box: 'Go back and choose another lunchbox' },
  back(to, act, lost) { const b = el('back'); this.onBack = act || null; this.lost = lost || null; b.classList.remove('look'); if (act) { if (to) b.dataset.to = to; else delete b.dataset.to; b.setAttribute('aria-label', this.TO[to] || 'Go back one step'); } b.hidden = !act; },
  look() { const b = el('back'); b.classList.remove('look'); if (!b.hidden) { b.getBoundingClientRect(); b.classList.add('look'); } },            // it hops three times while the narrator speaks about it
  // the question before something is left: go on, or away. The way out shows the house or the arrow
  ask(back) { el('leave').hidden = back; el('return').hidden = !back; el('ask').setAttribute('aria-label', back ? 'Go back and choose again?' : 'Stop cooking?'); el('ask').hidden = false; },
  // subtitles: the narrator's words stand at the foot of the picture while they are spoken, and a moment longer. When the narrator is switched off, an instruction stays until it has been followed.
  caption(id) {
    const c = el('caption'), words = c.firstElementChild, t = id && UI.words && window.LINES && LINES[id] ? LINES[id].replace(/'/g, '\u2019') : ''; clearTimeout(UI.off); if (t) { if (words.textContent !== t) words.textContent = t; c.className = 'on'; return; }
    const S = scene, w = S && S.w, away = () => { if (UI.words && !Sound.on.voice && w && S === scene && S.w === w) UI.off = setTimeout(away, 200); else c.className = ''; }; if (UI.words) UI.off = setTimeout(away, 1100); else c.className = '';
  },
};
Sound.onLine = id => UI.caption(id); Sound.reading = () => UI.words;

// ---- pictures: the first scene loads first, and the rest while the child looks at it
const FIRST = Object.keys(ART_META).filter(n => /^(rumi|plum|pickle|toast)_|^hat$|^bg_garden$|^hand$|^fx_/.test(n)), loading = {};
const metaOf = n => ART_META[n] || SHARED_META[n], need = names => Promise.all(names.filter(n => n && metaOf(n)).map(n => loading[n] || (loading[n] = loadPicture(n, metaOf(n)).then(ok => ok || loadPicture(n, metaOf(n))))));
let stickerBook = null; const loadStickers = () => fresh('dishes/stickers.json').then(r => r.json()).then(d => Promise.all(Object.entries(d).map(([n, m]) => loadPicture(n, m)))).catch(e => console.error('stickers', e));
async function rest() { const q = Object.keys(ART_META).filter(n => !loading[n]); const go = async () => { while (q.length) await need([q.shift()]); }; await Promise.all(Array.from({ length: 6 }, go)); }
let everything = null;

// ---- from scene to scene
// Where a place has more than one tune, they take turns from round to round.
let busy = false, turn = Math.random() * 2 | 0; const tuneFor = m => Array.isArray(m) ? m[turn % m.length] : m;
async function go(name) {
  if (busy || !SCENES[name]) return; busy = true; if (name === 'find' || name === 'gather') turn++; const def = SCENES[name], again = !!Game.back; Game.back = false; UI.back(); Sound.quiet(); for (const id of ['play', 'again', 'ask']) el(id).hidden = true; el('title').hidden = true; if (scene) { scene.w = null; await wipe(1); }
  if (name !== 'title' && everything) { let slow = setTimeout(() => el('load').classList.remove('gone'), 350); await everything; clearTimeout(slow); el('load').classList.add('gone'); }
  await need([def.bg, def.counter]); const S = scene = new Scene({ bg: def.bg, counter: def.counter, name, again }); Pace.last = performance.now(); Game.scene = name; Game.step = ''; layout(); UI.scene(name); Sound.music(tuneFor(def.music)); if (def.voice) Sound.ready(def.voice); el('load').classList.add('gone'); wipe(0);
  busy = false; try { const next = await def.run(S); if (next && scene === S) go(next); } catch (e) { console.error('scene ' + name, e); if (scene === S && name !== 'title') go('title'); }
}

// Leaving a scene before its end: what it was about to say or do stays undone.
function quit(name) { if (busy || !scene) return; scene.over = true; Sound.hush(); go(name); }
// One choice back. The scene that opens knows it (S.again), so that the narrator can say "Let's choose again".
const Back = {
  to(name) { if (busy) return; Game.back = true; Sound.sfx('whoosh', { rate: .85 }); quit(name); },
  friends() { Game.chosen = false; Back.to('meet'); },          // all eight friends at the fence
  dreams() { Game.chosen = true; Back.to('meet'); },            // the same friend with the same three dreams
  menu() { Back.to('menu'); },                                  // the picture menu, on the same page
  dish() { if (Game.via === 'menu') Back.menu(); else Back.dreams(); },            // wherever the dish was chosen
};

// ---- buttons
addEventListener('resize', () => setTimeout(UI.put, 60)); const start = () => { Sound.unlock(); Sound.preload(EFFECTS); const f = UI.onPlay; UI.onPlay = null; if (f) f(); };
el('play').addEventListener('click', start); el('again').addEventListener('click', start);
el('home').addEventListener('click', () => { if (!busy) UI.ask(false); }); el('stay').addEventListener('click', () => { el('ask').hidden = true; }); el('leave').addEventListener('click', () => quit('title'));
const oneBack = () => { const f = UI.onBack; el('ask').hidden = true; if (f && !busy) f(); }; el('back').addEventListener('click', () => { if (UI.onBack && !busy) { if (UI.lost && UI.lost()) UI.ask(true); else oneBack(); } }); el('return').addEventListener('click', oneBack);
el('ask').addEventListener('click', e => { if (e.target === el('ask')) el('ask').hidden = true; });
el('repeat').addEventListener('click', () => { if (!scene) return; scene.idle = 0; scene.asks = 1; if (scene.line) Sound.say(scene.line); });
// the grown-ups' corner opens only after a press that is held, which small children rarely do
{ const b = el('grown'), ring = el('ring'); let t0 = 0, raf = 0; const stop = () => { if (t0 && performance.now() - t0 < 900) { el('holdtip').hidden = false; clearTimeout(stop.t); stop.t = setTimeout(() => { el('holdtip').hidden = true; }, 1800); } t0 = 0; cancelAnimationFrame(raf); ring.style.strokeDashoffset = 289; };
  const step = () => { const k = Math.min(1, (performance.now() - t0) / 1100); ring.style.strokeDashoffset = 289 * (1 - k); if (k >= 1) { t0 = 0; stop(); parents(true); } else raf = requestAnimationFrame(step); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); t0 = performance.now(); step(); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stop); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); parents(true); } }); }
// every dish with its allergens and the published recipe behind it
const RICE_BALL = { id: 'onigiri', name: 'Onigiri (rice balls)', country: 'Japan', spicy: 'optional', allergens: ['fish', 'egg (in the mayonnaise)', 'soya and wheat (in soy sauce)'], sources: [{ title: 'Onigiri (Japanese Rice Balls), Just One Cookbook', url: 'https://www.justonecookbook.com/onigiri-rice-balls/' }, { title: 'How to Cook Japanese Rice in a Pot, Just One Cookbook', url: 'https://www.justonecookbook.com/how-to-cook-rice/' }] };
function dishList() {
  const box = el('dishlist'); if (box.childElementCount) return; const make = (tag, text, to, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; to.append(n); return n; };
  for (const m of [RICE_BALL, ...MENU]) {
    const d = make('details', '', box), t = make('summary', '', d), pic = ART['sticker_' + m.id]; if (pic) { const i = make('img', '', t); i.src = pic.img.src; i.alt = ''; } make('span', m.name, t); make('span', m.country, t, 'where');
    make('p', 'Allergens in the recipe: ' + m.allergens.join(', ') + '.' + (m.spicy === true ? ' This dish is spicy.' : m.spicy === 'optional' ? ' The chilli is optional.' : '') + (TOPPING_ALLERGENS[m.id] ? ' The toppings to choose from can add ' + TOPPING_ALLERGENS[m.id] + '.' : ''), d); const p = make('p', m.sources.length > 1 ? 'Recipes: ' : 'Recipe: ', d); m.sources.forEach((q, i) => { if (i) p.append('; '); const a = make('a', q.title, p); a.href = q.url; a.target = '_blank'; a.rel = 'noopener'; }); p.append('.');
  }
  sideList(box, make);
}
// every folk tune, and every small fact, with the pages that say so
function pageList(id, rows) {
  const box = el(id); if (box.childElementCount) return; const make = (tag, text, to, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; to.append(n); return n; };
  for (const t of rows) { const d = make('details', '', box), h = make('summary', '', d); make('span', t.title, h); make('span', t.where, h, 'where'); make('p', t.text, d); const p = make('p', t.sources.length > 1 ? 'Sources: ' : 'Source: ', d); t.sources.forEach((q, i) => { if (i) p.append('; '); const a = make('a', q.title, p); a.href = q.url; a.target = '_blank'; a.rel = 'noopener'; if (q.for) p.append(' (' + q.for + ')'); }); p.append('.'); }
}
const tuneList = () => { pageList('classiclist', CLASSICS); pageList('tunelist', TUNES.map(t => ({ ...t, where: t.country.replace(/ \(.*/, ''), text: t.origin }))); pageList('factlist', FACTS); };
// the version number, in small print on the title screen and at the end of the grown-ups' corner
el('ver').textContent = el('version').textContent = 'Version ' + GAME_VERSION; for (const n of GAME_NEWS) { const p = document.createElement('p'); p.textContent = (GAME_NEWS.length > 1 ? n.v + ': ' : 'New in this version: ') + n.text; el('news').append(p); }
function parents(open) { el('parents').hidden = !open; if (open) { dishList(); tuneList(); Sound.hush(); for (const [id, k] of [['s-voice', 'voice'], ['s-music', 'music'], ['s-sfx', 'sfx']]) el(id).checked = Sound.on[k]; el('s-words').checked = UI.words; el('fullrow').hidden = !document.fullscreenEnabled; el('homerow').hidden = window.top !== window || !/^http/.test(location.protocol) || !!navigator.standalone || matchMedia('(display-mode: standalone)').matches; el('shut').focus({ preventScroll: true }); } }
el('shut').addEventListener('click', () => parents(false)); el('parents').addEventListener('click', e => { if (e.target === el('parents')) parents(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') { parents(false); el('ask').hidden = true; } });
for (const [id, k] of [['s-voice', 'voice'], ['s-music', 'music'], ['s-sfx', 'sfx']]) el(id).addEventListener('change', e => { Sound.set(k, e.target.checked); Save.write(); });
el('s-words').addEventListener('change', e => { UI.words = e.target.checked; UI.caption(Sound.speaking); Save.write(); });
el('full').addEventListener('click', () => { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).catch(() => {}); });
el('wipe').addEventListener('click', e => { Game.stickers = []; Save.write(); e.target.textContent = 'Done. The lid is clear.'; setTimeout(() => { e.target.textContent = 'Start a new sticker collection'; }, 2500); });

// ---- begin
async function begin(state) {
  Save.read(); layout(); clockLast = performance.now(); requestAnimationFrame(frame); await need(FIRST); stickerBook = loadStickers(); everything = rest().then(() => { everything = null; Sound.ahead(); });
  if (state && state.friend) Object.assign(Game, state); const at = new URLSearchParams(location.search); if (at.get('friend')) { Game.friend = at.get('friend'); Game.filling = FILLING[Game.friend]; } if (at.get('step')) Game.from = +at.get('step'); if (at.get('dish')) { Game.dish = at.get('dish'); await Promise.all([Dishes.load(Game.dish), stickerBook, everything]); }
  go(SCENES[at.get('scene')] ? at.get('scene') : 'title');
}
const hot = window.claude && window.claude.hot; try { if (hot && hot.snapshot) hot.snapshot(() => ({ friend: Game.friend, filling: Game.filling, box: Game.box, look: Game.look, stickers: Game.stickers, cooked: Game.cooked })); } catch (e) { /* not in Claude */ }
if (hot && hot.ready) hot.ready(begin); else begin(hot && hot.data);

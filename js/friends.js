// Friends: who visits the garden, who sits at the table and what each one would love to eat. Load it after dishes.js and before main.js.
// Three friends come at a time, with at least one cat among them, and everybody has had a turn before anybody comes twice in a row.
const Friends = (() => {
  const CAT = ['plum', 'pickle', 'toast', 'sesame'], NEW = ['boba', 'pip', 'bramble', 'radish', 'sesame'], loading = new Map(); let bag = [];
  const mixUp = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (const id of FRIENDS) FILLING[id] = CAST[id].food;
  // the pictures of the newer friends load when they are needed, so that the iPad never holds more than it must
  const parts = id => Object.keys(window.FRIEND_META || {}).filter(n => n.startsWith(id + '_'));
  function load(ids) { return Promise.all(ids.flatMap(parts).map(n => { if (ART[n]) return true; if (!loading.has(n)) loading.set(n, loadPicture(n, FRIEND_META[n]).then(ok => { loading.delete(n); return ok; })); return loading.get(n); })); }
  function rest(keep) { const need = new Set(keep.flatMap(parts)); for (const id of NEW) for (const n of parts(id)) if (ART[n] && !need.has(n)) delete ART[n]; }
  function seat(ids) { CATS.splice(0, CATS.length, ...ids); ALL.splice(0, ALL.length, ids[0], 'rumi', ids[1], ids[2]); }
  function three() {
    if (bag.length < 3) { const more = mixUp(FRIENDS.filter(i => !bag.includes(i))); bag = [...bag, ...more]; }
    let t = bag.slice(0, 3); if (!t.some(i => CAT.includes(i))) { const c = bag.find(i => CAT.includes(i)) || pick(CAT); t[2] = c; }
    bag = bag.filter(i => !t.includes(i)); return mixUp(t);
  }
  async function invite() { const t = Game.visited ? three() : ['radish', 'sesame', 'boba']; if (!Game.visited) { Game.visited = true; bag = mixUp(FRIENDS.filter(i => !t.includes(i))); } await load(t); seat(t); rest(t); return t; }
  // before any other scene: the friend who was chosen must be at the table, also when the page was opened again halfway
  async function ready() { if (Game.friend !== 'rumi' && !CATS.includes(Game.friend) && CAST[Game.friend]) seat([Game.friend, ...CATS.filter(i => i !== Game.friend)].slice(0, 3)); await load(CATS); }
  // a wish: a favourite that has not been cooked yet, then any dish that has not been cooked yet, then a favourite again
  function wishes() {
    const all = ['onigiri', ...MENU.map(m => m.id)], n = i => Game.cooked[i] || 0, few = Math.min(...all.map(n)), out = {}, used = () => Object.values(out), seen = Game.seen || [];
    for (const id of CATS) { const fav = (CAST[id].favourites || []).filter(i => all.includes(i)), free = l => l.filter(i => !used().includes(i)), a = free(fav).filter(i => n(i) === few && !seen.includes(i)), b = free(all).filter(i => n(i) === few && !seen.includes(i)), c = free(fav); out[id] = pick(a.length ? a : b.length ? b : c.length ? c : free(all)); }
    Game.seen = [...seen, ...used()].slice(-18); return out;
  }
  for (const [name, def] of Object.entries(SCENES)) { const run = def.run; def.run = async S => { if (name === 'meet') await invite(); else await ready(); return run.call(def, S); }; }
  Object.defineProperty(SCENES.meet, 'voice', { value: ['welcome', 'dreams', 'onigiri', ...FRIENDS.flatMap(i => ['hungry_' + i, i])], writable: true, configurable: true });
  for (const id of EVERYONE) { if (NEW.includes(id)) for (const k of ['hello', 'happy', 'wow', 'giggle', 'munch', 'hot', 'sleepy', 'purr', 'oops']) EFFECTS.push(id + '_' + k); EFFECTS.push(id + '_trick'); }
  window.wishes = wishes; return { invite, ready, wishes, load, seat, three };
})();

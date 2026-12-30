// Friends: who sits at the table and what each one would love to eat. Load it after dishes.js and before main.js.
const Friends = (() => {
  const CAT = ['plum', 'pickle', 'toast', 'sesame'], NEW = ['boba', 'pip', 'bramble', 'radish', 'sesame'], loading = new Map(); let bag = [];
  const mixUp = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (const id of FRIENDS) FILLING[id] = CAST[id].food;
  // the pictures of the newer friends load when they are needed, so that the iPad never holds more than it must
  const parts = id => Object.keys(window.FRIEND_META || {}).filter(n => n.startsWith(id + '_'));
  function load(ids) { return Promise.all(ids.flatMap(parts).map(n => { if (ART[n]) return true; if (!loading.has(n)) loading.set(n, loadPicture(n, FRIEND_META[n]).then(ok => { loading.delete(n); return ok; })); return loading.get(n); })); }
  function rest(keep) { const need = new Set(keep.flatMap(parts)); for (const id of NEW) for (const n of parts(id)) if (ART[n] && !need.has(n)) delete ART[n]; }
  function seat(ids) { CATS.splice(0, CATS.length, ...ids); ALL.splice(0, ALL.length, ids[0], 'rumi', ids[1], ids[2]); }
  // The child chooses one of the eight. Two more come along to the meal: those who have waited longest, and there is always at least one cat.
  function join(id) {
    let wait = bag.filter(i => i !== id); if (wait.length < 2) wait = [...wait, ...mixUp(FRIENDS.filter(i => i !== id && !wait.includes(i)))]; const t = [id, ...wait.slice(0, 2)]; if (!t.some(i => CAT.includes(i))) t[2] = wait.find(i => CAT.includes(i)) || pick(CAT);
    bag = wait.filter(i => !t.includes(i)); seat(t); return t;
  }
  // before any other scene: the friend who was chosen must be at the table, also when the page was opened again halfway
  async function ready() { if (Game.friend !== 'rumi' && !CATS.includes(Game.friend) && CAST[Game.friend]) seat([Game.friend, ...CATS.filter(i => i !== Game.friend)].slice(0, 3)); await load(CATS); }
  // Three dreams: two of the friend's own favourites, and something else. What has not been cooked yet comes first, and then what has not been dreamt of for a while.
  function dreams(id) {
    const all = ['onigiri', ...MENU.map(m => m.id)], n = i => Game.cooked[i] || 0, seen = Game.seen || [], sort = l => mixUp(l).sort((a, b) => n(a) - n(b) || seen.lastIndexOf(a) - seen.lastIndexOf(b)), own = i => CAST[id].favourites.includes(i);
    const out = mixUp([...sort(all.filter(own)).slice(0, 2), sort(all.filter(i => !own(i)))[0]]); Game.seen = [...seen, ...out].slice(-24); return out;
  }
  // The pictures of the friends who stay at home are kept while the child is still choosing, so that the way back to the fence is quick. They are let go when the shopping begins.
  const CHOOSING = ['title', 'meet', 'menu'];
  for (const [name, def] of Object.entries(SCENES)) { const run = def.run; def.run = async S => { if (name === 'meet' && !Game.chosen) await load(FRIENDS); else { await ready(); if (name === 'meet') load(FRIENDS); } if (!CHOOSING.includes(name)) rest(CATS); return run.call(def, S); }; }
  Object.defineProperty(SCENES.meet, 'voice', { value: ['welcome', 'all_here', 'choose', 'dreams', 'back_friend', 'back_dish', 'back_tip', 'onigiri', ...FRIENDS.flatMap(i => ['hungry_' + i, i])], writable: true, configurable: true });
  for (const id of EVERYONE) { if (NEW.includes(id)) for (const k of ['hello', 'happy', 'wow', 'giggle', 'munch', 'hot', 'sleepy', 'purr', 'oops']) EFFECTS.push(id + '_' + k); EFFECTS.push(id + '_trick'); }
  return { join, ready, dreams, load, seat };
})();

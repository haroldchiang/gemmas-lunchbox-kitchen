// Sound: the narrator, the music and the effects, all through Web Audio so that each has its own volume on an iPad.
const Sound = (() => {
  const LOOP = { morning: 38.4, twinkle: 360 / 7, spring: 52.8, lullaby: 720 / 19, plum: 540 / 11,                 // exact length of each tune in seconds
    asia_japan: 62.4773, asia_taiwan: 60.0907, asia_singapore: 60.0843, asia_china: 64.7164, asia_palace: 69.3529, asia_korea: 58.9184, asia_vietnam: 63.6323, asia_thailand: 66.3275, asia_india: 49.6176, folk_italy: 63.6323, folk_greece: 64.75, folk_france: 65.9193, folk_spain: 63.5681, folk_poland: 66.4079, folk_britain: 66.4079, folk_jamaica: 65.534, folk_mexico: 64.905, folk_usa: 62.54, folk_canada: 58.0133, folk_denmark: 62.6248, folk_england: 67.2933,
    cl_swan: 72.107, cl_gymnopedie: 67.5529, cl_berceuse: 61.905, cl_minuet: 67.5312, cl_waltz: 62.9148, cl_flaxen: 64.8011, cl_soldiers: 57.6207, cl_foreign: 69.7578 };
  const on = { music: true, voice: true, sfx: true }, buf = new Map(), wait = new Map(), loops = new Map(), last = new Map();
  let ctx = null, all, gMusic, gDuck, gVoice, gSfx, tune = null, want = null, talk = null, timer = 0, asleep = false; const left = new Map();      // where each tune was when it was left
  const file = n => 'audio/' + n;
  const sfxFile = n => n.endsWith('_loop') ? 'loops/' + n + '.wav' : 'sfx/' + n + '.mp3';

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older browsers */ }
      ctx = new AC(); const out = ctx.createDynamicsCompressor(); out.threshold.value = -9; out.knee.value = 9; out.ratio.value = 5; out.attack.value = .004; out.release.value = .2; all = ctx.createGain(); all.connect(ctx.destination); out.connect(all);
      const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
      gMusic = gain(on.music ? .5 : 0, out); gDuck = gain(1, gMusic); gVoice = gain(on.voice ? 1.15 : 0, out); gSfx = gain(on.sfx ? .8 : 0, out);
      const n = ctx.createBufferSource(); n.buffer = ctx.createBuffer(1, 1, 22050); n.connect(out); n.start();
      timer = setInterval(pump, 900); if (want) music(want);
    }
    wake(); return true;
  }
  function wake() { if (ctx && !asleep && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); }
  // the nap: everything fades out, and then the iPad's sound can sleep as well. Afterwards the music goes on where it was
  function rest(yes) {
    if (asleep === yes) return; asleep = yes; if (!ctx) return; const t = ctx.currentTime; clearInterval(timer); all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(yes ? 0 : 1, t, yes ? .45 : .12);
    if (yes) setTimeout(() => { if (asleep) ctx.suspend().catch(() => {}); }, 2600); else { timer = setInterval(pump, 900); wake(); pump(); }
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { ctx.suspend().catch(() => {}); } else wake(); });
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, wake, { passive: true });

  // short recordings are joined into a few larger files: fetch the file once, then cut out the piece that is wanted
  const packs = new Map();
  // some places where files are kept write a note (an ID3 tag) at the front of a sound file; the pieces are counted from the end of that note
  const bare = b => { let i = 0; for (const u = new Uint8Array(b); u[i] === 73 && u[i + 1] === 68 && u[i + 2] === 51;) i += 10 + (u[i + 6] << 21 | u[i + 7] << 14 | u[i + 8] << 7 | u[i + 9]); return i ? b.slice(i) : b; };
  const whole = url => Object.values(window.SOUND_AT).reduce((n, a) => a[0] === url ? Math.max(n, a[1] + a[2]) : n, 0);
  function bytes(path) {
    const at = (window.SOUND_AT || {})[path], url = at ? at[0] : file(path); const ask = how => fetch(url, how).then(r => { if (!r.ok) throw new Error(path + ' ' + r.status); return r.arrayBuffer(); }).then(b => at ? bare(b) : b);
    // a browser can still hold the file of an earlier version of the game: its length tells, and then the file is fetched anew
    const get = () => ask().then(b => !at || b.byteLength === whole(url) ? b : ask({ cache: 'reload' }).catch(() => b));
    if (!at) return get(); if (!packs.has(url)) { const p = get(); packs.set(url, p); p.catch(() => packs.delete(url)); for (const k of [...packs.keys()].filter(k => k.startsWith('dishes/')).slice(0, -3)) packs.delete(k); } return packs.get(url).then(b => b.slice(at[1], at[1] + at[2]));
  }
  function load(path) {
    if (buf.has(path)) return Promise.resolve(buf.get(path)); if (wait.has(path)) return wait.get(path); if (!ctx) return Promise.reject(new Error('locked'));
    const p = bytes(path).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => { buf.set(path, b); wait.delete(path); return b; }, e => { wait.delete(path); throw e; });
    wait.set(path, p); return p;
  }
  // while the title is on the screen, fetch the narrator and the effects, so that the first words come at once
  const ahead = () => { for (const n of ['voice/welcome.mp3', 'sfx/pop.mp3']) bytes(n).catch(() => {}); };
  // keep only what is needed in memory: decoded sound is large
  function trim(kind, keep) { const k = [...buf.keys()].filter(n => n.startsWith(kind)); while (k.length > keep) buf.delete(k.shift()); }

  // ---- music: two copies overlap at the loop point, so that the last notes ring on. A tune that comes back within two and a half minutes goes on from where it was
  function music(name) {
    want = name; if (!ctx || (tune && tune.name === name)) return; const t = ctx.currentTime, old = tune;
    if (old) { if (old.b) left.set(old.name, { at: LOOP[old.name] - (old.next - t) % LOOP[old.name], t }); old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + 1.1); setTimeout(() => old.nodes.forEach(n => { try { n.stop(); } catch (e) { /* ended */ } }), 1300); }
    tune = null; if (!name) return; const me = tune = { name, g: ctx.createGain(), nodes: [], next: 0, b: null }; me.g.gain.value = 0; me.g.connect(gDuck);
    load('music/' + name + '.mp3').then(b => { if (tune !== me) return; me.b = b; me.next = ctx.currentTime + .06; const l = left.get(name); me.from = l && me.next - l.t < 150 && l.at < LOOP[name] - 8 ? l.at : 0; me.g.gain.setValueAtTime(0, ctx.currentTime); me.g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2); pump(); trim('music/', 2); }).catch(() => {});
  }
  function pump() { if (!tune || !tune.b) return; while (tune.next < ctx.currentTime + 5) { const n = ctx.createBufferSource(); n.buffer = tune.b; n.connect(tune.g); n.start(Math.max(tune.next, ctx.currentTime), tune.from); tune.nodes.push(n); if (tune.nodes.length > 3) tune.nodes.shift(); tune.next += LOOP[tune.name] - tune.from; tune.from = 0; } }
  function duck(d) { if (!ctx) return; const t = ctx.currentTime; gDuck.gain.cancelScheduledValues(t); gDuck.gain.setTargetAtTime(d ? .34 : 1, t, d ? .09 : .45); }

  // ---- narrator: one line at a time; a new line fades the old one out
  function hush() { if (!talk) return; const me = talk; talk = null; if (me.node) { const t = ctx.currentTime; me.g.gain.setValueAtTime(1, t); me.g.gain.linearRampToValueAtTime(0, t + .09); try { me.node.stop(t + .1); } catch (e) { /* ended */ } } if (me.spoken) speechSynthesis.cancel(); me.end(); }
  function say(id) {
    hush(); return new Promise(ok => {
      const me = talk = { id, over: false, node: null }; let safety = 0;
      me.end = () => { if (me.over) return; me.over = true; clearTimeout(safety); if (talk === me) { talk = null; duck(false); } if (api.onLine) api.onLine(talk ? talk.id : null); ok(); };
      if (api.onLine) api.onLine(id); const sec = (window.VOICE_TIME || {})[id] || 2;
      if (!ctx || !on.voice) { safety = setTimeout(me.end, Math.min(api.reading && api.reading() ? 4 : 1.6, sec) * 1000); return; }      // time to read the subtitle
      load('voice/' + id + '.mp3').then(b => {
        if (me.over) return; me.g = ctx.createGain(); me.g.connect(gVoice); me.node = ctx.createBufferSource(); me.node.buffer = b; me.node.connect(me.g); me.node.onended = me.end; me.node.start(); duck(true); safety = setTimeout(me.end, (b.duration + 1.5) * 1000); trim('voice/', 26);
      }, () => { if (!me.over) spoken(me); });
    });
  }
  // if a recording is missing, the device's own British voice reads the line
  function spoken(me) {
    const words = (window.LINES || {})[me.id]; if (!words || !window.speechSynthesis) return me.end();
    const u = new SpeechSynthesisUtterance(words), v = speechSynthesis.getVoices().filter(q => /^en[-_]GB/i.test(q.lang)), good = v.find(q => /Serena|Kate|Stephanie|Martha|Daniel|Google UK English Female/i.test(q.name)) || v[0];
    u.lang = 'en-GB'; if (good) u.voice = good; u.rate = .92; u.onend = u.onerror = me.end; me.spoken = true; duck(true); speechSynthesis.speak(u); setTimeout(me.end, 9000);
  }
  const ready = ids => { if (ctx) for (const id of ids) load('voice/' + id + '.mp3').catch(() => {}); };

  // ---- effects: only for moves that do something
  function sfx(name, { vol = 1, rate = 1, pan = 0, vary = .035, gap = .05 } = {}) {
    if (!ctx || !on.sfx || ctx.state !== 'running') return; const b = buf.get(sfxFile(name)); if (!b) { load(sfxFile(name)).catch(() => {}); return; }
    const t = ctx.currentTime; if (t - (last.get(name) || -9) < gap) return; last.set(name, t);
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = vol * (talk ? .62 : 1); n.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(gSfx); } else g.connect(gSfx); n.start();
  }
  function loop(name, play, vol = 1) {
    if (!ctx) return; const cur = loops.get(name), t = ctx.currentTime;
    if (!play) { if (cur) { loops.delete(name); cur.off = true; if (cur.g) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(0, t, .1); setTimeout(() => { try { cur.n.stop(); } catch (e) { /* ended */ } }, 700); } } return; }
    if (cur) { if (cur.g) cur.g.gain.setTargetAtTime(vol, t, .1); cur.vol = vol; return; } const me = { vol }; loops.set(name, me);
    load(sfxFile(name)).then(b => { if (me.off) return; me.n = ctx.createBufferSource(); me.n.buffer = b; me.n.loop = true; me.g = ctx.createGain(); me.g.gain.value = 0; me.g.gain.setTargetAtTime(me.vol, ctx.currentTime, .12); me.n.connect(me.g); me.g.connect(gSfx); me.n.start(); }).catch(() => {});
  }
  const quiet = () => { for (const n of [...loops.keys()]) loop(n, false); };
  function preload(names) { if (!ctx) return; let i = 0; const next = () => { if (i < names.length) load(sfxFile(names[i++])).catch(() => {}).then(next); }; for (let k = 0; k < 5; k++) next(); }
  function set(kind, value) { on[kind] = value; if (!ctx) return; const t = ctx.currentTime; if (kind === 'music') gMusic.gain.setTargetAtTime(value ? .5 : 0, t, .1); if (kind === 'voice') gVoice.gain.setTargetAtTime(value ? 1.15 : 0, t, .05); if (kind === 'sfx') { gSfx.gain.setTargetAtTime(value ? .8 : 0, t, .05); } }
  const api = { unlock, wake, rest, music, say, hush, ready, ahead, sfx, loop, quiet, preload, set, on, onLine: null, get speaking() { return talk ? talk.id : null; }, get state() { return ctx ? ctx.state : 'locked'; }, get tune() { return tune && tune.name; }, stats: () => ({ decoded: buf.size, loops: [...loops.keys()] }) };
  return api;
})();

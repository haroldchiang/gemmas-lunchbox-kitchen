// The cast. Rumi the red panda and the eight friends share one rig, and each one moves in their own way.
// Units: the feet are at (0, 0), up is negative, and a character is about 670 units tall.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// eyeLine: the colour of closed eyes and brows where the fur is dark. lid: fur above the eye. size: how big the friend is beside the others.
// food: the rice ball filling. likes: kinds of dish, and favourites: dishes on the menu that this friend asks for first.
const CAST = {
  rumi: { name: 'Rumi', line: '#4a231b', lid: '#b9592a', blush: 'rgba(255,120,100,', tail: [92, -58, .1], size: 1, lash: 0, bite: 0 },
  plum: { name: 'Plum', line: '#6d3b32', lid: '#efe2d2', blush: 'rgba(255,130,130,', tail: [104, -52, 0], size: 1, lash: 1, bite: 'fangs', food: 'salmon', likes: ['sweet', 'baking'], favourites: ['scones', 'pineapple_cake', 'pain_au_chocolat', 'kaya_toast'] },
  pickle: { name: 'Pickle', line: '#54403f', lid: '#9097a0', droop: 1, blush: 'rgba(255,140,140,', tail: [104, -52, 0], size: 1, lash: 1, bite: 'fangs', food: 'tuna', likes: ['rice', 'cheesy'], favourites: ['onigiri', 'macaroni_cheese', 'butter_chicken', 'lasagne'] },
  toast: { name: 'Toast', line: '#2d1712', lid: '#dcc4a0', blush: 'rgba(255,120,95,', tail: [104, -52, 0], size: 1, lash: 1, bite: 'fangs', food: 'mentaiko', likes: ['spicy', 'grilled'], favourites: ['mapo_tofu', 'hot_pot', 'elote', 'cabbage'] },
  boba: { name: 'Boba', line: '#2a1614', eyeLine: '#f0cfa2', lid: '#5a4640', blush: 'rgba(255,120,95,', tail: [96, -66, 0], size: 1.09, lash: 0, bite: 0, food: 'tuna', likes: ['noodles', 'big'], favourites: ['beef_noodle_soup', 'scallion_pancake', 'hamburger', 'poutine'] },
  pip: { name: 'Pip', line: '#4a2a1c', lid: '#80532f', blush: 'rgba(255,125,105,', tail: [96, -50, 0], size: .97, lash: 0, bite: 'teeth', food: 'salmon', likes: ['seafood', 'rice'], favourites: ['smorrebrod', 'pad_thai', 'chicken_rice', 'spring_rolls', 'roti_prata'] },
  bramble: { name: 'Bramble', line: '#4a2a1c', lid: '#dcbd93', blush: 'rgba(255,125,115,', tail: [92, -46, 0], size: .88, lash: 0, bite: 0, food: 'salmon', likes: ['dumplings', 'baking'], favourites: ['pierogi', 'soup_dumplings', 'ravioli', 'coco_bread'] },
  radish: { name: 'Radish', line: '#6a3a2c', lid: '#c08c5a', blush: 'rgba(255,125,135,', tail: [94, -50, 0], size: .97, lash: 1, bite: 'teeth', food: 'tuna', likes: ['vegetables', 'crunchy'], favourites: ['trofie_pesto', 'bibimbap', 'pan_con_tomate', 'koulouri'] },
  sesame: { name: 'Sesame', line: '#120d14', eyeLine: '#d9cfe6', lid: '#565062', blush: 'rgba(235,120,150,', tail: [102, -52, 0], size: 1, lash: 1, bite: 'fangs', food: 'salmon', likes: ['egg', 'fine'], favourites: ['afternoon_tea', 'tamagoyaki', 'ramen', 'teriyaki_chicken', 'spaghetti', 'pizza'] },
};

// MANNERS: what makes each friend that friend.
//   own    the gestures that they do in their own way (cheer, wave and so on): act('cheer') finds the right one by itself
//   trick  their very own performance, for when a child taps them
//   idle   small habits while they wait; behind: the ones that can be seen behind the worktop; every: seconds between them
//   breath, sway: how lively they are when they stand still; lid and brow: the resting face
const MANNERS = {
  rumi: { trick: 'proud', own: { nod: 'proud' }, idle: ['hatfix', 'nod'], behind: ['hatfix', 'nod', 'taste'], every: [6, 11], breath: 2.0, sway: .9 },
  plum: { trick: 'blowkiss', own: { cheer: 'twirl', wow: 'swoon' }, idle: ['daydream', 'blowkiss', 'twirl'], behind: ['daydream', 'swoon'], every: [5, 9], breath: 2.1, sway: 1.7 },
  pickle: { trick: 'doze', own: { cheer: 'stretch', wave: 'lazywave', clap: 'lazyclap' }, idle: ['doze', 'yawn', 'stretch'], behind: ['doze', 'yawn'], every: [5, 9], breath: 1.25, sway: .7, lid: .24 },
  toast: { trick: 'roar', own: { cheer: 'flex', nod: 'grin', shy: 'grin' }, idle: ['flex', 'grin', 'shadowbox'], behind: ['grin', 'flex'], every: [4, 8], breath: 2.7, sway: 1.3 },
  boba: { trick: 'bellylaugh', own: { cheer: 'bellylaugh', giggle: 'bellylaugh', tummy: 'drum' }, idle: ['drum', 'sniffair', 'bigwave'], behind: ['sniffair', 'grin'], every: [5, 9], breath: 1.6, sway: 1.2 },
  pip: { trick: 'juggle', own: { giggle: 'raspberry', cheer: 'boogie' }, idle: ['juggle', 'raspberry', 'boogie'], behind: ['raspberry', 'peekboth'], every: [3, 6], breath: 2.9, sway: 2 },
  bramble: { trick: 'curl', own: { cheer: 'tinyclap', wave: 'tinywave', wow: 'curl', point: 'tinypoint' }, idle: ['tinywave', 'shy', 'peekup'], behind: ['peekup', 'shy'], every: [5, 9], breath: 2.4, sway: .6, tilt: .05 },
  radish: { trick: 'binky', own: { cheer: 'binky', clap: 'thump' }, idle: ['thump', 'binky', 'earflick'], behind: ['earflick', 'peekboth', 'thump'], every: [3, 5.5], breath: 3.4, sway: 1.2 },
  sesame: { trick: 'hmph', own: { cheer: 'slowblink', wave: 'lazywave', clap: 'politeclap', giggle: 'hmph', nod: 'slowblink' }, idle: ['groom', 'hmph', 'slowblink'], behind: ['slowblink', 'hmph'], every: [5, 9], breath: 1.5, sway: .5, lid: .4 },
};
const EVERYONE = Object.keys(CAST), FRIENDS = EVERYONE.filter(i => i !== 'rumi');
const bump = (k, a, b, c, d) => k < a || k > d ? 0 : k < b ? .5 - Math.cos((k - a) / (b - a) * Math.PI) / 2 : k > c ? .5 + Math.cos((k - c) / (d - c) * Math.PI) / 2 : 1;   // rises from a to b, holds, falls from c to d

// Every gesture sets where the arms, head and face are heading at time t (k runs from 0 to 1).
const GESTURES = {
  wave: { d: 1.7, start: a => { a.mood = 'calm'; }, f: (a, t) => { a.armRTo = 2.42 + Math.sin(t * 13) * .3; a.mouthTo = .4; a.tiltTo = .07; } },
  cheer: { d: 1.5, start: a => { a.mood = 'happy'; a.hop(52); }, f: (a, t) => { a.armLTo = 2.36 + Math.sin(t * 12) * .2; a.armRTo = 2.36 - Math.sin(t * 12) * .2; a.mouthTo = .55; } },
  clap: { d: 1.6, start: a => { a.mood = 'happy'; }, f: (a, t) => { const k = Math.sin(t * 17); a.armLTo = a.armRTo = -.36 - .2 * k; a.mouthTo = .4; a.nodTo = k * 2; } },
  wow: { d: 1.5, start: a => { a.mood = 'wow'; a.hop(24); }, f: (a, t) => { a.armLTo = a.armRTo = -.62; a.mouthTo = .7; } },
  giggle: { d: 1.2, start: a => { a.mood = 'happy'; }, f: (a, t) => { a.armLTo = -.66; a.armRTo = .2; a.mouthTo = .4; a.nodTo = Math.sin(t * 25) * 6; a.tiltTo = Math.sin(t * 5) * .08; } },
  tummy: { d: 1.9, start: a => { a.mood = 'yum'; }, f: (a, t) => { a.armLTo = -.62 + Math.sin(t * 7) * .16; a.armRTo = -.62 - Math.sin(t * 7) * .16; a.tiltTo = Math.sin(t * 3.5) * .06; } },
  nod: { d: 1.1, start: a => { a.mood = 'happy'; }, f: (a, t) => { a.nodTo = Math.max(0, Math.sin(t * 13)) * 17; } },
  no: { d: 1.4, f: (a, t) => { a.lookToX = Math.sin(t * 9); a.tiltTo = Math.sin(t * 9) * .1; a.armRTo = 2.0 + Math.sin(t * 9) * .22; } },
  point: { d: 2, f: (a, t, k, dir) => { const v = 1.62 + Math.sin(t * 7) * .1; if (dir < 0) a.armLTo = v; else a.armRTo = v; a.lookToX = dir * .9; a.lookToY = .5; a.tiltTo = dir * .06; a.mouthTo = .25; } },
  sniff: { d: 1.7, start: a => { a.mood = 'yum'; }, f: (a, t) => { a.nodTo = -10 + Math.sin(t * 17) * 5; a.lookToY = .4; a.tiltTo = .03; } },
  lick: { d: 1.5, start: a => { a.mood = 'happy'; }, f: (a, t, k) => { a.tongue = Math.sin(k * Math.PI); a.nodTo = Math.sin(t * 8) * 3; } },
  yawn: { d: 2.3, f: (a, t, k) => { const v = Math.sin(k * Math.PI); a.mood = v > .35 ? 'sleep' : 'calm'; a.mouthTo = v * 1.05; a.nodTo = -v * 13; a.armRTo = .14 + v * 2.2; a.tiltTo = -v * .08; } },
  peek: { d: 2.2, f: (a, t, k, dir) => { const v = Math.sin(k * Math.PI); a.tiltTo = dir * v * .24; a.lookToX = dir; a.lookToY = .8; a.nodTo = v * 8; } },
  shy: { d: 1.6, start: a => { a.mood = 'happy'; }, f: (a, t) => { a.armLTo = -.9; a.armRTo = -.9; a.tiltTo = .1; } },
  fan: { d: 2.4, start: a => { a.mood = 'hot'; }, f: (a, t) => { a.armLTo = 2.2 + Math.sin(t * 22) * .32; a.armRTo = 2.2 - Math.sin(t * 22) * .32; a.mouthTo = .5 + Math.sin(t * 15) * .3; a.nodTo = Math.sin(t * 15) * 3; } },
  oops: { d: 1.6, start: a => { a.mood = 'oops'; a.hop(20); }, f: (a, t) => { a.armLTo = a.armRTo = -.62; a.tiltTo = Math.sin(t * 10) * .05; a.mouthTo = 0; } },
  eat: { d: 1.2, f: () => {} },

  // ---- Rumi: warm, careful and proud of every young cook
  proud: { d: 1.8, start: a => { a.mood = 'happy'; }, f: (a, t) => { a.armLTo = -.5; a.armRTo = -.5; a.nodTo = Math.max(0, Math.sin(t * 9)) * 13 - 4; a.chest = Math.sin(clamp(t / 1.8, 0, 1) * Math.PI); } },
  hatfix: { d: 1.9, f: (a, t, k) => { const v = bump(k, 0, .22, .75, 1); a.armRTo = .14 + v * 2.55; a.lookToY = -v; a.tiltTo = -v * .07; a.hatTo = k > .3 && k < .7 ? Math.sin(t * 14) * .09 : 0; } },
  taste: { d: 1.8, start: a => { a.mood = 'yum'; }, f: (a, t, k) => { a.tongue = bump(k, .2, .35, .6, .8); a.tiltTo = Math.sin(t * 4) * .07; a.nodTo = k > .6 ? Math.sin(t * 13) * 9 : 0; } },
  // ---- Plum: dreamy and loving
  twirl: { d: 1.7, start: a => { a.mood = 'happy'; a.hop(40); }, f: (a, t, k) => { a.spin = bump(k, 0, .12, .7, .9) ? (k - .05) / .8 * TAU * 2 : 0; a.armLTo = a.armRTo = 1.35; a.mouthTo = .35; } },
  blowkiss: { d: 1.9, start: a => { a.mood = 'yum'; }, f: (a, t, k) => { a.armLTo = k < .45 ? -2.5 : 1.5; a.tiltTo = .1; if (k > .45 && !a.sent) { a.sent = true; a.heart = 0.001; } } , end: a => { a.sent = false; } },
  daydream: { d: 3.2, start: a => { a.mood = 'yum'; }, f: (a, t) => { a.tiltTo = Math.sin(t * 2.1) * .16; a.nodTo = -5; a.armLTo = a.armRTo = -.75; } },
  swoon: { d: 1.8, start: a => { a.mood = 'star'; a.hop(20); }, f: (a, t) => { a.armLTo = a.armRTo = -.85; a.tiltTo = Math.sin(t * 5) * .12; a.mouthTo = .5; } },
  // ---- Pickle: always nearly asleep
  doze: { d: 4.2, f: (a, t, k) => { const v = bump(k, 0, .35, .78, .8); a.mood = k > .82 ? 'wow' : k > .3 ? 'sleep' : 'calm'; a.lidTo = Math.min(1, k * 3.4); a.nodTo = v * 24; a.tiltTo = v * .17; a.bubble = k > .32 && k < .8 ? (k - .32) / .48 * (.8 + .2 * Math.sin(t * 5)) : 0; if (k > .82 && !a.sent) { a.sent = true; a.hop(26); } }, end: a => { a.sent = false; a.bubble = 0; } },
  stretch: { d: 2.4, f: (a, t, k) => { const v = bump(k, 0, .35, .6, 1); a.mood = v > .4 ? 'happy' : 'calm'; a.armLTo = a.armRTo = .14 + v * 2.5; a.nodTo = -v * 12; a.tall = v * .055; a.mouthTo = v * .5; } },
  lazywave: { d: 2.1, start: a => { a.mood = 'calm'; }, f: (a, t) => { a.armRTo = 2.05 + Math.sin(t * 6) * .2; a.lidTo = .5; a.tiltTo = .06; } },
  lazyclap: { d: 1.9, start: a => { a.mood = 'yum'; }, f: (a, t) => { const k = Math.sin(t * 8); a.armLTo = a.armRTo = -.4 - .18 * k; } },
  // ---- Toast: a little daredevil
  flex: { d: 1.8, start: a => { a.mood = 'grit'; a.hop(34); }, f: (a, t) => { const p = Math.sin(t * 10) * .12; a.armLTo = 1.95 + p; a.armRTo = 1.95 - p; a.mouthTo = .4; a.chest = .7; } },
  grin: { d: 1.5, start: a => { a.mood = 'grit'; }, f: (a, t) => { a.nodTo = Math.max(0, Math.sin(t * 9)) * 8; a.tiltTo = .06; a.mouthTo = .3; } },
  shadowbox: { d: 2, start: a => { a.mood = 'grit'; }, f: (a, t) => { const k = Math.sin(t * 13); a.armLTo = -.7 - k * .55; a.armRTo = -.7 + k * .55; a.lean = k * .035; a.nodTo = Math.abs(k) * 5; } },
  roar: { d: 1.8, f: (a, t, k) => { const v = bump(k, .24, .36, .8, 1); a.mood = 'grit'; a.nodTo = k < .24 ? -14 : v * 10; a.mouthTo = v * 1.15; a.armLTo = a.armRTo = .3 + v * 1.7 + (v > .5 ? Math.sin(t * 30) * .06 : 0); a.tall = v * .05; a.tiltTo = v > .5 ? Math.sin(t * 34) * .022 : 0; } },
  // ---- Boba: big heart, big tummy, big laugh
  bellylaugh: { d: 1.9, start: a => { a.mood = 'happy'; }, f: (a, t) => { const k = Math.sin(t * 16); a.armLTo = a.armRTo = -.6 + k * .07; a.nodTo = -8 + k * 7; a.mouthTo = .85 + k * .1; a.jelly = k * .035; a.tiltTo = Math.sin(t * 4) * .05; } },
  drum: { d: 2.1, start: a => { a.mood = 'yum'; }, f: (a, t) => { const k = Math.sin(t * 15); a.armLTo = -.52 + k * .24; a.armRTo = -.52 - k * .24; a.jelly = Math.abs(k) * .022; a.tiltTo = Math.sin(t * 7.5) * .07; } },
  sniffair: { d: 2.4, start: a => { a.mood = 'yum'; }, f: (a, t, k) => { a.nodTo = -14 + Math.sin(t * 16) * 5; a.tiltTo = Math.sin(t * 2.2) * .15; a.tongue = bump(k, .55, .7, .85, 1); } },
  bigwave: { d: 1.8, start: a => { a.mood = 'happy'; }, f: (a, t) => { const k = Math.sin(t * 9); a.armLTo = 2.2 + k * .4; a.armRTo = 2.2 - k * .4; a.mouthTo = .5; a.lean = k * .03; } },
  // ---- Pip: the joker who can't keep still
  juggle: { d: 3.4, f: (a, t, k) => { a.mood = k > .86 ? 'happy' : 'calm'; a.stones = bump(k, 0, .1, .86, .94); a.stoneT = t; const q = Math.sin(t * 9); a.armLTo = 1.62 + q * .2; a.armRTo = 1.62 - q * .2; a.lookToY = -.7; a.lookToX = Math.sin(t * 4.5) * .8; a.nodTo = -8; a.tongue = .6; if (k > .86) { a.armLTo = a.armRTo = 1.9; a.tongue = 0; a.mouthTo = .6; } }, end: a => { a.stones = 0; } },
  raspberry: { d: 1.5, start: a => { a.mood = 'wink'; }, f: (a, t) => { a.tongue = .85 + Math.sin(t * 34) * .25; a.tiltTo = .13; a.armLTo = 2.5 + Math.sin(t * 16) * .15; a.nodTo = Math.sin(t * 34) * 1.6; } },
  boogie: { d: 2.2, start: a => { a.mood = 'happy'; }, f: (a, t) => { const k = Math.sin(t * 8.5); a.lean = k * .07; a.armLTo = 1.1 + k * .9; a.armRTo = 1.1 - k * .9; a.tiltTo = -k * .1; a.jelly = Math.abs(k) * .03; a.mouthTo = .45; } },
  // ---- Bramble: shy, and brave in small steps
  curl: { d: 3.4, f: (a, t, k) => { a.curl = bump(k, .04, .14, .66, .82); a.mood = k < .1 ? 'wow' : 'calm'; a.roll = a.curl > .9 && k < .34 ? Math.sin(t * 16) * .07 : 0; a.peep = k > .36; if (k > .8) { a.mood = 'happy'; a.armLTo = a.armRTo = -.85; a.tiltTo = .1; } }, end: a => { a.curl = 0; a.roll = 0; a.peep = false; } },
  tinyclap: { d: 1.8, start: a => { a.mood = 'happy'; }, f: (a, t) => { const k = Math.sin(t * 20); a.armLTo = a.armRTo = -.62 - .12 * k; a.tiltTo = .08; a.nodTo = 4; } },
  tinywave: { d: 1.9, start: a => { a.mood = 'calm'; }, f: (a, t) => { a.armRTo = 1.35 + Math.sin(t * 15) * .16; a.armLTo = -.8; a.nodTo = 9; a.tiltTo = .11; a.lookToY = -.5; a.browTo = -.5; } },
  tinypoint: { d: 2, f: (a, t, k, dir) => { const v = 1.25 + Math.sin(t * 6) * .07; if (dir < 0) a.armLTo = v; else a.armRTo = v; a.lookToX = dir * .9; a.lookToY = .4; a.tiltTo = dir * .08; a.browTo = -.4; } },
  peekup: { d: 2.4, f: (a, t, k) => { a.nodTo = 16 * (1 - k); a.lookToY = -.9; a.lookToX = Math.sin(t * 2.4) * .7; a.browTo = -.6; a.armLTo = a.armRTo = -.7; } },
  // ---- Radish: always in a hurry
  binky: { d: 1.5, start: a => { a.mood = 'happy'; a.hop(118); a.earV = -9; }, f: (a, t, k) => { a.lean = k < .45 ? Math.sin(k / .45 * Math.PI) * .3 * (a.binkyDir || 1) : 0; a.armLTo = a.armRTo = k < .45 ? 2.1 : .5; a.mouthTo = .5; if (k > .5 && !a.sent) { a.sent = true; a.hop(56); a.earV = -6; } }, end: a => { a.sent = false; a.binkyDir = -(a.binkyDir || 1); } },
  thump: { d: 1.4, start: a => { a.mood = 'calm'; }, f: (a, t) => { const k = Math.max(0, Math.sin(t * 20)); a.nodTo = k * 7; a.jelly = k * .03; a.armLTo = a.armRTo = -.45; a.browTo = .35; } },
  earflick: { d: 1.4, start: a => { a.earV = 11; }, f: (a, t, k) => { if (k > .45 && !a.sent) { a.sent = true; a.earV = -10; } a.lookToX = Math.sin(t * 6); a.tiltTo = Math.sin(t * 6) * .07; }, end: a => { a.sent = false; } },
  peekboth: { d: 1.8, f: (a, t, k) => { const d = k < .5 ? -1 : 1; a.lookToX = d; a.tiltTo = d * .15; a.nodTo = -4; } },
  // ---- Sesame: hard to impress, soft inside
  hmph: { d: 2.7, f: (a, t, k) => { const v = bump(k, 0, .16, .82, 1); a.tiltTo = -v * .13; a.nodTo = -v * 13; a.mood = k > .52 ? 'peep' : 'sniffy'; a.lookToX = k > .52 ? 1 : -.4; a.armLTo = a.armRTo = .14 - v * .72; } },
  slowblink: { d: 2.2, f: (a, t, k) => { a.lidTo = .4 + bump(k, .1, .4, .6, .9) * .6; a.mood = a.lidTo > .85 ? 'yum' : 'calm'; a.nodTo = bump(k, .2, .4, .6, .9) * 9; a.smirk = 1; } },
  groom: { d: 2.8, start: a => { a.mood = 'yum'; }, f: (a, t) => { a.armLTo = -2.3 + Math.sin(t * 9) * .1; a.tongue = Math.max(0, Math.sin(t * 9)); a.tiltTo = -.12; a.nodTo = Math.sin(t * 9) * 4; } },
  politeclap: { d: 1.8, start: a => { a.mood = 'calm'; }, f: (a, t) => { const k = Math.sin(t * 9); a.armLTo = a.armRTo = -.42 - .1 * k; a.lidTo = .55; a.smirk = 1; } },
};
// how wide a friend is in the middle of a spin: never as thin as paper
const turned = a => { const c = Math.cos(a); return Math.sign(c || 1) * (.36 + .64 * Math.abs(c)); };
const FACE_BOX = [-178, -92, 178, 134];      // cheeks, eyes with their brows, and mouth all lie in here
class Actor {
  constructor(id, x = 0, y = 0, s = .5) {
    Object.assign(this, {
      id, x, y, s, mood: 'calm', t: Math.random() * 9, flip: false, alpha: 1, seated: false,
      mouth: 0, mouthTo: 0, lookX: 0, lookY: 0, lookToX: 0, lookToY: 0, tilt: 0, tiltTo: 0,
      armL: .14, armR: .14, armLTo: .14, armRTo: .14, heat: 0, heatTo: 0, chew: 0, hopT: 0, hopH: 0,
      squash: 0, squashV: 0, nod: 0, nodTo: 0, gest: null, rest: null, voiceT: 0, tongue: 0, puffed: 0, busy: false, blinkT: 1 + Math.random() * 3, blink: 0, waveT: 0,
      // what the paws hold: hold paints it, holdW is half as wide as it is, and a full bowl (heavy) keeps both paws. up: 0 at the tummy, 1 at the mouth. gripL and gripR: 1 when that paw is at the food
      hold: null, holdS: 1, holdW: 62, heavy: false, up: 0, gripL: 0, gripR: 0, onL: false, onR: false, wayL: 0, wayR: 0, front: 0,
      // what the personalities add
      lid: 0, lidTo: null, brow: 0, browTo: 0, spin: 0, lean: 0, tall: 0, chest: 0, jelly: 0, curl: 0, roll: 0, peep: false, bubble: 0, stones: 0, stoneT: 0, heart: 0, hat: 0, hatTo: 0, smirk: 0, ear: 0, earV: 0, idleT: 2 + Math.random() * 5, idles: true,
    });
    this.lid = (MANNERS[id] || {}).lid || 0;
  }
  get k() { return this.s * (CAST[this.id].size || 1); }                 // the size on the stage: a bear is bigger than a hedgehog
  get feels() { return Nap.k > .4 ? 'sleep' : this.mood; }               // when the game takes a nap, everybody closes their eyes
  pose(p) { return Object.assign(this, p); }
  // a gesture is a short performance; afterwards the friend goes back to resting
  act(name, o = {}) {
    const w = MANNERS[this.id] || {}; if (name === 'trick') name = w.trick || 'giggle'; else if (!o.plain && w.own && w.own[name]) name = w.own[name];      // everyone cheers and waves in their own way
    const q = GESTURES[name]; if (!q) return this; this.settle(); this.gest = { name, q, t: 0, d: o.sec || q.d, dir: o.dir || 1, o }; if (q.start) q.start(this, o); return this;
  }
  settle() { const r = this.rest || { armL: .14, armR: .14, mood: 'calm' }; if (this.gest) { const q = this.gest.q; this.gest = null; if (q.end) q.end(this); } Object.assign(this, { lidTo: null, browTo: 0, spin: 0, lean: 0, tall: 0, chest: 0, jelly: 0, hatTo: 0, smirk: 0 }); Object.assign(this, { armLTo: r.armL, armRTo: r.armR, mood: r.mood, mouthTo: r.mouth || 0, nodTo: 0, tiltTo: r.tilt || (MANNERS[this.id] || {}).tilt || 0, lookToX: r.lookX || 0, lookToY: r.lookY || 0, tongue: 0 }); return this; }
  setRest(r) { this.rest = Object.assign({ armL: .14, armR: .14, mood: 'calm' }, r); return this.gest ? this : this.settle(); }
  look(x, y) { const h = this.headAt(); this.lookToX = clamp((x - h.x) / 260, -1, 1); this.lookToY = clamp((y - h.y) / 260, -1, 1); return this; }
  far(x, y, more = 0) { const dx = Math.abs(x - this.x) / (175 * this.k + 34 + more), dy = Math.abs(y - (this.y - 330 * this.k)) / (350 * this.k + 34 + more); return Math.max(dx, dy) <= 1 ? Math.hypot(dx, dy) : Infinity; }
  mid() { return { x: this.x, y: this.y - 400 * this.k }; }
  wobble() { return this.hop(26); }
  // is this paw (-1 left, 1 right) already in the picture somewhere else, at a tool or at the front? Then it is not drawn here as well: a friend has two front legs
  away(m) { return this.hidePaw === m || this.hidePaw === 2 || this.front > 1 || (this.front === 1 && m === (this.x > 400 ? -1 : 1)); }
  hop(h = 60) { if (!(this.hopT > 0)) { this.hopT = 1; this.hopH = h * CALM.hop; } return this; }      // the next hop begins when this one is over
  // how high in the air. Only a small hop while the paws are at work
  hopUp() { return this.hopT > 0 ? Math.sin((1 - this.hopT) * Math.PI) * this.hopH * (this.front || this.hidePaw ? .35 : 1) : 0; }
  wave(sec = 1.4) { this.waveT = sec; return this; }
  // where the mouth is on the stage, for food and for little puffs of fire
  mouthAt() { return { x: this.x, y: this.y + (-436 + 60) * this.k }; }
  headAt() { return { x: this.x, y: this.y - 470 * this.k }; }
  hit(x, y) { return Math.abs(x - this.x) < 190 * this.k && y < this.y + 20 && y > this.y - 690 * this.k; }

  update(dt) {
    this.t += dt; if (this.tick) this.tick(dt);
    if (this.gest) { const e = this.gest; e.t += dt * CALM.move; if (e.t >= e.d) this.settle(); else e.q.f(this, e.t, e.t / e.d, e.dir); }
    const w = MANNERS[this.id] || {};
    if (this.scene && this.idles && w.idle && !this.gest && !this.busy && !this.hold && !this.waveT && this.mood === 'calm') {                               // a small habit while waiting
      this.idleT -= dt; if (this.idleT <= 0) { this.idleT = lerp(w.every[0], w.every[1], Math.random()) * CALM.habit; const keep = [this.lookToX, this.lookToY], list = this.counter ? w.behind : w.idle; let n = list[Math.random() * list.length | 0]; if (n === this.lastIdle) n = list[Math.random() * list.length | 0]; this.lastIdle = n; this.act(n, { plain: true }); if (!this.gest.q.look) [this.lookToX, this.lookToY] = keep; }
    }
    if (this.heart > 0) { this.heart += dt / 1.3; if (this.heart >= 1) this.heart = 0; }
    this.earV += (-this.ear * 120 - this.earV * 7 + (this.hopT > 0 ? -14 : 0)) * dt * (this.id === 'radish' ? 1 : 0); this.ear = clamp(this.ear + this.earV * dt, -.7, .7);
    { const q = 1 - Math.exp(-dt * 10); this.lid = lerp(this.lid, this.lidTo ?? (w.lid || 0), q); this.brow = lerp(this.brow, this.mood === 'grit' ? 1 : this.browTo, q); this.hat = lerp(this.hat, this.hatTo, q); }
    if (this.voiceT > 0) { this.voiceT -= dt; this.mouth = Math.max(this.mouth, .35 + .2 * Math.sin(this.t * 15)); }
    // Paws at the food. A gesture never brings more paws: for a wave one of the two lets go until the gesture is over, and the other one keeps the food.
    // It swings out and back past the cheek, not across the chest: an angle and the same angle plus a full turn look alike.
    const e = this.gest; if (e && this.hold && !this.heavy && !e.paw) e.paw = this.armRTo > 1 ? 1 : this.armLTo > 1 ? -1 : 0;
    for (const [n, m] of [['L', -1], ['R', 1]]) { const on = !!this.hold && !(e && e.paw === m), arm = 'arm' + n; if (on === this['on' + n]) continue; this['on' + n] = on; this['way' + n] = on || !this.hold ? 0 : TAU; if (on && this[arm] > .6) this[arm] -= TAU; else if (!on && this.hold && this[arm] < -.5) this[arm] += TAU; }
    const k = 1 - Math.exp(-dt * 11);
    for (const n of ['mouth', 'lookX', 'lookY', 'tilt', 'armL', 'armR', 'heat', 'nod']) {
      const to = this[n === 'lookX' ? 'lookToX' : n === 'lookY' ? 'lookToY' : n + 'To'];
      this[n] = lerp(this[n], to, n === 'heat' ? 1 - Math.exp(-dt * 2.5) : k);
    }
    this.gripL = lerp(this.gripL, this.onL ? 1 : 0, k); this.gripR = lerp(this.gripR, this.onR ? 1 : 0, k); this.up = lerp(this.up, this.hold && this.rest ? clamp((-this.rest.armL - 1.2) / 1.1, 0, 1) : 0, k);
    if (this.chew > 0) this.chew = Math.max(0, this.chew - dt);
    if (this.waveT > 0) this.waveT = Math.max(0, this.waveT - dt);
    if (this.hopT > 0) { this.hopT = Math.max(0, this.hopT - dt * CALM.land); if (!this.hopT) this.squashV = -2; }
    this.squashV += (-this.squash * 210 - this.squashV * 13) * dt; this.squash = clamp(this.squash + this.squashV * dt, -.25, .25);
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 2.2 + Math.random() * 3.4;
    this.blink = this.blinkT < .16 ? Math.sin(this.blinkT / .16 * Math.PI) : 0;
  }

  // an arm hangs from the shoulder at (98, -270); one that holds food starts lower, at the elbow
  arm(g, side, a, len = .98, x = 98, y = -270) {
    const im = ART[this.id + '_arm']; Shade.arm(g, this.id, side, a, .98, len, x, y);
    g.save(); g.translate(side * x, y); if (side > 0) g.scale(-1, 1); g.rotate(a); im.draw(g, 0, 0, .98, len); g.restore();
  }
  // both paws at the food: the elbow is at the side of the body and the arm ends exactly where the paw holds the food, so that a friend never has more than two front legs
  holding(g, aL, aR) {
    const u = this.up, y = lerp(-262, -352, u), LONG = 156, W = this.holdW, paws = [];
    for (const m of [-1, 1]) {
      const q = m < 0 ? this.gripL : this.gripR, free = m < 0 ? aL : aR, way = m < 0 ? this.wayL : this.wayR, ex = Math.max(lerp(126, 114, u), W + 40), ey = lerp(-176, -214, u), dx = W - ex, dy = y + 26 - ey;
      const a = lerp(free, Math.atan2(dx, dy) + way, q), len = lerp(.98, Math.hypot(dx, dy) / LONG, q), x = lerp(98, ex, q), h = lerp(-270, ey, q); this.arm(g, m, a, len, x, h); if (q > .5) paws.push([m, x + Math.sin(a) * LONG * len, h + Math.cos(a) * LONG * len, Math.min(1, (q - .5) * 4)]);
    }
    for (const [m, x, h, o] of paws) { g.save(); g.globalAlpha *= o; g.translate(m * x, h); g.rotate(m * -.5); ART[this.id + '_paw'].draw(g, 0, 0, .5); g.restore(); }
  }

  draw(g) {
    const c = CAST[this.id], hop = this.hopUp();
    if (['head', 'body', 'arm', 'paw', 'tail', 'eye'].some(n => !ART[this.id + '_' + n])) return;                                          // still loading
    const w = MANNERS[this.id] || {}, br = Math.sin(this.t * (w.breath || 2.1) * CALM.breath) * .011 - this.jelly, sq = this.squash - this.tall, k = this.k;
    let aL = this.away(-1) ? .14 : this.armL, aR = this.away(1) ? .14 : this.waveT > 0 ? 2.45 + Math.sin(this.t * 13) * .28 : this.armR;      // the arm that holds a tool is drawn by the kitchen
    g.save(); g.globalAlpha *= this.alpha; g.translate(this.x, this.y); g.scale(this.flip ? -k : k, k);
    if (!Shade.actor(g, this, hop) && !this.noShadow) { g.fillStyle = 'rgba(60,34,16,.2)'; g.beginPath(); g.ellipse(0, -4, 176 - hop * .5, 24, 0, 0, TAU); g.fill(); }
    const duck = this.counter ? this.curl : 0, ball = this.counter ? 0 : this.curl;                                                        // Bramble curls up, or ducks behind the worktop
    g.translate(0, -hop + duck * 168); g.rotate(this.lean + Math.sin(this.t * .9) * .008 * (w.sway || 1)); g.scale((1 - sq * .6) * (this.spin ? turned(this.spin) : 1), 1 + sq);
    if (ball > .5 && ART[this.id + '_ball']) { const u = clamp((ball - .5) * 2, 0, 1); g.rotate(this.roll); ART[this.id + (this.peep ? '_peep' : '_ball')].draw(g, 0, 0, 1.3 + (1 - u) * .12, 1.3 - (1 - u) * .1); g.restore(); return; }
    if (ball) g.scale(1 + ball * .16, 1 - ball * .62);
    if (this.extra) this.extra.back(g, this);      // clothes, mud and soap: js/care.js
    // tail
    if (!this.noTail) { g.save(); g.translate(c.tail[0], c.tail[1]); g.rotate(c.tail[2] + Math.sin(this.t * 1.7) * .09 * (w.sway || 1)); ART[this.id + '_tail'].draw(g, 0, 0, .92); g.restore(); }
    g.save(); g.scale(1 - br + this.chest * .03, 1 + br); ART[this.id + '_body'].draw(g, 0, 0); g.restore(); if (this.extra) this.extra.body(g, this);
    if (this.hold || Math.max(this.gripL, this.gripR) > .02) {
      this.head(g, c, br); if (this.hold) { g.save(); g.translate(0, lerp(-262, -352, this.up)); g.scale(this.holdS, this.holdS); this.hold(g); g.restore(); } this.holding(g, aL, aR);
    } else {
      const front = [aL < -1.2, aR < -1.2];
      if (!front[0]) this.arm(g, -1, aL + Math.sin(this.t * 2.1) * .02);
      if (!front[1]) this.arm(g, 1, aR + Math.sin(this.t * 2.1 + 1) * .02);
      this.head(g, c, br);
      if (front[0]) this.arm(g, -1, aL);
      if (front[1]) this.arm(g, 1, aR);
    }
    this.extras(g);
    g.restore();
  }

  // things that belong to one friend: Pip's pebbles and Plum's flying kiss
  extras(g) {
    if (this.stones > .02) for (let i = 0; i < 3; i++) { const p = (this.stoneT * .95 + i / 3) % 1, x = lerp(-205, 205, p), up = Math.sin(p * Math.PI) ** .6, y = -300 - up * 400; g.save(); g.globalAlpha *= this.stones; g.translate(x, y); g.rotate(this.stoneT * 5 + i * 2); const q = g.createRadialGradient(-7, -8, 2, 0, 0, 27), c = [['#f3f1ec', '#a9a59d'], ['#d9e4ea', '#7f96a4'], ['#f0d9c2', '#b08868']][i]; q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 25, 20, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,60,45,.35)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-8, -8, 7, 4, -.5, 0, TAU); g.fill(); g.restore(); }
    if (this.heart > 0 && ART.fx_heart) { const h = this.heart; g.save(); g.globalAlpha *= Math.min(1, (1 - h) * 3); ART.fx_heart.draw(g, -120 - h * 130 + Math.sin(h * 11) * 18, -350 - h * 260, .5 + h * .9); g.restore(); }
  }

  head(g, c, br) {
    const ch = this.chew > 0 ? Math.sin(this.t * 14) : 0, hot = this.heat;
    g.save(); g.translate(0, -436 - br * 330 + ch * 2.5 + this.nod); g.rotate(this.tilt + Math.sin(this.t * 1.3) * .014 + (hot > .3 ? Math.sin(this.t * 14) * .008 * hot : 0)); g.scale(1 + ch * .012, 1 - ch * .012);
    const ear = ART[this.id + '_ear']; if (ear) for (const m of [-1, 1]) { g.save(); g.translate(m * 62, -128); g.scale(m, 1); g.rotate((m < 0 ? .1 : .34) + this.ear * (m < 0 ? 1 : .8) + Math.sin(this.t * 2.3 + m) * .02); ear.draw(g, 0, 0, .96, m < 0 ? .98 : .94); g.restore(); }
    ART[this.id + '_head'].draw(g, 0, 0); if (!this.still(g, c, ch)) this.face(g, c, ch); if (this.extra) this.extra.head(g, this);
    if (this.id === 'rumi') { g.save(); g.translate(4, -138); g.rotate(-.05 + this.hat); ART.hat.draw(g, 0, 0, 1.02); g.restore(); }
    g.restore();
  }

  // cheeks, eyes and mouth
  face(g, c, ch) {
    const hot = this.heat;      // rosy cheeks, rosier when something is spicy
    for (const m of [-1, 1]) {
      const q = g.createRadialGradient(m * 116, 34, 2, m * 116, 34, 40 + hot * 16);
      q.addColorStop(0, c.blush + (.42 + hot * .45) + ')'); q.addColorStop(1, c.blush + '0)'); g.fillStyle = q; g.beginPath(); g.ellipse(m * 116, 34, 42 + hot * 16, 32 + hot * 12, 0, 0, TAU); g.fill();
    }
    this.eyes(g, c); this.lips(g, c, ch);
  }
  // Most of the time a face keeps still: the friend breathes, but does not blink, chew or look about. Then it is painted once, a little finer than the screen shows it, and that small picture is copied until something in the face moves.
  still(g, c, ch) {
    const M = this.feels, f = this.kept || (this.kept = { key: '', n: 0, made: '' }); if (this.blink || ch || M === 'star' || M === 'sleep' || this.tongue > .02 || this.bubble > .02) { f.key = ''; return false; }
    const key = [M, this.brow, this.lid, this.lookX, this.lookY, this.mouth, this.heat].map(v => typeof v === 'number' ? v.toFixed(2) : v).join() + (this.smirk || 0); if (key !== f.key) { f.key = key; f.n = 0; }
    if (++f.n < 4 && f.made !== key) return false;
    f.made = key; sprite(g, f, key, this.k * View.S * View.dpr, FACE_BOX, p => this.face(p, c, 0)); return true;
  }

  eyes(g, c) {
    const M = this.feels, all = M === 'happy' || M === 'yum' || M === 'hot' ? 1 : M === 'sleep' || M === 'sniffy' ? -1 : 0, ink = c.eyeLine || c.line, id = this.id;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const m of [-1, 1]) {
      const shut = (M === 'wink' && m < 0) ? 1 : M === 'peep' && m < 0 ? -1 : all;
      g.save(); g.translate(m * 73, -17);
      if (M === 'oops') { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-m * 18, -62); g.quadraticCurveTo(m * 6, -62, m * 26, -47); g.stroke(); }      // worried eyebrows
      else if (Math.abs(this.brow) > .08) { const b = this.brow, y = -50 + Math.max(0, b) * 5; g.save(); g.globalAlpha *= Math.min(1, Math.abs(b) * 1.8); g.strokeStyle = ink; g.lineWidth = 8.5; g.beginPath(); g.moveTo(-m * 24, y + b * 12); g.quadraticCurveTo(0, y - 6 - Math.abs(b) * 2, m * 26, y - b * 7); g.stroke(); g.restore(); }      // determined or shy
      if (shut) { g.strokeStyle = ink; g.lineWidth = 8.5; g.beginPath(); if (shut > 0) { g.moveTo(-26, 10); g.quadraticCurveTo(0, -30, 26, 10); } else { g.moveTo(-26, -2); g.quadraticCurveTo(0, 22, 26, -2); } g.stroke(); g.restore(); continue; }
      const open = 1 - this.blink * .94, big = M === 'wow' || M === 'oops' || M === 'star' ? 1.12 : 1, lid = M === 'wow' || M === 'oops' || M === 'star' ? 0 : this.lid;
      if (open < .3 || lid > .74) { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(0, 12, 28, 0); g.stroke(); }
      else {
        const ex = this.lookX * 5, ey = this.lookY * 4, rx = 32 * big, ry = 31 * big * open;
        g.save(); g.scale(big, big * open); ART[id + '_eye'].draw(g, ex, ey); g.restore();
        if (M === 'star') { g.fillStyle = '#fff6c4'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(this.t * 4) * .15, r = i % 2 ? 8 : 19; g.lineTo(Math.cos(a) * r, 1 + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#ffc94a'; g.lineWidth = 3; g.stroke(); }
        if (lid > .04) {                                                                                                                              // a heavy eyelid
          const y = ey - ry - 2 + lid * 2 * ry, dr = c.droop ? 7 : -2, mid = c.droop ? -7 : 7; g.save();      // sleepy lids droop at the outside, proud ones are straight
           g.beginPath(); g.ellipse(ex, ey, rx + 2.5, ry + 2.5, 0, 0, TAU); g.clip(); const q = g.createLinearGradient(0, ey - ry, 0, y + 6); q.addColorStop(0, c.lid); q.addColorStop(1, c.lid); g.fillStyle = q; g.beginPath(); g.moveTo(ex - 40, ey - ry - 8); g.lineTo(ex + 40, ey - ry - 8); g.lineTo(ex + 40, y + m * dr); g.quadraticCurveTo(ex, y + mid, ex - 40, y - m * dr); g.closePath(); g.fill(); g.fillStyle = 'rgba(20,8,4,.12)'; g.fill(); g.restore();
          const w = rx * Math.sqrt(Math.max(.05, 1 - ((y - ey) / ry) ** 2)) + 3; g.strokeStyle = ink; g.lineWidth = 6.5; g.beginPath(); g.moveTo(ex - w, y - m * dr * .8); g.quadraticCurveTo(ex, y + mid * .85, ex + w, y + m * dr * .8); g.stroke(); if (c.lash) { g.lineWidth = 5; g.beginPath(); g.moveTo(ex + m * w, y + dr * .8); g.lineTo(ex + m * (w + 12), y + dr * .8 - 6); g.stroke(); }
        } else {
          g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
          if (c.lash) { g.lineWidth = 5; g.beginPath(); g.moveTo(m * 29 + ex, -13 * open); g.quadraticCurveTo(m * 38, -18 * open, m * 43, -26 * open); g.stroke(); }
        }
      }
      g.restore();
    }
  }

  lips(g, c, ch) {
    const M = this.feels; let o = Nap.k > .4 ? 0 : this.mouth; if (this.chew > 0) o = Math.max(0, ch) * .16; if (M === 'wow' || M === 'star') o = Math.max(o, .5); if (M === 'sleep') o = Math.max(o, .1 + Math.sin(this.t * 1.6) * .06);
    const wide = M === 'happy' || M === 'hot' || M === 'yum' || M === 'grit' || M === 'star' ? 1.18 : 1, y = 62;
    g.save(); g.translate(0, y); g.scale(wide, 1);
    if (M === 'oops') { g.strokeStyle = c.line; g.lineWidth = 5.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-23, 8); g.quadraticCurveTo(-16, -3, -8, 5); g.quadraticCurveTo(0, 13, 8, 5); g.quadraticCurveTo(16, -3, 23, 8); g.stroke(); g.restore(); return; }          // a wobbly mouth: oops!
    if (M === 'sniffy') { g.strokeStyle = c.line; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-19, 9); g.quadraticCurveTo(-10, 1, 0, 2); g.quadraticCurveTo(10, 1, 19, 9); g.moveTo(0, 2); g.lineTo(0, -5); g.stroke(); g.restore(); return; }              // hmph!
    if (o > .03) {
      const d = 8 + o * 42, w = 15 + o * 9; g.beginPath(); g.moveTo(-w, 1); g.quadraticCurveTo(-w * 1.02, d, 0, d); g.quadraticCurveTo(w * 1.02, d, w, 1); g.quadraticCurveTo(w * .5, 5, 0, -2); g.quadraticCurveTo(-w * .5, 5, -w, 1); g.closePath();
      g.save(); g.fillStyle = '#6d1f22'; g.fill(); g.clip(); g.fillStyle = '#f08c8c'; g.beginPath(); g.ellipse(0, d + 2, w * .78, d * .5, 0, 0, TAU); g.fill();
      g.fillStyle = '#fffdf6'; if (c.bite === 'fangs' && o > .35) for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * 13, 0); g.lineTo(m * 10, 11); g.lineTo(m * 6.5, 1); g.fill(); } if (c.bite === 'teeth' && o > .2) { g.beginPath(); g.roundRect(-7.5, -3, 15, 12, 3); g.fill(); g.strokeStyle = 'rgba(120,80,60,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 9); g.stroke(); }
      g.restore();
    }
    if (this.tongue > .02) { const q = this.tongue, sx = M === 'wink' ? 5 : Math.sin(this.t * 9) * 9; g.fillStyle = '#ef8a8e'; g.beginPath(); g.ellipse(sx, 6 + q * 7, 8.5 + (M === 'wink' ? 3 : 0), 5 + q * (M === 'wink' ? 12 : 8), sx * .02, 0, TAU); g.fill(); g.strokeStyle = 'rgba(150,50,60,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx, 4); g.lineTo(sx * 1.1, 10 + q * 7); g.stroke(); }
    const up = this.smirk || M === 'peep' ? 6 : 0;
    g.strokeStyle = c.line; g.lineWidth = 4.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-27, -9 + up * .8); g.quadraticCurveTo(-23, 5, -10, 3.5); g.quadraticCurveTo(-1, 2, 0, -5); g.quadraticCurveTo(1, 2, 10, 3.5); g.quadraticCurveTo(23, 5, 27 + up * .6, -9 - up); g.stroke();
    if (this.bubble > .02) { const r = 5 + this.bubble * 34, bx = 26 + r * .7, by = -28 + r * .25; const q = g.createRadialGradient(bx - r * .35, by - r * .4, 1, bx, by, r); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.35, 'rgba(214,238,250,.4)'); q.addColorStop(1, 'rgba(130,185,220,.62)'); g.fillStyle = q; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke(); }
    g.restore();
  }
}

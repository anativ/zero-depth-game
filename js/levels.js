// Six places. Spaces are carved out of solid; art lists are read by the view.
(function () {
  const DZ = globalThis.DZ, { clamp, damp, lerp, smooth, hyp } = DZ;
  const R = (x0, y0, x1, y1, o) => ({ x0, y0, x1, y1, d: 4.5, ...o }), C = (f, c, o) => ({ f, c, d: 9, ...o }), S = (x0, y0, x1, y1, o) => ({ x0, y0, x1, y1, ...o });
  const warm = [1, .6, .28], pale = [.55, 1, .82], red = [1, .3, .16];
  const lamp = (x, y, o) => ({ x, y, z: -1.2, r: 8, col: warm, I: 1.1, ...o });
  const fill = (x, y, z = -5, I = .55, col = [.3, .9, .72], r = 15) => ({ x, y, z, r, I, col, house: 'none', sh: false, deco: true });
  const liftOut = g => function* () { // ride up and out of a chapter
    const p = g.p; g.lock = true; g.auto = null; g.fx('liftgo', p.x, p.y); g.shake(.25); yield .4; g.up.run = true; g.boxT = 1; yield 3.6; g.fadeT = 1; g.fadeK = 2.2; yield 1.8; g.lock = false; g.next(); };
  const arrive = function* (g) { g.box = g.boxT = 1; g.lock = true; g.fadeT = 0; yield 1.5; g.lock = false; g.boxT = 0; };
  const rideUp = (g, x, y, w) => { g.up = g.add('lift', { w, path: [[x, y], [x, y + 16]], sp: 3.4, cage: true, nohang: true }); };

  const L = DZ.levels = [];
  // 0 — the surface. Title, then one long fall through the ice to where she works.
  L[0] = { id: 'surface', theme: 'snow', b: [-70, -84, 70, 40], z: 26, depth: 0, cps: [[-3, -79.6]], noplay: true,
    spaces: [C([[-70, 1.5], [-46, 2.2], [-30, .8], [-14, .2], [-5, 0], [9, 0], [20, .4], [34, 1.6], [52, .7], [70, 2.4]], [[-70, 39], [70, 39]], { d: 60, sky: true }), R(-1.6, -76, 1.6, .5, { d: 3, shaft: true }), R(-8, -80, 9, -75.4, { d: 5 })],
    lights: [{ x: 5.2, y: 3.2, z: 1.4, r: 9, col: warm, I: 1.4, house: 'none' }, { x: 0, y: 13.6, z: -2, r: 14, col: red, I: 1.2, house: 'none', flick: .5 }, ...[-8, -18, -28, -38, -48, -58, -68].map(y => lamp(0, y, { z: -1.6, r: 7, I: .55, house: 'ring' })), lamp(3, -76.6, { r: 9 })],
    build(g) { g.p.set('script'); g.p.hide = true; g.lock = true; },
    title: { x: 6.5, y: 6.4, z: 27 } };

  // 1 — the workshop at 1240 m. Light opens doors; light also calls.
  L[1] = { id: 'work', theme: 'station', open: [[35, 63]], b: [-4, -10, 82, 26], depth: 1240,
    cps: [[4.4, 0], [18.6, 0], [36, 0], [65.5, 0]],
    spaces: [R(0, 0, 16, 4.6, { d: 5, art: 'work' }), R(15.9, 0, 17.1, 2.6, { d: 2.4 }), R(17, 0, 34, 3.8, { d: 4.2, art: 'corr' }), R(33.9, 0, 35.1, 2.8, { d: 2.4 }), R(35, -6, 63, 9.4, { d: 13, art: 'gen' }), R(62.9, 0, 64.1, 2.8, { d: 2.4 }), R(64, 0, 77, 4, { d: 4.4, art: 'corr' }), R(71.2, 3.9, 75.8, 25, { d: 3.4, shaft: true })],
    blocks: [S(23, 1.12, 24.7, 3.8, { t: 'rubble' }), S(28.6, 0, 30.4, 1.25, { t: 'crate' }), S(35, -6, 39, 0), S(58, -6, 63, 0), S(46, -6, 49, -4.5, { t: 'crate' })],
    plats: [{ x0: 39, x1: 40.4, y: 0 }, { x0: 56.4, x1: 58, y: 0 }], ladders: [{ x: 39.8, y0: -6, y1: 0 }, { x: 57, y0: -6, y1: 0 }],
    lights: [lamp(26.4, 3.2, { col: red, I: .8, r: 6, flick: 1, bait: 0 }), lamp(68, 3.4, { col: red, I: .7, r: 6, flick: .7 }), fill(44, -4, -4.2), fill(54, -3, -4.6, .5), fill(49, 6, -9, .35), fill(20, 2.4, -2.6, .16, undefined, 9)],
    cams: [[35, -8, 63, 10, { x: 48.5, y: -.2, w: .4, z: 18.5 }], [64, -1, 77, 5, { x: 71, w: .3 }]],
    build(g, f, cp) {
      const d1 = g.add('door', { x0: 16.2, x1: 16.7, y0: 0, y1: 2.6, open: cp > 0 || !!f.a }); g.add('cell', { id: 'a', x: 14.6, y: 3.5, fire: () => { d1.open = true; } });
      g.add('door', { x0: 63.3, x1: 63.8, y0: 0, y1: 2.8, open: true });
      const A = g.add('light', { x: 55.2, y: 2.7, r: 9.5, I: 1.5, col: warm, bait: 2, far: true, on: !f.b, house: 'hang', z: -.8, flick: .35 }), B = g.add('light', { x: 41.6, y: 6.1, r: 10, I: 1.6, col: warm, bait: 2, far: true, on: !!f.b, house: 'hang', z: -.8, flick: .2 });
      g.add('cell', { id: 'b', x: 48.6, y: 1.2, fire: () => { A.on = false; g.fx('breaker', A.x, A.y); setT(g, .7, () => { B.on = true; g.fx('breaker', B.x, B.y); }); } });
      const s = cp < 3 ? g.add('strider', { x: f.b ? 42.6 : 54.2, y: f.b ? 5.6 : 2.4 }) : null; g.add('passer', { x: 21, x1: 34, y: 2.1 });
      rideUp(g, 73.5, 0, 4.4); const gate = g.add('door', { x0: 71, x1: 71.25, y0: 0, y1: 4, open: true, gate: true, sp: 2.2 });
      g.ents.push({ type: 'coach', step() { if (!f.a && !g.lock && g.p.x > 9.5 && g.p.x < 17) g.hint('focus', .4); } }); g.add('trigger', { x0: 20.5, x1: 23, fire: () => g.hint('crouch', 5) }); g.add('trigger', { x0: 26, x1: 28.5, fire: () => g.hint('jump', 4) });
      g.add('trigger', { x0: 38.8, x1: 40.4, y0: -1, fire: () => g.hint('climb', 5) });
      g.add('cell', { id: 'c', x: 76, y: 3.1, need: 1.6, fire: () => g.run(function* () {
        const p = g.p; g.lock = true; g.auto = { mx: p.x < 73.2 ? .7 : p.x > 74 ? -.7 : 0 }; g.boxT = 1; const q = g.add('strider', { x: 66, y: 2.1, kill: false, sp: 5.5 }); const bait = g.add('light', { x: 70.2, y: 1.6, r: 5, I: .5, col: red, bait: 9, far: true, house: 'none' }); g.fx('shriek', 66, 2);
        yield () => Math.abs(p.x - 73.6) < .4 || g.lt > 1e9; g.auto = null; p.f = -1; gate.open = false; yield 1.1; g.fx('slam', 71, 1); g.shake(.5); yield* liftOut(g)(); }) });
      g.add('trigger', { x0: 69, x1: 72.4, fire: () => g.hint('focus', 5) });
    },
    intro: function* (g) { const p = g.p; g.box = g.boxT = 1; g.lock = true; p.lamp.on = false; g.camSet = { x: 4.8, y: 1.6, z: 7.5 }; g.fade = 1; g.fadeT = 0; const l = g.add('light', { ...lamp(5.2, 3.7), r: 10, I: 1.6, house: 'hang' }), l2 = g.add('light', { ...lamp(12, 3.7), r: 8, I: 1.2, house: 'hang' }); p.work = true; yield 3.2; g.shake(.9); g.fx('quake', 5, 0); l.flick = l2.flick = 3; yield 1.1; p.work = false; p.f = 1; yield .8; g.shake(.6); l2.on = false; g.fx('breaker', 12, 3); yield .8; l.on = false; g.fx('powerdown', 5, 3); yield 2.1; p.lamp.on = true; p.lamp.ang = -.1; g.fx('lamp', p.x, p.y, 1); g.camSet = { x: 7, y: 1.9, z: 11, k: .8 }; yield 1.5; g.camSet = null; g.lock = false; g.boxT = 0; g.hint('move', 7); } };

  // 2 — flooded pumps at 910 m. Learn the rhythm of the cable, then bend a beam.
  L[2] = { id: 'pumps', theme: 'pumps', open: [[60, 92]], b: [-6, -13, 104, 26], depth: 910,
    cps: [[1.5, 0], [15.8, 0], [37.6, 0], [55.6, -.4], [62, -.4]],
    spaces: [R(-3, 0, 6, 4.2, { d: 4.4, art: 'corr' }), R(5.9, 0, 14.1, 3.6, { d: 4, art: 'corr' }), R(14, -8, 40, 7.4, { d: 10, art: 'tanks' }), R(39.9, -8, 50.1, -6, { d: 3, art: 'pipe' }), R(50, -8, 58, 4, { d: 6, art: 'corr' }), R(57.9, -.4, 60.1, 2.3, { d: 2.4 }), R(60, -9, 92, 11, { d: 15, art: 'pump' }), R(91.9, 4.4, 94.1, 7.1, { d: 2.4 }), R(94, 4.4, 102, 8.4, { d: 4.2, art: 'corr' }), R(96.6, 8.3, 101.2, 25, { d: 3.4, shaft: true })],
    blocks: [S(14, -8, 18, 0), S(36, -6, 40, 0), S(22.6, -8, 24.4, -1.1, { t: 'tank' }), S(28.6, -8, 30.4, -1.1, { t: 'tank' }), S(54, -8, 58, -.4), S(60, -9, 64, -.4), S(88, -9, 92, 4.4)],
    plats: [{ x0: 64, x1: 65.3, y: -.4 }, { x0: 72.6, x1: 79.4, y: -.2 }], ladders: [{ x: 64.7, y0: -9, y1: -.4 }, { x: 73.4, y0: -9, y1: -.2 }],
    lights: [lamp(3, 3.6, { r: 7 }), lamp(10.4, 3.1, { col: red, I: .7, r: 6, flick: .8 }), lamp(37.8, 4.4, { r: 9, house: 'hang', I: 1.2 }), lamp(56, 2.8, { r: 7, I: 1 }), lamp(62, 4, { r: 8, I: .9, house: 'hang' }), lamp(45, -6.3, { col: pale, r: 6, I: .5, house: 'none' }), lamp(98.4, 7.6, { r: 7 }), fill(20, 1, -3.4, .5), fill(32, 1, -3.4, .5), fill(66, -5, -5, .5), fill(76, 2, -7, .5), fill(86, -4, -5, .45), fill(45, -7, -1, .25, undefined, 8)],
    cams: [[14, -9, 40, 8, { x: 27, y: -.3, w: .35, z: 19 }], [40, -9, 54, -2, { z: 13 }], [60, -10, 92, 12, { x: 75, y: .2, w: .62, z: 25 }]],
    build(g, f, cp) {
      rideUp(g, 98.9, 4.4, 4.4);
      const z1 = g.add('water', { x0: 14, x1: 58, y0: -8, level: -1.7, d: 10 }), z3 = g.add('water', { x0: 60, x1: 92, y0: -9, level: f.p ? 3.3 : -8.72, d: 15 });
      const cb = g.add('cable', { id: 'k', x: 26.5, y: -1.7, top: 7.2, zone: z1, t0: 1.6 });
      g.add('lever', { id: 'k', x: 38.8, y: 1.1, fire: () => { cb.on = false; g.fx('powerdown', 38, 1); } });
      g.add('emitter', { x: 87.8, y: 1, ang: Math.PI });
      g.add('mirror', { id: 'm1', x: 76, y: 1, n: 0, uy: .6 }); g.add('mirror', { id: 'm2', x: 76, y: -7.7, n: 2 }); g.add('mirror', { id: 'm3', x: 67.4, y: -7.7, n: 0 });
      const rise = () => { z3.target = 3.3; z3.rate = .8; z3.flow = [[70, 9], [84, 9.6]]; };
      g.add('cell', { id: 'p', x: 67.4, y: 7.6, need: 1.4, fire: () => { rise(); g.fx('flood', 78, 6); g.shake(.8); g.run(function* () { g.camSet = { x: 76, y: 3, z: 27, k: 1 }; g.shakeTo(.4); yield 2.6; g.camSet = null; }); } }); 
      g.add('trigger', { x0: 18, x1: 22, y0: -3, fire: () => g.hint('jump', 3) }); g.add('trigger', { x0: 38, x1: 39.6, y0: -1, fire: () => !f.k && g.hint('use', 5) }); g.add('trigger', { x0: 74.6, x1: 78, y0: -1, fire: () => g.hint('use', 5) });
      g.add('trigger', { x0: 98, x1: 100, y0: 4, fire: () => g.run(liftOut(g)) });
    }, intro: arrive };

  // 3 — outside the hull, under the ice at 640 m. Plants that open to light, and what swims below.
  L[3] = { id: 'ice', theme: 'ice', b: [-6, -20, 132, 26], depth: 640,
    cps: [[1, 0], [23, -1.6], [52.5, 9], [60, 9], [81.5, 9], [88.6, 4]],
    spaces: [R(-4, 0, 1.6, 3.4, { d: 4, art: 'corr' }), C([[1.5, 0], [6, 0], [10, -.9], [14, -1.2], [14.05, -18], [21, -18], [21.05, -1.5], [30, -2], [30.4, -2]], [[1.5, 3.6], [4, 6], [9, 8.6], [16, 7.4], [22, 9], [30.4, 8.4]], { d: 14 }), C([[30.3, -2], [36, -2.3], [44, -2], [49.6, -2.2], [49.65, 9], [57, 9]], [[30.3, 8.4], [33, 14], [38, 18.6], [46, 19.4], [52, 15], [57, 12.6]], { d: 16 }), C([[56.9, 9], [68, 9], [68.05, 2.4], [72, 1.8], [76, 2.4], [76.05, 9], [85, 9]], [[56.9, 12.6], [62, 13.4], [70, 16], [78, 14], [85, 12.4]], { d: 11 }), C([[84.9, 9], [86.4, 7.4], [87.6, 4.4], [88.4, 4], [90, 4], [90.05, -14], [112, -14], [112.05, 4], [114.2, 4]], [[84.9, 12.4], [90, 15], [98, 19], [106, 18.4], [112, 13], [114.2, 10]], { d: 20 }), C([[114.1, 4], [120, 4.4], [129, 4.4]], [[114.1, 9.6], [120, 9], [129, 8.6]], { d: 8 })],
    blocks: [], plats: [{ x0: 67.9, x1: 76.1, y: 9, root: true }], ladders: [],
    lights: [lamp(-1.6, 3, { r: 7, I: 1 }), ...[[9, 6.6, .5], [27, 7, .6], [40, 15, .8], [47, 3, .4], [63, 12.6, .4], [98, 15, 1], [108, 11, .6], [120, 8, .6]].map(([x, y, I]) => ({ x, y, z: -5, r: 14, col: [.35, .95, .75], I, house: 'none', sh: false, deco: true }))],
    cams: [[4, -20, 30, 10, { z: 18, dy: .4 }], [30, -4, 50, 20, { x: 41, w: .45, z: 20, dy: .6 }], [57, 0, 85, 16, { x: 71, y: 8.4, w: .4, z: 19 }], [87, -4, 114, 20, { x: 101, y: 6.4, w: .3, z: 23 }]],
    build(g, f, cp) {
      g.add('bloom', { x: 15.7, y: -1.2, w: 1.7, root: -9 }); g.add('bloom', { x: 19.2, y: -1.3, w: 1.7, root: -9 });
      for (const [x, y, w] of [[35.2, .5, 2], [38.8, 2.9, 2], [42.4, 5.2, 2], [46.2, 7.5, 2]]) g.add('bloom', { x, y, w, wall: true });
      g.add('crate', { x: 60, y: 9 }); g.add('crate', { x: 88.9, y: 4 });
      if (cp < 4) g.add('strider', { x: 79.4, y: 10.9, sense: 3, range: 20 });
      const z = g.add('water', { x0: 90, x1: 112, y0: -14, level: 3.35, d: 20, under: true }), ice = []; for (let i = 0; i < 11; i++) { const r = { type: 'ice', x0: 90 + i * 2, x1: 92 + i * 2, y0: 3.62, y1: 4, on: true, step() { } , clear: true, nohang: false, seed: i }; g.w.dyn.push(r); g.ents.push(r); ice.push(r); }
      const wall = g.add('icewall', { x0: 113, x1: 114, y0: 3.9, y1: 11, on: !f.w });
      g.add('leviathan', { x0: 90, x1: 112, y: 4, ice, hit: x => { if (x > 109.2 && wall.on) { wall.on = false; g.flags.w = 1; g.fx('shatter', 113.5, 6); g.shake(.6); } } });
      g.add('trigger', { x0: 11, x1: 14, fire: () => g.hint('bloom', 6) }); g.add('trigger', { x0: 89.4, x1: 90.6, fire: () => g.hint('dark', 6) });
      g.add('trigger', { x0: 124, x1: 128, fire: () => g.run(function* () { g.lock = true; g.auto = { mx: .8 }; g.boxT = 1; g.fadeT = 1; g.fadeK = 2; yield 1.8; g.lock = false; g.auto = null; g.next(); }) });
    }, intro: arrive };

  // 4 — the nest in the first borehole, 300 m. Everything is turned around: here the dark is what kills.
  L[4] = { id: 'nest', theme: 'nest', open: [[46, 74], [106, 130]], b: [-6, -9, 134, 30], depth: 300, lamp: 'weak', dark: 1.05,
    cps: [[1.5, 0], [22.6, 0], [44.4, 0], [60, -4], [75, 0], [104.6, 0]],
    spaces: [R(-3, 0, 10.1, 4.2, { d: 5, art: 'old' }), R(10, 0, 44.1, 8, { d: 9, art: 'nave' }), R(44, 0, 46.1, 3, { d: 3 }), R(46, -4, 74.1, 10.4, { d: 13, art: 'dome' }), R(74, 0, 76.1, 3, { d: 3 }), R(76, 0, 104.1, 6.4, { d: 8, art: 'nave' }), R(104, 0, 106.1, 3, { d: 3 }), C([[106, 0], [112, -.6], [118, -1], [124, -.6], [130, 0]], [[106, 6], [110, 14], [115.4, 20], [115.5, 29], [121, 29], [121.1, 20], [126, 14], [130, 6]], { d: 14, art: 'heart' })],
    blocks: [S(46, -4, 49, 0), S(71.4, -4, 74.1, 0), S(19.6, 0, 20.8, 1.3, { t: 'crate' }), S(30.8, 0, 32, 1.5, { t: 'crate' }), S(53.4, -4, 54.4, -2.7, { t: 'crate' }), S(65.6, -4, 66.6, -2.7, { t: 'crate' }), S(85.4, 3, 86.2, 6.4, { t: 'post' }), S(93, 3, 93.8, 6.4, { t: 'post' })],
    plats: [], ladders: [{ x: 49.5, y0: -4, y1: 0 }, { x: 70.9, y0: -4, y1: 0 }],
    lights: [lamp(3, 3.5, { r: 9.5, I: 1.3, safe: .95 }), lamp(8.6, 3.5, { r: 6, I: 1, safe: .9 }), lamp(22.6, 3.2, { r: 5, I: 1, house: 'post', safe: .8 }), lamp(45, 2.5, { r: 6, I: 1.1, safe: .9 }), lamp(60, -1.5, { r: 5.6, I: 1.2, house: 'post', safe: .85 }), lamp(75, 2.5, { r: 6.5, I: 1.2, safe: .9 }), lamp(103, 4.2, { r: 7, I: 1.3, safe: .92 }), lamp(108.6, 4.4, { r: 6, I: 1, safe: .95 }), fill(18, 3, -6, .3, [1, .28, .12]), fill(34, 3, -6, .3, [1, .28, .12]), fill(54, 0, -9, .4, [1, .3, .12]), fill(67, 0, -9, .4, [1, .3, .12]), fill(90, 3, -6, .3, [1, .28, .12]), fill(118, 6, -9, .5, [1, .34, .14], 18)],
    cams: [[10, -1, 44, 9, { y: 2.8, z: 17 }], [46, -5, 74, 11, { x: 60, y: 1.4, w: .5, z: 21 }], [76, -1, 104, 8, { z: 14 }], [106, -3, 130, 20, { x: 118, y: 5.6, w: .5, z: 21 }]],
    build(g, f, cp) {
      const T = g.def; g.add('pendulum', { x: 15.4, y: 8, ph: 0, per: 4.2, r: 12 }); g.add('pendulum', { x: 28, y: 8, ph: 1.4, per: 4.2, r: 12 }); g.add('pendulum', { x: 38, y: 8, ph: 3, per: 3.8, r: 12 });
      g.add('beacon', { x: 60, y: 6.6 }); const tr = g.add('trolley', { x: 79, y: 0, min: 77.6, max: 96.5, r: 7.4 }); tr.lamp.safe = .8;
      g.add('trigger', { x0: 92.5, x1: 99, fire: () => { tr.lamp.flick = 2.5; g.fx('lampfail', tr.x, 1); setT(g, 3.4, () => { tr.lamp.level = .001; tr.lamp.on = false; g.fx('breaker', tr.x, 1.5); }); } });
      for (const e of [{ x: 112.5 }, { x: 123.4 }]) g.add('prop', { kind: 'eggs', x: e.x, y: -.6 });
      const lens = g.add('lever', { id: 'z', x: 118, y: .2, lens: true, r: 1.5, fire: () => g.run(function* () {
        const p = g.p; g.lock = true; g.auto = null; g.def = { ...T, dark: 0 }; g.boxT = 1; p.f = 1; p.lamp.on = false; p.lamp.has = false; g.camSet = { x: 118, y: 2, z: 11, k: .9 }; const l = g.add('light', { x: 118, y: 1.1, z: .4, r: 3, I: 0, col: [1, .78, .42], house: 'none' }); yield .8; g.fx('ignite', 118, 1); for (let i = 0; i < 60; i++) { l.r = 3 + i * .32; l.I = i * .045; g.gold = smooth(10, 60, i); yield .05; } g.fx('chorus', 118, 6); g.camSet = { x: 118, y: 6.5, z: 21, k: .7 }; yield 4.2; g.camSet = { x: 118, y: 13, z: 19, k: .5 }; p.set('script'); p.float = true; g.fx('lift', 118, 4); let v = 0; for (let i = 0; i < 200; i++) { v = Math.min(5, v + .035); p.y += v * .025; p.x = damp(p.x, 118.2, 2, .025); if (i === 120) { g.fadeT = 1; g.fadeK = 1.6; } yield .025; } yield .6; g.lock = false; g.next(); }) });
      g.add('trigger', { x0: 9, x1: 10.8, fire: () => g.hint('light', 5) }); g.add('trigger', { x0: 77, x1: 79, fire: () => g.hint('push', 5) }); g.add('trigger', { x0: 116.6, x1: 119.4, fire: () => g.hint('use', 5) });
    }, intro: arrive };

  // 5 — the climb. Water below, and the lamp now shines with everything that lived in the dark.
  L[5] = { id: 'climb', theme: 'shaft', b: [-13, -12, 13, 82], depth: 120, z: 18,
    cps: [[0, 0], [6.4, 13], [-6.4, 24], [2.2, 45], [3, 54]],
    spaces: [R(-8, -10, 8, 68, { d: 9, art: 'bore' }), R(-1.6, 67.9, 1.6, 81, { d: 3 })],
    blocks: [S(-8, -10, 8, 0)], ladders: [{ x: 6.8, y0: 7.6, y1: 13 }, { x: -7, y0: 18.4, y1: 24 }, { x: .8, y0: 38.8, y1: 45 }],
    plats: [[-7.6, -3.4, 2.7], [-1.6, 2, 5.2], [3.8, 8, 7.6], [4.4, 8, 13], [-8, -4.6, 18.4], [-8, -4.6, 24], [4.6, 8, 27], [.6, 3.4, 29.5], [-4, -1, 32], [-.2, 3.2, 38.8], [-.4, 4, 45], [1, 5.4, 54], [-8, -4.8, 61], [-4.2, 8, 63.4]].map(([x0, x1, y]) => ({ x0, x1, y })),
    lights: [[-5.5, 4.6], [6, 10.4], [-6.2, 21], [6.2, 28.8], [-2.5, 34], [2, 42], [3, 56], [-6.4, 62.8]].map(([x, y]) => lamp(x, y, { r: 7.5, I: .9 })).concat([4, 16, 28, 40, 52, 64].map(y => fill(0, y, -4, .4, [.9, .8, .45]))), cams: [[-9, -1, 9, 80, { x: 0, w: .6, z: 18.5, dy: .6 }]],
    build(g, f, cp) {
      g.gold = 1; g.p.lamp.on = true; const c = this.cps[cp], z = g.add('water', { x0: -8, x1: 8, y0: -9.5, level: c[1] - (cp ? 9.5 : 7), d: 9, chase: true }); g.rise = z; if (!cp) { g.w.blocks; }
      for (const [x, y, w] of [[1.2, 14.9, 2], [-2.6, 16.8, 2], [-6, 34.4, 2], [-3, 36.7, 2], [-2, 56.3, 2], [-5, 58.7, 2]]) g.add('bloom', { x, y, w, moth: true, stay: 2.8 });
      g.add('lift', { w: 2.6, path: [[-3.1, 25.4], [3.1, 25.4]], loop: true, run: true, sp: 1.9 }); g.add('lift', { w: 2.6, path: [[-2.6, 45.2], [-2.6, 53]], loop: true, run: true, sp: 2.4 });
      let n = 0; const hatch = g.add('door', { x0: -1.6, x1: 1.6, y0: 68, y1: 68.6, open: false, hatch: true, nohang: true }); hatch.step = () => { }; const got = () => { if (++n === 3) g.run(fin); else g.shake(.2); };
      for (const [i, x, y] of [[1, -6.2, 66.6], [2, 6.2, 66.6], [3, 2.8, 67.3]]) { if (f['h' + i]) n++; g.add('cell', { id: 'h' + i, x, y, need: .55, fire: got }); }
      g.add('trigger', { x0: -4, x1: 8, y0: 63, fire: () => g.hint('focus', 5) }); g.add('trigger', { x0: -5, x1: 5, y0: -1, y1: 1, fire: () => !cp && g.hint('climb2', 4) });
      const fin = function* () { const p = g.p; g.god = true; g.won = true; g.boxT = 1; g.fx('hatch', 0, 68); g.shake(.8); g.lock = true; g.auto = { mx: p.x > .3 ? -.8 : p.x < -.3 ? .8 : 0 }; yield .3; const t0 = g.t; yield () => { g.auto = Math.abs(p.x) > .35 ? { mx: p.x > 0 ? -.8 : .8 } : null; return Math.abs(p.x) < .4 || g.t - t0 > 4; }; g.auto = null; hatch.on = false; hatch.k = 1; g.fx('burst', 0, 66); z.rate = 9; z.target = 90; g.camSet = { x: 0, y: 67, z: 15, k: 1.5 }; p.set('script'); p.float = true; let v = 0; for (let i = 0; i < 110; i++) { v = Math.min(9, v + .16); if (z.level > p.y || i > 30) p.y += v * .025; p.x = damp(p.x, 0, 4, .025); g.shakeTo(.35); if (i === 60) { g.fadeT = 1; g.fadeK = 3; g.white = 1; } yield .025; } yield .7; g.lock = false; g.next(); };
    },
    step(g, dt) { const z = g.rise, p = g.p; if (g.won) return; if (g.lt < 3 && !g.p.dead) return; const gap = p.y - z.level; z.level += dt * (gap > 11 ? 2.4 : gap > 7 ? 1.05 : gap > 3.5 ? .74 : .5) * (p.y > 62 ? .55 : 1); z.v = 0; g.tens = clamp(1 - (gap - 2) / 9); if (!p.dead && z.level > p.y + .9) p.kill('leviathan', 0, 1); },
    intro: arrive };

  // 6 — depth zero.
  L[6] = { id: 'dawn', theme: 'snow', end: true, b: [-70, -10, 90, 40], depth: 0, z: 17, cps: [[2, 0]],
    spaces: [C([[-70, 1.5], [-46, 2.2], [-30, .8], [-14, .2], [-5, 0], [9, 0], [20, .4], [34, 1.6], [52, 1.2], [90, 1.4]], [[-70, 39], [90, 39]], { d: 60, sky: true })], blocks: [S(-7, 0, -6, 2)],
    lights: [{ x: 5.2, y: 3.2, z: 1.4, r: 9, col: warm, I: .4, house: 'none', flick: 1 }],
    build(g) { g.gold = 1; g.aurora = 1; g.p.lamp.has = false; g.p.lamp.on = false; },
    intro: function* (g) { const p = g.p; g.box = g.boxT = 1; g.lock = true; g.fade = 1; g.white = 1; g.fadeT = 0; g.fadeK = .7; p.crouch = true; p.h = .98; g.auto = { down: true }; g.camSet = { x: 3.6, y: 2, z: 12, k: .6 }; yield 4; g.auto = null; g.camSet = null; g.white = 0; yield .6; g.lock = false; g.boxT = .6; g.hint('walk', 5); const t0 = g.t; yield () => p.x > 27 || g.t - t0 > 45; g.lock = true; g.boxT = 1; g.camSet = { x: p.x + 5, y: 8.5, z: 25, k: .35 }; g.fx('finale', p.x, 4); g.release = g.t; p.f = 1; yield 13; g.over = true; g.hooks.over && g.hooks.over(g); } };

  const setT = DZ.setT = (g, s, fn) => { const t = { type: 'timer', step(dt) { if ((s -= dt) <= 0 && !t.gone) { t.gone = true; fn(); } } }; g.ents.push(t); };
  DZ.E.passer = (g, o) => { const P = { type: 'passer', on: false, k: 0, ...o, x: o.x }; P.step = dt => { if (!P.on && g.p.x > 19.6 && g.cp <= 1) { P.on = true; g.fx('stridercalm', P.x, P.y); } if (P.on) P.x += dt * 3.6; P.vis = P.on && P.x < P.x1; }; return P; };
  DZ.E.icewall = (g, o) => { const W = { type: 'icewall', step() { }, clear: false, nohang: true, ...o }; g.w.dyn.push(W); return W; };
})();

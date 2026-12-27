// Machines, water and living things. Every entity: {type, step(dt)}; the view draws them from their fields.
(function () {
  const DZ = globalThis.DZ, { clamp, lerp, damp, dampAng, hyp, smooth, noise1, World } = DZ, TAU = Math.PI * 2, E = DZ.E = {};

  // lights: what the shader draws and what creatures sense
  E.light = (g, o) => {
    const L = { type: 'light', on: true, x: 0, y: 0, z: 0, r: 8, col: [1, .62, .3], I: 1, ang: null, half: .5, soft: .18, tz: -.2, sh: true, bait: 0, flick: 0, level: 1, house: 'bulb', ...o };
    L.lv = L.on ? 1 : 0; L.step = dt => { let t = L.on ? L.level : 0; if (L.flick && t) { const n = noise1(g.t * 9 + L.x * 3.1) * noise1(g.t * 23 + L.x); t *= n < .12 * L.flick ? .15 : 1 - .25 * L.flick * n; } L.lv = damp(L.lv, t, L.on ? 14 : 9, dt); };
    g.lights.push(L); return L;
  };
  E.door = (g, o) => { // slides up when open
    const h = o.y1 - o.y0, D = { type: 'door', open: false, k: 0, dir: 1, sp: 1.1, on: true, ...o }; D.b0 = o.y0; D.b1 = o.y1; D.k = D.open ? 1 : 0; D.moved = true;
    const place = () => { D.y0 = D.b0 + (h - .12) * D.k * (D.dir > 0 ? 1 : 0); D.y1 = D.b1 - (h - .12) * D.k * (D.dir < 0 ? 1 : 0); }; place(); g.w.dyn.push(D);
    D.step = dt => { const t = D.open ? 1 : 0, k = D.k; D.k = clamp(D.k + clamp(t - D.k, -dt * D.sp * 2.2, dt * D.sp)); if (k !== D.k) { if (!D.run) { D.run = true; g.fx('door', D.x0, D.b0); } if (D.k === t) { D.run = false; g.fx('clunk', D.x0, D.b0); g.shake(.12); } } const y = D.y1; place(); D.dy = D.y1 - y; D.dx = 0; }; return D;
  };
  E.cell = (g, o) => { // photocell: drinks a focused beam
    const C = { type: 'cell', q: 0, hit: 0, done: false, need: .75, r: .42, ...o }; if (g.flags[o.id]) { C.done = true; C.q = 1; }
    C.step = dt => { if (C.done) return; const p = C.q; C.q = clamp(C.q + (C.hit ? dt / C.need : -dt * .6)); if (C.hit && Math.floor(p * 5) !== Math.floor(C.q * 5)) g.fx('charge', C.x, C.y, C.q); C.hit = 0; if (C.q >= 1) { C.done = true; g.flags[C.id] = 1; g.fx('cell', C.x, C.y); C.fire && C.fire(); } }; return C;
  };
  E.lever = (g, o) => { const L = { type: 'lever', k: 0, done: !!g.flags[o.id], r: 1.1, hint: 'use', ...o }; L.k = L.done ? 1 : 0; L.step = dt => { L.k = damp(L.k, L.done ? 1 : 0, 9, dt); }; L.use = () => { if (L.done) return false; L.done = true; g.flags[L.id] = 1; g.fx('lever', L.x, L.y); L.fire && L.fire(); return true; }; return L; };
  E.mirror = (g, o) => { const M = { type: 'mirror', n: 0, w: .75, r: 1.35, hint: 'use', ...o }; if (g.flags[o.id] != null) M.n = g.flags[o.id]; M.ang = M.n * Math.PI / 4; M.step = dt => { M.ang = damp(M.ang, M.n * Math.PI / 4, 8, dt); }; M.use = () => { M.n++; g.flags[M.id] = M.n; g.fx('mirror', M.x, M.y); return true; }; return M; };
  E.emitter = (g, o) => { const M = { type: 'emitter', on: true, ...o }; M.step = () => { if (M.on) g.beam(M.x, M.y, M.ang, 60, 'emit', M); }; return M; };
  E.lift = (g, o) => { // moving platform, follows a path when running
    const h = .28, L = { type: 'lift', i: 0, on: true, run: false, sp: 1.6, loop: false, moved: true, dx: 0, dy: 0, ...o }; L.x = L.path[0][0]; L.y = L.path[0][1];
    const place = () => { L.x0 = L.x - L.w / 2; L.x1 = L.x + L.w / 2; L.y1 = L.y; L.y0 = L.y - h; }; place(); g.w.dyn.push(L); L.v = 0;
    L.step = dt => { L.dx = L.dy = 0; if (!L.run) { L.v = 0; return; } if ((L.rest = (L.rest || 0) - dt) > 0) { L.v = 0; return; } const n = L.path[L.i + 1] || (L.loop ? L.path[0] : null); if (!n) { L.run = false; L.end && L.end(); return; } const dx = n[0] - L.x, dy = n[1] - L.y, d = hyp(dx, dy); L.v = damp(L.v, Math.min(L.sp, .25 + d * 2), 3, dt); const m = Math.min(d, L.v * dt); if (d < .012) { L.i = (L.i + 1) % L.path.length; if (L.loop) L.rest = 1.1; return; } L.dx = dx / d * m; L.dy = dy / d * m; L.x += L.dx; L.y += L.dy; place(); }; return L;
  };
  E.trolley = (g, o) => { const T = { type: 'trolley', w: 1.3, h: .85, push: true, on: true, clear: true, ...o }; const pl = () => { T.x0 = T.x - T.w / 2; T.x1 = T.x + T.w / 2; T.y0 = T.y; T.y1 = T.y + T.h; if (T.lamp) { T.lamp.x = T.x; T.lamp.y = T.y + 1.75; } }; g.w.dyn.push(T); T.lamp = g.add('light', { r: o.r || 7, I: 1.25, bait: 0, house: 'none', col: [1, .72, .38] }); pl(); T.step = () => { T.spin = T.x * 3; }; T.shove = d => { const nx = clamp(T.x + d, T.min, T.max), m = nx - T.x; T.x = nx; pl(); if (m && Math.random() < .03) g.fx('squeak', T.x, T.y); return m; }; return T; };
  E.pendulum = (g, o) => { const P = { type: 'pendulum', len: 2.2, amp: .85, per: 3.8, ph: 0, r: 10, half: .5, ...o }; P.lamp = g.add('light', { r: P.r, I: 1.5, half: P.half, ang: -Math.PI / 2, house: 'none', col: [1, .74, .42], tz: -.22 }); P.step = () => { P.a = P.amp * Math.sin(g.t / P.per * TAU + P.ph); P.x1 = P.x + Math.sin(P.a) * P.len; P.y1 = P.y - Math.cos(P.a) * P.len; P.lamp.x = P.x1; P.lamp.y = P.y1; P.lamp.ang = -Math.PI / 2 + P.a; }; P.step(); return P; };
  E.beacon = (g, o) => { const B = { type: 'beacon', sp: 1.25, a: o.a || 0, ...o }; B.l1 = g.add('light', { x: o.x, y: o.y, r: 19, I: 2.1, half: .3, ang: 0, house: 'none', col: [1, .8, .5], tz: -.12 }); B.l2 = g.add('light', { x: o.x, y: o.y, r: 19, I: 2.1, half: .3, ang: 0, house: 'none', col: [1, .8, .5], tz: -.12 }); B.step = dt => { B.a += dt * B.sp; B.l1.ang = B.a; B.l2.ang = B.a + Math.PI; }; B.step(0); return B; };
  E.cable = (g, o) => { // live cable in the water: a rhythm you can learn
    const C = { type: 'cable', per: 4, live: 1.15, warn: .7, on: true, pw: 0, ...o }; if (g.flags[o.id]) C.on = false; C.lamp = g.add('light', { x: o.x, y: o.y + .4, r: 11, I: 2.4, col: [.55, 1, .85], on: false, house: 'none' }); C.t0 = o.t0 || 0;
    C.step = dt => { const u = (g.t + C.t0) % C.per; C.hot = C.on && u < C.live; C.pre = C.on && u > C.per - C.warn; if (C.hot && !C.was) g.fx('zap', C.x, C.y); if (C.pre && !C.wp) g.fx('zapwarn', C.x, C.y); C.was = C.hot; C.wp = C.pre; C.pw = C.hot ? .6 + .4 * Math.random() : C.pre ? .16 * Math.random() : 0; C.lamp.on = C.pw > .02; C.lamp.level = C.pw; const p = g.p, z = C.zone; if (C.hot && !p.dead && z && p.x > z.x0 && p.x < z.x1 && p.y < z.level - .12 && p.y > z.y0 - 1) p.kill('zap'); }; return C;
  };
  E.water = (g, o) => { const Z = { type: 'water', v: 0, live: 0, rip: [], ...o }; g.water.push(Z); Z.step = dt => { const l = Z.level; if (Z.target != null) { const d = Z.target - Z.level, s = Z.rate || 1; Z.level += clamp(d, -s * dt, s * dt); } Z.v = (Z.level - l) / dt; for (const r of Z.rip) r.t += dt; if (Z.rip.length && Z.rip[0].t > 3) Z.rip.shift(); }; return Z; };
  E.bloom = (g, o) => { // opens into a step while light touches it
    const B = { type: 'bloom', w: 1.8, k: 0, hold: 0, stay: 2.4, side: 0, seed: Math.random() * 9, ...o }; const p = B.plat = { x0: B.x - B.w / 2, x1: B.x + B.w / 2, y: B.y, on: false, bloom: true }; g.w.plats.push(p);
    B.step = dt => { const lit = g.lit(B.x, B.y + .15, .3) || (g.p.st !== 'dead' && g.p.on === p && g.p.lamp.on && g.p.lamp.foc < .5); if (lit) B.hold = B.stay; else B.hold -= dt; const k = B.k; B.k = clamp(B.k + (B.hold > 0 ? dt * 3.2 : -dt * 1.1)); p.on = B.k > .45; if (k < .05 && B.k >= .05) g.fx('bloom', B.x, B.y); }; return B;
  };
  E.flare = (g, o) => { const F = { type: 'flare', life: 9, r: .1, rest: false, ...o }; F.lamp = g.add('light', { r: 9.5, I: 1.9, col: [1, .42, .2], bait: 3, house: 'none', dynamic: true }); g.flares.push(F);
    F.step = dt => { F.life -= dt; const w = g.w, z = g.waterAt(F.x, F.y); if (!F.rest) { F.vy -= (z ? 5 : 16) * dt; if (z) { F.vx *= 1 - 2 * dt; F.vy = Math.max(F.vy, -1.6); } let nx = F.x + F.vx * dt, ny = F.y + F.vy * dt; const hit = (x, y) => w.dist(x, y) < F.r || w.dyn.some(r => r.on && x > r.x0 - .05 && x < r.x1 + .05 && y > r.y0 - .05 && y < r.y1 + .08); if (hit(nx, F.y)) { F.vx *= -.4; nx = F.x; g.fx('tick', F.x, F.y, Math.abs(F.vx)); } if (hit(nx, ny)) { if (Math.abs(F.vy) < 1.2 && F.vy <= 0) { F.vx *= 1 - 6 * dt; if (Math.abs(F.vx) < .1) F.rest = true; F.vy = 0; } else { g.fx('tick', F.x, F.y, Math.abs(F.vy)); F.vy *= -.38; F.vx *= .72; } ny = F.y; } F.x = nx; F.y = ny; } else if (!w.dyn.every(r => r.gone !== F.on)) F.rest = false; if (F.rest && w.dist(F.x, F.y - .1) > .3 && !w.dyn.some(r => r.on && F.x > r.x0 && F.x < r.x1 && F.y > r.y1 - .1 && F.y < r.y1 + .4)) F.rest = false;
      F.lamp.x = F.x; F.lamp.y = F.y + .1; F.lamp.level = clamp(F.life / 1.5) * (.8 + .2 * Math.random()); F.lamp.on = F.life > 0; if (F.life < -.6 || F.dead) { F.gone = true; F.lamp.gone = true; g.flares.splice(g.flares.indexOf(F), 1); } if (Math.random() < dt * 40 && F.life > .3) g.fx('spark', F.x, F.y); }; return F; };
  E.crate = (g, o) => { const C = { type: 'crate', n: 3, glow: 0, ...o }; C.lamp = g.add('light', { x: o.x, y: o.y + .5, r: 3, I: .7, col: [1, .4, .2], house: 'none', sh: false }); C.step = () => { const p = g.p; if (Math.abs(p.x - C.x) < 1 && Math.abs(p.y - C.y) < 1.2 && p.flares < C.n && !p.dead) { p.flares = C.n; g.fx('pickup', C.x, C.y + .5); g.hint('flare', 4); } }; return C; };

  // Strider: a many-legged thing that drinks light. Moves over the back wall, its legs find their own holds.
  E.strider = (g, o) => {
    const S = { type: 'strider', vx: 0, vy: 0, mode: 'idle', home: [o.x, o.y], sense: 2.7, range: 30, kill: true, think: 0, seen: 0, tx: o.x, ty: o.y, z: -1, size: 1, bloom: 0, head: 0, sp: 3.5, cry: 0, ...o };
    S.step = dt => {
      const p = g.p, w = g.w; S.cry -= dt; if (S.off) return;
      if ((S.think -= dt) <= 0) {
        S.think = .09; let best = null, bs = .16; const los = (x, y) => w.los(S.x, S.y, x, y, .5);
        for (const L of g.lights) if (L.bait && L.on && L.lv > .3) { const d = hyp(L.x - S.x, L.y - S.y); if (d < S.range && (L.far || los(L.x, L.y))) { const s = L.bait / (1 + d * .12); if (s > bs) { bs = s; best = { x: L.x, y: L.y + (L.dynamic ? .75 : -.1), L }; } } }
        if (!p.dead && S.kill) { const d = hyp(p.cx - S.x, p.cy - S.y); const s = p.lamp.on ? 1.05 / (1 + d * .1) : 0; if (s > bs && d < S.range && los(p.cx, p.cy)) { bs = s; best = { x: p.cx, y: p.cy, p: true }; } if (d < S.sense * (p.crouch ? .72 : 1) && los(p.cx, p.cy)) best = { x: p.cx, y: p.cy, p: true, near: true }; }
        if (best) { if (S.mode === 'idle') { g.fx('strider', S.x, S.y, best.p ? 1 : .5); } S.tx = best.x; S.ty = best.y; S.L = best.L; S.mode = best.p ? 'hunt' : 'seek'; S.seen = 1.6; } else if ((S.seen -= .09) < 0) { if (S.mode !== 'idle') g.fx('stridercalm', S.x, S.y); S.mode = 'idle'; S.L = null; S.tx = S.home[0] + Math.sin(g.t * .23 + S.home[0]) * 1.6; S.ty = S.home[1] + Math.sin(g.t * .31) * .7; }
      }
      const dx = S.tx - S.x, dy = S.ty - S.y, d = hyp(dx, dy) || 1; let sp = S.mode === 'hunt' ? (d < 4.5 ? S.sp * 1.75 : S.sp * 1.25) : S.mode === 'seek' ? S.sp : 1; sp = Math.min(sp, d * 2.4); if (S.mode === 'seek' && d < .7) sp = 0;
      let ax = dx / d * sp, ay = dy / d * sp; const c = w.dist(S.x, S.y), need = .75 * S.size; if (c < need + .5) { const [gx, gy] = w.grad(S.x, S.y), k = clamp((need + .5 - c) / .5), dot = ax * gx + ay * gy; if (dot < 0) { ax -= gx * dot * k; ay -= gy * dot * k; const tx = -gy, ty = gx, tl = Math.sign(tx * dx + ty * dy) || 1; ax += tx * tl * sp * k * .6; ay += ty * tl * sp * k * .6; } if (c < need) { ax += gx * (need - c) * 14; ay += gy * (need - c) * 14; } }
      S.vx = damp(S.vx, ax, 6, dt); S.vy = damp(S.vy, ay, 6, dt); let nx = S.x + S.vx * dt, ny = S.y + S.vy * dt; for (const r of w.dyn) if (r.on && nx > r.x0 - .5 && nx < r.x1 + .5 && ny > r.y0 - .4 && ny < r.y1 + .4) { nx = S.x; if (ny > r.y0 - .4 && ny < r.y1 + .4) S.vx *= .2; } S.x = nx; S.y = ny;
      const feed = S.mode === 'seek' && d < 1.4, near = S.mode === 'hunt' && d < 5; S.bloom = damp(S.bloom, feed || near ? 1 : S.mode === 'idle' ? .12 : .4, 6, dt); S.head = dampAng(S.head, S.mode === 'idle' ? Math.atan2(S.vy, S.vx) : Math.atan2(dy, dx), 7, dt); S.feed = feed;
      if (S.mode === 'hunt' && S.cry < 0 && d < 9) { S.cry = 2.2; g.fx('shriek', S.x, S.y); }
      if (S.kill && !p.dead && hyp(p.cx - S.x, p.cy - S.y) < 1.02 * S.size) p.kill('strider', Math.sign(p.x - S.x) || 1, .4);
    }; return S;
  };
  // Leviathan under the lake ice: goes for the brightest thing above it.
  E.leviathan = (g, o) => {
    const V = { type: 'leviathan', x: o.x0 + 4, y: o.y - 5, vx: 0, mode: 'drift', t: 0, k: 0, eye: 0, ang: 0, ...o };
    V.step = dt => { V.t += dt; const p = g.p, over = x => x > V.x0 && x < V.x1; let tx = null;
      for (const F of g.flares) if (F.life > .2 && over(F.x) && F.y > V.y - .5 && F.y < V.y + 3) tx = F.x; if (tx == null && !p.dead && p.lamp.on && over(p.x) && p.y > V.y - 1) tx = p.x;
      if (V.mode === 'drift') { V.eye = damp(V.eye, tx != null ? 1 : .15, 3, dt); if (tx != null) { const d = tx - V.x; V.vx = damp(V.vx, clamp(d * 2.2, -8.5, 8.5), 3, dt); if (Math.abs(d) < 1.1) { V.mode = 'rise'; V.t = 0; V.hx = tx; g.fx('ice', tx, V.y); } } else V.vx = damp(V.vx, Math.sin(g.t * .3) * 2.4 + clamp(((V.x0 + V.x1) / 2 - V.x) * .15, -1.5, 1.5), 1, dt); V.x += V.vx * dt; V.k = damp(V.k, 0, 2, dt); }
      else if (V.mode === 'rise') { V.x = damp(V.x, V.hx, 5, dt); V.eye = 1; g.shakeTo(.16); if (V.t > .62) { V.mode = 'burst'; V.t = 0; g.fx('burst', V.hx, V.y); g.shake(1); for (const r of V.ice) if (r.x1 > V.hx - 1.1 && r.x0 < V.hx + 1.1) { r.on = false; r.back = 13; } for (const F of g.flares) if (Math.abs(F.x - V.hx) < 3) F.life = Math.min(F.life, .1); if (!p.dead && Math.abs(p.x - V.hx) < 1.9 && p.y < V.y + 4) p.kill('leviathan', 0, 1.4); V.hit && V.hit(V.hx); } }
      else if (V.mode === 'burst') { V.k = V.t < .28 ? smooth(0, .28, V.t) : 1 - smooth(1.1, 2.2, V.t); if (V.t > 2.4) { V.mode = 'drift'; V.t = 0; V.vx = -4 * Math.sign(V.hx - (V.x0 + V.x1) / 2 || 1); } }
      V.hy = V.y - 4.4 + V.k * 6.2; for (const r of V.ice) if (!r.on && (r.back -= dt) < 0 && !(p.x > r.x0 - .6 && p.x < r.x1 + .6 && p.y < r.y1 + .5) && !r.never) { r.on = true; g.fx('refreeze', (r.x0 + r.x1) / 2, r.y1); }
      if (!p.dead && p.y < V.y - 2.1 && over(p.x)) p.kill('leviathan', 0, -1); }; return V;
  };
  E.trigger = (g, o) => { const T = { type: 'trigger', ...o }; T.step = () => { const p = g.p; if (T.fired || p.dead) return; if (p.x > T.x0 && p.x < T.x1 && p.y > (T.y0 ?? -99) && p.y < (T.y1 ?? 99)) { T.fired = true; T.fire(); } }; return T; };
  E.prop = (g, o) => ({ type: 'prop', step() { }, ...o });
})();

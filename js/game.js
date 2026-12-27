// The running simulation: chapters, light queries, beams, water, checkpoints, camera and scripted scenes.
(function () {
  const DZ = globalThis.DZ, { clamp, lerp, damp, hyp, smooth, World, Player } = DZ, E = DZ.E, worlds = {};
  const NOINP = { mx: 0 };
  class Game {
    constructor(hooks = {}) { this.hooks = hooks; this.t = 0; this.total = 0; this.deaths = 0; this.saved = {}; this.ch = 0; this.aspect = 2; this.zoom = this.cz = 1; this.easy = false; this.cam = { x: 0, y: 2, z: 15, sh: 0, k: 2.4 }; this.fade = 1; this.fadeT = 0; this.fadeK = 1.4; this.load(0); }
    fx(n, ...a) { this.hooks.fx && this.hooks.fx(n, ...a); }
    hint(id, secs = 6) { this.hintId = id; this.hintT = secs; }
    shake(v) { this.cam.sh = Math.min(1.2, this.cam.sh + v); } shakeTo(v) { this.cam.sh = Math.max(this.cam.sh, v); }
    add(type, o) { const e = E[type](this, o); this.ents.push(e); return e; }
    load(ch, cp = 0, flags = {}) {
      const def = DZ.levels[ch]; this.ch = ch; this.def = def; this.cp = cp; this.flags = { ...flags }; this.saved = { ch, cp, flags: { ...flags } };
      const w = this.w = worlds[ch] || (worlds[ch] = new World(def)); w.dyn = []; w.plats = (def.plats || []).map(p => ({ ...p }));
      this.ents = []; this.lights = []; this.water = []; this.flares = []; this.beams = []; this.ladders = def.ladders || []; this.seq = null; this.hintId = null; this.hintT = 0; this.dieT = 0; this.lt = 0; this.slow = 1; this.box = 1; this.boxT = 1; this.camSet = null; this.tension = 0; this.gold = 0; this.lampMode = def.lamp || 'normal'; this.god = false;
      const c = def.cps[cp] || def.cps[0]; this.p = new Player(this, c[0], c[1]); this.p.f = c[2] || 1; this.p.lamp.ang = this.p.f > 0 ? 0 : Math.PI; if (cp > 0 || ch > 1) this.p.lamp.on = ch !== 4; this.p.flares = c[3] || 0;
      for (const l of def.lights || []) this.add('light', { ...l }); def.build && def.build(this, this.flags, cp);
      this.auto = null; this.lock = !!(def.intro && cp === 0); this.white = 0; this.release = 0; this.over = false; this.won = false; this.snapCam = true; this.fade = 1; this.fadeT = 0; this.fadeK = 1.3; this.hooks.load && this.hooks.load(ch, cp, def); if (def.intro && cp === 0) this.run(def.intro);
    }
    run(gen) { this.seq = { it: gen(this), wait: 0, till: null }; }
    checkpoint(i) { if (i > this.cp) { this.cp = i; this.saved = { ch: this.ch, cp: i, flags: { ...this.flags } }; this.hooks.save && this.hooks.save(this.saved); } }
    died(why) { this.deaths++; this.dieT = why === 'leviathan' ? 2.3 : 1.7; this.fx('die', this.p.x, this.p.y, why); this.shake(why === 'dark' || why === 'drown' ? .1 : .6); }
    next() { const n = this.ch + 1; this.hooks.save && n < DZ.levels.length && this.hooks.save({ ch: n, cp: 0, flags: {} }); this.load(n); }
    waterAt(x, y) { for (const z of this.water) if (x > z.x0 && x < z.x1 && y < z.level + .7 && y > z.y0 - 1) return z; return null; }
    throwFlare(x, y, vx, vy) { this.add('flare', { x, y, vx, vy }); this.fx('throw', x, y); }
    shove(b, d) { return b.shove ? b.shove(d) : 0; }
    use() { const p = this.p; let best = null, bd = 9; for (const e of this.ents) if (e.use && !e.done) { const d = hyp((e.ux ?? e.x) - p.x, ((e.uy ?? e.y) - p.y - .8) * .6); if (d < e.r && d < bd) { bd = d; best = e; } } if (best && best.use()) { p.useT = .38; p.useAt = [best.ux ?? best.x, best.uy ?? best.y]; } }
    near() { const p = this.p; for (const e of this.ents) if (e.use && !e.done && hyp((e.ux ?? e.x) - p.x, ((e.uy ?? e.y) - p.y - .8) * .6) < e.r) return e; return null; }
    // is a point touched by light? the same rule for plants, swarm and player
    lit(x, y, pad = 0) {
      const w = this.w, test = (lx, ly, r, ang, half) => { const dx = x - lx, dy = y - ly, d = hyp(dx, dy); if (d > r + pad) return false; if (d < .4) return true; if (ang != null && Math.abs(DZ.wrap(Math.atan2(dy, dx) - ang)) > half + pad * .3 / Math.max(.5, d)) return false; return w.ray(lx, ly, dx / d, dy / d, d) >= d - .25 - pad; };
      for (const L of this.lights) if (L.on && L.lv > .3 && !L.deco && test(L.x, L.y, L.r * (L.safe || .72), L.ang, L.half)) return true;
      const p = this.p, l = p.lamp; if (l.on && !p.dead && test(p.hx, p.hy, l.foc > .5 ? 22 : 11, l.ang, l.foc > .5 ? .07 : .46)) return true;
      for (const b of this.beams) for (let i = 1; i < b.pts.length; i++) { const [ax, ay] = b.pts[i - 1], [bx, by] = b.pts[i], dx = bx - ax, dy = by - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); if (hyp(ax + dx * u - x, ay + dy * u - y) < .35 + pad) return true; }
      return false;
    }
    beam(x, y, a, len, kind, src) { // straight light: bounces off mirrors, feeds cells
      const pts = [[x, y]], w = this.w; let dx = Math.cos(a), dy = Math.sin(a), last = null, end = null;
      for (let b = 0; b < 8 && len > .1; b++) {
        let t = w.ray(x, y, dx, dy, len, src), hit = null;
        for (const e of this.ents) { if (e.type === 'mirror' && e !== last) { const nx = Math.cos(e.ang), ny = Math.sin(e.ang), dn = dx * nx + dy * ny; if (Math.abs(dn) < .02) continue; const s = ((e.x - x) * nx + (e.y - y) * ny) / dn; if (s > .02 && s < t && hyp(x + dx * s - e.x, y + dy * s - e.y) < e.w) { t = s; hit = e; } } else if (e.type === 'cell') { const ox = e.x - x, oy = e.y - y, s = ox * dx + oy * dy; if (s > 0 && s - e.r < t && Math.abs(ox * dy - oy * dx) < e.r) { t = Math.max(0, s - .1); hit = e; } } }
        x += dx * t; y += dy * t; len -= t; pts.push([x, y]); if (!hit) { end = 'wall'; break; } if (hit.type === 'cell') { hit.hit = 1; end = 'cell'; break; }
        const nx = Math.cos(hit.ang), ny = Math.sin(hit.ang), dn = dx * nx + dy * ny; dx -= 2 * dn * nx; dy -= 2 * dn * ny; last = hit;
      }
      const B = { pts, kind, end }; this.beams.push(B); return B;
    }
    step(dt, inp) {
      this.t += dt; this.lt += dt; if (this.seq || !this.def.end) this.total += dt; const p = this.p; this.hintT -= dt; if (this.hintT < 0) this.hintId = null;
      if (this.seq) { const s = this.seq; if (s.till ? s.till() : (s.wait -= dt) <= 0) { s.till = null; const r = s.it.next(); if (this.seq !== s) return; if (r.done) this.seq = null; else if (typeof r.value === 'function') s.till = r.value; else s.wait = r.value || 0; } }
      this.beams.length = 0; if (this.lock) inp = this.auto ? { ...NOINP, ...this.auto } : NOINP;
      for (const e of this.ents) e.step(dt); // entities first so lifts carry
      if (p.st !== 'script') p.step(dt, inp); else p.t += dt;
      if (p.lamp.on && p.lamp.foc > .5 && !p.dead) this.beam(p.hx, p.hy, p.lamp.ang, 26, 'lamp');
      let i = this.ents.length; while (i--) if (this.ents[i].gone) this.ents.splice(i, 1); i = this.lights.length; while (i--) if (this.lights[i].gone) this.lights.splice(i, 1);
      if (this.def.dark && !p.dead && p.st !== 'script' && !this.lock) { const l = p.lamp.on || this.lit(p.x, p.y + .5, .1) || this.lit(p.x, p.y + 1.3, .1); this.inDark = !l; p.dark = clamp(p.dark + (l ? -dt * 2.2 : dt / this.def.dark)); if (p.dark >= 1) p.kill('dark'); } else this.inDark = false;
      for (let k = this.cp + 1; k < this.def.cps.length; k++) { const c = this.def.cps[k]; if (!p.dead && Math.abs(p.x - c[0]) < 1.6 && Math.abs(p.y - c[1]) < 1.6 && p.st === 'ground') this.checkpoint(k); }
      this.def.step && this.def.step(this, dt);
      let T = p.dark; for (const e of this.ents) if (e.type === 'strider' && !e.off && e.kill) { const d = hyp(e.x - p.x, e.y - p.cy); T = Math.max(T, clamp(1.15 - d / 13) * (e.mode === 'hunt' ? 1 : .6)); } this.tension = damp(this.tension, Math.max(T, this.tens || 0), 2.5, dt);
      if (p.dead) { this.dieT -= dt; if (this.dieT < .55) this.fadeT = 1, this.fadeK = 5; if (this.dieT <= 0) { const s = this.saved; this.load(s.ch, s.cp, s.flags); return; } }
      this.fade = damp(this.fade, this.fadeT, this.fadeK, dt); this.box = damp(this.box, this.boxT, 1.6, dt); this.camStep(dt);
    }
    camStep(dt) {
      const c = this.cam, p = this.p; c.sh = damp(c.sh, 0, 3.2, dt); let x, y, z = this.def.z || 15, k = 2.6; const s = this.camSet;
      if (s) { x = s.x; y = s.y; z = (s.z ?? z) * this.cz; k = s.k ?? 1.2; }
      else {
        const lk = clamp(p.vx / 5, -1, 1); this.look = damp(this.look || 0, lk * 1.8 + Math.cos(p.lamp.ang) * (p.lamp.foc * 2.2 + .5), 1.3, dt); this.ly = damp(this.ly ?? 0, Math.sin(p.lamp.ang) * (p.lamp.on ? 1 + p.lamp.foc * 1.4 : 0), 1.6, dt); x = p.x + this.look; y = p.y + 2 + this.ly;
        for (const q of this.def.cams || []) if (p.x > q[0] && p.x < q[2] && p.y > q[1] && p.y < q[3]) { const o = q[4]; if (o.x != null) x = lerp(x, o.x, o.w ?? .5); if (o.y != null) y = lerp(y, o.y, o.w ?? .5); if (o.dy) y += o.dy; if (o.dx) x += o.dx; z = o.z || z; k = o.k || 1.7; }
        z *= this.zoom * (this.tall ? (z > 16 ? 1.16 : 1) : 1); const hh = z * .287, hw = hh * this.aspect; x = clamp(x, p.x - hw * .66, p.x + hw * .66); y = clamp(y, p.y + .9 - hh * .55, p.y + .9 + hh * .55); // she never leaves the picture
      }
      if (this.snapCam) { this.snapCam = false; this.look = this.ly = 0; c.x = x; c.y = y; c.z = z; } else { c.x = damp(c.x, x, k, dt); c.y = damp(c.y, y, k, dt); c.z = damp(c.z, z, k * .6, dt); }
    }
  }
  DZ.Game = Game;
})();

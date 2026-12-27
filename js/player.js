// The technician: movement, lamp and dying. Kinematic, sampled against the world.
(function () {
  const DZ = globalThis.DZ, { clamp, lerp, damp, dampAng, wrap, hyp } = DZ;
  const HW = .22, G = 21, JUMP = 7.9, RUN = 5, SNEAK = 1.7, STEP = .42;
  class Player {
    constructor(g, x, y) {
      Object.assign(this, { g, x, y, vx: 0, vy: 0, f: 1, st: 'ground', t: 0, h: 1.7, crouch: false, coy: 0, jbuf: 0, breath: 1, dark: 0, flares: 0, phase: 0, land: 0, fallY: y, on: null, wet: 0,
        lamp: { on: false, foc: 0, ang: 0, charge: 1, has: true }, hx: x, hy: y + 1.2, useT: 0, throwT: 0, lad: null, led: null, dead: null, push: 0, noGrab: 0, drop: 0, surf: false });
    }
    get cx() { return this.x; } get cy() { return this.y + (this.crouch ? .5 : .9); }
    set(st) { this.st = st; this.t = 0; }
    body(x, y, h = this.h) { // would the body be inside something here?
      const w = this.g.w, n = h > 1.2 ? 5 : 3; let hit = false;
      for (let i = 0; i <= n; i++) { const yy = y + lerp(STEP + .02, h - .03, i / n); for (const s of [-HW, HW]) { const b = w.blockedPt(x + s, yy); if (b) { hit = b; if (b === true) return true; } } }
      return hit;
    }
    floor(x, top, bot, through) { let b = null; for (const s of [-.17, 0, .17]) { const r = this.g.w.ground(x + s, top, bot, through); if (r && (!b || r.y > b.y)) b = r; } return b; }
    kill(why, dx = 0, dy = 0) { if (this.dead || this.g.god || this.st === 'script') return; this.dead = { why, dx, dy }; this.set('dead'); this.lamp.on = why === 'dark' ? false : this.lamp.on; this.g.died(why); }

    step(dt, inp) {
      const g = this.g, w = g.w; this.t += dt; this.noGrab -= dt; this.useT = Math.max(0, this.useT - dt); this.throwT = Math.max(0, this.throwT - dt); this.land = damp(this.land, 0, 9, dt); this.drop -= dt;
      this.jbuf = inp.jumpP ? (g.easy ? .19 : .13) : this.jbuf - dt;
      if (this.st === 'dead') { this.vx = damp(this.vx, 0, 2, dt); this.lamp.foc = 0; return; }
      const mx = clamp(inp.mx || 0, -1, 1), dir = mx > .25 ? 1 : mx < -.25 ? -1 : 0;
      // water under us?
      const wz = g.waterAt(this.x, this.y + .6), deep = wz ? wz.level - this.y : -9;
      if (wz && deep > 1.25 && this.st !== 'swim' && this.st !== 'mantle' && this.st !== 'script' && this.st !== 'ladder' && this.st !== 'hang') { if (this.vy < -3) g.fx('splash', this.x, wz.level, -this.vy); this.set('swim'); this.vy *= .35; this.crouch = false; this.h = 1.2; }
      this.wet = wz ? 1 : Math.max(0, this.wet - dt * .15);

      if (this.st === 'ground' || this.st === 'air') this.walkAir(dt, inp, mx, dir, wz, deep);
      else if (this.st === 'ladder') this.ladder(dt, inp, dir);
      else if (this.st === 'hang') this.hang(dt, inp, dir);
      else if (this.st === 'mantle') this.mantle(dt);
      else if (this.st === 'swim') this.swim(dt, inp, mx, dir, wz);
      if (this.st !== 'swim') this.breath = Math.min(1, this.breath + dt * .6);
      this.doLamp(dt, inp, dir);
      if (inp.useP && this.st !== 'mantle' && this.st !== 'hang') g.use();
      if (inp.flareP && this.flares > 0 && this.throwT <= 0 && this.st !== 'mantle') { this.flares--; this.throwT = .35; const a = this.lamp.ang, c = Math.cos(a), s = Math.sin(a); if (this.st !== 'ladder' && this.st !== 'hang') this.f = c >= 0 ? 1 : -1; g.throwFlare(this.hx, this.hy, c * 11.5 + this.vx * .4, s * 11.5 + 1.8); }
      if (this.y < w.b[1] + 1) this.kill('fall');
    }

    walkAir(dt, inp, mx, dir, wz, deep) {
      const g = this.g, w = g.w, gr = this.st === 'ground';
      // crouch
      const want = inp.down && gr; if (want && !this.crouch) { this.crouch = true; this.h = .98; } else if (!want && this.crouch && !this.body(this.x, this.y, 1.7)) { this.crouch = false; this.h = 1.7; }
      let max = this.crouch ? SNEAK : RUN; if (wz && deep > .3) max *= lerp(1, .5, clamp(deep - .3)); if (this.useT > 0) max *= .2;
      const tv = mx * max * (g.slow || 1), acc = gr ? (Math.abs(tv) > Math.abs(this.vx) && tv * this.vx >= 0 ? 24 : 30) : 15;
      this.vx += clamp(tv - this.vx, -acc * dt, acc * dt);
      const aim = Math.cos(this.lamp.ang) >= 0 ? 1 : -1;
      if (dir) this.f = dir; else if (gr && this.lamp.on && inp.aimed) this.f = aim;
      // ladders
      if ((inp.up || (inp.down && gr)) && this.noGrab <= 0) for (const l of g.ladders) if (Math.abs(this.x - l.x) < .5) {
        if (inp.up && this.y < l.y1 - .1 && this.y >= l.y0 - .3 || inp.down && this.y > l.y0 + .5 && this.y <= l.y1 + .15) { this.lad = l; this.set('ladder'); this.vx = this.vy = 0; this.crouch = false; this.h = 1.7; if (inp.down) this.y = Math.min(this.y, l.y1 - .35); return; }
      }
      // jump
      if (gr) this.coy = g.easy ? .15 : .09; else this.coy -= dt;
      if (this.jbuf > 0 && this.coy > 0 && !this.crouch) { this.vy = JUMP * (wz && deep > .5 ? .8 : 1); this.set('air'); this.coy = 0; this.jbuf = 0; this.fallY = this.y; g.fx('jump', this.x, this.y); if (this.on && this.on.vx) this.vx += this.on.vx * .7; this.on = null; }
      else if (this.jbuf > 0 && gr && this.crouch && this.on && this.on.plat) { this.drop = .22; this.jbuf = 0; this.y -= .02; this.set('air'); }
      if (this.st === 'air') { const cut = this.vy > 0 && !inp.jump ? 1.9 : this.vy < 1.5 && this.vy > -1.5 ? .8 : 1; this.vy = Math.max(-19, this.vy - G * cut * dt); }
      // carried by lifts
      if (this.st === 'ground' && this.on && this.on.moved) { this.x += this.on.dx || 0; this.y += this.on.dy || 0; }
      // sideways
      let nx = this.x + this.vx * dt; this.push = 0;
      if (Math.abs(this.vx) > .001) {
        const b = this.body(nx, this.y);
        if (b) {
          if (b.push && gr && dir && this.body(this.x, this.y) !== b) { const v = dir * 1.45, k = g.shove(b, v * dt); this.push = dir; this.vx = k ? v : 0; nx = this.x + k; }
          else if (gr && !this.body(nx, this.y + STEP) && this.floor(nx, this.y + STEP, this.y)) { /* a step: let the floor lift us */ }
          else { nx = this.x; if (Math.abs(this.vx) > 3 && gr) this.land = Math.max(this.land, .3); this.vx = 0; }
        }
      } else if (this.body(this.x, this.y) && !this.dead) { const [gx] = w.grad(this.x, this.y + .9); nx = this.x + gx * .03; }
      this.x = nx;
      // up and down
      if (this.st === 'air') {
        let ny = this.y + this.vy * dt;
        if (this.vy <= 0) {
          const f = this.floor(this.x, this.y + .03, ny, this.drop > 0);
          if (f) {
            const v = -this.vy; ny = f.y; const fall = this.fallY - ny; this.vy = 0; this.on = f.who; if (this.on && !('y1' in this.on)) this.on.plat = true; this.set('ground'); this.y = ny;
            if (fall > 7.5 && !(wz && deep > .8)) return this.kill('fall');
            this.land = clamp(v / 11, .15, 1.2); g.fx('land', this.x, ny, v); if (fall > 4.2) { this.useT = .3; g.shake(.25); }
          }
        } else if (w.blockedPt(this.x - .12, ny + this.h) || w.blockedPt(this.x + .12, ny + this.h)) { this.vy = -.5; ny = this.y; }
        this.y = ny; this.fallY = Math.max(this.fallY, this.y);
        if (this.st === 'air' && this.vy < 5.5) this.tryLedge(inp, dir, 2.1);
      } else {
        const f = this.floor(this.x, this.y + STEP, this.y - (Math.abs(this.vx) > .1 ? .3 : .12));
        if (f) { this.y = f.y > this.y ? Math.min(f.y, this.y + 5 * dt + .001) : f.y; this.on = f.who; if (this.on && !('y1' in this.on)) this.on.plat = true; } else { this.set('air'); this.on = null; this.fallY = this.y; }
        const v = Math.abs(this.vx), p0 = this.phase; this.phase += v * dt / (this.crouch ? 1.05 : lerp(1.25, 2.25, clamp((v - 1.5) / 3)));
        if (v > .4 && Math.floor(p0 * 2 + .5) !== Math.floor(this.phase * 2 + .5)) g.fx('step', this.x, this.y, v, wz && deep > .02 ? 1 : 0);
      }
    }

    tryLedge(inp, dir, reach) {
      if (this.noGrab > 0 || !(dir || inp.up) || inp.down) return; const w = this.g.w, d = dir || this.f, hx = this.x + d * (HW + .2); let top = null, who = null;
      const y1 = this.y + reach, y0 = this.y + .45;
      if (!w.solidAt(hx, y1)) for (let y = y1; y > y0; y -= .06) if (w.solidAt(hx, y - .06)) { let a = y - .06, b = y; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; w.solidAt(hx, m) ? a = m : b = m; } top = b; break; }
      for (const p of w.plats) if (p.on !== false && !p.nohang && p.y < y1 && p.y > y0 && (top == null || p.y > top) && hx > p.x0 && hx < p.x1 && (this.x < p.x0 + .1 || this.x > p.x1 - .1 || ((inp.up || inp.jump) && this.vy < 3.5))) { top = p.y; who = p; }
      for (const r of w.dyn) if (r.on && !r.nohang && r.y1 < y1 && r.y1 > y0 && (top == null || r.y1 > top) && hx > r.x0 && hx < r.x1) { top = r.y1; who = r; }
      if (top == null || w.blockedPt(hx, top + .3) || w.blockedPt(hx + d * .15, top + .95) || w.blockedPt(this.x, Math.max(top + .5, this.y + 1.6))) return;
      const under = who && !('y1' in who) && this.x > who.x0 + .1 && this.x < who.x1 - .1;
      this.led = { x0: this.x, y0: this.y, x1: under ? this.x + d * .12 : hx + d * .22, y1: top, d, ex: this.x + d * HW, who, low: top - this.y < 1.25 }; this.f = d; this.vx = 0;
      if (this.st === 'swim') this.g.fx('splash', this.x, this.y + 1.2, 3);
      if (this.led.low) { this.set('mantle'); this.vy = 0; } else { this.set('hang'); this.vy = 0; this.g.fx('grab', hx, top); }
    }
    hang(dt, inp, dir) {
      const L = this.led; if (L.who && L.who.on === false) { this.set('air'); this.fallY = this.y; return; }
      if (L.who && L.who.moved) { for (const k of ['x0', 'x1', 'ex']) L[k] += L.who.dx || 0; L.y1 += L.who.dy || 0; }
      this.y = damp(this.y, L.y1 - 1.88, 16, dt); this.x = L.ex - L.d * HW; this.fallY = this.y;
      if (inp.down || dir === -L.d && this.t > .15) { this.noGrab = .35; this.set('air'); this.vy = 0; if (dir === -L.d && inp.jump) { this.vy = JUMP * .8; this.vx = dir * 4; } return; }
      if (this.t > .16 && (inp.up || inp.jump || dir === L.d)) { L.x0 = this.x; L.y0 = this.y; this.set('mantle'); this.g.fx('mantle', this.x, L.y1); }
    }
    mantle(dt) {
      const L = this.led, D = L.low ? .34 : .62, u = clamp(this.t / D); if (L.who && L.who.moved) { L.x1 += L.who.dx || 0; L.y1 += L.who.dy || 0; }
      this.y = lerp(L.y0, L.y1, DZ.smooth(0, .8, u)); this.x = lerp(L.x0, L.x1, DZ.smooth(.45, 1, u));
      if (u >= 1) { this.x = L.x1; this.y = L.y1; this.vx = L.d * 1.2; this.vy = 0; this.on = L.who; this.fallY = this.y; this.set('ground'); this.h = 1.7; if (this.body(this.x, this.y, 1.7)) { this.crouch = true; this.h = .98; } }
    }
    ladder(dt, inp, dir) {
      const l = this.lad, v = inp.up ? 2.9 : inp.down ? -3.4 : 0; this.x = damp(this.x, l.x, 14, dt); this.y += v * dt; this.phase += v * dt * .8; this.fallY = this.y;
      if (v && Math.floor(this.phase * 2) !== Math.floor((this.phase - v * dt * .8) * 2)) this.g.fx('rung', this.x, this.y);
      if (this.y >= l.y1) { this.y = l.y1; this.set('ground'); this.noGrab = .3; return; }
      const f = v < 0 && this.floor(this.x, this.y + .1, this.y - .02, true); if (f || this.y < l.y0) { this.y = f ? f.y : l.y0; this.set(f ? 'ground' : 'air'); this.noGrab = .2; return; }
      if (inp.jumpP && dir) { this.f = dir; this.vx = dir * 4.4; this.vy = JUMP * .72; this.jbuf = 0; this.noGrab = .3; this.set('air'); }
      else if (dir && !inp.up && !inp.down && this.t > .25) { const f2 = this.floor(this.x + dir * .5, this.y + .3, this.y - .5); if (f2 && !this.body(this.x + dir * .5, f2.y)) { this.vx = dir * 2; this.noGrab = .3; this.f = dir; this.x += dir * .1; this.set('air'); this.vy = 0; } }
    }
    swim(dt, inp, mx, dir, wz) {
      const g = this.g, w = g.w; if (!wz) { this.set('air'); this.fallY = this.y; this.h = 1.7; return; }
      const top = wz.level - 1.12, at = this.y > top - .22; this.surf = at;
      let ty = inp.up || inp.jump ? 3 : inp.down ? -3.2 : at ? 0 : .25; const tx = mx * (at ? 3 : 3.3);
      this.vx = damp(this.vx, tx, 5, dt); this.vy = damp(this.vy, ty, 5, dt); if (dir) this.f = dir;
      if (this.y > top && this.vy > 0) this.vy = Math.min(this.vy, (top - this.y) * 8 + (wz.v || 0)); if (at && !inp.down) this.vy = damp(this.vy, (top - this.y) * 7 + (wz.v || 0), 10, dt);
      if ((inp.jumpP || inp.up || dir) && at && this.t > .15) { this.tryLedge({ up: true }, dir || this.f, 2.95); if (this.st !== 'swim') return; }
      const r = .3; let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
      for (const [ox, oy] of [[0, .35], [0, 1]]) { const d = w.dist(nx + ox, ny + oy); if (d < r) { const [gx, gy] = w.grad(nx + ox, ny + oy); nx += gx * (r - d); ny += gy * (r - d); } }
      if (w.blockedPt(nx, ny + .6) || w.blockedPt(nx + Math.sign(this.vx) * .25, ny + .6)) nx = this.x; this.x = nx; this.y = ny; this.fallY = this.y;
      this.phase += (hyp(this.vx, this.vy) * .32 + .25) * dt;
      const under = wz.level - (this.y + 1.05) > .25; this.breath = clamp(this.breath + (under ? -dt / 15 : dt * .8)); if (under && Math.random() < dt * 5) g.fx('bubble', this.x + this.f * .2, this.y + 1.1);
      if (this.breath <= 0) return this.kill('drown');
      const f = this.floor(this.x, this.y + .2, this.y - .05, true); if (wz.level - this.y < 1.1 && f) { this.set('ground'); this.h = 1.7; this.y = f.y; }
    }
    doLamp(dt, inp, dir) {
      const L = this.lamp, g = this.g, sx = this.x + this.f * .06, sy = this.y + (this.crouch ? .72 : this.st === 'swim' ? .75 : 1.24);
      let ta = L.ang; if (inp.aimed) { ta = Math.atan2(inp.ay - sy, inp.ax - sx); } else if (inp.aimA != null) ta = inp.aimA; else { const lift = inp.up ? .7 : 0; ta = this.f > 0 ? lift : Math.PI - lift; }
      L.ang = dampAng(L.ang, ta, inp.aimed ? 26 : 9, dt);
      if (this.st === 'hang' || this.st === 'mantle' || this.st === 'ladder') { /* lamp hangs from the belt but still points */ }
      const c = Math.cos(L.ang), s = Math.sin(L.ang); let r = .52; r = Math.min(r, Math.max(.05, g.w.ray(sx, sy, c, s, .7) - .12)); this.hx = sx + c * r; this.hy = sy + s * r;
      if (!L.has) { L.on = false; L.foc = 0; return; }
      if (inp.lampP) { if (!L.on && g.lampMode === 'weak' && L.charge < .15) g.fx('lampfail', this.hx, this.hy); else { L.on = !L.on; g.fx('lamp', this.hx, this.hy, L.on ? 1 : 0); } }
      if (inp.foc && !L.on && !(g.lampMode === 'weak' && L.charge < .15)) { L.on = true; g.fx('lamp', this.hx, this.hy, 1); }
      L.foc = damp(L.foc, inp.foc && L.on ? 1 : 0, 9, dt);
      if (g.lampMode === 'weak') { if (L.on) { L.charge -= dt / 2.6; if (L.charge <= 0) { L.charge = 0; L.on = false; g.fx('lampfail', this.hx, this.hy); } } else L.charge = Math.min(1, L.charge + dt / 4); } else L.charge = 1;
    }
  }
  DZ.Player = Player;
})();

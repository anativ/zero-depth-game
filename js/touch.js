// Phones and tablets. The left thumb walks, a finger on the picture points the lamp there (hold to focus), buttons do the rest.
(function () {
  const DZ = globalThis.DZ, { clamp } = DZ, R = 50, HOLD = 170, LINGER = 2.4;
  class Touch {
    constructor(stage, canvas, opt) { // opt: playing(), first(), wake(), target(x, y): is there something to light under this finger?
      Object.assign(this, { stage, canvas, opt, mx: 0, my: 0, mv: null, am: null, press: {}, held: {}, ang: null, left: 0, rest: { x: 90, y: 90 } });
      this.base = document.getElementById('stickL'); this.ring = document.getElementById('stickR'); this.bulb = document.querySelector('#pad [data-k=lamp]');
      stage.addEventListener('touchstart', e => this.start(e), { passive: false }); stage.addEventListener('touchmove', e => this.move(e), { passive: false }); for (const n of ['touchend', 'touchcancel']) stage.addEventListener(n, e => this.end(e));
      for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k, up = e => { e.preventDefault(); this.held[k] = false; b.classList.remove('down'); }; b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); opt.wake(); this.press[k] = this.held[k] = true; b.classList.add('down'); }, { passive: false }); b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); }
    }
    // where the walking stick lives: under the picture when upright, the lower left corner when sideways
    stickZone(x, y) { const v = this.view, s = this.stage; return this.upright ? y > v.bottom - 6 && x < s.clientWidth * .52 : x < s.clientWidth * .36 && y > s.clientHeight * .44 && !(this.opt.target(x, y) && Math.hypot(x - this.rest.x, y - this.rest.y) > 66); }
    place(view, upright, inset) { this.view = view; this.upright = upright; const w = this.stage.clientWidth, h = this.stage.clientHeight; this.rest = upright ? { x: w * .25, y: Math.min(h - 84, view.bottom + (h - view.bottom) * .54) } : { x: Math.max(88, inset + 74), y: h - 86 }; this.draw(); }
    start(e) {
      this.opt.wake(); if (!this.opt.playing()) return; this.opt.first(); let used = false;
      for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('button')) continue; used = true; const x = t.clientX, y = t.clientY; if (!this.mv && this.stickZone(x, y)) this.mv = { id: t.identifier, x, y }; else if (!this.am && y >= this.view.top && y <= this.view.bottom) this.am = { id: t.identifier, x, y, at: performance.now() }; }
      if (used) e.preventDefault(); this.draw(); // a touch on a button must stay a tap
    }
    move(e) {
      for (const t of e.changedTouches) { const x = t.clientX, y = t.clientY, m = this.mv; if (m && t.identifier === m.id) { let dx = x - m.x, dy = y - m.y; const d = Math.hypot(dx, dy); if (d > R) { m.x += dx * (1 - R / d); m.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; } this.mx = dx / R; this.my = dy / R; } if (this.am && t.identifier === this.am.id) { this.am.x = x; this.am.y = y; } }
      if (this.mv || this.am) e.preventDefault(); this.draw();
    }
    end(e) { for (const t of e.changedTouches) { if (this.mv && t.identifier === this.mv.id) { this.mv = null; this.mx = this.my = 0; } if (this.am && t.identifier === this.am.id) { this.am = null; this.left = LINGER; } } this.draw(); }
    drop() { this.mv = this.am = null; this.mx = this.my = this.left = 0; for (const k in this.held) this.held[k] = false; this.draw(); }
    get focus() { return !!this.am && performance.now() - this.am.at > HOLD; }
    draw() { const o = this.mv || this.rest, a = this.base, b = this.ring; a.style.transform = `translate(${o.x}px,${o.y}px)`; a.classList.toggle('on', !!this.mv); a.firstElementChild.style.transform = `translate(${this.mx * 34}px,${this.my * 34}px)`; b.style.opacity = this.am ? 1 : 0; if (this.am) b.style.transform = `translate(${this.am.x}px,${this.am.y}px)`; }
    // fill in this frame's input
    read(i, g, toWorld, dt) {
      const ax = Math.abs(this.mx), ay = Math.abs(this.my); i.mx = ax > .24 ? Math.sign(this.mx) * clamp((ax - .1) / .62) : 0; i.up = this.my < -.5 && ay > ax * .8; i.down = this.my > .55 && ay > ax * 1.15; i.jump = !!this.held.jump; i.foc = this.focus && g.p.lamp.on; this.ring.classList.toggle('hot', i.foc); this.bulb.classList.toggle('want', this.focus && !g.p.lamp.on && g.p.lamp.has); // never lights the lamp by itself: in some places that is fatal
     
      if (this.am) { let [x, y] = toWorld(this.am.x, this.am.y), best = 1.5; const fx = x, fy = y; for (const e of g.ents) { const cell = e.type === 'cell' && !e.done, d = cell || e.type === 'bloom' ? Math.hypot(e.x - fx, e.y - fy) : 9; if (d < best) { best = d; x = e.x; y = e.y + (cell ? 0 : .35); } } i.aimed = true; i.ax = x; i.ay = y; this.ang = Math.atan2(y - g.p.hy, x - g.p.hx); } // fingers are wide: snap to what they are on
      else if (this.left > 0) { this.left -= dt * (i.mx && i.mx * Math.cos(this.ang) < 0 ? 9 : 1); i.aimA = this.ang; }
      return i;
    }
  }
  DZ.Touch = Touch;
})();

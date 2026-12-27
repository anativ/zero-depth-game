// Depth Zero — core: maths, noise, the solid world and its distance field. No DOM, no THREE: runs in Node too.
(function () {
  const DZ = globalThis.DZ = globalThis.DZ || {};
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const dampAng = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
  const hyp = Math.hypot;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
  const polyY = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], (x - a[0]) / Math.max(1e-6, b[0] - a[0])); }
    return pts[pts.length - 1][1];
  };

  // Everything is solid rock or steel unless a space opens it. Blocks put matter back inside spaces.
  const RES = 8;
  class World {
    constructor(def) {
      this.b = def.b; this.spaces = def.spaces; this.blocks = def.blocks || []; this.plats = (def.plats || []).map(p => ({ ...p }));
      this.dyn = [];
      const [x0, , x1] = this.b, n = Math.ceil(x1 - x0) + 1;
      this.bs = Array.from({ length: n }, () => []); this.bb = Array.from({ length: n }, () => []);
      const put = (arr, o, a, b) => { for (let i = Math.max(0, Math.floor(a - x0)); i <= Math.min(n - 1, Math.floor(b - x0)); i++) arr[i].push(o); };
      for (const s of this.spaces) { if (s.f) { s.x0 = s.f[0][0]; s.x1 = s.f[s.f.length - 1][0]; s.y0 = Math.min(...s.f.map(p => p[1])); s.y1 = Math.max(...s.c.map(p => p[1])); } put(this.bs, s, s.x0, s.x1); }
      for (const s of this.blocks) put(this.bb, s, s.x0, s.x1);
      this.field();
    }
    solidAt(x, y) {
      const i = Math.floor(x - this.b[0]); if (i < 0 || i >= this.bs.length) return true;
      let open = false;
      for (const s of this.bs[i]) if (x >= s.x0 && x <= s.x1 && (s.f ? y >= polyY(s.f, x) && y <= polyY(s.c, x) : y >= s.y0 && y <= s.y1)) { open = true; break; }
      if (!open) return true;
      for (const s of this.bb[i]) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) return true;
      return false;
    }
    spaceAt(x, y) {
      const i = Math.floor(x - this.b[0]); if (i < 0 || i >= this.bs.length) return null;
      for (const s of this.bs[i]) if (x >= s.x0 && x <= s.x1 && (s.f ? y >= polyY(s.f, x) && y <= polyY(s.c, x) : y >= s.y0 && y <= s.y1)) return s;
      return null;
    }
    field() {
      const [x0, y0, x1, y1] = this.b, W = this.W = Math.ceil((x1 - x0) * RES), H = this.H = Math.ceil((y1 - y0) * RES), N = W * H;
      const occ = new Uint8Array(N);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) occ[j * W + i] = this.solidAt(x0 + (i + .5) / RES, y0 + (j + .5) / RES) ? 1 : 0;
      const edt = want => {
        const INF = 1e9, g = new Float32Array(N), n = Math.max(W, H), f = new Float32Array(n), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
        for (let i = 0; i < N; i++) g[i] = occ[i] === want ? 0 : INF;
        const pass = m => {
          let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
          for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
          k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
        };
        for (let i = 0; i < W; i++) { for (let j = 0; j < H; j++) f[j] = g[j * W + i]; pass(H); for (let j = 0; j < H; j++) g[j * W + i] = d[j]; }
        for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) f[i] = g[j * W + i]; pass(W); for (let i = 0; i < W; i++) g[j * W + i] = Math.sqrt(d[i]); }
        return g;
      };
      const a = edt(1), b = edt(0), s = this.sdf = new Float32Array(N);
      for (let i = 0; i < N; i++) s[i] = clamp(occ[i] ? -(b[i] - .5) / RES : (a[i] - .5) / RES, -30, 30);
      // caves have slopes the raster can only stair-step: near them, measure to the real line
      const seg = []; for (const c of this.spaces) if (c.f) for (const p of [c.f, c.c]) for (let i = 1; i < p.length; i++) seg.push([...p[i - 1], ...p[i]]);
      if (seg.length) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, o = Math.abs(s[k]); if (o > .9) continue; const x = x0 + (i + .5) / RES, y = y0 + (j + .5) / RES; let m = 9; for (const g of seg) { if (x < g[0] - 1 || x > g[2] + 1) continue; const dx = g[2] - g[0], dy = g[3] - g[1], u = clamp(((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy)), d = hyp(g[0] + dx * u - x, g[1] + dy * u - y); if (d < m) m = d; } if (Math.abs(m - o) < .16) s[k] = occ[k] ? -m : m; }
    }
    dist(x, y) {
      const W = this.W, H = this.H; let u = (x - this.b[0]) * RES - .5, v = (y - this.b[1]) * RES - .5;
      u = u < 0 ? 0 : u > W - 1.001 ? W - 1.001 : u; v = v < 0 ? 0 : v > H - 1.001 ? H - 1.001 : v;
      const i = u | 0, j = v | 0, fx = u - i, fy = v - j, k = j * W + i, s = this.sdf;
      return (s[k] * (1 - fx) + s[k + 1] * fx) * (1 - fy) + (s[k + W] * (1 - fx) + s[k + W + 1] * fx) * fy;
    }
    grad(x, y) { const e = .2, gx = this.dist(x + e, y) - this.dist(x - e, y), gy = this.dist(x, y + e) - this.dist(x, y - e), l = hyp(gx, gy) || 1; return [gx / l, gy / l]; }
    raySt(x, y, dx, dy, max) {
      let t = 0;
      for (let i = 0; i < 96 && t < max; i++) { const d = this.dist(x + dx * t, y + dy * t); if (d < .02) return t; t += d > .06 ? d * .96 : .05; }
      return t < max ? t : max;
    }
    ray(x, y, dx, dy, max, ignore) {
      let t = this.raySt(x, y, dx, dy, max);
      for (const r of this.dyn) if (r.on && r !== ignore && !r.clear) { const h = rayRect(x, y, dx, dy, r); if (h < t) t = h; }
      return t;
    }
    los(x0, y0, x1, y1, slack = .15) { const dx = x1 - x0, dy = y1 - y0, l = hyp(dx, dy); return l < .01 || this.ray(x0, y0, dx / l, dy / l, l) >= l - slack; }
    // highest standable surface at x between yTop and yBot; one-way platforms and movers count
    ground(x, yTop, yBot, through) {
      let best = -Infinity, who = null;
      if (!this.solidAt(x, yTop)) {
        for (let y = yTop; y > yBot - .05; y -= .05) if (this.solidAt(x, y - .05)) { let a = y - .05, b = y; for (let k = 0; k < 10; k++) { const m = (a + b) / 2; this.solidAt(x, m) ? a = m : b = m; } if (b >= yBot - .002) best = b; break; }
      }
      if (!through) for (const p of this.plats) if (p.on !== false && x > p.x0 - .12 && x < p.x1 + .12 && p.y <= yTop && p.y >= yBot && p.y > best) { best = p.y; who = p; }
      for (const r of this.dyn) if (r.on && x > r.x0 - .12 && x < r.x1 + .12 && r.y1 <= yTop && r.y1 >= yBot && r.y1 > best) { best = r.y1; who = r; }
      return best === -Infinity ? null : { y: best, who };
    }
    blockedPt(x, y) { if (this.solidAt(x, y)) return true; for (const r of this.dyn) if (r.on && x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return r; return false; }
  }
  function rayRect(x, y, dx, dy, r) {
    let t0 = 0, t1 = Infinity;
    if (Math.abs(dx) < 1e-9) { if (x < r.x0 || x > r.x1) return Infinity; } else { let a = (r.x0 - x) / dx, b = (r.x1 - x) / dx; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
    if (Math.abs(dy) < 1e-9) { if (y < r.y0 || y > r.y1) return Infinity; } else { let a = (r.y0 - y) / dy, b = (r.y1 - y) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
    return t0 <= t1 ? t0 : Infinity;
  }
  function ik(ax, ay, bx, by, l1, l2, bend) { // two-bone, returns the middle joint and the clamped end
    let dx = bx - ax, dy = by - ay, d = hyp(dx, dy) || 1e-4; const m = (l1 + l2) * .999;
    if (d > m) { dx *= m / d; dy *= m / d; d = m; }
    const lo = Math.abs(l1 - l2) + 1e-3; if (d < lo) { dx *= lo / d; dy *= lo / d; d = lo; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [ax + dx / d * a - dy / d * h * bend, ay + dy / d * a + dx / d * h * bend, ax + dx, ay + dy];
  }
  Object.assign(DZ, { clamp, lerp, smooth, damp, dampAng, wrap, hyp, rng, hash, noise1, polyY, World, rayRect, ik, RES });
})();

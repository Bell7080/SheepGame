// 파츠 그림을 뼈대에 붙여 움직이는 작은 엔진. 스파인처럼 뼈와 가중치로 그물을 휘고,
// 라이브2D처럼 얼굴 조각마다 깊이를 줘 고개를 돌린다. 머리카락과 꼬리는 스프링으로 늦게 따라온다.
export const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const EASE = { lin: k => k, in: k => k * k * k, out: k => 1 - (1 - k) ** 3, io: smooth, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, el: k => k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 14) };
// 2×3 행렬 [a b c d e f]: x' = a x + c y + e
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const local = (px, py, x, y, r, sx, sy) => { const c = Math.cos(r), s = Math.sin(r); const a = c * sx, b = s * sx, d = -s * sy, e = c * sy; return [a, b, d, e, px + x - a * px - d * py, py + y - b * px - e * py]; };

export class Rig {
  // 같은 그림을 여럿 세울 때는 이미 만든 그물(from)을 나눠 쓴다
  constructor(def, meta, from) {
    this.d = def; this.meta = meta; this.t = Math.random() * 9; this.bones = {}; this.order = [];
    const wait = [...def.bones], sorted = []; while (wait.length) { const i = wait.findIndex(b => !b[1] || sorted.some(q => q[0] === b[1])); if (i < 0) throw Error('뼈 부모 없음 ' + def.name + ' ' + wait[0]); sorted.push(...wait.splice(i, 1)); } def.bones = sorted;
    for (const [n, p, x, y] of def.bones) { this.bones[n] = { n, p, x, y, m: [1, 0, 0, 1, 0, 0] }; this.order.push(n); }
    this.str = (def.strands || []).map(s => ({ ...s, q: s.pts.map(p => ({ x: p[0], y: p[1], vx: 0, vy: 0 })) }));
    this.field = from ? from.field : meta.f && this.readField(meta.f); this.parts = from ? from.parts.map(p => ({ ...p, out: new Float32Array(p.out.length) })) : meta.parts.map(p => this.mesh(p));
    this.act = 'idle'; this.at = 0; this.pose = {}; this.from = {}; this.fade = 1; this.expr = def.exprs.idle; this.exprName = 'idle'; this.pop = 1; this.look = [0, 0]; this.lookT = [0, 0];
    this.pos = [0, 0]; this.scale = 1; this.flip = 1; this.tint = 0; this.explode = 0; this.explodeT = 0; this.nextBlink = 1.5; this.fx = []; this.front = null; this.warm = false;
  }
  // 그림 전체에 하나로 이어진 지도. 머리를 따라가는 정도(h)와 깊이(z)를 자리로 찾는다. 겹친 파츠가 같은 값을 써서 고개를 돌려도 틈이 없다
  readField(f) {
    const C = []; for (let c = 35; c < 127; c++) if (!'\\`"\'<'.includes(String.fromCharCode(c))) C.push(c); const N = C.length - 1, inv = new Map(C.map((c, i) => [c, i / N])), dec = t => Float32Array.from(t, q => inv.get(q.charCodeAt(0))), h = dec(f.h), z = f.z && dec(f.z), hh = h.length / f.w;
    return (x, y) => { const u = clamp(x / f.s, 0, f.w - 1.001), v = clamp(y / f.s, 0, hh - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * f.w + i, g = q => lerp(lerp(q[k], q[k + 1], a), lerp(q[k + f.w], q[k + f.w + 1], a), b); return [g(h), z ? g(z) * 15 : 0]; };
  }
  // 뼈가 매달린 몸통 마디(머리, 가슴, 골반, 몸)를 찾는다
  anchor(n) { const s = (this.d.strands || []).find(q => n.startsWith(q.name) && /^\d+$/.test(n.slice(q.name.length))); if (s) return this.anchor(s.parent); while (n && !['head', 'chest', 'hip', 'body', 'root'].includes(n)) n = this.bones[n].p; return n || 'root'; }
  mesh(p) {
    const s = this.meta.scale, w = p.w / s, h = p.h / s, step = this.d.cell || 20, nx = Math.max(1, Math.ceil(w / step)), ny = Math.max(1, Math.ceil(h / step)), b = this.d.bind[p.name] ?? this.d.bind[p.group] ?? 'head';
    const base = p.name.replace(/[LR]$/, ''), V = [], W = [], uv = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = p.x + w * i / nx, y = p.y + h * j / ny; V.push(x, y); uv.push((p.u + p.w * i / nx) / this.meta.aw, (p.v + p.h * j / ny) / this.meta.ah); W.push(this.weights(b, x, y));
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
    const z = this.d.depth?.[p.name] ?? this.d.depth?.[base] ?? this.d.depth?.[p.group];
    let F = null; if (this.field) { // 정점마다 [머리 정도, 깊이, 팔다리 뿌리의 머리 정도]
      const lim = W[0][0][0], a = this.anchor(lim), limb = typeof b === 'string' && b !== a && a !== 'head' && this.bones[b], rt = limb ? this.field(limb.x, limb.y)[0] : -1, dz = p.group === 'mouth' ? (z ?? 8) - (this.d.depth?.face ?? 4) : null; F = new Float32Array(V.length / 2 * 3);
      for (let i = 0; i < V.length / 2; i++) { const [h, q] = this.field(V[i * 2], V[i * 2 + 1]); F[i * 3] = h; F[i * 3 + 1] = q + (dz === null ? 0 : dz * .5); F[i * 3 + 2] = rt; }
      W.forEach(l => l.forEach(q => q.push(this.anchor(q[0]))));
    }
    return { ...p, F, base, V, W, uv, ix, z, n: V.length / 2, cx: p.x + w / 2, cy: p.y + h / 2, out: new Float32Array(V.length) };
  }
  weights(b, x, y) {
    if (typeof b === 'string') return [[b, 1]];
    if (b.m) { for (const q of b.m) if (x >= q.lat[0] && x <= q.lat[1]) return this.weights(q, x, y); return [[b.b, 1]]; }
    let names, pts, r = b.r || 40;
    if (b.s) { const s = this.d.strands.find(q => q.name === b.s); names = [s.parent, ...s.pts.slice(0, -1).map((_, i) => s.name + i)]; pts = [null, ...s.pts]; }
    else { names = b.c; pts = [null, ...b.c.slice(1).map(n => { const q = this.d.bones.find(z => z[0] === n); return [q[2], q[3]]; })]; const f = this.d.bones.find(z => z[0] === b.c[0]); pts.first = [f[2], f[3]]; }
    const w = names.map((_, i) => i ? 0 : 1);
    if (b.s) { // 가닥: 말려 있어도 헷갈리지 않게, 가장 가까운 자리까지 가닥을 따라 잰 길이로 나눈다
      const q = pts.slice(1), arc = [0]; let best = 1e9, along = 0;
      for (let i = 0; i < q.length - 1; i++) { const ux = q[i + 1][0] - q[i][0], uy = q[i + 1][1] - q[i][1], L = Math.hypot(ux, uy) || 1, u = ((x - q[i][0]) * ux + (y - q[i][1]) * uy) / L, v = clamp(u, i ? 0 : -1e3, L), D = Math.hypot(x - q[i][0] - ux / L * v, y - q[i][1] - uy / L * v); if (D < best) { best = D; along = arc[i] + v; } arc.push(arc[i] + L); }
      for (let i = 1; i < names.length; i++) { const k = smooth((along - arc[i - 1] + r * (b.pre ?? 1)) / (r * (1 + (b.pre ?? 1)))); for (let j = 0; j < i; j++) w[j] *= 1 - k; w[i] = k; }
      return names.map((n, i) => [n, w[i]]).filter(q => q[1] > .002);
    }
    for (let i = 1; i < names.length; i++) {
      const p = pts[i], prev = i > 1 ? pts[i - 1] : pts.first, next = pts[i + 1];
      let dx = 0, dy = 0; for (const [a, c] of [[prev, p], [p, next]]) if (a && c) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; dx += (c[0] - a[0]) / l; dy += (c[1] - a[1]) / l; }
      const l = Math.hypot(dx, dy) || 1, d = ((x - p[0]) * dx + (y - p[1]) * dy) / l, k = smooth((d + r * (b.pre ?? 1)) / (r * (1 + (b.pre ?? 1))));
      for (let j = 0; j < i; j++) w[j] *= 1 - k; w[i] = k;
    }
    return names.map((n, i) => [n, w[i]]).filter(q => q[1] > .002);
  }
  play(a, force) {
    if (!this.d.acts[a] || (this.act === a && !force && a === 'idle')) return;
    this.from = { ...this.pose }; this.fade = 0; this.act = a; this.at = 0; this.fired = new Set(); this.front = null; if (a === 'idle') this.setExpr('idle');
  }
  setExpr(n) { if (this.exprName === n) return; const o = this.expr; this.exprName = n; const e = this.expr = this.d.exprs[n]; if (!o || o.eye !== e.eye || o.mouth !== e.mouth) this.pop = 0; }
  sample(A, t) {
    const K = A.keys; let i = 0; while (i < K.length - 1 && K[i + 1].t <= t) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)], k = b === a ? 1 : EASE[b.e || 'io'](clamp((t - a.t) / (b.t - a.t), 0, 1)), o = {};
    for (const q of new Set([...Object.keys(a.p || {}), ...Object.keys(b.p || {})])) { const d = /\.s[xy]$/.test(q) ? 1 : 0; o[q] = lerp(a.p?.[q] ?? d, b.p?.[q] ?? d, k); }
    return o;
  }
  update(dt) {
    dt = Math.min(dt, .05); this.t += dt; this.at += dt; const A = this.d.acts[this.act];
    let t = this.at; if (A.loop && t > A.loop[1]) { const L = A.loop[1] - A.loop[0]; t = A.loop[0] + (t - A.loop[0]) % L; }
    for (const [i, k] of A.keys.entries()) if (this.at >= k.t && !this.fired?.has(i)) { (this.fired ??= new Set()).add(i); if (k.x) this.setExpr(k.x); if ('front' in k) this.front = k.front; for (const f of k.fx || []) this.fx.push({ ...f, t: 0 }); }
    if (!A.loop && this.at >= A.keys.at(-1).t && this.act !== 'idle' && !A.hold) { this.play('idle'); }
    const cur = this.sample(this.d.acts[this.act], this.act === 'idle' ? 0 : A.loop ? t : this.at); this.fade = Math.min(1, this.fade + dt / .14); const f = smooth(this.fade), P = {};
    for (const q of new Set([...Object.keys(cur), ...(f < 1 ? Object.keys(this.from) : [])])) { const d = /\.s[xy]$/.test(q) ? 1 : 0; P[q] = lerp(this.from[q] ?? d, cur[q] ?? d, f); }
    this.pose = P; const Q = { ...P }, add = (k, v) => Q[k] = (Q[k] ?? (/\.s[xy]$/.test(k) ? 1 : 0)) + v; this.d.live?.(this.t, add, this.act, this.at); this.Q = Q;
    // 상반신 그림은 아래가 잘려 있다. 뿌리와 허리는 뜨거나 기울지 않게 붙들고, 기울기는 가슴에 넘긴다
    if (this.planted) { for (const n of ['root', 'hip']) { add('chest.r', Q[n + '.r'] ?? 0); Q[n + '.r'] = 0; Q[n + '.y'] = Math.max(0, Q[n + '.y'] ?? 0) * .4; } }
    for (let i = 0; i < 2; i++) this.look[i] += (this.lookT[i] - this.look[i]) * (1 - Math.exp(-dt * 7));
    this.ax = clamp((Q.ax || 0) + this.look[0] * (A.look ?? 1), -1.4, 1.4); this.ay = clamp((Q.ay || 0) + this.look[1] * (A.look ?? 1), -1.4, 1.4);
    this.pop = Math.min(1, this.pop + dt / .22); this.explode += (this.explodeT - this.explode) * (1 - Math.exp(-dt * 6));
    if ((this.nextBlink -= dt) < 0) { this.blink = .13; this.nextBlink = 1.6 + Math.random() * 2.6; } this.blink = Math.max(0, (this.blink || 0) - dt);
    // 뼈
    const root = [this.scale * this.flip, 0, 0, this.scale, this.pos[0], this.pos[1]], M = this.M = { }, g = (n, k, d = 0) => Q[n + '.' + k] ?? d;
    const pp = EASE.el(this.pop);
    for (const n of this.order) {
      const b = this.bones[n]; let r = g(n, 'r') * RAD, x = g(n, 'x') * (b.p ? 1 : this.reach ?? 1), y = g(n, 'y') * (b.p ? 1 : this.jump ?? 1), sx = g(n, 'sx', 1), sy = g(n, 'sy', 1);
      if (n[0] === 'e' && n.startsWith('eye')) { sy *= lerp(.35, 1, pp); sx *= lerp(1.18, 1, pp); }
      if (n === 'mouth') { sy *= lerp(.5, 1, pp); }
      if (n === 'browL' || n === 'browR') { const e = this.expr.brow || [0, 0], k = n === 'browL' ? 1 : -1; y += e[0] * pp; r += k * e[1] * RAD * pp; x += k * (e[2] || 0) * pp; }
      M[n] = mul(b.p ? M[b.p] : root, local(b.x, b.y, x, y, r, sx, sy));
    }
    // 스프링으로 따라오는 가닥
    const N = 3, h = dt / N;
    for (const s of this.str) {
      const P0 = M[s.parent], sc = Math.hypot(P0[0], P0[1]), w = s.wind ?? 1;
      if (!this.warm) s.q.forEach((q, i) => { const p = at(P0, ...s.pts[i]); q.x = p[0]; q.y = p[1]; q.vx = q.vy = 0; });
      for (let k = 0; k < N; k++) for (let i = 0, bend = 0; i < s.q.length; i++) {
        const q = s.q[i], T = at(P0, ...s.pts[i]); if (!i) { q.x = T[0]; q.y = T[1]; continue; }
        const e = i / (s.q.length - 1), K = lerp(s.k || 260, (s.k || 260) * .28, e), c = s.c || 9;
        const wx = Math.sin(this.t * 1.9 + i * .9 + (s.ph || 0)) * 5 * e * w * sc, wy = Math.cos(this.t * 1.5 + i + (s.ph || 0)) * 3 * e * w * sc;
        q.vx += ((T[0] + wx - q.x) * K - q.vx * c) * h; q.vy += ((T[1] + wy - q.y) * K - q.vy * c) * h; q.x += q.vx * h; q.y += q.vy * h;
        const p = s.q[i - 1], L = Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]) * sc, dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, m = lerp(1, L / l, .85); q.x = p.x + dx * m; q.y = p.y + dy * m;
        // 마디가 앞 마디보다 너무 꺾이면 그림이 찢어지므로 각도를 묶는다
        const R = at(P0, ...s.pts[i - 1]), base = Math.atan2(T[1] - R[1], T[0] - R[0]), lim = (s.lim ?? 24) * RAD, rel = Math.atan2(q.y - p.y, q.x - p.x) - base, w1 = Math.atan2(Math.sin(rel), Math.cos(rel)), w2 = clamp(w1, bend - lim, bend + lim); bend = w2;
        if (w1 !== w2) { q.x = p.x + Math.cos(base + w2) * L; q.y = p.y + Math.sin(base + w2) * L; q.vx *= .8; q.vy *= .8; }
      }
      for (let i = 0; i < s.q.length - 1; i++) {
        const a = s.q[i], b = s.q[i + 1], A0 = at(P0, ...s.pts[i]), B0 = at(P0, ...s.pts[i + 1]), r = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(B0[1] - A0[1], B0[0] - A0[0]), c = Math.cos(r), n = Math.sin(r);
        M[s.name + i] = mul([c, n, -n, c, a.x - c * A0[0] + n * A0[1], a.y - n * A0[0] - c * A0[1]], P0);
      }
    }
    this.warm = true;
    for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < (f.d || .5));
    // 그물 휘기
    const H = this.d.head, mh = M.head, mb = M.chest || M.body; this.lq = clamp((this.lq ?? 1) + (this.act === 'attack' || this.act === 'ko' ? -dt * 6 : dt * 6), 0, 1);
    for (const p of this.parts) {
      const V = p.V, F = p.F, O = p.out, z = p.z, X = this.explode; let ex = 0, ey = 0; if (X > .001) { const o = this.d.explode?.[p.name] || [0, 0]; ex = o[0] * X; ey = o[1] * X; }
      for (let i = 0; i < p.n; i++) {
        let x = V[i * 2], y = V[i * 2 + 1];
        if (z !== undefined && H) { const u = clamp((x - H.x) / H.r, -1, 1), v = clamp((y - H.y) / H.r, -1, 1); x += this.ax * (z * (H.k || 1) + (H.c || 0) * (1 - u * u)); y += this.ay * (z * (H.k || 1) * .8 + (H.c || 0) * .7 * (1 - v * v)); }
        if (F) { // 머리와 몸 사이를 이어서 휘고, 가닥과 팔은 제 뼈가 더 움직인 만큼만 얹는다
          const x0 = V[i * 2], y0 = V[i * 2 + 1], rt = F[i * 3 + 2], h = rt < 0 ? F[i * 3] : lerp(rt, F[i * 3], this.lq); x = x0; y = y0;
          if (H) { const u = clamp((x - H.x) / H.r, -1, 1), v = clamp((y - H.y) / H.r, -1, 1), zz = F[i * 3 + 1]; x += this.ax * h * (zz * (H.k || 1) + (H.c || 0) * (1 - u * u)); y += this.ay * h * (zz * (H.k || 1) * .8 + (H.c || 0) * .7 * (1 - v * v)); }
          x += ex; y += ey; let a = 0, b = 0; const hx = mh[0] * x + mh[2] * y + mh[4], hy = mh[1] * x + mh[3] * y + mh[5];
          for (const [n, w, c] of p.W[i]) { const m = M[n], g = c === 'head' ? mb : M[c], q = M[c]; a += w * (lerp(g[0] * x + g[2] * y + g[4], hx, h)); b += w * (lerp(g[1] * x + g[3] * y + g[5], hy, h)); if (n !== c) { a += w * ((m[0] - q[0]) * x + (m[2] - q[2]) * y + m[4] - q[4]); b += w * ((m[1] - q[1]) * x + (m[3] - q[3]) * y + m[5] - q[5]); } }
          O[i * 2] = a; O[i * 2 + 1] = b; continue;
        }
        x += ex; y += ey; let a = 0, b = 0; for (const [n, w] of p.W[i]) { const m = M[n]; a += w * (m[0] * x + m[2] * y + m[4]); b += w * (m[1] * x + m[3] * y + m[5]); } O[i * 2] = a; O[i * 2 + 1] = b;
      }
    }
  }
  visible(p) {
    if (!p.group && !this.d.tied?.[p.base]) return true; const e = this.expr; let eye = e.eye; if (this.blink > 0 && this.d.blink && ['open', 'angry', 'sly'].includes(eye) && this.pop >= 1) eye = 'closed';
    const n = p.base.replace(/^(eye|lid|mouth)_/, '');
    if (this.d.tied?.[p.base]) return this.d.tied[p.base].includes(eye); return p.group === 'eye' ? n === eye : n === e.mouth;
  }
  list() { let L = this.parts.filter(p => this.visible(p)); if (this.front) L = [...L.filter(p => !this.front.includes(p.name)), ...L.filter(p => this.front.includes(p.name))]; return L; }
  point(b, x, y) { return at(this.M[b], x, y); }
}

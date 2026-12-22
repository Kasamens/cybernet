import { devices } from './devices.js';

/* Small building blocks shared by scenes: things that travel along paths, a pause/step clock,
 * labelled wireframe nodes, arcs and a quick "lost/blocked" flash. All colours are token keys.
 */

/** Pause toggle + Step button + frame driver. advance(dt) is the scene's whole simulation step. */
export function makeClock(ctx, advance, { stepSize = 0.25 } = {}) {
  let running = true;
  const pause = ctx.ui.toggle('Pause', false, v => { running = !v; step.disabled = running; });
  const step = ctx.step(() => advance(stepSize));
  step.disabled = true;
  ctx.onFrame(dt => { if (running) advance(dt); });
  return { pause, step, get running() { return running; } };
}

/** Point at distance d along a polyline; with snap (reduced motion) it jumps between waypoints. */
export function along(pts, seg, d, snap) {
  if (snap) { let acc = 0, i = 0; while (i < seg.length && acc + seg[i] <= d + 1e-6) acc += seg[i++]; return pts[i].clone(); }
  let acc = 0;
  for (let i = 0; i < seg.length; i++) {
    if (d <= acc + seg[i]) return pts[i].clone().lerp(pts[i + 1], seg[i] ? (d - acc) / seg[i] : 1);
    acc += seg[i];
  }
  return pts[pts.length - 1].clone();
}

/** Points on a raised arc from a to b (quadratic curve), so messages read as "beams". */
export function arc(ctx, a, b, h = 1.6, n = 18) {
  const m = a.clone().lerp(b, 0.5); m.y += h;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(ctx.V(u * u * a.x + 2 * u * t * m.x + t * t * b.x, u * u * a.y + 2 * u * t * m.y + t * t * b.y, u * u * a.z + 2 * u * t * m.z + t * t * b.z));
  }
  return out;
}

/** A travelling thing (packet, message). go(points, speed, onArrive, label). Call update(dt) from the clock. */
export function mover(ctx, { key = 'text', glow = 'trust', size = 0.34, trail = true, tagCls = '', pulse = true } = {}) {
  const { glow: G, V } = ctx, S = ctx.scene;
  // every data unit is an envelope, as in network simulators
  const obj = devices(ctx).envelope(key, size / 0.34); obj.visible = false; S.add(obj);
  const b = G.bloom(glow, size * 3.6, 0.5); b.visible = false; S.add(b);
  const tr = trail ? G.path(glow) : null; if (tr) S.add(tr.mesh);
  const ring = pulse ? G.pulse(glow) : null; if (ring) S.add(ring.mesh);
  let ringKey = glow;
  const tag = ctx.tag('', V(), tagCls).show(false);
  let pts = [], seg = [], len = 0, d = 0, spd = 1, cb = null, active = false, cut = null, onCut = null;
  const m = {
    obj, tag,
    get active() { return active; },
    get progress() { return len ? d / len : 0; },
    go(points, speed, onArrive, label = '', { stopAt = null, onStop = null } = {}) {
      pts = points.map(p => p.clone()); seg = []; len = 0;
      for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; }
      d = 0; spd = speed; cb = onArrive; active = true; cut = stopAt; onCut = onStop;
      obj.visible = b.visible = true; tr && tr.set(pts);
      m.label(label); place(); return m;
    },
    label(t) { tag.set(t || '').show(!!t); return m; },
    look(k, glowKey = k) { obj.setKey(k); b.setKey(glowKey); tr && tr.setKey(glowKey); ringKey = glowKey; return m; },
    tagClass(c) { tag.cls(c); return m; },
    update(dt) {
      if (!active) return;
      d += spd * dt;
      if (cut != null && d >= cut * len) { d = cut * len; place(); active = false; const f = onCut; onCut = null; f && f(m); return; }
      if (d >= len) { d = len; place(); active = false; m.hide(); if (ring) ring.fire(pts[pts.length - 1], ringKey); const f = cb; cb = null; f && f(m); return; }
      place();
    },
    hide() { active = false; obj.visible = b.visible = false; tag.show(false); tr && tr.hide(); },
    get position() { return obj.position; },
  };
  function place() {
    const p = along(pts, seg, d, ctx.reduce);
    obj.position.copy(p); b.position.copy(p);
    tag.pos.set(p.x, p.y + 0.62, p.z);
    if (tr) tr.progress(len ? d / len : 0);
  }
  return m;
}

/** A labelled wireframe node: returns { obj, p (anchor point), tag, look(key) }. */
export function node(ctx, shape, key, x, z, { y = 0, label = '', tagCls = '', tagY = 1.4, fill = 'surface', bloom = 0, lead = null, front = false } = {}) {
  // shape: a device from devices.js (preferred: it looks like the real thing) or a plain geometry
  const { glow: G, V } = ctx;
  let obj, h;
  if (shape.isObject3D) {
    obj = shape; h = obj.userData.h || 1;
    obj.position.set(x, y, z);
  } else {
    obj = G.wire(shape, key, { fill });
    shape.computeBoundingBox();
    h = shape.boundingBox.max.y - shape.boundingBox.min.y;
    obj.position.set(x, y + h / 2, z);
  }
  ctx.scene.add(obj);
  let bl = null;
  if (bloom) { bl = G.bloom(key, bloom, 0.2); bl.position.set(x, y + h / 2, z); ctx.scene.add(bl); }
  // label floats above the node on a short leader line (HUD style); tagY nudges it further up,
  // lead: [dx, dy] px places it elsewhere (anchored at mid-height when it goes sideways)
  // front: a short bare label on the floor just in front of the device
  const side = !!lead, back = obj.userData.back || 0;
  const tag = !label ? null : front ? ctx.tag(label, V(x, 0.05, z + 1), tagCls) : ctx.tag(label, V(x, y + (side ? h * 0.5 : h), side ? z : z - back), tagCls, { lead: lead || [0, -Math.round(14 + (tagY - 1.4) * 20)] });
  return { obj, tag, h, p: V(x, y + Math.min(h, 1) * 0.6, z), look(k) { obj.setKey(k); if (bl) bl.setKey(k); return this; } };
}

/** A brief marker (lost, blocked, dropped) that fades after `life` seconds. Call update(dt). */
export function flash(ctx, key = 'alert') {
  const { THREE: T, glow: G, V } = ctx;
  const shards = G.burst(key); ctx.scene.add(shards.mesh);
  const obj = G.wire(new T.OctahedronGeometry(0.4), key, { fill: 'surface', idle: 1.6 }); obj.visible = false; ctx.scene.add(obj);
  const tag = ctx.tag('', V(), key).show(false);
  let t = 0;
  return {
    at(p, text, life = 1.8, dir = null) { shards.fire(p, key, dir); obj.position.copy(p); obj.visible = true; tag.pos.set(p.x, p.y + 0.8, p.z); tag.set(text).show(!!text); t = life; },
    update(dt) { if (t <= 0) return; if (!ctx.reduce) obj.rotation.y += dt * 3; if ((t -= dt) <= 0) { obj.visible = false; tag.show(false); } },
  };
}

/** Breadth-first search for the fewest-hops path in an adjacency map { name: [neighbours] }. */
export function shortestPath(adj, from, to) {
  const prev = { [from]: null }, q = [from];
  while (q.length) {
    const n = q.shift();
    if (n === to) break;
    (adj[n] || []).forEach(m => { if (!(m in prev)) { prev[m] = n; q.push(m); } });
  }
  if (!(to in prev)) return null;
  const path = []; for (let n = to; n != null; n = prev[n]) path.unshift(n);
  return path;
}

/** Everything a scene from week 2 on needs: floor, fog, devices, and helpers whose animation runs on the
 * scene's own clock, so Pause and Step work on all of it. Add controls first, then call start(perFrame).
 */
export function world(ctx, { fog = [16, 42], floor = [30, 20] } = {}) {
  const { THREE: T, glow: G, V } = ctx, S = ctx.scene;
  S.fog = new T.Fog(0, ...fog);
  S.add(G.grid(floor[0], floor[1], 1));
  const live = [];
  let timers = [];
  const w = {
    T, G, V, S, ui: ctx.ui, D: devices(ctx), narrow: ctx.narrow(),
    put(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); S.add(o); return o; },
    node: (shape, key, x, z, opts) => node(ctx, shape, key, x, z, opts),
    cable(a, b, key = 'trust', opts) { const c = G.cable([a.clone().setY(0.12), b.clone().setY(0.12)], key, opts); S.add(c); return c; },
    mover(opts) { const m = mover(ctx, opts); live.push(m); return m; },
    flash(key) { const f = flash(ctx, key); live.push(f); return f; },
    /** See-through surface (domes, shields, walls). */
    glass(geo, key = 'trust', opacity = 0.14) {
      const mat = new T.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
      G.track(mat, key);
      const m = new T.Mesh(geo, mat); m.setKey = k => G.recolor(mat, k); S.add(m); return m;
    },
    /** A number that eases towards .to (jumps when motion is reduced). */
    spring(v = 0, rate = 5, use = null) {
      const s = { v, to: v, update(dt) { if (s.v === s.to) return; s.v = ctx.reduce || Math.abs(s.to - s.v) < 0.001 ? s.to : s.v + (s.to - s.v) * Math.min(1, dt * rate); if (use) use(s.v); }, jump(x) { s.v = s.to = x; if (use) use(x); return s; } };
      live.push(s); if (use) use(v); return s;
    },
    /** Moves any object (and its label) along waypoints. */
    glide(obj, tag = null) {
      let pts = [], seg = [], len = 0, d = 0, spd = 1, cb = null, on = false; const off = tag ? tag.pos.clone().sub(obj.position) : null;
      const place = p => { obj.position.copy(p); if (tag) tag.pos.copy(p).add(off); };
      const g = {
        get active() { return on; },
        at(p) { on = false; place(p); return g; },
        go(points, speed = 3, done = null) { pts = [obj.position.clone(), ...points]; seg = []; len = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; } d = 0; spd = speed; cb = done; on = true; return g; },
        update(dt) { if (!on) return; d += spd * dt; if (d < len) { place(along(pts, seg, d, ctx.reduce)); return; } place(pts[pts.length - 1]); on = false; const f = cb; cb = null; if (f) f(); },
        stop() { on = false; cb = null; },
      };
      live.push(g); return g;
    },
    later(t, fn) { timers.push({ t, fn }); },
    /** Cancel everything in flight. */
    clear() { timers = []; live.forEach(m => { if (m.hide) m.hide(); else if (m.stop) m.stop(); }); },
    start(perFrame) {
      return makeClock(ctx, dt => {
        live.forEach(m => m.update(dt));
        const now = timers; timers = []; const due = [];
        now.forEach(t => { if ((t.t -= dt) > 0) timers.push(t); else due.push(t); });
        due.forEach(t => t.fn());
        if (perFrame) perFrame(dt);
      });
    },
  };
  return w;
}

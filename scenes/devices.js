/* Network device models, built from simple shapes in the conventions every network diagram uses
 * (the same ones simulators like Packet Tracer follow): a router is a puck with arrows on top, a switch is a
 * flat slab with parallel arrows, a firewall is a brick wall, the internet is a cloud, data units are envelopes.
 * These are original models, not copied icon artwork.
 *
 * Every device is a Group whose origin sits on the floor, with userData.h (height) and setKey(tokenKey).
 * Bodies are lit metal (paper in Daylight). Each device idles dim and wakes as a packet comes near (G.charge).
 * Usage: const D = devices(ctx); node(ctx, D.router(), 'trust', x, z, { label: 'Router A' })
 */
const SIZE = 1.18; // devices are drawn a little larger than life so they read at stage size

export function devices(ctx) {
  const { THREE: T, glow: G } = ctx;

  function assemble(parts, h, { fixed = [], reach, back = 0 } = {}) {
    const g = new T.Group();
    parts.concat(fixed).forEach(p => g.add(p));
    g.userData.h = h; g.userData.back = back; // back: how far behind the origin the top edge sits (labels anchor there)
    const status = G.charge(g, parts, reach);
    g.setKey = k => { status(k); parts.forEach(p => p.setKey && p.setKey(k)); };
    g.hit = p => parts.forEach(q => q.hit && q.hit(p));
    return g;
  }
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function box(w, h, d, r, key, opts = {}) { const b = G.rbox(w, h, d, r); return G.wire(b.geo, key, { edges: b.edges, ...opts }); }

  // flat arrows lying on a device's top face; list of [ax, az, bx, bz]
  function arrows(list, key, y, w, head) {
    const v = [];
    list.forEach(([ax, az, bx, bz]) => {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, px = -uz, pz = ux;
      const nx = bx - ux * head, nz = bz - uz * head, q = (x, z, s) => [x + px * s, y, z + pz * s];
      const a = q(ax, az, w), b = q(ax, az, -w), c = q(nx, nz, w), d = q(nx, nz, -w);
      v.push(...a, ...b, ...c, ...c, ...b, ...d, ...q(nx, nz, head * 0.72), ...q(nx, nz, -head * 0.72), bx, y, bz);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    return G.lit(geo, key, { side: T.DoubleSide, idle: 0.85, peak: 2.8 });
  }

  // ---------- screens: one small drawing per kind, tinted by the device's colour ----------
  function screen(kind, w, h, key) {
    const tex = screenTexture(T, kind);
    return G.lit(new T.PlaneGeometry(w, h), key, { map: tex, idle: 0.75, peak: 1.7 });
  }

  // ---------- server front: drive bays, vents and blinking activity lights, drawn in a shader ----------
  function rack(w, h, key) {
    const u = { uColor: { value: new T.Color() }, uBody: { value: new T.Color() }, uOk: { value: new T.Color() }, uTime: G.uTime, uEnergy: { value: 0 }, uGlow: { value: 1 }, uAsp: { value: new T.Vector2(w, h) } };
    const mat = new T.ShaderMaterial({
      uniforms: u, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform vec3 uBody; uniform vec3 uOk; uniform float uTime; uniform float uEnergy; uniform float uGlow; uniform vec2 uAsp; varying vec2 vUv;
        float bx(vec2 p, vec2 b) { vec2 d = abs(p) - b; return max(d.x, d.y); }
        float ink(float d) { float w = fwidth(d); return 1.0 - smoothstep(-w, w, d); }
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main() {
          vec2 p = vec2(vUv.x - 0.5, vUv.y); vec3 c = uBody; float lum = mix(1.0, 0.55 + uEnergy * 1.3, uGlow);
          // six drive bays in the upper half, each with two activity lights
          float row = floor((p.y - 0.42) / 0.088), y = p.y - 0.42 - (row + 0.5) * 0.088;
          if (row >= 0.0 && row < 6.0) {
            float d = bx(vec2(p.x, y), vec2(0.4, 0.032));
            c = mix(c, uBody * mix(0.9, 0.35, uGlow), ink(d));
            c = mix(c, uColor * lum * 0.8, ink(abs(d) - 0.0035));
            for (int i = 0; i < 2; i++) {
              float on = step(0.45 - uEnergy * 0.3, rnd(vec2(row + float(i) * 7.0, floor(uTime * (2.0 + uEnergy * 9.0) + rnd(vec2(row, float(i))) * 9.0))));
              vec2 q = (vec2(p.x - 0.33 + float(i) * 0.075, y)) * uAsp / uAsp.x;
              c = mix(c, (i == 0 ? uOk : uColor) * mix(1.0, 0.3 + on * 2.6, uGlow), ink(length(q) - 0.017));
            }
            c = mix(c, uColor * lum * 0.45, ink(bx(vec2(p.x + 0.16, y), vec2(0.18, 0.006))));
          }
          // vents below
          float v = floor((p.y - 0.08) / 0.036), vy = p.y - 0.08 - (v + 0.5) * 0.036;
          if (v >= 0.0 && v < 7.0) c = mix(c, uColor * lum * 0.5, ink(bx(vec2(p.x, vy), vec2(0.36, 0.0055))));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    let k = key;
    G.onTheme((c, gl) => { u.uColor.value.copy(c[k]); u.uOk.value.copy(c.ok); u.uBody.value.copy(c.surface); u.uGlow.value = gl; });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.setKey = k2 => { k = k2; if (ctx.colors[k]) u.uColor.value.copy(ctx.colors[k]); };
    m.setEnergy = e => { u.uEnergy.value = e; };
    return m;
  }

  return {
    rack, screen, box,

    /** Router: a puck with four arrows on top, two pointing in and two pointing out. */
    router(key = 'trust', s = 1) {
      s *= SIZE;
      const r = 0.58 * s, h = 0.42 * s, a = r * 0.16, b = r * 0.8;
      const ring = G.lit(new T.TorusGeometry(r * 1.005, 0.016 * s, 6, 56), key, { idle: 0.75, peak: 3 }); ring.rotation.x = Math.PI / 2; ring.position.y = h * 0.5;
      const foot = G.lit(new T.TorusGeometry(r * 0.94, 0.012 * s, 6, 56), key, { idle: 0.4, peak: 2 }); foot.rotation.x = Math.PI / 2; foot.position.y = 0.02;
      return assemble([
        at(G.wire(new T.CylinderGeometry(r, r, h, 56), key, { width: 1.3 }), 0, h / 2, 0), ring, foot,
        arrows([[a, 0, b, 0], [-a, 0, -b, 0], [0, b, 0, a], [0, -b, 0, -a]], key, h + 0.014, 0.034 * s, 0.17 * s),
      ], h);
    },

    /** Switch: a flat slab with four parallel arrows, alternating direction. */
    switch(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 1.3 * s, h = 0.3 * s, d = 0.8 * s, l = w * 0.36;
      return assemble([
        at(box(w, h, d, 0.05 * s, key), 0, h / 2, 0),
        arrows([-0.27, -0.09, 0.09, 0.27].map((z, i) => (i % 2 ? [l, z * s, -l, z * s] : [-l, z * s, l, z * s])), key, h + 0.014, 0.02 * s, 0.12 * s),
      ], h);
    },

    /** Firewall: a brick wall running along x, two bricks thick, with light in the mortar. hit(point) ripples it. */
    firewall(key = 'trust', len = 1.4, h = 0.9, d = 0.32) {
      const rows = Math.max(2, Math.round(h / 0.28)), rh = h / rows, bl = 0.62, gap = 0.045, deep = d > 0.45 ? 2 : 1, bd = d / deep;
      const list = [];
      for (let r = 0; r < rows; r++) for (let k = 0; k < deep; k++) {
        let x = -len / 2, first = (r + k) % 2 ? bl / 2 : bl;
        while (x < len / 2 - 0.02) { const w = Math.min(first, len / 2 - x); list.push([x + w / 2, (r + 0.5) * rh, (k + 0.5) * bd - d / 2, w]); x += w; first = bl; }
      }
      const b = G.rbox(bl - gap, rh - gap, bd - gap, 0.03, 1);
      const wall = G.wire(b.geo, key, { edges: false });
      const one = wall.fill, inst = new T.InstancedMesh(b.geo, one.material, list.length), o = new T.Object3D();
      list.forEach(([x, y, z, w], i) => { o.position.set(x, y, z); o.scale.set(Math.max(0.05, w - gap) / (bl - gap), 1, 1); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
      inst.castShadow = inst.receiveShadow = true; wall.remove(one); wall.add(inst);
      const mortar = at(G.lit(new T.BoxGeometry(len - gap * 1.6, h - gap * 1.6, d - gap * 1.6), key, { idle: 0.6, peak: 1.8 }), 0, h / 2, 0);
      const g = assemble([wall, mortar], h, { reach: 1.4 });
      return g;
    },

    /** Server: a tower with drive bays and activity lights on the front. */
    server(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 0.82 * s, h = 1.5 * s, d = 1 * s;
      return assemble([at(box(w, h, d, 0.05 * s, key), 0, h / 2, 0), at(rack(w * 0.86, h * 0.93, key), 0, h / 2, d / 2 + 0.006)], h, { back: d * 0.4 });
    },

    /** Laptop: a base with a keyboard and a lit screen hinged open at the back. */
    laptop(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 1.2 * s, d = 0.8 * s, t = 0.075 * s, sh = 0.78 * s;
      const keys = G.lit(new T.PlaneGeometry(w * 0.86, d * 0.44), key, { map: screenTexture(T, 'keys'), idle: 0.45, peak: 1.1 });
      keys.rotation.x = -Math.PI / 2; keys.position.set(0, t + 0.006, -d * 0.14);
      const lid = new T.Group(); lid.position.set(0, t, -d / 2 + 0.02 * s); lid.rotation.x = -0.24;
      const back = at(box(w, sh, 0.05 * s, 0.022 * s, key, { idle: 0.8 }), 0, sh / 2, 0), face = at(screen('desk', w * 0.92, sh * 0.88, key), 0, sh * 0.51, 0.031 * s);
      lid.add(back, face);
      lid.setKey = k => { back.setKey(k); face.setKey(k); }; lid.setEnergy = e => { back.setEnergy(e); face.setEnergy(e); };
      return assemble([at(box(w, t, d, 0.03 * s, key), 0, t / 2, 0), keys, lid], sh * 0.97 + t, { back: d / 2 + sh * 0.24 });
    },

    /** Phone: an upright slab with a lit screen, tilted slightly back. */
    phone(key = 'trust', s = 1) {
      s *= SIZE * 1.12;
      const w = 0.46 * s, h = 0.9 * s, t = 0.07 * s, g = new T.Group(); g.rotation.x = -0.2;
      const body = at(box(w, h, t, 0.034 * s, key, { idle: 0.8 }), 0, h / 2, 0), face = at(screen('phone', w * 0.86, h * 0.92, key), 0, h / 2, t / 2 + 0.005);
      g.add(body, face); g.setKey = k => { body.setKey(k); face.setKey(k); }; g.setEnergy = e => { body.setEnergy(e); face.setEnergy(e); };
      return assemble([g], h);
    },

    /** TV: a wide thin screen on a stand. */
    tv(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 1.55 * s, sh = 0.9 * s, t = 0.07 * s, lift = 0.22 * s;
      return assemble([
        at(box(w, sh, t, 0.03 * s, key, { idle: 0.8 }), 0, lift + sh / 2, 0),
        at(screen('tv', w * 0.95, sh * 0.91, key), 0, lift + sh / 2, t / 2 + 0.005),
        at(box(0.1 * s, lift, 0.08 * s, 0.02 * s, key, { edges: false }), 0, lift / 2, 0),
        at(box(0.6 * s, 0.04 * s, 0.3 * s, 0.018 * s, key, { halo: false }), 0, 0.02 * s, 0),
      ], lift + sh);
    },

    /** The internet: a cloud that lights up from inside as packets cross it. */
    cloud(key = 'trust', s = 1) {
      const w = 3.7 * s, c = at(G.cloud(w, key, ctx.narrow() ? 14 : 26), 0, w * 0.22, 0);
      return assemble([c], w * 0.42);
    },

    /** Padlock: closed shackle, keyhole on the front. */
    padlock(key = 'ok', s = 1) {
      const w = 0.62 * s, h = 0.5 * s, d = 0.24 * s;
      const loop = G.lit(new T.TorusGeometry(0.19 * s, 0.045 * s, 10, 28, Math.PI), key, { idle: 1.3, peak: 2.4 }); loop.position.y = h + 0.04 * s;
      const legs = [-1, 1].map(x => { const l = G.lit(new T.CylinderGeometry(0.045 * s, 0.045 * s, 0.1 * s, 10), key, { idle: 1.3, peak: 2.4 }); l.position.set(x * 0.19 * s, h + 0.01 * s, 0); return l; });
      const hole = G.lit(new T.CircleGeometry(0.07 * s, 20), key, { idle: 1.6, peak: 2.6 }); hole.position.set(0, h * 0.56, d / 2 + 0.006);
      const slot = G.lit(new T.PlaneGeometry(0.05 * s, 0.15 * s), key, { idle: 1.6, peak: 2.6 }); slot.position.set(0, h * 0.4, d / 2 + 0.006);
      const g = assemble([at(box(w, h, d, 0.07 * s, key, { idle: 1.1 }), 0, h / 2, 0), loop, ...legs, hole, slot], h * 1.6);
      const y0 = loop.position.y;
      g.setOpen = v => { loop.position.set(v ? 0.19 * s : 0, y0 + (v ? 0.1 * s : 0), v ? 0.16 * s : 0); loop.rotation.y = v ? 1.1 : 0; legs[0].visible = !v; return g; };
      return g;
    },

    /** A person: a plain rounded figure, like the user icon on a network diagram. */
    person(key = 'trust', s = 1) {
      s *= SIZE;
      const v = [[0, 0], [0.31, 0], [0.33, 0.06], [0.3, 0.4], [0.24, 0.62], [0.13, 0.73], [0, 0.75]].map(([x, y]) => new T.Vector2(x * s, y * s));
      const torso = G.wire(new T.LatheGeometry(v, 36), key, { edges: false }), head = at(G.wire(new T.SphereGeometry(0.2 * s, 28, 20), key, { edges: false }), 0, 0.98 * s, 0);
      const ring = (r, y, t) => { const o = G.lit(new T.TorusGeometry(r * s, t * s, 6, 48), key, { idle: 0.8, peak: 2.8 }); o.rotation.x = Math.PI / 2; o.position.y = y * s; return o; };
      return assemble([torso, head, ring(0.34, 0.05, 0.016), ring(0.15, 0.735, 0.013)], 1.2 * s);
    },

    /** An AI assistant: a small robot head on a stand, with a lit face. */
    bot(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 0.98 * s, h = 0.74 * s, d = 0.62 * s, y = 0.42 * s;
      const stem = at(G.wire(new T.CylinderGeometry(0.13 * s, 0.34 * s, y, 28), key, { width: 1.1 }), 0, y / 2, 0);
      const ears = [-1, 1].map(x => { const e = G.wire(new T.CylinderGeometry(0.13 * s, 0.13 * s, 0.09 * s, 20), key, { width: 1.1 }); e.rotation.z = Math.PI / 2; e.position.set(x * (w / 2 + 0.04 * s), y + h / 2, 0); return e; });
      const mast = at(G.lit(new T.CylinderGeometry(0.012 * s, 0.012 * s, 0.2 * s, 8), key), 0, y + h + 0.1 * s, 0), tip = at(G.lit(new T.SphereGeometry(0.055 * s, 14, 10), key, { idle: 1.4, peak: 3 }), 0, y + h + 0.22 * s, 0);
      return assemble([stem, at(box(w, h, d, 0.12 * s, key), 0, y + h / 2, 0), at(screen('face', w * 0.8, h * 0.74, key), 0, y + h / 2, d / 2 + 0.006), ...ears, mast, tip], y + h + 0.28 * s, { back: 0.1 });
    },

    /** A document: an upright page with lines of text. */
    sheet(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 0.66 * s, h = 0.86 * s, g = new T.Group(); g.rotation.x = -0.16;
      const body = at(box(w, h, 0.05 * s, 0.022 * s, key, { idle: 0.8 }), 0, h / 2, 0), face = at(screen('doc', w * 0.9, h * 0.92, key), 0, h / 2, 0.031 * s);
      g.add(body, face); g.setKey = k => { body.setKey(k); face.setKey(k); }; g.setEnergy = e => { body.setEnergy(e); face.setEnergy(e); };
      return assemble([g], h);
    },

    /** An external drive: a flat box with an activity light. */
    drive(key = 'trust', s = 1) {
      s *= SIZE;
      const w = 1 * s, h = 0.3 * s, d = 0.7 * s;
      return assemble([at(box(w, h, d, 0.05 * s, key), 0, h / 2, 0), at(G.lit(new T.PlaneGeometry(w * 0.5, 0.025 * s), key), -0.12 * s, h * 0.5, d / 2 + 0.006), at(G.lit(new T.CircleGeometry(0.035 * s, 16), 'ok', { idle: 1.4 }), w * 0.36, h * 0.5, d / 2 + 0.006)], h, { back: d * 0.4 });
    },

    /** A key, lying along x with its bow on the left. Origin at its middle. */
    key(key = 'ok', s = 1) {
      const o = { idle: 1.2, peak: 2.6 }, t = 0.05 * s;
      const bow = at(G.lit(new T.TorusGeometry(0.15 * s, 0.042 * s, 10, 28), key, o), -0.3 * s, 0, 0);
      return assemble([bow, at(G.lit(new T.BoxGeometry(0.52 * s, t * 1.3, t), key, o), 0.1 * s, 0, 0), at(G.lit(new T.BoxGeometry(t * 1.2, 0.15 * s, t), key, o), 0.32 * s, -0.08 * s, 0), at(G.lit(new T.BoxGeometry(t * 1.2, 0.11 * s, t), key, o), 0.2 * s, -0.06 * s, 0)], 0.3 * s);
    },

    /** The patch drone: a small body with four rotor rings. */
    drone(key = 'ok', s = 1) {
      const rot = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => { const o = G.lit(new T.TorusGeometry(0.17 * s, 0.018 * s, 6, 30), key, { idle: 1.2, peak: 2.6 }); o.rotation.x = Math.PI / 2; o.position.set(x * 0.34 * s, 0.1 * s, z * 0.3 * s); return o; });
      return assemble([box(0.5 * s, 0.17 * s, 0.42 * s, 0.05 * s, key), ...rot], 0.3 * s);
    },

    /** A data unit (packet or message): a glowing envelope, tipped back to face the camera. */
    envelope(key = 'text', s = 1) {
      s *= 1.12;
      const w = 0.54 * s, h = 0.36 * s, t = 0.045 * s, z = t / 2 + 0.004;
      const body = G.lit(G.rbox(w, h, t, 0.02 * s, 1).geo, key, { idle: 1.2 });
      const flap = G.segments([-w / 2, h / 2, z, 0, -h * 0.06, z, 0, -h * 0.06, z, w / 2, h / 2, z], 'bg', { width: 2, idle: 1 });
      const tip = new T.Group(); tip.rotation.x = -0.45; tip.add(body, flap);
      const g = new T.Group(); g.add(tip);
      g.userData.h = h;
      const src = G.source(g, key === 'text' ? 'trust' : key);
      g.setKey = k => { body.setKey(k); src.setKey(k === 'text' || k === 'muted' ? 'trust' : k); };
      return g;
    },
  };
}

// Greyscale drawings used as light masks on screens. Made once and shared.
const texCache = {};
function screenTexture(T, kind) {
  if (texCache[kind]) return texCache[kind];
  const W = kind === 'phone' ? 128 : 256, H = kind === 'phone' ? 256 : kind === 'keys' ? 128 : kind === 'doc' ? 334 : kind === 'face' ? 180 : 160;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), grey = v => { g.fillStyle = `rgb(${v},${v},${v})`; };
  const bar = (x, y, w, h, v) => { grey(v); g.beginPath(); g.roundRect(x, y, w, h, Math.min(4, h / 2)); g.fill(); };
  if (kind === 'keys') {
    grey(0); g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { if (r === 4 && i > 3 && i < 9) continue; bar(6 + i * 19, 6 + r * 24, 14, 17, 190); }
    bar(6 + 4 * 19, 6 + 4 * 24, 90, 17, 190);
  } else {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#505050'); gr.addColorStop(1, '#262626'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (kind === 'doc') {
      bar(26, 26, 130, 18, 255); [66, 88, 110, 132, 172, 194, 216, 256, 278, 300].forEach((y, i) => bar(26, y, [204, 188, 204, 120, 196, 204, 150, 204, 176, 90][i], 9, i % 4 ? 165 : 205));
    } else if (kind === 'face') {
      grey(18); g.fillRect(0, 0, W, H); grey(255); [80, 176].forEach(x => { g.beginPath(); g.roundRect(x - 17, 48, 34, 48, 17); g.fill(); }); bar(98, 126, 60, 11, 190);
    } else if (kind === 'desk') {
      bar(16, 14, 224, 132, 48); bar(16, 14, 224, 16, 150); [24, 34, 44].forEach(x => bar(x, 19, 6, 6, 235));
      bar(28, 42, 70, 92, 105); [46, 60, 74, 88, 102].forEach((y, i) => bar(110, y, [112, 88, 120, 64, 96][i], 7, i ? 150 : 255)); bar(110, 118, 48, 15, 230);
    } else if (kind === 'phone') {
      bar(48, 8, 32, 6, 160); bar(12, 28, 104, 58, 130);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) bar(14 + i * 36, 100 + r * 38, 28, 28, r === 1 && i === 1 ? 255 : 165);
      bar(14, 222, 100, 22, 110);
    } else {
      bar(14, 14, 146, 90, 125); grey(255); g.beginPath(); g.moveTo(74, 42); g.lineTo(74, 78); g.lineTo(104, 60); g.fill();
      bar(170, 14, 72, 41, 100); bar(170, 62, 72, 42, 85); [14, 73, 132, 191].forEach(x => bar(x, 114, 51, 32, 95));
    }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true;
  return (texCache[kind] = t);
}

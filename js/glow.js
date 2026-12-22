/* The look library (ctx.glow): lit materials, neon and effects that every scene shares.
 *   wire     a lit solid (metal in dark, paper in Daylight) with glowing edges and a Fresnel rim
 *   lit      a flat glowing part: arrows, LEDs, screens
 *   cable    a tube with light flowing along it; can be cut
 *   line / segments   crisp screen-space neon lines
 *   floor    glossy floor: anti-aliased grid, reflections, pools of light under packets, scan-on reveal
 *   path     packet trail with a bright head       pulse   arrival ring
 *   burst    shards when something is blocked/lost  tunnel  the encrypted tube
 *   cloud    a small ray-marched cloud              motes   drifting dust (dark only)
 *   source   marks a moving object as a light: nearby devices wake up, the floor lights up beneath it
 * Colours are token keys ('trust', 'threat', 'ok', 'alert', 'muted', 'text', 'surface', …), so a theme switch
 * recolours everything live. `gain` pushes a colour past 1 so the bloom pass picks it up; it follows the --glow
 * token, which is 0 in Daylight, so there everything renders as flat ink on paper.
 * "Energy" (0..1) is how awake a part is: idle devices sit dim, and brighten as a packet comes near.
 */
export function makeGlow(THREE, L) {
  const { Line2, LineGeometry, LineMaterial, LineSegments2, LineSegmentsGeometry } = L;
  const SLOTS = 6;      // how many moving lights the floor and the devices can show at once
  let colors = null, glow = 1, reduce = false, post = false;
  const tracked = new Set();   // { mat, key, halo, base, gain } — materials whose .color follows a token
  const fns = [];              // custom re-theme callbacks (shader uniforms, blending)
  const tickers = new Set();
  const sources = [];          // { obj, key }
  const slots = Array.from({ length: SLOTS }, () => ({ src: null, a: 0, pos: new THREE.Vector3(), light: null }));
  const uTime = { value: 0 };
  const uSrcPos = { value: slots.map(() => new THREE.Vector4()) }, uSrcCol = { value: slots.map(() => new THREE.Color()) };

  // ---------- tracking ----------
  function track(mat, key, halo = false, gain = 1) {
    const t = { mat, key, halo, base: mat.opacity, gain };
    mat.userData.t = t; tracked.add(t);
    if (colors) apply(t);
    return mat;
  }
  function apply(t) {
    if (t.mat.color && colors[t.key]) t.mat.color.copy(colors[t.key]).multiplyScalar(1 + (t.gain - 1) * glow);
    // halos fake a glow; when the real bloom pass is on, only a hint of them is needed
    if (t.halo) { t.mat.opacity = t.base * glow * (post ? 0.16 : 1); t.mat.visible = glow > 0.01 && !(post && t.mat.isLineMaterial); }
  }
  function onTheme(fn) { fns.push(fn); if (colors) fn(colors, glow); return fn; }
  function retrack(mat, key) { const t = mat.userData.t; if (t && t.key !== key) { t.key = key; if (colors) apply(t); } }
  function setGain(mat, g) { const t = mat.userData.t; if (t && Math.abs(t.gain - g) > 0.004) { t.gain = g; if (colors) apply(t); } }
  const additive = m => { const b = glow > 0.01 ? THREE.AdditiveBlending : THREE.NormalBlending; if (m.blending !== b) { m.blending = b; m.needsUpdate = true; } };
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- lines ----------
  function lineMat(key, width, halo, extra = {}) {
    const m = new LineMaterial({
      linewidth: halo ? width * 5 : width, worldUnits: false,
      transparent: halo || extra.opacity != null, opacity: halo ? 0.16 : (extra.opacity ?? 1),
      depthWrite: !halo, blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    return track(m, key, halo, extra.gain ?? 1);
  }
  function flat(points) { const a = []; points.forEach(p => a.push(p.x, p.y, p.z)); return a; }
  function line(points, key = 'trust', { width = 2, halo = true, opacity, gain = 1.3 } = {}) {
    const g = new THREE.Group();
    const geo = new LineGeometry(); geo.setPositions(flat(points));
    const core = new Line2(geo, lineMat(key, width, false, { opacity, gain })); core.computeLineDistances();
    g.add(core);
    let h = null;
    if (halo) { h = new Line2(geo, lineMat(key, width, true)); g.add(h); }
    g.setKey = k => { retrack(core.material, k); if (h) retrack(h.material, k); };
    g.setPoints = pts => { geo.setPositions(flat(pts)); core.computeLineDistances(); };
    g.core = core;
    return g;
  }
  /** Loose line segments from a flat [x1,y1,z1, x2,y2,z2, …] array (icon details). */
  function segments(pos, key = 'trust', { width = 1.6, halo = false, idle = 0.6, peak = 2 } = {}) {
    const g = new THREE.Group();
    const sg = new LineSegmentsGeometry(); sg.setPositions(pos);
    const core = new LineSegments2(sg, lineMat(key, width, false, { gain: idle })); g.add(core);
    let h = null;
    if (halo) { h = new LineSegments2(sg, lineMat(key, width, true)); g.add(h); }
    g.setKey = k => { retrack(core.material, k); if (h) retrack(h.material, k); };
    g.setEnergy = e => setGain(core.material, mix(idle, peak, e));
    return g;
  }

  // ---------- lit solids ----------
  /** Metal in dark, paper in Daylight; a rim of the key colour; and a ripple when hit (see firewall). */
  function bodyMat(fillOpacity) {
    const m = new THREE.MeshStandardMaterial({ transparent: fillOpacity < 1, opacity: fillOpacity, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const u = m.userData.u = { uRim: { value: new THREE.Color() }, uRimAmt: { value: 0.3 }, uHit: { value: new THREE.Vector4(0, 0, 0, -1) }, uHitCol: { value: new THREE.Color() }, uRing: { value: 1 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 cnW = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            cnW = instanceMatrix * cnW;
          #endif
          vWp = (modelMatrix * cnW).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uRim; uniform float uRimAmt; uniform vec4 uHit; uniform vec3 uHitCol; uniform float uRing;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float cnF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6);
          totalEmissiveRadiance += uRim * (0.025 + cnF * 0.8) * uRimAmt;
          if (uHit.w >= 0.0) {
            float cnD = distance(vWp, uHit.xyz);
            float cnR = exp(-pow((cnD - uHit.w * 4.5 * uRing) * 1.7, 2.0)) * uRing + exp(-cnD * 1.6);
            totalEmissiveRadiance += uHitCol * cnR * exp(-uHit.w * 1.9) * 2.4;
          }`);
    };
    return m;
  }
  /** A lit solid with glowing edges. Pass edges: [x1,y1,z1,…] to replace the automatic outline. */
  function wire(geometry, key = 'trust', { width = 1.4, fill = 'surface', fillOpacity = 1, halo = true, edges = null, idle = 0.55, peak = 2.1 } = {}) {
    const g = new THREE.Group();
    let edgeKey = key, fillKey = fill, energy = 0, body = null;
    const paint = (c = colors, gl = glow) => {
      if (!body || !c) return;
      const coloured = fillKey !== 'surface' && fillKey !== 'surface-2';
      body.color.copy(c[fillKey] || c.surface);
      if (gl > 0.01) { if (coloured) body.color.multiplyScalar(0.55); else body.color.multiplyScalar(2.1); }
      body.metalness = gl > 0.01 ? 0.72 : 0; body.roughness = gl > 0.01 ? 0.36 : 0.75;
      const u = body.userData.u;
      u.uRim.value.copy(c[edgeKey]); u.uHitCol.value.copy(c.alert); u.uRing.value = reduce ? 0 : 1;
      u.uRimAmt.value = gl > 0.01 ? mix(0.55, 1.7, energy) + (coloured ? 0.8 : 0) : 0.12;
    };
    if (fill) {
      body = bodyMat(fillOpacity);
      const mesh = g.fill = new THREE.Mesh(geometry, body);
      mesh.castShadow = fillOpacity === 1; mesh.receiveShadow = true; g.add(mesh);
      onTheme(paint);
    }
    let core = null, h = null;
    if (edges !== false) {
      const sg = new LineSegmentsGeometry();
      if (edges) sg.setPositions(edges);
      else { const eg = new THREE.EdgesGeometry(geometry, 20); sg.setPositions(eg.attributes.position.array); eg.dispose(); }
      core = new LineSegments2(sg, lineMat(key, width, false, { gain: idle })); g.add(core);
      if (halo) { h = new LineSegments2(sg, lineMat(key, width, true)); g.add(h); }
    }
    g.setKey = k => { edgeKey = k; if (core) retrack(core.material, k); if (h) retrack(h.material, k); paint(); };
    g.setFill = k => { fillKey = k; paint(); };
    g.setEnergy = e => { if (Math.abs(e - energy) < 0.004) return; energy = e; if (core) setGain(core.material, mix(idle, peak, e)); paint(); };
    g.hit = p => { if (body) body.userData.u.uHit.value.set(p.x, p.y, p.z, 0); };
    if (fill) tickers.add({ tick(dt) { const w = body.userData.u.uHit.value; if (w.w >= 0 && (w.w += dt) > 3) w.w = -1; } });
    return g;
  }
  /** A flat glowing part (no shading). */
  function lit(geometry, key = 'trust', { idle = 0.7, peak = 2.4, map = null, side } = {}) {
    const mat = new THREE.MeshBasicMaterial({ map, side: side ?? THREE.FrontSide });
    track(mat, key, false, idle);
    const m = new THREE.Mesh(geometry, mat);
    m.setKey = k => retrack(mat, k); m.setEnergy = e => setGain(mat, mix(idle, peak, e));
    return m;
  }
  /** Rounded box, with the outline that suits it: { geo, edges }. */
  function rbox(w, h, d, r = 0.05, s = 2) {
    const n = 2 * s + 1, geo = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = geo.attributes.position, nm = geo.attributes.normal;
    const o = new THREE.Vector3(), half = [w / 2 - r, h / 2 - r, d / 2 - r];
    const off = c => { const t = Math.abs(c) * 2; return Math.sign(c) * Math.max(0, (t * n - 1) / (n - 1)); };
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)];
      o.set(off(c[0]), off(c[1]), off(c[2])).normalize();
      nm.setXYZ(i, o.x, o.y, o.z);
      p.setXYZ(i, Math.sign(c[0]) * half[0] + o.x * r, Math.sign(c[1]) * half[1] + o.y * r, Math.sign(c[2]) * half[2] + o.z * r);
    }
    const k = r * 0.71, X = half[0] + k, Y = half[1] + k, Z = half[2] + k, e = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) e.push(-half[0], a * Y, b * Z, half[0], a * Y, b * Z, a * X, -half[1], b * Z, a * X, half[1], b * Z, a * X, b * Y, -half[2], a * X, b * Y, half[2]);
    return { geo, edges: e };
  }

  // ---------- moving lights ----------
  /** obj is a scene-level object that lights things up while visible. Returns { setKey }. */
  function source(obj, key = 'trust') { const s = { obj, key, setKey(k) { s.key = k; } }; sources.push(s); return s; }
  /** Wakes a device's parts as a light comes near. Status colours (ok, alert, threat) stay fairly bright. */
  function charge(group, parts, reach = 2.3) {
    let e = 0, key = 'trust';
    const wp = new THREE.Vector3();
    tickers.add({
      tick(dt) {
        group.getWorldPosition(wp);
        let t = key === 'trust' || key === 'muted' ? 0 : 0.6;
        for (const s of sources) if (s.obj.visible) { const d = Math.hypot(s.obj.position.x - wp.x, s.obj.position.z - wp.z); if (d < reach) t = Math.max(t, Math.min(1, (reach - d) / (reach * 0.55))); }
        e += (t - e) * Math.min(1, dt * (t > e ? 9 : 2.2));
        group.userData.energy = e;
        parts.forEach(p => p.setEnergy && p.setEnergy(e));
      },
    });
    return k => { key = k; };
  }
  const white = new THREE.Color(1, 1, 1);
  function tickLights(dt) {
    slots.forEach(s => { if (s.src && !s.src.obj.visible) s.src = null; });
    sources.forEach(src => { if (src.obj.visible && !slots.some(s => s.src === src)) { const f = slots.find(s => !s.src && s.a < 0.05); if (f) { f.src = src; f.pos.copy(src.obj.position); } } });
    slots.forEach((s, i) => {
      if (s.src) s.pos.copy(s.src.obj.position);
      s.a += ((s.src ? 1 : 0) - s.a) * Math.min(1, dt * 8);
      uSrcPos.value[i].set(s.pos.x, s.pos.y, s.pos.z, s.a * glow);
      if (s.src && colors) uSrcCol.value[i].copy(colors[s.src.key]);
      if (s.light) { s.light.position.copy(s.pos); s.light.color.copy(uSrcCol.value[i]).lerp(white, 0.15); s.light.intensity = s.a * glow * 9; }
    });
  }
  /** Real point lights for the first n slots, so packets light the metal they pass. */
  function lamps(scene, n) {
    slots.forEach((s, i) => { s.light = null; s.src = null; s.a = 0; if (i < n) { s.light = new THREE.PointLight(0xffffff, 0, 5, 1.8); scene.add(s.light); } });
  }

  // ---------- soft glow sprite ----------
  let haloTex = null;
  function haloTexture() {
    if (haloTex) return haloTex;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(c); haloTex.userData.keep = true;
    return haloTex;
  }
  function bloom(key = 'trust', size = 1.4, strength = 0.55) {
    const m = new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending });
    track(m, key, true);
    const s = new THREE.Sprite(m); s.scale.set(size, size, 1);
    s.setKey = k => retrack(m, k);
    return s;
  }

  // ---------- floor ----------
  const uMirror = { value: null }, uMirrorM = { value: new THREE.Matrix4() }, uGloss = { value: 0 };
  let floorMesh = null;
  /** w × d is the area that matters; the plane extends past it and fades out radially. */
  function grid(w = 20, d = 20, step = 1) {
    const R = Math.max(w, d) * 0.75;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color() }, uScan: { value: new THREE.Color() }, uBase: { value: new THREE.Color() }, uGlow: { value: 1 },
        uCell: { value: step }, uReveal: { value: reduce ? 1e4 : 0 }, uFade: { value: new THREE.Vector2(R * 0.5, R) },
        uMirror, uMirrorM, uGloss, uSrcPos, uSrcCol,
      },
      vertexShader: `uniform mat4 uMirrorM; varying vec3 vW; varying vec4 vM;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vM = uMirrorM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uColor; uniform vec3 uScan; uniform vec3 uBase; uniform float uGlow; uniform float uCell; uniform float uReveal; uniform vec2 uFade;
        uniform sampler2D uMirror; uniform float uGloss; uniform vec4 uSrcPos[${SLOTS}]; uniform vec3 uSrcCol[${SLOTS}];
        varying vec3 vW; varying vec4 vM;
        float gridLine(vec2 p) { vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y), 1.0); }
        void main() {
          vec2 p = vW.xz / uCell;
          float minor = gridLine(p), major = gridLine(p / 5.0);
          float r = length(vW.xz);
          float shown = 1.0 - smoothstep(uReveal - 1.5, uReveal, r);
          float band = exp(-pow((r - uReveal) * 1.4, 2.0)) * uGlow;
          float fade = 1.0 - smoothstep(uFade.x, uFade.y, r);
          float a = (max(minor * mix(0.55, 0.42, uGloss), major * 0.95) * shown + band * max(minor, 0.08) * 0.9) * fade;
          vec3 c = mix(uColor, uScan, clamp(band, 0.0, 1.0)) * a;
          // pools of light under packets; the grid picks them up most
          for (int i = 0; i < ${SLOTS}; i++) {
            float d2 = dot(vW.xz - uSrcPos[i].xz, vW.xz - uSrcPos[i].xz);
            float g = uSrcPos[i].w / (1.0 + d2 * 2.2) * smoothstep(9.0, 0.0, d2);
            c += uSrcCol[i] * g * (0.10 + minor * 0.35) * fade; a = max(a, g * 0.35 * fade);
          }
          if (uGloss > 0.0) {
            // wet-look reflection: a vertical smear of the mirrored scene, softer the further it runs
            vec2 uv = vM.xy / vM.w; vec3 m = vec3(0.0); float t = 0.0;
            for (int i = -3; i <= 3; i++) { float k = exp(-float(i * i) * 0.16); m += min(textureLod(uMirror, uv + vec2(0.0, float(i) * 0.006), 1.6).rgb, vec3(3.0)) * k; t += k; }
            vec3 V = normalize(cameraPosition - vW);
            float fr = 0.22 + 0.6 * pow(1.0 - V.y, 3.0);
            float tile = 0.88 + 0.12 * fract(sin(dot(floor(p + 0.5), vec2(12.98, 78.23))) * 43758.5);
            c += max(m / t - uBase, 0.0) * fr * tile * uGloss * fade * shown;
            gl_FragColor = vec4(c + uBase, 1.0);
          } else {
            if (a < 0.003) discard;
            gl_FragColor = vec4(c / max(a, 0.001), a);
          }
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    onTheme((c, gl) => { mat.uniforms.uColor.value.copy(c.grid); mat.uniforms.uScan.value.copy(c.trust); mat.uniforms.uBase.value.copy(c.bg); mat.uniforms.uGlow.value = gl; });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), mat);
    plane.rotation.x = -Math.PI / 2; plane.renderOrder = -1;
    floorMesh = plane;
    // Daylight: devices sit on the paper with soft shadows
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }));
    sh.position.z = 0.002; sh.receiveShadow = true; plane.add(sh);
    onTheme((c, gl) => { sh.visible = gl < 0.01; sh.material.color.copy(c.text); });
    // scan-on reveal: a bright ring sweeps out from the centre when the scene opens
    if (!reduce) {
      const t = { tick(dt) { mat.uniforms.uReveal.value += dt * R * 1.1; if (mat.uniforms.uReveal.value > R * 1.3) { mat.uniforms.uReveal.value = 1e4; tickers.delete(t); } } };
      tickers.add(t);
    }
    return plane;
  }

  // ---------- cables ----------
  /** Tube along points with light flowing from first to last. setKey(k), setCut(bool). */
  function cable(points, key = 'trust', { radius = 0.045, flow = 1, speed = 1.7 } = {}) {
    const cp = new THREE.CurvePath(); let total = 0;
    for (let i = 1; i < points.length; i++) { cp.add(new THREE.LineCurve3(points[i - 1].clone(), points[i].clone())); total += points[i].distanceTo(points[i - 1]); }
    let k = key, cut = false;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uBase: { value: new THREE.Color() }, uLen: { value: total }, uTime, uFlow: { value: flow }, uSpeed: { value: speed }, uGlow: { value: 1 }, uHot: { value: 0 }, uCut: { value: 0 } },
      vertexShader: 'varying float vU; varying vec3 vN; void main() { vU = uv.x; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform vec3 uBase; uniform float uLen; uniform float uTime; uniform float uFlow; uniform float uSpeed; uniform float uGlow; uniform float uHot; uniform float uCut;
        varying float vU; varying vec3 vN;
        void main() {
          float s = vU * uLen;
          float gap = abs(s - uLen * 0.5) - 0.42;
          if (uCut > 0.5 && gap < 0.0) discard;
          float ph = fract((s - uTime * uSpeed) / 2.6);
          float comet = pow(ph, 7.0) * smoothstep(1.0, 0.97, ph) * uFlow * (1.0 - uCut);
          float core = 0.55 + 0.45 * vN.z;
          vec3 dark = uColor * core * (0.2 + uHot * 0.75 + comet * (1.1 + uHot * 1.2)) + uColor * uCut * exp(-gap * 5.0) * 2.0;
          vec3 day = mix(uColor, uBase, (1.0 - uHot) * 0.35 * (1.0 - comet));
          gl_FragColor = vec4(mix(day, dark, uGlow), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const paint = (c = colors, gl = glow) => {
      if (!c) return;
      const u = mat.uniforms; u.uColor.value.copy(c[k]); u.uBase.value.copy(c.bg); u.uGlow.value = gl > 0.01 ? 1 : 0;
      u.uHot.value = k === 'trust' || k === 'muted' ? (k === 'trust' ? 0.12 : 0) : 0.8; u.uCut.value = cut ? 1 : 0; u.uFlow.value = reduce ? 0 : flow;
    };
    onTheme(paint);
    const m = new THREE.Mesh(new THREE.TubeGeometry(cp, Math.min(200, Math.max(8, Math.ceil(total * 5))), radius, 8, false), mat);
    m.setKey = k2 => { if (k !== k2) { k = k2; paint(); } };
    m.setCut = v => { cut = v; paint(); };
    return m;
  }

  // ---------- packet trails: a tube with a bright head ----------
  /** set(points) once per trip, then progress(0..1) each frame. Tail length is in world units. */
  function path(key = 'trust', { radius = 0.055, tail = 2.6 } = {}) {
    let k = key;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uHead: { value: 0 }, uLen: { value: 0.3 }, uGlow: { value: 1 } },
      vertexShader: 'varying float vU; void main() { vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform float uHead; uniform float uLen; uniform float uGlow; varying float vU;
        void main() {
          if (vU > uHead) discard;
          float t = 1.0 - (uHead - vU) / uLen;
          if (t <= 0.0) discard;
          float a = pow(t, 1.8);
          vec3 c = mix(uColor, vec3(1.0), pow(a, 6.0) * 0.7 * uGlow) * (1.0 + a * a * 1.5 * uGlow);
          gl_FragColor = vec4(c, a * (0.45 + 0.55 * uGlow));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    onTheme((c, gl) => { mat.uniforms.uColor.value.copy(c[k]); mat.uniforms.uGlow.value = gl; additive(mat); });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.visible = false; mesh.frustumCulled = false;
    return {
      mesh,
      set(points) {
        mesh.geometry.dispose();
        const cp = new THREE.CurvePath(); let total = 0;
        for (let i = 1; i < points.length; i++) { cp.add(new THREE.LineCurve3(points[i - 1].clone(), points[i].clone())); total += points[i].distanceTo(points[i - 1]); }
        if (!total) { mesh.visible = false; return; }
        mesh.geometry = new THREE.TubeGeometry(cp, Math.min(240, Math.max(16, Math.ceil(total * 10))), radius, 6, false);
        mat.uniforms.uLen.value = Math.min(1, tail / total);
        mat.uniforms.uHead.value = 0;
      },
      progress(p) { mat.uniforms.uHead.value = p; mesh.visible = !reduce && p > 0; },
      hide() { mesh.visible = false; },
      setKey(key2) { k = key2; if (colors) mat.uniforms.uColor.value.copy(colors[k]); },
    };
  }

  // ---------- arrival pulse ----------
  const ringGeo = new THREE.RingGeometry(0.46, 0.52, 64); ringGeo.userData.keep = true;
  function pulse(key = 'trust') {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    track(mat, key, false, 1.8); onTheme(() => additive(mat));
    const mesh = new THREE.Mesh(ringGeo, mat); mesh.rotation.x = -Math.PI / 2; mesh.visible = false;
    let life = 0;
    tickers.add({
      tick(dt) {
        if (life <= 0) return;
        life -= dt;
        const k = 1 - Math.max(life, 0) / 0.8, e = 1 - Math.pow(1 - k, 2.5);
        mesh.scale.setScalar(reduce ? 1.4 : 0.8 + e * 2.6);
        mat.opacity = reduce ? 0.8 : Math.pow(1 - k, 1.6) * 0.9;
        if (life <= 0) mesh.visible = false;
      },
    });
    return { mesh, fire(p, key2) { if (key2) retrack(mat, key2); mesh.position.set(p.x, 0.04, p.z); mesh.visible = true; life = 0.8; }, setKey: k => retrack(mat, k) };
  }

  // ---------- shards ----------
  /** Something shattered: fire(point, key, dir?) throws shards that bounce once and fade. Skipped for reduced motion. */
  function burst(key = 'alert', n = 34) {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); track(mat, key, false, 2.4);
    const mesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.085), mat, n);
    mesh.visible = false; mesh.frustumCulled = false;
    const P = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: 0, s: 1 }));
    const o = new THREE.Object3D(); let life = 0; const T = 1.5;
    tickers.add({
      tick(dt) {
        if (life <= 0) return;
        life -= dt; const f = Math.max(0, life / T);
        P.forEach((q, i) => {
          q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt);
          if (q.p.y < 0.05 && q.v.y < 0) { q.p.y = 0.05; q.v.y *= -0.35; q.v.x *= 0.6; q.v.z *= 0.6; }
          q.r.x += q.w * dt; q.r.y += q.w * 0.7 * dt;
          o.position.copy(q.p); o.rotation.copy(q.r); o.scale.setScalar(q.s * Math.min(1, f * 1.8)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true; setGain(mat, 0.6 + f * 2.4);
        if (life <= 0) mesh.visible = false;
      },
    });
    return {
      mesh,
      fire(p, k, dir) {
        if (reduce) return;
        if (k) retrack(mat, k);
        P.forEach(q => {
          const a = Math.random() * Math.PI * 2, s = 0.8 + Math.random() * 2.4;
          q.p.copy(p); q.v.set(Math.cos(a) * s, 1 + Math.random() * 3, Math.sin(a) * s); if (dir) q.v.addScaledVector(dir, 1 + Math.random() * 1.8);
          q.w = 4 + Math.random() * 10; q.s = 0.4 + Math.random() * 1.1;
        });
        mesh.visible = true; life = T;
      },
    };
  }

  // ---------- encrypted tunnel ----------
  function tunnel(len, radius = 0.55, key = 'ok') {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uTime, uGlow: { value: 1 }, uLen: { value: len }, uOpen: { value: reduce ? 1 : 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uGlow; uniform float uLen; uniform float uOpen; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float x = (1.0 - vUv.y) ; if (x > uOpen) discard;
          vec2 q = vec2(vUv.x * 14.0, vUv.y * uLen * 3.2); q.x += 0.5 * mod(floor(q.y), 2.0);
          vec2 g = abs(fract(q) - 0.5); float cell = smoothstep(0.42, 0.49, max(g.x, g.y));
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8);
          float wave = pow(0.5 + 0.5 * sin(vUv.y * uLen * 1.6 + uTime * 2.4), 8.0);
          float tip = exp(-(uOpen - x) * 30.0) * step(uOpen, 0.999);
          float a = 0.05 + f * 0.42 + cell * (0.12 + wave * 0.3) + tip;
          gl_FragColor = vec4(uColor * (1.0 + (f * 0.6 + tip * 2.0) * uGlow), min(a, 1.0) * mix(0.75, 0.6, uGlow));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    onTheme((c, gl) => { mat.uniforms.uColor.value.copy(c[key]); mat.uniforms.uGlow.value = gl; additive(mat); });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 40, 1, true), mat);
    m.rotation.z = Math.PI / 2; m.visible = false;
    m.open = () => { m.visible = true; mat.uniforms.uOpen.value = reduce ? 1 : 0; };
    tickers.add({ tick(dt) { const u = mat.uniforms.uOpen; if (m.visible && u.value < 1) u.value = Math.min(1, u.value + dt * 1.6); } });
    return m;
  }

  // ---------- cloud ----------
  /** Ray-marched puffs inside a box; w is its width. setEnergy lights it from within. */
  function cloud(w = 3.2, key = 'trust', steps = 26) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uIn: { value: new THREE.Color() }, uTime, uEnergy: { value: 0 } },
      vertexShader: 'varying vec3 vP; varying vec3 vO; void main() { vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uIn; uniform float uTime; uniform float uEnergy; varying vec3 vP; varying vec3 vO;
        float h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float sm(float a, float b) { float k = 0.09, q = max(k - abs(a - b), 0.0) / k; return min(a, b) - q * q * k * 0.25; }
        float dens(vec3 p) {
          float d = length(p - vec3(0.0, 0.02, 0.0)) - 0.2;
          d = sm(d, length(p - vec3(-0.21, -0.05, 0.02)) - 0.15); d = sm(d, length(p - vec3(0.22, -0.04, 0.0)) - 0.155);
          d = sm(d, length(p - vec3(-0.09, 0.1, -0.03)) - 0.13); d = sm(d, length(p - vec3(0.11, 0.09, 0.03)) - 0.12);
          vec3 q = p * 11.0 + vec3(uTime * 0.12, 0.0, uTime * 0.05);
          d += (n(q) - 0.5) * 0.085 + (n(q * 2.3) - 0.5) * 0.04;
          return clamp(-d * 26.0, 0.0, 1.0) * smoothstep(-0.2, -0.13, p.y);
        }
        void main() {
          vec3 rd = normalize(vP - vO), p = vP;
          vec3 b = vec3(0.5, 0.3, 0.3), t2 = (sign(rd) * b - p) / rd; float L = min(t2.x, min(t2.y, t2.z));
          float st = L / ${steps}.0; p += rd * st * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
          vec3 sun = normalize(vec3(-0.35, 0.9, 0.35)); vec3 c = vec3(0.0); float a = 0.0;
          for (int i = 0; i < ${steps}; i++) {
            float d = dens(p);
            if (d > 0.01) {
              float s = exp(-(dens(p + sun * 0.05) + dens(p + sun * 0.11)) * 1.3);
              float k = 1.0 - exp(-d * st * 34.0);
              vec3 e = mix(uShade, uLit, s) + uIn * uEnergy * exp(-dot(p, p) * 26.0) * 2.2;
              c += e * k * (1.0 - a); a += k * (1.0 - a);
              if (a > 0.98) break;
            }
            p += rd * st;
          }
          if (a < 0.01) discard;
          gl_FragColor = vec4(c / a, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    let k = key;
    const paint = (c = colors, gl = glow) => {
      if (!c) return; const u = mat.uniforms;
      u.uIn.value.copy(c[k]).multiplyScalar(gl > 0.01 ? 1 : 0.15);
      if (gl > 0.01) { u.uLit.value.copy(c[k]).lerp(white, 0.35).multiplyScalar(0.62); u.uShade.value.copy(c.surface).lerp(c[k], 0.07); }
      else { u.uLit.value.set(1, 1, 1); u.uShade.value.copy(c[k]).lerp(c.bg, 0.45); }
    };
    onTheme(paint);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.6), mat); m.scale.setScalar(w);
    m.setKey = k2 => { k = k2; paint(); }; m.setEnergy = e => { mat.uniforms.uEnergy.value = e; };
    return m;
  }

  // ---------- drifting dust ----------
  function motes(n = 170) {
    const pos = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([(Math.random() - 0.5) * 26, 0.2 + Math.random() * 5, (Math.random() - 0.5) * 16], i * 3); sd[i] = Math.random(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float seed; uniform float uTime; varying float vA;
        void main() { vec3 p = position; p.y = 0.15 + mod(p.y + uTime * (0.03 + seed * 0.06), 5.0); p.x += sin(uTime * 0.2 + seed * 40.0) * 0.4;
          vA = (0.25 + 0.75 * seed) * smoothstep(0.0, 0.8, p.y) * smoothstep(5.0, 3.0, p.y);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (14.0 + seed * 26.0) / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vA * 0.4);
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    onTheme((c, gl) => { mat.uniforms.uColor.value.copy(c.trust); pts.visible = gl > 0.01; });
    return pts;
  }

  return {
    line, wire, lit, rbox, segments, cable, bloom, grid, path, pulse, burst, tunnel, cloud, motes, track, source, charge, onTheme, uTime,
    recolor: retrack, gain: setGain, tickers,
    get reduce() { return reduce; },
    /** engine hooks */
    get floor() { return floorMesh; },
    lamps,
    setMirror(tex, matrix) { uMirror.value = tex; uGloss.value = tex ? 1 : 0; if (matrix) uMirrorM.value = matrix; },
    setPost(v) { post = v; if (colors) tracked.forEach(apply); },
    retheme(c, g) { colors = c; glow = g; tracked.forEach(apply); fns.forEach(fn => fn(c, g)); },
    tick(dt) { if (!reduce) uTime.value += dt; tickLights(dt); tickers.forEach(t => t.tick(dt)); },
    setReduce(v) { reduce = v; },
    reset() { tracked.clear(); fns.length = 0; tickers.clear(); sources.length = 0; slots.forEach(s => { s.src = null; s.a = 0; s.light = null; }); floorMesh = null; },
  };
}

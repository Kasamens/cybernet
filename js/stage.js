/* Stage craft the engine mounts around every scene: lighting rigs, reflections to light metal with, camera moves.
 * Nothing here moves when reduced motion is on.
 */
export function makeStage(THREE, renderer) {
  // ---------- environment maps: a small studio of light panels, baked once per theme ----------
  const envs = {};
  function env(dark) {
    const id = dark ? 'dark' : 'day';
    if (envs[id]) return envs[id];
    const s = new THREE.Scene(), junk = [];
    const add = (geo, color, k, x, y, z) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); junk.push(geo, m); };
    add(new THREE.SphereGeometry(30, 24, 12), dark ? 0x0a1420 : 0xdfe8ee, 1, 0, 0, 0.001);
    if (dark) {
      add(new THREE.PlaneGeometry(16, 3), 0xcfeaff, 2.4, -4, 12, -6);
      add(new THREE.PlaneGeometry(3, 12), 0x3fe6ff, 4, -14, 4, 3);
      add(new THREE.PlaneGeometry(3, 12), 0x6f8cff, 3, 14, 5, 1);
      add(new THREE.PlaneGeometry(12, 1.2), 0xffffff, 2.5, 3, 7, 13);
    } else {
      add(new THREE.PlaneGeometry(20, 14), 0xffffff, 1.6, 0, 14, 4);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    envs[id] = pm.fromScene(s, 0.03).texture;
    pm.dispose(); junk.forEach(j => j.dispose());
    return envs[id];
  }

  // ---------- lights ----------
  let key, back, hemi;
  function rig(scene) {
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    key = new THREE.DirectionalLight(0xffffff, 1); key.position.set(-6, 12, 7);
    const c = key.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 1; c.far = 40; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
    back = new THREE.DirectionalLight(0xffffff, 1); back.position.set(5, 5, -10);
    scene.add(hemi, key, key.target, back);
  }
  function light(scene, dark, colors) {
    if (!key) return;
    scene.environment = env(dark); scene.environmentIntensity = dark ? 0.75 : 0.55;
    hemi.intensity = dark ? 0.25 : 0.9; key.intensity = dark ? 1.1 : 1.9; back.intensity = dark ? 1.6 : 0;
    key.color.set(dark ? 0xd8ecff : 0xffffff); if (colors.trust) back.color.copy(colors.trust);
    key.castShadow = !dark; // on near-black floors reflections do the grounding instead
  }

  // ---------- camera ----------
  const base = { target: new THREE.Vector3(), dir: new THREE.Vector3(0, 0.7, 1), dist: 14 };
  const aim = new THREE.Vector3(), foc = new THREE.Vector3(), sph = new THREE.Spherical(), off = new THREE.Vector3();
  let intro = 0, px = 0, py = 0, tx = 0, ty = 0, f = 0, hold = 0, amount = 0;
  const host = renderer.domElement.parentElement;
  host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; });
  host.addEventListener('pointerleave', () => { tx = ty = 0; });

  return {
    rig, light,
    setBase(target, dir, dist) { base.target.copy(target); base.dir.copy(dir).normalize(); base.dist = dist; },
    /** Glide in when a scene opens. */
    enter() { intro = 1; f = hold = 0; },
    /** Lean towards a moment (a block, a delivery) for a beat, then ease back. */
    focus(p, k = 0.16, secs = 1.4) { foc.copy(p); amount = k; hold = secs; },
    settle() { intro = f = hold = px = py = 0; },
    move(camera, dt, reduce) {
      if (reduce) { intro = f = hold = px = py = 0; }
      else {
        intro = Math.max(0, intro - dt / 1.9);
        px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
        hold -= dt; f += ((hold > 0 ? 1 : 0) - f) * Math.min(1, dt * (hold > 0 ? 2.6 : 1.5));
      }
      const e = intro * intro * intro;
      aim.copy(base.target).lerp(foc, f * amount * 1.3);
      sph.setFromVector3(off.copy(base.dir));
      sph.theta += px * 0.07 - e * 0.3; sph.phi = Math.min(1.5, sph.phi + py * -0.035 + e * 0.12);
      sph.radius = base.dist * (1 - f * amount) * (1 + e * 0.22);
      camera.position.setFromSpherical(sph).add(aim); camera.lookAt(aim);
    },
  };
}

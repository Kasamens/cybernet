/* The render pipeline for the full dark look: a mirrored pass for the glossy floor, an HDR scene pass, then bloom.
 * Our own small implementation (no extra vendored files). Used only on the 'high' tier; Daylight and phones
 * draw straight to the canvas instead. See pickTier() in engine.js.
 *   reflect(scene, camera, hide)  draws the scene mirrored in y = 0 into .mirror (the floor shader samples it)
 *   render(scene, camera)         scene → HDR target → bloom pyramid → canvas
 */
export function makePost(THREE, renderer) {
  const LEVELS = 6;
  const rt = extra => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
  const main = rt({ depthBuffer: true, samples: 4 });
  const mirror = rt({ depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const mips = Array.from({ length: LEVELS }, () => rt());
  const mirrorMatrix = new THREE.Matrix4();

  // ---------- fullscreen passes ----------
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene2 = new THREE.Scene();
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene2.add(quad);
  const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (uniforms, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const down = pass({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `
    uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
    vec3 s(vec2 o) {
      vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(12.0));
      if (first > 0.5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(0.55, 1.5, m); c /= 1.0 + m * 0.15; }
      return c;
    }
    void main() { gl_FragColor = vec4(s(vec2(0.0)) * 0.5 + (s(vec2(-1.0)) + s(vec2(1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0))) * 0.125, 1.0); }`);
  const up = pass({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `
    uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
    vec3 s(float x, float y) { return texture2D(t, vUv + vec2(x, y) * px).rgb; }
    void main() {
      vec3 c = s(-1.0, 0.0) + s(1.0, 0.0) + s(0.0, -1.0) + s(0.0, 1.0);
      c += (s(-0.5, 0.5) + s(0.5, 0.5) + s(0.5, -0.5) + s(-0.5, -0.5)) * 2.0;
      gl_FragColor = vec4(c / 12.0 * k, 1.0);
    }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const out = pass({ t: { value: null }, b: { value: null }, k: { value: 0.5 } }, `
    uniform sampler2D t; uniform sampler2D b; uniform float k; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k;
      // colours below 0.8 pass through untouched, so tokens stay true; only highlights roll off, towards white
      float m = max(c.r, max(c.g, c.b));
      if (m > 0.8) { float n = 0.8 + 0.2 * (1.0 - exp(-(m - 0.8) / 0.5)); c = mix(c * (n / m), vec3(n), smoothstep(1.2, 5.0, m) * 0.55); }
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; // hides banding in the dark
      gl_FragColor = vec4(c, 1.0);
    }`);
  function draw(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene2, cam); }

  // ---------- mirrored camera ----------
  const vcam = new THREE.PerspectiveCamera(), f = new THREE.Vector3(), u = new THREE.Vector3();
  const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  return {
    mirror: mirror.texture, mirrorMatrix,
    setSize(w, h) {
      main.setSize(w, h); mirror.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
      mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    },
    /** Point the renderer at the HDR target, so shaders compiled now match the ones used later. */
    bind() { renderer.setRenderTarget(main); },
    reflect(scene, camera, hide) {
      camera.updateMatrixWorld();
      camera.getWorldDirection(f); u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      vcam.position.set(camera.position.x, -camera.position.y, camera.position.z);
      vcam.up.set(u.x, -u.y, u.z);
      vcam.lookAt(vcam.position.x + f.x, vcam.position.y - f.y, vcam.position.z + f.z);
      vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      vcam.updateMatrixWorld();
      mirrorMatrix.copy(BIAS).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
      const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
      renderer.setRenderTarget(mirror); renderer.render(scene, vcam);
      hide.forEach((o, i) => { o.visible = was[i]; });
      renderer.setRenderTarget(null);
    },
    render(scene, camera) {
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      let src = main;
      mips.forEach((m, i) => {
        down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1;
        draw(down, m); src = m;
      });
      const auto = renderer.autoClear; renderer.autoClear = false;
      for (let i = LEVELS - 1; i > 0; i--) {
        up.uniforms.t.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); up.uniforms.k.value = 0.85;
        draw(up, mips[i - 1]);
      }
      renderer.autoClear = auto;
      out.uniforms.t.value = main.texture; out.uniforms.b.value = mips[0].texture;
      draw(out, null);
    },
  };
}

/* Week 2 · Security foundations: the CIA triad, hashing vs encryption, public keys and signatures,
 * passwords / MFA / passkeys, authentication vs authorization, least privilege.
 * Hashing and encryption on day 9 are real (Web Crypto, in this page only). Other numbers are illustrative.
 */
import { CN } from '../js/engine.js';
import { term } from '../js/glossary.js';
import { world } from './kit.js';

// ---------- Day 8 ----------
CN.register({
  id: 'cia-triad',
  prompt: '<strong>Try this:</strong> set off a leak and see which leg gives way. Try the wrong defence first, then the right one. Then put a defence in place <em>before</em> the trouble starts.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1, LEG = 1.7, R = 1.55;
    const LEGS = {
      c: { name: 'Confidentiality', q: 'only the right people can see it', event: 'Leak', defence: 'Encryption and access control', x: -R, z: 0.5 },
      i: { name: 'Integrity', q: 'nobody has changed it', event: 'Tampering', defence: 'Checksums and signatures', x: 0, z: 1.5 },
      a: { name: 'Availability', q: 'it’s there when you need it', event: 'Outage', defence: 'Backups and spare capacity', x: R, z: 0.5 },
    };
    const top = new T.Group(); top.position.y = LEG; S.add(top);
    const slab = G.wire(new T.CylinderGeometry(2.05, 2.05, 0.2, 56), 'trust', { width: 1.4 }); slab.position.set(0, 0.1, 0.3); top.add(slab);
    const crystal = G.wire(new T.IcosahedronGeometry(0.85, 0), 'trust', { idle: 1.3, fillOpacity: 0.9 }); crystal.position.set(0, 1.35, 0.3); top.add(crystal);
    const halo = G.bloom('trust', 4, 0.3); halo.position.copy(crystal.position); top.add(halo);
    const data = ctx.tag('Your data', V(0, 4.45, 0.3), 'trust');
    const tilt = w.spring(0, 4), tiltDir = { x: 0, z: 0 };
    Object.entries(LEGS).forEach(([k, l]) => {
      l.obj = G.wire(new T.CylinderGeometry(0.17, 0.24, 1, 28), 'trust', { width: 1.3, idle: 0.8 }); S.add(l.obj);
      l.len = w.spring(LEG, 5, v => { l.obj.scale.y = v; l.obj.position.set(l.x, v / 2, l.z + 0.1); });
      l.ring = G.lit(new T.TorusGeometry(0.42, 0.03, 8, 48), 'ok', { idle: 1.6 }); l.ring.rotation.x = Math.PI / 2; l.ring.visible = false; w.put(l.ring, l.x, 0.35, l.z + 0.1);
      l.tag = ctx.tag(l.name, V(l.x * (narrow ? 1.35 : 1.5), 0.05, l.z + (k === 'i' ? 1 : 0.95)), '');
      l.armed = false;
    });
    const snoop = w.node(D.laptop('threat'), 'threat', -6 * sx, narrow ? -3 : -0.6, { label: 'A stranger', tagCls: 'threat' });
    const user = w.node(D.laptop('trust'), 'trust', 6 * sx, narrow ? -3 : -0.6, { label: 'You, working', tagCls: 'trust' });
    const cable = w.cable(V(1.9, 0, 0), user.p);
    const leak = w.mover({ key: 'alert', glow: 'alert' }), use = w.mover({ key: 'text', glow: 'trust' }), hit = w.flash('alert');
    let broken = null, last = 'All three legs are standing', incidents = 0, idle = 1.2;

    function paint() {
      Object.entries(LEGS).forEach(([k, l]) => {
        const b = broken === k; l.len.to = b ? LEG * 0.5 : LEG; l.obj.setKey(b ? 'alert' : l.armed ? 'ok' : 'trust'); l.ring.visible = l.armed;
        l.tag.set(l.name + (b ? ' ✕' : l.armed ? ' ✓' : '')).cls(b ? 'alert' : l.armed ? 'ok' : '');
      });
      if (broken) { tiltDir.x = LEGS[broken].z - 0.3; tiltDir.z = -LEGS[broken].x; }
      tilt.to = broken ? 1 : 0;
      const key = broken === 'c' ? 'alert' : broken === 'i' ? 'threat' : broken === 'a' ? 'muted' : 'trust';
      crystal.setKey(key); halo.setKey(key); halo.visible = broken !== 'a'; cable.setCut(broken === 'a');
      data.set(!broken ? 'Your data' : (narrow ? { c: 'Seen', i: 'Changed', a: 'Unreachable' } : { c: 'Your data: seen by a stranger', i: 'Your data: changed', a: 'Your data: unreachable' })[broken]).cls(broken ? 'alert' : 'trust');
    }
    function strike(k) {
      const l = LEGS[k]; incidents++; w.clear(); ctx.focus(V(l.x, 1.4, 0), 0.12);
      const from = V(0, LEG + 1.3, 0.3);
      if (l.armed) {
        hit.at(V(l.x, 1.1, l.z + 0.5), 'Held', 1.8);
        if (broken === k) broken = null;
        last = `${l.event}: stopped, because ${l.defence.toLowerCase()} was already in place`; ctx.announce(last); paint(); return;
      }
      broken = k; paint();
      if (k === 'c') leak.go([from, V(-3 * sx, 3, 0), snoop.p.clone().setY(0.9)], 5, () => snoop.obj.hit(snoop.p), 'a copy of your data');
      else hit.at(k === 'i' ? from : V(4 * sx, 0.6, -0.3), k === 'i' ? 'Changed' : 'No answer', 2);
      last = `${l.event}: ${l.name.toLowerCase()} is broken`; ctx.announce(`${l.event}. ${l.name} is broken.`);
    }
    function defend(k) {
      const l = LEGS[k]; l.armed = true;
      if (broken === k) { broken = null; last = `${l.defence} restored ${l.name.toLowerCase()}`; }
      else if (broken) last = `${l.defence} protects ${l.name.toLowerCase()}, but the broken leg is ${LEGS[broken].name.toLowerCase()}`;
      else last = `${l.defence} now guards ${l.name.toLowerCase()}`;
      ctx.announce(last); paint();
    }
    Object.entries(LEGS).forEach(([k, l]) => ui.button(l.event, () => strike(k)));
    Object.entries(LEGS).forEach(([k, l]) => ui.button(l.defence, () => defend(k), { ghost: true, title: 'Put this defence in place' }));
    ui.button('Reset', () => { w.clear(); broken = null; incidents = 0; Object.values(LEGS).forEach(l => { l.armed = false; }); last = 'All three legs are standing'; paint(); }, { ghost: true });
    w.start(dt => {
      top.rotation.x = tiltDir.x * tilt.v * 0.15; top.rotation.z = tiltDir.z * tilt.v * 0.15;
      if (!ctx.reduce && broken !== 'a') crystal.rotation.y += dt * 0.5;
      if (!broken && !use.active && (idle -= dt) <= 0) { idle = 1.6; use.go([V(0, LEG + 1, 0.3), user.p.clone().setY(0.9)], 4); }
      Object.entries(LEGS).forEach(([k, l]) => ctx.readout(k, l.name, broken === k ? 'broken' : l.armed ? `protected by ${l.defence.toLowerCase()}` : `standing (${l.q})`, broken === k ? 'alert' : l.armed ? 'ok' : ''));
      ctx.readout('n', 'Incidents', incidents); ctx.readout('last', 'Last event', last, broken ? 'alert' : '');
    });
    paint();
    ctx.fit(narrow ? 9.6 : 15, narrow ? 9 : 7.2, V(0, 1.9, 0), narrow ? V(0, 0.75, 1) : V(0, 0.42, 1));
  },
  body: `
    <p class="lede">When people say “secure”, they usually mean three different things at once. Your data should be private, it should be correct, and it should be there when you need it. Security people call these ${term('cia', 'confidentiality, integrity and availability')}.</p>
    <h2>One question for each leg</h2>
    <ul class="points">
      <li><b>Confidentiality: who can see it?</b>A stolen password list, a lost unlocked phone, or an email sent to the wrong person all break this leg.</li>
      <li><b>Integrity: has it been changed?</b>An altered invoice, an edited grade, or a corrupted file. The data is still there, but you can’t rely on it.</li>
      <li><b>Availability: can I get to it?</b>A dead laptop, a website that’s down, or files locked by ${term('ransomware', 'ransomware')}. Nobody read your data, and you still lost it for now.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>The three legs need different defences. Encrypting your photos keeps them private, but does nothing if your only copy is on a phone that falls in the sea. When something goes wrong, ask which leg broke, and you’ll know which kind of fix to reach for.</p>
    <p>The legs can also pull against each other. A door with ten locks is very private and not very available. Good security picks the balance that suits what you’re protecting.</p>
  `,
  deeper: `
    <ul>
      <li><b>Impact ratings.</b> US federal systems are rated low, moderate or high for each leg separately (FIPS 199), because a public website may need little confidentiality but a lot of integrity.</li>
      <li><b>Incidents often hit more than one leg.</b> Modern ransomware commonly copies files before locking them, so it breaks confidentiality as well as availability.</li>
      <li><b>Integrity controls</b> include hashes, digital signatures, version history, database constraints and append-only logs.</li>
      <li><b>Availability controls</b> include redundancy, backups, capacity planning, rate limiting and tested recovery plans.</li>
      <li><b>Useful additions.</b> Authenticity (is it really from them?) and non-repudiation (can they deny it later?) are often listed alongside the three.</li>
    </ul>
    <p>Standards: <a href="https://csrc.nist.gov/pubs/fips/199/final" rel="noopener">FIPS 199 (security categories)</a>.</p>
  `,
});

// ---------- Day 9 ----------
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
CN.register({
  id: 'hashing-encryption',
  prompt: '<strong>Try this:</strong> hash the text, then press <em>Change one letter</em> and watch about half of the 256 lights flip. Then encrypt it, and try both keys.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.56 : 1, HX = -3.7 * sx, EX = 3.7 * sx, Z = 0.6;
    // the hash machine: a hopper on top, no way back in from the other side
    const mill = w.node(D.box(1.9, 1.25, 1.3, 0.09, 'trust'), 'trust', HX, Z);
    mill.obj.position.y = 0.63;
    const hopper = w.put(G.wire(new T.CylinderGeometry(0.72, 0.3, 0.55, 40, 1, true), 'trust', { width: 1.3 }), HX, 1.55, Z);
    const blade = w.put(G.lit(new T.TorusGeometry(0.36, 0.05, 8, 6), 'trust', { idle: 1.2 }), HX, 0.68, Z + 0.68);
    ctx.tag('Hash: one way', V(HX, 0.05, Z + 1.5), 'trust');
    // 256 lights: one per bit of the SHA-256 result
    const N = 16, cell = narrow ? 0.17 : 0.2, bits = new T.InstancedMesh(new T.PlaneGeometry(cell * 0.78, cell * 0.78), new T.MeshBasicMaterial({ side: T.DoubleSide }), N * N);
    const o3 = new T.Object3D(), panel = V(HX, 2.25, Z - 1.7);
    for (let i = 0; i < N * N; i++) { o3.position.set((i % N - (N - 1) / 2) * cell, ((N - 1) - Math.floor(i / N)) * cell, 0); o3.updateMatrix(); bits.setMatrixAt(i, o3.matrix); bits.setColorAt(i, new T.Color(0, 0, 0)); }
    w.put(bits, panel.x, panel.y, panel.z);
    const frame = w.put(D.box(N * cell + 0.3, N * cell + 0.3, 0.08, 0.03, 'trust'), panel.x, panel.y + (N - 1) / 2 * cell, panel.z - 0.09); frame.castShadow = false;
    // the lockbox
    const box = w.node(D.box(1.9, 1.25, 1.3, 0.09, 'ok'), 'ok', EX, Z); box.obj.position.y = 0.63;
    const lock = w.put(D.padlock('ok', 1.15), EX, 0.22, Z + 0.72);
    const keyGood = w.put(D.key('ok', 1.25), EX + 1.9 * sx, 1.9, Z), keyBad = w.put(D.key('threat', 1.25), EX + 1.9 * sx, 1.9, Z); keyBad.visible = false;
    ctx.tag('Encryption: two way', V(EX, 0.05, Z + 1.5), 'ok');
    const outH = ctx.tag('', V(HX, 1.95, Z - 1.6), 'trust').show(false), outE = ctx.tag('', V(EX, narrow ? 3.4 : 2.9, Z), '').show(false);
    const m = w.mover({ key: 'text', glow: 'trust' }), e = w.mover({ key: 'text', glow: 'ok' }), no = w.flash('alert');
    const kGlide = w.glide(keyGood), bGlide = w.glide(keyBad);
    let cur = null, prev = null, flipped = 0, hash = '', cipher = null, state = 'nothing yet', spin = 0, busyE = false, key = null, busyH = false;

    const input = ui.el('input'); Object.assign(input, { type: 'text', maxLength: 28, value: 'meet at noon', autocomplete: 'off', spellcheck: false });
    const lab = ui.el('label', 'ctl', 'Text (not a real password)'); lab.append(input); ui.add(lab);
    const text = () => input.value || ' ';

    const colOn = new T.Color(), colOff = new T.Color(), colNew = new T.Color();
    function paintBits() {
      if (!ctx.colors.trust) return;
      colOn.copy(ctx.colors.trust); colOff.copy(ctx.colors['surface-2']); colNew.copy(ctx.colors.alert);
      for (let i = 0; i < 256; i++) { const on = cur && cur[i], ch = cur && prev && cur[i] !== prev[i]; bits.setColorAt(i, on ? (ch ? colNew : colOn) : ch ? colNew.clone().lerp(colOff, 0.72) : colOff); }
      bits.instanceColor.needsUpdate = true;
    }
    ctx.onTheme(paintBits);
    async function digest(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
    function hashIt(announce = true) {
      if (busyH) return; busyH = true;
      const s = text(); spin = 1.6; outH.show(false);
      m.go([V(HX - 1.8 * sx, 3, Z), V(HX, 2.6, Z), V(HX, 1.3, Z)], 4, async () => {
        const d = await digest(s); prev = cur; cur = []; d.forEach(b => { for (let i = 7; i >= 0; i--) cur.push((b >> i) & 1); });
        flipped = prev ? cur.reduce((n, b, i) => n + (b !== prev[i] ? 1 : 0), 0) : 0; hash = toHex(d);
        paintBits(); outH.set(hash.slice(0, narrow ? 10 : 20) + '…').show(true); busyH = false;
        if (announce) ctx.announce(`Hash ready.${prev ? ` ${flipped} of 256 bits changed.` : ''}`);
      }); m.tag.el.textContent = s; m.tag.show(true);
    }
    function nudge() {
      const s = text(), i = Math.floor(Math.random() * s.length), c = s.charCodeAt(i), n = c >= 97 && c < 122 || c >= 65 && c < 90 ? String.fromCharCode(c + 1) : 'a';
      input.value = s.slice(0, i) + (n === s[i] ? 'b' : n) + s.slice(i + 1); hashIt();
    }
    async function encrypt() {
      if (busyE) return; busyE = true; const s = text();
      key ||= await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(s));
      lock.setOpen(true); outE.show(false);
      e.look('text', 'ok').go([V(EX - 1.8 * sx, 3, Z), V(EX, 2.4, Z), V(EX, 1, Z)], 4, () => {
        cipher = { iv, data }; lock.setOpen(false); state = 'locked'; busyE = false; ctx.announce('Encrypted. Only the key can turn it back.');
        outE.set(toHex(data).slice(0, narrow ? 10 : 22) + '…').cls('ok').show(true);
      }); e.tag.el.textContent = s; e.tag.show(true);
    }
    function open(good) {
      if (busyE) return;
      if (!cipher) { state = 'nothing locked yet: encrypt first'; return; }
      busyE = true; const k = good ? keyGood : keyBad, g = good ? kGlide : bGlide, home = V(EX + 1.9 * sx, 1.9, Z);
      keyBad.visible = !good; keyGood.visible = good;
      g.go([V(EX + 0.2, 0.9, Z + 1.6), V(EX, 0.5, Z + 1.05)], 4, async () => {
        let plain = null;
        try { const use = good ? key : await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['decrypt', 'encrypt']); plain = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cipher.iv }, use, cipher.data)); } catch { plain = null; }
        if (plain !== null) { lock.setOpen(true); state = 'opened with the right key'; outE.el.textContent = plain; outE.cls('text').show(true); ctx.announce('Decrypted: the original text is back.'); w.later(2.2, () => lock.setOpen(false)); }
        else { state = 'the wrong key failed'; no.at(V(EX, 1.2, Z + 1.1), 'Wrong key', 1.8); lock.hit && lock.hit(V(EX, 0.6, Z)); ctx.announce('The wrong key does not work.'); }
        w.later(0.8, () => g.go([home], 4, () => { busyE = false; keyGood.visible = true; keyBad.visible = false; }));
      });
    }
    ui.button('Hash it', () => hashIt()); ui.button('Change one letter', nudge); ui.button('Encrypt it', encrypt);
    ui.button('Turn the hash back', () => {
      no.at(V(HX, 1.2, Z + 1), hash ? 'No way back' : 'Nothing hashed yet', 2);
      ctx.announce('A hash can’t be turned back. There is no key, because nothing was locked: the text was only fingerprinted.');
    }, { ghost: true });
    ui.button('Open with the key', () => open(true), { ghost: true }); ui.button('Open with a wrong key', () => open(false), { ghost: true });
    w.start(dt => {
      if (spin > 0) { spin -= dt; if (!ctx.reduce) blade.rotation.z += dt * 9; mill.obj.setEnergy && mill.obj.setEnergy(Math.min(1, spin)); }
      ctx.readout('h', 'Hash (SHA-256)', hash ? hash.slice(0, 32) + '…' : 'not hashed yet', hash ? 'trust' : '');
      ctx.readout('f', 'Lights that changed', prev ? `${flipped} of 256 (${Math.round(flipped / 2.56)}%)` : 'hash twice to compare');
      ctx.readout('r', 'Turn the hash back?', 'not possible: there is no key');
      ctx.readout('e', 'Lockbox', state, state.includes('right') ? 'ok' : state.includes('failed') ? 'alert' : '');
      ctx.readout('p', 'Where this runs', 'only in this page; nothing is sent');
    });
    hashIt(false);
    ctx.fit(narrow ? 9.4 : 15, narrow ? 9.5 : 7.4, V(0, 2.2, 0), narrow ? V(0, 0.6, 1) : V(0, 0.4, 1));
  },
  body: `
    <p class="lede">Two tools get mixed up all the time. ${term('encryption', 'Encryption')} locks something so that it can be unlocked later with a key. A ${term('hash', 'hash')} makes a fingerprint of something, and there is no way back.</p>
    <h2>Which tool for which job?</h2>
    <ul class="points">
      <li><b>Use encryption to keep something and hide it</b>Messages, files, your whole phone. You want the original back, so there has to be a key.</li>
      <li><b>Use a hash to recognise something</b>Has this download been altered? Is this the same file as before? Compare the fingerprints.</li>
      <li><b>One small change, a whole new hash</b>Swap one letter and about half of the bits flip. You can’t tell from two hashes whether the originals were similar.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>A well-run website never stores your password. It stores a slow, ${term('salt', 'salted')} hash of it. When you log in, it hashes what you typed and compares. If the database is stolen, the thief gets fingerprints and has to guess each password one at a time.</p>
    <p>So if a site can email you your old password, it’s storing it in a form that can be read back. Treat that as a warning, and don’t reuse that password anywhere.</p>
  `,
  deeper: `
    <ul>
      <li><b>What you just ran.</b> SHA-256 and AES-256-GCM from your browser’s Web Crypto API, with a random key that disappears when you leave this page.</li>
      <li><b>Avalanche effect.</b> A good hash flips each output bit with probability one half when any input bit changes, so the count hovers around 128 of 256.</li>
      <li><b>Fast hashes are wrong for passwords.</b> SHA-256 is built for speed, which helps someone guessing. Password hashing uses deliberately slow, memory-hungry functions such as Argon2id, scrypt or bcrypt, with a unique salt per user.</li>
      <li><b>Authenticated encryption.</b> GCM also detects tampering. That’s why the wrong key gives a clean failure here, and not garbled text.</li>
      <li><b>Encoding is neither.</b> Base64 has no key and hides nothing. Anyone can reverse it.</li>
    </ul>
    <p>Standards: <a href="https://csrc.nist.gov/pubs/fips/180-4/upd1/final" rel="noopener">FIPS 180-4 (SHA-2)</a>, <a href="https://csrc.nist.gov/pubs/fips/197/final" rel="noopener">FIPS 197 (AES)</a>, <a href="https://www.rfc-editor.org/rfc/rfc9106" rel="noopener">RFC 9106 (Argon2)</a>.</p>
  `,
});

// ---------- Day 10 ----------
CN.register({
  id: 'public-key',
  prompt: '<strong>Try this:</strong> send a locked message and watch whose key opens it. Then sign a message, switch on <em>Someone alters it on the way</em>, and sign again.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.56 : 1, AX = -5.6 * sx, BX = 5.6 * sx, Y = 1.05;
    const you = w.node(D.person('trust', 1.15), 'trust', AX, 0, { label: 'You', tagCls: 'trust', front: true });
    const sam = w.node(D.person('trust', 1.15), 'trust', BX, 0, { label: 'Sam', tagCls: 'trust', front: true });
    const mid = w.node(D.laptop('threat'), 'threat', 0, narrow ? -3.4 : -2.8, { label: narrow ? 'Someone between' : 'Someone in between', tagCls: 'threat' });
    w.cable(V(AX + 0.7, 0, 0), V(BX - 0.7, 0, 0)); w.cable(V(0, 0, 0), mid.p, 'threat', { flow: 0.7, radius: 0.03 });
    // Sam's open padlocks: a public tray anyone can take from
    const TX = narrow ? 1.7 : 2.6, TZ = narrow ? 2.6 : 2.3;
    w.put(D.box(2.5 * (narrow ? 0.8 : 1), 0.16, 0.9, 0.05, 'trust'), TX, 0.08, TZ);
    [-0.75, 0, 0.75].forEach(dx => w.put(D.padlock('trust', 0.8), TX + dx * (narrow ? 0.8 : 1), 0.17, TZ).setOpen(true));
    ctx.tag(narrow ? 'Sam’s open padlocks' : 'Sam’s open padlocks (public: take one)', V(TX, 0.05, TZ + 0.95), 'trust');
    const travel = w.put(D.padlock('trust', 0.8), TX, 0.17, TZ); travel.visible = false; const tg = w.glide(travel);
    const samKey = w.put(D.key('ok', 1.1), BX + 0.2, 2.15, 0.3), yourKey = w.put(D.key('ok', 1.1), AX - 0.2, 2.15, 0.3);
    const sg = w.glide(samKey), yg = w.glide(yourKey);
    const sKT = ctx.tag(narrow ? 'Sam’s key' : 'Sam’s private key', V(BX, 2.65, 0.3), 'ok'), yKT = ctx.tag(narrow ? 'Your key' : 'Your private key', V(AX, 2.65, 0.3), 'ok');
    const seal = w.put(G.lit(new T.TorusGeometry(0.42, 0.045, 10, 44), 'ok', { idle: 1.8 }), 0, 0, 0); seal.visible = false;
    const m = w.mover({ key: 'text', glow: 'trust', size: 0.42 }), bad = w.flash('alert'), okp = G.pulse('ok'); S.add(okp.mesh);
    const A = V(AX + 0.8, Y, 0.2), B = V(BX - 0.8, Y, 0.2);
    let tamper = false, busy = false, mode = '', between = 'nothing yet', result = 'Ready', tone = '', seen = false, altered = false;
    const lockTo = () => { if (travel.visible && mode === 'lock' && m.active && !tg.active) travel.position.set(m.position.x, m.position.y - 0.42, m.position.z + 0.18); if (seal.visible && m.active) seal.position.copy(m.position); };
    function begin(k) { w.clear(); busy = true; mode = k; seen = altered = false; between = 'nothing yet'; tone = ''; seal.visible = travel.visible = false; seal.setKey('ok'); tg.at(V(TX, 0.17, TZ)); sg.at(V(BX + 0.2, 2.15, 0.3)); yg.at(V(AX - 0.2, 2.15, 0.3)); }
    function finish(t, k) { result = t; tone = k; busy = false; ctx.announce(t); }
    function locked() {
      begin('lock'); result = 'You take one of Sam’s open padlocks'; travel.visible = true; travel.setOpen(true);
      tg.go([V(TX * 0.4, 1.8, 1.8), V(A.x, Y - 0.42, 0.38)], 6, () => {
        travel.setOpen(false); result = 'Snapped shut. Even you can’t open it now';
        m.look('text', 'trust').go([A, B], 3.4, () => {
          m.obj.visible = true; result = 'Sam uses the private key';
          sg.go([V(B.x, Y - 0.1, 0.9)], 4, () => { travel.setOpen(true); w.later(0.7, () => { m.hide(); travel.visible = false; sg.go([V(BX + 0.2, 2.15, 0.3)], 4); finish('Sam reads the message. Nobody else could', 'ok'); }); });
        }, 'locked message');
      });
    }
    function signed() {
      begin('sign'); result = 'You seal the message with your private key';
      yg.go([V(A.x, Y + 0.3, 0.5)], 4, () => {
        seal.visible = true; seal.position.copy(A); yg.go([V(AX - 0.2, 2.15, 0.3)], 4);
        m.look('text', 'ok').go([A, B], 3.4, () => {
          m.obj.visible = !altered; result = 'Sam checks the seal with your public key';
          w.later(0.8, () => {
            m.hide();
            if (altered) { seal.visible = false; bad.at(B, 'Seal doesn’t match', 2.6); finish('Rejected: the message changed after you signed it', 'alert'); }
            else { okp.fire(sam.p, 'ok'); w.later(1.6, () => { seal.visible = false; }); finish('Verified: it came from you and nobody changed it', 'ok'); }
          });
        }, 'pay Ada 20');
      });
    }
    ui.button('Send Sam a locked message', () => { if (!busy) locked(); }); ui.button('Send a signed message', () => { if (!busy) signed(); });
    ui.toggle('Someone alters it on the way', false, v => { tamper = v; });
    w.start(() => {
      lockTo();
      if (m.active && !seen && m.position.x > -0.1) {
        seen = true; ctx.focus(V(0, 1, 0), 0.1);
        if (mode === 'lock') { between = 'a locked box they can’t open'; bad.at(V(0, 1.6, -1), 'No key', 1.4); }
        else if (tamper) { altered = true; m.look('threat', 'threat').tagClass('threat').label('pay Mallory 2000'); seal.setKey('alert'); between = 'the message, and they changed it'; }
        else between = 'the message (signing doesn’t hide it)';
      }
      ctx.readout('mode', 'You’re using', mode === 'lock' ? 'Sam’s public padlock' : mode === 'sign' ? 'your own private key' : 'nothing yet');
      ctx.readout('mid', 'The person in between sees', between, mode === 'lock' && seen ? 'ok' : altered ? 'alert' : '');
      ctx.readout('res', 'Now', result, tone);
      ctx.readout('hid', 'Hidden from others?', mode === 'lock' ? 'yes' : mode === 'sign' ? 'no' : '–'); ctx.readout('who', 'Proves who sent it?', mode === 'lock' ? 'no' : mode === 'sign' ? (/^Rejected/.test(result) ? 'no: the check failed' : 'yes') : '–');
    });
    ctx.fit(narrow ? 9.4 : 14.6, narrow ? 9.5 : 7.2, V(0, 1.1, 0), narrow ? V(0, 0.95, 1) : V(0, 0.62, 1));
  },
  body: `
    <p class="lede">With an ordinary lock, both people need the same key, so how do you share it safely with someone you’ve never met? ${term('public-key', 'Public-key cryptography')} solves this with a pair of keys: one you hand out freely, and one you never show anybody.</p>
    <h2>Two keys, two uses</h2>
    <ul class="points">
      <li><b>Lock with their public key</b>Anyone can snap Sam’s padlock shut. Only Sam’s private key opens it. That keeps a message secret.</li>
      <li><b>Sign with your private key</b>Only you can make your seal. Anyone can check it with your public key. That proves who sent it.</li>
      <li><b>A seal covers every letter</b>Change a single character after signing and the check fails.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>You use this many times a day. HTTPS relies on it to agree keys and to prove a site’s identity. Your phone checks a ${term('signature', 'signature')} before installing an update. Passkeys, on day 11, are the same idea used for logging in.</p>
    <p>One question remains: how do you know a public key really belongs to Sam? That’s what certificates (day 5) and app stores are for. When your computer warns that an app is from an “unidentified developer”, it’s saying that it can’t answer that question.</p>
  `,
  deeper: `
    <ul>
      <li><b>In practice it’s a hybrid.</b> Public-key operations are slow, so they’re used to agree a short symmetric key, and AES or ChaCha20 encrypts the actual data.</li>
      <li><b>What gets signed is a hash.</b> The message is hashed (day 9) as part of signing, so any change breaks verification.</li>
      <li><b>The padlock is a metaphor.</b> Signing isn’t “encrypting with the private key” in modern schemes. ECDSA and Ed25519 are separate algorithms.</li>
      <li><b>Forward secrecy.</b> TLS 1.3 uses temporary Diffie–Hellman keys, so stealing a server’s long-term key later doesn’t unlock recorded traffic.</li>
      <li><b>Post-quantum.</b> A large quantum computer could break RSA and elliptic curves. NIST published replacements in 2024, ML-KEM for key agreement and ML-DSA for signatures, and browsers have begun using ML-KEM alongside the older methods.</li>
    </ul>
    <p>Standards: <a href="https://www.rfc-editor.org/rfc/rfc8032" rel="noopener">RFC 8032 (Ed25519)</a>, <a href="https://csrc.nist.gov/pubs/fips/203/final" rel="noopener">FIPS 203 (ML-KEM)</a>, <a href="https://csrc.nist.gov/pubs/fips/204/final" rel="noopener">FIPS 204 (ML-DSA)</a>.</p>
  `,
});

// ---------- Day 11 ----------
const YEAR = 31557600;
function howLong(s) {
  if (s < 1) return 'under a second';
  const u = [[60, 'second'], [3600, 'minute', 60], [86400, 'hour', 3600], [YEAR, 'day', 86400], [YEAR * 1000, 'year', YEAR], [YEAR * 1e6, 'thousand years', YEAR * 1e3], [YEAR * 1e9, 'million years', YEAR * 1e6], [YEAR * 1.4e10, 'billion years', YEAR * 1e9]];
  for (const [lim, name, div = 1] of u) if (s < lim) { const n = Math.max(1, Math.round(s / div)); return `${n} ${name}${name.endsWith('s') || n === 1 ? '' : 's'}`; }
  return 'longer than the universe has existed';
}
CN.register({
  id: 'passwords-mfa',
  prompt: '<strong>Try this:</strong> drag the length slider and watch the towers. Then switch between the three ways of logging in, and try both attacks on each.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const LX = narrow ? 0 : -4.3, LZ = narrow ? -3.2 : -0.6, RX = narrow ? 0 : 3.7, RZ = narrow ? 2.4 : 0.4, sx = narrow ? 0.66 : 1;
    const SETS = { lower: ['Lowercase letters', 26], mixed: ['Letters and numbers', 62], all: ['Letters, numbers and symbols', 94] };
    const RATES = [['Guessing on the login page', 10, 'Login page'], ['Stolen list, well protected', 1e4, 'Slow hash'], ['Stolen list, badly protected', 1e11, 'Fast hash']];
    const towers = RATES.map(([, rate, short], i) => {
      const x = LX + (i - 1) * (narrow ? 2.35 : 1.9), g = G.wire(new T.BoxGeometry(0.95, 1, 0.95), 'trust', { width: 1.3, idle: 0.8 }); S.add(g);
      const t = ctx.tag('', V(x, 0, LZ), ''); ctx.tag(short, V(x, 0.05, LZ + 1), '');
      return { rate, g, t, x, h: w.spring(0.1, 5, v => { g.scale.y = v; g.position.set(x, v / 2, LZ); t.pos.set(x, v + 0.35, LZ); }) };
    });
    // the login lane: a person walks up to one or two gates, then the account
    const start = V(RX - 3 * sx, 0, RZ), acct = w.node(D.server('trust', 0.95), 'trust', RX + 2.9 * sx, RZ, { label: 'Your account', tagCls: 'trust' });
    w.cable(V(start.x + 0.5, 0, RZ), V(RX + 2.4 * sx, 0, RZ));
    const gate = (x, name) => {
      const post = [-0.75, 0.75].map(dz => w.put(D.box(0.16, 1.7, 0.16, 0.04, 'trust'), x, 0.85, RZ + dz));
      const pane = w.glass(new T.PlaneGeometry(1.4, 1.5), 'trust', 0.3); pane.rotation.y = Math.PI / 2; pane.position.set(x, 0.8, RZ);
      const tag = ctx.tag(name, V(x, 2.05, RZ), '');
      return { x, post, pane, tag, set(k) { post.forEach(p => p.setKey(k)); pane.setKey(k); }, show(b) { post.forEach(p => { p.visible = b; }); pane.visible = b; tag.show(b); }, open(b) { pane.visible = !b; } };
    };
    const g1 = gate(RX - 0.7 * sx, 'Password'), g2 = gate(RX + 1 * sx, 'App code');
    const who = { you: w.put(D.person('trust', 0.95), start.x, 0, RZ), them: w.put(D.person('threat', 0.95), start.x, 0, RZ) };
    const whoTag = ctx.tag('', V(start.x, 0.05, RZ + 0.95), ''), gl = { you: w.glide(who.you), them: w.glide(who.them) };
    const stop = w.flash('alert');
    let len = 10, set = 'lower', method = 'password', out = 'Pick an attack to try', tone = '', busy = false;

    function guess() {
      const combos = len * Math.log10(SETS[set][1]);
      towers.forEach(t => {
        const lg = combos - Math.log10(2 * t.rate); t.s = 10 ** Math.min(lg, 300); t.h.to = Math.max(0.08, Math.min(3.6, (lg + 1) / 20 * 3.6));
        const k = lg < 5 ? 'alert' : lg < 9.5 ? 'threat' : 'ok'; t.k = k; t.g.setKey(k); t.t.set(narrow ? howLong(t.s).replace('longer than the universe has existed', 'ages of the universe') : howLong(t.s).replace('longer than the universe has existed', 'longer than the<br>age of the universe')).cls(k);
      });
    }
    function setup() {
      w.clear(); busy = false; out = 'Pick an attack to try'; tone = '';
      g1.tag.set(method === 'passkey' ? 'Passkey' : 'Password'); g1.set('trust'); g2.set('trust'); g1.show(true); g2.show(method === 'mfa'); acct.look('trust');
      gl.you.at(start); gl.them.at(start.clone()); who.you.visible = true; who.them.visible = false; whoTag.set('You').cls('trust'); whoTag.pos.set(start.x, 0.05, RZ + 0.95);
    }
    function done(text, k) { out = text; tone = k; busy = false; ctx.announce(text); }
    function attack(kind) {
      setup(); busy = true; who.you.visible = false; who.them.visible = true;
      whoTag.set(kind === 'stolen' ? 'Has your old password' : 'Tricked you with a fake site').cls('threat');
      const block = (g, label, text) => gl.them.go([V(g.x - 0.6, 0, RZ)], 3, () => { g.set('ok'); stop.at(V(g.x - 0.1, 1, RZ), label, 2.2); done(text, 'ok'); });
      const inside = text => gl.them.go([V(g1.x, 0, RZ), V(RX + 1.9 * sx, 0, RZ)], 3, () => { acct.look('alert'); acct.obj.hit(acct.p); done(text, 'alert'); });
      if (method === 'passkey') block(g1, 'Doesn’t fit', kind === 'stolen' ? 'Stopped: there is no password to steal or reuse' : 'Stopped: your passkey won’t answer a site with a different address');
      else if (method === 'mfa' && kind === 'stolen') { g1.open(true); g1.set('threat'); gl.them.go([V(g2.x - 0.6, 0, RZ)], 3, () => { g2.set('ok'); stop.at(V(g2.x - 0.1, 1, RZ), 'No code', 2.2); done('Stopped at the second step: they have the password but not your phone', 'ok'); }); }
      else { g1.open(true); g2.open(true); g1.set('threat'); g2.set('threat'); inside(kind === 'stolen' ? 'They’re in: the password was all they needed' : method === 'mfa' ? 'They’re in: you typed the code into the fake site, and they used it straight away' : 'They’re in: you typed the password into the fake site'); }
    }
    ui.slider({ label: 'Password length', min: 4, max: 24, value: len, fmt: v => `${v} characters`, on: v => { len = v; guess(); } });
    ui.select('Made of', Object.entries(SETS).map(([value, [label]]) => ({ value, label })), set, v => { set = v; guess(); });
    ui.chips('Way of logging in', [{ label: 'Password only', value: 'password' }, { label: 'Password + app code', value: 'mfa' }, { label: 'Passkey', value: 'passkey' }], method, v => { method = v; setup(); });
    ui.button('Try a stolen password', () => { if (!busy) attack('stolen'); }); ui.button('Try a lookalike site', () => { if (!busy) attack('fake'); });
    w.start(() => {
      const mv = who.them.visible ? who.them : who.you; whoTag.pos.x = mv.position.x;
      RATES.forEach(([name], i) => ctx.readout('t' + i, name, howLong(towers[i].s), towers[i].k));
      ctx.readout('m', 'Logging in with', { password: 'a password only', mfa: 'a password and an app code', passkey: 'a passkey' }[method]); ctx.readout('o', 'Result', out, tone);
    });
    guess(); setup();
    ctx.fit(narrow ? 7.6 : 15.6, narrow ? 10.6 : 7.4, V(0, narrow ? 1 : 1.6, narrow ? -0.4 : 0), narrow ? V(0, 0.95, 1) : V(0, 0.5, 1));
  },
  body: `
    <p class="lede">Most account break-ins don’t involve clever hacking. Someone uses a password that leaked from another site, or persuades you to type it into a fake one. Three habits fix nearly all of it.</p>
    <h2>Length, a second step, and passkeys</h2>
    <ul class="points">
      <li><b>Length beats cleverness</b>Every extra random character multiplies the work. Swapping <code>a</code> for <code>@</code> barely helps, because guessing programs try those swaps first.</li>
      <li><b>A second step limits the damage</b>With ${term('mfa', 'MFA')}, a stolen password isn’t enough. App codes are better than text messages, and either is far better than nothing.</li>
      <li><b>Passkeys can’t be typed into the wrong site</b>A ${term('passkey', 'passkey')} is a private key (day 10) held by your device. It only answers the real address, so a lookalike site gets nothing.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>The towers assume a truly <em>random</em> password. People don’t pick random ones, so a real 12-character password built from a name and a year can fall in moments. Let a password manager make them up and remember them for you, a different one for every site.</p>
    <p>Start with your email account. Whoever controls your email can reset the password on almost everything else.</p>
  `,
  deeper: `
    <ul>
      <li><b>The sums.</b> Average guesses = (set size)<sup>length</sup> ÷ 2. The rates here are round illustrative figures: 10, 10,000 and 100 billion guesses per second.</li>
      <li><b>Current guidance.</b> NIST tells services to favour length, to check new passwords against known-leaked lists, and to stop forcing regular changes or mixtures of symbols.</li>
      <li><b>Not all second factors are equal.</b> SMS can be redirected by SIM swapping. App codes can be relayed by a live phishing page, as you saw. FIDO2 security keys and passkeys resist both, because the browser binds the login to the site’s origin.</li>
      <li><b>Push fatigue.</b> Attackers with a password may send repeated approval prompts and hope you tap yes. Number matching helps. If you get a prompt you didn’t start, deny it and change the password.</li>
      <li><b>Recovery is part of the system.</b> A passkey is only as strong as the account-recovery path behind it. Save your recovery codes somewhere safe.</li>
    </ul>
    <p>Standards: <a href="https://pages.nist.gov/800-63-4/sp800-63b.html" rel="noopener">NIST SP 800-63B</a>, <a href="https://www.w3.org/TR/webauthn-3/" rel="noopener">W3C WebAuthn</a>.</p>
  `,
});

// ---------- Day 12 ----------
CN.register({
  id: 'authn-authz',
  prompt: '<strong>Try this:</strong> sign in as a visitor and try every room. Then do the same as staff and as an admin. The desk asks the same question each time; the doors don’t.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.62 : 1, DX = -3.4 * sx, DZ = narrow ? 3.7 : 1.6;
    const ROLES = { none: ['Someone without an ID', []], visitor: ['Visitor', ['lobby']], staff: ['Staff', ['lobby', 'files']], admin: ['Admin', ['lobby', 'files', 'control']] };
    const ROOMS = [['lobby', 'Reading room', 'sheet'], ['files', 'Staff files', 'drive'], ['control', 'Control room', 'server']].map(([id, name, dev], i) => {
      const x = (narrow ? -2.6 + i * 2.6 : -0.6 + i * 3.1), z = narrow ? -2.2 : -1.7, W = narrow ? 2.1 : 2.5, H = 1.9, DP = 1.9;
      // three glass walls, a lit outline and a door that slides down into the floor
      [[0, -DP / 2, W, 0], [-W / 2, 0, DP, Math.PI / 2], [W / 2, 0, DP, Math.PI / 2]].forEach(([dx, dz, len, ry]) => { const p = w.glass(new T.PlaneGeometry(len, H), 'trust', 0.09); p.position.set(x + dx, H / 2, z + dz); p.rotation.y = ry; });
      const a = W / 2, b = DP / 2, ring = G.line([V(x - a, 0.03, z + b), V(x - a, 0.03, z - b), V(x + a, 0.03, z - b), V(x + a, 0.03, z + b)], 'trust', { width: 2 }), roof = G.line([V(x - a, H, z + b), V(x - a, H, z - b), V(x + a, H, z - b), V(x + a, H, z + b), V(x - a, H, z + b)], 'trust', { width: 1.6 });
      S.add(ring, roof);
      const door = w.put(D.box(W - 0.1, H - 0.1, 0.09, 0.03, 'trust', { fillOpacity: 0.55 }), x, H / 2, z + b), slide = w.spring(0, 5, v => { door.position.y = H / 2 - v * (H - 0.06); });
      const thing = w.put(D[dev]('trust', dev === 'server' ? 0.85 : 0.9), x, 0, z - 0.25), label = narrow ? name.split(' ')[0] : name, tag = ctx.tag(label, V(x, H + 0.35, z), '');
      return { id, name, label, x, z: z + b, door, slide, thing, tag, result: 'not tried' };
    });
    // the ID desk
    const desk = w.put(D.box(1.7 * (narrow ? 0.8 : 1), 0.8, 0.6, 0.06, 'trust'), DX, 0.4, DZ - 1.2);
    ctx.tag(narrow ? 'ID desk' : 'ID desk: who are you?', V(DX, 1.35, DZ - 1.2), 'trust');
    const START = V(-6.4 * sx, 0, DZ), person = w.put(D.person('text', 1), START.x, 0, START.z), pt = ctx.tag('', V(START.x, 0.05, START.z + 0.95), ''), g = w.glide(person, pt);
    const badge = w.put(G.lit(new T.TorusGeometry(0.44, 0.035, 8, 44), 'ok', { idle: 1.7 }), 0, 0.08, 0); badge.rotation.x = Math.PI / 2; badge.visible = false;
    const no = w.flash('alert');
    let role = 'visitor', signed = false, busy = false, now = 'Waiting at the entrance', tone = '';
    function reset() {
      w.clear(); g.at(START); signed = busy = false; badge.visible = false; person.setKey(role === 'none' ? 'threat' : 'trust'); pt.set(ROLES[role][0]).cls(role === 'none' ? 'threat' : 'trust');
      ROOMS.forEach(r => { r.slide.to = 0; r.door.setKey('trust'); r.thing.setKey('trust'); r.tag.set(r.label).cls(''); r.result = 'not tried'; }); now = 'Waiting at the entrance'; tone = ''; desk.setKey('trust');
    }
    function signIn(then) {
      if (busy) return; reset(); busy = true;
      g.go([V(DX, 0, DZ)], 3, () => w.later(0.5, () => {
        if (role === 'none') { busy = false; desk.setKey('alert'); no.at(V(DX, 1, DZ - 0.6), 'Not recognised', 2.2); now = 'Turned away at the desk: no proof of who they are'; tone = 'alert'; ctx.announce(now); return; }
        signed = true; badge.visible = true; desk.setKey('ok'); now = `Identity confirmed: ${ROLES[role][0]}`; tone = 'ok'; ctx.announce(now + '. No door has opened yet.'); busy = false; if (then) then();
      }));
    }
    function tour() {
      busy = true; let i = 0;
      const next = () => {
        if (i >= ROOMS.length) { busy = false; const n = ROLES[role][1].length; now = `${ROLES[role][0]}: allowed into ${n} of 3 rooms`; tone = ''; ctx.announce(now); g.go([V(DX, 0, DZ)], 3.4); return; }
        const r = ROOMS[i++], ok = ROLES[role][1].includes(r.id);
        g.go([V(r.x, 0, DZ), V(r.x, 0, r.z + 0.7)], 3.6, () => w.later(0.35, () => {
          r.door.setKey(ok ? 'ok' : 'alert'); r.tag.set(r.label + (ok ? ' ✓' : ' ✕')).cls(ok ? 'ok' : 'alert'); r.result = ok ? 'allowed' : 'not allowed';
          if (ok) { r.slide.to = 1; r.thing.setKey('ok'); } else no.at(V(r.x, 1, r.z + 0.25), narrow ? 'No' : 'Not on your badge', 1.4);
          ctx.announce(`${r.name}: ${r.result}.`); w.later(0.9, () => g.go([V(r.x, 0, DZ)], 3.6, next));
        }));
      }; next();
    }
    ui.select('Who is it?', Object.entries(ROLES).map(([value, [label]]) => ({ value, label })), role, v => { role = v; reset(); });
    ui.button('Sign in', () => signIn()); ui.button('Try every room', () => { if (busy) return; if (signed) tour(); else signIn(tour); });
    w.start(() => {
      if (badge.visible) badge.position.set(person.position.x, 0.08, person.position.z);
      ctx.readout('a', 'Authentication (who are you?)', signed ? 'proved' : 'not proved yet', signed ? 'ok' : '');
      ROOMS.forEach(r => ctx.readout(r.id, r.name, r.result, r.result === 'allowed' ? 'ok' : r.result === 'not allowed' ? 'alert' : '')); ctx.readout('now', 'Now', now, tone);
    });
    reset();
    ctx.fit(narrow ? 9 : 15, narrow ? 9 : 6.8, V(narrow ? 0 : 0.2, 0.8, narrow ? 0.4 : 0), narrow ? V(0, 1.1, 1) : V(0, 0.75, 1));
  },
  body: `
    <p class="lede">Every secure system asks two questions, and they’re easy to blur together. ${term('authentication', 'Authentication')} asks “who are you?”. ${term('authorization', 'Authorization')} asks “what are you allowed to do?”. Answering the first one says nothing about the second.</p>
    <h2>A building with an ID desk</h2>
    <ul class="points">
      <li><b>The desk checks identity, once</b>You show something only you should have: a password, a fingerprint, a passkey.</li>
      <li><b>Every door checks permission, every time</b>Your badge is read again at each room. Being a real employee doesn’t open the control room.</li>
      <li><b>Roles keep it manageable</b>Permission usually belongs to a role such as visitor, staff or admin, and people are given roles.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Many real breaches are authorization mistakes. A website checks that you’re logged in, but forgets to check that the bill you’re opening is <em>yours</em>. The desk worked and the door was never locked.</p>
    <p>You hand out permissions too. When you press “Sign in with…” and an app asks to read your contacts, you’ve moved from the first question to the second. Read that screen, and look back through the list now and then.</p>
  `,
  deeper: `
    <ul>
      <li><b>401 and 403.</b> In HTTP, 401 means “I don’t know who you are” (despite being named Unauthorized), and 403 means “I know who you are, and no”.</li>
      <li><b>Broken access control</b> has been ranked the number one web application risk in the OWASP Top 10. Check permission on the server, for each object, on every request.</li>
      <li><b>OAuth 2.0 is authorization; OpenID Connect adds authentication.</b> “Sign in with…” buttons use both. The scopes on the consent screen are the permissions you’re granting.</li>
      <li><b>Models.</b> Role-based (RBAC) is simple. Attribute-based (ABAC) can add conditions such as time, device or location.</li>
      <li><b>Sessions.</b> After login, a cookie or token stands in for you. Steal that and you skip the desk, so tokens should be short-lived and revocable.</li>
    </ul>
    <p>Standards: <a href="https://www.rfc-editor.org/rfc/rfc6749" rel="noopener">RFC 6749 (OAuth 2.0)</a>, <a href="https://owasp.org/www-project-top-ten/" rel="noopener">OWASP Top 10</a>.</p>
  `,
});

// ---------- Day 13 ----------
CN.register({
  id: 'least-privilege',
  prompt: '<strong>Try this:</strong> steal the key ring with every key on it. Then press <em>Keep only what’s needed</em> and steal it again. Compare what falls inside the dome.',
  mount(ctx) {
    const w = world(ctx, { floor: [34, 26] }), { T, G, V, S, ui, D, narrow } = w;
    const k0 = narrow ? 0.66 : 1;
    const SYS = [['email', 'Email', 'laptop', true], ['files', 'Team files', 'drive', true], ['pay', 'Payroll', 'server', false], ['web', 'Website', 'tv', false], ['cust', 'Customer data', 'server', false], ['bak', 'Backups', 'drive', false]];
    const holder = w.put(D.person('trust', 1.1), 0, 0, 0), ht = ctx.tag(narrow ? 'Assistant' : 'Office assistant', V(0, 0.05, 1), 'trust');
    const dome = w.glass(new T.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), 'threat', 0.13), edge = G.lit(new T.TorusGeometry(1, 0.012, 8, 96), 'threat', { idle: 1.6 }); edge.rotation.x = Math.PI / 2; S.add(edge);
    const DX = narrow ? 0.86 : 1.34, DZ = narrow ? 1 : 0.88;
    const size = w.spring(0, 3.2, v => { const s = Math.max(0.001, v); dome.scale.set(s * DX, s * 0.8, s * DZ); edge.scale.set(s * DX, s * DZ, 1); dome.visible = edge.visible = v > 0.05; edge.position.y = 0.04; });
    const FX = narrow ? 0.78 : 1.45, NEAR = 2.35, FAR = narrow ? 5 : 4.5;
    const sys = SYS.map(([id, name, dev, need], i) => {
      const a = (i / SYS.length) * Math.PI * 2 + 0.12, obj = w.put(D[dev]('trust', dev === 'tv' ? 0.75 : 0.85)), tag = ctx.tag(name, V(), '');
      const key = w.put(D.key('ok', 0.75));
      const s = { id, name, need, obj, tag, key, has: true, hit: false };
      s.r = w.spring(NEAR, 4, r => { const x = Math.cos(a) * r * FX, z = Math.sin(a) * r * (narrow ? 0.95 : 0.84); obj.position.set(x, 0, z); tag.pos.set(x, 0.05, z + 0.85); });
      return s;
    });
    const thief = w.put(D.person('threat', 1.1), -8 * k0, 0, 2.2), tg = w.glide(thief); thief.visible = false;
    const beams = sys.map(() => { const m = w.mover({ key: 'threat', glow: 'threat', pulse: false }); return m; });
    let stolen = false, busy = false, now = 'All six keys are on the ring', tone = '';
    const DOME = 3.15;
    function layout() {
      const held = sys.filter(s => s.has); held.forEach((s, i) => { s.key.visible = true; s.slot = i; }); sys.forEach(s => { if (!s.has) s.key.visible = false; s.r.to = s.has ? NEAR : FAR; s.obj.setKey(s.hit ? 'alert' : s.has ? 'trust' : 'muted'); s.tag.set(s.name + (s.hit ? ' ✕' : '')).cls(s.hit ? 'alert' : s.has ? '' : 'muted'); });
    }
    function calm() { w.clear(); stolen = busy = false; size.to = 0; thief.visible = false; holder.setKey('trust'); ht.cls('trust'); sys.forEach(s => { s.hit = false; s.key.setKey('ok'); }); tone = ''; }
    function steal() {
      if (busy) return; calm(); layout(); busy = true; thief.visible = true; tg.at(V(-7.5 * k0, 0, 2.4)); now = 'A thief is heading for the ring';
      tg.go([V(-1.2, 0, 0.6)], 5, () => {
        stolen = true; const held = sys.filter(s => s.has); holder.setKey('muted'); held.forEach(s => s.key.setKey('threat')); size.to = held.length ? DOME : 0; ctx.focus(V(0, 0.6, 0), 0.12);
        held.forEach((s, i) => w.later(0.35 + i * 0.22, () => beams[sys.indexOf(s)].go([V(0, 1.6, 0), s.obj.position.clone().setY(0.7)], 6, () => { s.hit = true; s.obj.hit(s.obj.position); layout(); })));
        w.later(1.1 + held.length * 0.25, () => { busy = false; now = held.length ? `The thief can open ${held.length} of 6 systems` : 'The ring was empty: nothing to open'; tone = held.length > 2 ? 'alert' : held.length ? 'threat' : 'ok'; ctx.announce(now); });
      });
    }
    const toggles = sys.map(s => ui.toggle(`Key: ${s.name}`, true, v => { s.has = v; calm(); layout(); const n = sys.filter(q => q.has).length; now = `${n} ${n === 1 ? 'key' : 'keys'} on the ring`; }));
    ui.button('Steal the ring', steal);
    ui.button('Keep only what’s needed', () => { calm(); sys.forEach((s, i) => { s.has = s.need; toggles[i].set(s.need); }); layout(); now = 'Two keys left: email and team files'; ctx.announce(now); }, { ghost: true });
    ui.button('Give every key back', () => { calm(); sys.forEach((s, i) => { s.has = true; toggles[i].set(true); }); layout(); now = 'All six keys are on the ring'; }, { ghost: true });
    let t = 0;
    w.start(dt => {
      if (!ctx.reduce) t += dt; const held = sys.filter(s => s.has), n = held.length;
      held.forEach((s, i) => { const a = t * 0.5 + i / Math.max(1, n) * Math.PI * 2; s.key.position.set(Math.cos(a) * 0.72, 1.85 + Math.sin(a) * 0.12, Math.sin(a) * 0.5); });
      ctx.readout('k', 'Keys on the ring', `${n} of 6`); ctx.readout('need', 'Keys the job needs', '2 (email, team files)');
      ctx.readout('x', 'Spare keys', n ? held.filter(s => !s.need).map(s => s.name).join(', ') || 'none' : 'none', held.some(s => !s.need) ? 'threat' : 'ok');
      ctx.readout('b', 'Blast radius', stolen ? `${sys.filter(s => s.hit).length} of 6 systems` : 'steal the ring to see', stolen ? tone : ''); ctx.readout('now', 'Now', now, tone);
    });
    layout();
    ctx.fit(narrow ? 9.6 : 16, narrow ? 10 : 8.4, V(0, 0.5, 0.2), narrow ? V(0, 1.3, 1) : V(0, 0.8, 1));
  },
  body: `
    <p class="lede">You can’t stop every theft or every mistake. You can decide in advance how much each one is allowed to cost. That’s ${term('least-privilege', 'least privilege')}: every person and every program gets the access it needs for the job, and nothing extra.</p>
    <h2>Shrink the blast radius</h2>
    <ul class="points">
      <li><b>Spare keys are pure risk</b>An unused permission does nothing for you, and everything for whoever steals the account.</li>
      <li><b>It covers mistakes too</b>If you can’t delete the shared folder, you can’t delete it by accident.</li>
      <li><b>Access builds up quietly</b>People change jobs and apps get forgotten, but the keys stay on the ring. That’s why it needs a regular tidy.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>On your own computer, use a standard account for everyday work and keep a separate admin account for installing software. If a bad program runs while you’re a standard user, it starts with far fewer keys.</p>
    <p>The same goes for your phone. A torch app doesn’t need your contacts, and a photo app can be given a few chosen pictures instead of the whole library.</p>
  `,
  deeper: `
    <ul>
      <li><b>An old idea.</b> Saltzer and Schroeder listed least privilege as a design principle for computer systems in 1975.</li>
      <li><b>Just-in-time access.</b> Admin rights that are requested, approved, logged and expire after an hour are much safer than standing ones.</li>
      <li><b>Separation of duties.</b> Splitting a sensitive task between two people means one stolen account can’t complete it.</li>
      <li><b>Service accounts</b> are often the worst offenders: broad permissions, passwords that never change, and nobody watching.</li>
      <li><b>In the cloud,</b> start from deny-all, grant specific actions on specific resources, and use access logs to find permissions that are never used.</li>
    </ul>
    <p>Reading: <a href="https://csrc.nist.gov/glossary/term/least_privilege" rel="noopener">NIST glossary: least privilege</a>.</p>
  `,
});

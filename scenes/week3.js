/* Week 3 · Defending people & systems: phishing, defence in depth, zero trust, updates, backups, threat modelling.
 * Every name, address and message here is made up (.example domains). Numbers are illustrative.
 */
import { CN } from '../js/engine.js';
import { term } from '../js/glossary.js';
import { world } from './kit.js';

// ---------- Day 15 ----------
const LETTERS = [
  { name: 'Missed parcel', phish: true, parts: {
    sender: ['Parcel Service', 'really notice@parcel-fee.example', true, 'The name is just text. The address behind it isn’t the parcel company’s.'],
    hello: ['Dear customer', 'they don’t know your name', true, 'A company you ordered from would usually use your name. A weak clue by itself.'],
    push: ['Pay 1.99 today or it goes back', 'a deadline and a payment', true, 'A small fee and a short deadline are there to stop you thinking.'],
    link: ['[ Track my parcel ]', 'goes to pay-now.example', true, 'The button says one thing and the address says another.'] } },
  { name: 'Bank warning', phish: true, parts: {
    sender: ['Your Bank Security Team', 'really alerts@bank-secure.example', true, 'Adding “secure” to an address doesn’t make it the bank’s.'],
    hello: ['Hello Ama', 'the name is correct', false, 'Your name proves nothing. Names leak, and AI makes personal messages cheap.'],
    push: ['Your account closes tonight', 'fear and a deadline', true, 'Real banks don’t close accounts over one unread email.'],
    link: ['[ Confirm my details ]', 'goes to bank.example.log-in.example', true, 'Read the end of the site name, just before the first slash. That’s who owns it.'] } },
  { name: 'Library notice', phish: false, parts: {
    sender: ['Riverside Library', 'hello@riverside-library.example', false, 'It matches the address on your library card.'],
    hello: ['Hello Ama', 'the name is correct', false, 'Fine, but it isn’t proof on its own.'],
    push: ['Your book is ready until 14 March', 'no pressure, nothing to pay', false, 'It gives you two weeks and asks for nothing.'],
    link: ['[ Opening hours ]', 'goes to riverside-library.example', false, 'The link matches the sender, and there’s no login or payment behind it.'] } },
];
CN.register({
  id: 'phishing',
  prompt: '<strong>Try this:</strong> inspect all four parts before you decide. One of the three messages is genuine, so “report everything” won’t get you full marks.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const CW = narrow ? 5.2 : 7.4, Y0 = 0.5;
    const PARTS = [['sender', 'Sender', 3.55], ['hello', 'Greeting', 2.7], ['push', 'What it wants', 1.85], ['link', 'Link', 0.85]];
    const card = new T.Group(); card.position.set(0, Y0, 0); card.rotation.x = -0.12; S.add(card);
    const slab = D.box(CW, 4.5, 0.16, 0.08, 'trust'); slab.position.y = 2.25; card.add(slab);
    const back = G.bloom('trust', 9, 0.12); back.position.set(0, 2.2, -0.6); card.add(back);
    const rows = PARTS.map(([id, label, y]) => {
      const g = D.box(id === 'link' ? CW * 0.62 : CW * 0.9, 0.62, 0.12, 0.05, 'trust', { fill: 'surface-2' }); g.position.set(0, y, 0.16); card.add(g);
      const p = V(0, Y0 + y * 0.99, 0.35 - y * 0.12);
      return { id, label, g, y, out: w.spring(0, 6, v => { g.position.z = 0.16 + v * 0.35; }), tag: ctx.tag('', p, ''), real: ctx.tag('', p.clone().add(V(0, -0.32, 0.4)), '').show(false), seen: false };
    });
    const you = w.put(D.person('trust', 1), narrow ? -1.9 : -5.6, 0, 1.4); const bin = narrow ? null : w.put(D.server('trust', 0.7), 5.7, 0, 1.2);
    ctx.tag('You', V(you.position.x, 0.05, 2.3), 'trust'); if (bin) ctx.tag('Report desk', V(5.7, 0.05, 2.2), 'trust');
    const mark = w.flash('alert'), sent = w.mover({ key: 'threat', glow: 'ok' }), fx = G.pulse('ok'); S.add(fx.mesh);
    let mi = 0, done = false, note = 'Pick a part to inspect', verdict = 'not decided', tone = '', right = 0, seenCount = 0;
    const msg = () => LETTERS[mi];
    function load() { done = false; verdict = 'not decided'; tone = ''; note = 'Pick a part to inspect'; w.clear(); slab.setKey('trust'); rows.forEach(r => { r.seen = false; r.out.to = 0; r.g.setKey('trust'); r.tag.set(msg().parts[r.id][0]).cls(''); r.real.show(false); }); seenCount = 0; }
    function inspect(id) {
      const r = rows.find(q => q.id === id), [, real, bad, why] = msg().parts[id];
      if (!r.seen) seenCount++; r.seen = true; r.out.to = 1; r.g.setKey(bad ? 'alert' : 'ok'); r.real.set((bad ? '⚠ ' : '✓ ') + real).cls(bad ? 'alert' : 'ok').show(true); note = why; ctx.announce(`${r.label}: ${real}. ${why}`);
    }
    function decide(report) {
      if (done) return; done = true; const ok = report === msg().phish; if (ok) right++;
      PARTS.forEach(([id]) => { if (!rows.find(r => r.id === id).seen) { const n = note; inspect(id); note = n; } });
      slab.setKey(msg().phish ? 'alert' : 'ok'); tone = ok ? 'ok' : 'alert';
      verdict = report ? (ok ? 'Reported. It was a phish' : 'Reported, but this one was genuine. No harm done: checking is never wrong') : ok ? 'Trusted, and it was genuine' : 'Trusted, but it was a phish';
      note = msg().phish ? 'Pressure plus a mismatch is the pattern.' : 'Everything matched and nobody was rushing you.';
      if (report) sent.go([V(0, 2.4, 0.8), V(narrow ? 2.6 : 5.7, 1, 1.4)], 6, null, 'reported'); if (!ok && !report) mark.at(V(0, 2.4, 0.9), 'Caught out', 2); ctx.announce(verdict);
    }
    PARTS.forEach(([id, label]) => ui.button(`Inspect: ${label.toLowerCase()}`, () => inspect(id), { ghost: true }));
    ui.button('Report it', () => decide(true)); ui.button('It looks fine', () => decide(false));
    ui.button('Next message', () => { mi = (mi + 1) % LETTERS.length; load(); }, { ghost: true });
    w.start(() => {
      const bad = Object.entries(msg().parts).filter(([, p]) => p[2]).length, found = rows.filter(r => r.seen && msg().parts[r.id][2]).length;
      ctx.readout('m', 'Message', `${mi + 1} of ${LETTERS.length}: ${msg().name}`); ctx.readout('i', 'Parts inspected', `${seenCount} of 4`);
      ctx.readout('t', 'Warning signs found', done ? `${found} of ${bad}` : found, found ? 'alert' : ''); ctx.readout('n', 'What it tells you', note);
      ctx.readout('v', 'Your decision', verdict, tone); ctx.readout('s', 'Right so far', right);
    });
    load();
    ctx.fit(narrow ? 6.6 : 14, narrow ? 7.4 : 7, V(0, 2.2, 0), narrow ? V(0, 0.18, 1) : V(0, 0.2, 1));
  },
  body: `
    <p class="lede">${term('phishing', 'Phishing')} works on people, not on computers. The message doesn’t need to be technically clever. It only needs you to act before you think.</p>
    <h2>Pressure plus a mismatch</h2>
    <ul class="points">
      <li><b>Pressure</b>A deadline, a threat, a prize, or a boss who needs it right now. Any strong feeling is a reason to slow down.</li>
      <li><b>A mismatch</b>The name says one thing and the address says another. The button says “bank” and the link goes somewhere else.</li>
      <li><b>An unusual request</b>Money, a password, a code, a gift card, or “don’t tell anyone”. The request is the best clue of all, because it’s the one part a scammer can’t leave out.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>You don’t have to become a detective. When a message asks for something important, ignore its links and phone numbers. Open the app yourself, or call the number on the back of your card. If it was real, you’ve lost a minute.</p>
    <p>If you’ve already clicked or typed something, act quickly and without shame. Change that password, tell your bank or IT team, and report it. Early reports protect everyone else who got the same message.</p>
  `,
  deeper: `
    <ul>
      <li><b>Reading an address.</b> In <code>bank.example.log-in.example/confirm</code> the owner is <code>log-in.example</code>: the last part of the name before the first single slash. Everything to its left is chosen freely by that owner.</li>
      <li><b>Email authentication.</b> SPF, DKIM and DMARC let a domain say which servers may send its mail and what to do with fakes. They stop exact-domain spoofing. They don’t stop a lookalike domain or a misleading display name.</li>
      <li><b>Variants.</b> Smishing (text messages), vishing (phone calls), quishing (QR codes), and business email compromise, where a real or imitated colleague asks for a payment change.</li>
      <li><b>Design for the click.</b> Somebody will always click. Passkeys, least privilege and quick no-blame reporting limit what happens next.</li>
    </ul>
    <p>Reading: <a href="https://www.ncsc.gov.uk/collection/phishing-scams" rel="noopener">UK NCSC: phishing scams</a>, <a href="https://www.rfc-editor.org/rfc/rfc7489" rel="noopener">RFC 7489 (DMARC)</a>.</p>
  `,
});

// ---------- Day 16 ----------
CN.register({
  id: 'defence-in-depth',
  prompt: '<strong>Try this:</strong> run a wave with all four layers up. Then switch layers off one at a time and run it again. No layer is solid, so watch where the holes line up.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.62 : 1, C = 0.92, Y = r => 0.62 + r * C, Z = c => (c - 1) * C;
    const LAYERS = [['Spam filter', [0, 2, 4, 7]], ['Updates', [1, 4, 6, 7]], ['MFA', [0, 4, 5, 8]], ['Least privilege', [2, 3, 8]]].map(([name, holes], i) => {
      const g = new T.Group(), x = (-3.1 + i * 2.05) * sx, cells = {};
      for (let n = 0; n < 9; n++) { if (holes.includes(n)) continue; const b = D.box(0.1, C * 0.93, C * 0.93, 0.03, 'trust', { fillOpacity: 0.5, halo: false }); b.position.set(0, Y(Math.floor(n / 3)), Z(n % 3)); b.traverse(o => { o.castShadow = false; }); g.add(b); cells[n] = b; }
      const a = 1.5 * C, e = [[0.1, -a], [0.1, a], [0.16 + 3 * C, a], [0.16 + 3 * C, -a], [0.1, -a]].map(([y, z]) => V(0, y, z)); const rim = G.line(e, 'trust', { width: 2.2 }); g.add(rim);
      g.position.x = x; S.add(g); const label = narrow && i === 3 ? 'Privilege' : name, tag = ctx.tag(label, V(x, i % 2 ? (narrow ? 4 : 3.85) : 3.3, 0), '');
      return { name, label, holes, x, cells, g, tag, on: true, stops: 0, up: w.spring(0, 5, v => { g.position.y = -v * 3.1; g.visible = v < 0.98; }), rim };
    });
    const asset = w.node(D.server('trust', 1.25), 'trust', 6.1 * sx, 0, { label: 'Your account', tagCls: 'trust', front: true });
    const foe = Array.from({ length: 9 }, () => { const o = G.wire(new T.OctahedronGeometry(0.22), 'threat', { fill: 'surface', idle: 1.4 }); o.visible = false; S.add(o); return { o, g: w.glide(o) }; });
    const pops = Array.from({ length: 4 }, () => w.flash('alert')); let pi = 0;
    let through = 0, stopped = 0, left = 0, ran = false, last = 'Ready for a wave';
    const pop = (p, t) => pops[pi++ % pops.length].at(p, t, 1.2, V(-1, 0.3, 0));
    function wave() {
      if (left) return; w.clear(); through = stopped = 0; left = 9; ran = true; LAYERS.forEach(l => { l.stops = 0; }); asset.look('trust'); last = 'Nine attempts on their way';
      foe.forEach(({ o, g }, i) => {
        const y = Y(Math.floor(i / 3)), z = Z(i % 3), start = V(-8.4 * sx - (i * 5 % 9) * 0.35, y, z); g.at(start); o.visible = true;
        const by = LAYERS.find(l => l.on && !l.holes.includes(i));
        g.go([V(by ? by.x - 0.2 : 5.6 * sx, by ? y : 1, by ? z : z * 0.4)], 4.2, () => {
          o.visible = false; left--;
          if (by) { stopped++; by.stops++; by.cells[i].hit(V(by.x, y, z)); by.cells[i].setKey('ok'); w.later(0.6, () => by.cells[i].setKey('trust')); pop(V(by.x - 0.3, y, z), ''); }
          else { through++; asset.look('alert'); asset.obj.hit(V(5.6 * sx, 1, 0)); pop(V(5.3 * sx, 1, 0), 'Got through'); }
          if (!left) { last = through ? `${through} of 9 got through` : 'All nine were stopped'; ctx.announce(last); }
        });
      });
    }
    LAYERS.forEach(l => ui.toggle(l.name, true, v => { l.on = v; l.up.to = v ? 0 : 1; l.tag.set(l.label + (v ? '' : ' (off)')).cls(v ? '' : 'muted'); }));
    ui.button('Run a wave', wave);
    w.start(dt => {
      if (!ctx.reduce) foe.forEach(f => { f.o.rotation.y += dt * 2; });
      const on = LAYERS.filter(l => l.on);
      ctx.readout('on', 'Layers up', `${on.length} of 4`); LAYERS.forEach(l => ctx.readout(l.name, l.name, !l.on ? 'off' : `${l.holes.length} holes${ran ? `, stopped ${l.stops}` : ''}`));
      ctx.readout('t', 'Got through', ran ? `${through} of 9` : 'run a wave to see', !ran ? '' : through ? 'alert' : 'ok'); ctx.readout('l', 'Now', last);
    });
    ctx.fit(narrow ? 9.6 : 15.4, narrow ? 8 : 6.6, V(-0.4 * sx, 1.4, 0), narrow ? V(-0.75, 0.6, 1) : V(-0.62, 0.46, 1));
  },
  body: `
    <p class="lede">Every protection has holes. Filters miss messages, updates arrive late, and people get tired. ${term('defence-in-depth', 'Defence in depth')} accepts this and stacks several protections, so that a hole in one is covered by the next.</p>
    <h2>Different holes, on purpose</h2>
    <ul class="points">
      <li><b>One great wall is a gamble</b>If it’s your only layer, a single hole is all it takes.</li>
      <li><b>Layers should differ</b>Two spam filters miss the same messages. A filter plus a passkey fail in different ways.</li>
      <li><b>Each layer needn’t be perfect</b>If four independent layers each stop just three-quarters of attempts, about 1 in 250 gets past them all.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Think about your most important account. A password manager is one layer, a passkey or app code is another, and sign-in alerts are a third. If one fails quietly, you’ll still be protected or at least find out.</p>
    <p>In this scene four layers happen to stop everything. In real life assume something will get through one day, which is why recovery (backups, day 19) counts as a layer too.</p>
  `,
  deeper: `
    <ul>
      <li><b>The Swiss cheese model.</b> James Reason used stacked slices with holes to explain accidents in aviation and medicine. Security borrowed the picture.</li>
      <li><b>Independence is the hard part.</b> Multiplying the odds only works if layers fail for different reasons. If one admin account controls all of them, you really have one layer.</li>
      <li><b>Prevent, detect, respond, recover.</b> Spread layers across all of these. The NIST Cybersecurity Framework 2.0 uses six functions: govern, identify, protect, detect, respond, recover.</li>
      <li><b>More isn’t always better.</b> Every tool adds cost, alerts and its own flaws. Add a layer because it covers a gap you can name.</li>
    </ul>
    <p>Reading: <a href="https://www.nist.gov/cyberframework" rel="noopener">NIST Cybersecurity Framework</a>.</p>
  `,
});

// ---------- Day 17 ----------
CN.register({
  id: 'zero-trust',
  prompt: '<strong>Try this:</strong> send in someone with a stolen password and watch both sides. Then try a real employee, to see that checking every door doesn’t keep the right people out.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46], floor: [34, 24] }), { T, G, V, S, ui, D, narrow } = w;
    const L = narrow ? V(0, 0, -3.1) : V(-4.1, 0, -0.4), Q = narrow ? V(0, 0, 2.6) : V(4.1, 0, -0.4), hw = 2.5, hd = narrow ? 1.5 : 2.05, k = narrow ? 0.62 : 0.78;
    const SYS = [['Email', 'laptop'], ['Files', 'drive'], ['Payroll', 'server'], ['Backups', 'server']], AT = [[-0.48, 0.42], [0.48, 0.42], [0.48, -0.42], [-0.48, -0.42]];
    const side = (o, zero) => SYS.map(([name, dev], i) => {
      const p = V(o.x + AT[i][0] * hw * (zero ? 1.15 : 1), 0, o.z + AT[i][1] * hd * (zero ? 1.25 : 1)), obj = w.put(D[dev]('trust', k), p.x, 0, p.z), tag = ctx.tag(name, V(p.x, 0.05, p.z + (narrow ? 0.6 : 0.8)), '');
      let ring = null, shell = null;
      if (zero) { ring = G.lit(new T.TorusGeometry(narrow ? 0.62 : 0.82, 0.028, 8, 56), 'trust', { idle: 1.3 }); ring.rotation.x = Math.PI / 2; w.put(ring, p.x, 0.05, p.z); shell = w.glass(new T.CylinderGeometry(narrow ? 0.62 : 0.82, narrow ? 0.62 : 0.82, 1.5, 40, 1, true), 'trust', 0.1); shell.position.set(p.x, 0.75, p.z); }
      return { name, p, obj, tag, ring, shell, state: '' };
    });
    const castle = side(L, false), zt = side(Q, true);
    const wh = 0.95, seg = (len, x, z, r) => { const f = D.firewall('trust', len, wh, 0.34); f.rotation.y = r; w.put(f, L.x + x, 0, L.z + z); return f; };
    seg(hw * 2, 0, -hd, 0); seg(hd * 2, -hw, 0, Math.PI / 2); seg(hd * 2, hw, 0, Math.PI / 2); seg(hw * 0.72, -hw * 0.64, hd, 0); seg(hw * 0.72, hw * 0.64, hd, 0);
    ctx.tag(narrow ? 'Castle: trust inside' : 'Castle: trusted once you’re inside', V(L.x, narrow ? 1.9 : 2.35, L.z - hd), 'trust'); ctx.tag(narrow ? 'Zero trust' : 'Zero trust: checked at every door', V(Q.x, narrow ? 1.7 : 2.35, Q.z - hd), 'ok');
    const WHO = { pass: ['Someone with a stolen password', 'threat', 'Stolen password'], dev: ['Someone with a stolen password and laptop', 'threat', 'Stolen laptop too'], real: ['A real employee on their own laptop', 'trust', 'Employee'] };
    const men = [L, Q].map(o => { const m = w.put(D.person('threat', k * 1.05)), start = V(o.x, 0, o.z + hd + (narrow ? 1 : 1.9)); m.position.copy(start); const t = ctx.tag('', V(start.x, 1.62 * (narrow ? 0.85 : 1), start.z), 'threat'); return { m, t, start, g: w.glide(m, t) }; });
    const no = w.flash('alert'), yes = G.pulse('ok'); S.add(yes.mesh);
    let who = 'pass', busy = 0, nl = 0, nz = 0, checks = 0, nowL = 'Quiet', nowZ = 'Quiet', ran = false;
    function reset() { w.clear(); busy = 0; nl = nz = checks = 0; ran = false; nowL = nowZ = 'Quiet'; [...castle, ...zt].forEach(s => { s.obj.setKey('trust'); s.tag.set(s.name).cls(''); if (s.ring) { s.ring.setKey('trust'); s.shell.setKey('trust'); } }); men.forEach(m => { m.g.at(m.start); m.m.setKey(WHO[who][1]); m.t.set(narrow ? (who === 'real' ? 'Staff' : 'Thief') : WHO[who][2]).cls(WHO[who][1]); }); }
    const near = (s, o) => V(s.p.x + (o.x - s.p.x) * (narrow ? 0.45 : 0.4), 0, s.p.z + (o.z - s.p.z) * 0.4);
    function take(s) { const real = who === 'real'; s.obj.setKey(real ? 'ok' : 'alert'); if (!real) s.obj.hit(s.p); s.tag.set(s.name + (real ? ' ✓' : ' ✕')).cls(real ? 'ok' : 'alert'); }
    function go() {
      if (busy) return; reset(); busy = 2; ran = true; const real = who === 'real';
      let i = 0; const stepL = () => { if (i >= 4) { busy--; nowL = real ? 'Working normally' : 'The intruder has everything'; if (!real) ctx.announce('Castle side: once inside, the intruder reached all four systems.'); return; } const s = castle[i++]; men[0].g.go([near(s, L)], 4, () => { take(s); nl++; w.later(0.2, stepL); }); };
      nowL = 'The gate accepts the password'; men[0].g.go([V(L.x, 0, L.z + hd), V(L.x, 0, L.z + hd * 0.5)], 4, stepL);
      let j = 0; const stepZ = () => {
        if (j >= 4) { busy--; nowZ = 'Working normally: every check passed'; ctx.announce('Zero trust side: the employee passed every check.'); return; }
        const s = zt[j++], c = zt.length && V(s.p.x + (s.p.x > Q.x ? -1 : 1) * (narrow ? 0.85 : 1.15), 0, s.p.z + 0.1);
        men[1].g.go(j > 2 ? [V(Q.x, 0, men[1].m.position.z), V(Q.x, 0, s.p.z), c] : [c], 4, () => { checks++; w.later(0.35, () => {
          const why = who === 'pass' ? 'Unknown device' : who === 'dev' && j > 1 ? 'Unusual behaviour' : '';
          if (why) { s.ring.setKey('alert'); s.shell.setKey('alert'); no.at(V(s.p.x, 1.2, s.p.z + 0.4), why, 2.6); busy--; nowZ = `Stopped at ${s.name}: ${why.toLowerCase()}. Session ended`; ctx.announce(`Zero trust side: stopped at ${s.name}. ${why}.`); return; }
          s.ring.setKey('ok'); s.shell.setKey('ok'); yes.fire(s.p, 'ok'); take(s); nz++; w.later(0.25, stepZ);
        }); });
      }; nowZ = 'Checking identity, device and context'; stepZ();
    }
    ui.select('Who arrives?', Object.entries(WHO).map(([value, [label]]) => ({ value, label })), who, v => { who = v; reset(); });
    ui.button('Send them in', go);
    w.start(() => {
      const t = n => (!ran ? '' : who === 'real' ? 'ok' : n > 1 ? 'alert' : n ? 'threat' : 'ok');
      ctx.readout('l', 'Castle: systems reached', `${nl} of 4`, t(nl)); ctx.readout('lc', 'Castle: checks made', ran ? '1, at the gate' : '0'); ctx.readout('ln', 'Castle now', nowL);
      ctx.readout('z', 'Zero trust: systems reached', `${nz} of 4`, t(nz)); ctx.readout('zc', 'Zero trust: checks made', checks); ctx.readout('zn', 'Zero trust now', nowZ);
    });
    reset();
    ctx.fit(narrow ? 7.2 : 16, narrow ? 11 : 7.6, V(0, 0.4, narrow ? 0.2 : 0.2), narrow ? V(0, 1.4, 1) : V(0, 0.85, 1));
  },
  body: `
    <p class="lede">For years, office security was built like a castle: a strong wall, one gate, and trust for everybody inside. Then work moved to phones, homes and cloud services, and “inside” stopped meaning much. ${term('zero-trust', 'Zero trust')} drops the idea of a safe inside.</p>
    <h2>Never trust a location; check each request</h2>
    <ul class="points">
      <li><b>Identity</b>Is this really the person? A passkey proves much more than a password does.</li>
      <li><b>Device</b>Is it a computer we know, locked and up to date?</li>
      <li><b>Context</b>Does the request make sense? Payroll at 3 a.m. from a new country deserves another look.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Break-ins usually start small, with one stolen password or one infected laptop. The real damage comes from moving sideways afterwards. In the castle, one success means everything. With a check at every door, one success means one room at most.</p>
    <p>At home, don’t treat your Wi-Fi as a safe zone. Give each account its own strong login, turn on sign-in alerts, and put guests and smart gadgets on a guest network.</p>
  `,
  deeper: `
    <ul>
      <li><b>It’s a strategy, not a product.</b> NIST SP 800-207 describes a policy engine deciding on each request, using identity, device health and other signals.</li>
      <li><b>Lateral movement</b> is the term for hopping between systems after a first foothold. Micro-segmentation limits it by allowing only the connections each system needs.</li>
      <li><b>Checks are mostly invisible.</b> Short-lived tokens and device certificates are re-evaluated in the background, so people aren’t asked to log in all day.</li>
      <li><b>VPNs differ.</b> A classic VPN puts you “inside” the network. Zero trust network access connects you to one application at a time.</li>
      <li><b>It still has weak points.</b> The identity provider becomes critical, so protect its admin accounts with phishing-resistant login.</li>
    </ul>
    <p>Standards: <a href="https://csrc.nist.gov/pubs/sp/800/207/final" rel="noopener">NIST SP 800-207 (zero trust architecture)</a>.</p>
  `,
});

// ---------- Day 18 ----------
const FLAWS = [[12, -3.4, 1.9], [47, 1.2, 1], [83, -1.3, 2.2], [128, 3.3, 1.7], [171, -2.7, 0.8], [214, 2.2, 2.3], [266, 0, 1.6], [318, -0.6, 0.7]];
const GRACE = 14;
CN.register({
  id: 'updates',
  prompt: '<strong>Try this:</strong> play a year with yearly updates, then with weekly ones. You can also drag the day slider to any moment. The number of flaws never changes; only the time they stay open does.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.62 : 1, WL = 9.2 * sx, WZ = -0.4, FZ = WZ + 0.27;
    const wall = w.put(D.firewall('trust', WL, 2.9, 0.5), 0, 0, WZ); ctx.tag('Your software', V(0, 3.25, WZ), 'trust');
    const CAD = [[1, 'Daily (automatic)'], [7, 'Weekly'], [30, 'Monthly'], [90, 'Every 3 months'], [365, 'Once a year']];
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const flaws = FLAWS.map(([d, x, y], i) => {
      const pts = []; let [cx, cy] = [-0.55, 0.32]; for (let s = 0; s < 6; s++) { const nx = cx + 0.2, ny = cy - 0.12 + rnd() * 0.34; pts.push(cx, cy, 0, nx, ny, 0); if (s === 2 || s === 4) pts.push(nx, ny, 0, nx + 0.1, ny + (s === 2 ? -0.34 : 0.32), 0); cx = nx; cy = ny; }
      const crack = G.segments(pts, 'alert', { width: 3.4, halo: true, idle: 1.9 }); w.put(crack, x * sx, y, FZ + 0.02); crack.scale.setScalar(narrow ? 0.85 : 1);
      const patch = w.put(D.box(1.2 * (narrow ? 0.85 : 1), 0.62, 0.1, 0.05, 'ok', { idle: 0.9 }), x * sx, y, FZ + 0.05);
      return { d, p: V(x * sx, y, FZ), crack, patch, was: null, hitDone: false, i };
    });
    const drone = w.put(D.drone('ok', 1.05), 4.5 * sx, 3.1, 1.2), fly = w.glide(drone); const dt0 = ctx.tag('Patch drone', V(4.5 * sx, 3.7, 1.2), 'ok');
    const foes = [0, 1, 2].map(() => { const o = G.wire(new T.OctahedronGeometry(0.24), 'threat', { idle: 1.4 }); o.visible = false; S.add(o); return { o, g: w.glide(o) }; }); let fi = 0; const boom = w.flash('alert');
    let day = 0, ci = 4, playing = true, now = 'The year begins';
    const fixDay = f => Math.max(f.d + 1, Math.ceil((f.d + 1) / CAD[ci][0]) * CAD[ci][0]);
    const status = f => (day < f.d ? 'none' : day >= fixDay(f) ? 'fixed' : 'open');
    function sync(live) {
      flaws.forEach(f => {
        const s = status(f), hit = fixDay(f) - f.d > GRACE && day >= f.d + GRACE;
        if (s !== f.was) {
          f.crack.visible = s === 'open'; f.patch.visible = s === 'fixed';
          if (live && s === 'open') { now = `Day ${f.d}: a new flaw is made public`; ctx.announce(now); }
          if (live && s === 'fixed') { now = `Day ${Math.floor(day)}: patched after ${fixDay(f) - f.d} ${fixDay(f) - f.d === 1 ? 'day' : 'days'}`; fly.go([V(f.p.x, f.p.y + 0.5, 1.1)], 9); }
          f.was = s;
        }
        if (hit && !f.hitDone && live && s === 'open') {
          const q = foes[fi++ % foes.length]; q.g.at(V(f.p.x - 2.5 * sx, 2.6, 5)); q.o.visible = true; q.g.go([f.p.clone()], 7, () => { q.o.visible = false; wall.hit(f.p); boom.at(f.p.clone().add(V(0, 0, 0.4)), 'Used to break in', 1.3, V(0, 0.2, 1)); }); now = `Day ${Math.floor(day)}: someone uses a flaw that’s still open`;
        }
        f.hitDone = hit;
      });
    }
    const daySl = ui.slider({ label: 'Day of the year', min: 0, max: 365, value: 0, fmt: v => `day ${v}`, on: v => { playing = false; day = v; w.clear(); foes.forEach(f => { f.o.visible = false; }); sync(false); now = `Looking at day ${v}`; } });
    ui.slider({ label: 'I install updates', min: 0, max: 4, value: 4 - ci, fmt: v => CAD[4 - v][1], on: v => { ci = 4 - v; sync(false); } });
    ui.button('Play the year', () => { day = 0; playing = true; w.clear(); foes.forEach(f => { f.o.visible = false; }); flaws.forEach(f => { f.hitDone = false; }); sync(false); now = 'The year begins'; });
    let shown = -1;
    w.start(dt => {
      if (playing) { day = Math.min(365, day + dt * 22); sync(true); if (day >= 365) { playing = false; now = 'The year is over'; } }
      if (!ctx.reduce && !fly.active) drone.position.y += Math.sin(day * 0.3) * 0.002; dt0.pos.set(drone.position.x, drone.position.y + 0.55, drone.position.z);
      const d = Math.floor(day); if (d !== shown) { shown = d; daySl.set(d); }
      const known = flaws.filter(f => day >= f.d), open = known.filter(f => status(f) === 'open'), total = known.reduce((n, f) => n + Math.min(day, fixDay(f)) - f.d, 0), hits = known.filter(f => f.hitDone).length;
      ctx.readout('d', 'Day', `${d} of 365`); ctx.readout('k', 'Flaws made public', known.length); ctx.readout('o', 'Open right now', open.length, open.length ? 'alert' : 'ok');
      ctx.readout('e', 'Days exposed so far', Math.round(total), total > 100 ? 'alert' : total > 20 ? 'threat' : ''); ctx.readout('b', 'Used to break in', hits, hits ? 'alert' : 'ok'); ctx.readout('n', 'Now', now);
    });
    sync(false);
    ctx.fit(narrow ? 7.4 : 13.6, narrow ? 7 : 6, V(0, 1.75, 0), narrow ? V(0, 0.4, 1) : V(0.12, 0.36, 1));
  },
  body: `
    <p class="lede">All software has mistakes in it. Some of them are security flaws, called ${term('vulnerability', 'vulnerabilities')}. When one is found, the maker releases a fix. From that moment the flaw is public, and a race begins between you and everyone who’d like to use it.</p>
    <h2>The window is the danger</h2>
    <ul class="points">
      <li><b>You can’t control how many flaws there are</b>That number is the same whichever way you set the slider.</li>
      <li><b>You can control how long they stay open</b>The ${term('exposure-window', 'exposure window')} is the time between a flaw becoming known and you installing the fix.</li>
      <li><b>Automatic wins</b>Nobody remembers to do this by hand every week for years. Let the device do it at night.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Most attacks that use a flaw use an old one, for which a fix already exists. Being a few days behind is usually fine. Being a year behind means carrying every hole that year produced.</p>
    <p>Watch for the things that don’t update themselves: the router, the smart camera, the old tablet in a drawer. When a maker stops supporting a device, no more patches are coming, and it’s time to retire it or take it off the network.</p>
  `,
  deeper: `
    <ul>
      <li><b>The model here.</b> Eight flaws a year, a fix one day after each is published, and a break-in if a flaw stays open past 14 days. Real timings vary from hours to never.</li>
      <li><b>CVE and CVSS.</b> A CVE is a public ID for one flaw. CVSS scores how severe it could be, from 0 to 10. Neither tells you whether anyone is actually using it.</li>
      <li><b>Prioritise what’s exploited.</b> CISA’s Known Exploited Vulnerabilities catalogue lists flaws confirmed in real attacks. EPSS estimates the chance that one will be soon.</li>
      <li><b>Zero-day</b> means the flaw was used before a fix existed. Patching can’t help on that day, so your other layers must (day 16).</li>
      <li><b>In organisations,</b> updates are tested and rolled out in rings, with a fast lane for urgent ones, because a bad patch can cause an outage too.</li>
    </ul>
    <p>Reading: <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" rel="noopener">CISA KEV catalogue</a>, <a href="https://www.first.org/epss/" rel="noopener">FIRST EPSS</a>.</p>
  `,
});

// ---------- Day 19 ----------
CN.register({
  id: 'backups',
  prompt: '<strong>Try this:</strong> strike with only the plugged-in drive, and try to restore. Then add an offline copy and try again. Last, switch off <em>I’ve tested a restore</em> and strike again.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const pc = w.node(D.laptop('trust', 1.35), 'trust', -4.6 * sx, narrow ? 0.6 : 0.3, { label: 'Your laptop', tagCls: 'trust' });
    const SPOT = { usb: V(-0.2 * sx, 0, narrow ? 2.7 : 1.7), cloud: V(1.2 * sx, 0, narrow ? -3 : -2.4), off: V(5.2 * sx, 0, 0.6) };
    const island = w.put(G.wire(new T.CylinderGeometry(1.35 * (narrow ? 0.8 : 1), 1.5 * (narrow ? 0.8 : 1), 0.26, 48), 'ok', { width: 1.3 }), SPOT.off.x, 0.13, SPOT.off.z);
    const COP = {
      usb: { name: 'Plugged-in drive', short: 'Plugged in', obj: w.put(D.drive('trust', 1.15), SPOT.usb.x, 0, SPOT.usb.z), on: true, y: 0, kind: 'drive' },
      cloud: { name: 'Cloud, with older versions kept', short: 'Cloud versions', obj: w.put(D.cloud('trust', 0.72), SPOT.cloud.x, 0.5, SPOT.cloud.z), on: false, y: 0.5, kind: 'cloud' },
      off: { name: 'Drive kept unplugged', short: 'Unplugged drive', obj: w.put(D.drive('ok', 1.15), SPOT.off.x, 0.26, SPOT.off.z), on: false, y: 0.26, kind: 'drive' },
    };
    const cab = { usb: w.cable(pc.p, SPOT.usb), cloud: w.cable(pc.p, SPOT.cloud) };
    Object.entries(COP).forEach(([k, c]) => { c.tag = ctx.tag(c.short, V(SPOT[k].x, 0.05, SPOT[k].z + (k === 'off' ? 1.75 : 1)), k === 'off' ? 'ok' : 'trust'); c.lock = w.put(D.padlock('threat', 0.95), SPOT[k].x, c.y + 0.45, SPOT[k].z + 0.35); c.lock.visible = false; });
    const pcLock = w.put(D.padlock('threat', 1.5), pc.obj.position.x, 0.45, pc.obj.position.z + 0.75); pcLock.visible = false;
    const bad = w.mover({ key: 'threat', glow: 'threat' }), bad2 = w.mover({ key: 'threat', glow: 'threat' }), good = w.mover({ key: 'ok', glow: 'ok' }), copy = w.mover({ key: 'text', glow: 'trust' }), fl = w.flash('alert');
    let locked = false, tested = true, busy = false, now = 'Your files are safe for now', tone = '', tick = 1.5, turn = 0;
    function paint() {
      island.visible = COP.off.on;
      Object.entries(COP).forEach(([k, c]) => { c.obj.visible = c.on; c.tag.show(c.on); if (cab[k]) cab[k].visible = c.on; c.lock.visible = c.on && locked && k === 'usb'; c.obj.setKey(c.lock.visible ? 'threat' : k === 'off' ? 'ok' : 'trust'); c.tag.set(c.short + (c.lock.visible ? ': locked' : '')).cls(c.lock.visible ? 'threat' : k === 'off' ? 'ok' : 'trust'); });
      pc.look(locked ? 'threat' : 'trust'); pcLock.visible = locked; pc.tag.set(locked ? 'Your laptop: locked' : 'Your laptop').cls(locked ? 'threat' : 'trust');
    }
    function strike() {
      if (busy || locked) return; w.clear(); busy = true; now = 'Something nasty was opened on the laptop'; tone = 'threat';
      bad.go([V(-7.6 * sx, 3, 2.4), pc.p.clone().setY(0.8)], 6, () => {
        locked = true; paint(); COP.usb.lock.visible = false; COP.usb.obj.setKey('trust'); COP.usb.tag.set(COP.usb.short).cls('trust'); pc.obj.hit(pc.p); ctx.focus(pc.p, 0.14);
        const end = () => { busy = false; paint(); now = 'Files locked. A note demands money'; tone = 'alert'; ctx.announce(now + (COP.usb.on ? ' The plugged-in drive was locked too.' : '')); };
        if (COP.cloud.on) bad2.look('threat').go([pc.p.clone().setY(0.4), SPOT.cloud.clone().setY(0.9)], 5, () => fl.at(SPOT.cloud.clone().add(V(0, 1.6, 0.6)), 'Older version kept', 2), 'locked copy syncs');
        if (COP.usb.on) bad.go([pc.p.clone().setY(0.4), SPOT.usb.clone().setY(0.4)], 5, () => { COP.usb.obj.hit(SPOT.usb); end(); }, 'spreads'); else w.later(0.8, end);
      });
    }
    function restore() {
      if (busy) return; if (!locked) { now = 'Nothing needs restoring yet'; tone = ''; return; }
      const from = COP.off.on ? 'off' : COP.cloud.on ? 'cloud' : null;
      if (!from) { now = COP.usb.on ? 'The only backup was locked as well. Nothing to restore from' : 'There is no backup at all'; tone = 'alert'; fl.at((COP.usb.on ? SPOT.usb : pc.p).clone().setY(1.2), 'No clean copy', 2.4); ctx.announce(now); return; }
      busy = true; now = `Wiping the laptop, then restoring from the ${from === 'off' ? 'unplugged drive' : 'cloud'}`; tone = '';
      good.go([SPOT[from].clone().setY(1), V((SPOT[from].x + pc.p.x) / 2, 2.4, 0), pc.p.clone().setY(0.8)], 5, () => {
        busy = false;
        if (!tested) { now = 'The backup had quietly stopped 5 months ago. Everything since then is gone'; tone = 'threat'; fl.at(pc.p.clone().setY(2.6), '5 months missing', 2.8); }
        else { now = 'Everything is back, and nobody was paid'; tone = 'ok'; }
        locked = false; paint(); ctx.announce(now);
      }, tested ? 'your files' : 'old files');
    }
    const flip = k => v => { COP[k].on = v; if (!locked) { now = 'Your files are safe for now'; tone = ''; } paint(); };
    Object.entries(COP).forEach(([k, c]) => ui.toggle(c.name, c.on, flip(k))); ui.toggle('I’ve tested a restore', tested, v => { tested = v; });
    ui.button('Ransomware strikes', strike); ui.button('Try to restore', restore);
    ui.button('Start again', () => { w.clear(); busy = locked = false; now = 'Your files are safe for now'; tone = ''; paint(); }, { ghost: true });
    w.start(dt => {
      if (!locked && !busy && !copy.active && (tick -= dt) <= 0) { tick = 1.8; const ks = ['usb', 'cloud'].filter(k => COP[k].on); if (ks.length) copy.go([pc.p.clone().setY(0.4), SPOT[ks[turn++ % ks.length]].clone().setY(0.5)], 4); }
      const on = Object.values(COP).filter(c => c.on), kinds = new Set(['laptop', ...on.map(c => c.kind)]).size, away = COP.off.on || COP.cloud.on, full = on.length >= 2 && kinds >= 2 && away;
      ctx.readout('c', '3 copies', `${on.length + 1} (the laptop counts as one)`, on.length >= 2 ? 'ok' : ''); ctx.readout('k', '2 kinds of storage', kinds, kinds >= 2 ? 'ok' : ''); ctx.readout('o', '1 out of reach', away ? 'yes' : 'no', away ? 'ok' : 'alert');
      ctx.readout('r', '3-2-1 rule', full ? 'met' : 'not met yet', full ? 'ok' : 'threat'); ctx.readout('t', 'Restore tested', tested ? 'yes' : 'no', tested ? 'ok' : 'threat'); ctx.readout('n', 'Now', now, tone);
    });
    paint();
    ctx.fit(narrow ? 8.8 : 15, narrow ? 9.5 : 7.4, V(0.1, 0.8, 0), narrow ? V(0, 1.1, 1) : V(0, 0.7, 1));
  },
  body: `
    <p class="lede">${term('ransomware', 'Ransomware')} locks your files and asks for money to unlock them. A stolen bag, a spilled coffee or a failing disk does much the same, only without the note. One boring habit covers them all: a good backup.</p>
    <h2>The 3-2-1 rule</h2>
    <ul class="points">
      <li><b>3 copies</b>The original and two backups.</li>
      <li><b>2 kinds of storage</b>Say a drive and a cloud service, so one fault can’t take out both.</li>
      <li><b>1 out of reach</b>Unplugged, or in a service that keeps older versions. Whatever your laptop can reach and change, ransomware can too.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Syncing isn’t the same as backing up. If a folder syncs instantly, so does the damage. Check that your cloud service keeps older versions and for how long.</p>
    <p>And test it. Pick one photo and one document, and actually get them back. Many people discover that a backup stopped months ago on the very day they need it.</p>
  `,
  deeper: `
    <ul>
      <li><b>Paying is a poor plan.</b> There’s no guarantee the unlock tool works or that stolen data is deleted, and payment may be illegal in some cases. Free decryptors exist for some older strains.</li>
      <li><b>3-2-1-1-0.</b> A common extension adds one offline or immutable copy, and zero errors when restores are verified.</li>
      <li><b>Immutable storage</b> (object lock, write-once) stops even an admin account from deleting backups for a set time. Use separate credentials for the backup system.</li>
      <li><b>RPO and RTO.</b> Recovery point objective is how much recent work you can afford to lose. Recovery time objective is how long you can be down. Together they tell you how often to back up and how.</li>
      <li><b>Clean first.</b> Wipe and reinstall before restoring, or you may bring your files back to a machine that’s still infected.</li>
    </ul>
    <p>Reading: <a href="https://www.cisa.gov/stopransomware" rel="noopener">CISA StopRansomware</a>, <a href="https://www.nomoreransom.org/" rel="noopener">No More Ransom</a>.</p>
  `,
});

// ---------- Day 20 ----------
const DEF = {
  passkey: ['Passkey or MFA', 'passwords-mfa', 11], pause: ['Pause and verify', 'phishing', 15], update: ['Automatic updates', 'updates', 18], backup: ['A tested backup', 'backups', 19],
  lock: ['Screen lock and encryption', 'hashing-encryption', 9], access: ['Review who has access', 'authn-authz', 12], router: ['Look after the router', 'firewalls-nat', 6],
  alerts: ['Sign-in alerts', 'zero-trust', 17], limits: ['Low limits, few permissions', 'least-privilege', 13],
};
const FOES = {
  online: ['A stranger online', { email: ['passkey', 'pause', 'alerts'], money: ['passkey', 'pause', 'alerts'], photos: ['passkey', 'backup', 'update'], phone: ['update', 'limits', 'pause'], home: ['router', 'update', 'limits'] }],
  thief: ['A thief with your phone', { email: ['lock', 'passkey', 'alerts'], money: ['lock', 'limits', 'alerts'], photos: ['lock', 'backup', 'access'], phone: ['lock', 'backup', 'access'], home: ['lock', 'access', 'router'] }],
  close: ['Someone you know', { email: ['access', 'passkey', 'alerts'], money: ['access', 'limits', 'alerts'], photos: ['access', 'lock', 'limits'], phone: ['lock', 'access', 'limits'], home: ['router', 'access', 'update'] }],
  scam: ['A convincing caller', { email: ['pause', 'passkey', 'alerts'], money: ['pause', 'limits', 'alerts'], photos: ['pause', 'passkey', 'backup'], phone: ['pause', 'limits', 'update'], home: ['pause', 'router', 'update'] }],
};
CN.register({
  id: 'threat-modelling',
  prompt: '<strong>Try this:</strong> pick something you care about and who might go after it. Keep the asset and change the person: the defences that matter change with them.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46], floor: [34, 24] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const ASSET = { email: ['Email', 'laptop'], money: [narrow ? 'Bank' : 'Bank account', 'server'], photos: ['Photos', 'drive'], phone: ['Phone', 'phone'], home: [narrow ? 'Wi-Fi' : 'Home network', 'router'] };
    const ks = Object.keys(ASSET), F = V(narrow ? 0 : -6, 0, narrow ? 4.2 : 1);
    const nodes = Object.fromEntries(ks.map((k, i) => {
      const a = narrow ? V(-2.9 + i * 1.45, 0, -2.6 - Math.sin(i / 4 * Math.PI) * 1.1) : V(1.6 + Math.sin(i / 4 * Math.PI) * 4.4, 0, -4 + i * 1.75);
      const obj = w.put(D[ASSET[k][1]]('trust', 0.95), a.x, 0, a.z), tag = ctx.tag(ASSET[k][0], V(a.x, 0.05, a.z + 0.85), ''), c = w.cable(F, a, 'threat'); c.visible = false;
      return [k, { a, obj, tag, c }];
    }));
    const foe = w.put(D.person('threat', 1.2), F.x, 0, F.z), ft = ctx.tag('', V(F.x, 0.05, F.z + 1), 'threat');
    const plates = [0, 1, 2].map(i => { const g = D.box(0.16, 1.7, 1.7, 0.06, 'ok', { fillOpacity: 0.6 }); S.add(g); return { g, tag: ctx.tag('', V(), 'ok').show(false), up: w.spring(0, 5, v => { g.position.y = -0.95 + v * 1.82; g.visible = v > 0.02; }) }; });
    const at = w.mover({ key: 'threat', glow: 'threat' }), pop = w.flash('alert');
    const links = ui.el('p', 'controls-note');
    let asset = 'email', who = 'online', sev = 2, now = '', tone = '';
    const list = () => FOES[who][1][asset].slice(0, sev);
    function paint() {
      w.clear(); ks.forEach(k => { const on = k === asset; nodes[k].c.visible = on; nodes[k].obj.setKey(on ? 'trust' : 'muted'); nodes[k].tag.cls(on ? 'trust' : 'muted'); });
      ft.set(FOES[who][0]); const a = nodes[asset].a, L = list();
      plates.forEach((p, i) => { const on = i < L.length, t = (narrow ? 0.24 : 0.32) + i * 0.2, q = F.clone().lerp(a, t); p.g.position.x = q.x; p.g.position.z = q.z; p.g.rotation.y = -Math.atan2(a.z - F.z, a.x - F.x); p.up.jump(0); w.later(0.15 + i * 0.25, () => { p.up.to = on ? 1 : 0; }); p.tag.show(on).pos.set(q.x, narrow ? 2.15 - i * 0.15 : 2.05 + i * 0.4, q.z); if (on) p.tag.set(narrow ? DEF[L[i]][0].split(/ and |, /)[0] : DEF[L[i]][0]); p.g.setKey('ok'); });
      links.textContent = 'Go back to: '; L.forEach((d, i) => { const e = document.createElement('a'); e.href = '#' + DEF[d][1]; e.textContent = `${DEF[d][0]} (day ${DEF[d][2]})`; links.append(e, i < L.length - 1 ? ', ' : '.'); });
      now = `${L.length} ${L.length === 1 ? 'defence' : 'defences'} chosen for this situation`; tone = '';
    }
    function test() {
      const a = nodes[asset].a, L = list(), stopAt = F.clone().lerp(a, (narrow ? 0.24 : 0.32) + (L.length - 1) * 0.2 - 0.04).setY(0.95); w.clear(); plates.forEach((p, i) => { p.up.to = i < L.length ? 1 : 0; });
      at.go([F.clone().setY(0.95), stopAt], 4.5, () => { plates[L.length - 1].g.setKey('ok'); plates[L.length - 1].g.hit(stopAt); pop.at(stopAt, '', 1.2); now = `Each layer makes it harder for ${FOES[who][0].toLowerCase()} to reach your ${ASSET[asset][0].toLowerCase()}`; tone = 'ok'; ctx.announce(now); });
    }
    ui.select('Protect my', ks.map(value => ({ value, label: ASSET[value][0].toLowerCase() })), asset, v => { asset = v; paint(); }); ui.select('from', Object.entries(FOES).map(([value, [l]]) => ({ value, label: l.toLowerCase() })), who, v => { who = v; paint(); });
    ui.slider({ label: 'How bad would it be?', min: 1, max: 3, value: sev, fmt: v => ['', 'annoying', 'serious', 'a disaster'][v], on: v => { sev = v; paint(); } });
    ui.button('Test the plan', test);
    w.start(() => {
      ctx.readout('a', '1. What am I protecting?', ASSET[asset][0]); ctx.readout('b', '2. From whom?', FOES[who][0], 'threat'); ctx.readout('c', '3. How bad would it be?', ['', 'annoying', 'serious', 'a disaster'][sev]);
      ctx.readout('d', '4. What will I do?', list().map(d => DEF[d][0]).join('; '), 'ok'); ctx.readout('n', 'Now', now, tone);
    });
    ui.add(links); paint();
    ctx.fit(narrow ? 8.8 : 15.4, narrow ? 9.5 : 8.6, V(narrow ? 0 : -0.1, 0.5, narrow ? 0 : -0.4), narrow ? V(0, 1.05, 1) : V(-0.1, 0.85, 1));
  },
  body: `
    <p class="lede">You can’t defend everything against everyone, and you don’t need to. ${term('threat-model', 'Threat modelling')} is a short, calm conversation with yourself about what matters and what’s likely.</p>
    <h2>Four questions</h2>
    <ul class="points">
      <li><b>What am I protecting?</b>Be specific. “My email” is better than “my data”.</li>
      <li><b>From whom?</b>A stranger online, a thief on the bus and a curious housemate can do very different things.</li>
      <li><b>How bad would it be?</b>Annoying, serious or a disaster. Spend your effort where the answer is worst.</li>
      <li><b>What will I do about it?</b>Two or three actions you’ll really keep up beat ten you won’t.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Advice that’s right for a journalist can be pointless for a retired teacher. When you know your own situation, you can skip most of the scary headlines and still be better protected than before.</p>
    <p>If the person you’re worried about is a partner or someone at home, take care. They may notice sudden changes to shared devices or accounts. A domestic abuse support service can help you plan safe steps first.</p>
  `,
  deeper: `
    <ul>
      <li><b>Four similar questions for software teams.</b> What are we working on? What can go wrong? What are we going to do about it? Did we do a good job? They come from Adam Shostack’s work.</li>
      <li><b>STRIDE</b> is a checklist of what can go wrong: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege. Tampering, disclosure and denial map straight onto the CIA triad.</li>
      <li><b>Draw the data flow.</b> Mark where data crosses a trust boundary, such as browser to server, or your code to a third party. That’s where most findings are.</li>
      <li><b>Risk is likelihood times impact.</b> You may reduce it, avoid it, transfer it (insurance) or accept it. Write down which one you chose.</li>
      <li><b>Revisit it</b> when something changes: a new job, a new device, a new feature.</li>
    </ul>
    <p>Reading: <a href="https://www.threatmodelingmanifesto.org/" rel="noopener">Threat Modeling Manifesto</a>, <a href="https://ssd.eff.org/module/your-security-plan" rel="noopener">EFF: your security plan</a>.</p>
  `,
});

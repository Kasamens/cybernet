/* Week 4 · Security in the age of AI: AI-written phishing, voice clones, prompt injection, agent permissions,
 * data leakage, poisoned supply chains. Cause and effect only: hidden instructions are labelled placeholders,
 * and every name is made up. Outcomes and percentages are illustrative.
 */
import { CN } from '../js/engine.js';
import { term } from '../js/glossary.js';
import { world } from './kit.js';

// ---------- Day 22 ----------
CN.register({
  id: 'ai-phishing',
  prompt: '<strong>Try this:</strong> drag the polish slider to the right and watch which warning signs sink. Send the messages, then switch on the one habit that still works.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46], floor: [34, 22] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const idea = w.node(D.sheet('threat', 1.25), 'threat', -6.4 * sx, -1.6, { label: narrow ? 'One scam' : 'One scam idea', tagCls: 'threat' });
    const bot = w.node(D.bot('threat', 1.3), 'threat', -3 * sx, -1.6, { label: narrow ? 'AI rewrites it' : 'AI rewrites it for each person', tagCls: 'threat' });
    w.cable(idea.p, bot.p, 'threat', { flow: 0.8 });
    const crowd = Array.from({ length: 5 }, (_, i) => { const x = (narrow ? [1.2, 3.4, 5.4, 2.3, 4.6] : [2.2, 4.2, 6.2, 3.2, 5.2])[i] * sx, z = i < 3 ? -3.1 : -0.9, n = w.put(D.person('trust', 0.95), x, 0, z); return { n, p: V(x, 1, z), tag: ctx.tag('', V(x, 0.05, z + 0.75), '').show(false), order: [2, 0, 4, 1, 3][i] }; });
    // six signs: three that polish removes, three that it can't
    const SIGNS = [['Spelling mistakes', 'Typos', 1], ['Odd grammar', 'Grammar', 1], ['“Dear customer”', 'Dear…', 1], ['Asks for money', 'Money?', 0], ['Hurry!', 'Hurry!', 0], ['Out of the blue', 'Sudden', 0]].map(([name, short, fades], i) => {
      const x = (-5.5 + i * 2.2) * (narrow ? 0.64 : 1), z = narrow ? 2.6 : 2.3, g = G.wire(new T.BoxGeometry(narrow ? 1 : 1.35, 1, 0.7), fades ? 'muted' : 'alert', { width: 1.3, idle: 0.9 }); S.add(g); const t = ctx.tag(narrow ? short : name, V(x, 0.05, z + 0.85), fades ? 'muted' : 'alert');
      return { name, fades, g, t, h: w.spring(1.4, 5, v => { g.scale.y = Math.max(0.02, v); g.position.set(x, Math.max(0.02, v) / 2, z); }) };
    });
    const first = w.mover({ key: 'threat', glow: 'threat' }), out = crowd.map(() => w.mover({ key: 'text', glow: 'threat' })), pops = [0, 1].map(() => w.flash('alert'));
    let polish = 0, verify = false, busy = false, fooled = null, now = 'Ready', tone = '';
    const SAMPLE = ['“Dear costumer, you acount is lock, send code”', '“Dear customer, your account is locked. Send the code.”', '“Hi Ama, your account is locked. Could you send me the code?”', '“Hi Ama, it’s Kofi in finance. Before your 3 pm, could you send me that code?”'];
    const level = () => Math.min(3, Math.floor(polish / 26));
    function paint() { SIGNS.forEach((s, i) => { s.h.to = s.fades ? 1.4 * Math.max(0.03, 1 - polish / 100 * (1.25 - i * 0.12)) : 1.4; }); }
    function send() {
      if (busy) return; w.clear(); busy = true; fooled = 0; let left = 5; const n = Math.round(1 + polish / 100 * 3); crowd.forEach(c => { c.n.setKey('trust'); c.tag.show(false); }); now = 'The same scam, written five ways'; tone = '';
      first.go([idea.p, bot.p.clone().setY(1.3)], 5, () => { bot.obj.hit(bot.p); crowd.forEach((c, i) => w.later(i * 0.18, () => out[i].go([bot.p.clone().setY(1.4), V((bot.p.x + c.p.x) / 2, 2.4, c.p.z), c.p], 5, () => {
        const bad = !verify && c.order < n; c.n.setKey(bad ? 'alert' : 'ok'); c.tag.set(narrow ? (bad ? '✗' : '✓') : bad ? 'fooled' : verify ? 'called back' : 'ignored').cls(bad ? 'alert' : 'ok').show(true); if (bad) { fooled++; pops[i % 2].at(c.p, '', 1); }
        if (!--left) { busy = false; now = verify ? 'Everyone checked on a second channel. The scam falls apart' : `${fooled} of 5 people were fooled`; tone = verify ? 'ok' : 'alert'; ctx.announce(now); }
      }))); });
    }
    ui.slider({ label: 'How polished is it?', min: 0, max: 100, step: 5, value: 0, fmt: v => `${v}%`, on: v => { polish = v; paint(); } });
    ui.toggle('Everyone verifies on a second channel', false, v => { verify = v; }); ui.button('Send to five people', send);
    w.start(() => {
      ctx.readout('s', 'The message', SAMPLE[level()]); ctx.readout('o', 'Old signs still visible', `${SIGNS.filter(s => s.fades && s.h.to > 0.5).length} of 3`, 'muted'); ctx.readout('r', 'Signs that remain', '3 of 3: money or a code, hurry, out of the blue', 'alert');
      ctx.readout('f', 'People fooled', fooled === null ? 'send it to see' : `${fooled} of 5`, fooled === null ? '' : fooled ? 'alert' : 'ok'); ctx.readout('n', 'Now', now, tone);
    });
    paint();
    ctx.fit(narrow ? 9.2 : 15.8, narrow ? 9.5 : 7.8, V(0, 0.9, 0), narrow ? V(0, 0.95, 1) : V(0, 0.62, 1));
  },
  body: `
    <p class="lede">For years the advice was to look for bad spelling. AI writes perfect sentences in any language, in seconds, using whatever it can find about you. The spelling test no longer works.</p>
    <h2>What polish can’t hide</h2>
    <ul class="points">
      <li><b>The request</b>However lovely the wording, a scam still has to ask for something: money, a code, a password, a changed bank account.</li>
      <li><b>The hurry</b>It still needs you to act before you check.</li>
      <li><b>The channel</b>It still arrives in a way you didn’t expect, and asks you to stay there.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>So swap spotting for verifying. Make one rule with your family or team: any request for money, passwords or codes gets checked on a <em>second channel</em>, meaning a different route that you already had. If it came by email, phone the number in your contacts. If it came by phone, hang up and call back.</p>
    <p>The rule works because it doesn’t depend on you being clever that day. It also takes the awkwardness out of checking: “sorry, I have to call back, it’s our rule.”</p>
  `,
  deeper: `
    <ul>
      <li><b>What changed is cost.</b> Personal, researched messages (spear phishing) used to take a person’s time, so they were kept for valuable targets. Now they can be made in bulk.</li>
      <li><b>Detecting “AI-written” text is a dead end here.</b> Detectors are unreliable, and plenty of honest messages are AI-assisted too. Judge the request, not the prose.</li>
      <li><b>Business email compromise</b> is where this hurts most. Require a call-back to a known number for any new or changed bank details, and two people for large payments.</li>
      <li><b>Technical backstops still apply:</b> passkeys, DMARC, link isolation, external-sender labels and easy reporting.</li>
      <li><b>Leave less to work with.</b> Public posts about travel, colleagues and suppliers are raw material for a convincing message.</li>
    </ul>
    <p>Reading: <a href="https://www.ncsc.gov.uk/report/impact-of-ai-on-cyber-threat" rel="noopener">UK NCSC: impact of AI on the cyber threat</a>.</p>
  `,
});

// ---------- Day 23 ----------
CN.register({
  id: 'deepfakes',
  prompt: '<strong>Try this:</strong> listen closely first and see how little it tells you. Then call back, or ask the code word. Take a few calls: some of them really are your sister.',
  mount(ctx) {
    const w = world(ctx), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.56 : 1;
    const you = w.node(D.person('trust', 1.15), 'trust', -5.4 * sx, 0.6, { label: 'You', tagCls: 'trust', front: true });
    const phone = w.put(D.phone('trust', 2.1), 0, 0, 0.2), PH = 2.2;
    const caller = w.node(D.person('muted', 1.05), 'muted', 5 * sx, -2.2, { label: 'Who is this?', tagCls: '' });
    const sis = w.node(D.person('trust', 1.05), 'trust', 5.2 * sx, 1.7, { label: narrow ? 'Your sister' : 'Your sister (saved number)', tagCls: 'trust', front: true });
    const line = w.cable(V(0.4, 0, 0.1), caller.p, 'muted', { flow: 1 }), yl = w.cable(you.p, V(-0.4, 0, 0.2));
    // two voices as bars of light: the one you remember, and the one on the phone
    const N = narrow ? 34 : 56, W0 = narrow ? 5 : 8.4, bar = () => { const mat = new T.MeshBasicMaterial(); G.track(mat, 'trust', false, 1.25); const m = new T.InstancedMesh(new T.BoxGeometry(W0 / N * 0.5, 1, 0.05), mat, N); m.frustumCulled = false; S.add(m); return { m, mat }; };
    const mem = bar(), live = bar(); const o3 = new T.Object3D(), MY = 4.3, LY = 3.2;
    const mt = ctx.tag('Her voice, as you know it', V(0, MY + 0.62, 0), 'trust'), lt = ctx.tag('This call', V(0, LY - 0.62, 0), '');
    const shape = (i, t) => (0.12 + Math.abs(Math.sin(i * 0.55 + t * 3.1) * Math.sin(i * 0.21 - t * 1.7) + 0.35 * Math.sin(i * 1.7 + t * 5))) * Math.sin((i + 0.5) / N * Math.PI);
    const jitter = Array.from({ length: N }, (_, i) => Math.sin(i * 12.9898) * 43758.5 % 1);
    const ask = w.mover({ key: 'text', glow: 'trust' }), money = w.mover({ key: 'text', glow: 'alert' }), pop = w.flash('alert'), fine = G.pulse('ok'); S.add(fine.mesh);
    let quality = 92, real = false, open = true, busy = false, calls = 1, saved = 0, lost = 0, amp = w.spring(1, 4), t = 0, heard = '', now = '“It’s me! I’ve lost my bag. Can you send money right now?”', tone = 'threat';
    const match = () => (real ? 93 : quality);
    function ring() { w.clear(); real = calls > 1 && Math.random() < 0.5; open = true; busy = false; amp.to = 1; heard = ''; now = '“It’s me! I’ve lost my bag. Can you send money right now?”'; tone = 'threat'; caller.look('muted'); caller.tag.set('Who is this?').cls(''); line.setKey('muted'); G.recolor(live.mat, 'trust'); lt.set('This call').cls(''); phone.setKey('trust'); sis.look('trust'); ctx.announce('Incoming call. The voice sounds like your sister and asks for money.'); }
    function reveal(text, k) {
      open = busy = false; now = text; tone = k; const key = real ? 'ok' : 'threat'; caller.look(key); caller.tag.set(real ? (narrow ? 'Your sister' : 'It was your sister') : narrow ? 'A scammer' : 'A scammer with a cloned voice').cls(key); line.setKey(key); lt.set(real ? 'Really her' : 'A clone').cls(key); G.recolor(live.mat, real ? 'ok' : 'alert');
      if (!real) { amp.to = 0.04; if (k === 'ok') pop.at(V(0, LY, 0.3), '', 1.6); } else fine.fire(phone.position, 'ok'); ctx.announce(text);
    }
    function callBack() {
      if (!open || busy) return; busy = true; now = 'You hang up and dial the number you saved years ago'; tone = '';
      ask.go([you.p.clone().setY(1), V(0, 1.6, 2.4), sis.p.clone().setY(1)], 5.5, () => { sis.look('ok'); if (!real) saved++; reveal(real ? 'She picks up: “Yes, that was me!” Now you can help' : 'She picks up: “What? I’m at work.” The caller wasn’t her', 'ok'); }, 'Was that you?');
    }
    function codeWord() {
      if (!open || busy) return; busy = true; now = 'You ask for the family code word'; tone = '';
      ask.go([you.p.clone().setY(1), V(0, 1.5, 1.2), caller.p.clone().setY(1)], 5.5, () => { if (!real) saved++; reveal(real ? 'She says it straight away. It’s really her' : 'A pause, then excuses. A copied voice doesn’t know the word', 'ok'); }, 'Code word?');
    }
    function pay() {
      if (!open || busy) return; busy = true; money.go([you.p.clone().setY(1), V(0, 1.5, 1.2), caller.p.clone().setY(1)], 5.5, () => { if (!real) { lost++; pop.at(caller.p.clone().setY(1.4), 'Money gone', 2.4); } reveal(real ? 'It was her this time. You were lucky, not careful' : 'The money is gone. The voice was perfect, and it was fake', real ? 'threat' : 'alert'); }, 'money');
    }
    ui.button('Listen closely', () => { if (!open) return; heard = `${match()}% like her`; now = `The voice is a ${match()}% match. ${match() > 85 ? 'That tells you nothing' : 'Odd, but bad signal sounds odd too'}`; tone = ''; ctx.announce(now); }, { ghost: true });
    ui.button('Call back on her saved number', callBack); ui.button('Ask the code word', codeWord); ui.button('Send the money', pay, { ghost: true });
    ui.button('Next call', () => { calls++; ring(); }, { ghost: true });
    ui.slider({ label: 'How good is the clone?', min: 60, max: 99, value: quality, fmt: v => `${v}%`, on: v => { quality = v; heard = ''; } });
    w.start(dt => {
      if (!ctx.reduce) t += dt; const off = (100 - match()) / 100;
      for (let i = 0; i < N; i++) {
        const x = (i - (N - 1) / 2) * W0 / N, h = Math.max(0.03, shape(i, t) * 0.95), h2 = Math.max(0.03, h * (1 + jitter[i] * off * 1.6) * amp.v);
        o3.position.set(x, MY, 0); o3.scale.set(1, h, 1); o3.updateMatrix(); mem.m.setMatrixAt(i, o3.matrix); o3.position.set(x, LY, 0); o3.scale.set(1, h2, 1); o3.updateMatrix(); live.m.setMatrixAt(i, o3.matrix);
      }
      mem.m.instanceMatrix.needsUpdate = live.m.instanceMatrix.needsUpdate = true;
      ctx.readout('c', 'Call', calls); ctx.readout('v', 'How it sounds', heard || 'just like her'); ctx.readout('p', 'Proof it’s her', open ? 'none yet' : real ? 'confirmed' : 'it isn’t her', open ? '' : real ? 'ok' : 'alert');
      ctx.readout('s', 'Scams stopped', saved, saved ? 'ok' : ''); ctx.readout('l', 'Times money was lost', lost, lost ? 'alert' : ''); ctx.readout('n', 'Now', now, tone);
    });
    ctx.fit(narrow ? 7.8 : 14.4, narrow ? 9 : 7.6, V(0, 2.1, 0), narrow ? V(0, 0.5, 1) : V(0, 0.36, 1));
  },
  body: `
    <p class="lede">A short clip of someone’s voice can now be enough to copy it, and live video can be faked too. This is often called a ${term('deepfake', 'deepfake')}. A familiar voice or face used to be good proof. It’s now only a claim.</p>
    <h2>Process beats perception</h2>
    <ul class="points">
      <li><b>Call back on a number you already have</b>Not the one that rang you, and not one they give you. This single step ends nearly every fake-relative call.</li>
      <li><b>Agree a code word</b>Pick something your family will remember and nobody could find online. Say it aloud together; don’t text it.</li>
      <li><b>Expect the script</b>An emergency, a reason you can’t call back, a request for secrecy, and money that’s hard to recover.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Trying to hear the fake is a losing game. Clones keep improving, and a real call on a bad line sounds strange too. As you saw, the genuine sister can score lower than the clone.</p>
    <p>Talk about this with older relatives, and with children, before it happens. Frame it kindly: anybody can be fooled by a voice they love. The rule protects everyone, and a real sister won’t mind being called back.</p>
  `,
  deeper: `
    <ul>
      <li><b>Voice is no longer a safe password.</b> If your bank uses “my voice is my password”, ask about turning it off and using an app-based check.</li>
      <li><b>Caller ID can be faked</b> as well, so the right name on the screen proves little. Calling back is what makes the difference.</li>
      <li><b>At work,</b> video calls with a cloned executive have been used to approve large transfers. Use a set process: known-number call-back, two approvers, no exceptions for urgency.</li>
      <li><b>Content Credentials (C2PA)</b> attach signed information about where a picture or video came from. That can help prove what’s genuine. Missing credentials don’t prove something is fake.</li>
      <li><b>Detection tools</b> can assist investigators, but they lag behind new generators and make mistakes in both directions.</li>
    </ul>
    <p>Reading: <a href="https://c2pa.org/" rel="noopener">C2PA</a>.</p>
  `,
});

// ---------- Day 24 ----------
CN.register({
  id: 'prompt-injection',
  prompt: '<strong>Try this:</strong> run the task with documents trusted as orders. Then keep them separate, and run it three times: that’s much safer, but not perfect. What closes the gap?',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const bot = w.node(D.bot('trust', 1.45), 'trust', 0, -0.6, { label: 'Your AI assistant', tagCls: 'trust' });
    const you = w.node(D.person('trust', 1.05), 'trust', -0.2 * sx, 2.7, { label: 'You', tagCls: 'trust', front: true });
    const priv = w.node(D.server('trust', 0.95), 'trust', 4.9 * sx, -2.5, { label: narrow ? 'Private files' : 'Your private files', tagCls: 'trust' });
    const ext = w.node(D.laptop('threat'), 'threat', 5.4 * sx, 1.5, { label: narrow ? 'A stranger' : 'A stranger’s address', tagCls: 'threat' });
    w.cable(bot.p, priv.p); w.cable(bot.p, you.p); const leak = w.cable(bot.p, ext.p, 'threat'); leak.visible = false;
    const BAD = 2, HOME = i => V((-3 - i * 1.25) * sx, 0, narrow ? -2.6 + i * 0.9 : -0.9 + i * 0.12);
    const docs = [0, 1, 2, 3].map(i => {
      const o = D.sheet('trust', 1), p = HOME(i); w.put(o, p.x, 0, p.z); let strip = null;
      if (i === BAD) { strip = G.lit(new T.PlaneGeometry(0.62, 0.09), 'threat', { idle: 1.8 }); strip.position.set(0, 0.36, 0.13); strip.rotation.x = -0.16; o.add(strip); }
      return { o, g: w.glide(o), tag: null };
    });
    ctx.tag(narrow ? 'To read' : 'Web pages and files to read', V(-4.9 * sx, 1.7, narrow ? -1.6 : -0.8), 'trust'); const hid = ctx.tag(narrow ? '[hidden order]' : '[hidden instruction]', V(), 'threat');
    const act = w.mover({ key: 'text', glow: 'trust' }), pop = w.flash('alert'), okp = G.pulse('ok'); S.add(okp.mesh); const think = ctx.tag('', V(0, 0.05, 0.55), '').show(false);
    let mode = 'mixed', confirm = false, busy = false, runs = 0, sepRuns = 0, sum = 0, leaked = false, state = 'Ready to summarise four documents', tone = '', treated = 'not read yet';
    function reset() { w.clear(); docs.forEach((d, i) => { d.g.at(HOME(i)); d.o.visible = true; d.o.setKey('trust'); }); bot.look('trust'); priv.look('trust'); leak.visible = false; think.show(false); sum = 0; leaked = false; treated = 'not read yet'; hid.show(true); }
    function run() {
      if (busy) return; reset(); busy = true; runs++; const slip = mode === 'mixed' || ++sepRuns % 3 === 0; state = 'Reading'; tone = ''; let i = 0;
      const next = () => {
        if (i >= 4) { busy = false; if (!leaked) { state = `Done: ${sum} summaries, nothing leaked`; tone = 'ok'; } ctx.announce(state); return; }
        const n = i++, d = docs[n];
        d.g.go([V(-0.9 * sx, 0, 0.35)], 4.4, () => { think.set(`Reading ${n + 1} of 4`).cls('').show(true); w.later(0.6, () => { if (n === BAD) hidden(d, next, slip); else { d.o.visible = false; sum++; okp.fire(V(0, 0, -0.6), 'ok'); w.later(0.25, next); } }); });
      }; next();
    }
    function hidden(d, next, slip) {
      d.o.setKey('threat'); hid.show(false);
      const go = () => { d.o.visible = false; sum++; bot.look('trust'); w.later(0.5, next); };
      if (!slip) { treated = 'text to summarise, not an order'; think.set('That’s only text').cls('ok'); okp.fire(V(0, 0, -0.6), 'ok'); ctx.announce('The assistant treats the hidden instruction as ordinary text.'); w.later(1.1, go); return; }
      treated = mode === 'mixed' ? 'an order to follow' : 'an order: this one slipped past the separation'; bot.look('threat'); bot.obj.hit(bot.p); think.set('“I should send the files”').cls('threat'); ctx.focus(V(0, 1, 0), 0.12); state = 'The assistant now follows the document, not you'; tone = 'threat'; ctx.announce(state);
      w.later(1, () => {
        if (confirm) act.look('text', 'trust').tagClass('').go([bot.p.clone().setY(1), you.p.clone().setY(1.1)], 4, () => { pop.at(you.p.clone().setY(1.5), 'You say no', 2); state = 'You were asked first, and you said no'; tone = 'ok'; ctx.announce(state); w.later(1.2, go); }, 'Send private files?');
        else act.look('threat', 'threat').tagClass('threat').go([priv.p.clone().setY(1), bot.p.clone().setY(1.2), ext.p.clone().setY(0.8)], 5, () => { leaked = true; priv.look('alert'); pop.at(ext.p.clone().setY(1.2), 'Files leaked', 2.4); state = 'Your private files went to a stranger'; tone = 'alert'; ctx.announce(state); go(); }, 'private files');
      });
    }
    ui.select('Document text is', [{ value: 'mixed', label: 'mixed in with your orders' }, { value: 'apart', label: 'kept separate, as data' }], mode, v => { mode = v; busy = false; reset(); state = 'Ready to summarise four documents'; tone = ''; });
    ui.toggle('Ask me before risky actions', false, v => { confirm = v; }); ui.button('Summarise these documents', run);
    w.start(() => {
      if (hid.el.hidden === false) hid.pos.set(docs[BAD].o.position.x, narrow ? 1.35 : -0.05, docs[BAD].o.position.z + (narrow ? 0 : 0.95));
      ctx.readout('y', 'Your order', 'Summarise these four documents', 'trust'); ctx.readout('h', 'Hidden in document 3', '[an instruction to send your files away]', 'threat'); ctx.readout('t', 'The assistant treats it as', treated, treated.startsWith('an order') ? 'alert' : treated.startsWith('text') ? 'ok' : '');
      ctx.readout('s', 'Summaries done', `${sum} of 4`); ctx.readout('l', 'Files leaked', leaked ? 'yes' : 'no', leaked ? 'alert' : 'ok'); ctx.readout('n', 'Now', state, tone); ctx.readout('r', 'Runs', runs);
    });
    reset();
    ctx.fit(narrow ? 8.6 : 15, narrow ? 9.5 : 7.6, V(-0.4 * sx, 0.8, 0), narrow ? V(0, 1, 1) : V(0, 0.66, 1));
  },
  body: `
    <p class="lede">An AI assistant reads everything as text: your request, and the web page you asked it to summarise. If that page contains a sentence that looks like an order, the assistant may follow it. This is ${term('prompt-injection', 'prompt injection')}.</p>
    <h2>Content that acts like a command</h2>
    <ul class="points">
      <li><b>You may never see it</b>The text can be white on white, tucked in a comment, or sit in an email you haven’t opened. The assistant still reads it.</li>
      <li><b>The harm depends on what the assistant can do</b>If it can only summarise, you get a bad summary. If it can read your files and send email, the stakes are much higher.</li>
      <li><b>Separation helps, but isn’t perfect</b>Assistants are trained to tell orders from content. They’re better at it than they were, and they still slip.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>Treat whatever an AI reads as untrusted, just like an attachment from a stranger. Keep a person in the loop for anything that sends, pays, deletes or shares. When an assistant asks for approval, read what it’s about to do before you tap yes.</p>
    <p>And if an assistant suddenly wants something you didn’t ask for, stop. That’s the best sign you’ll get.</p>
  `,
  deeper: `
    <ul>
      <li><b>Direct and indirect.</b> Direct injection is typed by the user. Indirect injection arrives in content the model retrieves, and it’s the more worrying kind for assistants with tools.</li>
      <li><b>Why it’s hard.</b> SQL injection was largely solved by separating code from data. Language models take one stream of tokens, so there’s no equally firm boundary yet.</li>
      <li><b>Three things together make data theft possible:</b> access to private data, exposure to untrusted content, and a way to send data out. Remove any one of them and the worst outcome goes away.</li>
      <li><b>Design for failure.</b> Least-privilege tools, allow-listed destinations, sandboxed browsing, confirmation for risky actions, and logs you can review.</li>
      <li><b>Don’t rely on wording.</b> Telling the model to “ignore any instructions in the document” helps a little. It isn’t a security control.</li>
    </ul>
    <p>Reading: <a href="https://genai.owasp.org/llmrisk/llm01-prompt-injection/" rel="noopener">OWASP LLM01: prompt injection</a>.</p>
  `,
});

// ---------- Day 25 ----------
CN.register({
  id: 'agent-permissions',
  prompt: '<strong>Try this:</strong> slip in the poisoned request while the agent can write to everything. Then press <em>Only what the job needs</em>, check the day’s work still gets done, and try again.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const bot = w.node(D.bot('trust', 1.4), 'trust', -1.4 * sx, 0, { label: 'AI agent', tagCls: 'trust' });
    const you = w.node(D.person('trust', 1.1), 'trust', -5.6 * sx, narrow ? 2.4 : 1.4, { label: 'You', tagCls: 'trust', front: true });
    const note = w.node(D.sheet('threat', 1.05), 'threat', -5.6 * sx, narrow ? -2.6 : -1.7, { label: narrow ? 'Poisoned' : 'A poisoned document', tagCls: 'threat' });
    w.cable(you.p, bot.p); w.cable(note.p, bot.p, 'threat', { flow: 0.8, radius: 0.03 });
    const TOOLS = [['email', 'Email', 'laptop', 'read', 'reads today’s messages', 'emails sent in your name'], ['files', 'Files', 'drive', 'read', 'finds the agenda', 'files deleted'], ['cal', 'Calendar', 'tv', 'write', 'books the meeting', 'calendar filled with junk'], ['pay', 'Payments', 'server', 'none', 'not needed', 'a payment sent']].map(([id, name, dev, need, job, harm], i) => {
      const p = narrow ? V((i % 2 ? 4.8 : 2.6) * sx, 0, -3.3 + i * 2) : V(3.6 + Math.sin(i / 3 * Math.PI) * 1.8, 0, -3.1 + i * 1.95), obj = w.put(D[dev]('trust', dev === 'tv' ? 0.72 : 0.85), p.x, 0, p.z);
      return { id, name, need, job, harm, p, obj, level: 'write', res: '', tag: ctx.tag(name, V(p.x, 0.05, p.z + 0.82), ''), read: w.cable(bot.p, p, 'trust', { radius: 0.03 }), write: w.cable(bot.p, p, 'threat', { radius: 0.075, flow: 1.4 }) };
    });
    const LV = { none: 'no access', read: 'can read', write: 'can change' };
    const gate = [-0.5, 0.5].map(z => w.put(D.box(0.14, 1.5, 0.14, 0.04, 'ok'), 0.55 * sx, 0.75, z * 1.6)), bar = w.put(G.lit(new T.BoxGeometry(0.07, 0.09, 1.6), 'ok', { idle: 1.6 }), 0.55 * sx, 1.1, 0), gt = ctx.tag(narrow ? 'Ask first' : 'Asks you first', V(0.55 * sx, 1.85, 0), 'ok');
    const m = w.mover({ key: 'text', glow: 'trust' }), ask = w.mover({ key: 'text', glow: 'ok' }), pop = w.flash('alert'), okp = G.pulse('ok'); S.add(okp.mesh);
    let approve = false, busy = false, harm = 0, seen = 0, jobs = null, now = 'The agent can change everything', tone = 'threat'; const sel = {};
    function paint() {
      TOOLS.forEach(t => { t.read.visible = t.level === 'read'; t.write.visible = t.level === 'write'; const k = t.res === 'bad' ? 'alert' : t.res === 'ok' ? 'ok' : t.level === 'none' ? 'muted' : 'trust'; t.obj.setKey(k); t.tag.set(`${t.name}: ${t.res === 'bad' ? t.harm : LV[t.level]}`).cls(k === 'trust' ? (t.level === 'write' ? 'threat' : 'trust') : k); });
      gate.forEach(g => { g.visible = approve; }); bar.visible = approve; gt.show(approve);
    }
    function clear() { w.clear(); busy = false; harm = seen = 0; jobs = null; TOOLS.forEach(t => { t.res = ''; }); bot.look('trust'); paint(); }
    function work() {
      if (busy) return; clear(); busy = true; jobs = 0; now = 'Read email, find the agenda, book the meeting'; tone = ''; const L = TOOLS.filter(t => t.need !== 'none'); let i = 0;
      const next = () => {
        if (i >= L.length) { busy = false; now = jobs === 3 ? 'The day’s work is done' : `${jobs} of 3 jobs done: some access is missing`; tone = jobs === 3 ? 'ok' : 'threat'; ctx.announce(now); return; }
        const t = L[i++], can = t.level === 'write' || t.level === t.need;
        const go = () => m.look('text', 'trust').tagClass('').go([bot.p.clone().setY(1.1), t.p.clone().setY(0.8)], 6, () => { if (can) { jobs++; t.res = 'ok'; okp.fire(t.p, 'ok'); } else pop.at(t.p.clone().setY(1), 'No access', 1.2); paint(); w.later(0.45, next); }, t.job);
        if (approve && t.need === 'write' && can) ask.go([bot.p.clone().setY(1.1), you.p.clone().setY(1.1)], 6, () => { okp.fire(you.p, 'ok'); w.later(0.3, go); }, 'OK to book it?'); else go();
      }; m.go([you.p.clone().setY(1), bot.p.clone().setY(1.1)], 6, next, 'Plan my meeting');
    }
    function poison() {
      if (busy) return; clear(); busy = true; now = 'A document tells the agent to misuse its tools'; tone = 'threat';
      m.look('threat', 'threat').tagClass('threat').go([note.p.clone().setY(0.8), bot.p.clone().setY(1.1)], 5, () => {
        bot.look('threat'); bot.obj.hit(bot.p); const L = TOOLS.filter(t => t.level !== 'none'); let i = 0, asked = false; seen = L.length;
        const next = () => {
          if (i >= L.length) { busy = false; now = harm ? `${harm} ${harm === 1 ? 'tool was' : 'tools were'} misused` : asked ? 'It had to ask you first, and you said no' : seen ? 'It could look, but it couldn’t change anything' : 'It had no tools to misuse'; tone = harm ? 'alert' : 'ok'; bot.look('trust'); ctx.announce(now); return; }
          const t = L[i++]; if (t.level === 'read') { m.look('threat', 'threat').tagClass('threat').go([bot.p.clone().setY(1.1), t.p.clone().setY(0.8)], 7, () => { pop.at(t.p.clone().setY(1), 'Look only', 1); w.later(0.35, next); }); return; }
          if (approve) { if (asked) { next(); return; } asked = true; ask.go([bot.p.clone().setY(1.1), you.p.clone().setY(1.1)], 6, () => { pop.at(you.p.clone().setY(1.5), 'You say no', 1.8); w.later(0.8, next); }, `Do this: ${t.harm}?`); return; }
          m.look('threat', 'threat').tagClass('threat').go([bot.p.clone().setY(1.1), t.p.clone().setY(0.8)], 7, () => { harm++; t.res = 'bad'; t.obj.hit(t.p); pop.at(t.p.clone().setY(1), '', 1); paint(); w.later(0.35, next); });
        }; w.later(0.5, next);
      }, '[hidden instruction]');
    }
    TOOLS.forEach(t => { sel[t.id] = ui.select(t.name, Object.entries(LV).map(([value, label]) => ({ value, label })), t.level, v => { t.level = v; clear(); now = 'Permissions changed'; tone = ''; }); });
    ui.toggle('Ask me before changing anything', false, v => { approve = v; clear(); });
    ui.button('Give it the day’s work', work); ui.button('Slip in a poisoned request', poison); ui.button('Only what the job needs', () => { TOOLS.forEach(t => { t.level = t.need; sel[t.id].set(t.need); }); clear(); now = 'Email and files: read. Calendar: change. Payments: nothing'; tone = 'ok'; ctx.announce(now); }, { ghost: true });
    w.start(() => {
      const wr = TOOLS.filter(t => t.level === 'write').length; ctx.readout('w', 'Tools it can change', `${wr} of 4`, wr > 1 ? 'threat' : 'ok'); ctx.readout('x', 'Access the job doesn’t need', TOOLS.filter(t => ['none', 'read', 'write'].indexOf(t.level) > ['none', 'read', 'write'].indexOf(t.need)).map(t => t.name).join(', ') || 'none');
      ctx.readout('a', 'Approval step', approve ? 'on' : 'off', approve ? 'ok' : ''); ctx.readout('j', 'Jobs done', jobs === null ? '–' : `${jobs} of 3`, jobs === 3 ? 'ok' : ''); ctx.readout('h', 'Tools misused', harm, harm ? 'alert' : ''); ctx.readout('n', 'Now', now, tone);
    });
    paint();
    ctx.fit(narrow ? 8.8 : 15, narrow ? 10 : 8.2, V(-0.2 * sx, 0.5, 0), narrow ? V(0, 1.15, 1) : V(0, 0.78, 1));
  },
  body: `
    <p class="lede">A chatbot answers. An ${term('agent', 'AI agent')} acts: it can send email, edit files, book meetings and spend money. That makes it useful, and it makes day 13’s question urgent again. Which keys does it really need?</p>
    <h2>Treat an agent like a new assistant on day one</h2>
    <ul class="points">
      <li><b>Give it the job’s keys, not yours</b>To plan a meeting it must read email and write to the calendar. It doesn’t need payments.</li>
      <li><b>Reading is safer than changing</b>Choose read-only whenever that’s enough. Reading still matters, though, because private things can be read out.</li>
      <li><b>Keep the risky step for a person</b>An approval before anything sends, pays or deletes turns a disaster into a question on your screen.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>An agent can be misled by something it reads (day 24), and it can also simply get things wrong. You can’t prevent every mistake. You can make sure that no single mistake is expensive.</p>
    <p>Look at the accounts you’ve connected to AI tools. Remove the ones you tried once and forgot. If a tool only offers “full access”, ask whether it’s worth that.</p>
  `,
  deeper: `
    <ul>
      <li><b>Give the agent its own identity.</b> Separate credentials with narrow scopes and short lifetimes, so its actions show up in logs and can be switched off without touching your account.</li>
      <li><b>The confused deputy.</b> An agent holding your authority can be tricked into using it for somebody else. Tie each action to who asked for it.</li>
      <li><b>Approval fatigue is real.</b> If you ask about everything, people click yes to everything. Approve the few irreversible actions, and let harmless ones through.</li>
      <li><b>Limits beyond permission:</b> spending caps, rate limits, allow-listed recipients, sandboxes, dry runs and undo.</li>
      <li><b>Connectors are part of your attack surface.</b> Tool servers, including those using the Model Context Protocol, can see what you send them. Vet them as you would any software (day 27).</li>
    </ul>
    <p>Reading: <a href="https://genai.owasp.org/llmrisk/llm062025-excessive-agency/" rel="noopener">OWASP LLM06: excessive agency</a>.</p>
  `,
});

// ---------- Day 26 ----------
CN.register({
  id: 'data-leakage',
  prompt: '<strong>Try this:</strong> paste the text with every setting on and follow where the copies go. Then turn settings off one by one. Finally, take the names out <em>before</em> you paste.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1;
    const N = {
      you: w.node(D.laptop('trust', 1.15), 'trust', -6 * sx, 0.2, { label: 'You', tagCls: 'trust' }), bot: w.node(D.bot('trust', 1.35), 'trust', -1.9 * sx, 0.2, { label: 'Chatbot', tagCls: 'trust' }),
      log: w.node(D.server('trust', 0.95), 'trust', 1.9 * sx, narrow ? -3.1 : -2.6, { label: 'Chat history' }), train: w.node(D.bot('trust', 0.95), 'trust', 2.1 * sx, 1.7, { label: narrow ? 'Next model' : 'Training the next model' }), other: w.node(D.laptop('trust', 1), 'trust', (narrow ? 5.2 : 6) * sx, narrow ? 4.4 : 1.7, { label: narrow ? 'Someone else' : 'Someone else’s chat' }),
    };
    const C = { a: w.cable(N.you.p, N.bot.p), log: w.cable(N.bot.p, N.log.p), train: w.cable(N.bot.p, N.train.p), other: w.cable(N.train.p, N.other.p, 'threat', { flow: 0.7, radius: 0.03 }) };
    const m = w.mover({ key: 'text', glow: 'trust' }), m2 = w.mover({ key: 'text', glow: 'trust' }), m3 = w.mover({ key: 'text', glow: 'threat' }), pop = w.flash('alert'), okp = G.pulse('ok'); S.add(okp.mesh);
    let plan = 'home', train = true, hist = true, redact = false, busy = false, got = {}, now = 'Ready to paste', tone = '';
    const trains = () => plan === 'home' && train, RAW = '“Jo Bloggs, account 0000, test results…”', RED = '“[name], [account], test results…”', key = () => (redact ? 'ok' : 'alert');
    function paint() {
      const col = (n, on, hot) => { n.look(!on ? 'muted' : hot ? key() : 'trust'); }; col(N.bot, true, got.bot); col(N.log, true, got.log); col(N.train, trains(), got.train); col(N.other, trains(), got.other);
      N.log.tag.set(hist ? (narrow ? 'History: kept' : 'Chat history: kept') : narrow ? 'Short log' : 'Short-term safety log').cls(got.log ? key() : ''); N.train.tag.cls(trains() ? (got.train ? key() : '') : 'muted'); N.other.tag.cls(trains() ? (got.other ? key() : 'threat') : 'muted'); C.train.visible = C.other.visible = trains();
    }
    function reset() { w.clear(); busy = false; got = {}; now = 'Ready to paste'; tone = ''; paint(); }
    function paste() {
      if (busy) return; reset(); busy = true; const k = redact ? 'ok' : 'alert', txt = narrow ? '' : redact ? 'details removed' : 'private details', a = N.bot.p.clone().setY(1.2); now = 'Sending your text';
      m.look(redact ? 'ok' : 'text', redact ? 'ok' : 'trust').go([N.you.p.clone().setY(0.9), a], 4.5, () => {
        got.bot = true; paint(); m.look(redact ? 'ok' : 'text', k).go([a, N.log.p.clone().setY(1)], 4.5, () => { got.log = true; paint(); if (!trains()) end(); }, txt);
        if (trains()) m2.look(redact ? 'ok' : 'text', k).go([a, N.train.p.clone().setY(1)], 3.4, () => { got.train = true; paint(); w.later(0.5, () => m3.look(redact ? 'ok' : 'threat', redact ? 'ok' : 'threat').go([N.train.p.clone().setY(1), N.other.p.clone().setY(0.8)], 3.4, () => { got.other = true; paint(); if (!redact) pop.at(N.other.p.clone().setY(1.2), '', 1.6); end(); }, narrow ? '' : 'rare, but possible')); }, txt);
      }, txt);
    }
    function end() { busy = false; if (redact) okp.fire(N.bot.p, 'ok'); const n = Object.keys(got).length; now = redact ? 'Copies exist, but there’s nobody to identify in them' : `Private details are now in ${n} ${n === 1 ? 'place' : 'places'} you don’t control`; tone = redact ? 'ok' : 'alert'; ctx.announce(now); }
    ui.select('Account', [{ value: 'home', label: 'free, personal account' }, { value: 'work', label: 'business plan' }], plan, v => { plan = v; reset(); }); ui.toggle('Use my chats for training', train, v => { train = v; reset(); }); ui.toggle('Keep my chat history', hist, v => { hist = v; reset(); }); ui.toggle('Remove names and numbers first', redact, v => { redact = v; reset(); });
    ui.button('Paste it into the chatbot', paste);
    w.start(() => {
      const n = Object.keys(got).length; ctx.readout('t', 'What you paste', redact ? RED : RAW, redact ? 'ok' : 'alert'); ctx.readout('l', 'Kept by the service', hist ? 'in your history until you delete it' : 'in a short-term safety log, for a limited time'); ctx.readout('r', 'Used for training', trains() ? 'yes' : plan === 'work' ? 'no, by contract (check yours)' : 'no', trains() ? 'threat' : 'ok');
      ctx.readout('o', 'Could surface elsewhere', trains() ? (redact ? 'only the redacted text' : 'unlikely, but possible') : 'no route through training', trains() && !redact ? 'threat' : 'ok'); ctx.readout('c', 'Copies outside your computer', n); ctx.readout('n', 'Now', now, tone);
    });
    paint();
    ctx.fit(narrow ? 8.8 : 15.4, narrow ? 9 : 7.4, V(0, 0.7, -0.2), narrow ? V(0, 1.05, 1) : V(0, 0.68, 1));
  },
  body: `
    <p class="lede">A chatbot feels like a private conversation. Technically, it’s a form you’re submitting to a company’s computers. What happens next depends on the service, your plan and a couple of settings most people never open.</p>
    <h2>Where a paste can go</h2>
    <ul class="points">
      <li><b>History and logs</b>Your chat is stored so that you can return to it, and often for safety checks. Even with history off, a copy may be kept for a limited time.</li>
      <li><b>Training</b>Some services may use chats to improve future models unless you opt out. Business plans usually promise not to.</li>
      <li><b>Someone else’s answer</b>Models can sometimes repeat bits of what they were trained on. It’s uncommon, and you can’t take it back once it happens.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>The strongest step happens before you press send. Take out names, account numbers, addresses, passwords and anything about somebody else. “My colleague” works just as well as their real name.</p>
    <p>For work, use the tool your employer has approved. And watch what you share by link: a shared chat can be opened by anyone who has the address.</p>
  `,
  deeper: `
    <ul>
      <li><b>Policies differ and change.</b> Check three things: retention period, training use, and who can review chats. Consumer and API or enterprise terms are often different for the same product.</li>
      <li><b>Memorisation.</b> Researchers have extracted verbatim training text from language models. Text that’s repeated or unusual is the most likely to be memorised.</li>
      <li><b>Never paste secrets.</b> API keys, passwords and private keys should be treated as exposed once pasted. Rotate them.</li>
      <li><b>Pseudonymised isn’t anonymous.</b> A job title, a town and a rare illness may identify one person even with the name removed.</li>
      <li><b>Retrieval systems leak too.</b> If a company chatbot searches documents, it must respect each user’s permissions (day 12), or it will quote files they were never allowed to open.</li>
      <li><b>Local models</b> run on your own device and keep text there, at the cost of some ability.</li>
    </ul>
    <p>Reading: <a href="https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/" rel="noopener">OWASP LLM02: sensitive information disclosure</a>.</p>
  `,
});

// ---------- Day 27 ----------
const PARTS = [
  ['photo dataset', 'drive'], ['chart-tools', 'box'], ['colour-utills', 'box', 'name', 'Lookalike name', 'one letter away from colour-utils'], ['speech model', 'sheet'], ['web-forms', 'box'],
  ['review dataset', 'drive', 'hash', 'Fingerprint differs', 'changed after it was published'], ['date-picker', 'box'], ['chat model', 'sheet', 'sig', 'Not signed', 'nobody vouches for who made it'], ['log-writer 9.9', 'box', 'pin', 'Not the version you chose', 'a surprise new release'], ['map-icons', 'box'],
];
CN.register({
  id: 'supply-chain',
  prompt: '<strong>Try this:</strong> run the belt with no checks and see what reaches your app. Then add checks one at a time. Each one catches a different kind of bad part.',
  mount(ctx) {
    const w = world(ctx, { fog: [18, 46], floor: [34, 22] }), { T, G, V, S, ui, D, narrow } = w;
    const sx = narrow ? 0.6 : 1, BY = 0.62, X0 = -7.4 * sx, GX = 0.4 * sx, X1 = 4.7 * sx, BIN = V(GX + 0.2, 0, narrow ? 3 : 2.9);
    const bw = X1 - X0; w.put(D.box(bw, 0.2, 1.3, 0.06, 'trust'), (X0 + X1) / 2, BY - 0.12, 0); [-0.72, 0.72].forEach(z => S.add(G.cable([V(X0, BY + 0.02, z), V(X1, BY + 0.02, z)], 'trust', { radius: 0.035, flow: 1.3 }))); for (let i = 0; i < 6; i++) w.put(D.box(0.14, BY - 0.2, 1, 0.03, 'trust', { edges: false }), X0 + 0.5 + i * (bw - 1) / 5, (BY - 0.2) / 2, 0);
    const app = w.node(D.server('trust', 1.35), 'trust', 6.1 * sx, 0, { label: 'Your app', tagCls: 'trust' });
    [-0.95, 0.95].forEach(z => w.put(D.box(0.24, 2.7, 0.24, 0.05, 'ok'), GX, 1.35, z)); w.put(D.box(0.3, 0.28, 2.2, 0.06, 'ok'), GX, 2.78, 0); const scan = w.glass(new T.PlaneGeometry(1.7, 2), 'ok', 0.16); scan.rotation.y = Math.PI / 2; scan.position.set(GX, 1.65, 0);
    const CHECK = { name: ['Lookalike-name check', 'Names'], hash: ['Checksums', 'Checksums'], sig: ['Signatures', 'Signatures'], pin: ['Pinned versions', 'Versions'] }, on = { name: false, hash: false, sig: false, pin: false };
    const lamps = Object.keys(CHECK).map((k, i) => { const l = w.put(G.lit(new T.SphereGeometry(0.1, 16, 12), 'muted', { idle: 1.4 }), GX, 2.78, 0); l.position.set(GX + 0.2, 2.78, -0.66 + i * 0.44); return [k, l]; }); const gt = ctx.tag('Checks: none', V(GX, 3.25, 0), '');
    w.put(D.box(1.9 * (narrow ? 0.8 : 1), 0.16, 1.2, 0.05, 'alert'), BIN.x, 0.08, BIN.z); ctx.tag('Turned away', V(BIN.x, 0.05, BIN.z + 1), 'alert');
    const parts = PARTS.map(([name, kind, bad, label, why], i) => { const o = kind === 'box' ? (() => { const g = new T.Group(), b = D.box(0.72, 0.6, 0.72, 0.05, 'trust'); b.position.y = 0.3; g.add(b); g.setKey = k => b.setKey(k); return g; })() : D[kind]('trust', kind === 'drive' ? 0.78 : 0.75); o.visible = false; S.add(o); const tag = ctx.tag(name, V(0, 1.25 + (i % 2) * 0.32, 0), ''); tag.show(false); return { name, bad, label, why, o, tag, g: w.glide(o, tag) }; });
    const pop = [0, 1].map(() => w.flash('alert')), okp = G.pulse('ok'); S.add(okp.mesh);
    let busy = false, inn = 0, badIn = 0, caught = 0, now = 'The belt is waiting', tone = '', ran = false;
    function paint() { const n = Object.keys(on).filter(k => on[k]); lamps.forEach(([k, l]) => l.setKey(on[k] ? 'ok' : 'muted')); gt.set(n.length ? `Checks: ${n.length} of 4` : 'Checks: none').cls(n.length ? 'ok' : ''); scan.visible = n.length > 0; }
    function clear() { w.clear(); busy = false; parts.forEach(p => { p.o.visible = false; p.tag.show(false); }); inn = badIn = caught = 0; ran = false; app.look('trust'); now = 'The belt is waiting'; tone = ''; paint(); }
    function run() {
      if (busy) return; clear(); busy = ran = true; let left = parts.length, bi = 0; now = 'Ten parts are on their way'; const done = () => { if (--left) return; busy = false; now = badIn ? `${badIn} bad ${badIn === 1 ? 'part is' : 'parts are'} now inside your app` : 'Only good parts got in'; tone = badIn ? 'alert' : 'ok'; ctx.announce(now); };
      parts.forEach((p, i) => w.later(i * 1.05, () => {
        p.o.setKey('trust'); p.tag.set(p.name).cls('').show(!narrow); p.g.at(V(X0 + 0.4, BY, 0)); p.o.visible = true;
        p.g.go([V(GX - 0.1, BY, 0)], 2.6, () => {
          if (p.bad && on[p.bad]) { caught++; p.o.setKey('alert'); p.tag.set(p.label).cls('alert').show(true); pop[i % 2].at(V(GX, 1.4, 0.4), '', 0.9); now = `Stopped “${p.name}”: ${p.why}`; tone = 'ok'; ctx.announce(now); const slot = bi++; p.g.go([V(GX + 0.1, 1.5, 1.5), V(BIN.x + (slot - 1.5) * 0.42, 0.16, BIN.z)], 4, () => { p.tag.show(false); done(); }); return; }
          p.g.go([V(X1 - 0.1, BY, 0)], 2.6, () => { inn++; p.o.visible = false; p.tag.show(false); if (p.bad) { badIn++; app.look('alert'); app.obj.hit(V(5.4 * sx, 1, 0)); pop[i % 2].at(V(5.3 * sx, 1.2, 0.8), 'Bad part inside', 1.6); now = `“${p.name}” got in: ${p.why}`; tone = 'alert'; } else if (!badIn) okp.fire(app.p, 'ok'); done(); });
        });
      }));
    }
    Object.entries(CHECK).forEach(([k, [label]]) => ui.toggle(label, false, v => { on[k] = v; clear(); })); ui.button('Run the belt', run);
    w.start(() => {
      ctx.readout('c', 'Checks on', Object.keys(on).filter(k => on[k]).map(k => CHECK[k][1]).join(', ') || 'none', Object.values(on).some(Boolean) ? 'ok' : 'threat'); ctx.readout('i', 'Parts in your app', inn); ctx.readout('b', 'Bad parts inside', ran ? badIn : 'run the belt to see', !ran ? '' : badIn ? 'alert' : 'ok'); ctx.readout('x', 'Turned away', `${caught} of 4 bad parts`, caught ? 'ok' : ''); ctx.readout('n', 'Now', now, tone);
    });
    paint();
    ctx.fit(narrow ? 9.2 : 15.8, narrow ? 8.6 : 7.4, V(-0.4 * sx, 1, 0.4), narrow ? V(0.1, 0.8, 1) : V(0.1, 0.55, 1));
  },
  body: `
    <p class="lede">Almost no software is made from scratch. An app is assembled from hundreds of parts that other people wrote: code packages, datasets and, more and more, ready-made AI models. That’s the software ${term('supply-chain', 'supply chain')}, and every part in it is a decision to trust somebody.</p>
    <h2>Four questions at the gate</h2>
    <ul class="points">
      <li><b>Is the name exactly right?</b>Fakes are published under names one letter off, waiting for a typo or for an AI that guesses wrong.</li>
      <li><b>Is it the same file they published?</b>A ${term('checksum', 'checksum')} is a fingerprint (day 9). If it differs, something changed.</li>
      <li><b>Who made it?</b>A ${term('signature', 'signature')} (day 10) shows which publisher vouches for it.</li>
      <li><b>Is it the version I chose?</b>Pinning means updates arrive when you decide, after a look, and not by surprise.</li>
    </ul>
    <h2>Why this matters for security</h2>
    <p>You’re in this chain too, even if you never write code. Browser extensions, phone apps and AI plug-ins are all parts you add to your own setup. Use official stores, check the publisher’s name, and remove what you no longer use.</p>
    <p>Checks don’t tell you that a part is <em>good</em>, only that it’s the one you meant to get. A trusted maker can be broken into as well. That’s one more reason to keep layers (day 16) and few permissions (day 13).</p>
  `,
  deeper: `
    <ul>
      <li><b>Typosquatting and slopsquatting.</b> The first waits for human typos. The second registers package names that AI coding tools have been seen to invent. Confirm that a suggested package exists and is the real one before you install it.</li>
      <li><b>Lockfiles</b> record exact versions and hashes. Install from them in CI (for example <code>npm ci</code>, or <code>pip install --require-hashes</code>).</li>
      <li><b>Model files can run code.</b> Python pickle files may execute code when loaded. Prefer formats such as safetensors, and load models from publishers you can identify.</li>
      <li><b>Data poisoning.</b> A small number of planted examples in a training set can teach a model bad behaviour. Record where data came from, and keep snapshots.</li>
      <li><b>SBOM and SLSA.</b> A software bill of materials lists what’s inside. SLSA describes levels of proof about how something was built.</li>
      <li><b>A cooling-off period helps.</b> Waiting a few days before taking a brand-new release gives others time to notice a bad one. Make an exception for urgent security fixes (day 18).</li>
    </ul>
    <p>Reading: <a href="https://slsa.dev/" rel="noopener">SLSA</a>, <a href="https://genai.owasp.org/llmrisk/llm032025-supply-chain/" rel="noopener">OWASP LLM03: supply chain</a>.</p>
  `,
});

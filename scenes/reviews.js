/* Review days: "which concept is at work?" quizzes.
 * The week's concepts stand as neon pillars. Pick one (buttons below the stage); the right pillar rises and
 * turns green, a wrong pick dims and shows a hint. Each answer links back to its day.
 * Reviews 1–3 use their own week's six concepts. The capstone draws on all 24: each question brings its own six options.
 */
import { CN } from '../js/engine.js';
import * as progress from '../js/progress.js';
import { days } from './catalog.js';

const NAMES = {
  'packets': ['Packets', 1], 'ip-routing': ['IP & routing', 2], 'dns': ['DNS', 3],
  'tcp-ports': ['TCP & ports', 4], 'tls-https': ['TLS / HTTPS', 5], 'firewalls-nat': ['Firewalls & NAT', 6],
  'cia-triad': ['The CIA triad', 8], 'hashing-encryption': ['Hashing vs encryption', 9], 'public-key': ['Public keys & signatures', 10],
  'passwords-mfa': ['Passwords & passkeys', 11], 'authn-authz': ['Who you are vs what you may do', 12], 'least-privilege': ['Least privilege', 13],
  'phishing': ['Phishing', 15], 'defence-in-depth': ['Defence in depth', 16], 'zero-trust': ['Zero trust', 17],
  'updates': ['Updates', 18], 'backups': ['Backups', 19], 'threat-modelling': ['Threat modelling', 20],
  'ai-phishing': ['AI-boosted phishing', 22], 'deepfakes': ['Deepfakes', 23], 'prompt-injection': ['Prompt injection', 24],
  'agent-permissions': ['Agent permissions', 25], 'data-leakage': ['Data leakage', 26], 'supply-chain': ['Supply chain', 27],
};
const short = id => ({ 'authn-authz': 'Who vs what', 'public-key': 'Public keys', 'hashing-encryption': 'Hash vs encrypt', 'passwords-mfa': 'Passwords' })[id] || NAMES[id][0].replace('&', '&amp;');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// options: the six concept ids to choose from. Leave it out to take six from each question's own list (Q.from).
function quiz(reviewId, questions, fixed, { sweep = 'A clean sweep. On to next week.' } = {}) {
  return function mount(ctx) {
    let options = fixed || questions[0].from;
    const { THREE: T, glow: G, V } = ctx, S = ctx.scene, ui = ctx.ui;
    const narrow = ctx.narrow(), n = options.length, cols = narrow ? 2 : 3, rows = Math.ceil(n / cols);
    const DX = narrow ? 2.7 : 3.1, DZ = narrow ? 3 : 2.7, H0 = 0.8, UP = 2.6, DOWN = 0.2;
    S.fog = new T.Fog(0, 14, 34);
    S.add(G.grid(30, 24, 1));

    const geo = new T.BoxGeometry(1.3, 1, 1.3);
    const pillars = options.map((id, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const g = G.wire(geo, 'trust', { fill: 'surface', fillOpacity: 0.92 });
      const x = (c - (cols - 1) / 2) * DX, z = (r - (rows - 1) / 2) * DZ;
      g.position.set(x, 0, z); S.add(g);
      const b = G.bloom('trust', 2.4, 0.18); b.position.set(x, 0.2, z); S.add(b);
      const t = ctx.tag(short(id), V(x, 0, z));
      return { id, g, b, t, h: 0.01, th: H0, x, z };
    });
    ctx.fit(cols * DX + 0.6, rows * DZ * 0.8 + 1.4, V(0, 0.9, 0.5), V(0, 1.1, 1));

    const qEl = ui.add(ui.el('p', 'review-q')); qEl.setAttribute('aria-live', 'polite');
    const choices = ui.add(ui.el('div', 'review-choices')); choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', 'Which concept?');
    const fb = ui.add(ui.el('p', 'feedback')); fb.setAttribute('aria-live', 'polite');
    const next = ui.button('Next question', () => {
      if (finished) start();
      else if (qi + 1 < order.length) ask(qi + 1);
      else end();
    }, { ghost: true });

    let order = [], qi = 0, score = 0, answered = false, finished = false, btns = [];
    function start() {
      order = shuffle(questions); score = 0; finished = false;
      ask(0);
    }
    function ask(i) {
      qi = i; answered = false;
      const Q = order[i];
      if (!fixed) { options = shuffle(Q.from); pillars.forEach((p, k) => { p.id = options[k]; p.t.set(short(p.id)); }); }
      qEl.innerHTML = `<span class="eyebrow">Scenario ${i + 1} of ${order.length}</span>`;
      qEl.appendChild(document.createTextNode(Q.q));
      fb.textContent = ''; next.hidden = true;
      choices.textContent = '';
      btns = options.map(id => {
        const b = ui.el('button', 'chip', NAMES[id][0]); b.type = 'button';
        b.addEventListener('click', () => answer(id)); choices.appendChild(b); return b;
      });
      pillars.forEach(p => { p.th = H0; p.g.setKey('trust'); p.b.setKey('trust'); p.t.cls(''); });
      report();
    }
    function answer(id) {
      if (answered) return;
      answered = true;
      const Q = order[qi], right = id === Q.a;
      if (right) score++;
      btns.forEach((b, i) => { b.disabled = true; if (options[i] === Q.a) b.classList.add('right'); else if (options[i] === id) b.classList.add('wrong'); });
      pillars.forEach(p => {
        if (p.id === Q.a) { p.th = UP; p.g.setKey('ok'); p.b.setKey('ok'); p.t.cls('ok'); }
        else if (p.id === id) { p.th = DOWN; p.g.setKey('alert'); p.b.setKey('alert'); p.t.cls('alert'); }
        else p.th = DOWN;
      });
      fb.innerHTML = `<strong>${right ? 'Right.' : 'Not quite.'}</strong> `;
      fb.appendChild(document.createTextNode(Q.why + ' '));
      const a = document.createElement('a'); a.href = '#' + Q.a; a.textContent = `Revisit day ${NAMES[Q.a][1]}: ${NAMES[Q.a][0]}`;
      fb.appendChild(a);
      next.hidden = false; next.textContent = qi + 1 < order.length ? 'Next question' : 'See my score';
      next.focus();
      report();
    }
    function end() {
      progress.setQuiz(reviewId, score, order.length);
      qEl.innerHTML = `<span class="eyebrow">Done</span>`;
      qEl.appendChild(document.createTextNode(`You matched ${score} of ${order.length} scenarios.`));
      choices.textContent = '';
      fb.textContent = score === order.length ? sweep : 'Each scenario links back to its day if you want another look.';
      finished = true; next.textContent = 'Try again'; next.hidden = false;
      pillars.forEach(p => { p.th = H0; p.g.setKey('trust'); p.b.setKey('trust'); p.t.cls(''); });
      report(true);
    }
    function report(final) {
      ctx.readout('q', 'Scenario', final ? 'finished' : `${qi + 1} of ${order.length}`);
      ctx.readout('s', 'Score', `${score}`, score ? 'ok' : '');
      const best = progress.quiz(reviewId);
      ctx.readout('b', 'Best so far', best ? `${best.best} of ${best.of}` : '(first try)');
    }

    ctx.onFrame(dt => {
      const k = ctx.reduce ? 1 : Math.min(1, dt * 6);
      pillars.forEach(p => {
        p.h += (p.th - p.h) * k;
        p.g.scale.set(1, Math.max(0.01, p.h), 1); p.g.position.y = p.h / 2;
        p.t.pos.set(p.x, 0.05, p.z + 1.05); // label on the floor in front, so a rising pillar never covers it
      });
    });
    start();
  };
}

const week1 = [
  { q: 'A photo arrives on your friend’s phone complete and in the right order, even though one piece took a slower path and arrived last.', a: 'packets',
    why: 'Data is split into numbered packets that can travel separately and be reassembled.' },
  { q: 'A cable between two cities is cut, yet websites still load, just a little more slowly.', a: 'ip-routing',
    why: 'Routers forward packets hop by hop and can send them around a broken link.' },
  { q: 'You type a shop’s name into your browser. Before anything loads, your computer quietly asks which number that name belongs to.', a: 'dns',
    why: 'DNS turns human-friendly names into IP addresses.' },
  { q: 'Before any page data flows, your laptop and a server exchange three short messages: “hello”, “hello back”, “great, let’s talk”.', a: 'tcp-ports',
    why: 'That’s the TCP handshake (SYN, SYN-ACK, ACK) that opens a reliable connection.' },
  { q: 'On café Wi-Fi, someone else on the network can tell you connected to your bank, but can’t read your balance or your password.', a: 'tls-https',
    why: 'HTTPS encrypts what you send; the site’s name is still visible, the contents aren’t.' },
  { q: 'Your TV, laptop and phone all appear online under the same public address, and an unexpected connection attempt from the internet is simply dropped.', a: 'firewalls-nat',
    why: 'NAT lets devices share one address, and the firewall blocks unsolicited inbound traffic by default.' },
];

CN.register({
  id: 'review-1',
  prompt: '<strong>How it works:</strong> read the scenario, then pick the concept at work. The matching pillar rises.',
  mount: quiz('review-1', week1, ['packets', 'ip-routing', 'dns', 'tcp-ports', 'tls-https', 'firewalls-nat']),
  body: `
    <p class="lede">Six everyday moments, six week 1 concepts. Matching a real situation to the idea behind it is the best test of whether the idea has stuck.</p>
    <h2>How the week fits together</h2>
    <p>Opening one web page uses all of them in order: <b>DNS</b> finds the address, <b>routing</b> carries <b>packets</b> there, a <b>TCP handshake</b> opens a connection on the right <b>port</b>, <b>TLS</b> makes it private, and your router’s <b>firewall and NAT</b> sit at the edge of your home, letting the replies back in and keeping strangers out.</p>
  `,
});

const week2 = [
  { q: 'A flood knocks out a clinic’s only server. Nobody has read or changed a single record, but doctors can’t look anything up.', a: 'cia-triad',
    why: 'Confidentiality and integrity held, but availability broke. Different legs need different defences.' },
  { q: 'A shop’s user database is stolen, yet the thieves can’t simply read the passwords. They’d have to guess them one by one.', a: 'hashing-encryption',
    why: 'Passwords should be stored as slow, salted hashes, which can’t be turned back.' },
  { q: 'Your laptop refuses an app because the seal on it doesn’t match the maker it claims to come from.', a: 'public-key',
    why: 'A signature made with the maker’s private key can be checked by anyone with the public key.' },
  { q: 'Someone tricks you onto a perfect copy of your bank’s site, but your phone offers no login at all because the address is different.', a: 'passwords-mfa',
    why: 'Passkeys only answer the real address, so there’s nothing to type into a fake.' },
  { q: 'A student logs in correctly to the school site, changes a number in the address bar, and sees another student’s grades.', a: 'authn-authz',
    why: 'The site knew who they were but never checked what they were allowed to see.' },
  { q: 'An intern’s account is stolen. The thief finds one shared folder and nothing else.', a: 'least-privilege',
    why: 'Few permissions mean a small blast radius.' },
];
CN.register({
  id: 'review-2',
  prompt: '<strong>How it works:</strong> read the scenario, then pick the concept at work. The matching pillar rises.',
  mount: quiz('review-2', week2, week2.map(q => q.a)),
  body: `
    <p class="lede">Week 2 was about the building blocks that everything else stands on. Six short stories, six ideas.</p>
    <h2>How the week fits together</h2>
    <p>The <b>CIA triad</b> says what you’re protecting. <b>Hashing, encryption and signatures</b> are the tools that protect it. <b>Passwords, MFA and passkeys</b> prove who’s asking. <b>Authorization</b> decides what they may do, and <b>least privilege</b> keeps that answer as small as it can be.</p>
  `,
});

const week3 = [
  { q: 'A text says your parcel is stuck, and you have two hours to pay a small fee through a link that isn’t quite the courier’s address.', a: 'phishing',
    why: 'Pressure plus a mismatch is the pattern. Check in the courier’s own app instead.' },
  { q: 'A bad attachment slips past the mail filter, but the computer blocks it because the flaw it needs was already fixed, and an alert is raised.', a: 'defence-in-depth',
    why: 'One layer missed it and the next ones didn’t. Layers with different holes cover each other.' },
  { q: 'You’re on the office network with the right password, and payroll still wants to check your laptop before it opens.', a: 'zero-trust',
    why: 'Being inside earns no trust. Identity, device and context are checked for each request.' },
  { q: 'A flaw in a popular browser makes the news on Monday. By Tuesday morning your phone has fixed itself.', a: 'updates',
    why: 'Automatic updates shrink the exposure window from months to hours.' },
  { q: 'A family’s photos are locked by malicious software. They wipe the laptop, plug in a drive from the cupboard, and carry on.', a: 'backups',
    why: 'A copy that was out of reach couldn’t be locked, and it had been tested.' },
  { q: 'Before a long trip, a photographer lists what they can’t afford to lose, who might take it, and the three things they’ll do about it.', a: 'threat-modelling',
    why: 'What, from whom, how bad, and what you’ll do: that’s a threat model.' },
];
CN.register({
  id: 'review-3',
  prompt: '<strong>How it works:</strong> read the scenario, then pick the concept at work. The matching pillar rises.',
  mount: quiz('review-3', week3, week3.map(q => q.a)),
  body: `
    <p class="lede">Week 3 moved from tools to habits: what people and organisations do every day so that a bad moment stays small.</p>
    <h2>How the week fits together</h2>
    <p><b>Threat modelling</b> tells you where to spend effort. <b>Phishing</b> awareness and <b>updates</b> close the two most common ways in. <b>Zero trust</b> and <b>defence in depth</b> stop one success becoming many. And when all of that fails, a tested <b>backup</b> lets you start again.</p>
  `,
});

// ten scenarios across all four weeks; each brings its own six options so close neighbours can be told apart
const capstone = [
  { q: 'A video call loads smoothly for you and stutters for your friend, whose data is arriving late and out of order.', a: 'packets', from: ['packets', 'dns', 'tls-https', 'updates', 'zero-trust', 'cia-triad'],
    why: 'Calls are streams of small packets. When they’re late or lost, you hear and see the gaps.' },
  { q: 'Every website seems down, but typing a site’s number instead of its name still works.', a: 'dns', from: ['dns', 'packets', 'firewalls-nat', 'tcp-ports', 'backups', 'authn-authz'],
    why: 'The names can’t be looked up. The network itself is fine.' },
  { q: 'A shop’s site shows a padlock and a valid certificate, and it’s still run by criminals.', a: 'tls-https', from: ['tls-https', 'public-key', 'supply-chain', 'cia-triad', 'ip-routing', 'prompt-injection'],
    why: 'HTTPS makes the connection private. It says nothing about whether the site is honest.' },
  { q: 'A site you used years ago is breached. The same email and password then open your account on three other sites.', a: 'passwords-mfa', from: ['passwords-mfa', 'least-privilege', 'hashing-encryption', 'data-leakage', 'phishing', 'updates'],
    why: 'Reused passwords turn one leak into many. A different one for each site, or a passkey, stops that.' },
  { q: 'A company’s cleaning contractor has an account that can also read the salary files. Nobody noticed until it was stolen.', a: 'least-privilege', from: ['least-privilege', 'defence-in-depth', 'phishing', 'backups', 'public-key', 'deepfakes'],
    why: 'The account held keys the job never needed, so the theft cost far more than it should have.' },
  { q: 'Ransomware hits a design studio. The backup drive was always plugged in, so it was locked too.', a: 'backups', from: ['backups', 'updates', 'zero-trust', 'hashing-encryption', 'threat-modelling', 'agent-permissions'],
    why: 'At least one copy has to be out of reach, and tested.' },
  { q: 'You get a warm, flawless email from “your landlord” with new bank details. You phone the number in your contacts, and it wasn’t them.', a: 'ai-phishing', from: ['ai-phishing', 'deepfakes', 'data-leakage', 'tls-https', 'authn-authz', 'prompt-injection'],
    why: 'Good writing proves nothing now. Checking on a second channel does.' },
  { q: 'Your grandson calls in tears asking for money. You ask for the family word, and he hangs up.', a: 'deepfakes', from: ['deepfakes', 'ai-phishing', 'passwords-mfa', 'agent-permissions', 'zero-trust', 'cia-triad'],
    why: 'A cloned voice sounds right but doesn’t know the code word.' },
  { q: 'You ask an assistant to summarise a web page. It replies that it’s about to forward your inbox to an address you’ve never seen.', a: 'prompt-injection', from: ['prompt-injection', 'data-leakage', 'supply-chain', 'ai-phishing', 'dns', 'authn-authz'],
    why: 'Text on the page was treated as an order. Being asked first gives you the chance to say no.' },
  { q: 'An AI coding tool suggests installing a package. Its name is one letter away from the well-known one.', a: 'supply-chain', from: ['supply-chain', 'prompt-injection', 'agent-permissions', 'updates', 'tcp-ports', 'phishing'],
    why: 'Every part you add is a decision to trust someone. Check the name, the maker and the version.' },
];
const habits = days.filter(d => d[5]);
CN.register({
  id: 'review-4',
  prompt: '<strong>How it works:</strong> ten scenarios from all four weeks. The six choices change each time, and some are close neighbours, so read carefully.',
  mount: quiz('review-4', capstone, null, { sweep: 'Ten out of ten. You can explain how this all works, and that’s rarer than you think.' }),
  body: `
    <p class="lede">Twenty-eight days ago a message split into packets. Since then you’ve followed it through routers, locks, keys and AI assistants. This last review mixes everything together, the way real life does.</p>
    <h2>Five things to keep</h2>
    <ul class="points">
      <li><b>Slow down when someone rushes you</b>Pressure is the one thing nearly every scam has in common.</li>
      <li><b>Check on a second channel</b>Use a number or an app that you already had. It works on perfect emails and perfect voices.</li>
      <li><b>Fewer keys, for people and for AI</b>Whatever can’t reach something can’t damage it.</li>
      <li><b>Let machines do the boring parts</b>Automatic updates, a password manager and scheduled backups never get tired.</li>
      <li><b>Expect one layer to fail</b>Then make sure there’s another behind it, and a tested backup behind that.</li>
    </ul>
    <h2 id="checklist-h">Your 24-habit checklist</h2>
    <p>One small action from each day. You don’t need all of them. Start with the three that would hurt most to be without.</p>
    <p><button type="button" class="btn" data-print>Print the checklist</button></p>
    <ol class="habit-list" aria-labelledby="checklist-h">${habits.map(d => `<li><span class="box" aria-hidden="true"></span><span><b>${d[3].replace('&', '&amp;')}</b> ${d[5]} <a href="#${d[0]}">Day ${d[1]}</a></span></li>`).join('')}</ol>
  `,
});
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });

// Ties it together: the loop, touch, sheets, senses and gadgets.
{
  const L = Life, $ = id => document.getElementById(id);
  const KEY = 'pocketpet.v1';
  const esc = v => String(v).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = $('stage'), c = cv.getContext('2d');
  let W = 0, H = 0, S = null, game = null, act = null, mode = null, sheet = null;
  let lastTouch = Date.now(), lastLive = Date.now(), wantAt = 0, saveAt = 0, lastMood = '';
  let look = { x: 0, y: 0 }, aim = { x: 0, y: 0, until: 0 }, blinkAt = 2, blink = 0, dim = 0;
  let home = 0, homeAim = 0, roamAt = 8, wag = 0, foam = 0, wobble = 0, strokes = 0, bits = [], microX = 0, microAt = 0;
  const held = new Set();

  // ---------- saving ----------
  function load() {
    const hot = window.claude?.hot?.data?.save;
    if (hot) return L.revive(hot);
    try { return L.revive(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }

  // ---------- small helpers ----------
  let bubbleTimer;
  function say(text, ms = 2200) {
    $('bubble').textContent = text; $('bubble').hidden = false;
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => $('bubble').hidden = true, ms);
  }
  const notes = [];
  function toast(text) { notes.push(text); if (notes.length === 1) nextToast(); }
  function nextToast() {
    if (!notes.length) { $('toast').hidden = true; return; }
    $('toast').textContent = notes[0]; $('toast').hidden = false;
    setTimeout(() => { notes.shift(); nextToast(); }, 2600);
  }
  const LEN = { eat: 1.5, love: 1.8, yuck: 1.6, spin: 1.2, jump: 1.3, wave: 1.8, dance: 3.2, sing: 2, dead: 2.6, dizzy: 2.4, gasp: 1.1, confused: 1.4, hop: .7, happy: 1.4, tickle: 1.2, evolve: 3 };
  function perform(name, extra = {}) { act = { name, t: 0, len: LEN[name] || 1.2, ...extra }; }
  function burst(kind, n = 8) {
    const p = petBox();
    for (let i = 0; i < n; i++) bits.push({ kind, x: p.x + (Math.random() - .5) * p.r, y: p.y - p.r * 1.2, vx: (Math.random() - .5) * 160, vy: -90 - Math.random() * 150, life: 1.3, s: 7 + Math.random() * 9 });
  }
  function after() {            // call when something about the pet changed
    while (S.news?.length) toast(S.news.shift());
    if (S.evolved) { S.evolved = false; perform('evolve'); burst('star', 26); Senses.play('fanfare'); toast(S.stage === 3 ? `${S.name} is now a ${L.FORMS[S.form]}!` : `${S.name} is growing up!`); }
    hud(); save();
  }
  function touch() {
    lastTouch = Date.now();
    document.body.classList.remove('desk');
    Senses.wake();
  }

  // ---------- things you can do ----------
  function doFeed(id) {
    const r = L.feed(S, id);
    say(r.say);
    if (r.ok) { perform(r.why, { food: id }); Senses.play(r.why === 'yuck' ? 'no' : 'eat'); if (r.why === 'love') { burst('heart'); body('wag:5'); } }
    else Senses.play('no');
    after();
  }
  function doTrick(id) {
    const r = L.trick(S, id);
    say(r.say);
    if (r.ok) { perform(id); Senses.play(id === 'sing' ? 'sing' : 'happy'); burst('star', 5); body('wag:3'); } else if (r.why) { perform('confused'); Senses.play('chirp'); } else Senses.play('no');
    after();
  }
  function stroke(n, where) {
    L.pet(S, n); strokes += n; wag = 1.5;
    if (strokes > 2.5) {
      strokes = 0; burst('heart', 3); Senses.play('purr');
      if (!S.asleep) { perform(where === 'belly' ? 'tickle' : 'love'); if (Math.random() < .4) say(L.pick(where === 'belly' ? ['Hee hee!', 'That tickles!', 'Stop it! …more?'] : ['Mmm', 'Right there', 'I like you', 'Purrrr'])); }
      body('wag:3'); after();
    }
  }
  function poke() {
    if (S.asleep) return say('Zzz…');
    perform('hop'); Senses.play('chirp'); L.pet(S, .3);
    if (Math.random() < .35) say(L.pick(['Hi!', 'Boop!', 'Hey!', 'What’s that?', `I’m ${S.name}!`]));
  }
  function fright(who) {
    if (S.asleep) { L.wake(S); say('Huh? What?'); } else if (S.trait === 'brave') return say('Was that you?');
    else if (who === 'shake') { perform('dizzy'); say('Whoa, dizzy…'); Senses.play('sad'); return; }
    else say('Eek!');
    perform('gasp'); Senses.play('gasp');
  }
  function ball() {
    if (S.asleep) return say('Zzz…');
    S.fun = L.clamp(S.fun + 5); S.energy = L.clamp(S.energy - 1); S.care.sporty += 1;
    perform('jump', { ball: true }); Senses.play('pop'); say(L.pick(['Got it!', 'Again!', 'Mine!'])); after();
  }
  function bed() {
    if (S.asleep) L.wake(S); else S.asleep = true;
    mode = null; foam = 0; act = null;
    say(S.asleep ? 'Night night…' : 'Good morning!'); Senses.play(S.asleep ? 'snore' : 'happy'); after();
  }
  function washing(on) {
    mode = on ? 'wash' : null; foam = 0;
    $('hint').textContent = on ? 'Scrub with your finger' : ''; $('hint').hidden = !on;
    $('b-wash').setAttribute('aria-pressed', on);
  }

  // ---------- gadgets ----------
  const links = { body: makeLink('body', heard, linkState), pocket: makeLink('pocket', heard, linkState) };
  const body = text => links.body.send(text);
  function linkState(kind, state) {
    if (sheet === 'gadgets') show('gadgets');
    if (state !== 'on' || !S) return;
    lastMood = '';
    if (kind === 'pocket') setTimeout(() => links.pocket.send('sync'), 900);
    else { say('I can feel my tail!'); perform('happy'); setTimeout(() => body('wag:4'), 600); }
  }
  function heard(kind, line) {
    if (sheet === 'gadgets' && !line.startsWith('X:')) show('gadgets');
    if (!S) return;
    if (!S.stage) { if (/^(T:|[ABLK]$)/.test(line)) { touch(); warmEgg(6); } return; }   // steps wait on the micro:bit until it hatches
    if (kind === 'body') {
      const [k, pad] = line.split(':');
      if (k === 'T') {
        touch(); held.add(pad);
        if (pad === 'paw' && !S.asleep) { perform('wave'); say('High five!'); Senses.play('happy'); L.pet(S, 1); after(); } else stroke(.8, pad);
      }
      if (k === 'R') held.delete(pad);
      return;
    }
    if (line.startsWith('X:')) { microX = L.clamp(parseInt(line.slice(2), 10) / 500 || 0, -1, 1); microAt = Date.now(); return; }
    if (line.startsWith('S:')) {
      const w = L.walked(S, parseInt(line.slice(2), 10) || 0);
      if (!w) return;
      links.pocket.send('ack:' + w.steps);
      if (w.steps >= 100) { say('You’re back! What a walk!', 3500); perform('dance'); burst('heart', 10); Senses.play('happy'); body('wag:8'); toast(`${w.steps.toLocaleString('en')} steps, ${w.coins} coins`); }
      if (w.found) toast(`You found ${w.found}`);
      return after();
    }
    touch();
    if (line === 'A') doFeed('apple');
    if (line === 'B') ball();
    if (line === 'L') stroke(1.4, 'head');
    if (line === 'K') fright('shake');
    if (line === 'N') fright('noise');
  }
  setInterval(() => links.pocket.send('sync'), 20000);

  // ---------- the egg ----------
  function warmEgg(n) {
    wobble = 1; Senses.play('pop');
    if (L.warm(S, n)) { perform('evolve'); burst('star', 24); Senses.play('fanfare'); say(`Hello! I’m ${S.name}!`, 4000); L.visit(S); document.body.classList.remove('egg'); }
    after();
  }

  // ---------- touch on the stage ----------
  const petBox = () => { const u = Math.min(W, H * .62); return { x: W / 2 + home * u * .2, y: H * .745, r: u * .265, u }; };
  const messAt = i => { const p = petBox(); return { x: W / 2 + [-.4, .4, -.22][i] * p.u, y: H * [.775, .785, .81][i], s: p.u * .1 }; };
  let down = null;
  cv.addEventListener('pointerdown', e => {
    touch();
    const x = e.offsetX, y = e.offsetY;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    down = { x, y, moved: 0 };
    if (game) return game.tap(x, y, W, H);
    if (!S) return;
    if (!S.stage) return warmEgg(9);
    for (let i = 0; i < S.mess; i++) { const m = messAt(i); if (Math.hypot(x - m.x, y - m.y) < Math.max(34, m.s)) { L.tidy(S); Senses.play('coin'); say('Thank you!'); down = null; return after(); } }
  });
  cv.addEventListener('pointermove', e => {
    const x = e.offsetX, y = e.offsetY, p = petBox();
    aim = { x: (x - p.x) / (p.r * 1.6), y: (y - (p.y - p.r * 1.2)) / (p.r * 1.6), until: performance.now() + 1500 };
    if (!down) return;
    const d = Math.hypot(x - down.x, y - down.y); down.x = x; down.y = y; down.moved += d;
    if (game) return game.drag(x, W);
    if (!S?.stage || Math.abs(x - p.x) > p.r * 1.1 || y > p.y + 10 || y < p.y - p.r * 2.2) return;
    if (mode === 'wash') {
      foam = Math.min(1, foam + d / 1500);
      if (Math.random() < d / 90) { bits.push({ kind: 'bubble', x, y, vx: (Math.random() - .5) * 60, vy: -50, life: 1.4, s: 6 + Math.random() * 9 }); Senses.play('splash'); }
      if (L.wash(S, d / 45)) { say('So fresh!'); burst('bubble', 16); washing(false); perform('happy'); Senses.play('happy'); after(); }
    } else stroke(d / 160, y > p.y - p.r * .8 ? 'belly' : 'head');
  });
  const lift = () => {
    if (down && down.moved < 12 && S?.stage && !game) {
      const p = petBox();
      if (mode === 'wash') say('Rub me with bubbles!');
      else if (Math.abs(down.x - p.x) < p.r && down.y < p.y && down.y > p.y - p.r * 2.1) poke();
    }
    down = null;
  };
  cv.addEventListener('pointerup', lift);
  cv.addEventListener('pointercancel', () => down = null);

  // ---------- pose: what the face and body do right now ----------
  function pose(m, t) {
    const p = { eyes: 'open', mouth: 'smile', sx: 1, sy: 1 + Math.sin(t * 2.4) * .012, wag: m === 'happy' ? .5 : 0, blink };
    if (m === 'sleep') Object.assign(p, { eyes: 'closed', mouth: Math.sin(t * 1.3) > 0 ? 'o' : 'flat', sy: .94 + Math.sin(t * 1.3) * .025, sx: 1.04, ears: .25 });
    if (m === 'sick') Object.assign(p, { eyes: 'half', mouth: 'wobble', brow: -.6, ears: .4 });
    if (m === 'hungry') Object.assign(p, { mouth: Math.sin(t * 2) > .3 ? 'open' : 'frown', brow: -.5 });
    if (m === 'tired') Object.assign(p, { eyes: 'half', mouth: Math.sin(t * .7) > .85 ? 'open' : 'flat', ears: .2 });
    if (m === 'dirty') Object.assign(p, { mouth: 'wobble', eyes: 'half' });
    if (m === 'bored') Object.assign(p, { mouth: 'flat', eyes: 'half' });
    if (m === 'sad') Object.assign(p, { mouth: 'frown', brow: -.7, ears: .4 });
    if (S.focus && m !== 'sleep') Object.assign(p, { eyes: 'half', mouth: 'flat', book: true });
    if (mode === 'wash') Object.assign(p, { eyes: 'happy', mouth: 'open' });
    if (wag > 0) p.wag = 1;
    if (act) {
      const k = act.t / act.len, a = Math.abs, s = Math.sin;
      switch (act.name) {
        case 'eat': Object.assign(p, { mouth: 'chew', eyes: k > .75 ? 'happy' : 'open' }); break;
        case 'love': Object.assign(p, { eyes: act.food ? 'heart' : 'happy', mouth: act.food ? 'chew' : 'smile', wag: 1, rot: s(t * 5) * .05 }); break;
        case 'tickle': Object.assign(p, { eyes: 'happy', mouth: 'open', rot: s(t * 28) * .05, arm: .4, arm2: .4 }); break;
        case 'yuck': Object.assign(p, { eyes: 'closed', mouth: 'wobble', brow: .7, rot: s(t * 16) * .06 }); break;
        case 'spin': Object.assign(p, { sx: Math.cos(k * Math.PI * 6), eyes: 'happy', mouth: 'open' }); if (a(p.sx) < .08) p.sx = .08; break;
        case 'jump': { const j = a(s(k * Math.PI * 2)); Object.assign(p, { lift: j * .9, sy: .92 + j * .14, sx: 1.05 - j * .1, eyes: 'happy', mouth: 'open', arm: j, arm2: j }); break; }
        case 'hop': { const j = s(k * Math.PI); Object.assign(p, { lift: j * .28, sy: .95 + j * .1, eyes: 'wide', mouth: 'o' }); break; }
        case 'wave': Object.assign(p, { arm: .85 + s(t * 14) * .15, eyes: 'happy', mouth: 'open', rot: -.05 }); break;
        case 'dance': Object.assign(p, { rot: s(t * 8) * .2, lift: a(s(t * 8)) * .18, arm: a(s(t * 8)), arm2: a(Math.cos(t * 8)), eyes: 'happy', mouth: 'open', wag: 1 }); break;
        case 'sing': Object.assign(p, { talk: a(s(t * 12)), eyes: 'closed', rot: s(t * 4) * .08 }); break;
        case 'dead': Object.assign(p, { rot: Math.min(1, k * 6) * 1.45 * (k > .9 ? (1 - k) * 10 : 1), eyes: 'closed', mouth: k > .6 ? 'smile' : 'flat' }); break;
        case 'dizzy': Object.assign(p, { eyes: 'dizzy', mouth: 'wobble', rot: s(t * 6) * .13 }); break;
        case 'gasp': Object.assign(p, { eyes: 'wide', mouth: 'o', lift: k < .3 ? s(k / .3 * Math.PI) * .3 : 0, arm: .7, arm2: .7, sy: 1.05 }); break;
        case 'confused': Object.assign(p, { rot: .16, eyes: 'wide', mouth: 'flat', brow: -.3 }); break;
        case 'happy': Object.assign(p, { eyes: 'happy', mouth: 'open', lift: a(s(k * Math.PI * 2)) * .2, wag: 1 }); break;
        case 'evolve': Object.assign(p, { eyes: 'happy', mouth: 'open', arm: 1, arm2: 1, sx: 1 + s(t * 14) * .06 * (1 - k), sy: 1 - s(t * 14) * .06 * (1 - k) }); break;
      }
    }
    if (Senses.speaking) Object.assign(p, { talk: Senses.talk, eyes: 'open' });
    return p;
  }

  // ---------- the loop ----------
  let prev = performance.now();
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ms - prev) / 1000), t = ms / 1000; prev = ms;
    if (!S || !W) return;
    const m = L.mood(S), now = new Date(), hour = now.getHours() + now.getMinutes() / 60;
    dim += ((S.asleep && !game ? 1 : 0) - dim) * dt * 3;
    c.save();
    Draw.room(c, W, H, S.room, hour, calm.matches ? 0 : t, dim);
    if (game) { game.frame(c, W, H, dt, t); c.restore(); return; }

    const p = petBox();
    if (!S.stage) { wobble = Math.max(0, wobble - dt * 1.5); Draw.egg(c, p.x, p.y, p.r * 1.15, S, t, wobble); particles(dt); c.restore(); placeBubble(p.x, p.y - p.r * 2.25); return; }

    for (let i = 0; i < S.mess; i++) { const q = messAt(i); Draw.mess(c, q.x, q.y, q.s); }
    if (act) { act.t += dt; if (act.t >= act.len) act = null; }
    wag = Math.max(0, wag - dt);
    blinkAt -= dt; blink = blinkAt < 0 ? Math.sin(Math.min(1, -blinkAt / .16) * Math.PI) : 0; if (blinkAt < -.16) blinkAt = 1.5 + Math.random() * 4;
    roamAt -= dt;
    if (roamAt < 0) {
      roamAt = 6 + Math.random() * 10;
      if (!S.asleep && !down && !S.focus) { homeAim = Math.random() * 2 - 1; if (Math.random() < .3 && !act) { perform(L.pick(['hop', 'happy', 'confused'])); if (Math.random() < .5) Senses.play('chirp'); } }
      aim = { x: Math.random() * 2 - 1, y: Math.random() - .5, until: performance.now() + 2000 };
    }
    const step = homeAim - home; home += Math.sign(step) * Math.min(Math.abs(step), dt * .35);
    if (held.size) stroke(dt * 1.2, [...held][0]);

    const g = Senses.gaze, want = g && ms - g.at < 2500 ? g : aim.until > ms ? aim : { x: Senses.tilt * .8, y: 0 };
    for (const k of ['x', 'y']) look[k] += (L.clamp(want[k], -1, 1) - look[k]) * dt * 7;

    const q = pose(m, t), walking = Math.abs(step) > .03 && !act;
    if (walking) { q.lift = Math.abs(Math.sin(t * 9)) * .07; q.rot = Math.sin(t * 9) * .05; }
    Draw.pet(c, { ...q, x: p.x, y: p.y, r: p.r, s: S, t, look: S.asleep ? { x: 0, y: .4 } : look, lift: (q.lift || 0) * p.r, shadow: 1 - (q.lift || 0) * .3, sick: m === 'sick', foam });
    if (S.clean < 45 && mode !== 'wash') for (let i = 0; i < 4; i++) Draw.ell(c, p.x + [-.4, .35, .1, -.15][i] * p.r, p.y - [.5, .8, .3, 1.5][i] * p.r, p.r * .07, p.r * .05, 'rgba(90,60,30,.55)');
    if (act?.food) { const k = act.t / act.len, z = p.r * .75 * (1 - k); c.save(); c.translate(p.x, p.y - p.r * [0, .55, .68, .8][S.stage]); Draw.FOOD[act.food](c, z); c.restore(); }
    if (act?.ball) { const k = act.t / act.len; Draw.ell(c, p.x + p.r * (2 - k * 2), p.y - p.r * 1.6 - Math.sin(k * Math.PI) * p.r, p.r * .17, p.r * .17, '#ff4f64'); }
    if (q.book) { Draw.shape(c, '#e8345e', [[p.x - p.r * .45, p.y - p.r * .55], [p.x, p.y - p.r * .45], [p.x + p.r * .45, p.y - p.r * .55], [p.x + p.r * .45, p.y - p.r * .05], [p.x, p.y + p.r * .05], [p.x - p.r * .45, p.y - p.r * .05]]); Draw.line(c, [[p.x, p.y - p.r * .45], [p.x, p.y + p.r * .05]], 3, '#a81840'); }
    if (S.asleep) { c.fillStyle = '#fff'; c.font = `800 ${p.r * .26}px "Baloo 2", ui-rounded, sans-serif`; for (let i = 0; i < 3; i++) { const k = (t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillText('z', p.x + p.r * (.55 + k * .5), p.y - p.r * (1.5 + k * .9)); } c.globalAlpha = 1; }
    particles(dt);
    c.restore();
    placeBubble(p.x, p.y - p.r * 2.55 * [1, .74, .9, 1.1][S.stage]);
  }
  function placeBubble(x, y) {
    $('bubble').style.transform = `translate(${Math.round(L.clamp(x, 120, W - 120))}px, ${Math.round(Math.max(H * .15, y))}px) translate(-50%, -100%)`;
  }
  function particles(dt) {
    bits = bits.filter(b => (b.life -= dt) > 0);
    for (const b of bits) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.kind === 'star' ? 260 : -20) * dt;
      c.globalAlpha = Math.min(1, b.life * 1.6);
      if (b.kind === 'heart') Draw.heart(c, b.x, b.y, b.s, '#ff4f74');
      else if (b.kind === 'star') Draw.star(c, b.x, b.y, b.s, '#ffd84a', b.life * 4);
      else { Draw.ell(c, b.x, b.y, b.s, b.s, 'rgba(255,255,255,.6)'); Draw.ell(c, b.x - b.s * .3, b.y - b.s * .3, b.s * .25, b.s * .25, '#fff'); }
    }
    c.globalAlpha = 1;
  }

  // ---------- once a second ----------
  const WANT = { hungry: ['My tummy is rumbling', 'Snack time?', 'So hungry…'], bored: ['Play with me?', 'I’m bored', 'Game? Game?'], tired: ['*yawn*', 'So sleepy…'], dirty: ['I smell funny', 'Bath time?'], sick: ['I feel poorly…', 'Medicine?'], sad: ['Cuddle?', 'I missed you'], happy: ['La la la', 'Best day!', 'Hee hee'], calm: ['Hmm hm hm', 'What shall we do?'] };
  function tick() {
    if (!S) return;
    const now = Date.now(), idle = now - lastTouch, wasAsleep = S.asleep;
    if (S.stage && !game) L.live(S, now - lastLive, now, idle > 10 * 60e3 || now - lastLive > 10 * 60e3);
    lastLive = now; S.seen = now;
    if (!S.stage) return;
    if (!S.asleep && S.energy < 6 && !game) { S.asleep = true; say('Can’t… stay… awake…'); }
    if (S.woke || (wasAsleep && !S.asleep && idle > 60e3)) { S.woke = false; say('Good morning!'); perform('happy'); }
    if (S.focus && now >= S.focus.end) { const mins = S.focus.mins; S.focus = null; const got = L.focused(S, mins); say('We did it!', 4000); perform('dance'); Senses.play('fanfare'); burst('star', 16); toast(`Focus done: ${got} coins`); after(); }
    const m = L.mood(S);
    if (m !== lastMood) { lastMood = m; body('mood:' + ({ happy: 'happy', sleep: 'sleep', sick: 'sick', sad: 'sad', bored: 'sad' }[m] || 'calm')); links.pocket.send('m:' + ({ sleep: 'sleep', sick: 'sick', hungry: 'hungry', sad: 'sad', bored: 'sad' }[m] || 'happy')); }
    if (now > wantAt && !game && !sheet) { wantAt = now + 22000 + Math.random() * 25000; if (WANT[m] && !S.focus && idle > 6000) { say(L.pick(WANT[m]), 3000); if (idle < 15 * 60e3) Senses.play(m === 'happy' || m === 'calm' ? 'chirp' : 'sad'); if (m === 'happy') body('wag:2'); } }
    if (idle > 30000 && !sheet && !game) document.body.classList.add('desk');
    if (now > saveAt) { saveAt = now + 5000; save(); }
    if (S.news?.length || S.evolved) after(); else hud();
  }

  // ---------- heads-up display ----------
  const NEEDS = [['food', 'Food', 'i-food'], ['fun', 'Fun', 'i-play'], ['energy', 'Energy', 'i-bed'], ['clean', 'Clean', 'i-wash'], ['love', 'Love', 'i-heart']];
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  $('needs').innerHTML = NEEDS.map(([k, n, i]) => `<li id="n-${k}" role="img" aria-label="${n}">${icon(i)}</li>`).join('');
  function hud() {
    $('name').textContent = S.name;
    $('level').textContent = !S.stage ? 'An egg' : S.asleep ? (S.energy < 100 ? `Rested in ${L.restLeft(S)} min` : 'Fast asleep') : `Friendship ${L.level(S)}`;
    $('coins').textContent = S.coins;
    for (const [k, n] of NEEDS) { const el = $('n-' + k), v = Math.round(S[k]); el.style.setProperty('--v', v + '%'); el.classList.toggle('low', v < 25); el.setAttribute('aria-label', `${n} ${v} out of 100`); }
    const d = new Date();
    $('clock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const f = $('focus'); f.hidden = !S.focus;
    if (S.focus) { const s = Math.max(0, Math.ceil((S.focus.end - Date.now()) / 1000)); f.textContent = `Focusing ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. Stop`; }
    $('b-bed').querySelector('span').textContent = S.asleep ? 'Wake' : 'Sleep';
  }

  // ---------- sheets ----------
  const pic = (kind, id) => `<canvas data-pic="${kind}:${id}"></canvas>`;
  const card = (cmd, art, title, sub, cls = '') => `<button class="card ${cls}" data-do="${cmd}">${art}<b>${title}</b><small>${sub}</small></button>`;
  const row = (cmd, title, sub, label, on) => `<div class="row"><div><b>${title}</b><small>${sub}</small></div><button class="pill ${on ? 'on' : ''}" data-do="${cmd}">${label}</button></div>`;
  const price = (own, n) => own ? 'Owned' : `${n} coins`;
  const HEARD = { A: 'button A', B: 'button B', L: 'the logo', K: 'a shake', N: 'a loud noise' };
  const lastHeard = k => links[k].state !== 'on' ? '' : ' <b>' + (!links[k].last ? 'Nothing heard yet.' : 'Last heard: ' + esc(HEARD[links[k].last] || links[k].last.replace(/^S:(\d+)$/, '$1 steps waiting').replace(/^[TR]:/, '')) + ', ' + new Date(links[k].lastAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })) + '</b>';
  const LINKTEXT = { off: 'Connect', joining: 'Joining…', on: 'Connected', away: 'Out of range' };
  let resetArmed = false;
  const SHEETS = {
    feed: () => ['Pantry', `<div class="grid">${Object.entries(L.FOODS).map(([id, f]) => card('feed ' + id, pic('food', id), f.name, S.tasted[id] ? (id === S.loves ? 'Favourite' : id === S.hates ? 'Yuck' : f.price ? f.price + ' coins' : 'Free') : f.price ? f.price + ' coins' : 'Free')).join('')}</div>
      <div class="rows">${row('medicine', 'Medicine', S.health < 70 ? `Health is ${Math.round(S.health)}. This will help.` : 'Healthy. None needed.', 'Give')}</div>`],
    play: () => ['Play', `<div class="rows">${row('game catch', 'Star catch', `Slide or tilt to catch stars, dodge storms. Best ${S.best.catch}`, 'Play')}${row('game copy', 'Copycat', `Repeat the tune. Best round ${S.best.copy}`, 'Play')}${row('game cups', 'Hide and seek', `Follow the cup. Best ${S.best.cups}`, 'Play')}${row('ball', 'Throw a ball', 'A quick bit of fun', 'Throw')}</div>
      <h3>Tricks</h3><div class="grid">${Object.entries(L.TRICKS).map(([id, k]) => { const v = Math.round(S.tricks[id] || 0); return `<button class="card trick" data-do="trick ${id}" ${S.stage < k.stage ? 'disabled' : ''}><b>${k.name}</b><small>${S.stage < k.stage ? 'When older' : v >= 100 ? 'Mastered' : v ? v + '% learned' : 'Teach'}</small><i style="--v:${v}%"></i></button>`; }).join('')}</div>
      <h3>Focus together</h3><p>${esc(S.name)} reads quietly beside you while you work.</p><div class="pills">${[15, 25, 50].map(n => `<button class="pill" data-do="focus ${n}">${n} min</button>`).join('')}</div>`],
    more: () => ['More', `<div class="grid menu">${[['me', 'i-heart', 'About'], ['shop', 'i-bag', 'Shop'], ['album', 'i-star', 'Album'], ['gadgets', 'i-link', 'Gadgets'], ['senses', 'i-eye', 'Senses'], ['save', 'i-gear', 'Settings']].map(([k, i, n]) => `<button class="card" data-do="open ${k}">${icon(i)}<b>${n}</b></button>`).join('')}</div>`],
    me: () => [esc(S.name), `<p>${L.TRAITS[S.trait]}</p><dl>${[['Life stage', ['Egg', 'Baby', 'Youngster', `Adult ${L.FORMS[S.form] || ''}`][S.stage]], ['Age', (d => d + (d === 1 ? ' day' : ' days'))(Math.floor((Date.now() - S.born) / 864e5))], ['Health', Math.round(S.health) + ' of 100'], ['Friendship', 'Level ' + L.level(S)], ['Steps together', S.steps.toLocaleString('en')], ['Visit streak', S.visit.streak + (S.visit.streak === 1 ? ' day' : ' days')], ['Favourite food', S.tasted[S.loves] ? L.FOODS[S.loves].name : 'Not found yet']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      ${S.stage < 3 ? `<h3>Growing towards</h3>${Object.entries(L.FORMS).map(([k, n]) => { const sum = Object.values(S.care).reduce((a, b) => a + b, 0) || 1; return `<div class="bar"><span>${n}</span><i style="--v:${Math.round(S.care[k] / sum * 100)}%"></i></div>`; }).join('')}<p>Walks and catching make a Dasher. Tricks, puzzles and focus make a Thinker. Cuddles make a Snuggler.</p>` : ''}`],
    shop: () => ['Shop', `<h3>Hats</h3><div class="grid">${Object.entries(L.HATS).map(([id, h]) => card('hat ' + id, id === 'none' ? '' : pic('hat', id), h.name, S.hat === id ? 'Wearing' : price(S.hats.includes(id), h.price), S.hat === id ? 'on' : '')).join('')}</div><h3>Rooms</h3><div class="grid two">${Object.entries(L.ROOMS).map(([id, h]) => card('room ' + id, pic('room', id), h.name, S.room === id ? 'Here now' : price(S.rooms.includes(id), h.price), S.room === id ? 'on' : '')).join('')}</div>`],
    album: () => ['Album', `<h3>Badges</h3><ul class="badges">${Object.entries(L.BADGES).map(([id, [n, how]]) => `<li class="${S.badges[id] ? 'got' : ''}">${icon('i-star')}<div><b>${n}</b><small>${how}</small></div></li>`).join('')}</ul><h3>Found on walks</h3><p>${S.finds.length ? S.finds.map(esc).join(', ') : 'Nothing yet. Every 1,000 steps with the pocket pet turns up a treasure.'}</p><h3>Diary</h3><ul class="diary">${S.diary.map(d => `<li><time>${new Date(d.at).toLocaleDateString([], { day: 'numeric', month: 'short' })}</time>${esc(d.text)}</li>`).join('')}</ul>`],
    gadgets: () => ['Gadgets', `${navigator.bluetooth ? '' : '<p class="warn">This browser has no Bluetooth. On iPhone, open the pet in the free Bluefy app to connect gadgets. Everything else works here.</p>'}<div class="rows">${row('link body', 'Body (ESP32)', 'Touch pads for head, back, belly and paw, and a wagging tail.' + lastHeard('body'), LINKTEXT[links.body.state], links.body.state === 'on')}${row('link pocket', 'Pocket pet (micro:bit)', 'Take it on walks. Steps become coins when you return. A treat, B ball.' + lastHeard('pocket'), LINKTEXT[links.pocket.state], links.pocket.state === 'on')}</div>`],
    senses: () => ['Senses', `<p>Sound and pictures are used on this phone only. Nothing is saved or sent.</p><div class="rows">${row('ears', 'Ears', 'Talk and hear it said back in a silly voice. Loud noises startle.', Senses.ears ? 'On' : 'Off', Senses.ears)}${row('eyes', 'Eyes', 'Watches you move, and greets you when you come back to the desk.', Senses.eyes ? 'On' : 'Off', Senses.eyes)}${row('balance', 'Balance', 'Feels tilting and shaking. Also steers Star catch.', 'Allow')}${row('sound', 'Sounds', 'Chirps, purrs and songs', S.sound ? 'On' : 'Off', S.sound)}</div>`],
    save: () => ['Settings', `<label for="rename">Name</label><div class="field"><input id="rename" maxlength="14" value="${esc(S.name)}" autocomplete="off"><button class="pill" data-do="rename">Save</button></div><h3>Move to another phone or browser</h3><p>Copy this code, then paste it into the other one and choose Load.</p><label for="code">Pet code</label><textarea id="code" rows="4" spellcheck="false" autocomplete="off">${pack()}</textarea><div class="pills"><button class="pill" data-do="copy">Copy</button><button class="pill" data-do="load">Load</button></div><h3>Start again</h3><p>This says goodbye to ${esc(S.name)} for good.</p><button class="pill danger" data-do="reset">${resetArmed ? 'Tap again to say goodbye' : 'New egg'}</button>`],
  };
  const pack = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S))));
  const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim()), ch => ch.charCodeAt(0))));
  function show(name) {
    const fresh = sheet !== name; sheet = name;
    const [title, html] = SHEETS[name]();
    $('title').innerHTML = title; $('content').innerHTML = html; $('sheet').hidden = false;
    $('back').hidden = ['feed', 'play', 'more'].includes(name);
    if (fresh) $('content').scrollTop = 0;
    $('content').querySelectorAll('[data-pic]').forEach(Draw.icon);
  }
  function hide() { sheet = null; resetArmed = false; $('sheet').hidden = true; }

  function begin(kind) {
    if (S.asleep) return say('Shh, asleep');
    if (S.energy < 8) return say('Too tired to play');
    hide(); washing(false); act = null; $('bubble').hidden = true;
    document.body.classList.add('gaming'); links.pocket.send('g:1');
    game = Games[kind]({
      petAt: p => Draw.pet(c, { t: performance.now() / 1000, s: S, ...p }),
      play: Senses.play, say: () => {},
      steer: () => Date.now() - microAt < 500 ? microX : Senses.tilt,
      done(k, score) { if (!game) return; finish(); const r = L.played(S, k, score); perform(r.record ? 'dance' : 'happy'); burst('star', 12); Senses.play('coin'); say(r.record && score ? 'New record!' : 'That was fun!', 3000); toast(`Scored ${score}, earned ${r.coins} coins`); after(); },
    });
  }
  function finish() { game = null; lastLive = Date.now(); touch(); document.body.classList.remove('gaming'); links.pocket.send('g:0'); }

  async function turnOn(fn, what) {
    try { await fn(); } catch (e) { toast(e?.name === 'NotAllowedError' ? `${what} permission was not given` : `${what} cannot be used in this browser`); }
    if (sheet === 'senses') show('senses');
  }
  const DO = {
    open: show, feed: doFeed,
    medicine() { const r = L.medicine(S); say(r.say); if (r.ok) { perform('yuck'); Senses.play('no'); } after(); },
    trick(id) { hide(); doTrick(id); },
    game: begin,
    ball() { hide(); ball(); },
    focus(n) { S.focus = { mins: +n, end: Date.now() + n * 60e3 }; hide(); homeAim = 0; say('Shh. Let’s concentrate.'); after(); },
    hat(id) { const r = L.buy(S, 'hat', id); say(r.say); toast(r.say); Senses.play(r.ok ? 'coin' : 'no'); after(); },
    room(id) { const r = L.buy(S, 'room', id); toast(r.say); Senses.play(r.ok ? 'coin' : 'no'); after(); },
    async link(kind) {
      const k = links[kind];
      if (k.state !== 'off') return k.stop();
      try { await k.connect(); } catch (e) { if (e?.name !== 'NotFoundError') toast(e?.message === 'no-bluetooth' ? 'Open this page in Bluefy to connect' : 'Could not connect. Is it switched on and nearby?'); }
    },
    ears: () => turnOn(() => Senses.listen({ onLoud: () => fright('noise'), onSpeech(clip) { if (S.asleep || game || !S.stage) return; lastTouch = Date.now(); Senses.parrot(clip); S.fun = L.clamp(S.fun + 2); S.care.heart += .3; } }), 'Microphone'),
    eyes: () => turnOn(() => Senses.watch({ onArrive() { if (S.asleep || game) return; say(`Oh, it’s you! Hello!`, 3500); perform('wave'); Senses.play('happy'); body('wag:6'); } }), 'Camera'),
    balance: () => turnOn(async () => { await Senses.balance(() => fright('shake')); toast('Try a gentle shake'); }, 'Motion'),
    sound() { S.sound = !S.sound; Senses.mute(!S.sound); save(); },
    rename() { const n = $('rename').value.trim().slice(0, 14); if (n) { S.name = n; toast(`Hello, ${n}`); after(); } },
    async copy() { const f = $('code'); try { await navigator.clipboard.writeText(f.value); toast('Copied'); } catch { f.focus(); f.select(); toast('Selected. Now choose Copy.'); } },
    load() { let n = null; try { n = L.revive(unpack($('code').value)); } catch {} if (!n) return toast('That code is not a pet'); S = n; hide(); start(); toast(`${S.name} has arrived`); },
    reset() { if (!resetArmed) { resetArmed = true; return; } hide(); S = null; try { localStorage.removeItem(KEY); } catch {} welcome(); },
  };
  $('sheet').addEventListener('click', e => {
    if (e.target.id === 'sheet') return hide();
    const b = e.target.closest('[data-do]'); if (!b) return;
    touch();
    const [cmd, arg] = b.dataset.do.split(' ');
    DO[cmd](arg);
    if (S && sheet && !['open', 'copy', 'load'].includes(cmd)) show(sheet);
  });
  $('close').onclick = hide;
  $('back').onclick = () => show('more');
  $('b-feed').onclick = () => { touch(); show('feed'); };
  $('b-play').onclick = () => { touch(); show('play'); };
  $('b-wash').onclick = () => { touch(); if (S.asleep) return say('Shh, asleep'); if (S.clean >= 99) return say('Already sparkling!'); washing(mode !== 'wash'); };
  $('b-bed').onclick = () => { touch(); washing(false); bed(); };
  $('b-more').onclick = () => { touch(); show('more'); };
  $('quit').onclick = () => { finish(); say('Aw, okay'); };
  $('focus').onclick = () => { S.focus = null; say('Break time!'); after(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') sheet ? hide() : game && finish(); });

  // ---------- starting ----------
  function welcome() {
    S = null; $('welcome').hidden = false; document.body.classList.add('egg');
    const e = L.newPet('Egg'); e.warmth = 0;
    const k = $('eggpic'); k.width = 440; k.height = 480; Draw.egg(k.getContext('2d'), 220, 430, 210, e, 0, 0);
    $('welcome').onsubmit = ev => {
      ev.preventDefault(); touch();
      S = { ...L.newPet($('petname').value.trim().slice(0, 14) || 'Pip'), coat: e.coat };
      start();
    };
  }
  function start() {
    $('welcome').hidden = true;
    document.body.classList.toggle('egg', !S.stage);
    Senses.mute(!S.sound);
    const now = Date.now(), gone = now - S.seen;
    L.live(S, gone, now, gone > 10 * 60e3);
    lastLive = lastTouch = now; wantAt = now + 15000;
    if (!S.stage) say('Tap to keep me warm', 6000);
    else {
      const v = L.visit(S);
      if (v) toast(`Daily gift: ${v.coins} coins. Day ${v.streak}`);
      say(S.asleep ? 'Zzz…' : gone > 12 * L.HOUR ? 'You came back!' : 'Hello again!');
    }
    after(); keepAwake();
  }
  // Keep the screen on while the phone stands in its dock.
  let lock = null;
  async function keepAwake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch {} }
  document.addEventListener('visibilitychange', () => { if (!S) return; if (document.hidden) save(); else { tick(); keepAwake(); } });
  addEventListener('pagehide', () => S && save());
  addEventListener('pointerup', keepAwake);

  const ro = new ResizeObserver(() => {
    const k = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0);
  });
  ro.observe(cv);
  S = load();
  if (S) start(); else welcome();
  requestAnimationFrame(frame);
  setInterval(tick, 1000);
  window.claude?.hot?.snapshot?.(() => S ? { save: S } : {});
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});

  // For tests and for tinkering from the console.
  window.PetDebug = { get s() { return S; }, heard, begin, perform, tick, get game() { return game; } };
}

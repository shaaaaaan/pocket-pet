// Three small games. Each has frame(c, w, h, dt, t), tap(x, y) and drag(x).
// api: { petAt(pose), done(kind, score), play(sound), say(text), steer() }
(function () {
  const { ell, star, heart, shape } = Draw;
  const label = (c, text, x, y, size, col = '#fff') => {
    c.font = `800 ${size}px "Baloo 2", ui-rounded, system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = size * .22; c.lineJoin = 'round'; c.strokeStyle = 'rgba(43,34,51,.75)'; c.strokeText(text, x, y);
    c.fillStyle = col; c.fillText(text, x, y);
  };

  // ---------- Star catch: slide, tilt the phone, or tilt the micro:bit ----------
  function catcher(api) {
    let x = .5, target = .5, left = 40, score = 0, lives = 3, spawn = .6, items = [], face = 0, flash = 0, over = false;
    return {
      kind: 'catch',
      get score() { return score; },
      drag(px, w) { target = px / w; },
      tap(px, py, w) { target = px / w; },
      frame(c, w, h, dt, t) {
        const u = Math.min(w, h * .6), r = u * .15, y = h * .8;
        if (!over) {
          left -= dt; spawn -= dt; face = Math.max(0, face - dt); flash = Math.max(0, flash - dt);
          const st = api.steer();
          if (Math.abs(st) > .12) target += st * dt * 1.5;
          target = Math.max(.08, Math.min(.92, target));
          x += (target - x) * Math.min(1, dt * 11);
          if (spawn <= 0) {
            const hard = 1 - left / 40, q = Math.random();
            items.push({ x: .08 + Math.random() * .84, y: -.05, v: .32 + hard * .35 + Math.random() * .12, k: q < .2 + hard * .12 ? 'cloud' : q > .94 ? 'gold' : 'star', a: Math.random() * 6 });
            spawn = .75 - hard * .4;
          }
          for (const i of items) {
            i.y += i.v * dt;
            if (!i.hit && Math.abs(i.y * h - (y - r * 1.2)) < r * .9 && Math.abs(i.x - x) * w < r * 1.05) {
              i.hit = true;
              if (i.k === 'cloud') { lives--; flash = .5; api.play('hit'); }
              else { score += i.k === 'gold' ? 5 : 1; face = .4; api.play('pop'); }
            }
          }
          items = items.filter(i => !i.hit && i.y < 1.05);
          if (left <= 0 || lives <= 0) { over = true; setTimeout(() => api.done('catch', score), 700); }
        }
        for (const i of items) {
          const ix = i.x * w, iy = i.y * h;
          if (i.k === 'cloud') { for (const [dx, q] of [[-.5, .5], [0, .7], [.5, .5]]) ell(c, ix + dx * r * .7, iy, r * q * .7, r * q * .55, '#4a4560'); shape(c, '#ffd84a', [[ix, iy + r * .2], [ix - r * .22, iy + r * .65], [ix, iy + r * .6], [ix - r * .1, iy + r], [ix + r * .25, iy + r * .48], [ix + r * .04, iy + r * .5]]); }
          else star(c, ix, iy, r * (i.k === 'gold' ? .55 : .4), i.k === 'gold' ? '#ffab1f' : '#fff3a6', t * 2 + i.a);
        }
        api.petAt({ x: x * w, y, r, eyes: flash ? 'dizzy' : face ? 'happy' : 'open', mouth: flash ? 'wobble' : 'open', look: { x: 0, y: -1 }, rot: (target - x) * 1.2, arm: 1, arm2: 1, lift: Math.abs(Math.sin(t * 9)) * r * .12 * Math.min(1, Math.abs(target - x) * 14) });
        label(c, String(score), w / 2, h * .14, u * .16);
        for (let i = 0; i < 3; i++) heart(c, w / 2 + (i - 1) * u * .08, h * .14 + u * .13, u * .024, i < lives ? '#ff5a7a' : 'rgba(0,0,0,.3)');
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w * .2, h * .93, w * .6, 8);
        c.fillStyle = '#ffd84a'; c.fillRect(w * .2, h * .93, w * .6 * Math.max(0, left / 40), 8);
      },
    };
  }

  // ---------- Copycat: repeat the tune ----------
  function copycat(api) {
    const COL = ['#ff5a5f', '#ffc83d', '#35c28a', '#3f9df0'];
    let seq = [], at = 0, wait = .9, lit = -1, off = 0, mine = false, round = 0, over = false;
    const add = () => { seq.push(Math.floor(Math.random() * 4)); at = 0; mine = false; wait = .7; round = seq.length; };
    const spots = (w, h) => { const u = Math.min(w, h * .55), q = u * .19; return [0, 1, 2, 3].map(i => ({ x: w / 2 + (i % 2 ? 1 : -1) * q * 1.12, y: h * .72 + (i > 1 ? 1 : -1) * q * .82, rx: q, ry: q * .72 })); };
    add();
    return {
      kind: 'copy',
      get score() { return Math.max(0, seq.length - 1); },
      drag() {},
      tap(px, py, w, h) {
        if (!mine || over) return;
        const i = spots(w, h).findIndex(s => Math.abs(px - s.x) < s.rx && Math.abs(py - s.y) < s.ry);
        if (i < 0) return;
        lit = i; off = .22; api.play('note', i);
        if (i !== seq[at]) { over = true; api.play('no'); api.say('Oops! So close.'); setTimeout(() => api.done('copy', seq.length - 1), 1100); return; }
        if (++at === seq.length) { mine = false; api.say(['Nice!', 'Yes!', 'Wow!'][seq.length % 3]); setTimeout(add, 700); wait = 9; }
      },
      frame(c, w, h, dt, t) {
        off -= dt; if (off <= 0) lit = -1;
        if (!mine && !over) {
          wait -= dt;
          if (wait <= 0) {
            if (at < seq.length) { lit = seq[at]; api.play('note', lit); const gap = Math.max(.27, .58 - seq.length * .03); off = gap * .75; wait = gap; at++; }
            else { mine = true; at = 0; }
          }
        }
        const u = Math.min(w, h * .55);
        api.petAt({ x: w / 2, y: h * .5, r: u * .17, eyes: over ? 'closed' : lit >= 0 ? 'wide' : 'open', mouth: over ? 'frown' : lit >= 0 ? 'o' : 'smile', look: lit >= 0 ? { x: lit % 2 ? 1 : -1, y: 1 } : { x: 0, y: .3 }, lift: lit >= 0 ? u * .025 : 0 });
        spots(w, h).forEach((s, i) => {
          c.fillStyle = 'rgba(43,34,51,.4)'; c.beginPath(); c.roundRect(s.x - s.rx, s.y - s.ry + 7, s.rx * 2, s.ry * 2, 26); c.fill();
          c.fillStyle = COL[i]; c.beginPath(); c.roundRect(s.x - s.rx, s.y - s.ry + (lit === i ? 5 : 0), s.rx * 2, s.ry * 2, 26); c.fill();
          if (lit === i) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); }
        });
        label(c, `Round ${round}`, w / 2, h * .13, u * .09);
        label(c, over ? 'Finished' : mine ? 'Your turn' : 'Watch and listen', w / 2, h * .19, u * .055, '#fff3a6');
      },
    };
  }

  // ---------- Hide and seek: follow the cup ----------
  function cups(api) {
    let slot = [0, 1, 2], pos = [0, 1, 2], under = 1, phase = 'show', clock = 1.3, swaps = 0, score = 0, swap = null, chosen = -1, over = false;
    const next = () => { phase = 'show'; clock = 1.1; chosen = -1; under = Math.floor(Math.random() * 3); };
    const X = (p, w, u) => w / 2 + (p - 1) * u * .31;
    return {
      kind: 'cups',
      get score() { return score; },
      drag() {},
      tap(px, py, w, h) {
        if (phase !== 'pick') return;
        const u = Math.min(w, h * .6);
        const i = pos.findIndex(p => Math.abs(px - X(p, w, u)) < u * .15 && Math.abs(py - h * .68) < u * .24);
        if (i < 0) return;
        chosen = i; phase = 'reveal'; clock = 1.2;
        if (i === under) { score++; api.play('happy'); api.say('You found me!'); } else { over = true; api.play('no'); api.say('Over here!'); }
      },
      frame(c, w, h, dt, t) {
        const u = Math.min(w, h * .6), y = h * .76;
        clock -= dt;
        if (phase === 'show' && clock <= 0) { phase = 'mix'; swaps = 3 + score; swap = null; }
        if (phase === 'mix') {
          if (!swap) {
            if (!swaps--) phase = 'pick';
            else { const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3; swap = { a, b, k: 0 }; api.play('splash'); }
          } else {
            swap.k = Math.min(1, swap.k + dt * (2.1 + score * .32));
            const e = swap.k * swap.k * (3 - 2 * swap.k), { a, b } = swap;
            pos[a] = slot[a] + (slot[b] - slot[a]) * e; pos[b] = slot[b] + (slot[a] - slot[b]) * e;
            if (swap.k === 1) { [slot[a], slot[b]] = [slot[b], slot[a]]; pos = [...slot]; swap = null; }
          }
        }
        if (phase === 'reveal' && clock <= 0) { if (over) { phase = 'end'; api.done('cups', score); } else next(); }
        const up = phase === 'show' ? Math.min(1, Math.max(0, clock * 2.2)) : phase === 'reveal' || phase === 'end' ? 1 : 0;
        const order = [0, 1, 2].sort((a, b) => (swap?.a === a ? 1 : 0) - (swap?.a === b ? 1 : 0));
        for (const i of order) {
          const x = X(pos[i], w, u), dy = swap ? (i === swap.a ? 1 : i === swap.b ? -1 : 0) * Math.sin(swap.k * Math.PI) * u * .06 : 0;
          const open = phase === 'show' ? i === under : i === chosen || i === under;
          if (i === under && up > 0) api.petAt({ x, y, r: u * .1, eyes: over ? 'open' : 'happy', mouth: 'open', look: { x: 0, y: 0 } });
          const lift = open ? up * u * .3 : 0;
          if (!lift) ell(c, x, y + dy, u * .15, u * .035, 'rgba(0,0,0,.25)');
          shape(c, '#e8345e', [[x - u * .1, y + dy - u * .27 - lift], [x + u * .1, y + dy - u * .27 - lift], [x + u * .145, y + dy - lift], [x - u * .145, y + dy - lift]]);
          shape(c, '#fff', [[x - u * .121, y + dy - u * .15 - lift], [x + u * .121, y + dy - u * .15 - lift], [x + u * .13, y + dy - u * .09 - lift], [x - u * .13, y + dy - u * .09 - lift]]);
          ell(c, x, y + dy - u * .27 - lift, u * .1, u * .022, '#b81f45');
        }
        label(c, String(score), w / 2, h * .13, u * .13);
        label(c, { show: 'Keep your eye on the cup', mix: 'Shuffling…', pick: 'Where am I?', reveal: over ? 'Not that one' : 'Found!', end: '' }[phase], w / 2, h * .2, u * .055, '#fff3a6');
      },
    };
  }
  window.Games = { catch: catcher, copy: copycat, cups };
})();

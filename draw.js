// Everything painted on a canvas: the pet, its rooms, food and hats.
(function () {
  const TAU = Math.PI * 2;
  const INK = '#2b2233';

  function ell(c, x, y, rx, ry, fill, rot = 0) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
    c.fillStyle = fill; c.fill();
  }
  function shape(c, fill, pts) {      // pts: [x,y] corner or [cx,cy,x,y] curve
    c.beginPath();
    pts.forEach((p, i) => i === 0 ? c.moveTo(p[0], p[1]) : p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(p[0], p[1]));
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function line(c, pts, w, col = INK) {
    c.beginPath();
    pts.forEach((p, i) => i === 0 ? c.moveTo(p[0], p[1]) : p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(p[0], p[1]));
    c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke();
  }
  function heart(c, x, y, s, fill) {
    c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
    c.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
    c.fillStyle = fill; c.fill();
  }
  function star(c, x, y, r, fill, rot = 0) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r;
      c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    c.closePath(); c.fillStyle = fill; c.fill();
  }

  // ---------- hats: origin is the top of the head, s is head size ----------
  const HAT = {
    none() {},
    beanie(c, s) {
      shape(c, '#3d5bd9', [[-s * .52, s * .08], [-s * .5, -s * .5, 0, -s * .52], [s * .5, -s * .5, s * .52, s * .08]]);
      c.fillStyle = '#eef1ff'; c.beginPath(); c.roundRect(-s * .57, -s * .02, s * 1.14, s * .2, s * .1); c.fill();
      ell(c, 0, -s * .55, s * .14, s * .14, '#eef1ff');
    },
    bow(c, s) {
      shape(c, '#e8345e', [[0, 0], [-s * .5, -s * .42, -s * .52, s * .02], [-s * .5, s * .32, 0, 0]]);
      shape(c, '#e8345e', [[0, 0], [s * .5, -s * .42, s * .52, s * .02], [s * .5, s * .32, 0, 0]]);
      ell(c, 0, 0, s * .12, s * .14, '#a81840');
    },
    leaf(c, s) {
      line(c, [[0, s * .1], [s * .03, -s * .2, 0, -s * .35]], s * .06, '#2e7d3c');
      shape(c, '#58b84f', [[0, -s * .33], [-s * .1, -s * .7, -s * .48, -s * .6], [-s * .4, -s * .28, 0, -s * .33]]);
      shape(c, '#7bd163', [[0, -s * .33], [s * .1, -s * .8, s * .5, -s * .7], [s * .42, -s * .3, 0, -s * .33]]);
    },
    party(c, s) {
      shape(c, '#20b8a6', [[-s * .36, s * .1], [0, -s * .85], [s * .36, s * .1]]);
      line(c, [[-s * .24, -s * .18], [s * .3, -s * .04]], s * .09, '#ffd84a');
      line(c, [[-s * .13, -s * .46], [s * .18, -s * .38]], s * .08, '#ff6f91');
      star(c, 0, -s * .87, s * .17, '#ffd84a');
    },
    pirate(c, s) {
      shape(c, '#2b2233', [[-s * .72, s * .1], [-s * .5, -s * .62, 0, -s * .5], [s * .5, -s * .62, s * .72, s * .1], [0, -s * .1, -s * .72, s * .1]]);
      ell(c, 0, -s * .26, s * .12, s * .11, '#fff');
      line(c, [[-s * .17, -s * .1], [s * .17, -s * .02]], s * .05, '#fff');
      line(c, [[s * .17, -s * .1], [-s * .17, -s * .02]], s * .05, '#fff');
    },
    crown(c, s) {
      shape(c, '#ffc928', [[-s * .42, s * .1], [-s * .48, -s * .42], [-s * .2, -s * .14], [0, -s * .55], [s * .2, -s * .14], [s * .48, -s * .42], [s * .42, s * .1]]);
      for (const [x, y] of [[-.48, -.42], [0, -.55], [.48, -.42]]) ell(c, s * x, s * y, s * .07, s * .07, '#ff5a7a');
      ell(c, 0, -s * .02, s * .08, s * .08, '#39a7ff');
    },
  };

  const FOOD = {
    apple(c, s) {
      ell(c, -s * .2, s * .05, s * .32, s * .38, '#e5383b'); ell(c, s * .2, s * .05, s * .32, s * .38, '#e5383b');
      ell(c, -s * .28, -s * .08, s * .08, s * .13, '#ff8f8f', .4);
      line(c, [[0, -s * .25], [s * .02, -s * .45, s * .1, -s * .52]], s * .07, '#6b3f1d');
      ell(c, s * .24, -s * .42, s * .16, s * .08, '#58b84f', -.4);
    },
    noodles(c, s) {
      for (let i = -2; i <= 2; i++) line(c, [[i * s * .15, -s * .05], [i * s * .15 + s * .1, -s * .35, i * s * .13, -s * .3]], s * .09, '#ffd36b');
      ell(c, s * .2, -s * .22, s * .13, s * .1, '#ff8a5c');
      shape(c, '#2f6fdb', [[-s * .55, -s * .1], [s * .55, -s * .1], [s * .45, s * .5, 0, s * .5], [-s * .45, s * .5, -s * .55, -s * .1]]);
      line(c, [[s * .1, -s * .15], [s * .5, -s * .6]], s * .05, '#8a5a34');
    },
    fish(c, s) {
      shape(c, '#3f8fd0', [[s * .25, 0], [s * .6, -s * .32], [s * .52, 0], [s * .6, s * .32]]);
      ell(c, -s * .1, 0, s * .45, s * .27, '#59b0ee'); ell(c, -s * .12, s * .09, s * .36, s * .15, '#c9ecff');
      ell(c, -s * .33, -s * .06, s * .05, s * .05, INK);
    },
    greens(c, s) {
      shape(c, '#a4d977', [[-s * .13, 0], [s * .13, 0], [s * .1, s * .5], [-s * .1, s * .5]]);
      for (const [x, y, r] of [[-.28, -.05, .23], [.28, -.05, .23], [0, -.25, .28], [0, 0, .22]]) ell(c, s * x, s * y, s * r, s * r, '#3b9a47');
      ell(c, -s * .08, -s * .3, s * .08, s * .07, '#67c56a');
    },
    cake(c, s) {
      c.fillStyle = '#f7c98b'; c.beginPath(); c.roundRect(-s * .45, -s * .1, s * .9, s * .55, s * .08); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-s * .45, s * .12, s * .9, s * .1);
      c.fillStyle = '#ff8fb3'; c.beginPath(); c.roundRect(-s * .5, -s * .25, s, s * .25, s * .12); c.fill();
      ell(c, 0, -s * .36, s * .13, s * .13, '#d7263d');
    },
    berry(c, s) {
      for (const [x, y] of [[-.2, .1], [.2, .1], [0, -.18], [0, .3]]) { ell(c, s * x, s * y, s * .23, s * .23, '#5b4bd6'); ell(c, s * x - s * .07, s * y - s * .08, s * .06, s * .06, '#b9b0ff'); }
      ell(c, s * .1, -s * .45, s * .2, s * .09, '#58b84f', -.3);
    },
  };

  // ---------- the pet ----------
  // p: { x, y (feet), r, s (save), eyes, mouth, look:{x,y}, sx, sy, rot, wag, arm, t, foam }
  function pet(c, p) {
    const { s, t } = p, coat = Life.COATS[s.coat];
    const age = s.stage, form = s.form;
    const r = p.r * [0, .7, .86, 1][age];
    const sick = p.sick;
    const body = sick ? '#a9c08a' : coat.body, dark = sick ? '#7d9660' : coat.dark, belly = coat.belly;

    ell(c, p.x, p.y, r * .95 * (p.shadow ?? 1), r * .13, 'rgba(20,10,30,.22)');
    c.save();
    c.translate(p.x, p.y - (p.lift || 0));
    c.rotate(p.rot || 0);
    c.scale(p.sx || 1, p.sy || 1);

    // tail
    c.save(); c.translate(r * .62, -r * .4); c.rotate(Math.sin(t * 13) * .38 * (p.wag || 0) + Math.sin(t * 1.4) * .06);
    if (form === 'sporty') shape(c, dark, [[-r * .1, -r * .08], [r * .5, -r * .1, r * .62, -r * .62], [r * .85, 0, -r * .1, r * .16]]);
    else if (form === 'brainy') { line(c, [[0, 0], [r * .5, 0, r * .48, -r * .45]], r * .13, dark); ell(c, r * .48, -r * .52, r * .17, r * .17, belly); }
    else if (form === 'heart') { ell(c, r * .3, -r * .12, r * .34, r * .27, dark, -.5); ell(c, r * .46, -r * .26, r * .18, r * .16, belly, -.5); }
    else ell(c, r * .16, -r * .05, r * .22, r * .18, dark, -.4);
    c.restore();

    // ears
    const flop = (p.ears || 0) + Math.sin(t * 2.1) * .03;
    for (const d of [-1, 1]) {
      c.save(); c.scale(d, 1); c.translate(r * .5, -r * 1.55); c.rotate(flop);
      if (form === 'sporty') { shape(c, dark, [[-r * .3, r * .3], [-r * .1, -r * .75, r * .18, -r * .78], [r * .42, -r * .2, r * .25, r * .42]]); shape(c, belly, [[-r * .1, r * .15], [0, -r * .45, r * .14, -r * .5], [r * .25, -r * .1, r * .15, r * .2]]); }
      else if (form === 'brainy') { ell(c, r * .05, 0, r * .2, r * .3, dark, .5); line(c, [[-r * .22, 0], [-r * .22, -r * .5, -r * .02, -r * .62]], r * .06, dark); ell(c, -r * .01, -r * .66, r * .1, r * .1, '#fff3a6'); }
      else if (form === 'heart') { ell(c, r * .26, r * .28, r * .24, r * .52, dark, -.42); ell(c, r * .28, r * .34, r * .13, r * .34, belly, -.42); }
      else { const e = age === 1 ? .22 : .28; ell(c, 0, 0, r * e, r * e * 1.15, dark, .3); ell(c, r * .01, r * .03, r * e * .55, r * e * .65, belly, .3); }
      c.restore();
    }

    // feet
    for (const d of [-1, 1]) ell(c, d * r * .42, -r * .06, r * .27, r * .15, dark);

    // body: a soft pear
    shape(c, body, [[0, -r * 1.86], [r * .78, -r * 1.84, r * .84, -r * 1.05], [r * 1.06, -r * .04, r * .3, -r * .03], [0, 0, -r * .3, -r * .03], [-r * 1.06, -r * .04, -r * .84, -r * 1.05], [-r * .78, -r * 1.84, 0, -r * 1.86]]);
    ell(c, 0, -r * .46, r * .5, r * .4, belly);
    ell(c, -r * .42, -r * 1.55, r * .14, r * .08, 'rgba(255,255,255,.4)', -.6);
    if (form === 'sporty') for (const d of [-1, 1]) for (const i of [0, 1]) line(c, [[d * r * .84, -r * (.72 - i * .2)], [d * r * .62, -r * (.7 - i * .2)]], r * .07, dark);
    if (form === 'heart') heart(c, 0, -r * .5, r * .13, body);
    if (form === 'brainy') star(c, 0, -r * .48, r * .14, body);

    // arms
    const arm = p.arm || 0;
    for (const d of [-1, 1]) {
      c.save(); c.scale(d, 1); c.translate(r * .74, -r * .78);
      c.rotate(d === 1 ? -.5 - arm * 1.9 : -.5 - (p.arm2 || 0) * 1.9);
      ell(c, r * .06, r * .16, r * .13, r * .26, dark); c.restore();
    }

    face(c, p, r);

    if (p.foam) {
      const n = Math.floor(p.foam * 16);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, q = r * (.35 + (i % 5) * .14);
        ell(c, Math.cos(a) * q, -r * .95 + Math.sin(a) * q * 1.1, r * (.1 + i % 3 * .04), r * (.1 + i % 3 * .04), 'rgba(255,255,255,.88)');
      }
    }
    c.save(); c.translate(s.hat === 'bow' ? r * .42 : 0, -r * 1.72); if (s.hat === 'bow') c.rotate(.3);
    HAT[s.hat](c, r * (s.hat === 'bow' ? .62 : 1)); c.restore();
    c.restore();
  }

  function face(c, p, r) {
    const lx = p.look.x * r * .09, ly = p.look.y * r * .07;
    const y = -r * 1.22, gap = r * .36, er = r * (p.s.stage === 1 ? .21 : .19);
    for (const d of [-1, 1]) {
      const x = d * gap + lx * .6;
      ell(c, d * r * .58 + lx * .4, y + r * .27, r * .13, r * .08, 'rgba(255,90,110,.38)');
      const k = p.eyes;
      if (k === 'happy') line(c, [[x - er * .8, y + er * .3], [x, y - er * .95, x + er * .8, y + er * .3]], r * .075);
      else if (k === 'closed') line(c, [[x - er * .8, y], [x, y + er * .75, x + er * .8, y]], r * .065);
      else if (k === 'heart') heart(c, x, y, er * 1.05, '#e8255a');
      else if (k === 'dizzy') {
        c.beginPath();
        for (let i = 0; i < 26; i++) { const a = i * .5 + p.t * 7 * d, q = er * i / 26; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        c.lineWidth = r * .05; c.strokeStyle = INK; c.stroke();
      } else {
        const open = Math.max(.06, (k === 'half' ? .5 : k === 'wide' ? 1.18 : 1) * (1 - (p.blink || 0)));
        ell(c, x, y, er * (k === 'wide' ? 1.1 : 1), er * 1.12 * open, INK);
        if (open > .3) {
          ell(c, x + lx * .7 - er * .28, y + ly * .7 - er * .38 * open, er * .36, er * .36 * open, '#fff');
          ell(c, x + lx * .7 + er * .3, y + ly * .7 + er * .35 * open, er * .17, er * .17 * open, '#fff');
        }
      }
      if (p.brow) line(c, [[x - er * .8, y - er * (1.5 - d * p.brow * .45)], [x + er * .8, y - er * (1.5 + d * p.brow * .45)]], r * .055);
    }
    const mx = lx, my = y + r * .3, m = p.mouth, talk = p.talk || 0;
    if (talk > .08) { ell(c, mx, my + r * .03, r * (.12 + talk * .06), r * (.03 + talk * .15), '#7a1f35'); ell(c, mx, my + r * (.05 + talk * .1), r * .08, r * talk * .06, '#ff7f93'); }
    else if (m === 'open') { shape(c, '#7a1f35', [[mx - r * .2, my - r * .04], [mx + r * .2, my - r * .04], [mx + r * .16, my + r * .24, mx, my + r * .22], [mx - r * .16, my + r * .24, mx - r * .2, my - r * .04]]); ell(c, mx, my + r * .13, r * .1, r * .05, '#ff7f93'); }
    else if (m === 'frown') line(c, [[mx - r * .13, my + r * .08], [mx, my - r * .07, mx + r * .13, my + r * .08]], r * .055);
    else if (m === 'flat') line(c, [[mx - r * .11, my + r * .02], [mx + r * .11, my + r * .02]], r * .055);
    else if (m === 'o') ell(c, mx, my + r * .04, r * .07, r * .09, '#7a1f35');
    else if (m === 'chew') ell(c, mx, my + r * .03, r * (.1 + Math.sin(p.t * 18) * .04), r * (.05 - Math.sin(p.t * 18) * .025), '#7a1f35');
    else if (m === 'wobble') line(c, [[mx - r * .16, my], [mx - r * .08, my + r * .09, mx, my + r * .02], [mx + r * .08, my - r * .05, mx + r * .16, my + r * .04]], r * .05);
    else line(c, [[mx - r * .15, my - r * .02], [mx, my + r * .13, mx + r * .15, my - r * .02]], r * .055);
  }

  function egg(c, x, y, r, s, t, wobble) {
    const coat = Life.COATS[s.coat];
    ell(c, x, y, r * .7, r * .12, 'rgba(20,10,30,.25)');
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 16) * .1 * wobble + Math.sin(t * 1.6) * .025);
    shape(c, coat.belly, [[0, -r * 1.8], [r * .7, -r * 1.7, r * .8, -r * .75], [r * .8, 0, 0, 0], [-r * .8, 0, -r * .8, -r * .75], [-r * .7, -r * 1.7, 0, -r * 1.8]]);
    for (const [a, b, q] of [[-.35, -1.15, .16], [.3, -1.35, .11], [.42, -.7, .19], [-.2, -.5, .13], [.02, -.95, .1], [-.55, -.7, .08]]) ell(c, r * a, r * b, r * q, r * q, coat.body);
    ell(c, -r * .33, -r * 1.42, r * .1, r * .2, 'rgba(255,255,255,.65)', .5);
    if (s.warmth > 35) line(c, [[-r * .1, -r * 1.75], [r * .06, -r * 1.55], [-r * .08, -r * 1.42], [r * .1, -r * 1.25]], r * .035);
    if (s.warmth > 70) line(c, [[-r * .72, -r * .95], [-r * .45, -r * .85], [-r * .3, -r * 1.02], [-r * .02, -r * .84], [r * .2, -r * 1], [r * .5, -r * .84], [r * .74, -r * .98]], r * .035);
    c.restore();
  }

  // ---------- rooms ----------
  const mix = (a, b, k) => {
    const h = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
    const A = h(a), B = h(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`;
  };
  function sky(hour) {                 // returns { col, day 0..1 }
    const day = Math.max(0, Math.min(1, hour < 12 ? (hour - 5.5) / 2 : (20.5 - hour) / 2));
    const glow = 1 - Math.abs(day - .5) * 2;
    return { col: day < .5 ? mix('#141a45', '#ff9a76', day * 2) : mix('#ff9a76', '#8fd6fb', day * 2 - 1), day, glow };
  }
  const LOOK = {
    den:    { wall: '#177e75', wall2: '#126a63', floor: '#e0955a', floor2: '#c97d43', rug: '#f4e3c3', rug2: '#d9483b' },
    beach:  { wall: '#f6d9a0', wall2: '#efc983', floor: '#4fb3c9', floor2: '#3b9bb2', rug: '#fff6e0', rug2: '#ff6f59' },
    space:  { wall: '#34406e', wall2: '#2a345c', floor: '#8f9bc4', floor2: '#7784b0', rug: '#dfe6ff', rug2: '#ff5d8f' },
    garden: { wall: '#a9d68b', wall2: '#93c573', floor: '#9c6b46', floor2: '#855837', rug: '#eaf6d2', rug2: '#3b9a47' },
  };
  function room(c, w, h, id, hour, t, dim) {
    const L = LOOK[id], fy = h * .63, sk = sky(hour), u = Math.min(w, h * .62);
    c.fillStyle = L.wall; c.fillRect(0, 0, w, fy + 1);
    c.fillStyle = L.wall2;
    if (id === 'beach') for (let y = 0; y < fy; y += u * .13) c.fillRect(0, y, w, 3);
    else if (id === 'space') { for (let x = 0; x < w; x += u * .33) c.fillRect(x, 0, 5, fy); c.fillRect(0, fy * .82, w, 6); }
    else if (id === 'garden') { for (let x = u * .1; x < w; x += u * .25) c.fillRect(x, 0, 7, fy); c.fillRect(0, fy * .2, w, 7); }
    else for (let i = 0; i < 60; i++) { const x = (i % 6 + (Math.floor(i / 6) % 2) * .5) * w / 5.5, y = Math.floor(i / 6) * u * .15 + 10; if (y < fy - 10) star(c, x, y, u * .013, L.wall2, .4); }

    // window onto the real time of day
    const wx = w * .5, wy = h * .27, ww = u * .27, wh = u * .24;
    c.save(); c.beginPath();
    if (id === 'space') c.arc(wx, wy, ww * .95, 0, TAU); else c.roundRect(wx - ww, wy - wh, ww * 2, wh * 2, [ww, ww, 12, 12]);
    c.fillStyle = id === 'space' ? '#fff' : '#fff8ea'; c.lineWidth = u * .045; c.strokeStyle = c.fillStyle; c.stroke(); c.clip();
    c.fillStyle = id === 'space' ? '#0c1030' : sk.col; c.fillRect(wx - ww * 1.1, wy - wh * 1.3, ww * 2.2, wh * 2.6);
    const night = id === 'space' ? 1 : 1 - sk.day;
    if (night > .3) for (let i = 0; i < 16; i++) { c.globalAlpha = night * (.5 + .5 * Math.sin(t * 1.5 + i * 2)); ell(c, wx - ww + (i * 47 % 100) / 50 * ww, wy - wh + (i * 31 % 100) / 60 * wh, 1.7, 1.7, '#fff'); }
    c.globalAlpha = 1;
    if (id === 'space') { ell(c, wx + ww * .25, wy + wh * .2, u * .12, u * .12, '#ff9d5c'); line(c, [[wx - ww * .35, wy + wh * .45], [wx + ww * .3, wy + wh * .35, wx + ww * .8, wy - wh * .1]], u * .018, '#ffe0b0'); }
    else {
      const a = ((hour - 6 + 24) % 12) / 12, sx = wx - ww * .8 + a * ww * 1.6, sy = wy + wh * .2 - Math.sin(a * Math.PI) * wh * .8;
      ell(c, sx, sy, u * .045, u * .045, hour >= 6 && hour < 18 ? '#fff1a8' : '#f4f1ff');
      if (sk.day > .2) for (const i of [0, 1]) { const x = wx - ww * 1.4 + ((t * (5 + i * 3) + i * 90) % (ww * 2.8)), y = wy - wh * (.25 - i * .4); c.globalAlpha = .75; for (const [dx, q] of [[-.07, .04], [0, .06], [.07, .04]]) ell(c, x + u * dx, y, u * q, u * q * .75, '#fff'); c.globalAlpha = 1; }
      ell(c, wx - ww * .6, wy + wh * 1.15, ww, wh * .55, mix('#1d4a3c', '#69bf6a', sk.day)); ell(c, wx + ww * .7, wy + wh * 1.2, ww, wh * .5, mix('#143a35', '#4da866', sk.day));
    }
    c.restore();
    if (id !== 'space') { c.fillStyle = '#fff8ea'; c.fillRect(wx - 3, wy - wh, 6, wh * 2); c.fillRect(wx - ww, wy + wh * .1, ww * 2, 6); }

    // floor and rug
    c.fillStyle = L.floor; c.fillRect(0, fy, w, h - fy);
    c.fillStyle = L.floor2; c.fillRect(0, fy, w, 8);
    for (let i = 1; i < 5; i++) c.fillRect(0, fy + (h - fy) * i * i / 20, w, 2);
    const ry = h * .73;
    ell(c, w / 2, ry, u * .5, u * .15, L.rug2); ell(c, w / 2, ry - 3, u * .44, u * .125, L.rug); ell(c, w / 2, ry - 4, u * .3, u * .08, L.rug2); ell(c, w / 2, ry - 5, u * .26, u * .066, L.rug);

    // one prop each side
    const px = Math.max(u * .13, w / 2 - u * .6), qx = Math.min(w - u * .13, w / 2 + u * .6);
    if (id === 'den' || id === 'garden') {
      for (const x of id === 'garden' ? [px, qx] : [px]) {
        for (const a of [-.9, -.45, 0, .45, .9]) { c.save(); c.translate(x, fy - u * .1); c.rotate(a + Math.sin(t + a) * .03); shape(c, a % .9 ? '#4bab4f' : '#2f8f4a', [[0, 0], [-u * .07, -u * .15, 0, -u * .3], [u * .07, -u * .15, 0, 0]]); c.restore(); }
        shape(c, '#d9483b', [[x - u * .085, fy - u * .12], [x + u * .085, fy - u * .12], [x + u * .06, fy + u * .04], [x - u * .06, fy + u * .04]]);
      }
    }
    if (id === 'den') { c.fillStyle = '#fff8ea'; c.fillRect(qx - 3, fy - u * .4, 6, u * .42); shape(c, '#ffd36b', [[qx - u * .06, fy - u * .5], [qx + u * .06, fy - u * .5], [qx + u * .11, fy - u * .36], [qx - u * .11, fy - u * .36]]); ell(c, qx, fy + u * .02, u * .07, u * .02, '#fff8ea'); }
    if (id === 'beach') {
      c.save(); c.translate(px, fy + u * .02); c.rotate(-.1); ell(c, 0, -u * .28, u * .075, u * .3, '#ff6f59'); c.fillStyle = '#fff'; c.fillRect(-u * .012, -u * .56, u * .024, u * .56); c.restore();
      ell(c, qx, fy - u * .02, u * .1, u * .1, '#fff'); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(qx, fy - u * .02); c.arc(qx, fy - u * .02, u * .1, i * 2.09, i * 2.09 + 1.05); c.fillStyle = ['#ff6f59', '#3b9bb2', '#ffc83d'][i]; c.fill(); }
    }
    if (id === 'space') {
      c.fillStyle = '#dfe6ff'; c.beginPath(); c.roundRect(qx - u * .11, fy - u * .24, u * .22, u * .27, 10); c.fill();
      for (let i = 0; i < 6; i++) ell(c, qx - u * .06 + (i % 3) * u * .06, fy - u * .16 + Math.floor(i / 3) * u * .08, u * .018, u * .018, Math.sin(t * 2 + i * 1.7) > 0 ? ['#ff5d8f', '#45d6a8', '#ffc83d'][i % 3] : '#8f9bc4');
      shape(c, '#ff5d8f', [[px - u * .07, fy], [px - u * .07, fy - u * .25, px, fy - u * .36], [px + u * .07, fy - u * .25, px + u * .07, fy]]); ell(c, px, fy - u * .2, u * .03, u * .03, '#dfe6ff');
    }
    if (dim > 0) { c.fillStyle = `rgba(10,10,45,${dim * .62})`; c.fillRect(0, 0, w, h); }
  }

  function mess(c, x, y, s) {
    ell(c, x, y, s * .5, s * .2, '#6b4226'); ell(c, x, y - s * .2, s * .37, s * .18, '#7d5030'); ell(c, x, y - s * .38, s * .22, s * .14, '#8f5f3b');
    ell(c, x - s * .1, y - s * .18, s * .045, s * .06, '#fff'); ell(c, x + s * .1, y - s * .18, s * .045, s * .06, '#fff');
  }

  // Paint a small picture on a <canvas data-pic="food:apple"> in a sheet.
  function icon(el) {
    const [kind, id] = el.dataset.pic.split(':'), px = 144;
    el.width = el.height = px;
    const c = el.getContext('2d');
    if (kind === 'room') {
      room(c, px, px, id, 13, 0, 0);
    } else { c.translate(px / 2, kind === 'hat' ? px * .68 : px / 2); (kind === 'hat' ? HAT : FOOD)[id](c, px * .72); }
  }

  window.Draw = { ell, line, shape, star, heart, pet, egg, room, mess, sky, icon, FOOD, INK };
})();

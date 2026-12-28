// Voice, ears, eyes and balance. Sound and pictures stay on the phone:
// nothing here is saved or sent anywhere.
(function () {
  let ac, out, muted = false;
  const S = { level: 0, talk: 0, ears: false, eyes: false, tilt: 0, gaze: null };

  S.wake = () => {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  };
  S.mute = v => { muted = v; };

  function tone(f0, f1, at, len, type = 'sine', vol = .3) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  const SOUNDS = {
    chirp: () => { const f = 520 + Math.random() * 260; tone(f, f * 1.5, 0, .11, 'triangle'); tone(f * 1.3, f * 1.9, .12, .13, 'triangle'); },
    happy: () => [523, 659, 784].forEach((f, i) => tone(f, f * 1.06, i * .09, .14, 'triangle')),
    sad: () => { tone(480, 300, 0, .3, 'triangle'); tone(360, 220, .3, .4, 'triangle'); },
    eat: () => [0, .16, .32].forEach(d => tone(190, 90, d, .08, 'square', .12)),
    pop: () => tone(300, 900, 0, .08),
    coin: () => { tone(988, 988, 0, .07, 'square', .1); tone(1319, 1319, .07, .2, 'square', .1); },
    purr: () => { for (let i = 0; i < 7; i++) tone(95, 75, i * .06, .05, 'triangle', .35); },
    gasp: () => tone(420, 1250, 0, .16, 'triangle'),
    no: () => { tone(240, 170, 0, .12, 'square', .1); tone(200, 140, .14, .16, 'square', .1); },
    splash: () => tone(700 + Math.random() * 500, 1500, 0, .06, 'sine', .15),
    fanfare: () => [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .13, i === 4 ? .5 : .12, 'triangle', .35)),
    sing: () => [523, 587, 659, 784, 659, 784, 880, 1047].forEach((f, i) => tone(f, f * 1.02, i * .2, .19, 'triangle')),
    note: i => tone([392, 494, 587, 784][i], [392, 494, 587, 784][i], 0, .3, 'triangle', .4),
    snore: () => { tone(110, 75, 0, .7, 'triangle', .1); },
    hit: () => tone(140, 60, 0, .2, 'square', .18),
  };
  S.play = (name, arg) => { try { SOUNDS[name](arg); } catch {} };

  // ---------- ears: loudness, and saying back what it hears ----------
  let mic, micNode, sink, talkingUntil = 0;
  S.listen = async ({ onLoud, onSpeech }) => {
    if (S.ears) return S.deaf();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
    S.wake();
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const src = ac.createMediaStreamSource(mic);
    micNode = ac.createScriptProcessor(2048, 1, 1);
    sink = ac.createGain(); sink.gain.value = 0;
    src.connect(micNode); micNode.connect(sink).connect(ac.destination);
    S.ears = true;
    let floor = .01, clip = [], quiet = 0, talking = false, lastLoud = 0;
    const perSec = ac.sampleRate / 2048;
    micNode.onaudioprocess = e => {
      const d = e.inputBuffer.getChannelData(0);
      let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
      const v = Math.sqrt(sum / d.length);
      S.level = v;
      if (ac.currentTime < talkingUntil) { clip = []; talking = false; return; }   // do not hear itself
      floor += (v - floor) * (v < floor ? .2 : .004);
      if (v > .3 && ac.currentTime - lastLoud > 2) { lastLoud = ac.currentTime; onLoud(); }
      const on = v > Math.max(.015, floor * 3);
      if (on) { talking = true; quiet = 0; } else quiet++;
      if (talking) {
        clip.push(new Float32Array(d));
        if (quiet > perSec * .5 || clip.length > perSec * 5) {
          if (clip.length > perSec * .75) onSpeech(clip);
          clip = []; talking = false; quiet = 0;
        }
      } else { clip.push(new Float32Array(d)); if (clip.length > 3) clip.shift(); }
    };
  };
  S.deaf = () => { mic?.getTracks().forEach(t => t.stop()); micNode?.disconnect(); if (micNode) micNode.onaudioprocess = null; S.ears = false; S.level = 0; };

  S.parrot = clip => {
    if (!ac || muted) return 0;
    const n = clip.reduce((a, b) => a + b.length, 0), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
    let at = 0, top = .05;
    for (const part of clip) { ch.set(part, at); at += part.length; }
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(ch[i]));
    const src = ac.createBufferSource(), g = ac.createGain(), an = ac.createAnalyser();
    src.buffer = buf; src.playbackRate.value = 1.55; g.gain.value = Math.min(6, .9 / top);
    an.fftSize = 512; src.connect(g).connect(an).connect(out);
    const len = buf.duration / 1.55, bins = new Uint8Array(512);
    talkingUntil = ac.currentTime + len + .5;
    const tick = () => { if (!S.speaking) return; an.getByteTimeDomainData(bins); let p = 0; for (const b of bins) p = Math.max(p, Math.abs(b - 128)); S.talk = Math.min(1, p / 70); requestAnimationFrame(tick); };
    S.speaking = true; src.onended = () => { S.speaking = false; S.talk = 0; };
    src.start(); tick();
    return len;
  };

  // ---------- eyes: compare small frames to find movement ----------
  let cam, video, eyeTimer;
  S.watch = async ({ onArrive }) => {
    if (S.eyes) return S.blind();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
    cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 } });
    video = document.createElement('video');
    video.playsInline = true; video.muted = true; video.srcObject = cam;
    await video.play();
    S.eyes = true;
    const W = 48, H = 36, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d', { willReadFrequently: true });
    let prev = null, still = performance.now();
    eyeTimer = setInterval(() => {
      c.drawImage(video, 0, 0, W, H);
      const px = c.getImageData(0, 0, W, H).data, now = new Uint8Array(W * H);
      let sx = 0, sy = 0, n = 0;
      for (let i = 0; i < now.length; i++) {
        now[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
        if (prev && Math.abs(now[i] - prev[i]) > 24) { sx += i % W; sy += Math.floor(i / W); n++; }
      }
      prev = now;
      if (n > 12 && n < W * H * .7) {
        const t = performance.now();
        S.gaze = { x: -((sx / n) / W * 2 - 1) * 1.6, y: ((sy / n) / H * 2 - 1) * 1.2, at: t };   // mirrored
        if (t - still > 45000) onArrive();
        still = t;
      }
    }, 140);
  };
  S.blind = () => { clearInterval(eyeTimer); cam?.getTracks().forEach(t => t.stop()); S.eyes = false; S.gaze = null; };

  // ---------- balance ----------
  let balanced = false;
  S.balance = async onShake => {
    const DM = window.DeviceMotionEvent, DO = window.DeviceOrientationEvent;
    if (balanced || !DM) return;
    // iPhone asks once, and only straight after a tap.
    for (const E of [DM, DO]) if (E?.requestPermission && await E.requestPermission() !== 'granted') return;
    balanced = true;
    let energy = 0, last = 0;
    addEventListener('devicemotion', e => {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
      const m = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8);
      energy = energy * .9 + m * .1;
      if (energy > 7 && Date.now() - last > 3000) { last = Date.now(); energy = 0; onShake(); }
    });
    addEventListener('deviceorientation', e => { if (e.gamma != null) S.tilt = Math.max(-1, Math.min(1, e.gamma / 35)); });
  };
  window.Senses = S;
})();

// The pet's life: needs, growth, rules and saving. No drawing and no DOM in
// here, so tests/life.test.js can run it in Node.
(function (root) {
  const HOUR = 3600e3;
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const pick = (list, r = Math.random) => list[Math.floor(r() * list.length)];

  const FOODS = {
    apple:   { name: 'Apple',      price: 0,  food: 18, fun: 2 },
    noodles: { name: 'Noodles',    price: 6,  food: 38, fun: 5 },
    fish:    { name: 'Fish',       price: 8,  food: 42, fun: 3 },
    greens:  { name: 'Broccoli',   price: 4,  food: 26, fun: 0 },
    cake:    { name: 'Cake',       price: 12, food: 22, fun: 22 },
    berry:   { name: 'Moonberry',  price: 15, food: 15, fun: 15, energy: 25 },
  };
  const HATS = {
    none:   { name: 'No hat',      price: 0 },
    beanie: { name: 'Beanie',      price: 30 },
    bow:    { name: 'Bow',         price: 40 },
    leaf:   { name: 'Sprout',      price: 45 },
    party:  { name: 'Party hat',   price: 60 },
    pirate: { name: 'Pirate hat',  price: 90 },
    crown:  { name: 'Crown',       price: 150 },
  };
  const ROOMS = {
    den:    { name: 'Den',         price: 0 },
    beach:  { name: 'Beach hut',   price: 80 },
    space:  { name: 'Space pod',   price: 120 },
    garden: { name: 'Greenhouse',  price: 100 },
  };
  const TRICKS = {
    spin:  { name: 'Spin',         stage: 1 },
    jump:  { name: 'Jump',         stage: 1 },
    wave:  { name: 'Wave',         stage: 2 },
    dance: { name: 'Dance',        stage: 2 },
    sing:  { name: 'Sing',         stage: 2 },
    dead:  { name: 'Play dead',    stage: 3 },
  };
  const COATS = {
    coral:  { body: '#ff7d6b', dark: '#d9503f', belly: '#ffd9c7' },
    mint:   { body: '#5fd3a5', dark: '#2f9f77', belly: '#dcf8e6' },
    sun:    { body: '#ffc83d', dark: '#dd9512', belly: '#fff2c4' },
    sky:    { body: '#62b8f5', dark: '#2f83c6', belly: '#dcf0ff' },
    rose:   { body: '#f58ab8', dark: '#cb5489', belly: '#ffe1ee' },
  };
  const TRAITS = {
    cheeky: 'Cheeky. Gets bored quickly and loves being tickled.',
    cuddly: 'Cuddly. Every stroke counts for more.',
    greedy: 'Greedy. Always has room for one more bite.',
    dozy:   'Dozy. Tires sooner and sleeps deeply.',
    brave:  'Brave. Loud noises do not bother this one.',
  };
  const FORMS = {
    sporty: 'Dasher', brainy: 'Thinker', heart: 'Snuggler',
  };
  const BADGES = {
    hatched: ['Hello, world', 'Hatch your egg'],
    grown:   ['All grown up', 'Raise your pet to an adult'],
    gourmet: ['Gourmet', 'Serve every kind of food'],
    clean:   ['Squeaky clean', 'Give 10 baths'],
    scholar: ['Star pupil', 'Teach every trick'],
    catcher: ['Safe hands', 'Score 25 in Star catch'],
    echo:    ['Perfect recall', 'Reach round 8 in Copycat'],
    walker:  ['Trail legs', 'Walk 5,000 steps together'],
    trek:    ['Long hauler', 'Walk 50,000 steps together'],
    friend:  ['Best friends', 'Reach friendship level 10'],
    focus:   ['Study buddy', 'Finish 5 focus sessions'],
    week:    ['Seven days', 'Visit 7 days in a row'],
  };
  const FINDS = ['a smooth river stone', 'a blue feather', 'a lost button', 'a four-leaf clover',
    'a tiny bell', 'a snail shell', 'a shiny bottle top', 'a pine cone', 'a marble', 'an old brass key'];

  function newPet(name, now = Date.now(), r = Math.random) {
    const foods = Object.keys(FOODS);
    const loves = pick(foods.slice(1), r);
    return {
      v: 1, name: name || 'Pip', born: now, seen: now,
      coat: pick(Object.keys(COATS), r), trait: pick(Object.keys(TRAITS), r),
      loves, hates: pick(foods.filter(f => f !== loves && f !== 'apple'), r),
      stage: 0, growth: 0, form: null, warmth: 0,
      food: 70, fun: 70, energy: 85, clean: 90, love: 40, health: 100,
      asleep: false, bond: 0, coins: 25, steps: 0,
      mess: 0, messIn: 3 * HOUR,
      care: { sporty: 0, brainy: 0, heart: 0 },
      tricks: {}, tasted: {}, hats: ['none'], hat: 'none', rooms: ['den'], room: 'den',
      finds: [], badges: {}, best: { catch: 0, copy: 0, cups: 0 },
      count: { baths: 0, focus: 0 }, visit: { day: '', streak: 0 },
      diary: [], sound: true,
    };
  }

  // Fill in anything an older save lacks.
  function revive(data, now = Date.now()) {
    if (!data || typeof data !== 'object' || typeof data.born !== 'number') return null;
    const base = newPet(String(data.name || 'Pip').slice(0, 14), now);
    const s = { ...base, ...data, name: base.name };
    for (const k of ['care', 'tricks', 'tasted', 'badges', 'best', 'count', 'visit'])
      s[k] = { ...base[k], ...(data[k] && typeof data[k] === 'object' ? data[k] : {}) };
    for (const k of ['hats', 'rooms', 'finds', 'diary']) if (!Array.isArray(s[k])) s[k] = base[k];
    for (const k of ['food', 'fun', 'energy', 'clean', 'love', 'health', 'growth', 'bond', 'coins', 'steps', 'seen'])
      if (!Number.isFinite(s[k])) s[k] = base[k];
    if (!COATS[s.coat]) s.coat = base.coat;
    if (!TRAITS[s.trait]) s.trait = base.trait;
    if (!HATS[s.hat]) s.hat = 'none';
    if (!ROOMS[s.room]) s.room = 'den';
    if (s.stage > 2 && !FORMS[s.form]) s.form = 'heart';
    return s;
  }

  function note(s, text, now = Date.now()) {
    s.diary.unshift({ at: now, text });
    s.diary.length = Math.min(s.diary.length, 60);
  }

  function badge(s, id, now) {
    if (s.badges[id]) return false;
    s.badges[id] = now || Date.now();
    s.coins += 20;
    note(s, `Earned the badge “${BADGES[id][0]}”.`, now);
    s.news = s.news || [];
    s.news.push(`Badge: ${BADGES[id][0]}. 20 coins!`);
    return true;
  }

  const level = s => 1 + Math.floor(Math.sqrt(s.bond / 12));

  function befriend(s, n, now) {
    const before = level(s);
    s.bond += n;
    s.love = clamp(s.love + n * 2);
    if (level(s) > before) {
      s.coins += 10;
      note(s, `Friendship reached level ${level(s)}.`, now);
      (s.news = s.news || []).push(`Friendship level ${level(s)}. 10 coins!`);
      if (level(s) >= 10) badge(s, 'friend', now);
    }
  }

  function grow(s, n, now) {
    if (!s.stage) return;
    s.growth += n;
    const next = s.growth >= 420 ? 3 : s.growth >= 110 ? 2 : 1;
    if (next <= s.stage) return;
    s.stage = next;
    if (next === 3) {
      s.form = Object.keys(s.care).sort((a, b) => s.care[b] - s.care[a])[0];
      note(s, `Grew up into a ${FORMS[s.form]}.`, now);
      badge(s, 'grown', now);
    } else note(s, 'Not a baby any more. New tricks to learn!', now);
    s.evolved = true;
  }

  // Energy regained per hour asleep: empty to full takes about 40 minutes.
  const restRate = s => s.trait === 'dozy' ? 180 : 150;
  const restLeft = s => Math.ceil((100 - s.energy) / restRate(s) * 60);   // minutes
  // Waking early always leaves enough energy to stay up for a while.
  function wake(s) { s.asleep = false; s.energy = Math.max(s.energy, 12); }

  // Move time forward. `away` is gentler and never lets a need hit the floor,
  // so a weekend off means a grumpy pet and not a disaster.
  function live(s, ms, now = Date.now(), away = false) {
    if (!s.stage || ms <= 0) return;
    let left = Math.min(ms, 72 * HOUR);
    let clock = now - left;
    while (left > 0) {
      const dt = Math.min(left, 10 * 60e3), h = dt / HOUR;
      left -= dt; clock += dt;
      const hour = new Date(clock).getHours(), night = hour >= 21 || hour < 7;
      if (away) s.asleep = night || (s.asleep ? s.energy < 90 : s.energy < 25);
      const k = away ? 0.45 : 1, low = away ? 18 : 0;
      const drop = (key, rate) => { if (s[key] > low) s[key] = Math.max(low, s[key] - rate * h * k); };
      drop('food', (s.trait === 'greedy' ? 11 : 9) * (s.asleep ? 0.4 : 1));
      if (s.asleep) s.energy = clamp(s.energy + restRate(s) * h);
      else {
        drop('fun', s.trait === 'cheeky' ? 13 : 10);
        drop('energy', s.trait === 'dozy' ? 9 : 7);
        drop('love', 4);
      }
      drop('clean', 4 + s.mess * 5);
      s.messIn -= s.asleep ? 0 : dt;
      if (s.messIn <= 0) { s.mess = Math.min(3, s.mess + 1); s.messIn = (3 + 2 * Math.random()) * HOUR; }
      const bad = [s.food, s.clean, s.energy].filter(v => v < 15).length;
      if (bad) { if (s.health > (away ? 35 : 5)) s.health -= 7 * bad * h * k; }
      else if (s.food > 40 && s.clean > 40) s.health = clamp(s.health + 5 * h);
      grow(s, 1.5 * h, clock);
    }
    if (!away && s.asleep && s.energy >= 100) { s.asleep = false; s.woke = true; }
  }

  const mood = s => {
    if (!s.stage) return 'egg';
    if (s.asleep) return 'sleep';
    if (s.health < 45) return 'sick';
    if (s.food < 25) return 'hungry';
    if (s.energy < 20) return 'tired';
    if (s.clean < 25) return 'dirty';
    if (s.fun < 25) return 'bored';
    if (s.love < 15) return 'sad';
    return (s.food + s.fun + s.energy + s.clean + s.love) / 5 > 65 ? 'happy' : 'calm';
  };

  function warm(s, n, now) {
    s.warmth = clamp(s.warmth + n);
    if (s.warmth < 100 || s.stage) return false;
    s.stage = 1;
    note(s, `${s.name} hatched!`, now);
    badge(s, 'hatched', now);
    return true;
  }

  // Each action returns { ok, say, why } for the screen to act out.
  function feed(s, id, now) {
    const f = FOODS[id];
    if (s.asleep) return { ok: false, say: 'Shh, asleep' };
    if (s.food > (s.trait === 'greedy' ? 99 : 94)) return { ok: false, say: 'Too full!' };
    if (s.coins < f.price) return { ok: false, say: `Needs ${f.price} coins` };
    s.coins -= f.price;
    const loved = id === s.loves, hated = id === s.hates;
    s.food = clamp(s.food + f.food * (hated ? 0.6 : 1));
    s.fun = clamp(s.fun + (f.fun || 0) + (loved ? 12 : hated ? -10 : 0));
    s.energy = clamp(s.energy + (f.energy || 0));
    s.messIn -= 0.6 * HOUR;
    const first = !s.tasted[id];
    s.tasted[id] = 1;
    if (first && loved) note(s, `Tried ${f.name.toLowerCase()} and adored it.`, now);
    if (first && hated) note(s, `Tried ${f.name.toLowerCase()}. Never again.`, now);
    befriend(s, loved ? 3 : 1, now);
    grow(s, 3, now);
    if (Object.keys(FOODS).every(k => s.tasted[k])) badge(s, 'gourmet', now);
    return { ok: true, say: loved ? 'My favourite!' : hated ? 'Bleugh!' : pick(['Yum!', 'Nom nom', 'Tasty!']), why: loved ? 'love' : hated ? 'yuck' : 'eat' };
  }

  function pet(s, amount, now) {
    const n = amount * (s.trait === 'cuddly' ? 1.6 : 1);
    s.love = clamp(s.love + n * 2);
    s.fun = clamp(s.fun + n);
    s.care.heart += n * 0.5;
    befriend(s, n * 0.4, now);
    grow(s, n * 0.3, now);
  }

  function wash(s, amount, now) {
    const was = s.clean;
    s.clean = clamp(s.clean + amount);
    if (was < 100 && s.clean >= 100) {
      s.count.baths++;
      befriend(s, 2, now); grow(s, 4, now);
      if (s.count.baths >= 10) badge(s, 'clean', now);
      return true;
    }
    return false;
  }

  function tidy(s, now) {
    if (!s.mess) return false;
    s.mess--; s.coins += 2; s.clean = clamp(s.clean + 6); grow(s, 1, now);
    return true;
  }

  function medicine(s, now) {
    if (s.health >= 70) return { ok: false, say: 'Not poorly!' };
    s.health = clamp(s.health + 45);
    note(s, 'Took medicine and felt better.', now);
    return { ok: true, say: 'Bleh… better!', why: 'yuck' };
  }

  // Tricks start unreliable and improve each time they are practised.
  function trick(s, id, now, r = Math.random) {
    if (s.asleep) return { ok: false, say: 'Shh, asleep' };
    if (s.stage < TRICKS[id].stage) return { ok: false, say: 'Too little for that' };
    if (s.energy < 10) return { ok: false, say: 'Too tired' };
    const skill = s.tricks[id] || 0;
    const ok = r() * 100 < 35 + skill * 0.65;
    s.tricks[id] = clamp(skill + (ok ? 9 : 14));
    s.energy = clamp(s.energy - 2);
    s.care.brainy += 2;
    grow(s, 2, now);
    if (ok) { s.fun = clamp(s.fun + 5); s.coins += 1; befriend(s, 1, now); }
    if (skill < 100 && s.tricks[id] >= 100) note(s, `Mastered “${TRICKS[id].name}”.`, now);
    if (Object.keys(TRICKS).every(k => s.tricks[k] >= 100)) badge(s, 'scholar', now);
    return { ok, say: ok ? pick(['Ta-da!', 'Did it!', 'Watch me!']) : pick(['Huh?', 'Like this?', 'Oops!']), why: ok ? 'trick' : 'confused' };
  }

  function played(s, game, score, now) {
    const coins = Math.min(30, Math.round(game === 'catch' ? score / 2 : score * 2));
    const record = score > s.best[game];
    if (record) s.best[game] = score;
    s.coins += coins;
    s.fun = clamp(s.fun + 25);
    s.energy = clamp(s.energy - 6);
    s.food = clamp(s.food - 3);
    s.care[game === 'catch' ? 'sporty' : 'brainy'] += 8;
    befriend(s, 3, now); grow(s, 8, now);
    if (game === 'catch' && score >= 25) badge(s, 'catcher', now);
    if (game === 'copy' && score >= 8) badge(s, 'echo', now);
    return { coins, record };
  }

  function walked(s, steps, now, r = Math.random) {
    steps = Math.floor(clamp(steps, 0, 60000));
    if (!steps) return null;
    const before = s.steps;
    s.steps += steps;
    const coins = Math.floor(steps / 100);
    s.coins += coins;
    s.fun = clamp(s.fun + steps / 60);
    s.care.sporty += steps / 100;
    befriend(s, Math.min(20, steps / 250), now);
    grow(s, Math.min(60, steps / 80), now);
    let found = null;
    if (Math.floor(s.steps / 1000) > Math.floor(before / 1000)) {
      found = pick(FINDS, r);
      s.finds.push(found);
    }
    note(s, `Walked ${steps.toLocaleString('en')} steps${found ? ` and found ${found}` : ''}.`, now);
    if (s.steps >= 5000) badge(s, 'walker', now);
    if (s.steps >= 50000) badge(s, 'trek', now);
    return { steps, coins, found };
  }

  function focused(s, minutes, now) {
    const coins = Math.round(minutes * 0.8);
    s.coins += coins; s.count.focus++; s.care.brainy += minutes / 3;
    befriend(s, 4, now); grow(s, minutes / 3, now);
    note(s, `Kept you company for ${minutes} minutes of focus.`, now);
    if (s.count.focus >= 5) badge(s, 'focus', now);
    return coins;
  }

  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function visit(s, now = Date.now()) {
    const today = dayKey(now);
    if (s.visit.day === today) return null;
    const d = new Date(now); d.setDate(d.getDate() - 1);
    s.visit.streak = s.visit.day === dayKey(d.getTime()) ? s.visit.streak + 1 : 1;
    s.visit.day = today;
    const coins = 8 + Math.min(7, s.visit.streak) * 2;
    s.coins += coins;
    if (s.visit.streak >= 7) badge(s, 'week', now);
    return { coins, streak: s.visit.streak };
  }

  function buy(s, kind, id) {
    const shop = kind === 'hat' ? HATS : ROOMS, owned = kind === 'hat' ? s.hats : s.rooms;
    if (!owned.includes(id)) {
      if (s.coins < shop[id].price) return { ok: false, say: `Needs ${shop[id].price} coins` };
      s.coins -= shop[id].price;
      owned.push(id);
    }
    s[kind] = id;
    return { ok: true, say: kind === 'hat' ? (id === 'none' ? 'Bare head!' : 'How do I look?') : 'Ooh, new place!', why: 'happy' };
  }

  const Life = { HOUR, FOODS, HATS, ROOMS, TRICKS, COATS, TRAITS, FORMS, BADGES, clamp, pick,
    newPet, revive, note, level, live, wake, restLeft, mood, warm, feed, pet, wash, tidy, medicine, trick,
    played, walked, focused, visit, buy };
  root.Life = Life;
  if (typeof module !== 'undefined') module.exports = Life;
})(typeof window !== 'undefined' ? window : globalThis);

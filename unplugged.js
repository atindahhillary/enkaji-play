// "With real things" mode: the same 13 games, played with beans, stones, cups, tins and the six bricks.
// The phone gathers the things, sets a challenge scaled to the level, speaks it, shows a picture, then checks
// the answer with big picture buttons (or Mama's 👍 / 🔁 for things the phone cannot see).
// Every spoken line is fixed, or fixed pieces plus numbers, so Sanau and a child can record them (UNPLUGGED_LINES).

const UGOT = new Set(); // games whose things were gathered this visit, so a level change skips the gather step
const uThings = (img, n) => `<div class="u-things">${Array.from({ length: n }, (_, i) => `<span class="drop-in" style="animation-delay:${i * 50}ms">${img}</span>`).join('')}</div>`;
const uDots = n => n > 0 && n <= 10 ? `<i class="u-dots" aria-hidden="true">${'●'.repeat(n)}</i>` : '';
const uNum = n => `<b>${n}</b>${uDots(n)}`;
const uOpts = (n, lo, hi) => shuffle([n, ...shuffle([n - 2, n - 1, n + 1, n + 2].filter(v => v >= lo && v <= hi)).slice(0, 2)]);
const uBtn = (ctl, html, fn) => { ctl.innerHTML = `<div class="row center"><button class="btn big pop">${html}</button></div>`; ctl.querySelector('button').onclick = fn; };
const uNext = (st, ctl, fn) => st.live() && uBtn(ctl, '▶ Next', () => { SND.play('tap'); fn(); });
const uReady = (ctl, fn) => uBtn(ctl, '✅ Ready', () => { SND.play('tap'); fn(); });
const uIco = img => img.replace('class="p3d"', 'class="p3d u-ico"');
// Run fn after a spoken line ends, unless something else has spoken since (a new tap moved the game on).
const uAfter = (st, p, fn) => { const id = talk.id; p.then(() => st.live() && talk.id === id && fn()); };
const U_SAFE = { small: 'Stay with your child. Small things are not for the mouth.', tin: 'Stay with your child. Use tins with smooth edges.' };

// Gather: tap-to-tick pictures of what to collect, spoken one by one.
function uGather(el, st, id, items, go, safe = 'small') {
  id += items.map(i => i.length + (i[2] || '')).join(); // a level that needs more things asks again
  if (UGOT.has(id)) return go();
  el.scrollIntoView({ behavior: 'smooth', block: 'start' }); // the stage sits below the fold on a phone
  st.hud('🧺', ''); st.kerri('think');
  st.arena.innerHTML = `<div class="u-gather">${items.map(([p, w, n], i) => `<button class="u-item pop" style="animation-delay:${i * 60}ms" aria-pressed="false" aria-label="${w}" data-w="${w}">${p}${n ? `<em>× ${n}</em>` : ''}<span>${w}</span></button>`).join('')}</div>
    ${safe ? `<p class="u-safe"><span aria-hidden="true">👩🏾‍👧 ${safe === 'tin' ? '🥫' : '🚫👄'}</span><b>${U_SAFE[safe]}</b></p>` : ''}
    <div class="row center"><button class="btn big u-go" data-go>▶ Let's play</button></div>`;
  st.say('🧺 <b>Gather</b> these things with your child. Tap each one when you have it.', [{ en: 'Gather these things with your child.' }, ...items.map(([, w]) => ({ en: w })), ...(safe ? [{ en: U_SAFE[safe] }] : []), { en: 'Tap each one when you have it.' }]);
  const all = [...el.querySelectorAll('.u-item')];
  all.forEach(b => b.onclick = () => {
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); restart(b, 'hop'); SND.play('tap');
    if (on && all.every(x => x.getAttribute('aria-pressed') === 'true')) { SND.play('yes'); restart(el.querySelector('[data-go]'), 'wiggle'); st.kerri('happy'); st.say('✅ Let’s play and learn!', [{ en: 'Let’s play and learn!' }]); }
    else talk([{ en: b.dataset.w }]);
  });
  el.querySelector('[data-go]').onclick = () => { UGOT.add(id); SND.play('pop'); go(); };
}

// Mama's verdict for things the phone cannot see.
function uJudge(ctl, ok, again, st, fresh) {
  ctl.innerHTML = `<div class="u-judge"><button class="u-yes pop" data-y aria-label="We did it">👍<span>We did it</span></button><button class="u-no pop" data-n aria-label="Try again">🔁<span>Try again</span></button></div>`;
  let used = false;
  ctl.querySelector('[data-y]').onclick = e => { if (used) return; used = true; ok(e.currentTarget); };
  ctl.querySelector('[data-n]').onclick = e => { if (used) return; restart(e.currentTarget, 'wiggle'); SND.play('no');
    // two "Try again" on one challenge: praise the effort and start a new one, so nobody gets stuck (st.miss lives across redraws)
    if (!fresh || (st.miss = (st.miss || 0) + 1) < 2) return again(); used = true; st.miss = 0; st.kerri('think'); uAfter(st, st.say('💪 Well tried! Let us play a new one.', [{ en: 'Well tried! Let us play a new one.' }]), fresh); };
}

// Big picture choices: the child taps what they counted or found.
function uPick(ctl, opts, right, label, win, wrong, aria = String, cls = '') {
  ctl.innerHTML = `<div class="choices u-choices ${cls}">${opts.map((o, i) => `<button class="pop" style="animation-delay:${i * 60}ms" data-i="${i}" aria-label="${aria(o)}">${label(o)}</button>`).join('')}</div>`;
  let done = false, miss = 0;
  ctl.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (done) return; const o = opts[+b.dataset.i];
    if (o === right) { done = true; b.classList.add('u-right'); SND.play('pop'); win(b); } else { restart(b, 'wiggle'); b.disabled = true; SND.play('no'); wrong && wrong(o);
      if (++miss >= 2) ctl.querySelector(`[data-i="${opts.indexOf(right)}"]`).classList.add('u-hint'); } // two misses: the right one glows
  });
}

// A won round: sounds, Kerri, star, level bead, praise, then the Next button.
async function uWin(st, api, at, msg, html, parts, ctl, next, sound = 'cheer') {
  SND.play(sound); st.kerri('happy'); st.win(); st.miss = 0; if (at) { burstAt(at); restart(at, 'hop'); }
  api.star(1, msg); api.played();
  ctl.innerHTML = '';
  const rest = st.k % 5 === 0; // a short sitting is enough for a 4-year-old: offer a rest every five wins
  await st.say(html + (rest ? ' 🌙 Rest now, or play one more.' : ''), rest ? [...parts, { en: 'Well done! Rest now, or play one more.' }] : parts);
  uNext(st, ctl, next);
}
const uOops = st => { st.kerri('think'); return st.say('Pole! Nearly there. <b>Jaribu tena</b>, unaweza!', [{ en: 'Pole! Nearly there.' }, { sw: 'Jaribu tena, unaweza!' }]); };

const STONE = p3d('hv-stone', 'stone'), BEAN = p3d('hv-bean', 'bean'), CUP = p3d('pic-cup', 'cup');

const UNPLUGGED_MOUNT = {
  // ---------- 1. Copy Koko's Tower: look, remember, build it with the real six bricks ----------
  copy(el, api) {
    const st = stage(el, 'koko', 's-home', 'Koko'), n = [2, 4, 6][api.tier - 1], secs = [6, 5, 4][api.tier - 1];
    let target;
    async function round(fresh) {
      if (fresh) target = shuffle(BRICKS.map(b => b.k)).slice(0, n);
      st.hud(api.tier); st.kerri('think');
      st.arena.innerHTML = `<div class="towers"><div class="tw"><div class="dtower" data-t></div><div class="cloth-cover" data-cover></div><small>🧱 Koko</small></div></div><div class="timer"><i data-timer></i></div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]'), T = el.querySelector('[data-t]');
      st.say('<b>Tadua!</b> Look at my tower. Remember the colours!', [{ maa: 'look' }, { en: 'Look at my tower. Remember the colours!' }]);
      for (const k of target) { if (!st.live()) return; T.insertAdjacentHTML('beforeend', brickEl(k, 'drop-in')); SND.play('brick'); await wait(260); }
      const bar = el.querySelector('[data-timer]'); bar.style.transition = `transform ${secs}s linear`; requestAnimationFrame(() => bar.style.transform = 'scaleX(0)');
      await wait(secs * 1000); if (!st.live()) return;
      el.querySelector('[data-cover]').classList.add('down'); SND.play('whoosh'); st.kerri('cheer');
      st.say('🧱 Now you build it with your <b>real bricks</b>! Bottom brick first.', [{ en: 'Now you build it! Bottom brick first.' }, { en: 'Build it with your real bricks.' }]);
      uBtn(ctl, '👀 Show', () => {
        el.querySelector('[data-cover]').classList.remove('down'); SND.play('whoosh');
        [...T.children].forEach((b, i) => { b.style.animationDelay = i * 50 + 'ms'; restart(b, 'hop'); });
        st.say('👀 Look! Is your tower the same?', [{ maa: 'look' }, { en: 'Is your tower the same?' }]);
        uJudge(ctl, b => uWin(st, api, b, '⭐ A perfect copy!', '<b>Sidai oleng!</b> A perfect copy. Hongera!', [{ maa: 'good' }, { en: 'Eeh! A perfect copy.' }, { sw: 'Hongera!' }], ctl, () => round(true)),
          () => uAfter(st, uOops(st), () => round(false)), st, () => round(true));
      });
    }
    uGather(el, st, 'copy', BRICKS.map(b => [brickEl(b.k), b.name.toLowerCase()]), () => round(true), '');
  },

  // ---------- 2. Count the Cattle: one stone for each cow, then count the stones ----------
  cattle(el, api) {
    const st = stage(el, 'mama', 's-dusk', 'Yeyo (Mama)'), max = [3, 5, 10][api.tier - 1];
    async function round() {
      const n = rnd(1, max); st.hud(api.tier); st.kerri('think');
      st.arena.innerHTML = `<div class="field"><div class="boma-fence"></div><div class="herd small-herd" data-h></div></div><div data-ctl></div>`;
      const H = el.querySelector('[data-h]'), ctl = el.querySelector('[data-ctl]');
      st.say('The <b>inkishu</b> are coming home! Watch them come in.', [{ en: 'The cows are coming home. Watch!' }]);
      for (let i = 0; i < n; i++) { if (!st.live()) return; H.insertAdjacentHTML('beforeend', `<span class="hc walk-in-h">${cowImg(COATS[i % COATS.length].c)}</span>`); if (i % 2 === 0) SND.play('bell'); await wait(420); }
      await wait(400); if (!st.live()) return;
      st.say(`${uIco(STONE)} Put <b>one stone</b> for each cow. Count with your child: <b>Nabo, Are, Uni...</b>`, [{ en: 'Put one stone for each cow.' }, { en: 'Count them with your child.' }]);
      uReady(ctl, () => {
        H.classList.add('u-gone'); SND.play('moo');
        st.say('🐄 The cows are in the boma. <b>Count your stones.</b> How many cows came home?', [{ en: 'Count your stones.' }, { en: 'So, how many cows came home?' }]);
        uPick(ctl, uOpts(n, 1, 10), n, uNum, b => {
          H.classList.remove('u-gone'); const w = NUMBERS[n - 1]; api.bump('cattle', 5, 'cattle');
          uWin(st, api, b, `⭐ ${w.maa}! ${w.sw}! ${w.en}!`, `<b>${w.maa}!</b> ${w.sw}! ${w.en} cows are home. <b>Sidai oleng!</b>`, [{ maa: 'n' + n }, { sw: w.sw + '!' }, { maa: 'good' }], ctl, round, 'moo');
        }, () => st.say('Count the stones again.', [{ sw: 'Hesabu tena.' }]));
      });
    }
    uGather(el, st, 'cattle', [[STONE, 'stones', 10]], round);
  },

  // ---------- 3. Mama's Collar: copy the bead pattern on a real string, then pick the next bead ----------
  beads(el, api) {
    const st = stage(el, 'mama', 's-shade', 'Yeyo (Mama)');
    const C = ['#E53935', '#ffffff', '#1E88E5', '#FDD835', '#43A047', '#FB8C00'];
    const NAME = { '#E53935': 'red', '#ffffff': 'white', '#1E88E5': 'blue', '#FDD835': 'yellow', '#43A047': 'green', '#FB8C00': 'orange' };
    const kind = ['AB', 'AAB', 'ABC'][api.tier - 1];
    function round() {
      st.hud(api.tier); st.kerri('think');
      const cols = shuffle(C).slice(0, 3), unit = kind.split('').map(ch => cols[ch.charCodeAt(0) - 65]), n = unit.length * 3 + 1;
      const seq = Array.from({ length: n }, (_, i) => unit[i % unit.length]), gap = api.tier === 3 ? rnd(2, n - 3) : n - 1, ans = seq[gap];
      const opts = shuffle([ans, ...shuffle(C.filter(c => c !== ans)).slice(0, 2)]);
      st.arena.innerHTML = `<div class="u-string">${seq.map((c, i) => `<span class="u-bead ${i === gap ? 'q' : 'drop-in'}" style="${i === gap ? '' : `background:${c};animation-delay:${i * 45}ms`}">${i === gap ? '?' : ''}</span>`).join('')}</div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]');
      seq.forEach((_, i) => i < 6 && setTimeout(() => st.live() && SND.play('clink'), i * 90));
      st.say('📿 Put your <b>isaen</b> (beads) on a string, like the picture.', [{ en: 'Put your beads on a string, like the picture.' }, { maa: 'beads' }]);
      uReady(ctl, () => {
        st.say('Which bead comes next? Tap it, then put it on your string.', [{ en: 'Which bead comes next?' }]);
        ctl.innerHTML = `<div class="bowl">${opts.map(c => `<button class="bbead" style="background:${c}" data-c="${c}" aria-label="${NAME[c]} bead"></button>`).join('')}</div>`;
        let done = false;
        ctl.querySelectorAll('.bbead').forEach(b => b.onclick = () => {
          if (done) return;
          if (b.dataset.c !== ans) { restart(b, 'wiggle'); SND.play('no'); st.say('That bead does not fit. Say the pattern out loud with me.', [{ en: 'Say the pattern out loud with me.' }]); return; }
          done = true; const slot = el.querySelector('.u-bead.q'); slot.classList.remove('q'); slot.textContent = ''; slot.style.background = ans; restart(slot, 'snap'); SND.play('clink');
          el.querySelectorAll('.u-bead').forEach((x, i) => { x.style.animationDelay = i * 40 + 'ms'; restart(x, 'hop'); });
          api.bump('beads', 5, 'beads');
          uWin(st, api, slot, '⭐ Beautiful beadwork!', '<b>Sidai oleng!</b> Hongera! The pattern goes round and round.', [{ maa: 'good' }, { sw: 'Hongera!' }], ctl, round);
        });
      });
    }
    uGather(el, st, 'beads', [[p3d('pic-beads', 'beads'), 'beads'], ['🧵', 'a string']], round);
  },

  // ---------- 4. Colour Hunt: find real things of the colours Mama asks for ----------
  colour(el, api) {
    const st = stage(el, 'mama', 's-market', 'Yeyo (Mama)'), n = api.tier;
    function round() {
      st.hud(api.tier); st.kerri('think');
      const want = shuffle(BRICKS).slice(0, n);
      st.arena.innerHTML = `<div class="u-swatches">${want.map(c => `<button class="u-swatch pop" style="--cc:${c.hex}" data-k="${c.k}" aria-pressed="false" aria-label="${c.name}"></button>`).join('')}</div><div class="u-basket" aria-hidden="true">🧺</div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]'), ask = want.flatMap(c => [{ en: 'Find something ' + c.name.toLowerCase() + '.' }, { maa: BRICK_MAA[c.k] }]);
      st.say(`🔎 Find something <b>${want.map(c => c.name.toLowerCase()).join(', ')}</b> at home. Put it in the basket. <button class="listen" data-again aria-label="Hear again">🔊</button>`, [...ask, { en: 'Put it in the basket.' }]);
      el.querySelector('[data-again]').onclick = () => talk(ask);
      el.querySelectorAll('.u-swatch').forEach(b => b.onclick = () => {
        if (b.getAttribute('aria-pressed') === 'true') return;
        const c = BRICK[b.dataset.k]; b.setAttribute('aria-pressed', true); restart(b, 'hop'); SND.play('pop'); talk([{ en: c.name.toLowerCase() }, { maa: BRICK_MAA[c.k] }]);
        if ([...el.querySelectorAll('.u-swatch')].every(x => x.getAttribute('aria-pressed') === 'true')) {
          restart(el.querySelector('.u-basket'), 'squash');
          st.say('👀 Mama, look in the basket. Are the colours right?', [{ en: 'Mama, look in the basket. Are the colours right?' }]);
          uJudge(ctl, x => { api.bump('colour', 6, 'colour'); uWin(st, api, x, '⭐ Colours found!', '<b>Sidai oleng!</b> Asante sana!', [{ maa: 'good' }, { sw: 'Asante sana!' }], ctl, round); },
            () => { el.querySelectorAll('.u-swatch').forEach(x => x.setAttribute('aria-pressed', false)); ctl.innerHTML = ''; uAfter(st, uOops(st), () => talk(ask)); }, st, round);
        }
      });
    }
    uGather(el, st, 'colour', [['🧺', 'a basket']], round, '');
  },

  // ---------- 5. Ruth's Market: pay with real coins or bottle tops, then tap the same coins ----------
  market(el, api) {
    const st = stage(el, 'ruth', 's-stall', 'Ruth');
    const L1 = [['🍬', 'Sweet (pipi)', 2], ['🧅', 'Onion', 5], ['🍅', 'Tomato', 10], ['🍩', 'Mandazi', 10], ['🍌', 'Banana', 5], ['🧂', 'Salt', 10]];
    const L2 = [['🥚', 'Egg', 15], ['🍵', 'Tea leaves', 20], ['🌽', 'Roast maize', 20], ['🥛', 'Cup of milk', 30], ['🍚', 'Cup of sugar', 25]];
    let wins = [0, 2, 3][api.tier - 1], last;
    function round() {
      st.kerri('think');
      const big = wins >= 3, coins = big ? [1, 5, 10, 20] : [1, 5], item = pickNew(big ? [...L1, ...L2] : L1, last); last = item;
      const [icon, name, price] = item; let paid = [], busy = false;
      st.hud(api.tier);
      st.arena.innerHTML = `<div class="stall"><div class="awning"></div><div class="goods"><span class="item float">${icon}</span><span class="price-tag">KSh ${price}</span></div><div class="tray" data-tray></div></div>
        <h3 class="center">🪙 <span data-sum>0</span> / ${price}</h3>
        <div class="coins">${coins.map(c => `<button class="coin ${c >= 10 ? 's' : ''}" data-c="${c}" aria-label="${c} shillings">${c}<small>KSh</small></button>`).join('')}</div>
        <div class="row center" data-ctl><button class="btn alt" data-back aria-label="Take back coins">↩</button><button class="btn" data-pay>🤝 Pay Ruth</button></div>`;
      st.say(`Karibu! <b>${name}</b> is <b>${price}</b> shillings. 🪙 Give me the real coins, then tap the same coins here.`, [{ en: `Karibu! ${name} is ${price} shillings.` }, { en: 'Give Ruth the real coins. Then tap the same coins here.' }]);
      const tray = el.querySelector('[data-tray]'), sumEl = el.querySelector('[data-sum]'), sum = () => paid.reduce((a, b) => a + b, 0);
      const upd = () => { const s = sum(); sumEl.textContent = s; restart(sumEl, 'pop'); sumEl.style.color = s > price ? 'var(--red)' : s === price ? '#1B5E20' : 'var(--brand)'; };
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
        if (busy) return; const v = +b.dataset.c; SND.play('coin'); paid.push(v); upd();
        tray.insertAdjacentHTML('beforeend', `<span class="mini-coin ${v >= 10 ? 's' : ''} pop">${v}</span>`);
        if (sum() > price) {
          busy = true; await wait(600); if (!st.live()) return;
          st.say('Aii, that is too much! Here is your coin back.', [{ en: 'Aii, that is too much!' }, { en: 'Here is your coin back.' }]);
          paid.pop(); tray.lastElementChild?.remove(); SND.play('no'); upd(); busy = false;
        } else if (sum() === price) st.say('Sawa sawa! Exactly right. Now press <b>Pay Ruth</b>.', [{ en: 'Sawa sawa! Exactly right.' }, { en: 'Now press Pay Ruth.' }]);
      });
      el.querySelector('[data-back]').onclick = () => { if (busy) return; paid = []; tray.innerHTML = ''; upd(); SND.play('whoosh'); };
      el.querySelector('[data-pay]').onclick = () => {
        if (busy) return; const s = sum();
        if (s !== price) { restart(el.querySelector('[data-pay]'), 'wiggle'); SND.play('no'); st.say(s < price ? `Not yet. We need <b>${price - s}</b> more.` : 'Aii, that is too much!', [{ en: s < price ? `Not yet. We need ${price - s} more.` : 'Aii, that is too much!' }]); return; }
        busy = true; SND.play('coin'); restart(el.querySelector('.item'), 'hop'); wins++; api.bump('market', 4, 'market');
        uWin(st, api, el.querySelector('.stall'), '⭐ Asante! Exact money!', '<b>Asante sana!</b> Karibu tena!', [{ sw: 'Asante sana! Karibu tena!' }], el.querySelector('[data-ctl]'), round);
      };
    }
    uGather(el, st, 'market', [['🪙', 'coins or bottle tops', 20], ['🧺', 'a basket']], round);
  },

  // ---------- 6. Code the Cow: lay real arrow cards on the floor, then tap the same arrows to run ----------
  code(el, api) {
    const st = stage(el, 'naserian', 's-grass', 'Naserian');
    const DIR = { up: [0, -1, '⬆️'], down: [0, 1, '⬇️'], left: [-1, 0, '⬅️'], right: [1, 0, '➡️'] };
    const level = [1, 3, 5][api.tier - 1], key = (x, y) => x + ',' + y;
    let prog = [], map, busy = false;
    function makeMap() {
      const n = level < 3 ? 4 : 5;
      for (;;) {
        const start = [0, n - 1], goal = [rnd(Math.ceil(n / 2), n - 1), rnd(0, Math.floor(n / 2))], trees = new Set();
        while (trees.size < level - 1) { const t = [rnd(0, n - 1), rnd(0, n - 1)]; if (key(...t) !== key(...start) && key(...t) !== key(...goal)) trees.add(key(...t)); }
        // Breadth-first search: only keep fields the cow can actually solve.
        const seen = new Set([key(...start)]), q = [start];
        while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of Object.values(DIR)) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (nx >= 0 && ny >= 0 && nx < n && ny < n && !trees.has(k) && !seen.has(k)) { seen.add(k); q.push([nx, ny]); } } }
        if (seen.has(key(...goal))) return { n, start, goal, trees };
      }
    }
    const place = (x, y, anim = true) => { const c = el.querySelector('[data-cow]'); if (!c) return; c.style.transition = anim ? 'transform .38s cubic-bezier(.2,.8,.3,1.2)' : 'none'; c.style.transform = `translate(${x * 100}%, ${y * 100}%)`; };
    function round(fresh = true) {
      busy = false; prog = []; if (fresh) map = makeMap(); st.hud(api.tier); st.kerri('think');
      const { n, start, goal, trees } = map; let cells = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells += `<div class="cell">${trees.has(key(x, y)) ? '<span class="tree sway2">🌳</span>' : key(x, y) === key(...goal) ? '<span class="trough">💧</span>' : ''}</div>`;
      st.arena.innerHTML = `<div class="grid-wrap"><div class="cgrid" style="--n:${n}">${cells}<div class="cow-tok" data-cow>${cowImg('#8d5524')}</div></div></div>
        <div class="program" data-prog aria-label="Your code"></div><div data-ctl></div>`;
      place(...start, false);
      st.say('🐄 The cow is thirsty! Lay your <b>arrow cards</b> on the floor to reach the <b>enkare</b> (water).', [{ en: 'The cow is thirsty! Give her steps to reach the water.' }, { maa: 'water' }, { en: 'Lay your arrow cards on the floor.' }]);
      uReady(el.querySelector('[data-ctl]'), program);
    }
    function program() {
      const ctl = el.querySelector('[data-ctl]'), P = el.querySelector('[data-prog]');
      st.say('👆 Now tap the same arrows, in the same order. Then press ▶.', [{ en: 'Now tap the same arrows, in the same order.' }]);
      ctl.innerHTML = `<div class="cards">${Object.entries(DIR).map(([k, d]) => `<button class="card-btn" data-d="${k}" aria-label="${k}">${d[2]}</button>`).join('')}</div>
        <div class="row center"><button class="btn alt" data-undo aria-label="Undo">↩</button><button class="btn big" data-run aria-label="Run code">▶</button></div>`;
      const draw = () => { P.innerHTML = prog.map(d => `<span class="pcard pop">${DIR[d][2]}</span>`).join(''); };
      ctl.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { if (busy || prog.length >= 14) return; prog.push(b.dataset.d); SND.play('tap'); draw(); });
      ctl.querySelector('[data-undo]').onclick = () => { if (busy) return; prog.pop(); draw(); place(...map.start); SND.play('tap'); };
      ctl.querySelector('[data-run]').onclick = run;
    }
    async function run() {
      if (busy || !prog.length) return; busy = true;
      const { n, start, goal, trees } = map; let [x, y] = start; place(x, y, false); await wait(150);
      const cards = el.querySelectorAll('.pcard'), cowEl = el.querySelector('[data-cow]');
      cards.forEach(c => c.classList.remove('bug'));
      for (let i = 0; i < prog.length; i++) {
        if (!st.live()) return;
        cards.forEach(c => c.classList.remove('now')); cards[i].classList.add('now');
        const [dx, dy] = DIR[prog[i]], nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n || trees.has(key(nx, ny))) {
          cards[i].classList.add('bug'); restart(cowEl, 'wiggle'); SND.play('no'); st.kerri('think');
          st.say(`🐞 Pole! A <b>bug</b> at card ${i + 1}. Fix your cards on the floor and run again.`, [{ en: 'Pole! A bug. Fix the code and run again.' }]);
          busy = false; return;
        }
        x = nx; y = ny; place(x, y); SND.play('step'); await wait(450);
      }
      if (key(x, y) === key(...goal)) {
        restart(cowEl, 'hop'); api.bump('code', 3, 'coder');
        uWin(st, api, cowEl, '⭐ You coded the cow to the water!', '<b>Sidai oleng!</b> Your code worked. That is what programmers do!', [{ maa: 'good' }, { en: 'Your code worked! That is what programmers do!' }], el.querySelector('[data-ctl]'), () => round(true), 'moo');
      } else { st.kerri('think'); SND.play('no'); st.say('The cow is still thirsty. Add more cards.', [{ en: 'The cow is still thirsty. Add more steps.' }]); busy = false; }
    }
    uGather(el, st, 'code', [['⬆️➡️', 'arrow cards', 16], [STONE, 'a stone for the cow'], [p3d('pic-water', 'water'), 'a cup of water']], () => round(true));
  },

  // ---------- 7. Silabi: clap each part of the word, one bean per clap ----------
  silabi(el, api) {
    const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)');
    let last;
    function round() {
      st.hud(api.tier); st.kerri('think');
      const w = pickNew(WORDS_SW.filter(x => api.tier === 1 ? x.s.length === 2 : true), last); last = w;
      st.arena.innerHTML = `<div class="word-pic">${pic(w.pic)}</div><div data-beans></div><div class="row center"><button class="listen" data-hear aria-label="Hear again">🔊 👏</button></div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]');
      el.querySelector('[data-hear]').onclick = () => talk([{ sw: w.w }, { sw: w.s.join(', ') }]);
      st.say('👏 Clap for each part of the word. Put <b>one bean</b> for each clap.', [{ sw: w.w }, { en: 'Clap for each part of the word. Put one bean for each clap.' }, { sw: w.s.join(', ') }]);
      const won = b => { api.bump('readers', 8, 'reader'); uWin(st, api, b, `⭐ ${w.w}!`, `<b>Hongera!</b> ${w.s.join(' + ')} = <b>${w.w}</b> (${w.en}).`, [{ sw: `Hongera! ${w.w}.` }], ctl, round); };
      uReady(ctl, () => {
        st.say('👏 How many claps? Count your beans.', [{ en: 'How many claps? Count your beans.' }]);
        uPick(ctl, uOpts(w.s.length, 1, 4), w.s.length, uNum, b => {
          el.querySelector('[data-beans]').innerHTML = uThings(BEAN, w.s.length);
          if (api.tier < 3) return won(b);
          const opts = shuffle([w.s[0], ...shuffle(['ka', 'pi', 'lo', 'ne', 'ru', 'se', 'wa', 'bo'].filter(x => !w.s.includes(x))).slice(0, 2)]);
          st.say('☝️ Which part comes first?', [{ en: 'Which part comes first?' }, { sw: w.w }]);
          uPick(ctl, opts, w.s[0], s => `<span class="u-syl">${s}</span>`, won, s => talk([{ sw: s }]));
        }, () => st.say('Karibu! Sikiliza tena.', [{ sw: 'Karibu! Sikiliza tena.' }, { sw: w.s.join(', ') }]));
      });
    }
    uGather(el, st, 'silabi', [[BEAN, 'beans', 4]], round);
  },

  // ---------- 8. Letter Sounds: pick up the real thing that starts with the letter ----------
  letters(el, api) {
    const st = stage(el, 'naserian', 's-grass', 'Naserian');
    const REAL = [{ w: 'cup', pic: 'cup' }, { w: 'beads', pic: 'beads' }, { w: 'maize', pic: 'maize' }, { w: 'water', pic: 'water' }, { w: 'drum', pic: 'drum' }];
    let last;
    function round() {
      st.hud(api.tier); st.kerri('think');
      const t = pickNew(REAL, last); last = t; const L = t.w[0].toUpperCase();
      const opts = shuffle([t, ...shuffle(REAL.filter(x => x !== t)).slice(0, [1, 2, 4][api.tier - 1])]);
      st.arena.innerHTML = `<div class="big-letter">${t.w[0]}<small>${L}</small></div><div class="row center"><button class="listen" data-hear aria-label="Hear again">🔊</button></div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]'), ask = [{ en: `Find the thing that starts with the letter ${L}.` }];
      el.querySelector('[data-hear]').onclick = () => talk(ask);
      st.say(`🔎 Find the thing that starts with <b>${t.w[0]}</b>. Pick it up and show Mama!`, [...ask, { en: 'Pick it up and show Mama!' }]);
      uReady(ctl, () => {
        st.say('👆 What did you find? Tap its picture.', [{ en: 'What did you find? Tap its picture.' }]);
        uPick(ctl, opts, t, o => `${pic(o.pic)}<span>${o.w}</span>`, b => {
          api.bump('readers', 8, 'reader');
          uWin(st, api, b, `⭐ ${t.w[0]} for ${t.w}!`, `Yes! <b>${t.w[0]}</b> is for <b>${t.w}</b>.`, [{ en: `Yes! ${L} is for ${t.w}.` }], ctl, round);
        }, o => talk([{ en: `That is ${o.w}. ${o.w} starts with ${o.w[0].toUpperCase()}.` }]), o => o.w, 'u-pics');
      });
    }
    uGather(el, st, 'letters', REAL.map(r => [pic(r.pic), r.w]), round);
  },

  // ---------- 9. Mama's Firewood: tie real sticks into bundles of ten ----------
  firewood(el, api) {
    const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)'), max = [29, 59, 99][api.tier - 1];
    function round() {
      st.hud(api.tier); st.kerri('think');
      const n = rnd(11, max), T = Math.floor(n / 10), O = n % 10;
      st.arena.innerHTML = `<div class="target-num">${n}</div><div class="wood"><div class="wood-col"><b>🪢 10</b><div class="bundles" data-tens></div></div><div class="wood-col"><b>1</b><div class="sticks" data-ones></div></div></div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]'), tens = T === 1 ? 'ten' : 'tens', hint = () => st.say(`${n} is <b>${T}</b> ${tens} and <b>${O}</b> ones.`, [{ en: `${n} is ${T} ${tens} and ${O} ones.` }]);
      st.say(`Mama needs <b>${n}</b> sticks for the fire. 🪢 Tie <b>bundles of ten</b>, then add single sticks.`, [{ en: `Mama needs ${n} sticks for the fire.` }, { sw: `Vijiti ${swNum(n)}.` }, { en: 'Tie bundles of ten, then add single sticks.' }]);
      uReady(ctl, () => {
        st.say('🪢 How many bundles of ten?', [{ en: 'How many bundles of ten?' }]);
        uPick(ctl, uOpts(T, 1, 9), T, uNum, () => {
          el.querySelector('[data-tens]').innerHTML = uThings(BUNDLE, T); SND.play('brick');
          st.say('🥢 How many single sticks?', [{ en: 'How many single sticks?' }]);
          uPick(ctl, uOpts(O, 0, 9), O, uNum, b => {
            el.querySelector('[data-ones]').innerHTML = uThings(STICK, O); api.bump('counters', 8, 'counter');
            uWin(st, api, b, `⭐ ${T} ${tens} and ${O} ones make ${n}!`, `<b>Sidai oleng!</b> ${T} ${tens} and ${O} ones make <b>${n}</b>. ${swNum(n)}!`, [{ maa: 'good' }, { en: `${T} ${tens} and ${O} ones make ${n}.` }, { sw: swNum(n) }], ctl, round);
          }, hint);
        }, hint);
      });
    }
    uGather(el, st, 'firewood', [[STICK, 'sticks', 30], ['🧵', 'a string']], round);
  },

  // ---------- 10. The Herd Comes and Goes: stones are cows, add and take away ----------
  herd(el, api) {
    const st = stage(el, 'naserian', 's-dusk', 'Naserian'), max = [10, 10, 20][api.tier - 1];
    const COWS = ['#8d5524', '#f2efe6', '#2b1d16', '#c1592c', '#9e9e9e'];
    function round() {
      st.hud(api.tier); st.kerri('think');
      const add = Math.random() < .5, a = add ? rnd(1, max - 2) : rnd(3, max), b = add ? rnd(1, Math.min(9, max - a)) : rnd(1, Math.min(9, a - 1)), ans = add ? a + b : a - b;
      st.arena.innerHTML = `<div class="field"><div class="boma-fence"></div><div class="herd small-herd" data-h>${Array.from({ length: a }, (_, i) => `<span class="hc drop-in">${cowImg(COWS[i % 5])}</span>`).join('')}</div></div><div class="sum-line" data-sum></div><div data-ctl></div>`;
      const H = el.querySelector('[data-h]'), ctl = el.querySelector('[data-ctl]'), sum = el.querySelector('[data-sum]');
      st.say(`There are <b>${a}</b> cows in the boma. Put <b>${a}</b> stones in a line.`, [{ en: `There are ${a} cows in the boma.` }, ...(a <= 10 ? [{ maa: 'n' + a }] : []), { en: `Put ${a} stones in a line.` }]);
      uReady(ctl, async () => {
        ctl.innerHTML = '';
        if (add) {
          st.say(`<b>${b}</b> more cows come home! Add <b>${b}</b> more stones.`, [{ en: `${b} more cows come home!` }, { en: `Add ${b} more stones.` }]);
          for (let i = 0; i < b; i++) { if (!st.live()) return; H.insertAdjacentHTML('beforeend', `<span class="hc walk-in-h">${cowImg(COWS[(a + i) % 5])}</span>`); SND.play('bell'); await wait(350); }
        } else {
          st.say(`<b>${b}</b> cows go to the river to drink. Take away <b>${b}</b> stones.`, [{ en: `${b} cows go to the river to drink.` }, { en: `Take away ${b} stones.` }]);
          const all = [...H.children];
          for (let i = 0; i < b; i++) { if (!st.live()) return; all[all.length - 1 - i].classList.add('walk-out-h'); SND.play('moo'); await wait(380); }
        }
        if (!st.live()) return;
        sum.innerHTML = `${a} ${add ? '+' : '−'} ${b} = <b>?</b>`;
        uReady(ctl, () => {
          H.classList.add('u-gone');
          st.say('🪨 Count your stones. How many cows are in the boma now?', [{ en: 'Count your stones.' }, { en: 'How many cows are in the boma now?' }]);
          uPick(ctl, uOpts(ans, 0, 20), ans, uNum, btn => {
            H.classList.remove('u-gone'); sum.innerHTML = `${a} ${add ? '+' : '−'} ${b} = <b>${ans}</b>`; api.bump('counters', 8, 'counter');
            uWin(st, api, btn, `⭐ ${a} ${add ? '+' : '-'} ${b} = ${ans}`, `<b>Sidai oleng!</b> ${a} ${add ? 'plus' : 'take away'} ${b} is <b>${ans}</b>.`, [{ maa: 'good' }, { en: `${a} ${add ? 'plus' : 'take away'} ${b} is ${ans}.` }], ctl, round);
          }, () => st.say('Count the stones again.', [{ sw: 'Hesabu tena.' }]));
        });
      });
    }
    uGather(el, st, 'herd', [[STONE, 'stones', max]], round);
  },

  // ---------- 11. Sort the Harvest: mix real beans, maize and stones, sort into bowls, count each bowl ----------
  harvest(el, api) {
    const st = stage(el, 'mama', 's-shade', 'Yeyo (Mama)');
    function round() {
      st.hud(api.tier); st.kerri('think');
      const kinds = api.tier < 2 ? ['bean', 'maize'] : ['bean', 'maize', 'stone'], total = 4 + api.tier * 2;
      const counts = Object.fromEntries(kinds.map(k => [k, 1]));
      for (let i = kinds.length; i < total; i++) counts[kinds[rnd(0, kinds.length - 1)]]++;
      const mix = shuffle(kinds.flatMap(k => Array(counts[k]).fill(HARVEST[k].svg)));
      st.arena.innerHTML = `<div class="u-tray">${mix.map((s, i) => `<span class="drop-in" style="animation-delay:${i * 50}ms">${s}</span>`).join('')}</div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]');
      st.say('🫘 Put these on a tray and mix them up. Then help Mama sort the harvest!', [{ en: 'Put these on a tray and mix them up.' }, { en: 'Help Mama sort the harvest! Put each one in its own basket.' }]);
      let q = 0;
      const ask = () => {
        if (!st.live()) return;
        if (q >= kinds.length) { api.bump('together', 5, 'together'); return uWin(st, api, el.querySelector('.u-tray'), '⭐ The harvest is sorted!', `<b>Sidai oleng!</b> ${kinds.map(k => `${counts[k]} ${HARVEST[k].t}`).join(', ')}.`, [{ maa: 'good' }, { en: 'Well done!' }], ctl, round); }
        const k = kinds[q], c = counts[k];
        st.say(`${uIco(basketSVG(k))} How many <b>${HARVEST[k].t}</b> are in the basket?`, [{ en: `How many ${HARVEST[k].t} are in the basket?` }]);
        uPick(ctl, uOpts(c, 1, 10), c, uNum, () => { st.say(`<b>${c}</b> ${HARVEST[k].t}!`, [{ maa: 'n' + c }]); q++; setTimeout(ask, 1100); }, () => st.say('Count again.', [{ sw: 'Hesabu tena.' }]));
      };
      uReady(ctl, ask);
    }
    uGather(el, st, 'harvest', [[BEAN, 'beans', 4], [p3d('hv-maize', 'maize'), 'maize', 4], ...(api.tier > 1 ? [[STONE, 'stones', 4]] : []), ['🥣', 'three baskets or bowls']], round);
  },

  // ---------- 12. Milking Time: pour water for milk into real cups, tap a cup for each one, then stop ----------
  milk(el, api) {
    const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)'), max = api.tier === 1 ? 5 : 10;
    const cupsHTML = (n, fills = []) => Array.from({ length: n }, (_, i) => `<button class="cup" data-i="${i}" aria-label="cup ${i + 1}"><i style="height:${fills[i] || 0}%"></i></button>`).join('');
    let rounds = 0;
    function round() {
      rounds++; st.kerri('think');
      if (api.tier > 1 && rounds % 3 === 0) return compare();
      const n = rnd(2, max); let filled = 0;
      st.hud(api.tier);
      st.arena.innerHTML = `<div class="u-need" aria-hidden="true">🥛 ${uNum(n)}</div><div class="milk-scene"><div class="u-cow">${cowImg('#f2efe6', 'cow')}</div><div class="cups">${cupsHTML(max)}</div></div><div data-ctl></div>`;
      const ctl = el.querySelector('[data-ctl]'), cups = [...el.querySelectorAll('.cup')];
      st.say(`Mama needs <b>${n}</b> cups of <b>kule</b> (milk). 🫗 Pour water in a real cup, then tap a cup here. Stop at <b>${n}</b>!`, [{ en: `Mama needs ${n} cups of milk.` }, { maa: 'milk' }, { en: 'Pour water in a real cup. Then tap a cup here.' }]);
      cups.forEach((c, i) => c.onclick = () => {
        if (i === filled - 1) { c.classList.remove('full'); filled--; SND.play('whoosh'); return; } // tap the last full cup to pour it back
        if (filled >= max) return;
        cups[filled].classList.add('full'); restart(cups[filled], 'squash'); filled++; SND.play('pop');
        const w = NUMBERS[filled - 1]; st.say(`<b>${w.maa}</b> · ${w.sw} · ${w.en}`, [{ maa: 'n' + filled }]);
      });
      ctl.innerHTML = '<div class="row center"><button class="btn big" data-done>✋ Stop!</button></div>';
      ctl.querySelector('[data-done]').onclick = () => {
        if (filled === n) {
          cups.forEach(c => c.onclick = null); cups.slice(0, n).forEach((c, i) => { c.style.animationDelay = i * 60 + 'ms'; restart(c, 'hop'); }); api.bump('together', 5, 'together');
          uWin(st, api, el.querySelector('.cups'), `⭐ ${n} cups, exactly!`, `<b>Sidai oleng!</b> ${n} cups, exactly what Mama needed. You stopped at the right time!`, [{ maa: 'good' }, { en: `${n}, exactly! You stopped at the right time!` }], ctl, round, 'moo');
        } else if (filled < n) { restart(ctl.querySelector('[data-done]'), 'wiggle'); SND.play('no'); st.say(`Not yet! We need <b>${n - filled}</b> more.`, [{ en: `Not yet. We need ${n - filled} more.` }]); }
        else { cups.slice(n, filled).forEach(c => restart(c, 'wiggle')); SND.play('no'); st.say(`Too many! Mama asked for <b>${n}</b>. Pour some back.`, [{ en: `Too many! Mama asked for ${n}. Pour some back.` }]); }
      };
    }
    // More or less: the child pours two real cups and points; Mama judges.
    function compare() {
      st.hud('⚖️', '');
      const ask = api.tier === 3 && Math.random() < .5 ? 'less' : 'more';
      st.arena.innerHTML = `<div class="cups big-cups">${cupsHTML(2, [30, 85])}</div><div data-ctl></div>`;
      el.querySelectorAll('.cup').forEach(c => { c.classList.add('full-auto'); c.disabled = true; });
      const ctl = el.querySelector('[data-ctl]');
      st.say('🫗 Pour a little water in one cup, and a lot in the other.', [{ en: 'Pour a little water in one cup, and a lot in the other.' }]);
      uReady(ctl, () => {
        st.say(`👉 Which cup has <b>${ask}</b> milk? Point to it!`, [{ en: `Which cup has ${ask} milk?` }]);
        uJudge(ctl, b => { api.bump('together', 5, 'together'); uWin(st, api, b, `⭐ That cup has ${ask}!`, `Yes! That cup has <b>${ask}</b> milk.`, [{ en: `Yes! That cup has ${ask} milk.` }], ctl, round); },
          () => st.say('Look again. Compare the milk.', [{ en: 'Look again. Compare the milk.' }]), st, round);
      });
    }
    uGather(el, st, 'milk', [[CUP, 'cups', max], [p3d('pic-water', 'water'), 'a jug of water']], round, '');
  },

  // ---------- 13. Drum Echo: the phone drums, the child echoes it on real tins, Mama judges ----------
  drum(el, api) {
    const st = stage(el, 'mama', 's-dusk', 'Yeyo (Mama)'), len = [2, 4, 6][api.tier - 1];
    let seq = [], busy = false;
    const hit = k => { const d = el.querySelector(`[data-d="${k}"]`); if (d) restart(d, 'squash'); SND.play(k === 'L' ? 'drum' : 'drumHi'); };
    async function play() {
      if (busy) return; busy = true; st.kerri('think');
      const ctl = el.querySelector('[data-ctl]'), dots = [...el.querySelectorAll('[data-beats] i')];
      ctl.innerHTML = ''; dots.forEach(x => x.classList.remove('on'));
      await st.say('🥁 Listen to Mama’s drum...', [{ en: 'Listen to Mama’s drum.' }]);
      for (const [i, k] of seq.entries()) { if (!st.live()) return; hit(k); dots[i].classList.add('on'); await wait(650); }
      if (!st.live()) return; busy = false;
      st.say('Your turn! Play it back on your <b>real tins</b>. 🥫', [{ en: 'Your turn! Play it back.' }, { en: 'Play it on your tins.' }]);
      uJudge(ctl, b => { api.bump('together', 5, 'together'); uWin(st, api, b, '⭐ Perfect echo!', '<b>Sidai oleng!</b> You played it just like Mama!', [{ maa: 'good' }, { en: 'You played it just like Mama!' }], ctl, round); },
        () => uAfter(st, st.say('Almost! Listen again carefully.', [{ en: 'Almost!' }, { en: 'Listen again carefully.' }]), play), st, round);
    }
    function round() {
      st.hud(api.tier); busy = false;
      seq = Array.from({ length: len }, () => Math.random() < .5 ? 'L' : 'H');
      st.arena.innerHTML = `<div class="drums">${['L', 'H'].map(k => `<button class="drum-b ${k === 'L' ? 'big' : 'small'}" data-d="${k}" aria-label="${k === 'L' ? 'Big drum' : 'Small drum'}">${drumSVG(k)}</button>`).join('')}</div>
        <div class="beats u-beats" data-beats>${seq.map(k => `<i class="${k === 'L' ? 'u-big' : ''}"></i>`).join('')}</div>
        <div class="row center"><button class="btn alt" data-again aria-label="Hear it again">🔁 🥁</button></div><div data-ctl></div>`;
      el.querySelectorAll('.drum-b').forEach(d => d.onclick = () => hit(d.dataset.d)); // free play, just for fun
      el.querySelector('[data-again]').onclick = play;
      play();
    }
    uGather(el, st, 'drum', [[drumSVG('L'), 'a big tin'], [drumSVG('H'), 'a small tin']], round, 'tin');
  },
};

// Every line the real-things mode speaks, for Sanau (Mama, Koko, Ruth) and the child (Naserian) to record.
// Changing lines are joined from the pieces below plus numbers (see composeKeys in sound.js). Maa words use MAA keys.
const UNPLUGGED_LINES = [
  ['sanau', 'all', ['Gather these things with your child.', 'Tap each one when you have it.', 'Let’s play and learn!', 'Pole! Nearly there.', 'Jaribu tena, unaweza!',
    'Well tried! Let us play a new one.', 'Well done! Rest now, or play one more.', ...Object.values(U_SAFE)]],
  ['child', 'all', ['Gather these things with your child.', 'Tap each one when you have it.', 'Let’s play and learn!', 'Well tried! Let us play a new one.', 'Well done! Rest now, or play one more.', U_SAFE.small]],
  ['sanau', 'copy', ['red', 'orange', 'green', 'blue', 'sky blue', 'yellow', 'Look at my tower. Remember the colours!', 'Now you build it! Bottom brick first.', 'Build it with your real bricks.', 'Is your tower the same?', 'Eeh! A perfect copy.', 'Hongera!']],
  ['sanau', 'cattle', ['stones', 'The cows are coming home. Watch!', 'Put one stone for each cow.', 'Count them with your child.', 'Count your stones.', 'So, how many cows came home?', 'Hesabu tena.',
    'Moja!', 'Mbili!', 'Tatu!', 'Nne!', 'Tano!', 'Sita!', 'Saba!', 'Nane!', 'Tisa!', 'Kumi!']],
  ['sanau', 'beads', ['beads', 'a string', 'Put your beads on a string, like the picture.', 'Which bead comes next?', 'Say the pattern out loud with me.', 'Hongera!']],
  ['sanau', 'colour', ['a basket', 'Find something', 'red', 'orange', 'green', 'blue', 'sky blue', 'yellow', 'Put it in the basket.', 'Mama, look in the basket. Are the colours right?', 'Asante sana!']],
  ['sanau', 'market', ['coins or bottle tops', 'a basket', 'Karibu!', 'is', 'shillings.', 'Sweet (pipi)', 'Onion', 'Tomato', 'Mandazi', 'Banana', 'Salt', 'Egg', 'Tea leaves', 'Roast maize', 'Cup of milk', 'Cup of sugar',
    'Give Ruth the real coins. Then tap the same coins here.', 'Aii, that is too much!', 'Here is your coin back.', 'Sawa sawa! Exactly right.', 'Now press Pay Ruth.', 'Not yet. We need', 'more.', 'Asante sana! Karibu tena!']],
  ['child', 'code', ['arrow cards', 'a stone for the cow', 'a cup of water', 'The cow is thirsty! Give her steps to reach the water.', 'Lay your arrow cards on the floor.', 'Now tap the same arrows, in the same order.',
    'Pole! A bug. Fix the code and run again.', 'Your code worked! That is what programmers do!', 'The cow is still thirsty. Add more steps.']],
  ['sanau', 'silabi', ['beans', 'Clap for each part of the word. Put one bean for each clap.', 'How many claps? Count your beans.', 'Which part comes first?', 'Karibu! Sikiliza tena.', 'Hongera!',
    'mama', 'baba', 'maji', 'jua', 'moto', 'shuka', 'ngoma', 'mbuzi', 'tofali', 'mahindi', 'shanga', 'kikombe',
    'ma', 'ba', 'ji', 'ju', 'a', 'mo', 'to', 'shu', 'ka', 'ngo', 'mbu', 'zi', 'fa', 'li', 'hi', 'ndi', 'sha', 'nga', 'ki', 'ko', 'mbe', 'pi', 'lo', 'ne', 'ru', 'se', 'wa', 'bo']],
  ['child', 'letters', ['cup', 'beads', 'maize', 'water', 'drum', 'Find the thing that starts with the letter', 'C', 'B', 'M', 'W', 'D', 'Pick it up and show Mama!', 'What did you find? Tap its picture.', 'Yes!', 'is for', 'That is', 'starts with']],
  ['sanau', 'firewood', ['sticks', 'a string', 'Mama needs', 'sticks for the fire.', 'Vijiti', 'na', 'ten and', 'Tie bundles of ten, then add single sticks.', 'How many bundles of ten?', 'How many single sticks?', 'tens and', 'ones make', 'is', 'ones.',
    'moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa', 'kumi', 'ishirini', 'thelathini', 'arobaini', 'hamsini', 'sitini', 'sabini', 'themanini', 'tisini']],
  ['child', 'herd', ['stones', 'There are', 'cows in the boma.', 'Put', 'stones in a line.', 'more cows come home!', 'Add', 'more stones.', 'cows go to the river to drink.', 'Take away', 'stones.', 'Count your stones.',
    'How many cows are in the boma now?', 'Hesabu tena.', 'plus', 'take away', 'is']],
  ['sanau', 'harvest', ['beans', 'maize', 'stones', 'three baskets or bowls', 'Put these on a tray and mix them up.', 'Help Mama sort the harvest! Put each one in its own basket.', 'How many', 'are in the basket?', 'Hesabu tena.', 'Well done!']],
  ['sanau', 'milk', ['cups', 'a jug of water', 'Mama needs', 'cups of milk.', 'Pour water in a real cup. Then tap a cup here.', 'Exactly! You stopped at the right time!', 'Not yet. We need', 'more.', 'Too many! Mama asked for', 'Pour some back.',
    'Pour a little water in one cup, and a lot in the other.', 'Which cup has more milk?', 'Which cup has less milk?', 'Yes! That cup has more milk.', 'Yes! That cup has less milk.', 'Look again. Compare the milk.']],
  ['sanau', 'drum', ['a big tin', 'a small tin', 'Listen to Mama’s drum.', 'Your turn! Play it back.', 'Play it on your tins.', 'You played it just like Mama!', 'Almost!', 'Listen again carefully.']],
  ['sanau', 'numbers', ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']],
  ['child', 'numbers', ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']],
].flatMap(([who, where, texts]) => texts.map(text => ({ text, who, where })));

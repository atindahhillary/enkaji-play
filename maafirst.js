// Maa First: maths, science and thinking games asked in the child's own language first, then bridged to the
// school words. The idea comes from Cassava AI's Yamurai (maths and science in Shona and Ndebele) and matches
// Kenya's policy of the language of the catchment area in PP1 to Grade 3. Every Maa word or sentence is Sanau's
// own recording: no computer voice and no machine-made Maa. Kiswahili and English follow as the "school words".
//
// The game is adaptive: a small model on the phone keeps an ability score for three skills (numbers, adding and
// taking away, memory and thinking), Elo-style like adaptive tests, and picks each next question so the child gets
// about three in four right: hard enough to learn, easy enough to stay fun. Nothing leaves the phone.
// Mama can open "How my child is doing" to see the three skills.
// Uses games.js (stage, talk, burstAt, cowImg, p3d, pic, restart, rnd, shuffle, wait), unplugged.js (uGather,
// uJudge, uWin, uReady, uNum, STONE) and app.js globals (S, save, esc, hush, toast, MAA, NUMBERS, SND).

// ---------- what the game can show and say ----------
// Things a child knows at home, each with Sanau's Maa word (MAA keys in data.js) and a picture.
// Living things here are animals only: the plant words are not recorded yet.
const MF_THINGS = {
  cow: { img: () => cowImg('#8d5524', 'cow'), alive: true },
  goat: { img: () => pic('goat'), alive: true },
  sheep: { img: () => lambSVG(), alive: true },
  water: { img: () => pic('water'), alive: false },
  house: { img: () => pic('hut'), alive: false },
  beads: { img: () => pic('beads'), alive: false },
};
const MF_ALL = Object.keys(MF_THINGS), MF_ALIVE = MF_ALL.filter(k => MF_THINGS[k].alive), MF_NOT = MF_ALL.filter(k => !MF_THINGS[k].alive);
// Sanau's sentence takes (voice/<key>.mp3); <key>_maa is her Maa take of the same line.
const MF_ASK = { more: 'sn_x_which_cup_has_more_milk', less: 'sn_x_which_cup_has_less_milk' };
const MF_YES = { more: 'sn_x_yes_that_cup_has_more_milk', less: 'sn_x_yes_that_cup_has_less_milk' };
const MF_SW = { more: 'maziwa mengi zaidi', less: 'maziwa kidogo zaidi' };
const MF_SW_NUM = ['moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa', 'kumi'];
const MF_EN_REC = new Set(['three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']); // "one" and "two" are not recorded yet
const MF_STONE = () => p3d('hv-stone', 'stone');
const mfStones = n => Array.from({ length: n }, MF_STONE).join('');
const mfMaaNum = n => [{ maa: 'n' + n }];

// ---------- the adaptive model ----------
// Each skill has an ability score; each question a difficulty on the same scale. Chance of a right answer
// = 1 / (1 + e^-(ability - difficulty)). After each first try the score moves by K x (result - chance):
// a surprise moves it a lot, an expected answer only a little. K shrinks as the model sees more answers.
const MF_SKILL = {
  num: { t: 'Numbers', icon: '🔢', what: 'Numbers in Maa, counting, and which has more.' },
  calc: { t: 'Adding and taking away', icon: '➕', what: 'Putting stones together and taking some away.' },
  mind: { t: 'Memory and thinking', icon: '🧠', what: 'Maa words, remembering things in order, and what is alive.' },
};
const MF_BANDS = [[-99, 'Beginner', '🌱'], [-0.8, 'Growing', '🌿'], [0.6, 'Strong', '🌳'], [1.8, 'Advanced', '⭐']];
const mfBand = th => MF_BANDS.filter(b => th >= b[0]).pop();
const MF_TARGET = 0.75; // aim for three right answers in four
const MF_START = [-1.6, 0, 1.4]; // where each level button starts the model
const mfP = (th, d) => 1 / (1 + Math.exp(-(th - d)));
function mfModel(tier) {
  S.mfai = S.mfai || { th: {}, n: {}, log: [] };
  const M = S.mfai;
  // A level button never pulls a child down; a higher level lifts the start up to that level.
  for (const s in MF_SKILL) { M.th[s] = Math.max(M.th[s] ?? -99, MF_START[tier - 1]); M.n[s] = M.n[s] || 0; }
  save(); return M;
}
function mfLearn(M, cur, ok, ms) {
  const s = cur.skill, p = mfP(M.th[s], cur.q.d), K = Math.max(0.25, 0.9 / Math.sqrt(1 + M.n[s] / 3));
  // A right answer after a long think counts a little less than a quick one (slow is fine, it just says less).
  const w = ok && ms > 8000 ? 0.7 : 1;
  M.th[s] = Math.max(-3, Math.min(4, M.th[s] + K * w * ((ok ? 1 : 0) - p)));
  M.n[s]++;
  M.log.push({ s, k: cur.kind, len: cur.q.len, ok: ok ? 1 : 0, ms: Math.round(ms), t: Date.now() });
  if (M.log.length > 60) M.log.splice(0, M.log.length - 60);
  save();
}

// Question makers: each lists its possible questions with a difficulty, and the model picks one near
// "three in four right" for this child. Difficulty grows with size, number of choices and closeness.
const MF_MAKERS = {
  find: { skill: 'mind', all: () => [{ k: 2, d: -2.4 }, { k: 3, d: -1.7 }, { k: 4, d: -1.1 }] },
  count: { skill: 'num', all: () => { const o = []; for (let n = 1; n <= 10; n++) for (const k of [2, 3, 4]) o.push({ n, k, d: -2.2 + 0.32 * n + 0.45 * (k - 2) }); return o; } },
  compare: { skill: 'num', all: () => [30, 20, 12].flatMap((gap, i) => ['more', 'less'].map(ask => ({ gap, ask, d: -1.4 + 0.9 * i + (ask === 'less' ? 0.35 : 0) }))) },
  add: { skill: 'calc', all: () => { const o = []; for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) o.push({ a, b, op: '+', d: -1.6 + 0.3 * (a + b) + (b > 2 ? 0.3 : 0) }); return o; } },
  sub: { skill: 'calc', all: () => { const o = []; for (let a = 2; a <= 10; a++) for (let b = 1; b < a; b++) o.push({ a, b, op: '-', d: -0.9 + 0.3 * a + (b > 2 ? 0.35 : 0) }); return o; } },
  memory: { skill: 'mind', all: () => [2, 3, 4, 5].map(len => ({ len, d: -2 + 1.05 * (len - 1) })) },
  alive: { skill: 'mind', all: () => [{ not: false, k: 2, d: -1.6 }, { not: false, k: 3, d: -0.9 }] }, // shortcut: "which is NOT alive" waits for a Maa recording of the question
};
// Which kind comes next: the least-practised skill lately, never the same kind three times running.
function mfNext(M, recent, only) {
  const last6 = recent.slice(-6), skillOf = k => MF_MAKERS[k].skill;
  const pool = only && only.length ? only : Object.keys(MF_MAKERS);
  const fresh = pool.filter(k => !(recent.length >= 2 && recent.slice(-2).every(x => x === k))), kinds = fresh.length ? fresh : pool;
  const sc = Object.fromEntries(kinds.map(k => [k, last6.filter(x => skillOf(x) === skillOf(k)).length + Math.random() * 0.9]));
  const kind = kinds.sort((a, b) => sc[a] - sc[b])[0], skill = skillOf(kind);
  const want = M.th[skill] - Math.log(MF_TARGET / (1 - MF_TARGET)); // the difficulty that gives a 75% chance
  const all = MF_MAKERS[kind].all().map(o => [Math.abs(o.d - want), o]).sort((x, y) => x[0] - y[0]);
  const opts = all.filter(x => x[0] - all[0][0] < 0.6).slice(0, 4).map(x => x[1]);
  return { kind, skill, q: opts[rnd(0, opts.length - 1)] }; // one of up to 4 near the best, so it does not repeat
}
console.assert(mfP(0, 0) === 0.5 && mfP(2, 0) > 0.85 && mfBand(-2)[1] === 'Beginner' && mfBand(2)[1] === 'Advanced', 'mf model');
console.assert((() => { const M = { th: { num: 0, calc: 0, mind: 0 } }, r = []; for (let i = 0; i < 30; i++) r.push(mfNext(M, r).kind); return !r.some((k, i) => i > 1 && k === r[i - 1] && k === r[i - 2]); })(), 'mf rotation');

// ---------- shared bits ----------
// Maa words the child is getting: three right first time in a row; a miss starts the count again.
const mfWord = (key, firstTry) => {
  S.mf = S.mf || {}; const k = S.mf[key] = S.mf[key] || { r: 0 };
  k.r = firstTry ? k.r + 1 : 0; k.known = k.r >= 3; save();
};
const mfStrip = keys => `<div class="mf-know" role="group" aria-label="Maa words your child is getting"><span class="small mute">Getting it in Maa:</span>${keys.map(k => {
  const g = S.mf?.[k]?.known, w = k[0] === 'n' && NUMBERS[+k.slice(1) - 1] ? NUMBERS[+k.slice(1) - 1].maa : MAA[k] ? MAA[k].w : k;
  return `<span class="mf-w ${g ? 'got' : ''}">${g ? '✓ ' : ''}${esc(w)}</span>`; }).join('')}</div>`;
const mfClipBtn = (key, label, aria) => `<button class="listen" data-mfclip="${key}" aria-label="${aria}">${label}</button>`;
// The bridge card: the idea in Maa, then the same idea in the school languages, each with its recording where one exists.
function mfBridge(maaHTML, maaBtn, sw, swBtn, en, enBtn) {
  return `<div class="mf-bridge pop"><div class="mf-maa"><span class="mf-tag">Maa</span><b>${maaHTML}</b>${maaBtn}</div><div class="mf-arrow" aria-hidden="true">➜</div>
    <div class="mf-school"><span class="mf-tag">School words</span><span>Kiswahili: <b>${esc(sw)}</b> ${swBtn}</span><span>English: <b>${esc(en)}</b> ${enBtn}</span></div></div>`;
}
const mfNumBridge = n => {
  const w = NUMBERS[n - 1], en = w.en.toLowerCase(), sw = MF_SW_NUM[n - 1];
  return mfBridge(`${esc(w.maa)} <span class="mf-n">${n}</span>`, `<button class="listen" data-maa="n${n}" aria-label="Hear ${esc(w.maa)} in Maa">🔊</button>`,
    sw, mfClipBtn('sn_x_' + sw, '🔊', `Hear ${sw} in Kiswahili`), en, MF_EN_REC.has(en) ? mfClipBtn('sn_x_' + en, '🔊', `Hear ${en} in English`) : '');
};
const mfThingBtn = (k, extra = '') => `<button class="mf-pic pop" data-pick="${k}" aria-label="${esc(MAA[k].w)}, ${MAA[k].en}${extra}">${MF_THINGS[k].img()}</button>`;

// ---------- the adaptive round: one component any page can drop in ----------
// MAA_FIRST.mount(el, { tier, kinds, skills, rounds, api, onAnswer }):
//   kinds  - which question makers to use (default all); skills - or limit by skill ('num', 'calc', 'mind')
//   rounds - stop after this many and offer "more" (default: endless); api - the game page's {star, bump, played}
//   onAnswer(M) - called after each first try, e.g. to refresh a skills panel on the same page
// Returns { stop }. The model lives in S.mfai {th, n, log}; the admin dashboard reads th and n.
function mfMount(el, o = {}) {
  const api = { star() {}, bump() {}, played() {}, ...o.api }, only = (o.kinds || Object.keys(MF_MAKERS)).filter(k => MF_MAKERS[k] && (!o.skills || o.skills.includes(MF_MAKERS[k].skill)));
  const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)'), M = mfModel(o.tier || 1), recent = [];
  let busy = false, first = true, t0 = 0, streak = 0, cur = null, played = 0;
  el.querySelector('.stage').classList.add('mf-stage');
  const hud = () => { const b = mfBand(M.th[cur.skill]); st.hud(`${b[2]} ${MF_SKILL[cur.skill].t}: ${b[1]}`, ''); };
  const know = keys => { const s = el.querySelector('[data-know]'); if (s) s.innerHTML = keys ? mfStrip(keys) : ''; };
  const frame = (body, words) => {
    st.arena.innerHTML = `<div class="mf-top"><span class="mf-badge">🗣️ Maa first</span>${streak >= 3 ? `<span class="mf-streak pop">🔥 ${streak} in a row!</span>` : ''}<button class="mf-mama" data-mfreport>📊 How my child is doing</button></div>
      ${body}<div data-ctl class="mf-ctl"></div><div data-know></div>`;
    know(words);
    el.querySelector('[data-mfreport]').onclick = () => mfReport(el, M);
    // Keyboard and screen-reader users land on the first answer, not the top of the page.
    const p = el.querySelector('[data-pick]:not([hidden] *)'); if (p) p.focus({ preventScroll: true });
    busy = false; t0 = performance.now(); // taps work at once; nobody waits for the voice to finish
  };
  const ctlNext = () => {
    const c = el.querySelector('[data-ctl]'); if (!c) return;
    c.innerHTML = '<div class="row center"><button class="btn big pop">▶ Next</button></div>';
    const b = c.querySelector('button'); b.onclick = () => { SND.play('tap'); next(); };
    c.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    b.focus({ preventScroll: true });
  };
  const bridge = html => el.querySelector('[data-ctl]').insertAdjacentHTML('beforebegin', html);
  // One answer: the model learns from the first try only. A miss shows the right one at once, so nobody gets stuck.
  function answer(btn, ok, right, again) {
    if (busy) return false;
    if (!ok) {
      if (first) { mfLearn(M, cur, false, performance.now() - t0); o.onAnswer?.(M); }
      first = false; streak = 0; restart(btn, 'wiggle'); btn.disabled = true; SND.play('no'); st.kerri('think');
      if (right) right.classList.add('u-hint'); if (again) again(); return false;
    }
    busy = true; const before = MF_BANDS.indexOf(mfBand(M.th[cur.skill]));
    if (first) { mfLearn(M, cur, true, performance.now() - t0); o.onAnswer?.(M); }
    streak = first ? streak + 1 : 0;
    btn.classList.add('u-right'); burstAt(btn); restart(btn, 'hop'); SND.play('cheer'); st.kerri('happy'); st.win();
    api.star(1); api.played(); api.bump('maafirst', 10, 'maafirst');
    const after = mfBand(M.th[cur.skill]);
    if (MF_BANDS.indexOf(after) > before) setTimeout(() => toast(`${after[2]} ${MF_SKILL[cur.skill].t}: now ${after[1]}!`), 900);
    hud(); return true;
  }
  function next() {
    hush(); document.querySelector('.win-dance')?.remove();
    if (o.rounds && played >= o.rounds) return done();
    played++; cur = mfNext(M, recent, only); recent.push(cur.kind); first = true; busy = true; hud();
    ({ find, count, compare, add: calc, sub: calc, memory, alive })[cur.kind](cur.q);
  }

  // Words: Sanau names a thing in Maa, the child taps its picture.
  function find({ k }) {
    const want = MF_ALL[rnd(0, MF_ALL.length - 1)], opts = shuffle([want, ...shuffle(MF_ALL.filter(x => x !== want)).slice(0, k - 1)]);
    frame(`<div class="choices mf-pics">${opts.map(x => mfThingBtn(x)).join('')}</div>`, opts);
    st.say(`🔊 Listen to Mama's word, then tap it: <b>${MAA[want].w}</b>`, [{ maa: want }]);
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      const f = first;
      if (!answer(b, b.dataset.pick === want, el.querySelector(`[data-pick="${want}"]`), () => talk([{ maa: want }]))) return;
      mfWord(want, f); know(opts);
      const T = MAA[want];
      st.say(`<b>${T.w}!</b> <b>Sidai oleng!</b>`, [{ maa: want }, { maa: 'good' }]);
      bridge(mfBridge(esc(T.w), `<button class="listen" data-maa="${want}" aria-label="Hear ${esc(T.w)} in Maa">🔊</button>`, T.sw, '', T.en, ''));
      ctlNext();
    });
  }

  // Numbers: Sanau says a number in Maa, the child taps the group with that many stones.
  function count({ n, k }) {
    const near = shuffle([n - 2, n - 1, n + 1, n + 2, n - 3, n + 3].filter(v => v >= 1 && v <= 10)).sort((a, b) => Math.abs(a - n) - Math.abs(b - n));
    const opts = shuffle([n, ...near.slice(0, k - 1)]), words = NUMBERS.slice(0, Math.max(5, n)).map(w => 'n' + w.n);
    frame(`<div class="choices mf-groups">${opts.map(o => `<button class="mf-group pop" data-pick="${o}" aria-label="${o} ${o === 1 ? 'stone' : 'stones'}">${mfStones(o)}</button>`).join('')}</div>`, words);
    st.say('🔊 Listen to the number in Maa. Which group has that many stones?', mfMaaNum(n));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      const f = first;
      if (!answer(b, +b.dataset.pick === n, el.querySelector(`[data-pick="${n}"]`), () => talk(mfMaaNum(n)))) return;
      mfWord('n' + n, f); know(words);
      st.say(`<b>${NUMBERS[n - 1].maa}!</b> ${n} ${n === 1 ? 'stone' : 'stones'}. <b>Sidai oleng!</b>`, [...mfMaaNum(n), { maa: 'good' }]);
      bridge(mfNumBridge(n)); ctlNext();
    });
  }

  // Numbers and science: compare amounts. Sanau asks in Maa which cup has more (or less) milk.
  function compare({ gap, ask }) {
    const a = rnd(20, 90); let b; do { b = rnd(15, 95); } while (Math.abs(a - b) < gap || Math.abs(a - b) > gap + 25);
    const want = (ask === 'more') === (a > b) ? 0 : 1;
    frame(`<p class="mf-cue" aria-hidden="true">🥛 ${ask === 'more' ? '⬆' : '⬇'}</p><div class="cups big-cups">${[a, b].map((f, i) => `<button class="cup full-auto" data-pick="${i}" aria-label="cup ${i + 1}, ${f} percent full"><i style="height:${f}%"></i></button>`).join('')}</div>`);
    const q = [{ clip: MF_ASK[ask] + '_maa' }];
    st.say(`🔊 Mama asks in Maa: which cup has <b>${ask}</b> milk?`, q);
    el.querySelectorAll('[data-pick]').forEach(c => c.onclick = () => {
      if (!answer(c, +c.dataset.pick === want, el.querySelector(`[data-pick="${want}"]`), () => talk(q))) return;
      st.say(`Yes! That cup has <b>${ask}</b> milk.`, [{ clip: MF_YES[ask] + '_maa' }]);
      bridge(mfBridge(`${esc(MAA.milk.w)} 🥛 ${ask === 'more' ? '⬆' : '⬇'}`, mfClipBtn(MF_YES[ask] + '_maa', '🔊', 'Hear it in Maa'), MF_SW[ask], '', ask + ' milk', mfClipBtn(MF_YES[ask], '🔊', 'Hear it in English'))
        + '<p class="mf-sci">⚖️ <b>Comparing</b>: at home, pour water into two cups of the same size and ask in Maa which has more.</p>');
      ctlNext();
    });
  }

  // Adding and taking away: stones join or roll away; Sanau says the numbers in Maa; the child picks the answer.
  function calc({ a, b, op }) {
    const ans = op === '+' ? a + b : a - b, maa = n => n ? NUMBERS[n - 1].maa : '0';
    const opts = shuffle([ans, ...shuffle([ans - 2, ans - 1, ans + 1, ans + 2].filter(v => v >= 0 && v <= 10)).slice(0, 2)]);
    const sum = op === '+' ? `<div class="mf-sum" aria-hidden="true"><span class="mf-stones">${mfStones(a)}</span><b>+</b><span class="mf-stones">${mfStones(b)}</span></div>`
      : `<div class="mf-sum" aria-hidden="true"><span class="mf-stones">${mfStones(a - b)}<span class="mf-gone">${mfStones(b)}</span></span></div>`;
    frame(`${sum}<p class="mf-eq" aria-label="${a} ${op === '+' ? 'plus' : 'take away'} ${b}">${a} ${op === '+' ? '+' : '−'} ${b} = ?</p>
      <div class="choices mf-nums">${opts.map(o => `<button class="pop" data-pick="${o}" aria-label="${o}">${o}<small>${esc(maa(o))}</small></button>`).join('')}</div>`);
    const q = [...mfMaaNum(a), ...mfMaaNum(b)];
    st.say(op === '+' ? `👩🏾 Mama reads: 🔊 <b>${maa(a)}</b> stones, and <b>${maa(b)}</b> more come. How many now?` : `👩🏾 Mama reads: 🔊 <b>${maa(a)}</b> stones. <b>${maa(b)}</b> roll away. How many are left?`, q);
    if (op === '-') setTimeout(() => el.querySelector('.mf-gone')?.classList.add('go'), 900);
    el.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => {
      if (!answer(x, +x.dataset.pick === ans, el.querySelector(`[data-pick="${ans}"]`), () => talk(q))) return;
      st.say(`<b>${maa(ans)}!</b> ${a} ${op === '+' ? '+' : '−'} ${b} = ${ans}. <b>Sidai oleng!</b>`, ans ? [...mfMaaNum(ans), { maa: 'good' }] : [{ maa: 'good' }]);
      if (ans) bridge(mfNumBridge(ans));
      ctlNext();
    });
  }

  // Memory: Sanau names things one by one; then they hide and the child taps them in the same order.
  async function memory({ len }) {
    const seq = shuffle(MF_ALL).slice(0, len), pool = shuffle([...seq, ...shuffle(MF_ALL.filter(k => !seq.includes(k))).slice(0, Math.min(2, MF_ALL.length - len))]);
    frame(`<div class="mf-seq" data-seq>${seq.map(k => `<span class="mf-card" data-k="${k}">${MF_THINGS[k].img()}</span>`).join('')}</div>
      <div class="mf-slots" data-slots aria-hidden="true">${seq.map(() => '<i></i>').join('')}</div>
      <div class="choices mf-pics mf-small" data-pool hidden>${pool.map(k => mfThingBtn(k)).join('')}</div>`, seq);
    busy = true; await st.say(`🔊 Listen and look: ${len} things. Remember the order!`, [{ maa: 'look' }]);
    const show = async () => {
      const cards = [...el.querySelectorAll('.mf-card')]; cards.forEach(c => c.classList.remove('on'));
      for (const [i, k] of seq.entries()) { if (!st.live()) return false; cards[i].classList.add('on'); restart(cards[i], 'pop'); await talk([{ maa: k }]); await wait(350); }
      await wait(600); if (!st.live()) return false;
      el.querySelector('[data-seq]').classList.add('hide'); el.querySelector('[data-slots]').scrollIntoView({ block: 'start', behavior: 'auto' }); return true;
    };
    if (!await show()) return;
    el.querySelector('[data-pool]').hidden = false; st.say('👩🏾 Mama reads: now tap them in the same order.');
    busy = false; t0 = performance.now(); el.querySelector('[data-pool] [data-pick]')?.focus({ preventScroll: true });
    let i = 0; const slots = [...el.querySelectorAll('[data-slots] i')];
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = async () => {
      if (busy) return;
      if (b.dataset.pick !== seq[i]) {
        // Wrong one: count the miss, show the order again, then the child tries the whole order once more.
        answer(b, false, null); b.disabled = false; busy = true; i = 0; slots.forEach(s => { s.innerHTML = ''; });
        const pool = el.querySelector('[data-pool]'); pool.hidden = true;
        el.querySelector('[data-seq]').classList.remove('hide'); await st.say('Look again. This was the order.', [{ maa: 'look' }]);
        if (await show()) { pool.hidden = false; st.say('👩🏾 Mama reads: now tap them in the same order.'); busy = false; pool.querySelector('[data-pick]')?.focus({ preventScroll: true }); }
        return;
      }
      slots[i].innerHTML = MF_THINGS[seq[i]].img(); restart(slots[i], 'pop'); i++;
      if (i < len) { talk([{ maa: seq[i - 1] }]); return; }
      const f = first; answer(b, true); seq.forEach(k => mfWord(k, f)); know(seq);
      st.say(`<b>Sidai oleng!</b> You remembered ${len} things in order.`, [{ maa: 'good' }]);
      el.querySelector('[data-seq]').classList.remove('hide');
      ctlNext();
    });
  }

  // Thinking (science): which one is alive, or not alive? Sanau names each picture in Maa.
  function alive({ not, k }) {
    const odd = not ? MF_NOT[rnd(0, MF_NOT.length - 1)] : MF_ALIVE[rnd(0, MF_ALIVE.length - 1)];
    const opts = shuffle([odd, ...shuffle(not ? MF_ALIVE : MF_NOT).slice(0, k - 1)]);
    frame(`<p class="mf-cue" aria-hidden="true">${not ? '🪨 ?' : '🌱 ?'}</p><div class="choices mf-pics">${opts.map(x => mfThingBtn(x)).join('')}</div>`, opts);
    st.say(not ? '👩🏾 Mama reads: which one is <b>not alive</b>? It does not eat, drink or grow.' : '👩🏾 Mama reads: which one is <b>alive</b>? It eats, drinks and grows.', opts.map(x => ({ maa: x })));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      const f = first;
      if (!answer(b, b.dataset.pick === odd, el.querySelector(`[data-pick="${odd}"]`), () => talk(opts.map(x => ({ maa: x }))))) return;
      mfWord(odd, f); know(opts);
      const T = MAA[odd], live = MF_THINGS[odd].alive;
      st.say(`<b>${T.w}!</b> ${live ? 'It is alive: it eats, drinks and grows.' : 'It is not alive.'} <b>Sidai oleng!</b>`, [{ maa: odd }, { maa: 'good' }]);
      bridge(mfBridge(esc(T.w), `<button class="listen" data-maa="${odd}" aria-label="Hear ${esc(T.w)} in Maa">🔊</button>`, T.sw, '', T.en, '')
        + `<p class="mf-sci">${live ? '🌱 <b>Living</b>: animals eat, drink and grow. Ask your child in Maa what it eats.' : '🪨 <b>Not living</b>: it does not eat, drink or grow. Ask your child in Maa what we use it for.'}</p>`);
      ctlNext();
    });
  }
  // A short round ends with the skills and a choice to play on.
  function done() {
    played = 0; st.hud('⭐', ''); st.kerri('happy');
    st.arena.innerHTML = `<div class="mf-done">${mfPanel(M)}<div class="row center"><button class="btn big" data-more>▶ ${o.rounds} more</button><a class="btn alt" href="#/game/maafirst">All of Maa First</a></div></div>`;
    st.say('<b>Sidai oleng!</b> Here is what the game sees so far.', [{ maa: 'good' }]);
    el.querySelector('[data-more]').onclick = () => { SND.play('tap'); next(); };
  }
  next();
  return { stop: () => { hush(); el.innerHTML = ''; } };
}
GAME_MOUNT.maafirst = (el, api) => mfMount(el, { tier: api.tier, api });

// ---------- Mama's view: what the model thinks the child can do ----------
function mfPanel(M = S.mfai) {
  if (!M) return '<p class="mute">Play Maa First to see your child\'s numbers, adding and memory here.</p>';
  const log = M.log || [], last = log.slice(-10), acc = last.filter(x => x.ok).length;
  const pct = th => Math.round(100 * Math.max(0.04, Math.min(1, (th + 3) / 7)));
  const known = NUMBERS.filter(w => S.mf?.['n' + w.n]?.known).map(w => w.maa);
  const mem = log.filter(x => x.k === 'memory' && x.ok).map(x => x.len);
  const avg = last.length ? Math.max(1, Math.round(last.reduce((s, x) => s + x.ms, 0) / last.length / 1000)) : 0;
  return `<div class="mf-panel"><p class="small mute">The game learns from every first try and picks the next question so your child gets about three in four right. All of this stays on this phone only.</p>
    ${Object.entries(MF_SKILL).map(([s, k]) => { const b = mfBand(M.th[s]); return `<div class="mf-skill"><div><b>${k.icon} ${k.t}</b> <span class="pill">${b[2]} ${b[1]}</span></div>
      <div class="mf-bar" role="img" aria-label="${k.t}: ${b[1]}"><i style="width:${pct(M.th[s])}%"></i></div><p class="small mute">${k.what} ${M.n[s] ? `${M.n[s]} answers so far.` : 'Not played yet.'}</p></div>`; }).join('')}
    <p><b>Last 10 answers:</b> ${last.length ? `${acc} of ${last.length} right first time (${'●'.repeat(acc)}${'○'.repeat(last.length - acc)}), about ${avg} ${avg === 1 ? "second" : "seconds"} each` : 'none yet'}${mem.length ? `. <b>Remembers</b> up to ${Math.max(...mem)} things in order` : ''}.</p>
    <p><b>Numbers your child is getting in Maa:</b> ${known.length ? known.map(esc).join(', ') : 'keep playing'}</p>
    <p class="small mute">This is a guide from a game, not a test. Talk about the same ideas in Maa at home: count cows, compare cups, name animals.</p></div>`;
}
function mfReport(el, M) {
  hush();
  const dlg = document.createElement('dialog'); dlg.className = 'mf-report';
  dlg.setAttribute('aria-labelledby', 'mfRepT');
  dlg.innerHTML = `<div class="mf-rep-top"><h2 id="mfRepT" tabindex="-1">📊 How my child is doing</h2><button class="mf-x" data-close aria-label="Close">✕</button></div>
    ${mfPanel(M)}<div class="row center"><button class="btn" data-close>OK</button></div>`;
  el.appendChild(dlg);
  dlg.querySelectorAll('[data-close]').forEach(b => b.onclick = () => dlg.close());
  dlg.addEventListener('close', () => dlg.remove()); dlg.showModal(); dlg.querySelector('h2').focus();
}

// ---------- with real things: Mama asks in Maa (Sanau's voice helps), the child shows it with stones, cups or a point ----------
UNPLUGGED_MOUNT.maafirst = function (el, api) {
  const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)'), tier = api.tier || 1, nums = tier === 1 ? 5 : 10;
  const things = ['cow', 'goat', 'water', 'beads', 'house'], far = ['cow', 'goat', 'water', 'house'];
  el.querySelector('.stage').classList.add('mf-stage');
  const win = (b, html, parts, ctl) => { api.bump('maafirst', 10, 'maafirst'); uWin(st, api, b, '⭐ Sidai oleng!', html, parts, ctl, round); };
  // A new question each round; "Try again" asks the same one again.
  const round = () => { const r = Math.random(); ask(r < .4 ? { n: rnd(1, nums) } : r < .7 && tier > 1 ? { cups: Math.random() < .5 ? 'more' : 'less' } : { k: things[rnd(0, things.length - 1)] }); };
  function ask(q) {
    st.hud(tier); st.kerri('think');
    st.arena.innerHTML = '<div class="mf-top"><span class="mf-badge">🗣️ Maa first</span></div><div data-show></div><div data-ctl class="mf-ctl"></div>';
    const show = el.querySelector('[data-show]'), ctl = el.querySelector('[data-ctl]'), again = () => ask(q);
    if (q.n) {
      const n = q.n, w = NUMBERS[n - 1];
      show.innerHTML = `<div class="u-need" aria-hidden="true">${MF_STONE()} <b>${esc(w.maa)}</b></div>`;
      st.say(`🔊 Say the number in Maa with Mama: <b>${w.maa}</b>. Put that many real stones in a line.`, mfMaaNum(n));
      uReady(ctl, () => {
        show.innerHTML = `<div class="u-need" aria-hidden="true">${MF_STONE()} ${uNum(n)}</div>`;
        st.say(`Count them together in Maa: ${NUMBERS.slice(0, n).map(x => x.maa).join(', ')}. Are there <b>${n}</b>?`, [{ clip: 'sn_x_count_your_stones_maa' }]);
        uJudge(ctl, b => win(b, `<b>${w.maa}!</b> ${w.sw}! ${w.en}! <b>Sidai oleng!</b>`, [...mfMaaNum(n), { maa: 'good' }], ctl), again, st, round);
      });
    } else if (q.cups) {
      show.innerHTML = `<div class="u-need" aria-hidden="true">${CUP} ${CUP}</div>`;
      st.say('🔊 Two cups of the same size. Pour a little water in one cup and a lot in the other. Then ask in Maa: which cup has ' + q.cups + '?', [{ clip: 'sn_u_pour_a_little_water_in_one_1ia11_maa' }, { clip: MF_ASK[q.cups] + '_maa' }]);
      uJudge(ctl, b => win(b, `Yes! That cup has <b>${q.cups}</b>. <b>Sidai oleng!</b>`, [{ clip: MF_YES[q.cups] + '_maa' }], ctl), again, st, round);
    } else {
      const k = q.k, T = MAA[k];
      show.innerHTML = `<div class="mf-pics">${MF_THINGS[k].img()}</div>`;
      st.say(`🔊 Listen: <b>${T.w}</b>. ${far.includes(k) ? 'Can your child point to one, or show you where it is?' : 'Can your child find one and show you?'}`, [{ maa: k }, { maa: 'look' }]);
      uJudge(ctl, b => win(b, `<b>${T.w}!</b> ${T.sw} · ${T.en}. <b>Sidai oleng!</b>`, [{ maa: k }, { maa: 'good' }], ctl), again, st, round);
    }
  }
  uGather(el, st, 'maafirst', [[STONE, 'stones', 10], ...(tier > 1 ? [[CUP, 'cups', 2]] : [])], round);
};

// Hear a Sanau sentence clip from a bridge card (data-mfclip). Delegated: the site runs under a strict CSP.
document.addEventListener('click', e => { const b = e.target.closest('[data-mfclip]'); if (b) { hush(); talk([{ clip: b.dataset.mfclip }]); } });
TILE_ART.maafirst = () => '<span class="mf-tile" aria-hidden="true"><img class="p3d" src="assets/pic-cup.webp" alt="" decoding="async"><b>Nabo · Are · Uni</b></span>';

// The component other pages use: the adaptive round, the Maa to school-words bridge cards, and the skills panel.
const MAA_FIRST = { mount: mfMount, panel: mfPanel, report: (el = document.body) => mfReport(el, mfModel(1)), bridge: mfBridge, numberBridge: mfNumBridge, skills: MF_SKILL, kinds: Object.keys(MF_MAKERS) };

// Feelings and Friends: Social and Emotional Learning (SEL) games for children 3-8 and their mothers.
// Five games, one for each of the five CASEL skills, set in the Mara and tied to Kenya's CBE core competencies
// and values: How Do I Feel? (self-awareness), Calm Like the Acacia (self-management), Kind Hearts (social
// awareness), Share Fairly (relationship skills) and Stop, Think, Choose (responsible decisions).
// Holistic: each game has three levels, a "With real things" mode for the whole family, and a "Talk together"
// prompt for Mama after every win. A daily feelings check-in stays on this phone only (never in the usage counts).
// No computer voice: prompts marked "Mama reads" until Sanau records them; praise uses her recorded words.
// Uses games.js (stage, talk, burstAt, restart, rnd, shuffle, wait, pic, p3d, AV), unplugged.js (uJudge)
// and app.js globals (S, save, esc, toast, today, SND, GAME_MOUNT, UNPLUGGED_MOUNT, TILE_ART).

// ---------- feelings ----------
// English and Kiswahili words only: Maa feeling words are not recorded yet, and we never make up Maa.
const FEEL = {
  happy: { en: 'happy', sw: 'furaha', c: '#F9A825', talk: 'When did you feel happy today? Show Mama your happy face.' },
  sad: { en: 'sad', sw: 'huzuni', c: '#1E88E5', talk: 'It is OK to feel sad. What helps you when you are sad? A hug? A song?' },
  angry: { en: 'angry', sw: 'hasira', c: '#E53935', talk: 'Everyone feels angry sometimes. What can you do with angry hands? Squeeze a brick, then breathe.' },
  scared: { en: 'scared', sw: 'hofu', c: '#8D6E63', talk: 'What makes you scared? Who keeps you safe? Tell Mama.' },
  calm: { en: 'calm', sw: 'utulivu', c: '#43A047', talk: 'Calm feels slow and soft, like the acacia on a still day. Breathe slowly together.' },
};
// A child's face with a beaded collar. Mouth, brows and eyes change with the feeling.
function selFace(f, size = 96) {
  const m = {
    happy: '<path d="M33 62 Q50 78 67 62" stroke="#3b1f12" stroke-width="4" fill="#fff" stroke-linecap="round"/>',
    sad: '<path d="M35 70 Q50 58 65 70" stroke="#3b1f12" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M33 48 q-3 8 0 11 q3 -3 0 -11" fill="#64B5F6"/>',
    angry: '<path d="M36 68 Q50 62 64 68" stroke="#3b1f12" stroke-width="4" fill="none" stroke-linecap="round"/>',
    scared: '<ellipse cx="50" cy="67" rx="7" ry="9" fill="#3b1f12"/>',
    calm: '<path d="M38 64 Q50 71 62 64" stroke="#3b1f12" stroke-width="4" fill="none" stroke-linecap="round"/>',
  }[f];
  const brows = { angry: '<path d="M28 32 L43 38 M72 32 L57 38" stroke="#3b1f12" stroke-width="4" stroke-linecap="round"/>',
    sad: '<path d="M29 37 L42 32 M71 37 L58 32" stroke="#3b1f12" stroke-width="3.5" stroke-linecap="round"/>',
    scared: '<path d="M28 30 Q36 24 44 30 M56 30 Q64 24 72 30" stroke="#3b1f12" stroke-width="3.5" fill="none" stroke-linecap="round"/>' }[f] || '';
  const eyes = f === 'calm' ? '<path d="M31 45 Q37 49 43 45 M57 45 Q63 49 69 45" stroke="#3b1f12" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    : f === 'scared' ? '<circle cx="37" cy="45" r="7" fill="#fff"/><circle cx="63" cy="45" r="7" fill="#fff"/><circle cx="37" cy="45" r="3.5" fill="#3b1f12"/><circle cx="63" cy="45" r="3.5" fill="#3b1f12"/>'
    : '<circle cx="37" cy="45" r="4.5" fill="#3b1f12"/><circle cx="63" cy="45" r="4.5" fill="#3b1f12"/>';
  const cheeks = f === 'angry' ? '<circle cx="28" cy="58" r="6" fill="#E53935" opacity=".35"/><circle cx="72" cy="58" r="6" fill="#E53935" opacity=".35"/>'
    : f === 'happy' ? '<circle cx="28" cy="58" r="5" fill="#FF8A65" opacity=".35"/><circle cx="72" cy="58" r="5" fill="#FF8A65" opacity=".35"/>' : '';
  const beads = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * i / 8); return `<circle cx="${(50 - Math.cos(a) * 34).toFixed(1)}" cy="${(88 + Math.sin(a) * 9).toFixed(1)}" r="4" fill="${['#E53935', '#fff', '#1E88E5'][i % 3]}" stroke="#3b1f12" stroke-width="1"/>`; }).join('');
  return `<svg class="sel-face" viewBox="0 0 100 104" width="${size}" height="${size}" role="img" aria-label="${FEEL[f].en} face"><circle cx="50" cy="50" r="40" fill="#9b5e34"/><path d="M14 40 Q50 -4 86 40 Q80 18 50 12 Q20 18 14 40" fill="#2b1d16"/>${brows}${eyes}${cheeks}${m}${beads}</svg>`;
}
// Little moments from a Mara day, each with the feeling a child would most likely have.
const SEL_MOMENTS = [
  { icon: '🥛', t: 'Koko gives you warm milk', f: 'happy' },
  { icon: '🐄', t: 'Your calf is lost', f: 'sad', ok: ['scared'] },
  { icon: '🧱', t: 'A girl takes your bricks without asking', f: 'angry', ok: ['sad'] },
  { icon: '⛈️', t: 'Loud thunder in the night', f: 'scared' },
  { icon: '📿', t: 'You finish your first bead collar', f: 'happy' },
  { icon: '🙅🏾', t: 'Your friend will not play with you', f: 'sad', ok: ['angry'] },
  { icon: '🐕', t: 'A big dog barks at you', f: 'scared' },
  { icon: '🌳', t: 'Resting with Mama under the acacia', f: 'calm' },
  { icon: '🗼', t: 'Your tower falls down again and again', f: 'angry', ok: ['sad'] },
];
// Kind Hearts: someone needs help. Their feeling, then what a kind friend does.
const SEL_KIND = [
  { icon: '🤕', who: 'Naserian fell and hurt her knee', f: 'sad', good: ['🤝', 'Help her up and call Mama'], bad: [['😂', 'Laugh at her'], ['🚶🏾', 'Walk away']] },
  { icon: '🧍🏾', who: 'A new boy stands alone at school', f: 'sad', good: ['👋🏾', 'Say "Supa!" and ask him to play'], bad: [['🙈', 'Pretend you did not see him'], ['🗣️', 'Tell others not to play with him']] },
  { icon: '🐐', who: 'Your sister\'s goat ran away', f: 'sad', good: ['🗣️', 'Help her tell Baba'], bad: [['😝', 'Tease her'], ['🏃🏾', 'Run off to play']] },
  { icon: '😨', who: 'A little boy is scared of the dark', f: 'scared', good: ['🔦', 'Hold his hand and walk with him'], bad: [['👻', 'Make scary noises'], ['🚪', 'Leave him alone']] },
  { icon: '🚗', who: 'Your little brother lost his toy car', f: 'sad', good: ['🔎', 'Help him look for it'], bad: [['😝', 'Laugh at him'], ['🙈', 'Pretend you did not see']] },
];
// Stop, Think, Choose: a problem, one wise choice and what happens after each choice.
const SEL_CHOOSE = [
  { icon: '🟥', t: 'You want the red brick. Your sister is playing with it.', good: ['🙋🏾', 'Ask: "Can I have a turn?"', 'She gives you a turn soon. You play together.'],
    bad: [['✊🏾', 'Grab it from her', 'She cries and the game stops.'], ['😤', 'Shout at her', 'She is sad and will not share.']] },
  { icon: '☕', t: 'You broke Mama\'s cup by mistake.', good: ['🗣️', 'Tell Mama and say sorry', 'Mama hugs you. Mistakes happen.'],
    bad: [['🙈', 'Hide the pieces', 'Someone could cut their foot.'], ['👉🏾', 'Say your brother did it', 'Your brother is sad and Mama is worried.']] },
  { icon: '🐐', t: 'The goats are eating the maize in the shamba.', good: ['🏃🏾', 'Tell an adult at once', 'Baba moves the goats. The maize is safe.'],
    bad: [['🤷🏾', 'Do nothing', 'The goats eat the maize.'], ['🪨', 'Throw stones at the goats', 'The goats are scared and run away.']] },
  { icon: '🪙', t: 'You find a shilling coin on the path to school.', good: ['👩🏾‍🏫', 'Give it to the teacher', 'The girl who lost it is so happy.'],
    bad: [['🤫', 'Keep it secretly', 'The girl who lost it cries.'], ['🍬', 'Buy sweets with it', 'Someone is still looking for it.']] },
  { icon: '🖍️', t: 'Your friend says your drawing is ugly.', good: ['💬', 'Say: "That hurts my feelings"', 'Your friend says sorry. You draw together.'],
    bad: [['👊🏾', 'Hit your friend', 'Your friend is hurt and you are in trouble.'], ['🗑️', 'Tear up your drawing', 'You lose your drawing.']] },
  { icon: '🍲', t: 'Mama is cooking and the pot is very hot.', good: ['🖐🏾', 'Stay back and wait', 'Supper is ready. Nobody is burnt.'],
    bad: [['👆🏾', 'Touch the pot', 'Ouch! That hurts.'], ['🏃🏾', 'Run around the fire', 'You could fall and get hurt.']] },
];
// Calm-down choices for an angry or upset moment.
const SEL_CALM = { good: [['🌬️', 'Breathe in slowly, breathe out slowly'], ['🖐🏾', 'Count to five on your fingers'], ['🤗', 'Ask Mama for a hug'], ['🧱', 'Squeeze a brick tight, then let go']],
  bad: [['🧱💥', 'Throw the bricks'], ['😡', 'Shout at Koko'], ['🦶🏾', 'Kick the bucket']] };

// ---------- shared bits ----------
const SEL_PRAISE = [{ maa: 'good' }];
const selRead = s => `👩🏾 Mama reads: ${s}`;
function selRound(el, api, host, name) {
  const st = stage(el, host, 's-home', name);
  st.hud(api.tier || 1);
  const R = { st, busy: false, misses: 0,
    frame(body) { R.misses = 0; st.arena.innerHTML = `<div class="sel-top"><span class="sel-badge">💛 Feelings and Friends</span></div>${body}<div data-ctl></div>`; R.busy = false; },
    // A right answer: cheer, star, count it for the level and the badge, then a talk prompt for Mama and Next.
    win(btn, html, talkLine, next) {
      R.busy = true; R.misses = 0;
      if (btn) { btn.classList.add('u-right'); burstAt(btn); restart(btn, 'hop'); }
      SND.play('cheer'); st.kerri('happy'); st.win();
      api.star(1); api.played(); api.bump('sel', 10, 'sel');
      st.say(`${html} <b>Sidai oleng!</b>`, SEL_PRAISE);
      const c = el.querySelector('[data-ctl]');
      c.innerHTML = `${talkLine ? `<p class="sel-talk pop"><span aria-hidden="true">🗣️</span> <b>Talk together:</b> ${esc(talkLine)}</p>` : ''}<div class="row center"><button class="btn big pop">▶ Next</button></div>`;
      const nb = c.querySelector('button'); nb.onclick = () => { SND.play('tap'); next(); };
      c.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      nb.focus({ preventScroll: true });
    },
    // A miss: gentle, never shaming. The button wiggles and rests; after two misses the kind answer glows.
    miss(btn, right, msg) {
      restart(btn, 'wiggle'); btn.disabled = true; SND.play('no'); st.kerri('think');
      if (++R.misses >= 2 && right) right.classList.add('u-hint');
      if (msg) st.say(msg);
    },
  };
  return R;
}
const selOpt = (x, i) => `<button class="sel-opt pop" data-pick="${i}" style="animation-delay:${i * 60}ms"><span class="sel-ic" aria-hidden="true">${x[0]}</span><span>${esc(x[1])}</span></button>`;
const selFaceBtn = (f, i) => `<button class="sel-facebtn pop" data-pick="${f}" style="animation-delay:${i * 60}ms" aria-label="${FEEL[f].en}">${selFace(f, 84)}<span>${FEEL[f].en}<small>${FEEL[f].sw}</small></span></button>`;

// ---------- 1. How Do I Feel? (self-awareness) ----------
GAME_MOUNT.feelings = function (el, api) {
  const tier = api.tier || 1, R = selRound(el, api, 'mama', 'Yeyo (Mama)'), st = R.st;
  let last;
  function round() {
    if (tier < 3) {
      // Name the feeling: which face is happy? Beginner chooses from two faces, Intermediate from four.
      const pool = tier === 1 ? ['happy', 'sad'] : ['happy', 'sad', 'angry', 'scared'];
      const want = pickNew(pool, last); last = want;
      R.frame(`<div class="sel-word" style="--fc:${FEEL[want].c}">${FEEL[want].en} <small>${FEEL[want].sw}</small></div>
        <div class="choices sel-faces">${shuffle(pool).map(selFaceBtn).join('')}</div>`);
      st.say(selRead(`Which face is <b>${FEEL[want].en}</b>? Make that face with your own face too!`));
      el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        if (R.busy) return;
        if (b.dataset.pick !== want) return R.miss(b, el.querySelector(`[data-pick="${want}"]`), selRead(`That face is ${FEEL[b.dataset.pick].en}. Look at the mouth and eyes. Try again.`));
        R.win(b, `Yes! That face is <b>${FEEL[want].en}</b>, ${FEEL[want].sw}.`, FEEL[want].talk, round);
      });
    } else {
      // Advanced: a moment from the day. How would you feel? Then: feelings can be big or small.
      const m = pickNew(SEL_MOMENTS, last); last = m;
      const opts = shuffle([m.f, ...shuffle(Object.keys(FEEL).filter(f => f !== m.f && !(m.f === 'happy' && f === 'calm') && !(m.f === 'calm' && f === 'happy'))).slice(0, 3)]);
      R.frame(`<div class="sel-moment pop"><span aria-hidden="true">${m.icon}</span><b>${esc(m.t)}</b></div><div class="choices sel-faces">${opts.map(selFaceBtn).join('')}</div>`);
      st.say(selRead(`${esc(m.t)}. How would you feel?`));
      el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        if (R.busy) return;
        const f = b.dataset.pick; // more than one feeling can be right: a lost calf can make you sad or scared
        if (f !== m.f && !(m.ok || []).includes(f)) return R.miss(b, el.querySelector(`[data-pick="${m.f}"]`), selRead(`Hmm, would you feel ${FEEL[f].en}? Think about it again.`));
        R.win(b, `Yes, you could feel <b>${FEEL[f].en}</b> (${FEEL[f].sw}). All feelings are OK.`, FEEL[f].talk, round);
      });
    }
  }
  round();
};

// ---------- 2. Calm Like the Acacia (self-management) ----------
// Press and hold the sun to breathe in (it grows), let go to breathe out (it shrinks). Three slow breaths.
GAME_MOUNT.calm = function (el, api) {
  const tier = api.tier || 1, R = selRound(el, api, 'mama', 'Yeyo (Mama)'), st = R.st;
  function breathe(done) {
    let n = 0, t0 = 0, holding = false, raf = 0;
    R.frame(`<div class="sel-breath"><button class="sel-sun" data-sun aria-label="Press and hold to breathe in, let go to breathe out"><span>🌞</span></button>
      <p class="sel-breath-say" aria-live="polite" data-bsay>Press and hold the sun. Breathe in slowly...</p>
      <div class="sel-dots" aria-hidden="true">${'<i></i>'.repeat(3)}</div></div>`);
    st.say(selRead('Press and hold the sun while you breathe in, slowly, like smelling a flower. Let go and breathe out, like blowing a candle.'));
    const sun = el.querySelector('[data-sun]'), say = el.querySelector('[data-bsay]'), dots = el.querySelectorAll('.sel-dots i');
    // On a phone the sun sits below the fold: bring it to the middle of the screen.
    sun.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const grow = () => { const s = Math.min(1, (performance.now() - t0) / 3000); sun.style.setProperty('--s', (1 + s * 0.9).toFixed(3)); if (holding) raf = requestAnimationFrame(grow); };
    const down = e => { if (R.busy || holding) return; e.preventDefault(); holding = true; t0 = performance.now(); say.textContent = 'Breathe in... 1, 2, 3'; sun.classList.add('in'); grow(); };
    const up = () => {
      if (!holding) return; holding = false; cancelAnimationFrame(raf); sun.classList.remove('in');
      sun.style.setProperty('--s', 1);
      if (performance.now() - t0 < 1500) { say.textContent = 'A little longer! Hold and breathe in slowly...'; return; }
      dots[n].classList.add('on'); n++;
      say.textContent = n < 3 ? `Breathe out... Good. ${3 - n} more.` : 'Breathe out... You are calm like the acacia.';
      if (n === 3) done(sun);
    };
    sun.addEventListener('pointerdown', down); sun.addEventListener('pointerup', up); sun.addEventListener('pointerleave', up); sun.addEventListener('pointercancel', up);
    sun.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e); });
    sun.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
    sun.addEventListener('contextmenu', e => e.preventDefault());
    // Screen readers activate with a click and no pointer hold: count it as one slow breath.
    sun.addEventListener('click', e => { if (e.detail === 0 && !R.busy && !holding && n < 3) { holding = true; t0 = performance.now() - 1600; up(); } });
  }
  // How big is the feeling? Small, middle or big, before and after breathing (Intermediate and up).
  function meter(q, then) {
    R.frame(`<p class="sel-q">${q}</p><div class="choices sel-meter">${[1, 2, 3].map(v => `<button class="sel-opt pop" data-v="${v}"><span class="sel-ic" aria-hidden="true">${selFace(v === 1 ? 'calm' : 'angry', 40 + v * 16)}</span><span>${['A little', 'Some', 'A lot'][v - 1]}</span></button>`).join('')}</div>`);
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (R.busy) return; R.busy = true; SND.play('tap'); then(+b.dataset.v); });
  }
  function round() {
    if (tier === 1) return breathe(sun => R.win(sun, 'Three slow breaths!', FEEL.calm.talk, round));
    if (tier === 2) {
      st.say(selRead('Your tower fell down. How big is the angry feeling?'));
      return meter('🗼 Your tower fell down. How big is the feeling?', before => breathe(() => {
        st.say(selRead('Now, how big is the feeling?'));
        meter('Now, after three slow breaths, how big is it?', after => R.win(el.querySelector(`[data-v="${after}"]`), after < before ? 'The feeling got smaller!' : after === before ? 'Feelings take time. Breathing helps a little each time.' : 'That is OK. Ask Mama for a hug too.', 'Breathe like this together before bed tonight.', round));
      }));
    }
    // Advanced: pick something that helps you calm down (any calm choice is right).
    const m = SEL_MOMENTS.filter(x => x.f === 'angry' || x.f === 'sad')[rnd(0, 3)] || SEL_MOMENTS[2];
    const goods = shuffle(SEL_CALM.good).slice(0, 2), bad = shuffle(SEL_CALM.bad)[0], opts = shuffle([...goods.map(g => [...g, 1]), [...bad, 0]]);
    R.frame(`<div class="sel-moment pop"><span aria-hidden="true">${m.icon}</span><b>${esc(m.t)}</b></div><p class="sel-q">What helps you calm down?</p><div class="sel-opts">${opts.map(selOpt).join('')}</div>`);
    st.say(selRead(`${esc(m.t)}. You feel ${FEEL[m.f].en}. What helps you calm down?`));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      if (R.busy) return;
      const o = opts[+b.dataset.pick];
      if (!o[2]) return R.miss(b, el.querySelector(`[data-pick="${opts.findIndex(x => x[2])}"]`), selRead(`${esc(o[1])} could hurt someone, or you. What else could you do?`));
      breathe(sun => R.win(sun, `Yes! ${esc(o[1])}. Then three slow breaths.`, 'Which calm-down idea do you like best? Practise it today.', round));
    });
  }
  round();
};

// ---------- 3. Kind Hearts (social awareness, empathy) ----------
GAME_MOUNT.kind = function (el, api) {
  const tier = api.tier || 1, R = selRound(el, api, 'naserian', 'Naserian'), st = R.st;
  let last;
  function act(s) {
    const opts = shuffle([[...s.good, 1], ...shuffle(s.bad).slice(0, tier === 1 ? 1 : 2).map(b => [...b, 0])]);
    R.frame(`<div class="sel-moment pop"><span aria-hidden="true">${s.icon}</span><b>${esc(s.who)}</b></div><p class="sel-q">What does a kind friend do?</p><div class="sel-opts">${opts.map(selOpt).join('')}</div>`);
    st.say(selRead(`${esc(s.who)}. What does a kind friend do?`));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      if (R.busy) return;
      const o = opts[+b.dataset.pick];
      if (!o[2]) return R.miss(b, el.querySelector(`[data-pick="${opts.findIndex(x => x[2])}"]`), selRead(`If you ${o[1].toLowerCase()}, how would they feel? Try a kinder way.`));
      if (tier < 3) return R.win(b, `Kind hands! ${esc(s.good[1])}.`, 'Who did you help today? Who helped you?', round);
      // Advanced: and how do they feel now?
      R.busy = true; SND.play('yes');
      setTimeout(() => {
        if (!st.live()) return;
        R.frame(`<div class="sel-moment pop"><span aria-hidden="true">${s.good[0]}</span><b>${esc(s.good[1])}.</b></div><p class="sel-q">How do they feel now?</p><div class="choices sel-faces">${shuffle(['happy', s.f]).map(selFaceBtn).join('')}</div>`);
        st.say(selRead('You were kind. How do they feel now?'));
        el.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => {
          if (R.busy) return;
          if (x.dataset.pick !== 'happy') return R.miss(x, el.querySelector('[data-pick="happy"]'), selRead('Your kindness helps. Look again.'));
          R.win(x, 'Your kindness made them feel better!', 'How do you feel when you are kind? Tell Mama.', round);
        });
      }, 700);
    });
  }
  function round() {
    const s = pickNew(SEL_KIND, last); last = s;
    if (tier === 1) return act(s);
    // Intermediate and Advanced: first notice how they feel.
    const opts = shuffle([s.f, ...shuffle(['happy', 'sad', 'angry', 'scared'].filter(f => f !== s.f)).slice(0, 2)]);
    R.frame(`<div class="sel-moment pop"><span aria-hidden="true">${s.icon}</span><b>${esc(s.who)}</b></div><p class="sel-q">How do they feel?</p><div class="choices sel-faces">${opts.map(selFaceBtn).join('')}</div>`);
    st.say(selRead(`${esc(s.who)}. How do they feel?`));
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      if (R.busy) return;
      if (b.dataset.pick !== s.f) return R.miss(b, el.querySelector(`[data-pick="${s.f}"]`), selRead('Look at what happened to them. How would you feel?'));
      R.busy = true; b.classList.add('u-right'); SND.play('yes'); st.say(`Yes, they feel <b>${FEEL[s.f].en}</b>.`);
      setTimeout(() => st.live() && act(s), 900);
    });
  }
  round();
};

// ---------- 4. Share Fairly (relationship skills, with equal groups) ----------
// Tap a friend's plate to give one; tap a bean on a plate to take it back. Fair = everyone the same.
GAME_MOUNT.share = function (el, api) {
  const tier = api.tier || 1, R = selRound(el, api, 'koko', 'Koko'), st = R.st;
  const FRIENDS = [['girl', 'Naserian', '#e8f5e9'], ['boy', 'Lemayian', '#e1f5fe'], ['ruth', 'Ruth', '#e3f2fd']];
  const ITEMS = [['hv-bean', 'bean', 'beans'], ['hv-maize', 'maize cob', 'maize cobs']];
  function round() {
    const k = tier === 1 ? 2 : tier === 2 ? 3 : rnd(2, 3), each = rnd(2, tier === 1 ? 3 : 4), left = tier === 3 ? 1 : 0, total = k * each + left;
    const it = ITEMS[rnd(0, 1)], plates = Array(k).fill(0);
    let pile = total, done = false;
    R.frame(`<div class="sel-pile" data-pile aria-live="polite"></div><div class="sel-plates">${FRIENDS.slice(0, k).map((f, i) => `<div class="sel-pw"><button class="sel-plate pop" data-plate="${i}" aria-label="Give one to ${f[1]}">${AV(f[0], f[1], f[2])}<b>${f[1]}</b><span class="sel-on" data-on="${i}"></span></button><button class="sel-back" data-back="${i}" aria-label="Take one back from ${f[1]}">− Take back</button></div>`).join('')}</div><div class="row center"><button class="btn alt" data-check>⚖️ Is it fair?</button></div>`);
    st.say(selRead(`Share the ${it[2]} so every friend gets the same. Tap a friend to give one. Tap a ${it[1]} on a plate to take it back.`));
    const draw = () => {
      el.querySelector('[data-pile]').innerHTML = pile ? Array.from({ length: pile }, () => p3d(it[0], it[1])).join('') + `<small>${pile} left</small>` : '<small>All given out</small>';
      plates.forEach((n, i) => { el.querySelector(`[data-on="${i}"]`).innerHTML = Array.from({ length: n }, () => `<i data-back="${i}">${p3d(it[0], it[1])}</i>`).join(''); el.querySelector(`[data-plate="${i}"]`).setAttribute('aria-label', `Give one to ${FRIENDS[i][1]}. ${FRIENDS[i][1]} has ${n}.`); });
    };
    // Tap a plate to give one; tap a bean on a plate, or "Take back", to return it to the pile.
    el.querySelector('.sel-plates').onclick = e => {
      if (R.busy || done) return;
      const back = e.target.closest('[data-back]'), p = e.target.closest('[data-plate]');
      if (back) { if (plates[+back.dataset.back] > 0) { plates[+back.dataset.back]--; pile++; SND.play('tap'); draw(); } return; }
      if (!p || !pile) return;
      plates[+p.dataset.plate]++; pile--; SND.play('tap'); restart(p, 'hop'); draw();
    };
    el.querySelector('[data-check]').onclick = e => {
      if (R.busy || done) return;
      const fair = plates.every(n => n === plates[0]);
      if (pile > left || !fair) {
        restart(e.currentTarget, 'wiggle'); SND.play('no');
        return st.say(selRead(pile > left ? `There are still ${it[2]} to give. Keep sharing.` : `Count each plate: ${plates.join(', ')}. Is it the same for everyone? Move some.`));
      }
      done = true;
      if (!left) return R.win(e.currentTarget, `Fair! Everyone has <b>${each}</b>. ${k} friends × ${each} = ${total}.`, 'Share something real today: beans, a mandazi, a turn on the swing.', round);
      // Advanced: one is left over. What is a kind way?
      const opts = shuffle([['🤲🏾', 'Give it to Mama or Koko', 1], ['📦', 'Save it for the next game', 1], ['😋', 'Keep it all for me', 0]]);
      el.querySelector('[data-ctl]').innerHTML = `<p class="sel-q">Everyone has ${each}. One ${it[1]} is left. What is kind and fair?</p><div class="sel-opts">${opts.map(selOpt).join('')}</div>`;
      st.say(selRead(`Everyone has ${each}. One is left. What is kind and fair?`));
      el.querySelectorAll('[data-ctl] [data-pick]').forEach(b => b.onclick = () => {
        if (R.busy) return;
        const o = opts[+b.dataset.pick];
        if (!o[2]) return R.miss(b, null, selRead('Then the others have less. What is fairer?'));
        R.win(b, `Kind and fair! ${esc(o[1])}.`, 'When is it hard to share? What helps you share?', round);
      });
    };
    draw();
  }
  round();
};

// ---------- 5. Stop, Think, Choose (responsible decisions) ----------
// Red: stop. Yellow: think about each choice and what happens next. Green: choose.
GAME_MOUNT.choose = function (el, api) {
  const tier = api.tier || 1, R = selRound(el, api, 'ruth', 'Ruth'), st = R.st;
  let last;
  function round() {
    const s = pickNew(SEL_CHOOSE, last); last = s;
    const opts = shuffle([[...s.good, 1], ...shuffle(s.bad).slice(0, tier === 1 ? 1 : 2).map(b => [...b, 0])]);
    R.frame(`<div class="sel-light" aria-hidden="true"><i class="r on"></i><i class="y"></i><i class="g"></i></div>
      <div class="sel-moment pop"><span aria-hidden="true">${s.icon}</span><b>${esc(s.t)}</b></div>
      <div class="row center"><button class="btn big pop" data-stop>🛑 Stop and think</button></div><div class="sel-opts" data-opts hidden>${opts.map(selOpt).join('')}</div>`);
    st.say(selRead(`${esc(s.t)} First: STOP. Tap Stop and think.`));
    const light = el.querySelectorAll('.sel-light i');
    el.querySelector('[data-stop]').onclick = e => {
      SND.play('tap'); e.currentTarget.parentElement.remove(); light[0].classList.remove('on'); light[1].classList.add('on');
      el.querySelector('[data-opts]').hidden = false; el.querySelector('[data-opts] [data-pick]')?.focus({ preventScroll: true });
      st.say(selRead('THINK: what could you do? What happens next? Then choose.'));
    };
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      if (R.busy) return;
      const o = opts[+b.dataset.pick];
      if (!o[3]) {
        // Show what would happen, then think again. Never a telling-off.
        b.insertAdjacentHTML('beforeend', `<em class="sel-then">➜ ${esc(o[2])}</em>`);
        return R.miss(b, el.querySelector(`[data-pick="${opts.findIndex(x => x[3])}"]`), selRead(`${esc(o[2])} Let us think again.`));
      }
      light[1].classList.remove('on'); light[2].classList.add('on');
      b.insertAdjacentHTML('beforeend', `<em class="sel-then good">➜ ${esc(o[2])}</em>`);
      R.win(b, `GO! A wise choice. ${esc(o[2])}`, tier === 3 ? 'Think of a problem from today. Stop, think, choose together.' : 'Use stop, think, choose the next time something is hard.', round);
    });
  }
  round();
};

// ---------- With real things: the same skills with the family, no screen needed ----------
const SEL_REAL = {
  feelings: [['✏️', 'Draw faces in the sand with a stick: happy, sad, angry, scared.'], ['🎭', 'Mama makes a face. The child names the feeling. Then swap.'], ['🗣️', 'Say one thing that made you happy today.']],
  calm: [['🌸', 'Smell the flower: breathe in through the nose, slowly.'], ['🕯️', 'Blow the candle: breathe out through the mouth, slowly.'], ['🪨', 'Lie down with a leaf on your tummy. Watch it go up and down 5 times.']],
  kind: [['🫙', 'Put a cup by the door. Each kind thing today, add a stone.'], ['🤝', 'Do one kind thing now: help carry, share, or say something nice.'], ['🔢', 'At night, count the kindness stones together.']],
  share: [['🫘', 'Put 12 beans on a plate. Share them on 2, then 3, then 4 plates.'], ['⚖️', 'Check: does every plate have the same? Count together.'], ['🔁', 'Take turns with one toy: count to 10, then pass it on.']],
  choose: [['🧱', 'Hold up a red brick: STOP. A yellow brick: THINK. A green brick: GO.'], ['❓', 'Mama tells a small problem from your day.'], ['🗣️', 'The child says two choices and what happens next, then picks one.']],
};
for (const id in SEL_REAL) UNPLUGGED_MOUNT[id] = function (el, api) {
  const st = stage(el, 'mama', 's-home', 'Yeyo (Mama)'), steps = SEL_REAL[id];
  const show = () => {
    st.hud('🫘', ''); st.kerri('think');
    st.arena.innerHTML = `<div class="sel-top"><span class="sel-badge">💛 Play it together</span></div><ol class="sel-steps">${steps.map(([i, t]) => `<li><span aria-hidden="true">${i}</span>${esc(t)}</li>`).join('')}</ol><div data-ctl></div>`;
    st.say(selRead('Do these together, then tap We did it.'));
    uJudge(el.querySelector('[data-ctl]'), b => {
      burstAt(b); SND.play('cheer'); st.kerri('happy'); st.win(); api.star(1); api.played(); api.bump('sel', 10, 'sel');
      st.say('<b>Sidai oleng!</b> Well played together.', SEL_PRAISE);
      el.querySelector('[data-ctl]').innerHTML = '<div class="row center"><button class="btn big pop">▶ Again</button></div>';
      el.querySelector('[data-ctl] button').onclick = show;
    }, show, st, show);
  };
  show();
};

// ---------- the section on the Games page, with a daily feelings check-in ----------
// The phone's own calendar day (Kenya time), so a check-in after midnight counts for the new day.
const selDay = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA');
const SEL = {
  ids: ['feelings', 'calm', 'kind', 'share', 'choose'],
  skill: { feelings: 'Knowing my feelings', calm: 'Calming my body', kind: 'Caring for others', share: 'Sharing and turns', choose: 'Wise choices' },
  section() {
    const ok = f => own(FEEL, String(f)) ? f : null, mood = ok((S.mood || {})[selDay()]), week = Array.from({ length: 7 }, (_, i) => { const d = selDay(Date.now() - (6 - i) * 864e5); return [d, ok((S.mood || {})[d])]; });
    return `<div class="sec" id="sel"><h2>💛 Feelings and Friends</h2><span class="mute small">Social and emotional learning</span></div>
    <div class="card sel-check"><div><b>How do you feel today?</b><p class="small mute" style="margin:2px 0 0">Tap a face. It stays on this phone only.</p></div>
      <div class="sel-moods" role="group" aria-label="How do you feel today?">${Object.keys(FEEL).map(f => `<button class="sel-mood ${mood === f ? 'on' : ''}" data-mood="${f}" aria-pressed="${mood === f}" aria-label="${FEEL[f].en}">${selFace(f, 52)}<span>${FEEL[f].en}</span></button>`).join('')}</div>
      <div class="sel-week" aria-label="This week">${week.map(([d, f]) => `<span title="${d}">${f ? selFace(f, 26) : '<i></i>'}</span>`).join('')}</div>
      ${mood ? `<p class="sel-talk"><span aria-hidden="true">🗣️</span> ${esc(FEEL[mood].talk)}${mood === 'angry' || mood === 'sad' || mood === 'scared' ? ' <a href="#/game/calm">Try Calm Like the Acacia →</a>' : ''}</p>` : ''}</div>
    <div class="grid g5">${GAMES.filter(g => g.sel).map(g => tile(g).replace('</h3>', `</h3><small class="sel-skill">${SEL.skill[g.id]}</small>`)).join('')}</div>`;
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mood]'); if (!b) return;
  if (!own(FEEL, b.dataset.mood)) return; S.mood = S.mood || {}; S.mood[selDay()] = b.dataset.mood;
  for (const d of Object.keys(S.mood).sort().slice(0, -60)) delete S.mood[d]; // keep two months at most
  save(); SND.play('tap'); render(); document.getElementById('sel')?.scrollIntoView({ block: 'start' });
  document.querySelector(`[data-mood="${b.dataset.mood}"]`)?.focus({ preventScroll: true });
});

TILE_ART.feelings = () => `<span class="sel-tile" aria-hidden="true">${selFace('happy', 56)}${selFace('sad', 44)}</span>`;
TILE_ART.calm = () => '<span class="sel-tile big" aria-hidden="true">🌞🌳</span>';
TILE_ART.kind = () => '<span class="sel-tile big" aria-hidden="true">🤝🏾💛</span>';
TILE_ART.share = () => `<span class="sel-tile" aria-hidden="true">${p3d('hv-bean', '')}${p3d('hv-bean', '')}${p3d('hv-bean', '')}<b>⚖️</b></span>`;
TILE_ART.choose = () => '<span class="sel-tile big" aria-hidden="true">🚦</span>';

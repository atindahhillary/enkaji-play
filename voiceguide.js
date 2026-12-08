// Voice Guide: speaks where you are and what each thing is, for mothers and children who do not read.
// Tap once to hear a link or button, tap again within 6 seconds to use it. Every line spoken is a fixed
// sentence below (VOICE_GUIDE_LINES, for Sanau to record) or a fixed data string such as a title or label.
// Uses app.js globals at run time (S, save, speak, hush, esc) and sound.js (playSeq, voiceBusy).

const VG_INTRO = {
  welcome: 'Welcome to Enkaji Play. Tap a picture to hear it. Tap again to open it.',
  home: 'This is home. Tap who is using the phone. Tap again to start.',
  games: 'These are the games. Tap a picture to hear it. Tap again to play.',
  mothers: 'Welcome, Mama. Tap Listen to hear each idea. Then play with your child for five minutes.',
  activities: 'These are brick games for home. Tap a picture to hear it. Tap again to open it.',
  stories: 'These are the stories. Tap a picture to hear it. Tap again to watch.',
  training: 'This is training for facilitators. Tap a session to hear it. Tap again to open it.',
  labs: 'These are the science labs. Tap a lab to hear it. Tap again to open it.',
  progress: 'These are your stars, beads and badges. Well done for playing.',
  guide: 'This is the facilitator guide. Fill in your details to get a plan for your group.',
  assistant: 'This is Plan with AI, for facilitators. Pick your choices, then tap Make a plan. It needs internet.',
  cards: 'These are activity cards to print. Tap Print to print them all.',
  bricks: 'These are the six bricks. Tap a brick to hear its colour.',
  notfound: 'This page is not here. Tap Go home.',
};
VG_INTRO.team = VG_INTRO.guide;
// Pages with an id: a fixed lead-in, the item's title, then a fixed hint. #/game is left out on purpose:
// the game host talks as soon as the game opens, and the guide must never talk over it.
const VG_LEAD = {
  activity: ['Here is a brick game.', id => ACT[id] && ACT[id].t, 'Tap Listen to hear each step.'],
  story: ['Here is a story.', id => (STORIES.find(s => s.id === id) || {}).t, 'Tap Play story to watch.'],
  lab: ['Here is a science lab.', id => LAB[id] && LAB[id].t, 'Tap Listen to hear the problem.'],
  module: ['Here is a training session.', id => (MODULES.find(m => m.id == id) || {}).t, 'Tap Listen to hear each key idea.'],
};
const VG_ON = 'Voice guide on. Tap once to hear. Tap again to go.', VG_OFF = 'Voice guide off.';

// What the guide covers, and what it leaves alone (Listen buttons, games, lab sims, forms, story controls).
const VG_TAP = 'a[href], button.btn, button.card, [data-hear]';
const VG_CHOICE = '.chip, [data-pred], [data-self], [data-tier], [data-gmode], [data-f], [data-t], [role="tab"], [aria-pressed], .quiz button';
const VG_SKIP = '[data-say], [data-maa], .listen, [data-maamode], [data-rec], .stage, #game, #labSim, .ctl, input, select, textarea, label, dialog, #sndBtn, .skip, .vg-toggle, [data-vg-skip]';
const VG_LISTEN_ROUTES = ['training', 'module', 'activities', 'labs', 'progress', 'guide', 'team', 'bricks'];

const VOICE_GUIDE = window.VOICE_GUIDE = (() => {
  const on = () => typeof S !== 'undefined' && (S.vg ?? S.role !== 'leader');
  const clean = s => String(s || '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣←-⇿]/gu, ' ').replace(/\s+/g, ' ').trim();
  const labelOf = el => {
    const h = el.dataset.hear || el.getAttribute('aria-label'); if (h) return clean(h);
    const x = el.querySelector('h1,h2,h3,h4') || (el.classList.contains('stat') && el.querySelector('div span')) || el;
    const c = x.cloneNode(true); c.querySelectorAll('svg,img,.listen,[aria-hidden="true"]').forEach(n => n.remove());
    return clean(c.textContent);
  };
  // Speak fixed lines one after another. Any other speech (a Listen tap, a game host, a new page) stops the chain.
  const say = lines => {
    hush(); let i = 0, g = playSeq.gen;
    const next = () => { if (playSeq.gen !== g || i >= lines.length) return; speak(lines[i++], 'en', next); g = playSeq.gen; };
    next();
  };
  const intro = (r, id) => {
    const L = VG_LEAD[r], t = L && L[1](id);
    return L ? (t ? [L[0], t, L[2]] : [VG_INTRO.notfound]) : r === 'game' ? [] : [VG_INTRO[r] || VG_INTRO.notfound];
  };

  // Tap to hear, tap again to go.
  let armed = null, armT = 0, armTimer; const ARM_MS = 6000; // long enough to hear a title and decide
  const disarm = () => { if (armed) armed.classList.remove('vg-armed'); armed = null; clearTimeout(armTimer); };
  document.addEventListener('click', e => {
    if (!on() || !SND.on || e.target.closest(VG_SKIP)) return;
    const choice = e.target.closest(VG_CHOICE);
    if (choice) { // speak the choice once it is made, unless a game host or the page itself started talking
      const label = labelOf(choice), t0 = talk.id;
      if (label) setTimeout(() => { if (talk.id === t0 && !voiceBusy()) say([label]); }, 0);
      return;
    }
    const el = e.target.closest(VG_TAP);
    if (!el || e.detail === 0) return; // keyboard and screen reader activation goes straight through
    if (armed === el && Date.now() - armT < ARM_MS) return disarm();
    const label = labelOf(el); if (!label) return;
    e.preventDefault(); e.stopImmediatePropagation();
    disarm(); armed = el; armT = Date.now(); el.classList.add('vg-armed');
    armTimer = setTimeout(disarm, ARM_MS);
    say([label]);
  }, true);

  // The toggle: one button, always on screen.
  const btn = document.createElement('button');
  btn.className = 'vg-toggle'; btn.type = 'button';
  const sync = () => { btn.setAttribute('aria-pressed', on()); btn.innerHTML = `<span class="vg-ic" aria-hidden="true">${on() ? '🔊' : '🔇'}</span><span class="vg-t">Voice guide</span>`; };
  btn.onclick = () => { S.vg = !on(); save(); sync(); disarm(); say([S.vg ? VG_ON : VG_OFF]); };
  document.body.appendChild(btn);

  // Small Listen buttons for intro paragraphs and text cards that have none (reading pages only).
  const listen = text => `<button class="listen vg-listen" data-say="${esc(text)}" data-lang="en" aria-label="Listen">🔊</button>`;
  const addListens = r => {
    if (!VG_LISTEN_ROUTES.includes(r)) return;
    const v = document.getElementById('view'), has = el => el.querySelector('.listen, [data-say]');
    v.querySelectorAll('h1 + p, :scope > p').forEach(p => { const t = clean(p.textContent); if (t && !has(p) && !p.nextElementSibling?.matches('.listen')) p.insertAdjacentHTML('afterend', listen(t)); });
    v.querySelectorAll('div.card:not(.collar-card)').forEach(c => {
      const ps = c.querySelectorAll(':scope > p'); if (!ps.length || has(c) || c.closest(VG_SKIP + ', #labOff')) return;
      const t = clean([c.querySelector(':scope > h3'), ...ps].filter(Boolean).map(x => x.textContent).join('. '));
      if (t) c.insertAdjacentHTML('beforeend', listen(t));
    });
    v.querySelectorAll('ol.steps > li').forEach(li => { if (!has(li)) li.insertAdjacentHTML('beforeend', listen(clean(li.textContent))); });
  };

  let last = '', cur = ['', ''];
  return {
    page(r, id) {
      disarm(); sync(); addListens(r); cur = [r, id];
      const key = r + '/' + (id || ''); if (key === last) return; // a re-render on the same page stays quiet
      last = key; if (on()) { const l = intro(r, id); if (l.length) say(l); }
    },
    // Every label and title the guide would speak on the current page, for the recording script.
    labels() {
      const out = intro(cur[0], cur[1]).filter(t => !VOICE_GUIDE_LINES.some(l => l.text === t));
      document.querySelectorAll(VG_TAP + ', ' + VG_CHOICE).forEach(el => { if (!el.closest(VG_SKIP)) out.push(labelOf(el)); });
      return [...new Set(out.filter(Boolean))];
    },
    on, labelOf,
  };
})();

const VOICE_GUIDE_LINES = [
  ...Object.entries(VG_INTRO).filter(([k]) => k !== 'team').map(([where, text]) => ({ text, who: 'sanau', where: '#/' + where })),
  ...Object.entries(VG_LEAD).flatMap(([where, l]) => [l[0], l[2]].map(text => ({ text, who: 'sanau', where: '#/' + where + '/<id>' }))),
  { text: VG_ON, who: 'sanau', where: 'voice guide toggle' }, { text: VG_OFF, who: 'sanau', where: 'voice guide toggle' },
];
window.VOICE_GUIDE_LINES = VOICE_GUIDE_LINES;

// Enkaji Play: router, progress and views. No build step; open index.html or deploy as static files.

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // route args must not reach Object.prototype (#/constructor)
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Progress (stays in this browser only) ----------
const DEF = { name: 'Naserian', stars: 0, badges: [], days: [], played: {}, done: {}, count: {} };
let S;
try { S = { ...DEF, ...JSON.parse(localStorage.getItem('enkaji') || '{}') }; } catch { S = { ...DEF }; }
const save = () => { try { localStorage.setItem('enkaji', JSON.stringify(S)); } catch {} };
// Maa mode: games and stories speak in Sanau's recorded Maa where a Maa line exists.
window.MAA_MODE = !!S.maa;
const maaBtn = () => `<button class="listen maa-mode" data-maamode aria-pressed="${MAA_MODE}">🗣️ ${MAA_MODE ? 'Speaking Maa' : 'Speak Maa'}</button>`;
document.addEventListener('click', e => {
  if (!e.target.closest('[data-maamode]')) return;
  S.maa = window.MAA_MODE = !MAA_MODE; save(); stopSpeech();
  document.querySelectorAll('[data-maamode]').forEach(b => b.outerHTML = maaBtn());
  toast(MAA_MODE ? 'Maa on: Sanau speaks in Maa' : 'Maa off: English and Kiswahili');
});

function streak() {
  let n = 0, d = new Date();
  while (S.days.includes(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function markDay() { if (!S.days.includes(today())) S.days.push(today()); if (streak() >= 3) badge('streak3'); }
function star(n = 1, msg) {
  S.stars += n; markDay(); badge('first'); save();
  toast(msg || `+${n} ⭐ Well done!`); confetti(); winDance(); updateLamb(); SND.play('yes');
}
// A 3D child does a short win dance in the corner (a flipbook strip from tools/studio3d.html), taking turns.
function winDance() {
  document.querySelector('.win-dance')?.remove();
  const who = (winDance.n = (winDance.n || 0) + 1) % 2 ? 'girl' : 'boy';
  const d = document.createElement('div'); d.className = 'win-dance'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<i style="background-image:url(assets/dance-${who}.webp)"></i>`;
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3900); setTimeout(() => d.remove(), 4400);
}
function badge(id) {
  if (S.badges.includes(id)) return;
  S.badges.push(id); save();
  const b = BADGES.find(x => x.id === id);
  setTimeout(() => toast(`🏅 New badge: ${b.t}!`), 1400);
}
// ---------- Levels and bead awards ----------
// Every game has three levels. Win LEVEL_GOAL rounds at a level to earn its bead for your collar.
const LEVEL_GOAL = 5;
const LEVELS = [
  { t: 'Beginner', icon: '🌱', bead: '#ffffff', beadName: 'white' },
  { t: 'Intermediate', icon: '🌿', bead: '#E53935', beadName: 'red' },
  { t: 'Advanced', icon: '🌳', bead: '#1E88E5', beadName: 'blue' },
];
function levelWin(id, tier) {
  S.tw = S.tw || {}; S.tiers = S.tiers || {};
  S.tw[id + tier] = (S.tw[id + tier] || 0) + 1;
  if (S.tw[id + tier] >= LEVEL_GOAL && (S.tiers[id] || 0) < tier) {
    S.tiers[id] = tier; save();
    const L = LEVELS[tier - 1], g = GAMES.find(x => x.id === id);
    setTimeout(() => { toast(`📿 ${L.t} complete! The ${L.beadName} bead for ${g.t} is on your collar.`); confetti(); SND.play('cheer'); }, 1800);
    badge('collar1');
    if (GAMES.every(x => (S.tiers[x.id] || 0) >= 1)) badge('collarWhite');
    if (GAMES.every(x => (S.tiers[x.id] || 0) >= 3)) badge('collarAll');
  }
  save();
}
const beadCount = () => GAMES.reduce((n, g) => n + ((S.tiers || {})[g.id] || 0), 0);
// The child's collar: three beads per game (white, red, blue), grey until earned.
function beadCollar() {
  const beads = GAMES.flatMap(g => LEVELS.map((L, i) => ({ g, L, got: ((S.tiers || {})[g.id] || 0) > i })));
  const n = beads.length;
  return `<svg viewBox="0 0 400 210" class="bead-collar" role="img" aria-label="Bead collar, ${beadCount()} beads earned">
    <path d="M20 20 Q200 330 380 20" fill="none" stroke="#6d4c41" stroke-width="2"/>
    ${beads.map((b, i) => { const a = Math.PI * (i + .5) / n, x = 200 - Math.cos(a) * 180, y = 20 + Math.sin(a) * 170;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${b.got ? 10 : 6.5}" fill="${b.got ? b.L.bead : '#f1e9dc'}" stroke="${b.got ? INK : '#c9bba6'}" stroke-width="${b.got ? 2.5 : 1}"><title>${b.g.t}: ${b.L.t}${b.got ? '' : ' (not yet)'}</title></circle>`; }).join('')}
  </svg>`;
}
// Which part of the Kenyan CBE each game practises (lower primary uses "Activities" names).
const CBE = {
  copy: 'PP1-PP2 Mathematical Activities: visual memory, matching and patterns',
  cattle: 'PP1-Grade 1 Mathematical Activities: counting and number recognition 1-10',
  beads: 'PP1-Grade 2 Mathematical Activities: patterns',
  colour: 'PP1-PP2 Language Activities: colour words in English, Kiswahili and Maa',
  market: 'Grade 1-3 Mathematical Activities: money (Kenyan coins), adding',
  code: 'Logical thinking: sequencing and fixing mistakes (supports Mathematical Activities)',
  harvest: 'PP1-PP2 Mathematical Activities: sorting, grouping and counting',
  milk: 'PP2-Grade 1 Mathematical Activities: counting, more and less (capacity)',
  drum: 'PP1-PP2 Language Activities: listening and auditory memory',
  silabi: 'Grade 1-2 Kiswahili Language Activities: kusoma silabi na maneno',
  letters: 'PP2-Grade 1 English Language Activities: letter-sound recognition',
  herd: 'Grade 1-2 Mathematical Activities: addition and subtraction within 10, then 20',
  firewood: 'Grade 2-3 Mathematical Activities: place value (tens and ones)',
  feelings: 'Social and emotional learning: self-awareness. CBE core competency Self-efficacy; value Love; life skill knowing and naming feelings (in English and Kiswahili)',
  calm: 'Social and emotional learning: self-management. CBE core competencies Self-efficacy and Learning to learn; value Peace; life skill coping with strong feelings',
  kind: 'Social and emotional learning: social awareness and empathy. CBE core competencies Communication and collaboration, Citizenship; values Love and Respect',
  share: 'Social and emotional learning: relationship skills, sharing and taking turns. CBE core competency Communication and collaboration; value Unity and fairness (Social justice); links to Mathematical Activities: equal groups',
  choose: 'Social and emotional learning: responsible decision-making. CBE core competency Critical thinking and problem solving; values Responsibility and Integrity',
  maafirst: 'Supports PP1-Grade 1 Mathematical and Environmental Activities in the language of the catchment area first (numbers, adding and taking away, more and less, living things (animals) and non-living things, memory), then the Kiswahili and English words',
};
function playedGame(id) { const d = today(); S.played[d] = [...new Set([...(S.played[d] || []), id])]; save(); }
function bump(key, need, badgeId) { S.count[key] = (S.count[key] || 0) + 1; if (S.count[key] >= need) badge(badgeId); save(); return S.count[key]; }

let tt;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); }
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 24; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = BRICKS[i % 6].hex; c.style.animationDelay = Math.random() * .4 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 2200);
  }
}

// ---------- Voice: reads text aloud so mothers of any literacy level can follow ----------
// Only real voices: Sanau's or the child's recording of this line, or a sentence joined from their recorded
// pieces. A line nobody has recorded yet is not spoken (no computer voice); the text stays on screen and the
// game waits about as long as it would take to say it.
function speak(text, lang = 'en', onend) {
  if (!SND.on) { onend && onend(); return; }
  if (playLine(text, onend)) return;
  const pieces = !window.MAA_MODE && composeKeys(text); if (pieces) { playSeq(pieces, onend); return; }
  stopSpeech(); // a newer line still silences an older recording
  if (onend) setTimeout(onend, Math.min(4500, 900 + String(text).length * 45));
}
// Speak a Maa word: Mama's own recording if there is one, otherwise the Swahili voice.
// Maa is only ever spoken by a real voice: Mama's own recording, else Sanau's. Never a computer voice.
// hush(): a tap on any Listen button cancels whatever the game was saying, so the two never overlap.
const hush = () => { if (typeof talk === 'function') talk.id = (talk.id || 0) + 1; stopSpeech(); };
function sayMaa(k) { hush(); REC.play('maa-' + k).then(a => a || playSanau(k)); }
document.addEventListener('click', e => { const b = e.target.closest('[data-maa]'); if (b) sayMaa(b.dataset.maa); });
const listenBtn = (text, lang = 'en', label = '🔊 Listen', who = '') => `<button class="listen" data-say="${esc(text)}" data-lang="${lang}"${who ? ` data-who="${who}"` : ''}>${label}</button>`;
// Delegated instead of inline onclick= so the site runs under a CSP without 'unsafe-inline' scripts.
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) print(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { hush(); speak.who = b.dataset.who || 'sanau'; speak(b.dataset.say, b.dataset.lang); } });

// ---------- Shared bits ----------
// Each game wears one brick colour. c = button colour dark enough for white text (AA).
const GAMES = [
  { id: 'copy', t: 'Copy the Model', k: 'sky', c: '#01579B', d: 'Look, remember, build' },
  { id: 'cattle', t: 'Count the Cattle', k: 'o', c: '#B34700', d: 'Count in Maa, Swahili, English' },
  { id: 'beads', t: 'Bead Patterns', k: 'r', c: '#B71C1C', d: 'What comes next?' },
  { id: 'colour', t: 'Colour Hunt', k: 'y', c: '#6B5200', d: 'Find the colour' },
  { id: 'market', t: "Ruth's Market", k: 'b', c: '#0D47A1', d: 'Pay with shillings' },
  { id: 'code', t: 'Code the Cow', k: 'g', c: '#1B5E20', d: 'Arrow cards, find the water' },
  // Mama and child games, shown on the Mama page
  // CBE literacy and numeracy
  { id: 'silabi', t: 'Silabi za Nyumbani', k: 'r', c: '#B71C1C', d: 'Build Kiswahili words' },
  { id: 'letters', t: 'Letter Sounds', k: 'sky', c: '#01579B', d: 'Which picture starts with...?' },
  { id: 'herd', t: 'The Herd Comes and Goes', k: 'o', c: '#B34700', d: 'Add and take away' },
  { id: 'firewood', t: "Mama's Firewood", k: 'y', c: '#6B5200', d: 'Tens and ones' },
  { id: 'maafirst', t: 'Maa First', k: 'g', c: '#1B5E20', d: 'Maths and science in Mama\'s language' },
  // Feelings and Friends (social and emotional learning), shown in their own section (sel.js)
  { id: 'feelings', t: 'How Do I Feel?', k: 'y', c: '#6B5200', d: 'Name feelings', sel: true },
  { id: 'calm', t: 'Calm Like the Acacia', k: 'g', c: '#1B5E20', d: 'Breathe slowly', sel: true },
  { id: 'kind', t: 'Kind Hearts', k: 'r', c: '#B71C1C', d: 'Notice and help', sel: true },
  { id: 'share', t: 'Share Fairly', k: 'o', c: '#B34700', d: 'Everyone the same', sel: true },
  { id: 'choose', t: 'Stop, Think, Choose', k: 'b', c: '#0D47A1', d: 'Wise choices', sel: true },
  { id: 'harvest', t: 'Sort the Harvest', k: 'g', c: '#1B5E20', d: 'Beans, maize, stones', mama: true },
  { id: 'milk', t: 'Milking Time', k: 'sky', c: '#01579B', d: 'Fill the cups, then stop', mama: true },
  { id: 'drum', t: 'Drum Echo', k: 'r', c: '#B71C1C', d: 'Listen and play it back', mama: true },
];
const tile = g => `<a class="tile" href="#/game/${g.id}"><div class="art" style="background:var(--${g.k})">${TILE_ART[g.id]()}<span class="tile-beads">${LEVELS.map((L, i) => `<i style="--bc:${L.bead}" class="${((S.tiers || {})[g.id] || 0) > i ? 'got' : ''}"></i>`).join('')}</span></div><div class="tb"><h3>${g.t}</h3><span class="play" style="background:${g.c}">Play</span></div></a>`;
const dot = k => `<span class="dot" style="--c:var(--${k})" aria-hidden="true"></span>`;
const pill = (c, text) => `<span class="pill tint" style="--pc:${c};background:${c}26">${text}</span>`;
const actCard = a => `<a class="card act" href="#/activity/${a.id}">${S.done[a.id] ? '<span class="done" title="Done">✅</span>' : ''}${buildSVG(a.demo, { u: 14 })}
  <div class="row">${pill(DOMAINS[a.dom].c, DOMAINS[a.dom].icon + ' ' + DOMAINS[a.dom].t)}<span class="pill">${a.mins} min</span></div>
  <h3>${a.t}</h3><p class="small mute" style="margin:0">${AGES[a.age]}</p></a>`;
const storyCover = s => s.pages[0].s();
function updateLamb() { $('#sideLamb').innerHTML = lambSVG('bounce'); }

// ---------- Views ----------
const V = {};

// ---------- Landing page: the first screen for new visitors ----------
// The offline Android app, rebuilt by GitHub Actions on every push (see .github/workflows/android.yml).
// Served by this site (the Android build copies each new APK here), so it downloads straight from enkaji-play.vercel.app.
const APK_URL = 'enkaji-play.apk';
// QR code for the same link (assets/apk-qr.svg): a laptop or a friend's phone shows it, another phone scans it. Hidden inside the app.
const apkQR = () => `<figure class="apk-qr" data-apk><img src="assets/apk-qr.svg" width="132" height="132" alt="QR code: scan it to get Enkaji Play on an Android phone or iPhone"><figcaption>📷 Scan to get the app (Android or iPhone)</figcaption></figure>`;
const HOOK_EN = 'Supa! Takwenya! Every enkaji is a classroom. Six bricks, five minutes a day, and the best teacher a child will ever have: Mama. Games, stories and activities in Maa and English. No reading needed.';
const HOOK_SW = 'Habari! Kila nyumba ni darasa. Matofali sita, dakika tano kwa siku, na mwalimu bora wa mtoto: Mama. Michezo, hadithi na shughuli kwa Kimaasai, Kiswahili na Kiingereza. Huhitaji kusoma.';
V.welcome = () => {
  // Golden hour in the Mara, rendered in 3D (tools/studio3d.html): the family playing with bricks by their enkaji.
  const hero = `<img class="hero3d" src="assets/hero-family.webp" width="880" height="620" alt="Mama, Naserian and Lemayian with six bricks outside their enkaji in the Maasai Mara, cattle grazing behind" decoding="async">`;
  const who = [
    ['girl', '#e1f5fe', 'For children', 'Count cows into the boma, copy Koko\'s tower, find the shuka at Talek market. Every game speaks, so little ones can play alone.', '#/games', '▶ Play now'],
    ['mama', '#ffe9d6', 'For Mama', 'Picture and voice guides, no reading needed. Play while you milk, cook and bead. Record Maa words in your own voice.', '#/mothers', 'Start here, Mama'],
    ['man', '#e3f2fd', 'For facilitators', 'A 3 day training in 6 sessions, a timetable, printable activity cards and a Mama\'s Circle guide.', '#/training', 'Open the training'],
  ];
  const peek = ['cattle', 'milk', 'copy'].map(id => GAMES.find(g => g.id === id));
  return `<div class="landing">

  <section class="l-hero l-sunset">${bgSunset()}
    <div class="l-copy">
      <div class="l-tag">SUPA! TAKWENYA! · MAASAI MARA</div>
      <h1>Every enkaji is a classroom.</h1>
      <p class="l-sub">Six bricks, five minutes a day, and the best teacher a child will ever have: <b>Mama</b>. Games, stories and activities in Maa, Swahili and English. <b>No reading needed.</b></p>
      <div class="l-ctas"><a class="btn big" href="#/games">▶ Play now</a><a class="btn big alt" href="#/mothers">👩🏾 I'm a Mama</a><a class="btn big alt" href="#/training">🎓 I'm a facilitator</a></div>
      <div class="row" style="margin-top:14px"><button class="listen install-chip" data-install>📲 Install the app</button><a class="listen apk-chip" data-apk href="${APK_URL}" download="enkaji-play.apk">🤖 Android APK</a>${listenBtn(HOOK_EN, 'en', '🔊 Listen')}${listenBtn(HOOK_SW, 'sw', '🔊 Sikiliza')}<button class="listen" id="countMaa">🎙️ Hear Sanau count in Maa</button></div>
    </div>
    <div class="l-art">${hero}</div>
  </section>

  <section class="l-stats">${[[ACTIVITIES.length, 'brick activities'], [GAMES.filter(g => !g.sel).length, 'talking games'], [STORIES.length, 'Mara stories'], [3, 'languages'], [6, 'bricks'], ['📶', 'works offline']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</section>

  ${impactHook(true)}
  <div class="sec"><h2>${dot('r')}Something for everyone at home</h2></div>
  <section class="grid g3">${who.map(([k, bg, t, p, href, cta]) => `<a class="card l-who" href="${href}">${AV(k, t, bg)}<h3>${t}</h3><p class="mute">${p}</p><span class="btn">${cta} →</span></a>`).join('')}</section>

  <div class="sec"><h2>${dot('o')}Five minutes, three steps</h2></div>
  <section class="grid g3 l-steps">
    ${[['r', '1', 'Greet', 'Say "Takwenya!" and hold the six bricks. Name the colours together.'], ['g', '2', 'Play', 'One brick challenge or one game. Let the child lead. Mistakes are part of play.'], ['b', '3', 'Talk', 'Ask "Tell me what you built". Praise the trying, not only the answer.']]
      .map(([k, n, t, p]) => `<div class="card"><div class="l-num" style="--c:var(--${k})">${n}</div><h3>${t}</h3><p class="mute" style="margin:0">${p}</p></div>`).join('')}
  </section>

  <div class="sec"><h2>${dot('g')}Take a peek</h2><a href="#/games">All games →</a></div>
  <section class="grid g5">${peek.map(tile).join('')}<a class="tile" href="#/story/${STORIES[0].id}"><div class="cover" aria-hidden="true">${storyCover(STORIES[0])}</div><div class="tb"><h3>${STORIES[0].t}</h3><span class="play" style="background:${STORIES[0].cover}">▶ Watch</span></div></a></section>

  <section class="card l-quote">${lambSVG()}<div><p class="l-q">"Mothers in the Maasai Mara already teach beadwork, herding, songs and respect. Enkaji Play adds a little play to the day they already have."</p>
    <div class="row"><a class="btn alt" href="#/guide">📝 Facilitators: make your own guide →</a></div></div></section>

  <section class="l-final"><h2>Start today. Five minutes. Six bricks.</h2><p>Open it once with signal and it keeps working offline. Install it on your phone like an app.</p>
    <div class="l-ctas"><button class="btn big install-big" data-install>📲 Install the app</button><a class="btn big install-big" data-apk href="${APK_URL}" download="enkaji-play.apk">🤖 Download Android APK</a><a class="btn big" href="#/games">▶ Play now</a><a class="btn big alt" href="#/mothers">👩🏾 I'm a Mama</a><a class="btn big alt" href="#/training">🎓 I'm a facilitator</a></div>${apkQR()}</section>
  </div>`;
};
V.welcome.after = () => {
  S.seen = true; save();
  // Play Sanau counting one to five, one clip after another.
  $('#countMaa').onclick = async () => {
    for (let n = 1; n <= 5; n++) {
      const a = await playSanau('n' + n);
      if (!a) return;
      await new Promise(r => { a.onended = r; a.onerror = r; });
    }
  };
};

// ---------- Impact hook: why Mothers Who Teach exists ----------
// Baseline figures reported by the Mothers Who Teach programme (Maasai Mara). Update here as new data arrives.
const IMPACT = {
  illiteracy: 96.8,        // % of mothers in the Mara who cannot read or write
  engagement: 40,          // % of mothers engaged in their children's education (public schools)
  marriageAge: 17,         // girls are married from as young as this age
  legalAge: 18,            // Kenya's legal minimum age of marriage (Marriage Act, 2014)
};
const IMPACT_SAY = `In the Maasai Mara, ${IMPACT.illiteracy} percent of mothers cannot read. Only ${IMPACT.engagement} percent take part in their children's learning at public schools. Girls are married from as young as ${IMPACT.marriageAge}. Early marriage, the need for a husband's consent, and clan politics keep mothers out of school life. Our play-based programme starts closing the gap, making literacy equitable and accessible, as a first step to empowering indigenous women.`;
// A grid of small mother figures: `lit` of `n` drawn in the accent colour. Text labels carry the meaning too.
function figureGrid(n, lit, cols, label) {
  const fig = (i, on) => `<g class="fig${on ? ' on' : ''}" style="--i:${i}" transform="translate(${(i % cols) * 22 + 11} ${Math.floor(i / cols) * 30 + 12})"><circle r="6.5" cy="-2"/><path d="M-8 22 Q-8 6 0 6 Q8 6 8 22Z"/></g>`;
  return `<svg class="fig-grid" viewBox="0 0 ${cols * 22} ${Math.ceil(n / cols) * 30 + 2}" role="img" aria-label="${label}"><title>${label}</title>${Array.from({ length: n }, (_, i) => fig(i, i < lit)).join('')}</svg>`;
}
function impactHook(compact = false) {
  const canRead = Math.round(100 - IMPACT.illiteracy); // 96.8% cannot read -> about 3 in 100 can
  return `<section class="impact" data-impact>
  <div class="impact-head"><span class="l-tag">THE GAP WE ARE CLOSING</span>
    <h2>Mothers are their children's first teachers. Most were never given the chance to read.</h2>
    ${listenBtn(IMPACT_SAY, 'en', '🔊 Listen')}</div>
  <div class="impact-grid">
    <div class="card stat-big"><b class="count" data-to="${IMPACT.illiteracy}" data-dec="1">0</b><span class="unit">%</span>
      <p>of mothers in the Mara <b>cannot read or write</b></p>
      ${figureGrid(100, canRead, 20, `100 mothers: about ${canRead} can read, ${100 - canRead} cannot`)}
      <p class="small mute">Lit figures: about <b>${canRead} in every 100</b> mothers can read.</p></div>
    <div class="card stat-big"><b class="count" data-to="${IMPACT.engagement}">0</b><span class="unit">%</span>
      <p>of mothers <b>take part in their children's learning</b> at public schools</p>
      ${figureGrid(10, IMPACT.engagement / 10, 10, `10 mothers: ${IMPACT.engagement / 10} take part, ${10 - IMPACT.engagement / 10} do not`)}
      <p class="small mute"><b>6 in every 10</b> mothers are left out of school life.</p></div>
    <div class="card stat-big"><b class="count" data-to="${IMPACT.marriageAge}">0</b><span class="unit">yrs</span>
      <p>girls are <b>married from as young as ${IMPACT.marriageAge}</b>, below Kenya's legal age of ${IMPACT.legalAge}</p>
      <div class="age-bar" role="img" aria-label="Marriage from age ${IMPACT.marriageAge}, legal age ${IMPACT.legalAge}"><i style="left:${(IMPACT.marriageAge - 10) / 15 * 100}%"><em>${IMPACT.marriageAge}</em></i><i class="legal" style="left:${(IMPACT.legalAge - 10) / 15 * 100}%"><em>${IMPACT.legalAge}</em></i></div>
      <p class="small mute">School ends early for many girls who become mothers.</p></div>
  </div>
  ${compact ? '' : `<h3 class="impact-sub">What holds mothers back</h3>
  <div class="grid g3 barriers">
    <div class="card"><span class="b-ic">💍</span><h3>Early marriage</h3><p class="mute" style="margin:0">Girls marry as young as ${IMPACT.marriageAge} and leave school before learning to read with confidence.</p></div>
    <div class="card"><span class="b-ic">🤝</span><h3>Spousal consent</h3><p class="mute" style="margin:0">Many mothers need a husband's permission to join school meetings, classes or training.</p></div>
    <div class="card"><span class="b-ic">🏘️</span><h3>Clan politics</h3><p class="mute" style="margin:0">Clan dynamics shape who is heard, so mothers' voices in school matters are often left out.</p></div>
  </div>`}
  <div class="card impact-answer"><span class="b-ic">🧱</span><div><h3>Our answer: learning through play, at home</h3>
    <p style="margin:0">Mothers Who Teach needs no reading. Six bricks, pictures and a voice in Maa, Swahili and English let every mother teach her child from day one. We start closing the gap and make literacy <b>equitable and accessible</b> in the community, as a first step to <b>empowering indigenous women</b>.</p>
    ${compact ? '<a class="btn" href="#/mothers" style="margin-top:12px">See Mothers Who Teach →</a>' : ''}</div></div>
  <p class="small mute impact-src">Baseline figures reported by the Mothers Who Teach programme, Maasai Mara. Kenya's minimum marriage age is 18 under the Marriage Act, 2014.</p>
</section>`;
}
// Count numbers up and fill the figures when the section scrolls into view.
function animateImpact() {
  const sec = document.querySelector('[data-impact]'); if (!sec) return;
  const run = () => {
    sec.classList.add('in');
    sec.querySelectorAll('.count').forEach(el => {
      const to = +el.dataset.to, dec = +(el.dataset.dec || 0);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to.toFixed(dec); return; }
      const t0 = performance.now(), dur = 1400;
      const tick = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  };
  if (!('IntersectionObserver' in window)) return run();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: .25 });
  io.observe(sec);
}

V.home = () => {
  const d = today(), pick = ACTIVITIES[new Date().getDate() % ACTIVITIES.length];
  // Goal: one screen game AND one real brick activity a day (screens are a treat, bricks are the teacher).
  const g1 = (S.played[d] || []).length > 0, g2 = (S.doneOn || {})[d] > 0, gn = g1 + g2;
  const role = (r, href, av, t, say) => `<a class="card role ${S.role === r ? 'on' : ''}" href="${href}" data-role="${r}">${av}<b>${t}</b>${listenBtn(say, 'en', '🔊', r === 'child' ? 'child' : '')}</a>`;
  return `
  ${shareCard()}
  <section class="who"><h2>Who is using the phone?</h2>
    <div class="roles">
      ${role('child', '#/games', AV('girl', 'A child', '#e1f5fe'), 'A child', 'I want to play! Let us go to the games!')}
      ${role('mama', '#/mothers', AV('mama', 'Mama', '#ffe9d6'), 'Mama', 'Mama. Picture and voice guides for teaching at home.')}
      ${role('leader', '#/training', AV('man', 'Facilitator', '#e3f2fd'), 'Facilitator', 'Facilitator training sessions.')}
    </div></section>
  <section class="hello"><div style="flex:1"><div class="tag">Supa! Takwenya!</div>
    <div class="name">Let's play and learn</div>
    <div style="font-weight:600">Six bricks. Endless ideas. Learning at home in the Maasai Mara.</div></div>
    ${AV('girl', 'Naserian', '#fff3e0')}<div class="hero-band"></div></section>
  <div class="stats">
    <a class="card stat" href="#/progress" style="--c:var(--y)"><span class="ic">⭐</span><div><span>Stars</span><b>${S.stars}</b></div></a>
    <a class="card stat" href="#/progress" style="--c:var(--o)"><span class="ic">🔥</span><div><span>Day Streak</span><b>${streak()}</b></div></a>
    <a class="card stat" href="#/progress" style="--c:var(--r)"><span class="ic">🛡️</span><div><span>Badges</span><b>${S.badges.length}</b></div></a>
  </div>
  <div class="sec"><h2>${dot('o')}Games</h2><a href="#/games">View all →</a></div>
  <div class="grid g5">${GAMES.filter(g => !g.mama && !g.sel).map(tile).join('')}</div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card goal"><h3>Today's Goal</h3><div class="row" style="justify-content:space-between"><span>${g1 ? '✅' : '⬜'} 1 game &nbsp; ${g2 ? '✅' : '⬜'} 1 brick challenge</span><b style="color:var(--brand)">${gn} / 2</b></div><div class="bar"><i style="width:${gn * 50}%"></i></div></div>
    <div class="card keep">${lambSVG()}<div><h3>Keep Going!</h3><p style="margin:0">${gn >= 2 ? 'Goal done! Kerri the Maasai sheep is proud of you!' : 'Play one game, then play with real bricks. Kerri is cheering!'}</p></div></div>
  </div>
  <div class="sec"><h2>${dot('g')}Today's Brick Challenge</h2></div>
  <a class="card act" href="#/activity/${pick.id}" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:16px;align-items:center">${buildSVG(pick.demo, { u: 16, anim: true })}<div><span class="pill">${DOMAINS[pick.dom].icon} ${DOMAINS[pick.dom].t}</span><h2 style="margin-top:8px">${pick.t}</h2><p class="mute">${pick.steps[0]}</p><span class="btn">Let's play →</span></div></a>
  <div class="sec"><h2>${dot('b')}More to explore</h2></div>
  <div class="grid g2">
    <a class="card entry" href="#/stories"><span class="em">📖</span><div><h3>Mara Stories</h3><p class="mute small" style="margin:0">Animated, read-aloud stories with a brick challenge.</p></div></a>
    <a class="card entry" href="#/activities"><span class="em">🧱</span><div><h3>Brick Play</h3><p class="mute small" style="margin:0">${ACTIVITIES.length} activities for home and school.</p></div></a>
    <a class="card entry" href="#/bricks"><span class="em">🌈</span><div><h3>What is Six Bricks?</h3><p class="mute small" style="margin:0">The six colours, the rules and the Home Play Circle.</p></div></a>
    <a class="card entry" href="#/labs"><span class="em">🔬</span><div><h3>Hands-on Labs</h3><p class="mute small" style="margin:0">Ramps, pulleys, bridges and coding: online or with things from home.</p></div></a>
    <a class="card entry" href="#/guide"><span class="em">📝</span><div><h3>My Facilitator Guide</h3><p class="mute small" style="margin:0">Fill in your details and get a plan for your own group.</p></div></a>
    <a class="card entry" href="#/assess"><span class="em">📋</span><div><h3>Brick Check</h3><p class="mute small" style="margin:0">Six Bricks assessments with games, photos and voice. Works without signal.</p></div></a>
    <a class="card entry" href="#/assistant"><span class="em">✨</span><div><h3>Plan with AI</h3><p class="mute small" style="margin:0">A play plan for literacy or numeracy, with tips to say to Mama. Needs internet.</p></div></a>
  </div>
  <div class="card home-apk" data-apk>${apkQR()}<div><h3 style="margin:0">📲 Get the Android app</h3><p class="mute" style="margin:4px 0 10px">Scan the code with another phone, or tap to download. It works without signal.</p><a class="btn" href="${APK_URL}" download="enkaji-play.apk">🤖 Download the APK</a></div></div>`;
};
V.home.after = () => document.querySelectorAll('[data-role]').forEach(a => a.addEventListener('click', e => { if (e.target.closest('[data-say]')) { e.preventDefault(); return; } S.role = a.dataset.role; save(); }));

V.bricks = () => `
  <h1>What is Six Bricks?</h1>
  <p class="mute" style="max-width:720px">Six Bricks is a set of six different coloured DUPLO bricks, a LEGO Foundation tool developed by Hands on Technologies and spread across Africa by <a href="https://www.carefored.co.za/" target="_blank" rel="noopener">Care for Education</a>. Their big idea: children learn through <b>construction, not instruction</b>. A few minutes a day builds memory, movement, language, numbers and self-control.</p>
  <div class="sec"><h2>The six colours</h2><span class="mute small">Tap to hear</span></div>
  <div class="bricks6">${BRICKS.map(b => `<div class="bk-wrap"><button class="bk ${b.k}" style="background:${b.hex}" data-say="${b.name}" data-lang="en">${b.name}<small>${b.sw}</small><small>${b.idea}</small></button><button class="listen" data-maa="${BRICK_MAA[b.k]}" aria-label="${b.name} in Maa">🔊 Maa</button></div>`).join('')}</div>
  <div class="sec"><h2>The Home Play Circle</h2></div>
  <div class="grid g3">
    <div class="card"><h3>1. Greet 👋 <span class="mute small">1 min</span></h3><p>Say "Takwenya!" or "Supa!". Hold the six bricks. Name the colours together.</p></div>
    <div class="card"><h3>2. Play 🧱 <span class="mute small">5 min</span></h3><p>One brick challenge. Let the child lead. Mistakes are part of play.</p></div>
    <div class="card"><h3>3. Talk 💬 <span class="mute small">2 min</span></h3><p>Ask "Tell me what you built". Praise the trying, not only the answer.</p></div>
  </div>
  <div class="sec"><h2>Five qualities of playful learning</h2></div>
  <div class="grid g5">${[['😄', 'Joyful'], ['🌍', 'Meaningful'], ['✋', 'Hands-on'], ['🔁', 'Try again'], ['🤝', 'Together']].map(([i, t]) => `<div class="card badge"><div class="i">${i}</div><b>${t}</b></div>`).join('')}</div>
  <div class="sec"><h2>No bricks? Use the home</h2></div>
  <div class="card"><div class="grid g3">${[['🪨', 'Stones', 'Paint or sort by size'], ['🍾', 'Bottle tops', 'Counting and money'], ['📿', 'Beads', 'Patterns and colours'], ['🌽', 'Maize & beans', 'Sorting and adding'], ['🪵', 'Sticks', 'Letters, bomas, measuring'], ['🏖️', 'Sand tray', 'Writing letters and numbers']].map(([i, t, d]) => `<div class="row"><span style="font-size:2rem">${i}</span><div><b>${t}</b><div class="small mute">${d}</div></div></div>`).join('')}</div></div>
  <div class="sec"><h2>Look after the bricks</h2></div>
  <div class="card"><p>Each child keeps their own six bricks in a small beaded pouch or kiondo. Counting the bricks back into the pouch at the end is already a numbers lesson. Wash the bricks in soapy water once a week.</p></div>`;

V.activities = () => {
  const f = V.activities.f;
  const list = ACTIVITIES.filter(a => (f.age === 'all' || a.age === f.age || a.age === 'both') && (f.dom === 'all' || a.dom === f.dom));
  const chip = (k, v, label) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-f="${k}" data-v="${v}">${label}</button>`;
  return `<h1>Brick Play</h1><p class="mute">${ACTIVITIES.length} activities for home and school. Each one has a picture demo and can be read aloud.</p>
  <div class="chips">${chip('age', 'all', 'All ages')}${chip('age', 'little', '👶🏾 Little Ones 3-5')}${chip('age', 'starter', '🎒 School Starters 6-8')}</div>
  <div class="chips">${chip('dom', 'all', 'All skills')}${Object.entries(DOMAINS).map(([k, d]) => chip('dom', k, d.icon + ' ' + d.t)).join('')}</div>
  <div class="grid g3">${list.map(actCard).join('') || `<div class="card center empty">${lambSVG()}<h3>Nothing here yet</h3><p class="mute">Try another age or skill.</p></div>`}</div>`;
};
V.activities.f = { age: 'all', dom: 'all' };
V.activities.after = () => document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { V.activities.f[b.dataset.f] = b.dataset.v; render(); });

V.activity = id => {
  const a = own(ACT, id) && ACT[id]; if (!a) return V.notfound();
  const d = DOMAINS[a.dom], all = [a.t, ...a.steps.map((s, i) => `Step ${i + 1}. ${s}`)].join(' ');
  return `<a href="#/activities" class="mute no-print">← All brick play</a>
  <div class="row" style="justify-content:space-between;margin:10px 0"><h1 style="margin:0">${a.t}</h1>${listenBtn(all, 'en', '🔊 Listen to all steps')}</div>
  <div class="row" style="margin-bottom:14px">${pill(d.c, d.icon + ' ' + d.t)}<span class="pill">${AGES[a.age]}</span><span class="pill">⏱ ${a.mins} min</span></div>
  <div class="grid g2">
    <div class="card demo"><h3>Watch the demo</h3><div id="demo">${buildSVG(a.demo, { u: 22, anim: true })}</div><button class="btn alt" id="replay">▶ Play again</button></div>
    <div class="card"><h3>You need</h3><p>🧱 ${a.mat}</p><h3>No bricks?</h3><p>🏡 ${a.local}</p>${a.maa ? `<h3>Tip</h3><p>💡 ${a.maa}</p>` : ''}</div>
  </div>
  <div class="sec"><h2>Steps</h2></div>
  <ol class="steps">${a.steps.map((s, i) => `<li style="--sc:${BRICKS[i % 6].hex}"><span>${s}</span>${listenBtn(s)}</li>`).join('')}</ol>
  <div class="sec"><h2>Talk together</h2></div>
  <div class="card">${a.ask.map(q => `<div class="phrase"><b>💬 ${q}</b>${listenBtn(q)}</div>`).join('')}</div>
  <div class="row center no-print" style="margin:24px 0"><button class="btn alt" data-print>🖨️ Print this card</button><button class="btn big" id="didIt">${S.done[id] ? '✅ Done! Play it again for a star' : '🎉 We did it!'}</button></div>`;
};
V.activity.after = id => {
  $('#replay').onclick = () => { $('#demo').innerHTML = buildSVG(ACT[id].demo, { u: 22, anim: true }); };
  $('#didIt').onclick = () => { S.done[id] = (S.done[id] || 0) + 1; S.doneOn = S.doneOn || {}; S.doneOn[today()] = (S.doneOn[today()] || 0) + 1; save(); star(1, '⭐ Great playing together!'); if (Object.keys(S.done).length >= 5) badge('mama'); render(); };
};

V.games = () => `<h1>Games</h1><p class="mute">Short games for children 3-8, matched to the Kenyan CBE. Every game has three levels: 🌱 Beginner, 🌿 Intermediate, 🌳 Advanced. Finish a level to earn a bead for your collar!</p><div class="grid g5">${GAMES.filter(g => !g.mama && !g.sel).map(tile).join('')}</div>
  ${SEL.section()}
  <div class="sec"><h2>🤱🏾 Play with Mama</h2></div><div class="grid g5">${GAMES.filter(g => g.mama).map(tile).join('')}</div>
  <div class="card" style="margin-top:18px"><h3>For grown-ups</h3><p class="mute" style="margin:0">Screens are a treat, not the teacher. After each game, play the same idea with real bricks, stones or beads.</p></div>`;
V.game = id => {
  const g = GAMES.find(x => x.id === id); if (!g) return V.notfound();
  const done = (S.tiers || {})[id] || 0, tier = V.game.tier[id] || Math.min(3, done + 1);
  V.game.tier[id] = tier;
  return `<a href="#/games" class="mute">← All games</a><h1 style="margin-top:10px">${g.t}</h1>
  ${CBE[id] ? `<p class="cbe-tag">📘 ${CBE[id]}</p>` : ''}
  <div class="levels" role="group" aria-label="Level">${LEVELS.map((L, i) => `<button class="lvl-b ${tier === i + 1 ? 'on' : ''}" data-tier="${i + 1}" aria-pressed="${tier === i + 1}">${L.icon} ${L.t} <span class="lvl-bead ${done > i ? 'got' : ''}" style="--bc:${L.bead}" title="${L.beadName} bead"></span></button>`).join('')}</div>
  <div class="lvl-progress" id="lvlProg"></div>
  <div class="row" style="margin:0 0 10px">${maaBtn()}<span class="play-mode" role="group" aria-label="How to play"><button class="chip" data-gmode="phone" aria-pressed="${V.game.mode !== 'real'}">📱 On the phone</button><button class="chip" data-gmode="real" aria-pressed="${V.game.mode === 'real'}">🫘 With real things</button></span></div>
  <div class="card gamebox" id="game"></div>`;
};
V.game.tier = {};
// With the voice guide on, the game host first says the level or mode just tapped ("Intermediate"), so it is never talked over.
const leadSay = b => { if (window.VOICE_GUIDE && VOICE_GUIDE.on()) talk.lead = VOICE_GUIDE.labelOf(b); };
V.game.mode = 'phone'; // phone: the screen game; real: the same game with real beans, cups and stones (unplugged.js)
V.game.after = id => {
  document.querySelectorAll('[data-tier]').forEach(b => b.onclick = () => { V.game.tier[id] = +b.dataset.tier; leadSay(b); render(); });
  const tier = V.game.tier[id];
  const prog = () => { const n = Math.min(LEVEL_GOAL, (S.tw || {})[id + tier] || 0), L = LEVELS[tier - 1], got = ((S.tiers || {})[id] || 0) >= tier;
    $('#lvlProg').innerHTML = got ? `<span class="lvl-bead got" style="--bc:${L.bead}"></span> <b>${L.t} complete!</b> You earned the ${L.beadName} bead.`
      : `<span class="lvl-bead" style="--bc:${L.bead}"></span> Win <b>${LEVEL_GOAL - n}</b> more to earn the <b>${L.beadName} bead</b> ${'●'.repeat(n)}${'○'.repeat(LEVEL_GOAL - n)}`; };
  prog();
  document.querySelectorAll('[data-gmode]').forEach(b => b.onclick = () => { V.game.mode = b.dataset.gmode; V.game.scrollNext = true; leadSay(b); render(); });
  const mount = V.game.mode === 'real' && typeof UNPLUGGED_MOUNT !== 'undefined' && UNPLUGGED_MOUNT[id] ? UNPLUGGED_MOUNT[id] : GAME_MOUNT[id];
  if (V.game.scrollNext) { V.game.scrollNext = false; $('#game').scrollIntoView({ block: 'start' }); } // after a mode or level change
  mount($('#game'), { star, badge, bump, speak, tier, played: () => { playedGame(id); levelWin(id, tier); prog(); } });
};

V.stories = () => `<h1>Mara Stories</h1><p class="mute">Animated stories that read themselves aloud in English, with Swahili lines. Each ends with a brick challenge.</p>
  <div class="grid g3">${STORIES.map(s => `<a class="tile" href="#/story/${s.id}"><div class="cover" aria-hidden="true">${storyCover(s)}</div><div class="tb"><h3>${s.t}</h3><span class="play" style="background:${s.cover}">▶ Watch</span></div></a>`).join('')}</div>`;
// Explainer-style story player: the scene builds up piece by piece, the narrator reads,
// a subtitle bar shows the words (like the reference video), soft music plays underneath.
V.story = id => {
  const s = STORIES.find(x => x.id === id); if (!s) return V.notfound();
  return `<a href="#/stories" class="mute">← All stories</a><h1 style="margin-top:10px">${s.t}</h1>
  <div class="story-stage" id="stage"><div class="sbox" id="sbox"></div><div class="subs" id="subs" aria-hidden="true"></div><div class="cap" id="cap" aria-live="polite"></div></div>
  <div class="ctl"><button class="btn alt" id="prev" aria-label="Previous page">◀</button><button class="btn" id="playS">▶ Play story</button><button class="btn alt" id="next" aria-label="Next page">▶</button><button class="listen" id="sayW">🔊 Swahili</button><button class="listen" id="musicB" aria-pressed="true">🎵 Music</button>${maaBtn()}</div>
  <div class="ctl"><div class="dots" id="dots"></div></div>`;
};
V.story.after = id => {
  const s = STORIES.find(x => x.id === id); let i = 0, auto = false, music = true;
  const show = () => {
    const p = s.pages[i], box = $('#sbox'), cap = $('#cap'), subs = $('#subs'); if (!box) return;
    box.style.display = subs.style.display = i === s.pages.length ? 'none' : '';
    if (i === s.pages.length) {
      cap.innerHTML = `<div style="text-align:center"><div style="font-size:3rem">🧱</div><h2>Brick challenge!</h2><p>Now build the story with your bricks.</p><a class="btn" href="#/activity/${s.act}">${ACT[s.act].t} →</a></div>`;
      if (!S.count['story-' + id]) { S.count['story-' + id] = 1; badge('story'); star(2, '⭐⭐ You finished the story!'); }
      auto = false; $('#playS').textContent = '↺ Again'; SND.music(false);
    } else {
      box.innerHTML = p.s(); box.setAttribute('role', 'img'); box.setAttribute('aria-label', p.en);
      subs.textContent = p.en; restart(subs, 'on');
      cap.innerHTML = `<p class="sw">${p.sw}</p>`;
    }
    $('#dots').innerHTML = s.pages.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  };
  const go = d => { i = Math.max(0, Math.min(s.pages.length, i + d)); show(); };
  // Let the scene draw itself in, then narrate, hold a beat, turn the page.
  const step = () => { if (!auto || i >= s.pages.length) return; const page = i; setTimeout(() => { if (!auto || page !== i) return; speak(s.pages[i].en, 'en', () => setTimeout(() => { if (auto && page === i) { go(1); step(); } }, 1200)); }, 1300); };
  const stop = () => { auto = false; stopSpeech(); SND.music(false); $('#playS').textContent = '▶ Play story'; };
  $('#prev').onclick = () => { stop(); go(-1); };
  $('#next').onclick = () => { stop(); go(1); };
  $('#musicB').onclick = e => { music = !music; e.currentTarget.setAttribute('aria-pressed', music); e.currentTarget.textContent = music ? '🎵 Music' : '🔇 Music'; SND.music(music && auto); };
  $('#playS').onclick = () => { if (auto) return stop(); if (i >= s.pages.length) i = 0; auto = true; $('#playS').textContent = '⏸ Pause'; SND.music(music); show(); step(); };
  // The Swahili button always plays Swahili, even in Maa mode.
  $('#sayW').onclick = () => { const p = s.pages[i], m = window.MAA_MODE; if (!p) return; stop(); window.MAA_MODE = false; speak(p.sw, 'sw'); window.MAA_MODE = m; };
  show();
};

V.mothers = () => {
  const t = V.mothers.track, list = ACTIVITIES.filter(a => a.age === t || a.age === 'both').slice(0, 9);
  return `<section class="mama-hero">${AV('mama', 'Mama', '#ffd8b0')}
    <div><div style="font-weight:800;letter-spacing:.06em">TAKWENYA, MAMA! · IKO!</div><h1>Mothers Who Teach</h1>
    <p style="font-size:1.1rem;max-width:560px">You are your child's first and best teacher. You already teach beadwork, songs, cooking and respect. Six bricks add a little play to the day you already have.</p>
    ${listenBtn('Takwenya Mama! You are your child\'s first and best teacher. You do not need to read to teach. Look at the pictures, press the listen button, and play together for five minutes every day.', 'en', '🔊 Listen, Mama')} ${listenBtn('Habari Mama! Wewe ni mwalimu wa kwanza wa mtoto wako. Huhitaji kusoma ili kufundisha. Angalia picha, bonyeza kitufe cha kusikiliza, na mcheze pamoja dakika tano kila siku.', 'sw', '🔊 Sikiliza kwa Kiswahili')}</div></section>
  ${impactHook()}
  <div class="card install-card"><span style="font-size:2.4rem">📲</span><div style="flex:1"><h3 style="margin:0">Put Enkaji Play on your phone</h3><p class="mute" style="margin:4px 0 0">One tap. It gets its own icon and works without signal.</p></div><button class="btn" data-install>Install</button><a class="btn alt" data-apk href="${APK_URL}" download="enkaji-play.apk">🤖 APK</a>${apkQR()}</div>
  <div class="sec"><h2>How to use this</h2></div>
  <div class="how4"><div><span>👀</span>Look at the picture</div><div><span>🔊</span>Press Listen</div><div><span>🧱</span>Play 5 minutes</div><div><span>🤗</span>Praise the trying</div></div>
  <div class="sec"><h2>🤱🏾 Play together on the phone</h2>${listenBtn('Play together on the phone. Sit with your child. Sort the harvest, milk the cow, and play the drum. Then play the same game with real beans, cups and a tin drum.', 'en', '🔊')}</div>
  <p class="mute" style="margin-top:-6px">Sit with your child. Every game speaks, so no reading is needed. Then play the same game with real beans, cups and a tin drum.</p>
  <div class="grid g5">${GAMES.filter(g => g.mama).map(tile).join('')}</div>
  <div class="sec"><h2>🗣️ Maa First: 5 quick questions</h2></div>
  <p class="mute" style="margin-top:-6px">Numbers, adding and memory, asked in Maa first. The game finds your child's level as you play.</p>
  <div class="card mf-embed" id="mfMama"></div>
  <div class="sec"><h2>Play while you work</h2></div>
  <div class="grid g3">${MOMENTS.map(m => `<div class="card"><div class="row" style="justify-content:space-between"><span style="font-size:2.2rem">${m.icon}</span>${listenBtn(m.t + '. ' + m.p)}</div><h3>${m.t}</h3><p class="mute" style="margin:0">${m.p}</p></div>`).join('')}</div>
  <div class="sec"><h2>Choose your child</h2>${listenBtn('Choose your child. Little One is three to five years. School Starter is six to eight years.', 'en', '🔊')}</div>
  <div class="chips"><button class="chip big-chip ${t === 'little' ? 'on' : ''}" data-t="little">👶🏾 Little One, 3-5 years (PP1-PP2)</button><button class="chip big-chip ${t === 'starter' ? 'on' : ''}" data-t="starter">🎒 School Starter, 6-8 years (Grade 1-3)</button></div>
  <div class="grid g3">${list.map(actCard).join('')}</div>
  <div class="sec"><h2>Count in three languages</h2></div>
  <div class="card"><div class="grid g5">${NUMBERS.map(n => `<button class="chip" style="padding:12px" data-maa="n${n.n}"><b style="font-size:1.4rem">${n.n}</b><br>${n.maa}<br><span class="mute small">${n.sw} · ${n.en}</span></button>`).join('')}</div><p class="small mute" style="margin:10px 0 0">Tap a number to hear Sanau count in Maa. Spellings vary, so check them with the mothers.</p></div>
  <div class="sec" id="maa-words"><h2>🎙️ Mama's Voice: Maa words</h2><span class="pill">Used in the games</span></div>
  <div class="card"><p>Every Maa word here is spoken by <b>Sanau</b>, a Maa speaker from the Mara. No computer voice ever speaks Maa. <b>Mama, you can also record each word in your own voice</b> and the games will play YOUR voice to the children. Recordings stay on this phone.</p>
    <p class="small mute">🎙️ Sanau's voice and spelling. In games and stories, tap <b>🗣️ Speak Maa</b> to hear Sanau say the whole line in Maa.</p>
    <div class="grid g3" data-words>${Object.entries(MAA).map(([k, m]) => `<div class="word-row"><div><b>${m.w}</b> 🎙️<div class="small mute">${m.en} · ${m.sw}</div></div><div class="row" style="gap:6px"><button class="listen" data-maa="${k}" aria-label="Play ${m.w}">🔊</button><button class="listen rec ${REC.has('maa-' + k) ? 'has' : ''}" data-rec="${k}" aria-label="Record ${m.w}">🎙️</button></div></div>`).join('')}</div></div>

  <div class="sec"><h2>How we greet in Maa</h2>${listenBtn(GREET_WAYS.map(g => g.t + '. ' + g.p).join(' '), 'en', '🔊')}</div>
  <div class="grid g2">${GREET_WAYS.map(g => `<div class="card"><div class="row" style="justify-content:space-between"><span style="font-size:2rem">${g.icon}</span>${listenBtn(g.t + '. ' + g.p)}</div><h3>${g.t}</h3><p class="mute" style="margin:0">${g.p}</p></div>`).join('')}</div>
  <div class="sec"><h2>Words that help children grow</h2></div>
  <div class="card">${PHRASES.map(p => `<div class="phrase"><div>${p.maa ? `<b>${p.maa}</b> · ` : ''}<b>${p.sw}</b><div class="small mute">${p.en}${p.note ? ' · ' + p.note : ''}</div></div>${listenBtn(p.sw, 'sw')}</div>`).join('')}</div>`;
};
V.mothers.track = 'little';
V.mothers.after = () => {
  // The same adaptive game as a short round; it starts on a tap so the page opens quietly.
  const mf = $('#mfMama'); mf.innerHTML = '<div class="row center" style="padding:18px"><button class="btn big" data-mfstart>▶ Play 5 questions</button></div>';
  mf.querySelector('[data-mfstart]').onclick = () => MAA_FIRST.mount(mf, { rounds: 5, api: { star, bump, played() {} } });
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { V.mothers.track = b.dataset.t; render(); });
  document.querySelectorAll('[data-rec]').forEach(b => b.onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('This phone cannot record. Try Chrome.');
    const k = b.dataset.rec;
    b.textContent = '⏺️'; b.classList.add('recording'); toast(`Say "${MAA[k].w}" now...`);
    try {
      await REC.record('maa-' + k, 2500);
      b.textContent = '🎙️'; b.classList.remove('recording'); b.classList.add('has');
      toast(`✅ Saved! Ashe oleng, Mama.`); sayMaa(k);
      if (Object.keys(MAA).filter(x => REC.has('maa-' + x)).length >= 3) badge('voice');
    } catch { b.textContent = '🎙️'; b.classList.remove('recording'); toast('Microphone not allowed. Allow it in the browser to record.'); }
  });
};

// ---------- My Facilitator Guide: a facilitator fills in their own details and gets a tailored guide ----------
// Follows the Six Bricks approach (Care for Education) and Kenya's Competency-Based Education (CBE).
// Details stay on this device (localStorage), like everything else in Enkaji Play.
// Each activity domain, the CBE learning area it serves and the core competency it practises.
const GUIDE_CBE = {
  num: { area: 'Mathematical Activities', comp: 'Critical Thinking and Problem Solving', watch: 'Counts bricks one by one and says how many (1-10, then to 20).' },
  lit: { area: 'Language Activities', comp: 'Communication and Collaboration', watch: 'Names the colours and tells what they built, in one or two languages.' },
  per: { area: 'Mathematical Activities (shape, pattern and memory)', comp: 'Learning to Learn', watch: 'Copies a 3 to 6 brick model from memory and spots what is different.' },
  phy: { area: 'Psychomotor and Creative Activities', comp: 'Self-efficacy', watch: 'Picks up, presses and balances bricks with steady hands.' },
  sel: { area: 'Social and emotional skills, and values', comp: 'Citizenship', watch: 'Waits for a turn, shares bricks and helps a friend.' },
  cre: { area: 'Creative Activities', comp: 'Creativity and Imagination', watch: 'Builds something new and tells a story about it.' },
  code: { area: 'Mathematical Activities (sequencing and logic)', comp: 'Digital Literacy', watch: 'Gives steps in the right order and fixes a mistake.' },
};
const GUIDE_ROLES = ['ECDE (pre-primary) teacher', 'Lower primary teacher (Grade 1-3)', 'Community facilitator', 'Mother Who Teaches or parent', 'Other'];
const GUIDE_LEVELS = { little: 'PP1-PP2 (4-5 years)', starter: 'Grade 1-3 (6-8 years)', mixed: 'A mixed group (4-8 years)' };
const GUIDE_PLACES = ['Classroom', 'Outdoors, under a tree', "Children's homes", 'Community centre or church'];
const GUIDE_DEF = { name: '', place: '', role: GUIDE_ROLES[2], level: 'little', size: 20, sets: 10, mins: 30, days: 3, weeks: 4, where: GUIDE_PLACES[0], langs: ['Maa', 'Kiswahili', 'English'], focus: ['num', 'lit', 'per', 'sel'], mothers: true, inclusion: false };
const guideData = () => ({ ...GUIDE_DEF, ...(S.guide || {}) });

V.guide = () => {
  const g = guideData(), made = !!(S.guide && S.guide.name);
  const opt = (list, cur) => list.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const chk = (name, val, on, label) => `<label class="gchk"><input type="checkbox" name="${name}" value="${esc(val)}" ${on ? 'checked' : ''}> ${label}</label>`;
  return `<div class="no-print"><a href="#/training" class="mute">← Training</a>
  <h1 style="margin-top:10px">My Facilitator Guide</h1>
  <p class="mute" style="max-width:720px">Tell us about you and your children. Enkaji Play makes a guide just for your group, following the <b>Six Bricks</b> approach from Care for Education and Kenya's <b>Competency-Based Education (CBE)</b>. Your details stay on this phone.</p>
  <p class="small"><a href="#/assistant">✨ Want one session planned for a class? Try Plan with AI →</a></p>
  <form class="card gform" id="gform">
    <div class="grid g2">
      <label>Your name<input name="name" required maxlength="60" value="${esc(g.name)}" placeholder="e.g. Grace Naisiae"></label>
      <label>Where you facilitate<input name="place" maxlength="80" value="${esc(g.place)}" placeholder="School, village or centre"></label>
      <label>You work as<select name="role">${opt(GUIDE_ROLES, g.role)}</select></label>
      <label>Your children<select name="level">${Object.entries(GUIDE_LEVELS).map(([k, t]) => `<option value="${k}" ${k === g.level ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Children in your group<input name="size" type="number" min="1" max="80" value="${g.size}"></label>
      <label>Six Bricks sets you have<input name="sets" type="number" min="0" max="80" value="${g.sets}"></label>
      <label>Minutes per session<select name="mins">${[10, 20, 30, 40].map(m => `<option ${m == g.mins ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <label>Sessions per week<select name="days">${[1, 2, 3, 4, 5].map(d => `<option ${d == g.days ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      <label>Weeks to plan<select name="weeks">${[2, 4, 6, 8].map(w => `<option ${w == g.weeks ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
      <label>Where you meet<select name="where">${opt(GUIDE_PLACES, g.where)}</select></label>
    </div>
    <fieldset><legend>Languages your children speak</legend>${['Maa', 'Kiswahili', 'English'].map(l => chk('langs', l, g.langs.includes(l), l)).join('')}</fieldset>
    <fieldset><legend>What you want to grow (CBE learning areas)</legend>${Object.entries(GUIDE_CBE).map(([k, c]) => chk('focus', k, g.focus.includes(k), `${DOMAINS[k].icon} ${DOMAINS[k].t} <small class="mute">(${c.area})</small>`)).join('')}</fieldset>
    <fieldset><legend>Also include</legend>${chk('mothers', '1', g.mothers, "A monthly Mama's Circle with mothers")}${chk('inclusion', '1', g.inclusion, 'Children with special needs in my group')}</fieldset>
    <div class="row"><button class="btn big" type="submit">📝 ${made ? 'Update my guide' : 'Make my guide'}</button>${made ? '<button class="btn alt" type="button" data-print>🖨️ Print or save as PDF</button>' : ''}</div>
  </form></div>
  <div id="guideOut">${made ? guideHTML(g) : ''}</div>`;
};
V.guide.after = () => {
  const f = $('#gform'); if (!f) return;
  f.onsubmit = e => {
    e.preventDefault();
    const d = new FormData(f), num = (k, lo, hi) => Math.max(lo, Math.min(hi, parseInt(d.get(k), 10) || lo));
    S.guide = {
      name: String(d.get('name') || '').trim().slice(0, 60), place: String(d.get('place') || '').trim().slice(0, 80),
      role: d.get('role'), level: d.get('level'), size: num('size', 1, 80), sets: num('sets', 0, 80), mins: num('mins', 10, 40), days: num('days', 1, 5), weeks: num('weeks', 2, 8),
      where: d.get('where'), langs: d.getAll('langs'), focus: d.getAll('focus'), mothers: !!d.get('mothers'), inclusion: !!d.get('inclusion'),
    };
    if (!S.guide.focus.length) S.guide.focus = ['num', 'lit'];
    save(); badge('guide'); render();
    setTimeout(() => $('#guideOut')?.scrollIntoView({ behavior: 'smooth' }), 80);
  };
};
V.team = V.guide; V.team.after = V.guide.after; // old links to the Team page land here

// ---------- Plan with AI: a short lesson plan from Claude (api/assistant.js) ----------
// Only the choices below are sent: never names or anything typed. Same lists as api/assistant.js.
// Offline or on error, the fixed My Facilitator Guide template is shown instead.
const AI = {
  grades: ['PP1', 'PP2', 'Grade 1', 'Grade 2', 'Grade 3'],
  strands: {
    literacy: ['Listening and speaking', 'Reading: letter sounds and words', 'Writing: pre-writing and letters', 'Language use: new words and sentences'],
    numeracy: ['Classification and sorting', 'Numbers: counting and number sense', 'Measurement: longer, heavier, more', 'Geometry: shapes and patterns'],
  },
  mins: [10, 15, 20, 30, 40],
  materials: ['Six Bricks', 'sticks', 'stones', 'beans', 'bottle tops', 'maize seeds', 'beads', 'sand to draw in', 'paper and pencil'],
  mama: { reads: 'Reads well', some: 'Reads a little', none: 'Does not read' },
  langs: { en: 'Kenyan English', sw: 'Kiswahili' },
  def: { grade: 'PP2', focus: 'numeracy', strand: 'Numbers: counting and number sense', mins: 20, materials: ['Six Bricks', 'stones', 'beans'], mama: 'some', lang: 'en' },
  // The Android app runs the site from inside the APK, so it calls the live site's API.
  url: location.host === 'appassets.androidplatform.net' ? 'https://enkaji-play.vercel.app/api/assistant' : '/api/assistant',
};
const aiState = () => (S.ai = S.ai || { last: { ...AI.def }, plans: [] });

V.assistant = () => {
  const v = aiState().last, opt = (list, cur) => list.map(x => `<option ${x == cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const radio = (name, obj, cur) => Object.entries(obj).map(([k, t]) => `<label class="gchk"><input type="radio" name="${name}" value="${k}" ${k === cur ? 'checked' : ''}> ${t}</label>`).join('');
  const past = aiState().plans;
  return `<div class="no-print"><a href="#/training" class="mute">← Training</a>
  <h1 style="margin-top:10px">✨ Plan with AI</h1>
  <p class="mute" style="max-width:720px">Pick your children's class, what you want to teach and what you have at home. The AI writes a short Six Bricks play plan, a CBE check for understanding and three tips you can say to Mama.</p>
  <p class="ai-note">🔒 Only the choices on this form are sent. No names, no photos, nothing about any child. The AI needs internet; without it you get the <a href="#/guide">My Facilitator Guide</a> plan instead.</p>
  <form class="card gform" id="aiform">
    <div class="grid g2">
      <label>Class<select name="grade">${opt(AI.grades, v.grade)}</select></label>
      <label>Time available (minutes)<select name="mins">${opt(AI.mins, v.mins)}</select></label>
      <label>Focus<select name="focus">${Object.keys(AI.strands).map(k => `<option value="${k}" ${k === v.focus ? 'selected' : ''}>${k === 'literacy' ? '🔤 Literacy' : '🔢 Numeracy'}</option>`).join('')}</select></label>
      <label>CBE strand<select name="strand">${opt(AI.strands[v.focus], v.strand)}</select></label>
    </div>
    <fieldset><legend>Materials at home</legend>${AI.materials.map(m => `<label class="gchk"><input type="checkbox" name="materials" value="${esc(m)}" ${v.materials.includes(m) ? 'checked' : ''}> ${esc(m)}</label>`).join('')}</fieldset>
    <fieldset><legend>Mama</legend>${radio('mama', AI.mama, v.mama)}</fieldset>
    <fieldset><legend>Write the plan in</legend>${radio('lang', AI.langs, v.lang)}</fieldset>
    <div class="row"><button class="btn big" type="submit">✨ Make a plan</button></div>
  </form></div>
  <div id="aiOut" aria-live="polite"></div>
  ${past.length ? `<div class="sec no-print"><h2>Recent plans</h2><span class="small mute">Kept on this phone only</span></div>
  <div class="no-print">${past.map((p, i) => `<button class="card ai-past" data-aipast="${i}"><b>${esc(p.plan.title)}</b><span class="small mute">${esc(p.in.grade)} · ${esc(p.in.strand)} · ${p.in.mins} min${p.vote ? (p.vote > 0 ? ' · 👍' : ' · 👎') : ''}</span></button>`).join('')}</div>` : ''}`;
};

function aiPlanHTML(rec) {
  const p = rec.plan, sw = rec.in.lang === 'sw', L = sw ? 'sw' : 'en', li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
  return `<article class="guide ai-plan">
  <header class="g-cover"><div class="g-brand">✨ Enkaji Play · Plan with AI</div><h1>${esc(p.title)}</h1><p>${esc(p.summary)}</p>
    <div class="g-facts"><span>👧🏾 ${esc(rec.in.grade)}</span><span>${rec.in.focus === 'literacy' ? '🔤' : '🔢'} ${esc(rec.in.strand)}</span><span>⏱ ${rec.in.mins} min</span><span>🧱 ${esc(rec.in.materials.join(', '))}</span></div></header>
  <section><h2>${sw ? 'Kuchangamsha' : 'Warm-up'} · ${p.warmup.mins} min</h2><ol>${li(p.warmup.steps)}</ol></section>
  ${p.activities.map((a, i) => `<section><h2>${i + 1}. ${esc(a.name)} · ${a.mins} min</h2>${a.materials.length ? `<p class="small mute">🧺 ${esc(a.materials.join(', '))}</p>` : ''}<ol>${li(a.steps)}</ol>${a.say ? `<p class="ai-say">💬 ${esc(a.say)}</p>` : ''}</section>`).join('')}
  <section><h2>${sw ? 'Kuangalia uelewa' : 'Check for understanding'}</h2><p>${esc(p.check.task)}</p>
    <div class="g-scroll"><table class="g-rubric ai-rubric"><tbody>${[['EE', 'Exceeding'], ['ME', 'Meeting'], ['AE', 'Approaching'], ['BE', 'Below']].map(([k, t]) => `<tr><th><span class="lg">${t}</span><span class="sm">${k}</span></th><td>${esc(p.check[k])}</td></tr>`).join('')}</tbody></table></div></section>
  <section><h2>${sw ? 'Vidokezo vya kumwambia Mama' : 'Tips to say to Mama'}</h2><ol>${li(p.tips)}</ol>${listenBtn(p.tips.join('. '), L, sw ? '🔊 Sikiliza' : '🔊 Listen')}</section>
  <div class="row no-print">
    <button class="btn alt" data-ai="simpler">🪶 Make simpler</button><button class="btn alt" data-ai="another">🔄 Another idea</button><button class="btn alt" type="button" data-print>🖨️ Print</button>
    <span class="ai-vote">Was this plan useful? <button class="listen" data-vote="1" aria-pressed="${rec.vote === 1}">👍</button><button class="listen" data-vote="-1" aria-pressed="${rec.vote === -1}">👎</button></span>
  </div>
  <footer class="g-foot small">Written by an AI (Claude, from Anthropic) from your choices. Read it before you use it and change anything that does not fit your children. Check it against your CBE designs and your Six Bricks training.</footer>
  </article>`;
}

// Offline or the AI failed: the fixed guide template, shaped by the same choices.
function aiFallback(v, why) {
  const g = { ...guideData(), name: S.guide?.name || 'Your play plan', level: v.grade.startsWith('PP') ? 'little' : 'starter',
    mins: [10, 20, 30, 40].find(m => m >= v.mins) || 40, focus: [v.focus === 'literacy' ? 'lit' : 'num'], weeks: 2 };
  return `<div class="ai-off no-print">📶 <b>${why}</b> Here is a plan from the My Facilitator Guide instead. It works without internet. <a href="#/guide">Change it in My Guide →</a></div>${guideHTML(g)}`;
}

V.assistant.after = () => {
  const f = $('#aiform'); if (!f) return;
  const out = $('#aiOut'), st = aiState();
  f.focus.onchange = () => { f.strand.innerHTML = AI.strands[f.focus.value].map(s => `<option>${esc(s)}</option>`).join(''); };
  const read = () => { const d = new FormData(f); return { grade: d.get('grade'), focus: d.get('focus'), strand: d.get('strand'), mins: +d.get('mins'), materials: d.getAll('materials'), mama: d.get('mama'), lang: d.get('lang') }; };
  let cur = null; // the plan on screen, for the follow-up buttons and the vote
  const show = rec => { cur = rec; out.innerHTML = aiPlanHTML(rec); out.scrollIntoView({ behavior: 'smooth' }); };
  async function go(v, follow) {
    if (!v.materials.length) return toast('Pick at least one material.');
    st.last = v; save();
    if (!navigator.onLine) { out.innerHTML = aiFallback(v, 'No internet, so the AI cannot help right now.'); return; }
    out.innerHTML = `<div class="card ai-wait">✨ ${follow ? 'Changing the plan' : 'Making your plan'}... this takes a few seconds.</div>`;
    f.querySelector('[type=submit]').disabled = true;
    try {
      const r = await fetch(AI.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(40000),
        body: JSON.stringify(follow ? { ...v, follow, previous: cur.plan } : v) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.plan) throw new Error(j.error || 'The AI did not answer.');
      const rec = { at: new Date().toISOString(), in: v, follow: follow || null, plan: j.plan, vote: 0 };
      st.plans = [rec, ...st.plans].slice(0, 5); save(); show(rec);
    } catch (e) {
      out.innerHTML = aiFallback(v, e.name === 'TimeoutError' || e instanceof TypeError ? 'The AI needs internet and could not be reached.' : esc(e.message));
    } finally { f.querySelector('[type=submit]').disabled = false; }
  }
  f.onsubmit = e => { e.preventDefault(); go(read()); };
  out.onclick = e => {
    const b = e.target.closest('[data-ai],[data-vote]'); if (!b || !cur) return;
    if (b.dataset.ai) return go(cur.in, b.dataset.ai);
    cur.vote = cur.vote === +b.dataset.vote ? 0 : +b.dataset.vote; save(); // cur is the same object kept in st.plans
    out.querySelectorAll('[data-vote]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.vote === cur.vote));
    toast(cur.vote ? 'Thank you! Saved on this phone.' : 'Vote removed');
  };
  document.querySelectorAll('[data-aipast]').forEach(b => b.onclick = () => show(st.plans[+b.dataset.aipast]));
};

function guideHTML(g) {
  // Activities that suit the children's level and the chosen focus, cycled across the plan.
  const ages = g.level === 'mixed' ? ['little', 'starter', 'both'] : [g.level, 'both'];
  let pool = ACTIVITIES.filter(a => ages.includes(a.age) && g.focus.includes(a.dom));
  if (pool.length < 3) pool = ACTIVITIES.filter(a => ages.includes(a.age));
  const perSession = g.mins <= 10 ? 1 : g.mins <= 20 ? 2 : 3, warm = g.mins <= 10 ? 2 : g.mins <= 20 ? 3 : 5, close = g.mins <= 10 ? 1 : 3;
  const talk = g.mins <= 10 ? 2 : g.mins <= 20 ? 3 : 5, play = g.mins - warm - talk - close;
  let n = 0; const next = () => pool[n++ % pool.length];
  const weeks = Array.from({ length: g.weeks }, (_, w) => Array.from({ length: g.days }, () => Array.from({ length: perSession }, next)));
  const share = g.sets >= g.size ? 'Every child has their own six bricks, as Six Bricks intends. Hand them out at the start and collect them at the end.'
    : g.sets === 0 ? 'You have no brick sets yet. Use the "No bricks?" idea on each activity card: bottle tops, flat stones or match boxes in six colours. Ask Care for Education or your partner organisation about sets.'
    : `You have ${g.sets} sets for ${g.size} children, so children share: about ${Math.ceil(g.size / g.sets)} children to a set. Work in pairs or small groups and take turns: one child builds, the other checks and copies, then swap.`;
  const big = g.size > 25 ? '<li>Your group is big. Split it into teams of 4 to 6 with a team leader, and walk around while they build.</li>' : g.size <= 8 ? '<li>Your group is small: give every child a turn to lead the warm-up.</li>' : '';
  const langTip = g.langs.length > 1 ? `Say each new word in ${esc(g.langs.join(', then '))}. Start with the language the children speak at home, then add the others.` : `Use ${esc(g.langs[0] || '') || 'the language the children speak at home'} for everything, and add one new word each week.`;
  const maaCols = g.langs.includes('Maa') ? `<p class="small">Colours in Maa (as Sanau says them): ${BRICKS.map(b => `${b.name} = <b>${esc(MAA[BRICK_MAA[b.k]].w)}</b>`).join(', ')}.</p>` : '';
  const comps = [...new Set(g.focus.map(k => GUIDE_CBE[k].comp))];
  const dayName = ['Session 1', 'Session 2', 'Session 3', 'Session 4', 'Session 5'];
  return `<article class="guide">
  <header class="g-cover"><div class="g-brand">🧱 Enkaji Play · Facilitator Guide</div><h1>${esc(g.name)}</h1>
    <p>${esc(g.role)}${g.place ? ' · ' + esc(g.place) : ''}</p>
    <div class="g-facts"><span>👧🏾 ${GUIDE_LEVELS[g.level]}</span><span>👥 ${g.size} children</span><span>🧱 ${g.sets} sets</span><span>⏱ ${g.mins} min, ${g.days}× a week</span><span>📅 ${g.weeks} weeks</span><span>📍 ${esc(g.where)}</span></div>
    <p class="small">Follows the Six Bricks approach from Care for Education and Kenya's Competency-Based Education (CBE). Made ${new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })}.</p></header>

  <section><h2>1. The Six Bricks way</h2><ul>
    <li><b>Every child builds.</b> Six bricks in every child's hands is the heart of it. Children learn by building, not by watching.</li>
    <li><b>Short and often.</b> A few minutes of bricks every session works better than one long lesson.</li>
    <li><b>Ask, don't tell.</b> "What did you build? Which brick is on top? What can you change?" There are no wrong towers, only tries.</li>
    <li><b>Same bricks, new challenge.</b> Repeat games the children know, then make them a little harder.</li>
    <li><b>Joyful, together, local.</b> Use the Mara: cattle, beads, the market, the river. Children learn most from what they know.</li></ul></section>

  <section><h2>2. Your ${g.mins}-minute session</h2><ol class="g-flow">
    <li><b>${warm} min · Warm-up.</b> Name the six colours together${g.langs.length > 1 ? ' in ' + esc(g.langs.join(' and ')) : ''}, then a quick "copy my tower" with 3 bricks.</li>
    <li><b>${play} min · ${perSession === 1 ? 'Main activity' : perSession + ' activities'}.</b> From your plan below. Show it once, then let the children build.</li>
    <li><b>${talk} min · Talk together.</b> Use the questions on the activity card. Every child says one thing about their build.</li>
    <li><b>${close} min · Close.</b> Count the bricks back into the bag together and sing a short song.</li></ol></section>

  <section><h2>3. Your bricks and your group</h2><p>${share}</p><ul>${big}<li>Sit in a circle so every child can see the model.</li>${g.where === 'Outdoors, under a tree' ? '<li>Outdoors: use a mat or a flat board so bricks stay clean and do not get lost in the grass.</li>' : ''}${g.where === "Children's homes" ? '<li>At home: leave one activity card with Mama after each visit, and ask the child to teach it to her.</li>' : ''}</ul></section>

  <section><h2>4. Your ${g.weeks}-week plan</h2>
    ${weeks.map((wk, w) => `<div class="g-week"><h3>Week ${w + 1}</h3><table><tbody>${wk.map((s, d) => `<tr><th>${dayName[d]}</th><td>${s.map(a => `<b>${esc(a.t)}</b> <span class="small mute">(${a.mins} min · ${GUIDE_CBE[a.dom].area})</span>`).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`).join('')}
    <p class="small no-print">Each activity has a full card with steps, pictures and "No bricks?" ideas under <a href="#/activities">Brick Play</a>, and a <a href="#/cards">printable version</a>.</p></section>

  <section><h2>5. Languages</h2><p>${langTip}</p>${maaCols}</section>

  <section><h2>6. Watching progress, the CBE way</h2><p>CBE assesses by watching what children do, not by tests. Once a week, pick five children and mark what you saw.</p>
    <div class="g-scroll"><table class="g-rubric"><thead><tr><th>What to watch for</th><th><span class="lg">Exceeding</span><span class="sm">EE</span></th><th><span class="lg">Meeting</span><span class="sm">ME</span></th><th><span class="lg">Approaching</span><span class="sm">AE</span></th><th><span class="lg">Below</span><span class="sm">BE</span></th></tr></thead>
    <tbody>${g.focus.map(k => `<tr><td>${GUIDE_CBE[k].watch}<br><span class="small mute">${GUIDE_CBE[k].area}</span></td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table></div>
    <p class="small">The four levels are CBE's: Exceeding expectations (EE), Meeting expectations (ME), Approaching expectations (AE), Below expectations (BE).</p></section>

  <section><h2>7. CBE core competencies you will practise</h2><ul>${comps.map(c => `<li>${c}</li>`).join('')}</ul>
    <p class="small">Values to name as they happen: respect (waiting for a turn), unity (building together), responsibility (packing bricks away), love (helping a friend).</p></section>

  ${g.mothers ? `<section><h2>8. Your Mama's Circle (once a month)</h2><ol>
    <li><b>Open with a song</b> the mothers know. Mothers lead it.</li><li><b>Share one success.</b> Each mother tells one thing her child did with the bricks.</li>
    <li><b>Learn one game:</b> ${esc(pool.find(a => a.age === 'both' || a.age === 'little')?.t || pool[0].t)}. Mothers play in pairs, one as child, one as Mama.</li>
    <li><b>Plan the month:</b> pick two games for home and a buddy mother to play with.</li></ol>
    <p class="small">No reading needed: mothers can press 🔊 on every card in Enkaji Play to hear it.</p></section>` : ''}

  ${g.inclusion ? `<section><h2>${g.mothers ? 9 : 8}. Every child included</h2><ul>
    <li>Children who find small things hard to hold can build on a tray or use bigger blocks first.</li>
    <li>For a child who cannot see well, let them feel the studs and count by touch; name colours out loud.</li>
    <li>For a child who cannot hear well, show every step slowly and use gestures; pair them with a kind buddy.</li>
    <li>Give more time, fewer bricks (start with 3), and praise every try. Talk with the family about what works at home.</li></ul></section>` : ''}

  <footer class="g-foot small">Six Bricks is a hands-on learning tool from Care for Education, supported by the LEGO Foundation. This guide is a planning aid made by Enkaji Play; please check it against your school's CBE designs and your Six Bricks training.</footer>
  </article>`;
}

// ---------- Hands-on Labs (labs.js): hub and lab pages ----------
// Each lab follows the 5E lesson steps used in LEGO Education's science lessons (Engage, Explore,
// Explain, Elaborate, Evaluate). Explore has two equal routes, online simulation or offline build
// with local materials, and both fill the same results table.
const labState = id => (S.labs = S.labs || {}, S.labs[id] = S.labs[id] || { pred: null, rows: [], self: {} });
// The 3D labs code (three.js, ~650 KB) is fetched and compiled once, ahead of time while the labs list is open
// or the moment a lab is pressed, so the lab itself opens without that wait. Other pages never load it.
const load3d = () => load3d.p || (load3d.p = import('./3d/labs3d.js').catch(e => { load3d.p = null; throw e; }));
const warm3d = () => { if (!S.lab2d) (window.requestIdleCallback || setTimeout)(() => load3d().catch(() => {})); };
document.addEventListener('pointerdown', e => { if (!S.lab2d && e.target.closest('a[href^="#/lab/"]')) load3d().catch(() => {}); }, true);
V.labs = () => `<h1>🔬 Hands-on Labs</h1>
  <p class="mute" style="max-width:760px">Real science and engineering for children 4 to 8, the hands-on way LEGO Education teaches it, but with things you already have: planks, stones, bottle tops, sisal, jerrycans. Every lab works <b>online</b> in a simulated Mara and <b>offline</b> with local materials. Both give the <b>same result sheet</b>.</p>
  <div class="lab-how card"><b>Every lab has 5 steps:</b> <span>1 Engage: a real problem</span><span>2 Explore: test it</span><span>3 Explain: what we found</span><span>4 Elaborate: a new challenge</span><span>5 Evaluate: what I can do now</span></div>
  <div class="grid g3" style="margin-top:16px">${LABS.map(l => { const st = (S.labs || {})[l.id], n = st ? st.rows.length : 0;
    return `<a class="card lab-card" href="#/lab/${l.id}" style="--lc:${l.c}"><div class="lab-ico">${l.icon}</div><h3>${l.t}</h3><p class="mute small" style="margin:0 0 8px">${l.topic} · ${l.age}</p><p class="small" style="margin:0">${l.q}</p><div class="row small" style="margin-top:10px"><span class="pill">💻 Online</span><span class="pill">🧱 Offline</span>${n ? `<span class="pill">✅ ${n} result${n > 1 ? 's' : ''}</span>` : ''}</div></a>`; }).join('')}</div>`;

V.labs.after = warm3d;
V.lab = id => {
  const l = own(LAB, id) && LAB[id]; if (!l) return V.notfound();
  const st = labState(id), mode = V.lab.mode || 'online';
  const faces = ['😟 Not yet', '🙂 With help', '😄 I can!'];
  return `<a href="#/labs" class="mute no-print">← All labs</a>
  <div class="lab-head" style="--lc:${l.c}"><span class="lab-ico">${l.icon}</span><div><h1 style="margin:0">${l.t}</h1><p class="mute" style="margin:2px 0 0">${l.topic} · ${l.age}</p></div></div>
  <nav class="lab-nav no-print">${['Engage', 'Explore', 'Explain', 'Elaborate', 'Evaluate'].map((s, i) => `<a href="#" data-jump="lab-${s.toLowerCase()}">${i + 1} ${s}</a>`).join('')}</nav>

  <section class="card lab-sec" id="lab-engage"><h2>1 · Engage</h2>
    <div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:12px"><p class="lab-scene" style="flex:1">${l.scene}</p>${listenBtn(l.scene + ' ' + l.q)}</div>
    <p class="lab-q">❓ ${l.q}</p>
    <h3>I can…</h3><ul>${l.ican.map(x => `<li>${x}</li>`).join('')}</ul>
    <h3>Predict first</h3><div class="row">${l.predict.map((p, i) => `<button class="chip" data-pred="${i}" aria-pressed="${st.pred === i}">${p}</button>`).join('')}</div>
    <p class="small mute" style="margin-top:10px">📘 CBE: ${l.cbe}</p></section>

  <section class="card lab-sec" id="lab-explore"><h2>2 · Explore</h2>
    <div class="lab-tabs no-print" role="tablist"><button role="tab" aria-selected="${mode === 'online'}" data-mode="online">💻 Online: simulated Mara</button><button role="tab" aria-selected="${mode === 'offline'}" data-mode="offline">🧱 Offline: local materials</button></div>
    <div class="row no-print lab-view" ${mode === 'online' ? '' : 'hidden'}><button class="chip" data-view2d>${S.lab2d ? '✨ Switch to the 3D world' : '🐢 Slow phone? Use the simple 2D view'}</button><span class="small mute">${S.lab2d ? '' : 'Drag the picture to look around.'}</span></div>
    <div ${mode === 'online' ? '' : 'hidden'} class="lab-sim" id="labSim"></div>
    <div ${mode === 'offline' ? '' : 'hidden'} id="labOff">
      <div class="grid g2"><div class="lab-kit"><h3>In a LEGO Education kit</h3><ul>${l.kit.map(x => `<li>${x}</li>`).join('')}</ul></div>
        <div class="lab-kit local"><h3>With what you have (same job)</h3><ul>${l.local.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
      <h3>Build and test</h3><ol class="steps">${l.build.map((s, i) => `<li style="--sc:${l.c}"><span>${s}</span>${listenBtn(s)}</li>`).join('')}</ol>
      <p class="small mute">Work in groups of four: a builder, a tester, a measurer and a recorder. Swap jobs each test.</p></div>
    <h3 style="margin-top:18px">My results</h3><p class="small mute" style="margin-top:0">The simulation and the offline guide both fill this in for you. You can also type a result in the last row.</p>
    <div class="lab-table" id="labTable">${labTable(l, st)}</div></section>

  <section class="card lab-sec" id="lab-explain"><h2>3 · Explain</h2><div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:12px"><p style="flex:1;margin:0">${l.explain}</p>${listenBtn(l.explain)}</div>
    <p class="small mute">Was your prediction right? ${st.pred != null ? `You said: <b>${l.predict[st.pred]}</b>.` : 'Make a prediction in step 1.'}</p></section>

  <section class="card lab-sec" id="lab-elaborate"><h2>4 · Elaborate</h2><p class="lab-q">🏆 ${l.elaborate}</p>${listenBtn(l.elaborate)}</section>

  <section class="card lab-sec" id="lab-evaluate"><h2>5 · Evaluate</h2>
    <h3>Children: how did I do?</h3>${l.ican.map((x, i) => `<div class="lab-self"><span>${x}</span><div class="row">${faces.map((f, j) => `<button class="chip" data-self="${i}:${j}" aria-pressed="${st.self[i] === j}">${f}</button>`).join('')}</div></div>`).join('')}
    <h3>Facilitator: the four CBE levels</h3>
    <table class="g-rubric lab-rub"><tbody>
      <tr><th>EE · Exceeding</th><td>${l.rubric} Also applies it to a new problem without help.</td></tr>
      <tr><th>ME · Meeting</th><td>${l.rubric}</td></tr>
      <tr><th>AE · Approaching</th><td>Does the tests and records results with help, but cannot yet explain the pattern.</td></tr>
      <tr><th>BE · Below</th><td>Takes part in building but does not yet test or record. Try again with a buddy.</td></tr></tbody></table>
    <div class="row no-print" style="margin-top:14px"><button class="btn" data-print>🖨️ Print my result sheet</button><a class="btn alt" href="#/labs">More labs →</a></div></section>`;
};
V.lab.mode = 'online';
function labTable(l, st) {
  const head = l.cols.map(([, t]) => `<th>${t}</th>`).join('');
  const rows = st.rows.map((r, i) => `<tr><td>${i + 1}</td>${l.cols.map(([k]) => `<td>${esc(r[k] ?? '')}</td>`).join('')}</tr>`).join('');
  const add = `<tr class="no-print lab-add"><td>+</td>${l.cols.map(([k, t]) => `<td><input data-col="${k}" aria-label="${t}" maxlength="30"></td>`).join('')}</tr>`;
  return `<div class="g-scroll"><table class="lab-res"><thead><tr><th>#</th>${head}</tr></thead><tbody>${rows}${add}</tbody></table></div>
    <div class="row no-print" style="margin-top:8px"><button class="btn alt" data-addrow>➕ Add my result</button>${st.rows.length ? '<button class="btn alt" data-clearrows>Clear results</button>' : ''}</div>`;
}
V.lab.after = id => {
  const l = own(LAB, id) && LAB[id]; if (!l) return; const st = labState(id);
  const refresh = () => { $('#labTable').innerHTML = labTable(l, st); bindTable(); };
  const record = row => {
    st.rows.push(row); if (st.rows.length > 40) st.rows.shift(); save(); refresh();
    if (st.rows.length === 1) star(1, '⭐ First result recorded!');
    if (Object.values(S.labs).filter(s => s.rows.length).length >= 3) badge('labs');
  };
  const bindTable = () => {
    const add = $('[data-addrow]'); if (add) add.onclick = () => { const row = {}; let any = false;
      document.querySelectorAll('.lab-add [data-col]').forEach(i => { row[i.dataset.col] = i.value.trim().slice(0, 30); any = any || !!row[i.dataset.col]; });
      if (any) record(row); else toast('Type at least one result first'); };
    const clr = $('[data-clearrows]'); if (clr) clr.onclick = () => { st.rows = []; save(); refresh(); };
  };
  bindTable();
  // The online lab is a live 3D Mara world (3d/labs3d.js, loaded only here). Phones without WebGL, or anyone
  // who picks the simple view, get the 2D lab. Both use the same physics and fill the same table.
  const sim = $('#labSim'), api = { record, say: t => { hush(); speak(t, 'en'); } };
  if (typeof LAB_OFFLINE_MOUNT === 'function') LAB_OFFLINE_MOUNT($('#labOff'), l, api); // guided, voiced local-materials lab
  const go2d = () => { if (sim.isConnected) { sim.innerHTML = ''; l.mount(sim, api); } };
  if (sim) {
    if (S.lab2d) go2d();
    else { sim.innerHTML = '<p class="lab-loading">🌍 Building the 3D Mara…</p>';
      load3d().then(m => { if (!sim.isConnected) return; if (!m.canRun3D()) return go2d(); sim.innerHTML = ''; try { m.MOUNT3D[id](sim, api); } catch { go2d(); } }).catch(go2d); }
  }
  const v2 = $('[data-view2d]'); if (v2) v2.onclick = () => { S.lab2d = !S.lab2d; save(); render(); };
  document.querySelectorAll('[data-pred]').forEach(b => b.onclick = () => { st.pred = +b.dataset.pred; save(); document.querySelectorAll('[data-pred]').forEach(x => x.setAttribute('aria-pressed', x === b)); SND.play('tap'); });
  document.querySelectorAll('[data-self]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.self.split(':').map(Number); st.self[i] = j; save(); document.querySelectorAll(`[data-self^="${i}:"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); SND.play('tap'); });
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { V.lab.mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-selected', x === b));
    $('#labSim').hidden = V.lab.mode !== 'online'; $('#labOff').hidden = V.lab.mode !== 'offline'; $('.lab-view').hidden = V.lab.mode !== 'online'; });
  document.querySelectorAll('[data-jump]').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
};

const RUN = [
  ['Day 1', [['8:30', 'Welcome song, Copy the Model warm-up'], ['9:00', 'Session 1: Why Play?'], ['11:00', 'Session 2: Meet the Six Bricks'], ['14:00', 'Warm-up relay in pairs'], ['15:30', 'Reflect and share']]],
  ['Day 2', [['8:30', 'Tricky Tower warm-up'], ['9:00', 'Session 3: Numbers & Words'], ['11:00', 'Session 4: Body, Mind & Heart'], ['14:00', 'Design a number game'], ['15:30', 'Feelings circle']]],
  ['Day 3', [['8:30', 'Cross the Talek River warm-up'], ['9:00', 'Session 5: Mothers Who Teach'], ['11:00', 'Session 6: Plan Your Own Sessions'], ['14:00', "Home visit practice and a Mama's Circle"], ['15:30', 'Make your facilitator guide']]],
];
V.training = () => `<h1>Training for Facilitators</h1>
  <p class="mute" style="max-width:720px">Six sessions, one for each brick colour, over three days. Each session ends with practice, a reflection and a short quiz that earns a badge.</p>
  <div class="grid g3">${RUN.map(([d, rows]) => `<div class="card run"><h3>${d}</h3>${rows.map(([t, x]) => `<div class="run-row"><b>${t}</b><span>${x}</span></div>`).join('')}</div>`).join('')}</div>
  <div class="row" style="margin:14px 0"><a class="btn" href="#/cards">🖨️ Printable activity cards</a><a class="btn alt" href="#/guide">📝 Make my facilitator guide</a><a class="btn alt" href="#/assistant">✨ Plan with AI</a><a class="btn alt" href="#/assess">📋 Assess a child</a></div>
  <div class="sec"><h2>The six sessions</h2></div>
  <div class="grid g3">${MODULES.map(m => `<a class="card mod" href="#/module/${m.id}" style="--mc:${BRICK[m.c].hex}"><div class="row" style="justify-content:space-between">${pill(BRICK[m.c].hex, 'Session ' + m.id + ' · ' + BRICK[m.c].name)}${S.badges.includes('mod' + m.id) ? '🎓' : ''}</div><h3 style="margin-top:10px">${m.t}</h3><p class="mute small" style="margin:0">${m.sub}</p></a>`).join('')}</div>
` + `  <div class="sec"><h2>The Mama's Circle</h2><span class="pill">Monthly, under a tree</span></div>
  <div class="grid g3">
    <div class="card"><h3>🎶 Open with a song</h3><p>A song everyone knows. Mothers lead it. Then each mother shows how many bricks her child can name.</p></div>
    <div class="card"><h3>🌟 Share one success</h3><p>"My son counted the goats in Maa." Clap for every story. Mothers learn most from each other.</p></div>
    <div class="card"><h3>🧱 Learn one new game</h3><p>The facilitator shows one activity. Mothers play it in pairs, one as "child", one as "Mama".</p></div>
    <div class="card"><h3>🗓️ Plan the month</h3><p>Pick two games for the month. Choose a buddy mother to visit and play with.</p></div>
  </div>
  <div class="sec"><h2>Your facilitator badges</h2></div>
  <div class="grid g5">${BADGES.filter(b => b.fac).map(b => `<div class="card badge ${S.badges.includes(b.id) ? '' : 'lock'}"><div class="i">${b.icon}</div><b class="small">${b.t}</b></div>`).join('')}</div>`;
V.cards = () => `<div class="no-print"><a href="#/training" class="mute">← Training</a><h1 style="margin-top:10px">Printable activity cards</h1><p class="mute">One card per activity: picture, steps and what you need. Print and leave them with mothers.</p><button class="btn" data-print>🖨️ Print all cards</button></div>
  <div class="print-cards">${ACTIVITIES.map(a => `<div class="pcard-print card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${a.t}</h3>${pill(DOMAINS[a.dom].c, DOMAINS[a.dom].icon + ' ' + DOMAINS[a.dom].t)}</div>${buildSVG(a.demo, { u: 12 })}<ol>${a.steps.map(s => `<li>${s}</li>`).join('')}</ol><p class="small"><b>You need:</b> ${a.mat}. <b>No bricks?</b> ${a.local}</p></div>`).join('')}</div>`;
V.module = id => {
  const m = MODULES.find(x => x.id == id); if (!m) return V.notfound();
  const hex = BRICK[m.c].hex;
  return `<a href="#/training" class="mute">← All sessions</a>
  <div class="card" style="border-top:10px solid ${hex};margin-top:10px">${pill(hex, 'Session ' + m.id + ' · ' + BRICK[m.c].name + ' brick')}<h1 style="margin-top:10px">${m.t}</h1><p class="mute">${m.sub}</p>
    <h3>By the end you can</h3><ul>${m.goals.map(g => `<li>${g}</li>`).join('')}</ul></div>
  <div class="sec"><h2>Key ideas</h2></div>
  <div class="grid g2">${m.ideas.map(x => `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${x.h}</h3>${listenBtn(x.h + '. ' + x.p)}</div><p style="margin-top:8px">${x.p}</p></div>`).join('')}</div>
  <div class="sec"><h2>Practice: ${m.practice.h}</h2></div>
  <ol class="steps">${m.practice.steps.map((s, i) => `<li style="--sc:${hex}"><span>${s}</span></li>`).join('')}</ol>
  <div class="card" style="margin-top:16px;background:#fffaf0"><h3>🤔 Reflect</h3><p style="margin:0">${m.reflect}</p></div>
  <div class="sec"><h2>Quick quiz</h2><span class="mute small" id="qs"></span></div>
  <div class="grid g3 quiz">${m.quiz.map((q, qi) => `<div class="card"><b>${qi + 1}. ${q.q}</b>${q.o.map((o, oi) => `<button data-q="${qi}" data-o="${oi}">${o}</button>`).join('')}</div>`).join('')}</div>
  <div class="row" style="justify-content:space-between;margin-top:20px">${m.id > 1 ? `<a class="btn alt" href="#/module/${m.id - 1}">← Session ${m.id - 1}</a>` : '<span></span>'}${m.id < 6 ? `<a class="btn" href="#/module/${m.id + 1}">Session ${m.id + 1} →</a>` : '<a class="btn" href="#/guide">📝 Make my facilitator guide →</a>'}</div>`;
};
V.module.after = id => {
  const m = MODULES.find(x => x.id == id), right = new Set();
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const q = +b.dataset.q, ok = +b.dataset.o === m.quiz[q].a;
    b.classList.add(ok ? 'ok' : 'no');
    if (ok) { right.add(q); b.parentElement.querySelectorAll('button').forEach(x => x.disabled = true); }
    $('#qs').textContent = `${right.size} / ${m.quiz.length} correct`;
    if (right.size === m.quiz.length && !S.badges.includes('mod' + m.id)) { badge('mod' + m.id); star(3, '🎓 Session complete! +3 ⭐'); }
  });
};


V.progress = () => {
  const done = Object.keys(S.done);
  return `<h1>My Progress</h1>
  <div class="stats"><div class="card stat" style="--c:var(--y)"><span class="ic">⭐</span><div><span>Stars</span><b>${S.stars}</b></div></div><div class="card stat" style="--c:var(--o)"><span class="ic">🔥</span><div><span>Day Streak</span><b>${streak()}</b></div></div><div class="card stat" style="--c:var(--g)"><span class="ic">🧱</span><div><span>Activities</span><b>${done.length}</b></div></div></div>
  <div class="sec"><h2>My bead collar</h2><span class="mute small">White = Beginner · Red = Intermediate · Blue = Advanced</span></div>
  <div class="card collar-card">${beadCollar()}<p class="mute small" style="margin:8px 0 0">${beadCount()} of ${GAMES.length * 3} beads. Finish a level in any game to earn its bead.</p></div>
  <div class="sec"><h2>Badges</h2></div>
  ${S.badges.length ? '' : `<div class="card center empty">${lambSVG()}<h3>No badges yet</h3><p class="mute">Play a game or a brick challenge to earn your first one.</p><a class="btn" href="#/games">Let's play</a></div>`}
  <div class="grid g5" style="margin-top:12px">${BADGES.filter(b => !b.fac).map(b => `<div class="card badge ${S.badges.includes(b.id) ? '' : 'lock'}"><div class="i">${b.icon}</div><b>${b.t}</b><div class="small mute">${b.how}</div></div>`).join('')}</div>
  <div class="sec"><h2>📊 How my child is doing in Maa First</h2></div>
  <div class="card">${MAA_FIRST.panel()}</div>
  <div class="sec"><h2>Activities done</h2></div>
  <div class="card">${done.length ? done.map(id => `<div class="phrase"><a href="#/activity/${id}">${ACT[id].t}</a><span>${'⭐'.repeat(Math.min(S.done[id], 5))}</span></div>`).join('') : '<p class="mute" style="margin:0">None yet. Try Today\'s Brick Challenge on the Home page!</p>'}</div>
  <p class="small mute" style="margin-top:16px">Progress is saved on this phone only. Many children share one phone? These are family stars: count them together at the end of the week.</p>
  <div class="card share-set"><b>📊 Anonymous play counts</b> <span class="pill">${S.share ? 'Sharing' : 'Not sharing'}</span>
    <p class="small mute" style="margin:6px 0 10px">Games played and levels reached help us improve Enkaji Play. No names, no voices, no photos. <a href="${PRIVACY_URL}" target="_blank" rel="noopener">What is sent</a></p>
    <button class="btn alt" data-share="${S.share ? 0 : 1}">${S.share ? 'Stop sharing' : 'Share anonymous counts'}</button></div>
  <button class="btn alt" id="reset">Start again</button>`;
};
V.progress.after = () => { $('#reset').onclick = () => { if (confirm('Clear all stars and badges on this device?')) { S = { ...DEF }; save(); render(); } }; };

V.notfound = () => `<h1>Page not found</h1><a class="btn" href="#/home">Go home</a>`;

// A Listen button only shows when Sanau or the child has recorded its words (there is no computer voice).
function canSay(text, who = 'sanau') {
  const w = speak.who; speak.who = who;
  try { return !!(clipKey(text) || lineKey(text) || (!window.MAA_MODE && composeKeys(text))); } finally { speak.who = w; }
}
const hideSilentListens = (root = document) => root.querySelectorAll('[data-say]').forEach(b => { b.hidden = !canSay(b.dataset.say, b.dataset.who || 'sanau'); });

// ---------- Anonymous usage (only if this phone said yes) ----------
// Sends play counts under a random id to api/usage.js for the admin dashboard. Never the child's name,
// recordings, photos or anything typed. Off until someone taps "Yes, share"; one tap turns it off again.
const USAGE_URL = location.host === 'appassets.androidplatform.net' ? 'https://enkaji-play.vercel.app/api/usage' : '/api/usage';
const PRIVACY_URL = 'https://enkaji-play.vercel.app/SECURITY.md'; // absolute: the Android app serves no repo files
function usageRecord() {
  S.uid = S.uid || [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  const days = Object.keys(S.played).sort(), games = {};
  for (const g of GAMES) {
    const d = days.filter(k => S.played[k].includes(g.id)).length, w = [1, 2, 3].map(t => (S.tw || {})[g.id + t] || 0);
    if (d || w.some(Boolean)) games[g.id] = { d, t: (S.tiers || {})[g.id] || 0, w };
  }
  const M = S.mfai, skills = M ? Object.fromEntries(Object.keys(M.th || {}).map(s => [s, { th: M.th[s], n: (M.n || {})[s] || 0 }])) : {};
  return { id: S.uid, plat: window.EnkajiApp ? 'android' : isIOS ? 'ios' : 'web', role: S.role || '', level: S.guide?.level || '', maa: !!S.maa,
    stars: S.stars, badges: S.badges.length, acts: Object.keys(S.done).length, labs: Object.values(S.labs || {}).filter(l => l.rows.length).length,
    days: [...new Set([...S.days, ...days])].sort().slice(-90), games, skills };
}
function syncUsage(force) {
  if (S.share !== true || !navigator.onLine) return;
  if (!force && Date.now() - (S.sentAt || 0) < 10 * 60e3) return; // at most every 10 minutes
  S.sentAt = Date.now(); save();
  fetch(USAGE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(usageRecord()), keepalive: true }).catch(() => {});
}
const shareCard = () => S.share === undefined ? `<div class="card share-ask"><b>📊 Help us improve Enkaji Play?</b>
  <p class="small" style="margin:6px 0 10px">Share anonymous play counts: which games are played and levels reached. <b>No names, no voices, no photos.</b> You can turn it off on the Progress page. <a href="${PRIVACY_URL}" target="_blank" rel="noopener">What is sent</a></p>
  <div class="row"><button class="btn" data-share="1">Yes, share</button><button class="btn alt" data-share="0">No thanks</button></div></div>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-share]'); if (!b) return;
  S.share = b.dataset.share === '1'; save(); toast(S.share ? 'Thank you! Sharing anonymous play counts.' : 'Not sharing. Everything stays on this phone.');
  syncUsage(true); render();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) syncUsage(); });

// ---------- Admin dashboard (#/admin, not in the menu) ----------
// admin.js and admin.css load only when this page opens, so children's pages carry none of it.
// The Android app leaves them out, so there it points to the website.
V.assess = () => '<div class="asx" id="assessRoot"></div>'; // Six Bricks assessments (assess.js)
V.assess.after = arg => ASSESS.mount($('#assessRoot'), arg);
V.admin = () => window.EnkajiApp
  ? `<div class="card center empty"><h2>📊 Admin dashboard</h2><p class="mute">Open it on the website: enkaji-play.vercel.app/admin</p></div>`
  : `<div class="adm" id="adminRoot"><p class="mute">Loading the admin dashboard…</p></div>`;
V.admin.after = () => {
  if (window.EnkajiApp) return;
  const go = () => window.ADMIN && $('#adminRoot') && ADMIN.mount($('#adminRoot'));
  if (window.ADMIN) return go();
  if (!$('link[href="admin.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'admin.css' }));
  if (!$('script[src="admin.js"]')) document.body.append(Object.assign(document.createElement('script'), { src: 'admin.js', onload: go,
    onerror: () => { const r = $('#adminRoot'); if (r) r.innerHTML = '<p class="mute">The admin dashboard needs internet. Try again when you are online.</p>'; } }));
};

// ---------- Router ----------
function render() {
  speak.who = 'sanau'; // each page starts with Sanau; Naserian's games switch to the child's voice
  stopSpeech(); SND.music(false);
  // New visitors land on the welcome page; returning visitors go straight to Home.
  let [, r = 'home', arg] = (location.hash || (S.seen ? '#/home' : '#/welcome')).split('/');
  if (!own(V, r)) r = 'notfound';
  const view = V[r];
  const html = view(arg); $('#view').innerHTML = html;
  if (view.after && html !== V.notfound()) view.after(arg); // unknown ids (#/game/zzz) render not-found with no after
  if (window.VOICE_GUIDE) VOICE_GUIDE.page(r, arg); // speaks the page intro when the voice guide is on
  hideSilentListens();
  if (typeof syncInstall === 'function') syncInstall();
  animateImpact();
  const navKey = { welcome: 'home', activity: 'activities', game: 'games', story: 'stories', module: 'training', cards: 'training', assistant: 'training', bricks: 'home' }[r] || r;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.r === navKey; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); });
// ---------- Install as an app (PWA) ----------
// Android Chrome and Edge fire beforeinstallprompt: we keep it and show our own button.
// iPhone Safari has no prompt, so the button opens step-by-step help instead.
let installEvt = null;
const isInstalled = () => !!window.EnkajiApp || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const INSTALL_STEPS = isIOS
  ? [['1', 'Open this page in <b>Safari</b>.'], ['2', 'Tap the <b>Share</b> button (a square with an arrow up).'], ['3', 'Tap <b>Add to Home Screen</b>, then <b>Add</b>.']]
  : [['1', 'Open this page in <b>Chrome</b>.'], ['2', 'Tap the menu <b>⋮</b> at the top right.'], ['3', 'Tap <b>Install app</b> or <b>Add to Home screen</b>, then <b>Install</b>.']];
const INSTALL_SAY = isIOS ? 'Open this page in Safari. Tap the share button. Then tap Add to Home Screen.'
  : 'Open this page in Chrome. Tap the menu with three dots at the top right. Then tap Install app, or Add to Home screen.';
function installApp() {
  if (installEvt) {
    installEvt.prompt();
    installEvt.userChoice.then(c => { if (c.outcome === 'accepted') toast('📲 Installing Enkaji Play...'); installEvt = null; syncInstall(); });
    return;
  }
  $('#ihSteps').innerHTML = INSTALL_STEPS.map(([n, t]) => `<div class="ih-step"><b class="ih-n">${n}</b><span>${t}</span></div>`).join('');
  const d = $('#installHelp'); d.showModal ? d.showModal() : d.setAttribute('open', '');
}
function syncInstall() {
  const show = !isInstalled();
  $('#installTop').hidden = !show;
  document.querySelectorAll('[data-install]').forEach(b => b.hidden = !show);
  if (window.EnkajiApp) document.querySelectorAll('[data-apk]').forEach(b => b.hidden = true);
  // iPhones cannot open an APK: hide the APK buttons there; the Install buttons show the Add to Home Screen steps.
  else if (isIOS) document.querySelectorAll('a[data-apk], .home-apk').forEach(b => b.hidden = true);
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; syncInstall(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('🎉 Enkaji Play is on your phone!'); syncInstall(); });
document.addEventListener('click', e => { if (e.target.closest('[data-install], #installTop')) installApp(); });
$('#ihClose').onclick = () => { stopSpeech(); const d = $('#installHelp'); d.close ? d.close() : d.removeAttribute('open'); };
$('#ihListen').onclick = () => speak(INSTALL_SAY);
syncInstall();

updateLamb();
render();
setTimeout(syncUsage, 4000); // send counts a moment after opening, if this phone said yes
REC.ready.then(() => location.hash.includes('mothers') && render());
const sndBtn = $('#sndBtn'), sndIcon = () => { sndBtn.textContent = SND.on ? '🔊' : '🔇'; sndBtn.setAttribute('aria-pressed', SND.on); };
sndIcon(); sndBtn.onclick = () => { SND.toggle(); sndIcon(); toast(SND.on ? 'Sound on' : 'Sound off'); };
// Offline: cache the site so it opens without signal in the Mara.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.EnkajiApp) {
  const fill = () => navigator.serviceWorker.ready.then(r => r.active.postMessage('fill')); // fetch any voices and pictures not on the phone yet (sw.js)
  navigator.serviceWorker.register('sw.js').then(fill).catch(() => {}); addEventListener('online', fill);
}

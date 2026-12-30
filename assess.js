// Six Bricks assessments (#/assess): the SNaPCLaP before, after and programme instruments, played with real bricks.
// Everything is saved on the phone first (IndexedDB), so it works with no signal. Finished ratings are sent to
// api/assess.js only if the facilitator switches sending on. Photos and voices never leave the phone unless the
// facilitator saves the evidence pack themselves. Official wording: assess-data.js. Plain help and games: here.
const ASSESS = (() => {
  // ---------- the ten skills, in the order of the paper form ----------
  // area = index into SNAP.areas; look = plain help under the official words (en, sw); tool = the on-screen helper.
  const ITEMS = [
    { k: 'se', area: 0, tool: 'turns', t: ['Tower of turns', 'Mnara wa zamu'],
      play: [['Sit together with six bricks each.', 'Take turns: one brick from you, one from the child.', 'Talk: "Whose turn is it? How do you feel?"'], ['Keti pamoja, kila mtu na matofali sita.', 'Pokezaneni: tofali moja lako, moja la mtoto.', 'Ongea: "Ni zamu ya nani? Unajisikiaje?"']],
      look: ['Waits for a turn, shares, talks kindly, keeps trying, says how they feel.', 'Husubiri zamu, hushiriki, huongea kwa upole, hujaribu tena, husema anavyohisi.'] },
    { k: 'nu', area: 1, tool: 'dice', t: ['Roll and build', 'Tupa na ujenge'],
      play: [['Tap to roll a number.', 'The child builds a tower with that many bricks.', 'Ask: "What if we add one more? Take one away?"'], ['Bonyeza kupata nambari.', 'Mtoto ajenge mnara wa matofali hayo.', 'Uliza: "Tukiongeza moja? Tukiondoa moja?"']],
      look: ['Counts one by one, names colours and shapes, compares more and less, makes patterns.', 'Huhesabu moja moja, hutaja rangi na maumbo, hulinganisha zaidi na pungufu, hutengeneza mfuatano.'] },
    { k: 'nc', area: 1, tool: 'pattern', t: ['What comes next?', 'Ni ipi inafuata?'],
      play: [['Look at the row of bricks together.', 'The child chooses the brick that comes next.', 'Then build the same pattern with real bricks.'], ['Angalieni safu ya matofali pamoja.', 'Mtoto achague tofali linalofuata.', 'Kisha mjenge mfuatano huo kwa matofali halisi.']],
      look: ['Pays attention, remembers, plans, and tries another way when stuck on a number problem.', 'Huzingatia, hukumbuka, hupanga, na hujaribu njia nyingine akikwama kwenye hesabu.'] },
    { k: 'vs', area: 2, tool: 'memory', t: ['Look and remember', 'Tazama na ukumbuke'],
      play: [['Show the tower. Look for five seconds.', 'It hides. The child builds it from memory.', 'Show it again and compare.'], ['Onyesha mnara. Tazameni sekunde tano.', 'Unajificha. Mtoto aujenge kwa kukumbuka.', 'Uonyeshe tena na mlinganishe.']],
      look: ['Remembers what they saw, finds what is different, copies a model the right way round.', 'Hukumbuka alichoona, hupata tofauti, huiga mfano kwa mpangilio sahihi.'] },
    { k: 'au', area: 2, tool: 'clap', t: ['Listen and tap', 'Sikiliza na ugonge'],
      play: [['Play the drum beats. Listen.', 'The child taps two bricks together the same way.', 'Then, eyes closed: feel two small towers. Same or different?'], ['Cheza midundo ya ngoma. Sikilizeni.', 'Mtoto agonge matofali mawili vivyo hivyo.', 'Kisha, macho yamefungwa: gusa minara miwili midogo. Inafanana au la?']],
      look: ['Copies sounds in order, and knows things by touch without looking.', 'Huiga sauti kwa mpangilio, na hutambua vitu kwa kugusa bila kuangalia.'] },
    { k: 'mo', area: 2, tool: 'command', t: ['Left, right, brick!', 'Kushoto, kulia, tofali!'],
      play: [['Read the action card to the child.', 'The child does it with a real brick.', 'Go faster each time. Laugh together!'], ['Msomee mtoto kadi ya kitendo.', 'Mtoto afanye kwa tofali halisi.', 'Ongezeni kasi kila mara. Chekeni pamoja!']],
      look: ['Uses eyes and hands together, crosses the middle of the body, knows left and right, front and back.', 'Hutumia macho na mikono pamoja, huvuka katikati ya mwili, hujua kushoto na kulia, mbele na nyuma.'] },
    { k: 'cr', area: 3, tool: 'idea', t: ['Build your idea', 'Jenga wazo lako'],
      play: [['Pick an idea card, or let the child choose.', 'Build it with six bricks. There is no wrong answer.', 'Ask: "Tell me about it." Record the story.'], ['Chagua kadi ya wazo, au mtoto achague.', 'Jenga kwa matofali sita. Hakuna jibu lisilo sahihi.', 'Uliza: "Niambie kuhusu ulichojenga." Rekodi hadithi.']],
      look: ['Has own ideas, tries something new, and explains it.', 'Ana mawazo yake, hujaribu jambo jipya, na hulieleza.'] },
    { k: 'li', area: 4, tool: 'read', t: ['Read the bricks', 'Soma matofali'],
      play: [['Lay the bricks in a row like the picture.', 'The child points and reads the colours, left to right.', 'Then tell a short story with the bricks. Record it.'], ['Panga matofali kwa safu kama kwenye picha.', 'Mtoto aonyeshe na asome rangi, kushoto kwenda kulia.', 'Kisha simulieni hadithi fupi kwa matofali. Irekodi.']],
      look: ['Moves eyes left to right, remembers order, uses new words, speaks with confidence.', 'Husogeza macho kushoto kwenda kulia, hukumbuka mpangilio, hutumia maneno mapya, huongea kwa kujiamini.'] },
    { k: 'lc', area: 4, tool: 'follow', t: ['Listen and build', 'Sikiliza na ujenge'],
      play: [['Read the building steps aloud. Do not show the picture.', 'The child listens to all the steps, then builds.', 'Tap to check. Ask: "How did you remember?"'], ['Soma hatua za kujenga kwa sauti. Usionyeshe picha.', 'Mtoto asikilize hatua zote, kisha ajenge.', 'Bonyeza kuangalia. Uliza: "Ulikumbukaje?"']],
      look: ['Listens to the end, understands, remembers the steps, and can explain them.', 'Husikiliza hadi mwisho, huelewa, hukumbuka hatua, na anaweza kuzieleza.'] },
    { k: 'ph', area: 5, tool: 'timer', t: ['Balance walk', 'Kutembea kwa usawa'],
      play: [['Put one brick on the back of the hand. Clear the floor.', 'Tap Start. The child walks without dropping it.', 'Then try the other hand.'], ['Weka tofali moja juu ya mgongo wa mkono. Ondoa vitu sakafuni.', 'Bonyeza Anza. Mtoto atembee bila kuliangusha.', 'Kisha jaribu mkono mwingine.']],
      look: ['Balances, holds the body steady, uses both sides of the body, keeps going.', 'Ana usawa, huushikilia mwili imara, hutumia pande zote za mwili, haachi mapema.'] },
  ];
  const AREA_BRICK = ['r', 'o', 'g', 'b', 'p', 'y']; // six areas, six bricks
  const KEYS = ITEMS.map(i => i.k), TASKS = SNAP.en.prog.map((_, i) => 't' + (i + 1)), MAXLES = { pre: 6, post: 100 };
  // Lessons seen -> rating, from the scale on the form. The form lists 67 under both 3 and 4; here 67 counts as 4.
  const fromLessons = (kind, n) => (kind === 'pre' ? [0, 2, 3, 5] : [0, 33, 66, 99]).filter(x => n > x).length + 1;
  // Which half of the instrument a record uses: a practice round uses the "before" form.
  const CFG_KEY = 'enkaji-assess';
  let cfg = { lang: 'en', group: '', dels: [] };
  try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') }; } catch {}
  const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch {} };
  const T = (en, sw) => cfg.lang === 'sw' ? sw : en, L = a => a[cfg.lang === 'sw' ? 1 : 0], F = () => SNAP[cfg.lang === 'sw' ? 'sw' : 'en'];
  const URL_API = typeof location !== 'undefined' && location.host === 'appassets.androidplatform.net' ? 'https://enkaji-play.vercel.app/api/assess' : '/api/assess';
  const day = t => new Date(t).toLocaleDateString('en-CA'); // the phone's own calendar day
  const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

  // ---------- storage: records and media, on this phone ----------
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('enkaji-assess', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('recs', { keyPath: 'id' }); r.result.createObjectStore('media', { keyPath: 'id' }).createIndex('rec', 'rec'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); };
  }));
  async function tx(stores, mode, fn) {
    const d = await db();
    return new Promise((ok, no) => { const t = d.transaction(stores, mode), q = fn(t); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); });
  }
  const allRecs = () => tx('recs', 'readonly', t => t.objectStore('recs').getAll());
  const getRec = id => tx('recs', 'readonly', t => t.objectStore('recs').get(id));
  const mediaOf = id => tx('media', 'readonly', t => t.objectStore('media').index('rec').getAll(id));
  const full = () => toast(T('The phone could not save. Free some space, then try again.', 'Simu haikuweza kuhifadhi. Ondoa vitu vingine, kisha jaribu tena.'));
  async function put(rec, fresh) {
    rec.upd = Math.max(Date.now(), (rec.upd || 0) + 1);
    try {
      await tx('recs', 'readwrite', t => { const s = t.objectStore('recs'), g = s.get(rec.id); g.onsuccess = () => { const o = g.result; if (!o && !fresh) return; // deleted meanwhile: stay deleted
        if (o) { rec.tried = o.tried; rec.sent = o.sent; } s.put(rec); }; }); // sync writes tried and sent; an edit must not undo them
      return true;
    } catch { full(); return false; }
  }
  async function addMedia(rec, item, type, blob) {
    try { await tx('media', 'readwrite', t => { t.objectStore('media').put({ id: uid(), rec: rec.id, item, type, blob, ts: Date.now() }); }); await put(rec); return true; } catch { full(); return false; }
  }
  async function delRec(rec) {
    const m = await mediaOf(rec.id);
    let tried = false;
    await tx(['recs', 'media'], 'readwrite', t => { const s = t.objectStore('recs'), g = s.get(rec.id); g.onsuccess = () => { tried = !!(g.result && g.result.tried); s.delete(rec.id); }; m.forEach(x => t.objectStore('media').delete(x.id)); });
    if (tried) { cfg.dels.push(rec.id); saveCfg(); sync(); } // it may already be on the server: ask for it to be removed there too
  }

  // ---------- sending finished ratings when there is signal ----------
  const waiting = r => r.done && !r.practice && r.sent !== r.upd;
  let busy = false, more = false;
  const post = b => fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  async function sync() {
    if (busy) { more = true; return; }
    if (!navigator.onLine || !(cfg.send || cfg.dels.length)) return;
    busy = true; let sentAny = false;
    try {
      for (const id of [...cfg.dels]) { if ((await post({ del: id })).ok) { cfg.dels = cfg.dels.filter(x => x !== id); saveCfg(); } else return; }
      if (!cfg.send) return;
      for (const { id } of (await allRecs()).filter(waiting)) {
        if (!cfg.send) return; // switched off while this was running
        const m = await mediaOf(id); let r = null;
        const mark = f => tx('recs', 'readwrite', t => { const s = t.objectStore('recs'), g = s.get(id); g.onsuccess = () => { if (g.result) { f(g.result); s.put(g.result); } }; });
        await mark(x => { if (waiting(x)) { x.tried = 1; r = x; } }); // before sending, so a delete made while it is on its way still reaches the server
        if (!r) continue; // deleted or already sent meanwhile
        const upd = r.upd;
        const res = await post({ id: r.id, kind: r.kind, group: r.group, student: r.student, date: r.date, lang: r.lang, ratings: r.ratings, seen: r.seen, play: r.play, comment: r.comment,
          photos: m.filter(x => x.type === 'photo').length, audio: m.filter(x => x.type === 'audio').length });
        if (res.ok) { await mark(x => { x.sent = upd; }); sentAny = true; } // an edit made meanwhile has a newer upd, so it is sent again
        else if (res.status !== 400) return; // one bad record must not block the rest; anything else waits for the next try
      }
    } catch {} finally { busy = false; if (more) { more = false; setTimeout(sync); } if (sentAny && alive() && q('.as-list')) home(); else chip(); }
  }

  // ---------- small pieces ----------
  let root, open = null, step = 0, urls = [], stopRec = null;
  const q = s => root.querySelector(s), alive = () => root && root.isConnected;
  const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const tower = (n, c = 'r') => `<span class="as-tower" aria-hidden="true">${Array.from({ length: n }, () => `<i style="background:${BRICK[c].hex}"></i>`).join('')}</span>`;
  const brick = (c, cls = '') => `<span class="as-brick ${cls}" style="--c:${BRICK[c].hex}"></span>`;
  const colour = c => cfg.lang === 'sw' ? BRICK[c].sw : BRICK[c].name;
  const who = r => r.kind === 'prog' ? T('My teaching', 'Ufundishaji wangu') : `${T('Student', 'Mwanafunzi')} #${esc(r.student)}`;
  const kindName = r => r.practice ? T('Practice round', 'Zoezi la majaribio') : { pre: T('Before', 'Kabla'), post: T('After', 'Baada'), prog: T('Programme evaluation', 'Tathmini ya programu') }[r.kind];
  const brickSw = c => /^rangi/i.test(BRICK[c].sw) ? BRICK[c].sw.toLowerCase() : 'rangi ya ' + BRICK[c].sw.toLowerCase(); // "tofali la rangi ya bluu"
  const inText = c => cfg.lang === 'sw' ? brickSw(c) : BRICK[c].name.toLowerCase();
  const items = r => r.kind === 'prog' ? TASKS : KEYS;
  const rated = r => items(r).filter(k => r.ratings[k]).length;
  const buildable = n => shuffle(BRICKS.map(b => b.k)).slice(0, n);
  const langBtns = () => `<div class="as-lang" role="group" aria-label="Language / Lugha">${[['en', 'English'], ['sw', 'Kiswahili']].map(([k, t]) => `<button data-lang="${k}" aria-pressed="${cfg.lang === k}">${t}</button>`).join('')}</div>`;
  async function chip() {
    if (!alive() || !q('[data-chip]')) return;
    const n = (await allRecs()).filter(waiting).length, on = navigator.onLine; if (!alive()) return;
    const el = q('[data-chip]'); if (!el) return;
    el.className = 'as-chip ' + (on ? 'on' : 'off');
    el.textContent = (on ? '🟢 ' + T('Online', 'Mtandao upo') : '📴 ' + T('Offline, still saving', 'Hakuna mtandao, inahifadhi')) +
      (!cfg.send ? ' · ' + T('kept on this phone', 'imehifadhiwa kwenye simu') : n ? ' · ' + n + ' ' + T('waiting to send', 'zinasubiri kutumwa') : ' · ' + T('all sent', 'zote zimetumwa'));
  }
  const top = (back, title, sub) => `<div class="as-top">${back}<div class="as-toptools"><span class="as-chip" data-chip role="status"></span>${langBtns()}</div></div><h1>${title}</h1>${sub ? `<p class="mute">${sub}</p>` : ''}`;
  const show = html => { if (stopRec) stopRec(); urls.forEach(u => URL.revokeObjectURL(u)); urls = []; root.innerHTML = html;
    root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { const f = q('.as-form'), v = f && [...f.querySelectorAll('input')].map(i => [i.name, i.type === 'checkbox' ? i.checked : i.value]);
      cfg.lang = b.dataset.lang; saveCfg(); mount(root, arg); if (v) v.forEach(([n, x]) => { const i = q(`.as-form [name=${n}]`); if (typeof x === 'boolean') i.checked = x; else i.value = x; }); }); chip(); };
  let arg = '';

  // ---------- first page ----------
  async function home() {
    const recs = (await allRecs()).sort((a, b) => b.upd - a.upd); if (!alive()) return;
    const real = recs.filter(r => !r.practice), done = real.filter(r => r.done);
    const pairs = done.filter(r => r.kind === 'post').map(b => [done.find(a => a.kind === 'pre' && same(a, b)), b]).filter(p => p[0]);
    const start = (k, icon, c, t, d) => `<a class="card as-start" href="#/assess/${k}" style="--c:${BRICK[c].hex}"><span class="as-ic" aria-hidden="true">${icon}</span><b>${t}</b><span class="mute small">${d}</span></a>`;
    show(`${top(`<a href="#/training" class="mute">← ${T('Training', 'Mafunzo')}</a>`, '📋 ' + T('Brick Check: Six Bricks assessments', 'Brick Check: Tathmini za Matofali Sita'),
      T('Play ten short brick games with a child, then rate what you see. It works with no signal and saves as you go.', 'Cheza michezo kumi mifupi ya matofali na mtoto, kisha kadiria unachokiona. Inafanya kazi bila mtandao na huhifadhi unapoendelea.'))}
    <div class="as-starts">
      ${start('try', '🎈', 'p', T('Practice round', 'Zoezi la majaribio'), T('Try it first. Nothing is counted or sent.', 'Jaribu kwanza. Hakuna kinachohesabiwa wala kutumwa.'))}
      ${start('pre', '🌱', 'g', T('Before', 'Kabla'), T('After 6 lessons with a child', 'Baada ya masomo 6 na mtoto'))}
      ${start('post', '🌳', 'b', T('After', 'Baada'), T('After 100 lessons with the same child', 'Baada ya masomo 100 na mtoto huyo huyo'))}
      ${start('prog', '👩🏾‍🏫', 'o', T('My teaching', 'Ufundishaji wangu'), T('After 100 lessons, how easy was it?', 'Baada ya masomo 100, ilikuwa rahisi kiasi gani?'))}
    </div>
    <div class="card as-send"><b>📤 ${T('Send finished ratings to the Enkaji team?', 'Tuma ukadiriaji uliokamilika kwa timu ya Enkaji?')}</b> <span class="pill">${cfg.send ? T('Sending is on', 'Kutuma kumewashwa') : T('Kept on this phone', 'Imehifadhiwa kwenye simu')}</span>
      <p class="small mute">${T('When there is signal, this sends the student number, group, ratings, game results and your written comment. <b>Photos and voices are never sent.</b> Practice rounds are never sent.', 'Mtandao ukiwepo, hii hutuma nambari ya mwanafunzi, kikundi, ukadiriaji, matokeo ya michezo na maoni uliyoandika. <b>Picha na sauti hazitumwi kamwe.</b> Majaribio hayatumwi.')}</p>
      <button class="btn ${cfg.send ? 'alt' : ''}" data-send>${cfg.send ? T('Stop sending', 'Acha kutuma') : T('Yes, send when online', 'Ndiyo, tuma mtandao ukiwepo')}</button></div>
    ${pairs.length ? `<div class="sec"><h2>📈 ${T('How children have grown', 'Jinsi watoto walivyokua')}</h2></div><div class="grid g2">${pairs.map(([a, b]) => `<div class="card"><h3>${who(b)} <span class="mute small">${esc(b.group)}</span></h3>${bars(b, a)}</div>`).join('')}</div>` : ''}
    <div class="sec"><h2>${T('Saved on this phone', 'Zilizohifadhiwa kwenye simu')} (${recs.length})</h2>${real.length ? `<button class="btn alt" data-pack>⬇ ${T('Save evidence pack', 'Hifadhi kifurushi cha ushahidi')}</button>` : ''}</div>
    ${real.length ? `<p class="small mute">${T('The pack is one zip file: a spreadsheet (CSV) plus every photo and voice recording. It holds children\'s photos and voices, so share it only with people who may see them.', 'Kifurushi ni faili moja la zip: lahajedwali (CSV) pamoja na picha na sauti zote. Kina picha na sauti za watoto, kwa hivyo kishirikishe tu na watu wanaoruhusiwa.')}</p>` : ''}
    <div class="as-list">${recs.map(r => `<div class="card as-rec"><a href="#/assess/${r.id}"><b>${who(r)}</b> <span class="pill">${kindName(r)}</span><span class="small mute">${esc(r.group)} ${esc(r.date)}</span></a>
      <span class="small">${r.done ? (r.practice ? '🎈 ' : r.sent === r.upd ? '✅ ' + T('sent', 'imetumwa') : '💾 ' + T('finished', 'imekamilika')) : `✏️ ${rated(r)}/10`}</span>
      <button class="as-del" data-del="${r.id}" aria-label="${T('Delete', 'Futa')} ${who(r)}, ${kindName(r)}">🗑️</button></div>`).join('') || `<p class="mute">${T('Nothing yet. Start with a practice round.', 'Bado hakuna. Anza na zoezi la majaribio.')}</p>`}</div>`);
    q('[data-send]').onclick = () => { cfg.send = !cfg.send; saveCfg(); sync(); home(); };
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const r = recs.find(x => x.id === b.dataset.del);
      if (!confirm(T('Delete this assessment with its photos and recordings? This cannot be undone.', 'Futa tathmini hii pamoja na picha na sauti zake? Haiwezi kurejeshwa.'))) return;
      await delRec(r); home();
    });
    const p = q('[data-pack]'); if (p) p.onclick = async () => { p.disabled = true; try { await pack(real); } catch { full(); } p.disabled = false; };
  }
  const norm = s => String(s || '').trim().toLowerCase();
  const same = (a, b) => +a.student === +b.student && norm(a.group) === norm(b.group);
  // One row per skill: the rating as bricks, with the "before" rating under it when there is one.
  const bars = (r, before) => `<div class="as-bars">${ITEMS.map((it, i) => { const v = r.ratings[it.k] || 0, w = before && before.ratings[it.k];
    return `<div class="as-bar"><span>${esc(skillName(i))}</span><span class="as-meter" style="--c:${BRICK[AREA_BRICK[it.area]].hex}" role="img" aria-label="${w ? T('Before', 'Kabla') + ' ' + w + ', ' + T('after', 'baada') + ' ' : ''}${v} / 5">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= v ? 'on' : ''}${w && n === w ? ' was' : ''}"></i>`).join('')}</span><b>${w ? w + '→' : ''}${v || '–'}</b></div>`; }).join('')}</div>`;
  const skillName = i => { const it = ITEMS[i], f = F(), n = f.areas[it.area]; return f.sub[i] ? f.sub[i] : ['nc', 'lc'].includes(it.k) ? n + ' (' + T('thinking', 'kufikiri') + ')' : n; };

  // ---------- who is this for ----------
  function form(kind) {
    const pr = kind === 'try', f = F();
    show(`${top(`<a href="#/assess" class="mute">← ${T('All assessments', 'Tathmini zote')}</a>`, pr ? '🎈 ' + T('Practice round', 'Zoezi la majaribio') : esc(f.titles[kind === 'pre' ? 0 : 1]), pr ? T('Learn how it works with a colleague or your own child.', 'Jifunze inavyofanya kazi na mwenzako au mtoto wako.') : '')}
    <form class="card as-form"><p><b>${T('Directions', 'Maelekezo')}:</b> ${esc(f.dir[pr ? 'pre' : kind])}</p>
      <label>${T('Student number (never a name)', 'Nambari ya mwanafunzi (si jina)')}<input name="student" inputmode="numeric" pattern="[0-9]{1,6}" maxlength="6" required value="${pr ? '0' : ''}" title="${T('Numbers only', 'Nambari tu')}"></label>
      <label>${T('School or group', 'Shule au kikundi')}<input name="group" maxlength="40" value="${esc(cfg.group)}" ${pr ? '' : 'required'}></label>
      <label>${T('Date', 'Tarehe')}<input name="date" type="date" required max="${day(Date.now())}" value="${day(Date.now())}"></label>
      <label class="as-check"><input type="checkbox" name="media"> <span>${T('A parent or guardian agreed to photos and voice recordings of this child for the assessment.', 'Mzazi au mlezi amekubali picha na sauti za mtoto huyu zirekodiwe kwa tathmini.')} <small class="mute">${T('Leave empty to rate without photos or voice.', 'Acha wazi ili kukadiria bila picha wala sauti.')}</small></span></label>
      <button class="btn big">▶ ${T('Start playing', 'Anza kucheza')}</button></form>`);
    q('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), group = String(d.get('group')).trim(), student = String(+d.get('student'));
      const base = { kind: pr ? 'pre' : kind, group, student }, old = !pr && (await allRecs()).find(r => !r.practice && r.kind === base.kind && same(r, base));
      if (old) { toast(T('This child already has one. Opening it.', 'Mtoto huyu tayari ana tathmini. Inafunguliwa.')); location.hash = '#/assess/' + old.id; return; }
      if (!pr) { cfg.group = group; saveCfg(); }
      create({ ...base, date: d.get('date'), practice: pr, consent: !!d.get('media') });
    };
  }
  async function create(x) {
    const rec = { id: uid(), date: day(Date.now()), group: '', student: '', ...x, lang: cfg.lang, ratings: {}, seen: {}, play: {}, comment: '', done: 0, made: Date.now() };
    if (!await put(rec, true)) return;
    try { navigator.storage?.persist?.(); } catch {} // ask the browser not to clear this data when space is low
    location.hash = '#/assess/' + rec.id;
  }

  // ---------- playing and rating ----------
  const nav = r => `<nav class="as-path" aria-label="${T('Skills', 'Ujuzi')}">${ITEMS.map((it, i) => `<button data-go="${i}" class="${r.ratings[it.k] ? 'done' : ''}" style="--c:${BRICK[AREA_BRICK[it.area]].hex}" ${i === step ? 'aria-current="step"' : ''} aria-label="${i + 1}. ${esc(skillName(i))}${r.ratings[it.k] ? ', ' + T('rated', 'imekadiriwa') : ''}"></button>`).join('')}<button data-go="10" class="flag" ${step === 10 ? 'aria-current="step"' : ''} aria-label="${T('Finish', 'Maliza')}">🏁</button></nav>`;
  async function run() {
    const r = open; if (r.kind === 'prog') return prog();
    if (step > 9) return finish();
    const it = ITEMS[step], c = AREA_BRICK[it.area], f = F(), before = r.kind === 'post' ? (await allRecs()).find(a => a.kind === 'pre' && !a.practice && same(a, r)) : null;
    if (!alive() || open !== r) return;
    show(`${top(`<a href="#/assess" class="mute">← ${T('Save and close', 'Hifadhi na ufunge')}</a>`, `${who(r)} <span class="pill">${kindName(r)}</span>`)}${nav(r)}
    <section class="card as-play" style="--c:${BRICK[c].hex}"><div class="as-tag">${brick(c)} ${esc(f.areas[it.area])} · ${step + 1}/10</div>
      <h2>🧱 ${L(it.t)}</h2><ol>${L(it.play).map(s => `<li>${s}</li>`).join('')}</ol><div class="as-tool" data-tool></div>
      <fieldset class="as-result"><legend>${T('How did the game go?', 'Mchezo ulikwendaje?')}</legend>${[['yes', '🌟', T('Did it', 'Ameweza')], ['help', '🤝', T('With help', 'Kwa msaada')], ['notyet', '🌱', T('Not yet', 'Bado')]].map(([k, i, t]) => `<label><input type="radio" name="play" value="${k}" ${r.play[it.k] === k ? 'checked' : ''}><span>${i} ${t}</span></label>`).join('')}</fieldset></section>
    <section class="card" data-ev></section>
    <section class="card as-rate"><h2>⭐ ${T('Rate', 'Kadiria')}: ${esc(skillName(step))}</h2>
      <p>${esc(f[r.kind][step])}</p>
      <p class="as-look"><b>👀 ${T('In plain words', 'Kwa maneno rahisi')}:</b> ${L(it.look)}</p>
      ${before ? `<p class="small"><b>${T('Baseline rating', 'Ukadiriaji wa mwanzo')}:</b> ${before.ratings[it.k] || '–'} / 5</p>` : ''}
      <div class="as-les"><span id="asLes">${T('In how many lessons did you see this?', 'Uliona haya katika masomo mangapi?')}</span> <output>${r.seen[it.k] ?? '?'}</output><input type="range" aria-labelledby="asLes" min="0" max="${MAXLES[r.kind]}" value="${r.seen[it.k] ?? 0}"></div>
      <fieldset class="as-scale"><legend>${T('Or tap a tower', 'Au bonyeza mnara')}</legend>${f.scale[r.kind].map((t, i) => `<label><input type="radio" name="rate" value="${i + 1}" ${r.ratings[it.k] === i + 1 ? 'checked' : ''}><span>${tower(i + 1, c)}<b>${i + 1}</b><small>${esc(t)}</small></span></label>`).join('')}</fieldset></section>
    <div class="as-foot"><button class="btn alt" data-prev ${step ? '' : 'disabled'}>← ${T('Back', 'Nyuma')}</button><button class="btn big" data-next>${step === 9 ? '🏁 ' + T('Finish', 'Maliza') : T('Next game', 'Mchezo unaofuata') + ' →'}</button></div>`);
    TOOLS[it.tool](q('[data-tool]'));
    evidence(q('[data-ev]'), r, it.k);
    const mark = () => q(`[data-go="${step}"]`).classList.add('done');
    root.querySelectorAll('[name=play]').forEach(x => x.onchange = () => { r.play[it.k] = x.value; put(r); SND.play(x.value === 'yes' ? 'cheer' : 'pop'); if (x.value === 'yes') { confetti(); winDance(); } });
    root.querySelectorAll('[name=rate]').forEach(x => x.onchange = () => { r.ratings[it.k] = +x.value; const s = r.seen[it.k];
      if (s !== undefined && fromLessons(r.kind, s) !== +x.value) { delete r.seen[it.k]; q('.as-les output').textContent = '?'; } put(r); SND.play('brick'); mark(); });
    const rg = q('.as-les input'); rg.oninput = () => { q('.as-les output').textContent = rg.value; root.querySelectorAll('[name=rate]')[fromLessons(r.kind, +rg.value) - 1].checked = true; };
    rg.onchange = () => { r.seen[it.k] = +rg.value; r.ratings[it.k] = fromLessons(r.kind, +rg.value); put(r); SND.play('brick'); mark(); };
    rg.onclick = rg.onchange; // a tap on zero, where the slider already is, must count too
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
    q('[data-prev]').onclick = () => go(step - 1); q('[data-next]').onclick = () => go(step + 1);
  }
  function go(n) { step = n; run().then(() => { scrollTo({ top: 0 }); const h = root.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); }

  // ---------- photos and voice ----------
  async function evidence(box, r, key) {
    const all = await mediaOf(r.id); if (!box.isConnected) return;
    const list = all.filter(m => m.item === key), n = t => list.filter(m => m.type === t).length, own = r.kind === 'prog'; // on the teaching form it is the facilitator's own voice
    const ok = own || r.consent;
    box.innerHTML = `<h2>${own ? '🎙️ ' + T('Say it instead of writing', 'Sema badala ya kuandika') : '📷 ' + T('Show and tell', 'Onyesha na usimulie')}</h2>${ok ? `<p class="small mute">${own ? T('Record your comment. It stays on this phone.', 'Rekodi maoni yako. Yanabaki kwenye simu hii.') : T('Photograph the bricks, not the face. Everything stays on this phone.', 'Piga picha ya matofali, si uso. Vyote vinabaki kwenye simu hii.')}</p>
      <div class="row">${own ? '' : `<label class="btn as-file ${n('photo') > 3 ? 'off' : ''}">📷 ${T('Take photo', 'Piga picha')}<input type="file" accept="image/*" capture="environment" ${n('photo') > 3 ? 'disabled' : ''}></label><label class="btn alt as-file ${n('photo') > 3 ? 'off' : ''}">🖼️ ${T('Choose photo', 'Chagua picha')}<input type="file" accept="image/*" ${n('photo') > 3 ? 'disabled' : ''}></label>`}
      <button class="btn ${own ? '' : 'alt'}" data-mic ${n('audio') > 3 ? 'disabled' : ''}>🎙️ ${T('Record voice', 'Rekodi sauti')}</button></div>`
      : `<p class="small mute">${T('Photos and voice are off for this child, because no parent or guardian has agreed yet.', 'Picha na sauti zimezimwa kwa mtoto huyu, kwa sababu mzazi au mlezi hajakubali bado.')}</p><button class="btn alt" data-agree>✅ ${T('A parent or guardian has now agreed', 'Mzazi au mlezi sasa amekubali')}</button>`}
      <div class="as-media">${list.map(m => `<figure>${m.type === 'photo' ? `<img src="${url(m.blob)}" alt="${T('Photo of the brick work', 'Picha ya kazi ya matofali')}">` : `<audio controls src="${url(m.blob)}"></audio>`}<button class="as-del" data-rm="${m.id}" aria-label="${m.type === 'photo' ? T('Delete photo', 'Futa picha') : T('Delete recording', 'Futa sauti')}">🗑️</button></figure>`).join('')}</div>`;
    const again = () => box.isConnected && evidence(box, r, key);
    const ag = box.querySelector('[data-agree]'); if (ag) ag.onclick = async () => { r.consent = true; await put(r); again(); };
    box.querySelectorAll('input[type=file]').forEach(i => i.onchange = async () => { const file = i.files[0]; i.value = ''; if (!file) return; stopRec?.();
      const b = await editPhoto(file); window.EnkajiApp?.fileClear?.(); if (b && await addMedia(r, key, 'photo', b)) { SND.play('pop'); again(); } });
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm(T('Delete this?', 'Futa hii?'))) return; stopRec?.(); await tx('media', 'readwrite', t => { t.objectStore('media').delete(b.dataset.rm); }); await put(r); again(); });
    const mic = box.querySelector('[data-mic]'); if (mic) mic.onclick = () => stopRec ? stopRec() : record(mic, r, key, again);
  }
  // Shrinks the photo (which also drops its location data) and lets the facilitator hide faces before anything is saved.
  async function editPhoto(file) {
    let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file)); } catch { /* older phones do not know the option */ toast(T('That picture could not be opened.', 'Picha hiyo haikufunguka.')); return null; }
    const s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    const fresh = () => x.drawImage(img, 0, 0, c.width, c.height); fresh();
    const d = document.createElement('dialog'); d.className = 'as-dialog';
    d.innerHTML = `<h2>🙈 ${T('Is a face showing?', 'Je, uso unaonekana?')}</h2><p>${T('Tap every face to hide it. Once you save, a hidden face cannot be brought back.', 'Bonyeza kila uso ili kuuficha. Ukishahifadhi, uso uliofichwa hauwezi kurudishwa.')}</p><div data-c></div>
      <div class="row"><button class="btn" value="ok">✅ ${T('Save photo', 'Hifadhi picha')}</button><button class="btn alt" value="redo">↺ ${T('Undo hiding', 'Ondoa ufichaji')}</button><button class="btn alt" value="">✕ ${T('Cancel', 'Ghairi')}</button></div>`;
    d.querySelector('[data-c]').append(c); document.body.append(d);
    c.onclick = e => { const b = c.getBoundingClientRect(); hide((e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height); };
    function hide(cx, cy) { // big flat blocks inside a circle: not enough detail is left to undo
      const R = Math.max(c.width, c.height) * .09, n = R / 2.5;
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
      for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) { const px = cx + i * n, py = cy + j * n, p = x.getImageData(Math.max(0, Math.min(c.width - 1, px + n / 2)), Math.max(0, Math.min(c.height - 1, py + n / 2)), 1, 1).data; x.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; x.fillRect(px, py, n + 1, n + 1); }
      x.restore();
    }
    const v = await new Promise(ok => { d.querySelectorAll('button').forEach(b => b.onclick = () => b.value === 'redo' ? fresh() : ok(b.value)); d.oncancel = () => ok(''); addEventListener('hashchange', () => ok(''), { once: true }); d.showModal(); });
    const blob = v ? await new Promise(ok => c.toBlob(ok, 'image/jpeg', .75)) : null;
    d.close(); d.remove(); img.close(); return blob;
  }
  async function record(btn, r, key, again) {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast(T('This phone cannot record. Try Chrome.', 'Simu hii haiwezi kurekodi. Jaribu Chrome.'));
    let stream; btn.disabled = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { btn.disabled = false; return toast(T('Microphone not allowed. Allow it to record.', 'Maikrofoni haijaruhusiwa. Iruhusu ili kurekodi.')); }
    btn.disabled = false;
    if (!btn.isConnected) return stream.getTracks().forEach(t => t.stop()); // they left the page while the phone was asking
    stopSpeech();
    const mr = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }), parts = [], label = btn.innerHTML; let s = 0;
    const draw = () => { btn.textContent = `⏹️ ${T('Stop', 'Simamisha')} ${s}s / 60s`; }; draw(); btn.classList.add('as-recing');
    const iv = setInterval(() => { s++; draw(); if (s >= 60) stopRec?.(); }, 1000);
    mr.ondataavailable = e => e.data.size && parts.push(e.data);
    mr.onstop = async () => { clearInterval(iv); stopRec = null; stream.getTracks().forEach(t => t.stop()); btn.innerHTML = label; btn.classList.remove('as-recing');
      if (parts.length && await addMedia(r, key, 'audio', new Blob(parts, { type: mr.mimeType }))) { toast('✅ ' + T('Voice saved', 'Sauti imehifadhiwa')); again(); } };
    stopRec = () => { if (mr.state !== 'inactive') mr.stop(); stopRec = null; };
    mr.start(1000);
  }

  // ---------- on-screen helpers for the brick games ----------
  const TOOLS = {
    turns(el) { let n = 0;
      const draw = () => { el.innerHTML = `<div class="as-stack">${BRICKS.slice(0, n).map(b => brick(b.k)).join('')}</div>${n < 6 ? `<button class="btn">${n % 2 ? '👩🏾 ' + T('My turn: add a brick', 'Zamu yangu: ongeza tofali') : '🧒🏾 ' + T("Child's turn: add a brick", 'Zamu ya mtoto: ongeza tofali')}</button>` : `<p><b>🎉 ${T('You built it together!', 'Mmejenga pamoja!')}</b></p><button class="btn alt">↺ ${T('Again', 'Tena')}</button>`}`;
        el.querySelector('button').onclick = () => { n = n < 6 ? n + 1 : 0; SND.play(n === 6 ? 'cheer' : 'brick'); draw(); el.querySelector('button').focus({ preventScroll: true }); }; }; draw(); },
    dice(el) { let last;
      const roll = () => { last = pickNew([1, 2, 3, 4, 5, 6], last); el.innerHTML = `<div class="as-big pop">${last}</div><button class="btn">🎲 ${T('Roll again', 'Tupa tena')}</button> <button class="btn alt">👀 ${T('Check', 'Angalia')}</button><div data-a></div>`;
        const [a, b] = el.querySelectorAll('button'); a.onclick = () => { SND.play('pop'); roll(); }; b.onclick = () => { el.querySelector('[data-a]').innerHTML = `<div class="as-stack">${BRICKS.slice(0, last).map(x => brick(x.k)).join('')}</div>`; SND.play('brick'); }; };
      el.innerHTML = `<button class="btn">🎲 ${T('Roll a number', 'Tupa nambari')}</button>`; el.querySelector('button').onclick = () => { SND.play('pop'); roll(); }; },
    pattern(el) { let tries = 0;
      const make = () => { const [a, b, c] = buildable(3), p = pickNew([[a, b], [a, a, b], [a, b, b], [a, b, c]]), row = Array.from({ length: 6 }, (_, i) => p[i % p.length]), ans = p[6 % p.length]; tries++;
        el.innerHTML = `<div class="as-row">${row.map(x => brick(x)).join('')}<span class="as-q">?</span></div><div class="row center">${shuffle([a, b, c]).map(x => `<button class="as-pick" data-c="${x}" aria-label="${colour(x)}">${brick(x)}</button>`).join('')}</div><p role="status"></p>`;
        el.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { if (x.dataset.c !== ans) { SND.play('no'); x.disabled = true; el.querySelector('p').textContent = T('Good try. Say the pattern aloud and look again.', 'Umejaribu vizuri. Taja mfuatano kwa sauti na utazame tena.'); return; }
          SND.play('yes'); el.querySelector('.as-q').outerHTML = brick(ans, 'pop'); el.querySelector('.center').innerHTML = `<button class="btn">▶ ${T('New pattern', 'Mfuatano mpya')}</button>`; el.querySelector('p').textContent = '🎉 ' + T('Yes! Now build it with real bricks.', 'Ndiyo! Sasa ujenge kwa matofali halisi.'); el.querySelector('.center button').onclick = make; }); }; make(); },
    memory(el) { let m, tm;
      const face = (html, btns) => { el.innerHTML = `<div class="as-stack as-box">${html}</div><div class="row center">${btns.map(b => `<button class="btn ${b[2] || ''}">${b[0]}</button>`).join('')}</div>`; el.querySelectorAll('button').forEach((b, i) => b.onclick = btns[i][1]); };
      const bricks = () => m.map(c => brick(c)).join('');
      const start = () => { clearInterval(tm); m = buildable(pickNew([3, 4])); let s = 5; face(bricks(), []); const lab = document.createElement('p'); lab.className = 'as-count'; lab.textContent = s; el.append(lab);
        tm = setInterval(() => { if (!el.isConnected) return clearInterval(tm); if (--s) { lab.textContent = s; return; } clearInterval(tm); SND.play('whoosh'); face('<span class="as-q">🙈</span>', [['👀 ' + T('Show and compare', 'Onyesha na mlinganishe'), () => { SND.play('pop'); face(bricks(), [['▶ ' + T('New tower', 'Mnara mpya'), start]]); }]]); }, 1000); };
      face('<span class="as-q">🙈</span>', [['👀 ' + T('Show the tower for 5 seconds', 'Onyesha mnara kwa sekunde 5'), start]]); },
    clap(el) { let beats, run = 0;
      const play = () => { const me = ++run; el.querySelectorAll('.as-beat').forEach((d, i) => { setTimeout(() => { if (!el.isConnected || me !== run) return; SND.play(beats[i] ? 'drumHi' : 'drum'); restart(d, 'hop'); }, i * 550); }); };
      const make = () => { beats = Array.from({ length: pickNew([3, 4, 5]) }, () => Math.random() < .5 ? 1 : 0); el.innerHTML = `<div class="as-row">${beats.map(b => `<span class="as-beat ${b ? 'hi' : ''}">${b ? '·' : '●'}</span>`).join('')}</div><div class="row center"><button class="btn">🥁 ${T('Play the beats', 'Cheza midundo')}</button><button class="btn alt">▶ ${T('New beats', 'Midundo mipya')}</button></div><p class="small mute">${T('● low and slow · small dot: high and light', '● mdundo mzito · nukta ndogo: mdundo mwepesi')}</p>`;
        const [a, b] = el.querySelectorAll('button'); a.onclick = play; b.onclick = () => { make(); play(); }; }; make(); },
    command(el) {
      const DO = [['Hold the {c} brick in your LEFT hand. Touch your RIGHT knee.', 'Shika tofali la {c} kwa mkono wa KUSHOTO. Gusa goti la KULIA.'], ['Hold the {c} brick in your RIGHT hand. Touch your LEFT ear.', 'Shika tofali la {c} kwa mkono wa KULIA. Gusa sikio la KUSHOTO.'], ['Put the {c} brick BEHIND you. Bring it to the FRONT.', 'Weka tofali la {c} NYUMA yako. Lilete MBELE.'], ['Pass the {c} brick under one knee, then the other.', 'Pitisha tofali la {c} chini ya goti moja, kisha lingine.'], ['Draw a big circle in the air with the {c} brick.', 'Chora duara kubwa hewani kwa tofali la {c}.'], ['Tap the {c} brick on your LEFT foot, then your RIGHT foot.', 'Gonga tofali la {c} kwenye mguu wa KUSHOTO, kisha wa KULIA.']]; let last;
      const next = () => { last = pickNew(DO, last); const c = pickNew(BRICKS).k; el.innerHTML = `<div class="as-card pop">${brick(c)}<b>${L(last).replace('{c}', inText(c))}</b></div><button class="btn">▶ ${T('Next action', 'Kitendo kingine')}</button>`; el.querySelector('button').onclick = () => { SND.play('pop'); next(); }; }; next(); },
    idea(el) {
      const IDEAS = [['🐄', 'An animal that lives near you', 'Mnyama anayeishi karibu nawe'], ['🏠', 'A house for a small bird', 'Nyumba ya ndege mdogo'], ['🚙', 'Something that can carry water', 'Kitu kinachoweza kubeba maji'], ['🌉', 'A bridge for a goat', 'Daraja la mbuzi'], ['🎁', 'A present for Koko', 'Zawadi ya Koko'], ['✨', 'Something nobody has ever seen', 'Kitu ambacho hakuna aliyewahi kukiona']]; let last;
      const next = () => { last = pickNew(IDEAS, last); el.innerHTML = `<div class="as-card pop"><span class="as-em">${last[0]}</span><b>${T(last[1], last[2])}</b></div><button class="btn">🎴 ${T('Another idea', 'Wazo lingine')}</button>`; el.querySelector('button').onclick = () => { SND.play('pop'); next(); }; }; next(); },
    read(el) {
      const make = () => { const row = buildable(6); el.innerHTML = `<div class="as-row as-read">${row.map(c => `<button class="as-pick" aria-label="${colour(c)}">${brick(c)}<small></small></button>`).join('')}</div><p class="small mute">👉🏾 ${T('Read from left to right. Tap a brick to see its word.', 'Soma kushoto kwenda kulia. Bonyeza tofali kuona neno lake.')}</p><button class="btn">▶ ${T('New row', 'Safu mpya')}</button>`;
        el.querySelectorAll('.as-pick').forEach((b, i) => b.onclick = () => { b.querySelector('small').textContent = colour(row[i]); SND.play('pop'); }); el.querySelector('.btn').onclick = make; }; make(); },
    follow(el) {
      const make = () => { const m = buildable(3), s = m.map(inText); el.innerHTML = `<ol class="as-say"><li>${T(`Put the ${s[0]} brick at the bottom.`, `Weka tofali la ${s[0]} chini.`)}</li><li>${T(`Put the ${s[1]} brick on top of it.`, `Weka tofali la ${s[1]} juu yake.`)}</li><li>${T(`Put the ${s[2]} brick at the very top.`, `Weka tofali la ${s[2]} juu kabisa.`)}</li></ol><div class="row center"><button class="btn">👀 ${T('Check the tower', 'Angalia mnara')}</button><button class="btn alt">▶ ${T('New steps', 'Hatua mpya')}</button></div><div data-a></div>`;
        const [a, b] = el.querySelectorAll('button'); a.onclick = () => { SND.play('brick'); el.querySelector('[data-a]').innerHTML = `<div class="as-stack">${m.map(c => brick(c)).join('')}</div>`; }; b.onclick = make; }; make(); },
    timer(el) { let tm, best = 0;
      const idle = () => { el.innerHTML = `${best ? `<p><b>🏅 ${best} ${T('seconds', 'sekunde')}</b></p>` : ''}<button class="btn">▶ ${T('Start walking', 'Anza kutembea')}</button>`; el.querySelector('button').onclick = go2; };
      const go2 = () => { let s = 0; el.innerHTML = `<div class="as-big">0</div><button class="btn">⏹️ ${T('It fell, or stop', 'Limeanguka, au simama')}</button>`; clearInterval(tm); SND.play('pop');
        const end = () => { clearInterval(tm); best = Math.max(best, s); SND.play(s >= 20 ? 'cheer' : 'yes'); idle(); };
        tm = setInterval(() => { if (!el.isConnected) return clearInterval(tm); el.querySelector('.as-big').textContent = ++s; if (s >= 20) end(); }, 1000); el.querySelector('button').onclick = end; }; idle(); },
  };

  // ---------- finish, and the programme evaluation ----------
  const comment = r => `<label class="as-com"><b>${esc(r.kind === 'prog' ? F().progComments : F().comments)}</b><small class="mute">${T('Please do not write names.', 'Tafadhali usiandike majina.')}</small><textarea maxlength="1500" rows="4">${esc(r.comment)}</textarea></label>`;
  function wireEnd(r) {
    const ta = q('textarea'); let t = 0; const keep = () => { if (!t) return; clearTimeout(t); t = 0; put(r); }; ta.oninput = () => { r.comment = ta.value; clearTimeout(t); t = setTimeout(keep, 500); }; ta.onblur = keep;
    q('[data-done]').onclick = async () => { keep(); if (rated(r) < 10) return; r.done = Date.now(); r.lang = cfg.lang; if (await put(r)) { sync(); party(r); } };
  }
  function finish() {
    const r = open, left = ITEMS.map((it, i) => i).filter(i => !r.ratings[ITEMS[i].k]);
    show(`${top(`<a href="#/assess" class="mute">← ${T('Save and close', 'Hifadhi na ufunge')}</a>`, `🏁 ${who(r)} <span class="pill">${kindName(r)}</span>`)}${nav(r)}
      <div class="card">${bars(r)}${left.length ? `<p><b>${T('Still to rate', 'Bado kukadiria')}:</b></p><div class="row">${left.map(i => `<button class="btn alt" data-go="${i}">${esc(skillName(i))}</button>`).join('')}</div>` : ''}</div>
      <div class="card">${comment(r)}</div><section class="card" data-ev></section>
      <div class="as-foot"><button class="btn alt" data-go="9">← ${T('Back', 'Nyuma')}</button><button class="btn big" data-done ${left.length ? 'disabled' : ''}>✅ ${r.done ? T('Save changes', 'Hifadhi mabadiliko') : T('Finish', 'Maliza')}</button></div>`);
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go)); evidence(q('[data-ev]'), r, 'note'); wireEnd(r);
  }
  function prog() {
    const r = open, f = F(), faces = ['😣', '😕', '😐', '🙂', '😄'];
    show(`${top(`<a href="#/assess" class="mute">← ${T('Save and close', 'Hifadhi na ufunge')}</a>`, esc(f.titles[2]), esc(f.dir.prog))}
      <label class="card as-com"><b>${T('School or group', 'Shule au kikundi')}</b><input name="group" maxlength="40" value="${esc(r.group)}"></label>
      <div class="as-tasks">${f.prog.map((t, i) => `<fieldset class="card as-task"><legend>${i + 1}. ${esc(t)}</legend>${faces.map((e, n) => `<label><input type="radio" name="t${i + 1}" value="${n + 1}" ${r.ratings['t' + (i + 1)] === n + 1 ? 'checked' : ''}><span><i aria-hidden="true">${e}</i><small>${n + 1}. ${esc(f.scale.prog[n])}</small></span></label>`).join('')}</fieldset>`).join('')}</div>
      <div class="card">${comment(r)}</div><section class="card" data-ev></section>
      <div class="as-foot"><span class="mute" data-n></span><button class="btn big" data-done>✅ ${r.done ? T('Save changes', 'Hifadhi mabadiliko') : T('Finish', 'Maliza')}</button></div>`);
    const count = () => { const n = rated(r); q('[data-n]').textContent = `${n} / 10`; q('[data-done]').disabled = n < 10; }; count();
    root.querySelectorAll('.as-task input').forEach(x => x.onchange = () => { r.ratings[x.name] = +x.value; put(r); SND.play('pop'); count(); });
    q('[name=group]').onchange = e => { r.group = cfg.group = e.target.value.trim(); saveCfg(); put(r); };
    evidence(q('[data-ev]'), r, 'note'); wireEnd(r);
  }
  function party(r) {
    open = null; confetti(); winDance(); SND.play('cheer');
    show(`${top(`<a href="#/assess" class="mute">← ${T('All assessments', 'Tathmini zote')}</a>`, '🎉 ' + T('Well played!', 'Mmecheza vizuri!'))}
      <div class="card center as-party"><div class="as-stack">${AREA_BRICK.map(c => brick(c, 'pop')).join('')}</div><h2>${r.kind === 'prog' ? T('Thank you, teacher.', 'Asante, mwalimu.') : T('Six skill areas, six bricks. The tower is finished!', 'Maeneo sita ya ujuzi, matofali sita. Mnara umekamilika!')}</h2>
      <p>${r.practice ? T('This was practice, so it is not counted or sent. You are ready for the real one.', 'Hili lilikuwa zoezi, halihesabiwi wala kutumwa. Uko tayari kwa tathmini halisi.') : T('Saved on this phone.', 'Imehifadhiwa kwenye simu hii.') + ' ' + (cfg.send ? T('It is sent when there is signal.', 'Itatumwa mtandao ukiwepo.') : '')}</p>
      <div class="row center"><a class="btn big" href="#/assess/${r.practice ? 'pre' : r.kind === 'prog' ? '' : r.kind}">${r.kind === 'prog' ? T('Done', 'Sawa') : '▶ ' + T('Next child', 'Mtoto anayefuata')}</a><a class="btn alt" href="#/assess">${T('See all', 'Ona zote')}</a></div></div>`);
  }

  // ---------- evidence pack: a CSV and every photo and recording in one zip ----------
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; // a leading = must not run as a formula
  // Only a short piece of the id: the full id is what lets this phone change or delete its copy on the server.
  const COLS = ['id', 'form', 'group', 'student', 'date', 'finished', 'language', ...KEYS.map(k => k + '_rating'), ...KEYS.map(k => k + '_lessons'), ...KEYS.map(k => k + '_game'), ...TASKS.map(k => k + '_ease'), 'comment', 'photos', 'recordings'];
  const csvRow = r => [r.id.slice(0, 6), r.kind, r.group, r.student, r.date, r.done ? 'yes' : 'no', r.lang, ...KEYS.map(k => r.ratings[k]), ...KEYS.map(k => (r.seen || {})[k]), ...KEYS.map(k => (r.play || {})[k]), ...TASKS.map(k => r.ratings[k]), r.comment, r.photos, r.audio].map(cell).join(',');
  const csv = recs => '\ufeff' + [COLS.join(','), ...recs.map(csvRow)].join('\r\n');
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  // Stored (uncompressed) zip: photos and audio are already compressed.
  async function zip(files) {
    const enc = new TextEncoder(), out = [], dir = []; let at = 0, size = 0;
    for (const { name, data } of files) {
      const n = enc.encode(name), len = data.size; let c = -1; for (const b of new Uint8Array(await data.arrayBuffer())) c = CRC[(c ^ b) & 255] ^ (c >>> 8); c = (c ^ -1) >>> 0;
      const head = (sig, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)), o = extra ? 2 : 0; v.setUint32(0, sig, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x800, true); v.setUint16(12 + o, 0x21, true); v.setUint32(14 + o, c, true); v.setUint32(18 + o, len, true); v.setUint32(22 + o, len, true); v.setUint16(26 + o, n.length, true); if (extra) v.setUint32(42, at, true); return new Uint8Array(v.buffer); };
      out.push(head(0x04034b50), n, data); const h = head(0x02014b50, true); dir.push(h, n); size += h.length + n.length; at += 30 + n.length + len;
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...out, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  async function pack(recs) {
    const files = [], rows = [];
    for (const r of recs) {
      const m = await mediaOf(r.id); rows.push({ ...r, photos: m.filter(x => x.type === 'photo').length, audio: m.filter(x => x.type === 'audio').length });
      let i = 0; for (const x of m) files.push({ name: `${r.kind}-${r.student || 'teacher'}-${r.id.slice(0, 6)}/${x.item}-${++i}.${x.type === 'photo' ? 'jpg' : /mp4/.test(x.blob.type) ? 'm4a' : /ogg/.test(x.blob.type) ? 'ogg' : 'webm'}`, data: x.blob });
    }
    files.unshift({ name: 'assessments.csv', data: new Blob([csv(rows)]) });
    await saveFile(await zip(files), `enkaji-assessments-${day(Date.now())}.zip`);
  }
  async function saveFile(blob, name) {
    const A = window.EnkajiApp;
    if (A && A.fileStart) { // the Android app has no downloads: hand the file over in pieces and let Android share it
      const N = 3 * 65536; A.fileStart(name);
      for (let i = 0; i < blob.size; i += N) { let s = ''; const p = new Uint8Array(await blob.slice(i, i + N).arrayBuffer()); for (let j = 0; j < p.length; j += 8192) s += String.fromCharCode(...p.subarray(j, j + 8192)); A.filePart(btoa(s)); }
      return A.fileShare(blob.type);
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  // ---------- entry point ----------
  async function mount(el, a) {
    root = el; arg = a || '';
    try {
      if (!arg) { open = null; await home(); }
      else if (['pre', 'post', 'try'].includes(arg)) { open = null; form(arg); }
      else if (arg === 'prog') { const old = (await allRecs()).find(r => r.kind === 'prog' && !r.done); if (old) location.replace('#/assess/' + old.id); else await create({ kind: 'prog', group: cfg.group }); }
      else {
        if (!open || open.id !== arg) { const r = await getRec(arg); if (!alive()) return; if (!r) { location.replace('#/assess'); return; } open = r; const i = KEYS.findIndex(k => !r.ratings[k]); step = i < 0 ? 10 : i; }
        await run();
      }
      sync();
    } catch (e) { console.error('assess', e); if (alive()) root.innerHTML = `<div class="card"><h2>${T('This browser cannot save assessments', 'Kivinjari hiki hakiwezi kuhifadhi tathmini')}</h2><p>${T('Private browsing blocks storage. Open the site in a normal tab, or use the Enkaji Play app.', 'Kuvinjari kwa faragha huzuia kuhifadhi. Fungua tovuti kwenye kichupo cha kawaida, au tumia programu ya Enkaji Play.')}</p></div>`; }
  }
  if (typeof addEventListener === 'function') {
    addEventListener('online', () => { sync(); chip(); }); addEventListener('offline', chip);
    addEventListener('hashchange', () => { if (stopRec) stopRec(); });
    document.addEventListener('visibilitychange', () => document.hidden ? stopRec && stopRec() : sync());
    setTimeout(sync, 5000); // anything left waiting from last time
  }
  return { mount, ITEMS, KEYS, TASKS, fromLessons, csv, cell, zip };
})();

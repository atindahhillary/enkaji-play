// Enkaji Play admin dashboard, a component of the site: app.js loads this file only when someone opens #/admin
// and calls ADMIN.mount(el). It reads anonymous counts from api/usage.js (password checked on the server) and turns
// them into usage, game, skill and per-phone views plus recommendations. The password lives in memory only.
// Wrapped so its names never clash with app.js globals.
(() => {
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GAMES = { copy: 'Copy the Model', cattle: 'Count the Cattle', beads: 'Bead Patterns', colour: 'Colour Hunt', market: "Ruth's Market", code: 'Code the Cow',
  silabi: 'Silabi za Nyumbani', letters: 'Letter Sounds', herd: 'The Herd Comes and Goes', firewood: "Mama's Firewood", maafirst: 'Maa First', feelings: 'How Do I Feel?', calm: 'Calm Like the Acacia', kind: 'Kind Hearts', share: 'Share Fairly', choose: 'Stop, Think, Choose',
  harvest: 'Sort the Harvest', milk: 'Milking Time', drum: 'Drum Echo' };
const MAMA_GAMES = ['harvest', 'milk', 'drum'];
const SKILLS = { num: 'Numbers (numeracy)', calc: 'Adding and taking away (computation)', mind: 'Memory and thinking (cognitive)' };
const BANDS = [[-99, 'Beginner'], [-0.8, 'Growing'], [0.6, 'Strong'], [1.8, 'Advanced']];
const band = th => BANDS.filter(b => th >= b[0]).pop()[1];
const ROLE = { child: 'Child', mama: 'Mama', leader: 'Facilitator', '': 'Not chosen' };
const COLORS = ['#E53935', '#FB8C00', '#FDD835', '#43A047', '#1E88E5', '#29B6F6', '#8D6E63', '#00897B', '#C0CA33', '#F4511E', '#6D4C41', '#039BE5', '#7CB342', '#FFB300'];
const DAY = 864e5, dstr = t => new Date(t).toISOString().slice(0, 10), ago = d => Math.round((Date.now() - Date.parse(d)) / DAY);
let PW = '', DATA = null, ASM = [], ASMERR = '', SORT = { k: 'last', dir: -1 };

function mount(root) {
  root.innerHTML = `<form id="adm-login" class="card adm-login">
    <h1>📊 Admin dashboard</h1>
    <p class="mute">Site usage, games, every phone's progress and recommendations. Anonymous counts from phones that said yes: no names, voices or photos.</p>
    <label>Admin password<input type="password" name="pw" autocomplete="current-password" required></label>
    <button class="btn">Open dashboard</button>
    <p class="adm-err" role="alert" id="adm-err"></p>
  </form><div id="adm-dash" hidden></div>`;
  if (DATA && PW) { $('#adm-login').hidden = true; $('#adm-dash').hidden = false; draw(); } // coming back to the page in the same tab
  $('#adm-login').addEventListener('submit', async e => {
    e.preventDefault(); PW = e.target.pw.value; $('#adm-err').textContent = '';
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Opening…';
    try { await load(); $('#adm-login').hidden = true; $('#adm-dash').hidden = false; }
    catch (x) { $('#adm-err').textContent = x.message; PW = ''; }
    finally { btn.disabled = false; btn.textContent = 'Open dashboard'; }
  });
}
async function load() {
  const get = async u => { const r = await fetch(u, { headers: { Authorization: 'Bearer ' + PW }, cache: 'no-store' }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not load (' + r.status + ')'); return j; };
  const j = await get('/api/usage'); // after the first call: a wrong password counts as one try
  try { const all = new Map(); let c = '0'; do { const p = await get('/api/assess?c=' + c); p.records.forEach(r => all.set(r.id, r)); c = p.next; } while (c !== '0'); ASM = [...all.values()]; ASMERR = ''; } catch (e) { ASM = []; ASMERR = e.message; }
  DATA = j.devices.map(enrich); draw();
}

// ---------- per-phone numbers ----------
function enrich(d) {
  const days = [...(d.days || [])].sort(), g = d.games || {};
  const tried = Object.keys(g).filter(k => g[k].d > 0 || g[k].w.some(Boolean));
  const top = tried.sort((a, b) => g[b].d - g[a].d)[0];
  const last = days[days.length - 1] || dstr(d.seen), first = days[0] || last, idle = ago(last);
  const beads = Object.values(g).reduce((n, x) => n + x.t, 0), gameDays = Object.values(g).reduce((n, x) => n + x.d, 0);
  const status = idle <= 7 ? 'Active' : idle <= 21 ? 'Slipping' : 'Inactive';
  const p = { ...d, days, first, last, idle, tried, top, beads, gameDays, status };
  p.recs = phoneRecs(p); return p;
}
// What to do next for one phone. Plain actions a facilitator can take on a home visit.
function phoneRecs(p) {
  const r = [], g = p.games || {};
  if (p.idle > 21) r.push(`Not seen for ${p.idle} days. Visit and play one short game together to restart.`);
  else if (p.idle > 7) r.push(`Quiet for ${p.idle} days. A reminder at the next group meeting may help.`);
  if (p.days.length <= 2) r.push('New phone: show Mama the brick challenges and the three Mama games.');
  const stuck = Object.keys(g).filter(k => g[k].d >= 4 && g[k].t === 0);
  if (stuck.length) r.push(`Finding ${stuck.map(k => GAMES[k] || k).join(', ')} hard: play the "With real things" version with Mama first.`);
  const done3 = Object.keys(g).filter(k => g[k].t === 3);
  if (done3.length) r.push(`Finished Advanced in ${done3.map(k => GAMES[k] || k).join(', ')}. Ready for a new game.`);
  if (p.tried.length && p.tried.length < 3) {
    const next = Object.keys(GAMES).find(k => !p.tried.includes(k) && !MAMA_GAMES.includes(k));
    if (next) r.push(`Plays only ${p.tried.length} game${p.tried.length > 1 ? 's' : ''}. Try ${GAMES[next]} next.`);
  }
  if (!p.acts && p.days.length >= 3) r.push('No brick challenge marked done yet. Screens are a treat; real bricks teach most.');
  if (!MAMA_GAMES.some(k => g[k]) && p.days.length >= 3) r.push('No Mama-and-child games yet. Invite Mama to Sort the Harvest or Milking Time.');
  const sk = p.skills || {};
  const weak = Object.keys(sk).filter(s => sk[s].n >= 5 && sk[s].th < -0.8), strong = Object.keys(sk).filter(s => sk[s].n >= 5 && sk[s].th >= 1.8);
  if (weak.length) r.push(`Maa First: still a beginner in ${weak.map(s => SKILLS[s].split(' (')[0].toLowerCase()).join(' and ')}. Practise it at home in Maa with stones and cups.`);
  if (strong.length && !weak.length) r.push(`Maa First: advanced in ${strong.map(s => SKILLS[s].split(' (')[0].toLowerCase()).join(' and ')}. Move on to the Grade 1 to 3 games.`);
  return r.length ? r : ['On track. Keep to one game and one brick challenge a day.'];
}

// ---------- whole-site numbers and recommendations ----------
function totals(P) {
  const T = { phones: P.length, a7: P.filter(p => p.idle <= 7).length, a30: P.filter(p => p.idle <= 30).length, new7: P.filter(p => ago(p.first) <= 7).length,
    stars: P.reduce((n, p) => n + p.stars, 0), gameDays: P.reduce((n, p) => n + p.gameDays, 0), acts: P.reduce((n, p) => n + p.acts, 0),
    maa: P.filter(p => p.maa).length, beads: P.reduce((n, p) => n + p.beads, 0) };
  T.games = Object.keys(GAMES).map(id => {
    const on = P.filter(p => p.games?.[id]), x = on.map(p => p.games[id]);
    return { id, t: GAMES[id], phones: on.length, days: x.reduce((n, y) => n + y.d, 0), wins: x.reduce((n, y) => n + y.w[0] + y.w[1] + y.w[2], 0),
      lv: [1, 2, 3].map(l => x.filter(y => y.t >= l).length), stuck: x.filter(y => y.d >= 4 && y.t === 0).length };
  });
  T.daily = Array.from({ length: 30 }, (_, i) => { const d = dstr(Date.now() - (29 - i) * DAY); return { d, n: P.filter(p => p.days.includes(d)).length }; });
  T.by = (k, map) => Object.entries(P.reduce((o, p) => (o[p[k]] = (o[p[k]] || 0) + 1, o), {})).map(([v, n]) => [map ? map[v] || v : v, n]).sort((a, b) => b[1] - a[1]);
  T.skills = Object.keys(SKILLS).map(s => { const on = P.filter(p => p.skills?.[s]?.n); return { s, n: on.length, bands: BANDS.map(b => on.filter(p => band(p.skills[s].th) === b[1]).length) }; });
  return T;
}
function siteRecs(P, T) {
  const r = [];
  if (!P.length) return [['info', 'No phones have shared counts yet. Ask facilitators to tap "Yes, share" on the Home page of each phone.']];
  const ret = T.a7 / T.phones;
  if (ret < 0.4) r.push(['warn', `Only ${pct(ret)} of phones played in the last 7 days. Plan home visits for the ${T.phones - T.a7} quiet phones (filter Users by Slipping or Inactive).`]);
  else r.push(['good', `${pct(ret)} of phones played in the last 7 days. Engagement is healthy.`]);
  const played = T.games.filter(g => g.phones);
  const low = T.games.filter(g => g.phones / T.phones < 0.1).map(g => g.t);
  if (low.length) r.push(['tip', `Rarely played: ${low.join(', ')}. Show these at the next facilitator session or put them on the Home page.`]);
  const hard = played.filter(g => g.phones >= 3 && g.stuck / g.phones >= 0.4);
  hard.forEach(g => r.push(['warn', `${g.t} may be too hard: ${pct(g.stuck / g.phones)} of phones played it 4 or more days without finishing Beginner. Check its first level.`]));
  const fav = [...played].sort((a, b) => b.days - a.days)[0];
  if (fav) r.push(['good', `Most loved: ${fav.t} (${fav.days} play-days on ${fav.phones} phones). Use it to start new families.`]);
  if (T.maa / T.phones < 0.3) r.push(['tip', `Maa mode is on for only ${pct(T.maa / T.phones)} of phones. Show mothers the 🗣️ Speak Maa button: children learn first in their home language.`]);
  const noMama = P.filter(p => p.days.length >= 3 && !MAMA_GAMES.some(k => p.games?.[k])).length;
  if (noMama / T.phones > 0.4) r.push(['tip', `${noMama} active phones have never played a Mama-and-child game. Run a Mothers Who Teach session on Sort the Harvest.`]);
  const noBricks = P.filter(p => p.days.length >= 3 && !p.acts).length;
  if (noBricks) r.push(['tip', `${noBricks} phones play games but have marked no brick challenge done. Remind families: one game and one brick challenge a day.`]);
  T.skills.forEach(k => { if (k.n >= 5 && k.bands[0] / k.n > 0.5) r.push(['warn', `Maa First: over half of children are beginners in ${SKILLS[k.s].toLowerCase()}. Plan a group activity on it.`]); });
  return r;
}
const pct = x => Math.round(100 * x) + '%';

// ---------- drawing ----------
function draw() {
  const P = DATA, T = totals(P), R = siteRecs(P, T), max = Math.max(1, ...T.daily.map(x => x.n));
  const kpi = (icon, t, v, sub, c) => `<div class="card kpi" style="--c:${c}"><span class="ic" aria-hidden="true">${icon}</span><div><span>${t}</span><b>${v}</b><small>${sub}</small></div></div>`;
  const gsort = [...T.games].sort((a, b) => b.days - a.days), gsum = Math.max(1, gsort.reduce((n, g) => n + g.days, 0));
  $('#adm-dash').innerHTML = `
  <header class="top"><div><h1>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} 👋</h1><p class="mute">How Enkaji Play is being used. Updated ${new Date().toLocaleString()}.</p></div>
    <div class="row"><button class="btn alt" id="adm-reload">↻ Refresh</button><button class="btn alt" id="adm-csv">⬇ Export CSV</button><button class="btn alt" id="adm-out">Sign out</button></div></header>
  <section class="kpis">
    ${kpi('📱', 'Phones sharing', T.phones, `${T.new7} new this week`, 'var(--b)')}
    ${kpi('🔥', 'Active last 7 days', T.a7, `${T.phones ? pct(T.a7 / T.phones) : '0%'} of phones · ${T.a30} in 30 days`, 'var(--o)')}
    ${kpi('🎮', 'Game play-days', T.gameDays, `${T.acts} brick challenges done`, 'var(--g)')}
    ${kpi('⭐', 'Stars earned', T.stars, `${T.beads} collar beads`, 'var(--y)')}
  </section>
  <section class="grid2">
    <div class="card"><div class="head"><h2>Daily active phones</h2><span class="mute small">Last 30 days</span></div>
      <svg class="bars" viewBox="0 0 600 180" role="img" aria-label="Daily active phones, last 30 days, highest ${max}">
        ${T.daily.map((x, i) => `<rect x="${i * 20 + 3}" y="${160 - 150 * x.n / max}" width="14" height="${150 * x.n / max}" rx="3"><title>${x.d}: ${x.n}</title></rect>`).join('')}
        <text x="0" y="176">${T.daily[0].d.slice(5)}</text><text x="600" y="176" text-anchor="end">today</text></svg></div>
    <div class="card"><div class="head"><h2>Who uses the phones</h2></div>
      ${split('Platform', T.by('plat'))}${split('Chosen role', T.by('role', ROLE))}${split('Maa mode', [['On', T.maa], ['Off', T.phones - T.maa]])}</div>
  </section>
  <section class="grid2" id="adm-games">
    <div class="card"><div class="head"><h2>Game share</h2><span class="mute small">by play-days</span></div><div class="donut-row">${donut(gsort, gsum)}
      <ul class="legend">${gsort.filter(g => g.days).map((g, i) => `<li><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(g.t)}<b>${g.days}</b><span>${pct(g.days / gsum)}</span></li>`).join('') || '<li class="mute">No games played yet</li>'}</ul></div></div>
    <div class="card"><div class="head"><h2>Levels reached</h2><span class="mute small">phones per level, of phones that played</span></div>
      <table class="lv"><thead><tr><th>Game</th><th>Phones</th><th>🌱</th><th>🌿</th><th>🌳</th></tr></thead><tbody>
      ${gsort.map(g => `<tr><td>${esc(g.t)}${g.stuck ? ` <span class="tag warn" title="Played 4+ days without finishing Beginner">${g.stuck} stuck</span>` : ''}</td><td>${g.phones}</td>${g.lv.map(n => `<td><span class="meter"><i style="width:${g.phones ? 100 * n / g.phones : 0}%"></i></span>${n}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
  </section>
  <section class="card" id="adm-skills"><div class="head"><h2>Maa First skills</h2><span class="mute small">the adaptive game's estimate per child</span></div>
    <div class="skills">${T.skills.map(k => `<div><b>${SKILLS[k.s]}</b><span class="mute small">${k.n} children</span><div class="stack" role="img" aria-label="${BANDS.map((b, i) => `${b[1]} ${k.bands[i]}`).join(', ')}">${k.bands.map((n, i) => n ? `<i class="b${i}" style="flex:${n}">${n}</i>` : '').join('') || '<em class="mute small">No data yet</em>'}</div></div>`).join('')}</div>
    <p class="mute small">🌱 Beginner · 🌿 Growing · 🌳 Strong · ⭐ Advanced. A guide from play, not a test.</p></section>
  ${assessments()}
  <section class="card" id="adm-recs"><div class="head"><h2>💡 Recommendations</h2></div><ul class="recs">${R.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul></section>
  <section class="card" id="adm-users"><div class="head"><h2>Users' progress</h2>
    <div class="row"><input type="search" id="adm-q" placeholder="Search id or game" aria-label="Search phones"><select id="adm-f" aria-label="Filter by status"><option value="">All</option><option>Active</option><option>Slipping</option><option>Inactive</option></select></div></div>
    <div class="tw"><table class="users"><thead><tr>${[['id', 'Phone'], ['plat', 'Platform'], ['role', 'Role'], ['last', 'Last seen'], ['dcount', 'Days'], ['stars', 'Stars'], ['ntried', 'Games'], ['beads', 'Beads'], ['top', 'Favourite'], ['status', 'Status']].map(([k, t]) => `<th><button data-sort="${k}">${t}${SORT.k === k ? (SORT.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('')}</tr></thead><tbody id="adm-rows"></tbody></table></div></section>`;
  rows();
  $('#adm-reload').onclick = () => load().catch(x => alert(x.message));
  $('#adm-csv').onclick = csv;
  if ($('#adm-acsv')) $('#adm-acsv').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ASSESS.csv(ASM.map(r => ({ ...r, done: 1 })))], { type: 'text/csv' })); a.download = `enkaji-assessments-${dstr(Date.now())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('#adm-out').onclick = () => { PW = ''; DATA = null; $('#adm-dash').hidden = true; $('#adm-dash').innerHTML = ''; $('#adm-login').hidden = false; $('#adm-login').reset(); };
  $('#adm-q').oninput = rows; $('#adm-f').onchange = rows;
  document.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; SORT = { k, dir: SORT.k === k ? -SORT.dir : -1 }; draw(); });
}
// ---------- Six Bricks assessments (SNaPCLaP) sent by facilitators ----------
function assessments() {
  const by = k => ASM.filter(r => r.kind === k), pre = by('pre'), post = by('post'), prog = by('prog'), key = r => r.group.toLowerCase() + '|' + +r.student;
  const mean = (l, k) => l.length ? l.reduce((n, r) => n + r.ratings[k], 0) / l.length : 0, f = SNAP.en;
  const pairs = post.map(b => [pre.find(a => key(a) === key(b)), b]).filter(p => p[0]), A = pairs.map(p => p[0]), B = pairs.map(p => p[1]); // growth compares the same children only
  const name = i => f.sub[i] || f.areas[ASSESS.ITEMS[i].area] + (['nc', 'lc'].includes(ASSESS.KEYS[i]) ? ' (cognitive)' : ''), n1 = x => x ? x.toFixed(1) : '-';
  const hardest = prog.length ? ASSESS.TASKS.map((k, i) => [mean(prog, k), f.prog[i]]).sort((a, b) => a[0] - b[0]).slice(0, 3) : [];
  return `<section class="card" id="adm-assess"><div class="head"><h2>📋 Six Bricks assessments</h2>${ASM.length ? '<button class="btn alt" id="adm-acsv">⬇ Export assessments</button>' : ''}</div>
    ${ASM.length ? `<p class="mute small">${pre.length} before · ${post.length} after · ${pairs.length} children with both · ${prog.length} teacher evaluations. Photos and voices stay on the facilitators' phones.</p>
    <table class="lv"><thead><tr><th>Skill (average, 1 to 5)</th><th>All before</th><th>All after</th><th>Growth, children with both</th></tr></thead><tbody>${ASSESS.KEYS.map((k, i) => { const a = mean(A, k), b = mean(B, k); return `<tr><td>${esc(name(i))}</td><td>${n1(mean(pre, k))}</td><td>${n1(mean(post, k))}</td><td>${a ? a.toFixed(1) + ' → ' + b.toFixed(1) + ' (' + (b >= a ? '+' : '') + (b - a).toFixed(1) + ')' : '-'}</td></tr>`; }).join('')}</tbody></table>
    ${hardest.length ? `<p class="small"><b>Hardest for teachers:</b> ${hardest.map(([m, t]) => `${esc(t)} (${m.toFixed(1)})`).join(' · ')}</p>` : ''}
    ${ASM.some(r => r.comment) ? `<details><summary>Comments</summary><ul>${ASM.filter(r => r.comment).map(r => `<li>${r.kind === 'prog' ? 'Teacher' : 'Student #' + esc(r.student)}, ${esc(r.group)}: ${esc(r.comment)}</li>`).join('')}</ul></details>` : ''}`
    : ASMERR ? `<p class="adm-err">Assessments could not load: ${esc(ASMERR)}. The rest of the page is fine; try Refresh.</p>` : '<p class="mute">None sent yet. Facilitators do them on the Assess page and choose "Yes, send when online".</p>'}</section>`;
}
const val = (p, k) => k === 'dcount' ? p.days.length : k === 'ntried' ? p.tried.length : k === 'top' ? GAMES[p.top] || '' : p[k] ?? '';
function rows() {
  const q = ($('#adm-q')?.value || '').toLowerCase(), f = $('#adm-f')?.value || '';
  const list = DATA.filter(p => (!f || p.status === f) && (!q || p.id.includes(q) || p.tried.some(k => (GAMES[k] || k).toLowerCase().includes(q))))
    .sort((a, b) => { const x = val(a, SORT.k), y = val(b, SORT.k); return (x > y ? 1 : x < y ? -1 : 0) * SORT.dir; });
  $('#adm-rows').innerHTML = list.map(p => `<tr class="u"><td><code>${esc(p.id.slice(-6))}</code></td><td>${esc(p.plat)}</td><td>${ROLE[p.role] || '-'}</td><td>${esc(p.last)}<small class="mute"> ${p.idle}d ago</small></td><td>${p.days.length}</td><td>${p.stars}</td><td>${p.tried.length}</td><td>${p.beads}</td><td>${esc(GAMES[p.top] || '-')}</td><td><span class="st ${p.status}">${p.status}</span></td></tr>
    <tr class="more"><td colspan="10"><details><summary>Progress and recommendations</summary><div class="pd">
      <div><b>Games</b><ul>${p.tried.map(k => { const x = p.games[k]; return `<li>${esc(GAMES[k] || k)}: ${x.d} days · level ${['not finished', '🌱', '🌿', '🌳'][x.t]} · ${x.w[0] + x.w[1] + x.w[2]} wins</li>`; }).join('') || '<li class="mute">None yet</li>'}</ul></div>
      <div><b>Maa First skills</b><ul>${Object.entries(p.skills || {}).filter(([, s]) => s.n).map(([k, s]) => `<li>${SKILLS[k]}: ${band(s.th)} (${s.n} answers)</li>`).join('') || '<li class="mute">Not played yet</li>'}</ul>
        <b>Other</b><ul><li>First seen ${esc(p.first)} · ${p.acts} brick challenges · ${p.labs} labs · ${p.badges} badges · Maa mode ${p.maa ? 'on' : 'off'}</li></ul></div>
      <div><b>💡 Recommended next</b><ul class="recs">${p.recs.map(t => `<li class="tip">${esc(t)}</li>`).join('')}</ul></div></div></details></td></tr>`).join('')
    || '<tr><td colspan="10" class="mute center">No phones match.</td></tr>';
}
function split(t, items) {
  const sum = Math.max(1, items.reduce((n, x) => n + x[1], 0));
  return `<div class="split"><span class="small mute">${t}</span><div class="stack">${items.map(([k, n], i) => n ? `<i style="flex:${n};background:${COLORS[(i * 4 + 4) % COLORS.length]}" title="${esc(k)}: ${n}">${esc(k)} ${pct(n / sum)}</i>` : '').join('') || '<em class="mute small">No data</em>'}</div></div>`;
}
function donut(gs, sum) {
  let a = 0; const R = 70, C = 2 * Math.PI * R;
  const segs = gs.filter(g => g.days).map((g, i) => { const l = C * g.days / sum, s = `<circle r="${R}" cx="90" cy="90" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="34" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-a}" transform="rotate(-90 90 90)"><title>${esc(g.t)}: ${g.days}</title></circle>`; a += l; return s; }).join('');
  return `<svg viewBox="0 0 180 180" class="donut" role="img" aria-label="Game share by play-days">${segs || `<circle r="${R}" cx="90" cy="90" fill="none" stroke="#eee" stroke-width="34"/>`}<text x="90" y="86" text-anchor="middle" class="dt">Total</text><text x="90" y="108" text-anchor="middle" class="dv">${gs.reduce((n, g) => n + g.days, 0)}</text></svg>`;
}
function csv() {
  const head = ['phone', 'platform', 'role', 'first_seen', 'last_seen', 'days_active', 'stars', 'badges', 'brick_challenges', 'labs', 'beads', 'maa_mode', 'status', ...Object.keys(GAMES).map(k => k + '_days'), ...Object.keys(GAMES).map(k => k + '_level'), ...Object.keys(SKILLS).map(s => 'maafirst_' + s), 'recommendations'];
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const lines = DATA.map(p => [p.id, p.plat, ROLE[p.role], p.first, p.last, p.days.length, p.stars, p.badges, p.acts, p.labs, p.beads, p.maa ? 'on' : 'off', p.status,
    ...Object.keys(GAMES).map(k => p.games[k]?.d || 0), ...Object.keys(GAMES).map(k => p.games[k]?.t || 0), ...Object.keys(SKILLS).map(s => p.skills?.[s]?.n ? band(p.skills[s].th) : ''), p.recs.join(' | ')].map(q).join(','));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }));
  a.download = `enkaji-usage-${dstr(Date.now())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
console.assert(band(-2) === 'Beginner' && band(2) === 'Advanced' && phoneRecs({ idle: 30, days: ['a'], games: {}, tried: [], acts: 0, skills: {} })[0].startsWith('Not seen'), 'admin rules');

window.ADMIN = { mount };
})();

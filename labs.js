// Hands-on Labs: LEGO Education-style STEAM learning (5E: Engage, Explore, Explain, Elaborate, Evaluate)
// with two equal routes in Explore: an online simulated environment, or an offline build with local
// materials. Both routes fill the same results table, so the learning output is the same.
// Each simulation uses simple real-world physics so changing one thing changes the result as it would outside.

const LAB_W = 800, LAB_H = 420;
const lab$ = (el, s) => el.querySelector(s);
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const jitter = (v, p = .05) => v * (1 + (Math.random() * 2 - 1) * p); // real tests never give the same number twice
// The Mara backdrop every simulation sits in: sky, far hills, ground (flat cartoon style, like the games).
function labScene(inner, { sky = ['#3fa9f0', '#bfe6ff'], ground = '#c9a25a', groundY = 330, id = 'lb' } = {}) {
  return `<svg viewBox="0 0 ${LAB_W} ${LAB_H}" class="lab-svg" role="img">
  <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
  <rect width="${LAB_W}" height="${LAB_H}" fill="url(#${id}s)"/>
  <circle cx="690" cy="70" r="30" fill="#ffe14a"/><circle cx="690" cy="70" r="46" fill="#ffe14a" opacity=".25"/>
  <path d="M0 ${groundY - 60} L120 ${groundY - 95} L240 ${groundY - 70} L380 ${groundY - 110} L520 ${groundY - 72} L660 ${groundY - 100} L800 ${groundY - 70} V${groundY} H0Z" fill="#9fb0bf"/>
  ${flatAcacia(70, groundY + 4, .62)}${flatAcacia(760, groundY + 4, .48)}<g transform="translate(610 ${groundY})"><path d="M-26 0 V-22 H26 V0Z" fill="#b9814f"/><path d="M-34 -20 L0 -46 L34 -20Z" fill="#cfa45a"/></g>
  <rect y="${groundY}" width="${LAB_W}" height="${LAB_H - groundY}" fill="${ground}"/>
  ${inner}</svg>`;
}
const stoneSVG = (x, y, w = 46, h = 22) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="#8d8d8d" stroke="#5f5f5f" stroke-width="2"/><ellipse cx="${x - 6}" cy="${y - 4}" rx="${w / 6}" ry="${h / 6}" fill="#b5b5b5"/>`;
const jerrySVG = (x, y, s = 1, c = '#f2c418') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-18" y="-40" width="36" height="40" rx="5" fill="${c}" stroke="#8a6d00" stroke-width="2"/><rect x="-6" y="-50" width="12" height="10" rx="2" fill="#3a3a3a"/><rect x="2" y="-46" width="16" height="6" rx="3" fill="none" stroke="#8a6d00" stroke-width="3"/></g>`;

// ---------- 1. Ramp to the boma: pushes, slopes and how far things roll ----------
const SURF = { dust: { t: 'Dusty path', c: 0.06, col: '#d8b26a' }, grass: { t: 'Short grass', c: 0.13, col: '#7fae4a' }, sack: { t: 'Sack cloth', c: 0.2, col: '#b89a6e' } };
function simRamp(el, api) {
  let stones = 1, surf = 'dust', busy = false;
  const draw = () => {
    const h = stones * 22, top = 330 - h, s = SURF[surf];
    const tape = Array.from({ length: 11 }, (_, i) => { const x = 210 + i * 56; return `<line x1="${x}" y1="342" x2="${x}" y2="${i % 2 ? 350 : 356}" stroke="#2a1a12" stroke-width="2"/>${i % 2 ? '' : `<text x="${x}" y="372" font-size="13" text-anchor="middle" fill="#2a1a12" font-weight="700">${i * 50}</text>`}`; }).join('');
    el.querySelector('[data-sim]').innerHTML = labScene(`
      <rect x="200" y="330" width="600" height="90" fill="${s.col}"/>
      ${Array.from({ length: stones }, (_, i) => stoneSVG(46, 330 - 11 - i * 22)).join('')}
      <line x1="30" y1="${top}" x2="206" y2="330" stroke="#7a4a2a" stroke-width="10" stroke-linecap="round"/>
      <rect x="200" y="338" width="580" height="8" fill="#ffd54f" stroke="#2a1a12" stroke-width="1.5"/>${tape}
      <text x="490" y="398" font-size="13" text-anchor="middle" fill="#2a1a12">centimetres</text>
      <g data-car transform="translate(40 ${top - 14})"><rect x="-16" y="-12" width="32" height="14" rx="4" fill="#E53935" stroke="#2a1a12" stroke-width="2"/><circle cx="-9" cy="4" r="6" fill="#1E88E5" stroke="#2a1a12" stroke-width="2"/><circle cx="9" cy="4" r="6" fill="#1E88E5" stroke="#2a1a12" stroke-width="2"/></g>
      <g transform="translate(720 300)"><path d="M-40 30 V-10 H40 V30" fill="none" stroke="#7a5a40" stroke-width="5"/><text y="-18" text-anchor="middle" font-size="14" font-weight="800" fill="#2a1a12">BOMA</text></g>`, { id: 'rp' });
    lab$(el, '[data-out]').textContent = `Ramp: ${stones} stone${stones > 1 ? 's' : ''} high (${stones * 8} cm). Ground: ${s.t}.`;
  };
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <div class="row"><b>Stones under the ramp</b><button class="btn alt" data-st="-1" aria-label="Fewer stones">➖</button><button class="btn alt" data-st="1" aria-label="More stones">➕</button></div>
    <div class="row"><b>Ground</b>${Object.entries(SURF).map(([k, s]) => `<button class="chip" data-sf="${k}" aria-pressed="${k === surf}">${s.t}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>▶ Let the car roll</button><span class="small mute" data-out></span></div></div>`;
  el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { if (busy) return; stones = clampN(stones + +b.dataset.st, 1, 4); SND.play('brick'); draw(); });
  el.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { if (busy) return; surf = b.dataset.sf; el.querySelectorAll('[data-sf]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  lab$(el, '[data-go]').onclick = async () => {
    if (busy) return; busy = true; draw();
    // Energy at the bottom of a 1 m ramp, then rolling friction on the ground: d = (h - 0.03 m) / c.
    const h = stones * .08, cm = Math.round(clampN(jitter((h - .03) / SURF[surf].c * 100), 5, 520));
    const car = lab$(el, '[data-car]'), top = 330 - stones * 22 - 14, endX = 210 + Math.min(cm, 500) * 1.12, t0 = performance.now(), T1 = 650, T2 = 900 + cm * 3;
    SND.play('whoosh');
    await new Promise(res => { const step = now => { const t = now - t0; let x, y;
      if (t < T1) { const p = (t / T1) ** 2; x = 40 + p * 166; y = top + p * (330 - 14 - top); }
      else { const p = Math.min(1, (t - T1) / T2), e = 1 - (1 - p) ** 2; x = 206 + e * (endX - 206); y = 316; }
      car.setAttribute('transform', `translate(${x} ${y})`); if (t < T1 + T2 && el.isConnected) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    busy = false;
    const msg = cm > 500 ? 'It rolled right off the tape, more than 500 cm!' : `It rolled ${cm} cm along the ground.`;
    lab$(el, '[data-out]').textContent = msg; api.record({ stones, ground: SURF[surf].t, cm: cm > 500 ? '500+' : cm }); api.say(msg);
  };
  draw();
}

// ---------- 2. Water from the well: pulleys trade pulling force for rope length ----------
const PULL = { straight: { t: 'Pull straight up', ma: 1, cap: 8, n: 0 }, one: { t: 'One pulley', ma: 1, cap: 14, n: 1 }, two: { t: 'Two pulleys', ma: 2, cap: 14, n: 2 } };
function simPulley(el, api) {
  let set = 'one', litres = 10, busy = false;
  const draw = (lift = 0, strain = 0) => {
    const p = PULL[set], canY = 380 - lift * 190, pulleys = p.n >= 1 ? `<circle cx="400" cy="92" r="20" fill="#8d6e63" stroke="#2a1a12" stroke-width="3"/><circle cx="400" cy="92" r="5" fill="#2a1a12"/>` : '';
    const lower = p.n === 2 ? `<circle cx="400" cy="${canY - 70}" r="16" fill="#a1887f" stroke="#2a1a12" stroke-width="3"/>` : '';
    const rope = p.n === 0 ? `<line x1="400" y1="40" x2="400" y2="${canY - 50}" stroke="#c8a165" stroke-width="4"/>`
      : p.n === 1 ? `<path d="M400 ${canY - 50} V72 M420 92 L560 ${300}" stroke="#c8a165" stroke-width="4" fill="none"/>`
      : `<path d="M384 ${canY - 70} V92 M416 ${canY - 70} V92 M420 92 L560 300 M400 ${canY - 54} V${canY - 50}" stroke="#c8a165" stroke-width="4" fill="none"/>`;
    el.querySelector('[data-sim]').innerHTML = labScene(`
      <rect x="300" y="250" width="200" height="170" fill="#4e342e"/><rect x="290" y="236" width="220" height="26" rx="6" fill="#9e9e9e" stroke="#616161" stroke-width="3"/>
      <rect x="296" y="40" width="12" height="210" fill="#6d4c41"/><rect x="492" y="40" width="12" height="210" fill="#6d4c41"/><rect x="290" y="32" width="220" height="14" rx="4" fill="#795548"/>
      ${rope}${pulleys}${lower}<g transform="translate(400 ${canY})${strain ? ` rotate(${strain})` : ''}">${jerrySVG(0, 0, 1 + litres / 40)}</g>
      ${p.n ? `<image href="assets/av-girl.webp" x="530" y="250" width="70" height="70"/><text x="565" y="335" font-size="12" text-anchor="middle" font-weight="700" fill="#2a1a12">pulls down</text>` : `<image href="assets/av-girl.webp" x="420" y="0" width="56" height="56"/><text x="448" y="66" font-size="12" text-anchor="middle" font-weight="700" fill="#fff">pulls up</text>`}
      <g transform="translate(650 120)"><rect x="-40" y="-60" width="80" height="150" rx="10" fill="#fff" stroke="#2a1a12" stroke-width="2"/><text y="-40" text-anchor="middle" font-size="12" font-weight="800">PULL</text>
        <rect x="-14" y="-28" width="28" height="104" fill="#eee"/><rect data-meter x="-14" y="76" width="28" height="0" fill="#43A047"/><text data-mtxt y="88" dy="18" text-anchor="middle" font-size="13" font-weight="800">0 kg</text></g>`, { id: 'pl', ground: '#b8955a', groundY: 250 });
  };
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <div class="row"><b>How to pull</b>${Object.entries(PULL).map(([k, p]) => `<button class="chip" data-ps="${k}" aria-pressed="${k === set}">${p.t}</button>`).join('')}</div>
    <div class="row"><b>Water</b>${[5, 10, 20].map(l => `<button class="chip" data-l="${l}" aria-pressed="${l === litres}">${l} litres</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>💪 Pull the water up</button><span class="small mute" data-out></span></div></div>`;
  el.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { if (busy) return; set = b.dataset.ps; el.querySelectorAll('[data-ps]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { if (busy) return; litres = +b.dataset.l; el.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  lab$(el, '[data-go]').onclick = async () => {
    if (busy) return; busy = true;
    // 1 litre of water weighs 1 kg. Each pulley loses a little to friction. Two pulleys halve the pull but double the rope.
    const p = PULL[set], force = +(litres * (1 + .06 * p.n) / p.ma).toFixed(1), rope = 2 * p.ma, ok = force <= p.cap;
    const m = lab$(el, '[data-meter]'), mt = lab$(el, '[data-mtxt]'), hgt = Math.min(104, force / 22 * 104);
    m.setAttribute('height', hgt); m.setAttribute('y', 76 - hgt); m.setAttribute('fill', ok ? '#43A047' : '#E53935'); mt.textContent = force + ' kg';
    if (!ok) { for (const a of [4, -4, 3, -3, 0]) { draw(0, a); const m2 = lab$(el, '[data-meter]'); m2.setAttribute('height', hgt); m2.setAttribute('y', 76 - hgt); m2.setAttribute('fill', '#E53935'); lab$(el, '[data-mtxt]').textContent = force + ' kg'; await wait(90); } }
    else { const t0 = performance.now(); SND.play('whoosh'); await new Promise(res => { const step = now => { const k = Math.min(1, (now - t0) / (1200 * p.ma)); draw(k); const m2 = lab$(el, '[data-meter]'); m2.setAttribute('height', hgt); m2.setAttribute('y', 76 - hgt); lab$(el, '[data-mtxt]').textContent = force + ' kg'; if (k < 1 && el.isConnected) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); }); SND.play('clink'); }
    busy = false;
    const msg = ok ? `Lifted! It took a ${force} kg pull, and you pulled ${rope} metres of rope.` : `Too heavy! It needs a ${force} kg pull. Try another way to pull.`;
    lab$(el, '[data-out]').textContent = msg; api.record({ way: p.t, litres, pull: force + ' kg', rope: rope + ' m', lifted: ok ? 'Yes' : 'No' }); api.say(msg);
  };
  draw();
}

// ---------- 3. The see-saw: balancing weights on a lever ----------
const LOADS = { girl: { t: 'Naserian', kg: 20, img: 'assets/av-girl.webp' }, boy: { t: 'Lemayian', kg: 25, img: 'assets/av-boy.webp' }, mama: { t: 'Mama', kg: 60, img: 'assets/av-mama.webp' }, stone: { t: 'Stone', kg: 5 }, jerry: { t: 'Jerrycan', kg: 10 } };
function simSeesaw(el, api) {
  const seats = {}; let pick = 'girl', angle = 0, raf = 0;
  const torque = () => Object.entries(seats).reduce((s, [pos, k]) => s + (+pos) * LOADS[k].kg, 0);
  const draw = () => {
    const sx = p => p * 75;
    const items = Object.entries(seats).map(([pos, k]) => { const L = LOADS[k], x = sx(+pos);
      return L.img ? `<image href="${L.img}" x="${x - 30}" y="-66" width="60" height="60"/>` : k === 'stone' ? stoneSVG(x, -12, 40, 22) : jerrySVG(x, 0, .9); }).join('');
    const slots = [-4, -3, -2, -1, 1, 2, 3, 4].map(p => `<circle cx="${sx(p)}" cy="2" r="7" fill="${seats[p] ? '#2a1a12' : '#fff'}" stroke="#2a1a12" stroke-width="2" data-pos="${p}" class="lab-slot"/><text x="${sx(p)}" y="26" font-size="12" text-anchor="middle" font-weight="700">${Math.abs(p)}</text>`).join('');
    el.querySelector('[data-sim]').innerHTML = labScene(`
      <path d="M370 330 L400 286 L430 330Z" fill="#6d4c41" stroke="#2a1a12" stroke-width="3"/>
      <g transform="translate(400 282) rotate(${(angle * 180 / Math.PI).toFixed(2)})"><rect x="-320" y="-6" width="640" height="14" rx="5" fill="#a1887f" stroke="#2a1a12" stroke-width="3"/>${slots}${items}</g>`, { id: 'ss' });
    el.querySelectorAll('.lab-slot').forEach(c => c.onclick = () => place(+c.dataset.pos));
  };
  const settle = () => { cancelAnimationFrame(raf); const tq = torque(), target = clampN(tq * .0022, -.2, .2);
    const step = () => { angle += (target - angle) * .12; draw(); if (Math.abs(target - angle) > .001 && el.isConnected) raf = requestAnimationFrame(step); }; step();
    const L = Object.entries(seats).filter(([p]) => p < 0).reduce((s, [p, k]) => s - p * LOADS[k].kg, 0), R = Object.entries(seats).filter(([p]) => p > 0).reduce((s, [p, k]) => s + p * LOADS[k].kg, 0);
    lab$(el, '[data-out]').textContent = `Left turning force: ${L}. Right turning force: ${R}. ${Math.abs(L - R) <= 2 ? 'Balanced!' : L > R ? 'The left side goes down.' : 'The right side goes down.'}`;
    return { L, R };
  };
  const place = pos => { if (seats[pos]) delete seats[pos]; else seats[pos] = pick; SND.play('tap'); settle(); };
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <div class="row"><b>Choose who or what to place</b>${Object.entries(LOADS).map(([k, L]) => `<button class="chip" data-pk="${k}" aria-pressed="${k === pick}">${L.t} (${L.kg} kg)</button>`).join('')}</div>
    <p class="small mute" style="margin:4px 0">Then tap a seat on the plank. Seats are numbered by how far they are from the middle. Tap again to take it off.</p>
    <div class="row"><button class="btn big" data-go>📝 Record this test</button><button class="btn alt" data-clear>↩ Empty the plank</button><span class="small mute" data-out></span></div></div>`;
  el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { pick = b.dataset.pk; el.querySelectorAll('[data-pk]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  lab$(el, '[data-clear]').onclick = () => { for (const k in seats) delete seats[k]; settle(); };
  lab$(el, '[data-go]').onclick = () => {
    const { L, R } = settle(), side = s => Object.entries(seats).filter(([p]) => s * p > 0).map(([p, k]) => `${LOADS[k].t} at ${Math.abs(p)}`).join(' + ') || 'nothing';
    const bal = Math.abs(L - R) <= 2;
    api.record({ left: side(-1), right: side(1), balanced: bal ? 'Yes' : 'No' }); api.say(bal ? 'Balanced! Well done.' : 'Not balanced yet. Move someone nearer or further from the middle.');
  };
  settle();
}

// ---------- 4. A bridge over the Talek: engineering design with a budget ----------
const BMAT = { reeds: { t: 'Reeds', s: 1, cost: 10, col: '#c5b35a' }, sticks: { t: 'Sticks', s: 2, cost: 20, col: '#8d6e63' }, timber: { t: 'Timber planks', s: 4, cost: 40, col: '#6d4c41' } };
const BDES = { beam: { t: 'Flat beam', f: 1, parts: 2 }, arch: { t: 'Arch', f: 2.2, parts: 3 }, truss: { t: 'Triangles (truss)', f: 3, parts: 4 } };
const BUDGET = 100;
function simBridge(el, api) {
  let mat = 'sticks', des = 'beam', load = 0, broken = false, busy = false;
  const cap = () => Math.floor(BMAT[mat].s * BDES[des].f * 1.5), cost = () => BMAT[mat].cost * BDES[des].parts;
  const draw = () => {
    const c = BMAT[mat].col, sag = broken ? 0 : Math.min(1, load / Math.max(1, cap())) * 26, y = 250 + sag;
    const deck = broken ? `<path d="M150 250 L330 300 M470 300 L650 250" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`
      : `<path d="M150 250 Q400 ${y + sag} 650 250" stroke="${c}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    const extra = broken ? '' : des === 'arch' ? `<path d="M170 300 Q400 ${170 + sag} 630 300" stroke="${c}" stroke-width="8" fill="none"/>${[230, 300, 400, 500, 570].map(x => `<line x1="${x}" y1="${250 + sag * .8}" x2="${x}" y2="${300 - Math.sin((x - 170) / 460 * Math.PI) * (130 - sag)}" stroke="${c}" stroke-width="4"/>`).join('')}`
      : des === 'truss' ? Array.from({ length: 8 }, (_, i) => { const x1 = 150 + i * 62.5, x2 = x1 + 62.5; return `<path d="M${x1} ${250 + sag * Math.sin(i / 8 * Math.PI)} L${x1 + 31} ${205 + sag} L${x2} ${250 + sag * Math.sin((i + 1) / 8 * Math.PI)}" stroke="${c}" stroke-width="4" fill="none"/>`; }).join('') + `<line x1="181" y1="${205 + sag}" x2="619" y2="${205 + sag}" stroke="${c}" stroke-width="4"/>` : '';
    const cows = Array.from({ length: Math.min(load, 18) }, (_, i) => broken ? `<image href="assets/cow-brown.webp" x="${300 + (i % 6) * 34}" y="${340 + Math.floor(i / 6) * 14}" width="40" height="34" opacity=".9"/>` : `<image href="assets/cow-brown.webp" x="${190 + (i % 9) * 46}" y="${y - 40 - Math.floor(i / 9) * 26}" width="44" height="38"/>`).join('');
    el.querySelector('[data-sim]').innerHTML = labScene(`
      <rect y="270" width="800" height="150" fill="#c9a25a"/><path d="M150 270 Q400 300 650 270 L650 420 L150 420Z" fill="#4fb3e8"/>
      ${[200, 330, 470, 600].map(x => `<path d="M${x} 330 q12 -6 24 0" stroke="#fff" stroke-width="3" fill="none"/>`).join('')}
      <rect x="90" y="250" width="70" height="40" fill="#8d6e63"/><rect x="640" y="250" width="70" height="40" fill="#8d6e63"/>
      ${extra}${deck}${cows}<text x="400" y="400" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">TALEK RIVER</text>`, { id: 'br', groundY: 270 });
    lab$(el, '[data-cost]').textContent = `Cost: ${cost()} of ${BUDGET} shillings${cost() > BUDGET ? ' (too much!)' : ''}`;
  };
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <div class="row"><b>Shape</b>${Object.entries(BDES).map(([k, d]) => `<button class="chip" data-ds="${k}" aria-pressed="${k === des}">${d.t}</button>`).join('')}</div>
    <div class="row"><b>Material</b>${Object.entries(BMAT).map(([k, m]) => `<button class="chip" data-mt="${k}" aria-pressed="${k === mat}">${m.t} (${m.cost} sh a part)</button>`).join('')}</div>
    <div class="row"><b data-cost></b></div>
    <div class="row"><button class="btn big" data-go>🐄 Test: add toy cows</button><span class="small mute" data-out></span></div></div>`;
  const reset = () => { load = 0; broken = false; draw(); };
  el.querySelectorAll('[data-ds]').forEach(b => b.onclick = () => { if (busy) return; des = b.dataset.ds; el.querySelectorAll('[data-ds]').forEach(x => x.setAttribute('aria-pressed', x === b)); reset(); });
  el.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { if (busy) return; mat = b.dataset.mt; el.querySelectorAll('[data-mt]').forEach(x => x.setAttribute('aria-pressed', x === b)); reset(); });
  lab$(el, '[data-go]').onclick = async () => {
    if (busy) return; if (cost() > BUDGET) { const m = `Over budget! That bridge costs ${cost()} shillings. Choose a cheaper material or shape.`; lab$(el, '[data-out]').textContent = m; api.say(m); return; }
    busy = true; reset();
    // A bridge holds about 1.5 toy cows per unit of strength; shape multiplies the material's strength.
    const max = cap();
    while (el.isConnected) { load++; SND.play('moo'); draw(); await wait(380); if (load > max) { broken = true; SND.play('no'); draw(); break; } if (load >= 18) break; }
    busy = false;
    const held = broken ? load - 1 : load, msg = broken ? `Crash! It held ${held} cows, then broke. The toy cows fell in the river.` : `Amazing! It held all ${held} cows and did not break.`;
    lab$(el, '[data-out]').textContent = msg; api.record({ shape: BDES[des].t, material: BMAT[mat].t, cost: cost() + ' sh', cows: held }); api.say(msg);
  };
  draw();
}

// ---------- 5. Keep the enkaji dry: testing roof materials in a storm ----------
const ROOF = { thatch: { t: 'Dry grass thatch', leak: .05, col: '#cfa45a' }, leaves: { t: 'Banana leaves', leak: .15, col: '#6fae3a' }, plastic: { t: 'Plastic sheet', leak: .02, col: '#64b5f6' }, card: { t: 'Cardboard', leak: .3, col: '#b08a5a' } };
const SLOPE = { flat: { t: 'Flat', a: 8, f: 1.6 }, gentle: { t: 'Gentle slope', a: 22, f: 1 }, steep: { t: 'Steep slope', a: 40, f: .5 } };
function simRoof(el, api) {
  let roof = 'thatch', slope = 'gentle', busy = false;
  const draw = (rain = 0, water = 0) => {
    const r = ROOF[roof], a = SLOPE[slope].a * Math.PI / 180, peak = 200 - Math.tan(a) * 150;
    const drops = rain ? Array.from({ length: 60 }, (_, i) => { const x = (i * 53 + rain * 7) % 800, y = (i * 37 + rain * 23) % 300; return `<line x1="${x}" y1="${y}" x2="${x - 4}" y2="${y + 14}" stroke="#7fd0ff" stroke-width="2"/>`; }).join('') : '';
    const inside = rain && r.leak * SLOPE[slope].f > .04 ? Array.from({ length: 4 }, (_, i) => `<circle cx="${370 + i * 22}" cy="${210 + ((rain * 9 + i * 30) % 80)}" r="3" fill="#4fc3f7"/>`).join('') : '';
    const cupH = Math.min(46, water / 160 * 46);
    el.querySelector('[data-sim]').innerHTML = labScene(`${drops}
      <rect x="260" y="200" width="300" height="130" fill="#b9814f" stroke="#2a1a12" stroke-width="3"/><rect x="270" y="210" width="280" height="120" fill="#5d4037"/>
      <path d="M240 210 L410 ${peak} L580 210Z" fill="${r.col}" stroke="#2a1a12" stroke-width="3"/>${roof === 'card' && rain > 40 ? `<path d="M380 ${peak + 30} q10 20 30 6" stroke="#6d4c41" stroke-width="3" fill="none"/>` : ''}
      ${inside}<g transform="translate(410 330)"><path d="M-20 -50 L-16 0 H16 L20 -50Z" fill="#fff" fill-opacity=".6" stroke="#2a1a12" stroke-width="2"/><rect x="-17" y="${-cupH}" width="34" height="${cupH}" fill="#4fc3f7"/></g>
      <text x="410" y="352" text-anchor="middle" font-size="13" font-weight="800" fill="#2a1a12">${Math.round(water)} ml inside</text>`,
      { id: 'rf', sky: rain ? ['#5b6f86', '#9fb3c8'] : ['#3fa9f0', '#bfe6ff'] });
  };
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <div class="row"><b>Roof</b>${Object.entries(ROOF).map(([k, r]) => `<button class="chip" data-rf="${k}" aria-pressed="${k === roof}">${r.t}</button>`).join('')}</div>
    <div class="row"><b>Slope</b>${Object.entries(SLOPE).map(([k, s]) => `<button class="chip" data-sl="${k}" aria-pressed="${k === slope}">${s.t}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>🌧️ Make it rain</button><span class="small mute" data-out></span></div></div>`;
  el.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { if (busy) return; roof = b.dataset.rf; el.querySelectorAll('[data-rf]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  el.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { if (busy) return; slope = b.dataset.sl; el.querySelectorAll('[data-sl]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  lab$(el, '[data-go]').onclick = async () => {
    if (busy) return; busy = true;
    // One storm pours 500 ml on the roof. Water inside = 500 x how much the roof leaks x how slowly it runs off.
    // Cardboard soaks up rain and leaks more the longer it rains.
    const total = jitter(500 * ROOF[roof].leak * SLOPE[slope].f * (roof === 'card' ? 1.4 : 1), .08);
    for (let f = 1; f <= 60 && el.isConnected; f++) { draw(f, total * f / 60); await wait(55); }
    busy = false;
    const ml = Math.round(total), msg = `After the storm there are ${ml} ml of water inside the enkaji.`;
    lab$(el, '[data-out]').textContent = msg; api.record({ roof: ROOF[roof].t, slope: SLOPE[slope].t, water: ml + ' ml' }); api.say(msg);
  };
  draw();
}

// ---------- 6. Code the herder: sequences, loops and debugging ----------
const HERD_LEVELS = [
  { start: [0, 2], boma: [4, 2], rocks: [], hint: 'Take the calf straight to the boma.' },
  { start: [0, 2], boma: [5, 2], rocks: [[2, 2], [2, 3]], hint: 'An acacia is in the way. Go around it.' },
  { start: [0, 4], boma: [6, 0], rocks: [[1, 3], [3, 1], [5, 3], [4, 4]], hint: 'A long walk. Use Repeat to make your code shorter.' },
];
const DIRS = { up: [0, -1, '⬆️'], down: [0, 1, '⬇️'], left: [-1, 0, '⬅️'], right: [1, 0, '➡️'] };
function simHerder(el, api) {
  let lv = 0, prog = [], bugs = 0, busy = false, cow = null;
  const L = () => HERD_LEVELS[lv], cell = 80, ox = 120, oy = 20;
  const draw = (pos = L().start, bad = null) => {
    const g = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) g.push(`<rect x="${ox + x * cell}" y="${oy + y * cell}" width="${cell}" height="${cell}" fill="${(x + y) % 2 ? '#a7d96a' : '#97cc5a'}" stroke="#7fb04a"/>`);
    const rocks = L().rocks.map(([x, y]) => `<g transform="translate(${ox + x * cell + 40} ${oy + y * cell + 58})"><rect x="-5" y="-30" width="10" height="30" fill="#6d4c41"/><ellipse cy="-38" rx="34" ry="12" fill="#5c9a33"/></g>`).join('');
    const [bx, by] = L().boma;
    el.querySelector('[data-sim]').innerHTML = `<svg viewBox="0 0 ${LAB_W} ${LAB_H}" class="lab-svg" role="img"><rect width="800" height="420" fill="#cfe9a8"/>${g.join('')}${rocks}
      <g transform="translate(${ox + bx * cell + 40} ${oy + by * cell + 44})"><path d="M-30 26 V-18 H30 V26" fill="none" stroke="#7a5a40" stroke-width="6"/><text y="-24" text-anchor="middle" font-size="13" font-weight="800">BOMA</text></g>
      <image href="assets/cow-brown.webp" x="${ox + pos[0] * cell + 4}" y="${oy + pos[1] * cell + 6}" width="72" height="66"/>
      ${bad ? `<text x="${ox + bad[0] * cell + 40}" y="${oy + bad[1] * cell + 48}" text-anchor="middle" font-size="40">❌</text>` : ''}</svg>`;
    lab$(el, '[data-prog]').innerHTML = prog.length ? prog.map(p => `<span class="lab-blk">${p.rep > 1 ? `🔁${p.rep}× ` : ''}${DIRS[p.d][2]}</span>`).join('') : '<span class="small mute">Your code will show here.</span>';
    lab$(el, '[data-hint]').textContent = `Level ${lv + 1}: ${L().hint}`;
  };
  let rep = 1;
  el.innerHTML = `<div data-sim></div><div class="lab-ctl">
    <p class="small" data-hint></p><div class="lab-prog" data-prog></div>
    <div class="row"><b>Add a step</b>${Object.entries(DIRS).map(([k, d]) => `<button class="btn alt" data-dir="${k}" aria-label="${k}">${d[2]}</button>`).join('')}<button class="chip" data-rep aria-pressed="false">🔁 Repeat next step ×<span>1</span></button></div>
    <div class="row"><button class="btn big" data-go>▶ Run my code</button><button class="btn alt" data-undo>↩ Undo</button><button class="btn alt" data-clr>Clear</button><span class="small mute" data-out></span></div></div>`;
  const repBtn = lab$(el, '[data-rep]');
  repBtn.onclick = () => { rep = rep >= 4 ? 1 : rep + 1; repBtn.querySelector('span').textContent = rep; repBtn.setAttribute('aria-pressed', rep > 1); };
  el.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { if (busy || prog.length >= 12) return; prog.push({ d: b.dataset.dir, rep }); rep = 1; repBtn.querySelector('span').textContent = 1; repBtn.setAttribute('aria-pressed', false); SND.play('tap'); draw(); });
  lab$(el, '[data-undo]').onclick = () => { if (!busy) { prog.pop(); draw(); } };
  lab$(el, '[data-clr]').onclick = () => { if (!busy) { prog = []; draw(); } };
  lab$(el, '[data-go]').onclick = async () => {
    if (busy || !prog.length) return; busy = true;
    let [x, y] = L().start, moved = 0, bad = null;
    const steps = prog.flatMap(p => Array(p.rep).fill(p.d));
    for (const d of steps) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx > 6 || ny > 4 || L().rocks.some(([a, b]) => a === nx && b === ny)) { bad = [nx < 0 || nx > 6 ? x : nx, ny < 0 || ny > 4 ? y : ny]; break; }
      x = nx; y = ny; moved++; draw([x, y]); SND.play('tap'); await wait(320); if (!el.isConnected) return;
    }
    const home = !bad && x === L().boma[0] && y === L().boma[1];
    busy = false;
    if (bad || !home) { bugs++; draw([x, y], bad); SND.play('no'); const m = bad ? 'Bug! The calf bumped into something. Fix your code and run again.' : 'Not home yet. Add more steps or fix one.'; lab$(el, '[data-out]').textContent = m; api.say(m); return; }
    SND.play('moo'); const blocks = prog.length, msg = `Home! ${blocks} blocks moved the calf ${moved} steps.`;
    lab$(el, '[data-out]').textContent = msg; api.record({ level: lv + 1, blocks, steps: moved, bugs }); api.say(msg);
    if (lv < HERD_LEVELS.length - 1) { await wait(1400); lv++; prog = []; bugs = 0; if (el.isConnected) draw(); }
  };
  draw();
}

// ---------- The six labs ----------
// Each lab: a real Mara scenario, a driving question, "I can" goals, the CBE link, LEGO-kit vs local-kit
// materials, an offline build, the results table both routes fill, and the 5E steps.
const LABS = [
  { id: 'ramp', icon: '🛞', t: 'Ramp to the Boma', topic: 'Pushes, slopes and motion', age: 'PP2-Grade 3', mount: simRamp, c: '#E53935',
    scene: 'Lemayian has made a little car from a bottle top and a matchbox. He wants it to roll all the way to the boma gate. He props a plank on some stones.',
    q: 'How does the height of a ramp change how far a car rolls?',
    ican: ['I can predict what will happen before I test.', 'I can change one thing at a time and test again.', 'I can measure how far something rolls.'],
    cbe: 'Environmental Activities and Mathematical Activities (measurement). Core competency: Critical Thinking and Problem Solving.',
    kit: ['A ramp, a wheeled model and a measuring tape built from a STEAM brick kit'],
    local: ['A plank or a flat piece of cardboard about 1 metre long', '1 to 4 flat stones the same size', 'A toy car: a matchbox with 4 bottle tops as wheels and a stick axle, or a maize cob', 'A measuring stick: a straight stick marked every 10 cm with charcoal'],
    build: ['Lay the plank on one stone so it makes a ramp.', 'Put the car at the top. Let it go: do not push!', 'Measure from the bottom of the ramp to where the car stops.', 'Add one more stone and test again. Try 2, 3 and 4 stones.', 'Try the same ramp on grass and on a sack. What changes?'],
    cols: [['stones', 'Stones'], ['ground', 'Ground'], ['cm', 'Distance (cm)']],
    predict: ['More stones: the car goes further', 'More stones: the car goes less far', 'It makes no difference'],
    explain: 'A higher ramp gives the car more energy at the bottom, so it rolls further. Rough ground like grass slows it down faster than a smooth dusty path. That slowing is called friction.',
    elaborate: 'Design challenge: make the car stop exactly at the boma gate, 300 cm away. Which height and which ground will you choose?',
    rubric: 'Explains, using the results, that a higher ramp makes the car roll further and rough ground stops it sooner.' },
  { id: 'pulley', icon: '🪣', t: 'Water from the Well', topic: 'Pulleys and pulling force', age: 'Grade 1-3', mount: simPulley, c: '#1E88E5',
    scene: 'Naserian must fetch water from the well. A full 20 litre jerrycan is very heavy. Koko says the old people used a wheel and a rope to make it easier.',
    q: 'How can a pulley make lifting water easier?',
    ican: ['I can lift a load in different ways and compare them.', 'I can say which way needs the smallest pull.', 'I can notice what I give up when the pull gets smaller.'],
    cbe: 'Environmental Activities (simple machines at home). Core competency: Critical Thinking and Problem Solving.',
    kit: ['A pulley frame, string and weights built from a STEAM brick kit'],
    local: ['Two strong sticks and a cross-stick tied with sisal, or a chair', 'An empty thread spool or a small tin with a stick through it (the pulley wheel)', 'String or sisal rope about 3 metres long', 'A small jerrycan or bottle filled with water or sand', 'A spring scale if you have one, or count how hard it feels: 1 easy, 2 medium, 3 hard'],
    build: ['Tie the rope to the bottle and lift it straight up with your hand. How hard is it?', 'Hang the spool from the cross-stick. Put the rope over it and pull down. How does it feel now?', 'Hang a second spool on the bottle. Tie the rope to the cross-stick, down round the bottle spool, up over the top spool. Pull again.', 'Mark how much rope you pulled each time.'],
    cols: [['way', 'How we pulled'], ['litres', 'Water (litres)'], ['pull', 'Pull needed'], ['rope', 'Rope pulled'], ['lifted', 'Lifted?']],
    predict: ['Two pulleys need the smallest pull', 'Pulling straight up is easiest', 'They all feel the same'],
    explain: 'One pulley changes the direction, so you can pull down using your body weight. Two pulleys share the weight between two ropes, so you need only about half the pull. But you must pull twice as much rope. You trade pull for distance.',
    elaborate: 'Challenge: Naserian can pull about 14 kg. Which way can she lift a 20 litre jerrycan? Can you design a way with three pulleys?',
    rubric: 'Uses the results to say two pulleys halve the pull but double the rope, and chooses the right setup for a heavy load.' },
  { id: 'seesaw', icon: '⚖️', t: 'The See-saw', topic: 'Balance and levers', age: 'PP2-Grade 3', mount: simSeesaw, c: '#FB8C00',
    scene: 'The children found a plank and a log behind the enkaji. Lemayian is heavier than Naserian, so the see-saw always tips his way. How can they play together?',
    q: 'How can a light person balance a heavy person on a see-saw?',
    ican: ['I can balance a see-saw by moving loads.', 'I can explain why sitting further out pushes down more.', 'I can count and compare turning forces.'],
    cbe: 'Mathematical Activities (comparing, more and less, measurement) and Environmental Activities. Core competency: Critical Thinking and Problem Solving.',
    kit: ['A balance beam and weights built from a STEAM brick kit'],
    local: ['A ruler or flat stick 30 cm long, and a pencil or round stick as the middle', 'Bottle tops, small stones or beans as weights', 'Outside: a strong plank on a log (with an adult watching)'],
    build: ['Put the ruler across the pencil so it balances in the middle.', 'Put 2 bottle tops on one end. What happens?', 'Balance it with 1 bottle top. Where must it go?', 'Try 3 on one side. Find two ways to balance it.', 'Write each balance you find in the table.'],
    cols: [['left', 'Left side'], ['right', 'Right side'], ['balanced', 'Balanced?']],
    predict: ['The light person should sit further from the middle', 'The light person should sit nearer the middle', 'They can never balance'],
    explain: 'How hard a side pushes down depends on the weight AND how far it is from the middle. A light person far out can balance a heavy person close in. Weight times distance must be the same on both sides.',
    elaborate: 'Challenge: can Naserian (20 kg) lift Mama (60 kg)? Where must Mama sit?',
    rubric: 'Balances the beam in more than one way and explains it with weight and distance from the middle.' },
  { id: 'bridge', icon: '🌉', t: 'A Bridge over the Talek', topic: 'Engineering design', age: 'Grade 1-3', mount: simBridge, c: '#43A047',
    scene: 'After the rains the Talek River is too deep for the calves to cross. The village has 100 shillings to build a bridge. It must be strong and it must not cost too much.',
    q: 'Which bridge shape and material hold the most for the money?',
    ican: ['I can design, test and improve a bridge.', 'I can keep to a budget.', 'I can explain why triangles make a bridge stronger.'],
    cbe: 'Environmental Activities and Creative Activities (design and make). Core competencies: Creativity and Imagination; Critical Thinking and Problem Solving.',
    kit: ['Beams, connectors and minifigure loads from a STEAM brick kit'],
    local: ['Two piles of books or stones 30 cm apart (the river banks)', 'Reeds, straws, thin sticks or folded paper', 'Sisal string or tape to join pieces', 'Bottle tops or stones as the cows', 'A "price list": reeds 10, sticks 20, card strips 40 shillings each'],
    build: ['Build a flat beam across the gap. Add cows one at a time until it bends or breaks. Count them.', 'Now build an arch underneath. Test again.', 'Now make triangles along the sides. Test again.', 'Add up the cost each time. Is it under 100 shillings?', 'Choose your best design and say why.'],
    cols: [['shape', 'Shape'], ['material', 'Material'], ['cost', 'Cost'], ['cows', 'Cows held']],
    predict: ['Triangles will hold the most', 'A flat beam will hold the most', 'The arch will hold the most'],
    explain: 'Triangles do not bend out of shape, so a truss spreads the weight along the whole bridge. Arches push the weight down into the banks. A flat beam bends in the middle. Good engineers find the strongest design they can afford.',
    elaborate: 'Challenge: the river gets wider. With the same 100 shillings, can you still carry 6 cows?',
    rubric: 'Tests at least three designs, keeps to the budget, and chooses the best one using the number of cows held.' },
  { id: 'roof', icon: '🏠', t: 'Keep the Enkaji Dry', topic: 'Materials and water', age: 'PP2-Grade 3', mount: simRoof, c: '#29B6F6',
    scene: 'Big rains are coming. Mama is fixing the roof of the enkaji and asks the children: which roof will keep the most rain out?',
    q: 'Which roof material and slope keep the house driest?',
    ican: ['I can test different materials in the same way.', 'I can measure water in a cup.', 'I can choose the best material and say why.'],
    cbe: 'Environmental Activities (weather, shelter, materials). Core competency: Critical Thinking and Problem Solving; value: responsibility.',
    kit: ['A model house built from a STEAM brick kit (like a "keep the house safe" lesson)'],
    local: ['A small box or tin as the house, with a cup inside', 'Roof pieces the same size: dry grass, banana leaf, plastic bag, cardboard', 'A bottle with holes in the lid as the rain', 'A measuring cup, or count spoonfuls of water'],
    build: ['Put the cup inside the house. Lay the grass roof on top.', 'Pour the same amount of "rain" over the roof (one full bottle).', 'Measure the water in the cup.', 'Do the same with each roof. Then try each roof flat and steep.', 'Write every test in the table.'],
    cols: [['roof', 'Roof'], ['slope', 'Slope'], ['water', 'Water inside']],
    predict: ['A steep roof keeps more rain out', 'A flat roof keeps more rain out', 'Slope makes no difference'],
    explain: 'Water runs off a steep roof quickly, so less soaks through. Plastic and tight thatch let little water through. Cardboard soaks up water and gets weaker, so it leaks more the longer it rains.',
    elaborate: 'Challenge: plastic is cheap but gets very hot in the sun. Design a roof that stays dry AND cool.',
    rubric: 'Runs a fair test (same rain each time), measures the water, and chooses a roof using the results.' },
  { id: 'herder', icon: '🐄', t: 'Code the Herder', topic: 'Sequences, loops and debugging', age: 'PP2-Grade 3', mount: simHerder, c: '#0f766e',
    scene: 'A calf is lost in the grass and needs exact directions to get back to the boma. Lemayian gives the steps, one at a time, like a computer program.',
    q: 'How can we give exact steps, and use repeats to make them shorter?',
    ican: ['I can give steps in the right order (a sequence).', 'I can use Repeat to make my code shorter (a loop).', 'I can find and fix a mistake (debugging).'],
    cbe: 'Mathematical Activities (position, direction, counting). Core competency: Digital Literacy. Screen-free coding supports it; coding is not a separate CBE learning area.',
    kit: ['A coding robot and direction cards from a computer-science brick kit (screen-free lessons)'],
    local: ['A grid drawn on the ground with chalk or a stick: 7 squares across, 5 down', 'Arrow cards cut from a cereal box (up, down, left, right)', 'A "Repeat" card with a number', 'One child is the calf; a stone or bush is the boma'],
    build: ['The "programmer" lays arrow cards in a row. The "calf" may not talk!', 'The calf follows the cards exactly, one square per card.', 'If the calf bumps a bush, that is a bug: change a card and run again.', 'Use a Repeat card in front of an arrow to say "do this 3 times".', 'Swap jobs. Count how many cards each program used.'],
    cols: [['level', 'Level'], ['blocks', 'Blocks used'], ['steps', 'Steps moved'], ['bugs', 'Bugs fixed']],
    predict: ['Repeat will make my code shorter', 'Repeat will make my code longer', 'Repeat makes no difference'],
    explain: 'A program is a list of exact steps in order: a sequence. A loop repeats a step so you write it once. When code goes wrong, we find the bug and fix it. Mistakes are how coders learn.',
    elaborate: 'Challenge: solve level 3 with 6 blocks or fewer.',
    rubric: 'Writes a sequence that works, uses a loop to shorten it, and fixes at least one bug without help.' },
];
const LAB = Object.fromEntries(LABS.map(l => [l.id, l]));

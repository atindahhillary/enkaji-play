// labs-offline.js: the Offline tab of each Hands-on Lab as a guided, voiced flow with local materials.
// Five stages: gather the things, team jobs, build step by step, test and record by tapping pictures, compare.
// Every spoken line is a fixed sentence, or fixed pieces plus numbers (see composeKeys in sound.js),
// so Sanau can record them all. The full list is LAB_OFFLINE_LINES at the end of this file.

const LO_SAY = {
  gather: 'Find these things. Tap each one when you have it.', gotAll: 'You have everything. Let us build!',
  safe: 'An adult stays with the children. Small things are not for the mouth.',
  jobs: 'Work in groups of four. Each child has a job. Tap a job to hear it.', swap: 'Swap jobs! Everyone moves to the next job.',
  test: 'Now test it. Then tap the answers.', missing: 'Tap an answer for every picture first.', again: 'Swap jobs and test again.',
  compare: 'Look at the bars. What changed?', tallest: 'The tallest bar is test', pairs: 'When the two bars are the same height, it is balanced.',
  said: 'You said:', right: 'Was your prediction right?', nopred: 'Make a prediction in step 1.', need2: 'Test two times to see the bars.',
  go: 'Go!', second: 'second', seconds: 'seconds', yes: 'Yes!', no: 'No.', mark: 'mark', level: 'Level',
};
const loImg = h => `<img src="assets/${h}.webp" alt="">`;
const LO_ROLES = [['🔨', 'Builder', 'The builder builds the model.'], ['▶️', 'Tester', 'The tester does the test.'],
  [loImg('stick'), 'Measurer', 'The measurer measures and counts.'], ['📝', 'Recorder', 'The recorder taps the answers on the phone.']];
// Four children, no names: each wears a shuka colour and a shape, so a child who cannot read still finds her job.
const LO_KIDS = [['#c62828', 'av-girl', '●'], ['#1565C0', 'av-boy', '▲'], ['#E65100', 'av-girl', '■'], ['#2E7D32', 'av-boy', '★']];

// ---------- A small animated drawing for each build step (CSS animations, so reduced motion stops them) ----------
const loSvg = (inner, sky = '#bfe8ff', ground = '#86cc52') => `<svg viewBox="0 0 320 160" class="lo-svg" aria-hidden="true"><rect width="320" height="160" fill="${sky}"/><rect y="130" width="320" height="30" fill="${ground}"/>${inner}</svg>`;
const loIm = (h, x, y, w, ht, cls = '') => `<image href="assets/${h}.webp" x="${x}" y="${y}" width="${w}" height="${ht}" class="${cls}"/>`;
const loTx = (t, x, y, s = 22, cls = '') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" class="${cls}">${t}</text>`;
const loStick = (x, y, w) => `<g class="lo-grow"><rect x="${x}" y="${y}" width="${w}" height="8" fill="#ffd54f" stroke="#2a1a12"/>${Array.from({ length: Math.floor(w / 12) }, (_, i) => `<line x1="${x + 12 * (i + 1)}" y1="${y}" x2="${x + 12 * (i + 1)}" y2="${y + 5}" stroke="#2a1a12"/>`).join('')}</g>`;
const loTop = (x, y, c) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="#2a1a12" stroke-width="1.5"/>`;
const LO_ART = {
  ramp: i => { const n = i === 3 ? 2 : 1, top = 128 - n * 14, a = Math.atan2(130 - top, 136) * 180 / Math.PI;
    return loSvg(`${i === 4 ? '<rect x="150" y="130" width="85" height="30" fill="#7fae4a"/><rect x="235" y="130" width="85" height="30" fill="#b89a6e"/>' : ''}
      ${Array.from({ length: n }, (_, k) => loIm('lab-stone', 2, 114 - k * 14, 40, 22, k ? 'lo-drop' : '')).join('')}
      <line x1="12" y1="${top}" x2="150" y2="130" stroke="#b07a4a" stroke-width="7" stroke-linecap="round" class="${i ? '' : 'lo-drop'}"/>${loIm('lab-boma', 262, 92, 56, 36)}
      ${i === 2 ? `${loStick(150, 134, 108)}${loIm('lab-car', 248, 112, 30, 19)}` : `<g transform="translate(16 ${top - 16}) rotate(${a})"><g class="lo-slide">${loIm('lab-car', 0, 0, 30, 19)}</g></g>`}`); },
  pulley: i => loSvg(`<rect x="100" y="14" width="8" height="116" fill="#6d4c41"/><rect x="212" y="14" width="8" height="116" fill="#6d4c41"/><rect x="94" y="10" width="132" height="9" rx="3" fill="#795548"/>
    ${i === 0 ? `<g class="lo-lift"><line x1="160" y1="40" x2="160" y2="98" stroke="#c8a165" stroke-width="3"/>${loTx('✋', 160, 42, 26)}${loIm('lab-jerry', 144, 96, 32, 40)}</g>`
    : `${loIm('lab-pulley', 148, 14, 24, 24)}<path d="M172 26 L250 120" stroke="#c8a165" stroke-width="3"/>${loTx('⬇️', 266, 112, 20, 'lo-bob')}
      <g class="lo-lift">${i === 2 ? `${loIm('lab-pulley', 150, 78, 20, 20)}<path d="M152 88 V26 M168 88 V26" stroke="#c8a165" stroke-width="3"/>` : '<line x1="160" y1="26" x2="160" y2="98" stroke="#c8a165" stroke-width="3"/>'}${loIm('lab-jerry', 144, 96, 32, 40)}</g>
      ${i === 3 ? loStick(232, 138, 84) : ''}`}`),
  seesaw: i => { const tops = [[], [[-110, 0], [-110, 1]], [[-55, 0], [-55, 1], [110, 0]], [[-36, 0], [-36, 1], [-36, 2], [108, 0]], [[-55, 0], [-55, 1], [110, 0]]][i] || [];
    return loSvg(`<path d="M146 130 L160 108 L174 130Z" fill="#6d4c41" stroke="#2a1a12" stroke-width="2"/>
      <g transform="translate(160 104)"><g class="${i === 1 ? 'lo-tipl' : i ? 'lo-wob' : 'lo-drop'}"><rect x="-130" y="-3" width="260" height="7" rx="3" fill="#a1887f" stroke="#2a1a12" stroke-width="2"/>
      ${tops.map(([x, k]) => loTop(x, -10 - k * 13, x < 0 ? '#c62828' : '#1565C0')).join('')}</g></g>
      ${i === 3 ? loTx('❓', 160, 50, 30, 'lo-pulse') : i === 4 ? loTx('📝', 270, 56, 34, 'lo-pulse') : ''}`); },
  bridge: i => loSvg(`<path d="M80 130 Q160 150 240 130 L240 160 L80 160Z" fill="#4fb3e8"/>${loIm('lab-stone', 24, 96, 64, 36)}${loIm('lab-stone', 232, 96, 64, 36)}
    <line x1="80" y1="100" x2="240" y2="100" stroke="#8d6e63" stroke-width="6" stroke-linecap="round"/>
    ${i === 1 || i === 4 ? '<path d="M86 128 Q160 48 234 128" stroke="#8d6e63" stroke-width="5" fill="none"/>' : ''}
    ${i === 2 || i === 4 ? `<path d="${Array.from({ length: 5 }, (_, k) => `M${80 + k * 32} 100 L${96 + k * 32} 74 L${112 + k * 32} 100`).join(' ')} M96 74 H224" stroke="#8d6e63" stroke-width="4" fill="none"/>` : ''}
    ${i === 3 ? `${loTx('🪙', 120, 60, 30, 'lo-drop')}${loTx('🪙', 160, 60, 30, 'lo-drop lo-d1')}${loTx('100', 214, 64, 26)}` : [0, 1, 2].map(k => loIm('cow-brown', 116 + k * 30, 76, 28, 24, 'lo-drop lo-d' + k)).join('')}
    ${i === 4 ? loTx('⭐', 160, 40, 30, 'lo-pulse') : ''}`),
  roof: i => {
    const house = (x, s, cls = '') => `<rect x="${x}" y="84" width="80" height="46" fill="#b9814f" stroke="#2a1a12" stroke-width="2"/>${loIm('pic-cup', x + 28, 102, 24, 26)}
      <path d="M${x - 8} 86 L${x + 40} ${86 - s} L${x + 88} 86Z" fill="#cfa45a" stroke="#2a1a12" stroke-width="2" class="${cls}"/>`;
    return loSvg(`${i === 3 ? house(40, 8) + house(200, 44) : house(120, 22, i ? '' : 'lo-drop')}
      ${i === 1 || i === 3 ? `<g class="lo-rain">${Array.from({ length: 14 }, (_, k) => `<line x1="${20 + k * 21}" y1="${(k * 17) % 40}" x2="${17 + k * 21}" y2="${(k * 17) % 40 + 10}" stroke="#1e88e5" stroke-width="2"/>`).join('')}</g>` : ''}
      ${i === 2 ? `<g transform="translate(250 70)"><path d="M-20 0 L-16 50 H16 L20 0Z" fill="#fff" stroke="#2a1a12" stroke-width="2"/><rect x="-16" y="20" width="32" height="30" fill="#4fc3f7" class="lo-fill"/></g>${loTx('🥄', 292, 60, 26, 'lo-bob')}` : ''}
      ${i === 4 ? loTx('📝', 270, 56, 34, 'lo-pulse') : ''}`, i === 1 || i === 3 ? '#9fb3c8' : '#bfe8ff'); },
  herder: i => { const cell = 24, grid = Array.from({ length: 35 }, (_, k) => `<rect x="${12 + (k % 7) * cell}" y="${12 + Math.floor(k / 7) * cell}" width="${cell}" height="${cell}" fill="none" stroke="#fff" stroke-width="1.5"/>`).join('');
    const cards = (i === 3 ? ['🔁', '➡️'] : ['➡️', '➡️', '⬆️']).map((a, k) => loTx(a, 220 + k * 32, 70, 26, i ? '' : 'lo-drop lo-d' + k)).join('');
    return loSvg(`<rect x="8" y="8" width="176" height="128" rx="6" fill="#7cb342"/>${grid}${loIm('lab-boma', 158, 56, 34, 22)}
      ${i === 2 ? `${loIm('lab-tree', 84, 58, 30, 26)}${loTx('❌', 98, 86, 20, 'lo-blink')}` : ''}
      <g transform="translate(12 60)"><g class="${i === 1 || i === 3 ? 'lo-walk' : i === 2 ? 'lo-bump' : ''}">${loIm('cow-brown', 0, 0, 24, 22)}</g></g>${cards}
      ${i === 4 ? `<g class="lo-swapa">${loIm('av-girl', 216, 88, 36, 36)}</g><g class="lo-swapb">${loIm('av-boy', 268, 88, 36, 36)}</g>` : ''}`, '#bfe8ff', '#8d6e63'); },
};

// ---------- What each lab records offline: a picture input for every column in lab.cols ----------
// num: big +/- stepper (unit words spoken in full); pick: picture chips; yn: thumbs; load: bottle tops at a mark.
const loPick = (o, ic) => Object.values(o).map((x, j) => [x.t, ic[j]]);
const loSw = o => Object.values(o).map(x => `<i class="lo-sw" style="background:${x.col}"></i>`); // the same colours as the online sim
const LO = {
  ramp: { timer: 'go', mats: [loImg('stick'), loImg('lab-stone'), loImg('lab-car'), loImg('stick')], key: 'cm', val: r => parseFloat(r.cm) || 0,
    f: { stones: { t: 'num', ask: 'How many stones under the ramp?', min: 1, max: 4, v: 1, one: 'stone', many: 'stones', pic: loImg('lab-stone') },
      ground: { t: 'pick', ask: 'Which ground?', o: loPick(SURF, loSw(SURF)) },
      cm: { t: 'num', ask: 'How far did the car roll? Use the measuring stick.', min: 0, max: 500, step: 10, v: 0, one: 'centimetres', many: 'centimetres', u: 'cm', help: 'stick' } },
    res: r => ['It rolled', r.cm, 'centimetres along the ground.', ...(r.cm >= 300 ? ['It passed the boma gate!'] : [])] },
  // shortcut: online rows give kilograms and offline rows give a feeling; both become 1 easy, 2 medium, 3 hard for the bars.
  pulley: { mats: ['🪵', '🧵', '🪢', loImg('lab-jerry'), '💪'], key: 'pull', val: r => ({ Easy: 1, Medium: 2, Hard: 3 })[r.pull] || (parseFloat(r.pull) <= 6 ? 1 : parseFloat(r.pull) <= 12 ? 2 : 3),
    f: { way: { t: 'pick', ask: 'How did you pull?', o: loPick(PULL, ['✋', '🛞', '🛞🛞']) },
      litres: { t: 'num', ask: 'How much water?', min: 1, max: 20, v: 1, one: 'litre', many: 'litres', pic: '💧' },
      pull: { t: 'pick', ask: 'How hard was the pull?', o: [['Easy', '🙂'], ['Medium', '😐'], ['Hard', '😣']] },
      rope: { t: 'num', ask: 'How much rope did you pull? Use the measuring stick.', min: 0, max: 300, step: 10, v: 0, one: 'centimetres', many: 'centimetres', u: 'cm', help: 'stick', fmt: v => v + ' cm' },
      lifted: { t: 'yn', ask: 'Did it lift?' } },
    res: r => r.lifted === 'Yes' ? ['Lifted! You pulled', parseFloat(r.rope), 'centimetres of rope.'] : ['Too heavy! Try another way to pull.'] },
  seesaw: { mats: [loImg('stick'), '🔴', '🪵'], val: r => [loTurn(r.left), loTurn(r.right)],
    f: { left: { t: 'load', ask: 'What is on the left side?' }, right: { t: 'load', ask: 'What is on the right side?' }, balanced: { t: 'yn', ask: 'Is it balanced?' } },
    res: r => [r.balanced === 'Yes' ? 'Balanced! Well done.' : 'Not balanced yet. Move someone nearer or further from the middle.'] },
  bridge: { mats: [loImg('lab-stone'), '🌾', '🪢', loImg('cow-brown'), '🏷️'], key: 'cows', val: r => +r.cows || 0,
    f: { shape: { t: 'pick', ask: 'Which shape?', o: loPick(BDES, ['▬', '⌒', '🔺']) },
      material: { t: 'pick', ask: 'Which material?', o: [['Reeds', '🌾'], ['Sticks', '🪵'], ['Card strips', '📦']] },
      cost: { t: 'num', ask: 'How much did it cost?', min: 0, max: 200, step: 10, v: 40, one: 'shillings', many: 'shillings', u: 'sh', pic: '🪙', fmt: v => v + ' sh' },
      cows: { t: 'num', ask: 'How many cows did it hold?', min: 0, max: 20, v: 0, one: 'cow', many: 'cows', pic: loImg('cow-brown') } },
    res: r => ['The bridge held', r.cows, r.cows == 1 ? 'cow.' : 'cows.', ...(parseFloat(r.cost) > BUDGET ? ['Over budget! Choose a cheaper material or shape.'] : [])] },
  // shortcut: online rows are in millilitres and offline rows in spoonfuls; one big spoon is about 15 ml, so the bars line up.
  roof: { timer: 'watch', mats: [loImg('pic-cup'), '🌾', '🌧️', '🥄'], key: 'water', val: r => /ml/.test(r.water) ? Math.round(parseFloat(r.water) / 15) : parseFloat(r.water) || 0,
    f: { roof: { t: 'pick', ask: 'Which roof?', o: loPick(ROOF, loSw(ROOF)) }, slope: { t: 'pick', ask: 'Which slope?', o: loPick(SLOPE, ['▬', '◢', '▲']) },
      water: { t: 'num', ask: 'How much water got inside? Count the spoonfuls.', min: 0, max: 40, v: 0, one: 'spoonful', many: 'spoonfuls', pic: '🥄', help: 'spoon', fmt: v => v + (v === 1 ? ' spoonful' : ' spoonfuls') } },
    res: r => { const n = parseFloat(r.water); return n ? [n <= 2 ? 'Dry! Only' : 'Drip, drip!', n, n === 1 ? 'spoonful of water got inside the enkaji.' : 'spoonfuls of water got inside the enkaji.'] : ['Dry! No water got inside the enkaji.']; } },
  herder: { timer: 'watch', mats: [loImg('lab-board'), '⬆️', '🔁', loImg('cow-brown')], key: 'blocks', val: r => +r.blocks || 0,
    f: { level: { t: 'pick', ask: 'Which level?', o: [[1, '1️⃣'], [2, '2️⃣'], [3, '3️⃣']] },
      blocks: { t: 'num', ask: 'How many cards did you use?', min: 1, max: 20, v: 1, one: 'block', many: 'blocks', pic: '⬆️' },
      steps: { t: 'num', ask: 'How many steps did the calf walk?', min: 0, max: 30, v: 0, one: 'step', many: 'steps' },
      bugs: { t: 'num', ask: 'How many bugs did you fix?', min: 0, max: 10, v: 0, one: 'bug', many: 'bugs', pic: '🐞' } },
    res: r => ['Home!', r.blocks, 'blocks moved the calf', r.steps, 'steps.'] },
};
// Turning force of one side of the see-saw: "2 tops at 3" offline, "Naserian at 2 + Stone at 1" online.
const loTurn = s => String(s || '').split(' + ').reduce((a, p) => { const m = p.match(/^(\d+) .* at (\d+)$/) || p.match(/^(.+) at (\d+)$/);
  return m ? a + (+m[1] || (Object.values(LOADS).find(L => L.t === m[1]) || { kg: 1 }).kg) * m[2] : a; }, 0);

// Printing opens "Show the full list" so the paper copy has the materials and steps.
addEventListener('beforeprint', () => document.querySelectorAll('.lo-full').forEach(d => { d.dataset.was = d.open; d.open = true; }));
addEventListener('afterprint', () => document.querySelectorAll('.lo-full').forEach(d => { d.open = d.dataset.was === 'true'; }));

function LAB_OFFLINE_MOUNT(el, lab, api) {
  const C = LO[lab.id]; if (!el || !C) return;
  const st = { stage: 0, got: new Set(), rot: 0, step: 0, v: {}, saved: '' };
  lab.cols.forEach(([k]) => { const f = C.f[k]; st.v[k] = f.t === 'num' ? f.v : f.t === 'load' ? { n: 1, at: 1 } : null; });
  const say = (...p) => api.say(p.join(' '));
  const unit = (f, n) => n === 1 ? f.one : f.many;
  const mine = () => (typeof S !== 'undefined' && S.labs && S.labs[lab.id]) || { rows: [], pred: null }; // the same state the results table uses
  const rows = () => mine().rows, pred = () => mine().pred;
  const sayBtn = k => `<button class="lo-ask" data-act="say:${k}" aria-label="Listen"><span aria-hidden="true">🔊</span></button>`;
  const prompt = k => `<p class="lo-say">${sayBtn(k)}<span>${LO_SAY[k]}</span></p>`;
  const nextBtn = (n, t) => `<div class="lo-nav"><button class="btn lo-go" data-act="stage:${n}">${t} →</button></div>`;
  const value = k => { const f = C.f[k], v = st.v[k]; return f.t === 'load' ? (v.n ? `${v.n} tops at ${v.at}` : 'nothing') : f.fmt ? f.fmt(v) : v; };

  const field = (k, title) => { const f = C.f[k], v = st.v[k];
    const chips = (o, on) => `<div class="lo-chips">${o.map(([val, ic], j) => `<button class="lo-chip" data-act="${k}:pick:${j}" aria-pressed="${on(val)}"><span class="lo-cic" aria-hidden="true">${ic}</span>${val}</button>`).join('')}</div>`;
    const stepper = (n, u, op = 'num', plus = '+') => `<div class="lo-num"><button data-act="${k}:${op}:-1" aria-label="Less">−</button><span class="lo-val"><output>${n}</output><span class="lo-u">${u}</span></span><button class="${plus === '+' ? '' : 'lo-spoon'}" data-act="${k}:${op}:1" aria-label="More">${plus}</button></div>`;
    let body;
    if (f.t === 'pick') body = chips(f.o, val => v === val);
    else if (f.t === 'yn') body = chips([['Yes', '👍'], ['No', '👎']], val => v === val);
    else if (f.t === 'load') body = `${stepper(v.n, 'bottle tops', 'tops')}<div class="lo-pics" aria-hidden="true">${'<i class="lo-cap"></i>'.repeat(v.n)}</div>
      <div class="lo-chips lo-marks"><span class="lo-u">Mark</span>${[1, 2, 3, 4].map(m => `<button class="lo-chip" data-act="${k}:at:${m}" aria-pressed="${v.at === m}" aria-label="Mark ${m}">${m}</button>`).join('')}</div>`;
    else { const u = f.u || unit(f, v);
      body = stepper(v, u, 'num', f.help === 'spoon' ? '🥄 +1' : '+');
      if (f.pic && v && v <= 20) body += `<div class="lo-pics" aria-hidden="true">${`<span>${f.pic}</span>`.repeat(v)}</div>`;
      if (f.help === 'stick') { const part = v % 100;
        body += `<div class="lo-stick" role="group" aria-label="Measuring stick, tap the 10 centimetre marks"><span class="lo-sn">🪵 × ${Math.floor(v / 100)}</span>${Array.from({ length: 10 }, (_, j) => `<button data-act="${k}:mark:${j + 1}" aria-pressed="${(j + 1) * 10 <= part}" aria-label="${(j + 1) * 10} cm"><b>${(j + 1) * 10}</b></button>`).join('')}</div>
          <button class="btn lo-alt" data-act="${k}:num:10">🪵 + one whole stick (100 cm)</button>`; } }
    return `<div class="lo-f"><button class="lo-ask lo-q" data-act="ask:${k}"><span aria-hidden="true">🔊</span> ${title}</button>${body}</div>`;
  };

  const shownVals = () => { const all = rows(), shown = all.slice(-6); return { all, shown, off: all.length - shown.length, vals: shown.map(C.val) }; };
  const STAGES = [
    () => `${prompt('gather')}<p class="lo-safe"><span aria-hidden="true">🧑🏾‍🏫 🚫👄</span>${LO_SAY.safe}</p><div class="lo-mats">${lab.local.map((t, i) => `<button class="lo-mat" data-act="mat:${i}" aria-pressed="${st.got.has(i)}"><span class="lo-pic" aria-hidden="true">${C.mats[i] || '📦'}</span><span class="lo-t">${t}</span><span class="lo-tick" aria-hidden="true">✓</span></button>`).join('')}</div>
      <p class="lo-kit small">🧱 In a LEGO kit: ${lab.kit.join(', ')}</p>${nextBtn(1, '🤝 Team jobs')}`,
    () => `${prompt('jobs')}<div class="lo-roles">${LO_ROLES.map(([ic, name], r) => { const [c, av, sh] = LO_KIDS[(r + st.rot) % 4];
      return `<button class="lo-role" data-act="role:${r}"><span class="lo-ric" aria-hidden="true">${ic}</span><b>${name}</b><span class="lo-kid" style="--kc:${c}">${loImg(av)}<i>${sh}</i></span></button>`; }).join('')}</div>
      <div class="lo-nav"><button class="btn lo-alt" data-act="swap">🔄 Swap jobs</button><button class="btn lo-go" data-act="stage:2">🔨 Build →</button></div>`,
    () => { const i = st.step, n = lab.build.length;
      return `<div class="lo-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}" aria-label="Step">${lab.build.map((_, j) => `<i style="${j <= i ? `background:${BRICKS[j % 6].hex}` : ''}"></i>`).join('')}</div>
        <div class="lo-stepcard"><div class="lo-art">${LO_ART[lab.id](i)}</div><div class="lo-stxt"><span class="lo-n">${i + 1}</span><p>${lab.build[i]}</p>${sayBtn('step')}</div></div>
        <div class="lo-nav"><button class="btn lo-alt" data-act="step:-1" ${i ? '' : 'disabled'}>← Back</button><button class="btn lo-go" data-act="step:1">${i < n - 1 ? 'Next →' : '🎯 Test it →'}</button></div>`; },
    () => `${prompt('test')}${C.timer ? `<div class="lo-timer"><button class="btn lo-go" data-act="timer">⏱️ 3, 2, 1, Go!</button><output class="lo-clock">${C.timer === 'watch' ? '0 s' : ''}</output></div>` : ''}
      ${lab.cols.map(([k, t]) => field(k, t)).join('')}
      <div class="lo-nav"><button class="btn big lo-go" data-act="save">✅ Save my result</button></div>
      ${st.saved ? `<div class="lo-win" role="status"><span class="lo-burst" aria-hidden="true">⭐</span><p>${esc(st.saved)}</p>${rows().length >= 2 ? '<button class="btn lo-go" data-act="stage:4">📊 Compare</button>' : ''}</div>` : ''}`,
    () => { const { all, shown, off, vals } = shownVals(); if (all.length < 2) return `${prompt('need2')}${nextBtn(3, '🎯 Test')}`;
      const pairs = Array.isArray(vals[0]), max = Math.max(1, ...vals.flat()), p = pred();
      const lbl = r => lab.cols.filter(([k]) => k !== C.key && C.f[k].t !== 'load').map(([k]) => { const o = (C.f[k].o || []).find(([val]) => val == r[k]); return o ? o[1] : esc(r[k] ?? ''); }).join(' ');
      return `${prompt('compare')}<div class="lo-chart" role="img" aria-label="Bar chart of the last ${shown.length} results">${shown.map((r, i) => `<div class="lo-bar"><div class="lo-cols">${[].concat(vals[i]).map((x, j) => `<i style="height:${Math.max(3, x / max * 100)}%;background:${pairs ? (j ? '#1565C0' : '#c62828') : 'var(--lc)'}"><b>${pairs ? x : esc(r[C.key])}</b></i>`).join('')}</div><span class="lo-tn">${off + i + 1}</span><small>${pairs ? '⬅️ ➡️' : lbl(r)}</small></div>`).join('')}</div>
        <p class="lo-pred">${p != null ? `${LO_SAY.said} <b>${lab.predict[p]}</b> ${LO_SAY.right}` : LO_SAY.nopred}</p><div class="lo-nav"><button class="btn lo-alt" data-act="pred">↑ My prediction</button><button class="btn lo-go" data-act="stage:3">🎯 Test again →</button></div>`; },
  ];
  const TABS = [['🧺', 'Gather'], ['🤝', 'Jobs'], ['🔨', 'Build'], ['🎯', 'Test'], ['📊', 'Compare']];
  const full = `<div class="grid g2"><div class="lab-kit"><h3>In a LEGO Education kit</h3><ul>${lab.kit.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="lab-kit local"><h3>With what you have (same job)</h3><ul>${lab.local.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
    <h3>Build and test</h3><ol class="steps">${lab.build.map(s => `<li style="--sc:${lab.c}"><span>${s}</span>${listenBtn(s)}</li>`).join('')}</ol>
    <p class="small mute">Work in groups of four: a builder, a tester, a measurer and a recorder. Swap jobs each test.</p>`;
  // data-vg-skip: every tap here already speaks, so the voice guide's tap-to-hear-first must not swallow the first tap.
  el.innerHTML = `<div class="lo no-print" data-vg-skip style="--lc:${lab.c}"><nav class="lo-tabs" aria-label="Offline lab stages">${TABS.map(([ic, t], i) => `<button data-act="stage:${i}"><span aria-hidden="true">${ic}</span>${t}</button>`).join('')}</nav><div class="lo-body"></div></div>
    <details class="lo-full"><summary>📋 Show the full list</summary>${full}</details>`;
  const body = lab$(el, '.lo-body');
  const draw = () => {
    const f = document.activeElement, a = f && el.contains(f) && f.dataset.act; // keep keyboard focus across redraws
    body.innerHTML = STAGES[st.stage]();
    el.querySelectorAll('.lo-tabs button').forEach((b, i) => b.setAttribute('aria-current', i === st.stage ? 'step' : 'false'));
    if (a) { const b = el.querySelector(`[data-act="${a}"]`); (b && !b.disabled ? b : body.querySelector('[data-act]'))?.focus({ preventScroll: true }); }
  };
  const compareLine = () => { const { all, off, vals } = shownVals(), p = pred(); if (all.length < 2) return [LO_SAY.need2];
    const top = Array.isArray(vals[0]) ? [LO_SAY.pairs] : [LO_SAY.tallest, off + vals.indexOf(Math.max(...vals)) + 1];
    return [LO_SAY.compare, ...top, ...(p != null ? [LO_SAY.said, lab.predict[p], LO_SAY.right] : [LO_SAY.nopred])]; };
  const speakStage = () => st.stage === 2 ? say(lab.build[st.step]) : st.stage === 4 ? say(...compareLine()) : st.stage ? say(LO_SAY[['', 'jobs', '', 'test'][st.stage]]) : say(LO_SAY.gather, LO_SAY.safe);
  const go = n => { stopTimer(); st.stage = n; draw(); speakStage(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  // 3, 2, 1, Go! and, for timed labs, a stopwatch in whole seconds.
  let tick = 0, t0 = 0;
  const stopTimer = () => { clearInterval(tick); tick = 0; t0 = 0; };
  const timer = btn => {
    const out = lab$(body, '.lo-clock'), reset = () => { btn.textContent = '⏱️ 3, 2, 1, Go!'; };
    if (t0) { const s = Math.round((performance.now() - t0) / 1000); stopTimer(); reset(); out.textContent = s + ' s'; return say(s, s === 1 ? LO_SAY.second : LO_SAY.seconds); }
    if (tick) return;
    let k = 3; btn.textContent = '…';
    const count = () => {
      if (!el.isConnected) return stopTimer();
      if (k > 0) { out.textContent = k; out.classList.remove('lo-pop'); void out.offsetWidth; out.classList.add('lo-pop'); SND.play('tap'); return say(k--); }
      stopTimer(); out.textContent = LO_SAY.go; SND.play('whoosh'); say(LO_SAY.go);
      if (C.timer !== 'watch') return reset();
      t0 = performance.now(); btn.textContent = '⏹️ Stop';
      tick = setInterval(() => { if (!el.isConnected) return stopTimer(); out.textContent = Math.floor((performance.now() - t0) / 1000) + ' s'; }, 250);
    };
    count(); tick = setInterval(count, 1000);
  };

  const ACT = {
    stage: n => go(+n),
    say: k => k === 'step' ? say(lab.build[st.step]) : say(LO_SAY[k]),
    mat: i => { i = +i; st.got.has(i) ? st.got.delete(i) : st.got.add(i); const all = st.got.size === lab.local.length; SND.play(all ? 'yes' : 'tap'); draw();
      say(...(st.got.has(i) ? [lab.local[i]] : []), ...(all ? [LO_SAY.gotAll] : [])); },
    role: r => { SND.play('tap'); say(LO_ROLES[r][2]); },
    swap: () => { st.rot = (st.rot + 3) % 4; SND.play('whoosh'); draw(); body.querySelectorAll('.lo-kid').forEach(k => k.classList.add('lo-pop')); say(LO_SAY.swap); },
    step: d => { const n = st.step + +d; if (n >= lab.build.length) return go(3); st.step = clampN(n, 0, lab.build.length - 1); SND.play('brick'); draw(); say(lab.build[st.step]); },
    timer: (_, b) => timer(b),
    ask: k => say(C.f[k].ask),
    pred: () => document.getElementById('lab-engage')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    save: () => {
      if (lab.cols.some(([k]) => st.v[k] == null)) { SND.play('no'); return say(LO_SAY.missing); }
      const row = Object.fromEntries(lab.cols.map(([k]) => [k, value(k)])), line = C.res(row);
      api.record(row); st.saved = line.join(' '); st.rot = (st.rot + 3) % 4; // everyone takes the next job for the next test
      SND.play('yes'); draw(); say(...line, LO_SAY.again);
    },
  };
  // Field taps arrive as "<column>:<op>:<number>".
  const FIELD = (k, op, a) => { const f = C.f[k], v = st.v[k]; st.saved = ''; SND.play('tap');
    if (op === 'pick') { const val = (f.o || [['Yes'], ['No']])[a][0]; st.v[k] = val; draw(); return say(f.t === 'yn' ? LO_SAY[val === 'Yes' ? 'yes' : 'no'] : k === 'level' ? `${LO_SAY.level} ${val}` : val); }
    if (op === 'tops') { v.n = clampN(v.n + a, 0, 6); draw(); return say(v.n, v.n === 1 ? 'bottle top' : 'bottle tops'); }
    if (op === 'at') { v.at = a; draw(); return say(LO_SAY.mark, a); }
    st.v[k] = clampN(op === 'mark' ? Math.floor(v / 100) * 100 + a * 10 : v + a * (f.step || 1), f.min, f.max); draw();
    say(st.v[k], ...(f.help === 'spoon' ? [] : [unit(f, st.v[k])]));
  };
  el.onclick = e => { const b = e.target.closest('[data-act]'); if (!b || !el.contains(b) || b.disabled) return; hush();
    const [k, op, a] = b.dataset.act.split(':');
    if (C.f[k]) FIELD(k, op, +a); else if (ACT[k]) ACT[k](op, b); };
  draw();
  // Opening the Offline tab speaks the current stage, so a mother who cannot read hears what to do first.
  const tab = document.querySelector('[data-mode="offline"]'); if (tab) tab.addEventListener('click', speakStage);
}

// Every new line this file speaks, for Sanau to record. Lab text already in labs.js (build steps, local items,
// predictions) and lines already in the recording script (numbers, "Yes!") are left out.
const LAB_OFFLINE_LINES = (() => {
  const w = t => VOICE_WORDS(t).join(' '), have = new Set(typeof VOICE_SCRIPT2 !== 'undefined' ? VOICE_SCRIPT2.flatMap(p => p.lines).map(w) : []); // matched on words, as composeKeys does
  const out = new Map(), add = (text, where) => { if (text && !have.has(w(text)) && !out.has(w(text))) out.set(w(text), { text, who: 'sanau', where }); };
  Object.entries(LO_SAY).forEach(([k, t]) => add(t, 'Offline lab: ' + k));
  add('bottle top', 'Offline lab seesaw: unit word'); add('bottle tops', 'Offline lab seesaw: unit word');
  LO_ROLES.forEach(([, , t]) => add(t, 'Offline lab: team jobs'));
  for (const [id, C] of Object.entries(LO)) for (const f of Object.values(C.f)) {
    add(f.ask, `Offline lab ${id}: question`); add(f.one, `Offline lab ${id}: unit word`); add(f.many, `Offline lab ${id}: unit word`);
    (f.o || []).forEach(([val]) => typeof val === 'string' && add(val, `Offline lab ${id}: picture choice`));
    if (f.t === 'yn') ['Yes!', 'No.'].forEach(t => add(t, `Offline lab ${id}: thumbs`));
  }
  // Result pieces: run each lab's result line on sample rows, so the list matches what is really said.
  const R = { ramp: [{ cm: 120 }, { cm: 320 }], pulley: [{ lifted: 'Yes', rope: '40 cm' }, { lifted: 'No' }], seesaw: [{ balanced: 'Yes' }, { balanced: 'No' }],
    bridge: [{ cows: 1, cost: '40 sh' }, { cows: 3, cost: '120 sh' }], roof: [{ water: '0 spoonfuls' }, { water: '1 spoonful' }, { water: '2 spoonfuls' }, { water: '5 spoonfuls' }], herder: [{ blocks: 3, steps: 4 }] };
  for (const [id, rs] of Object.entries(R)) rs.forEach(r => LO[id].res(r).forEach(p => typeof p === 'string' && add(p, `Offline lab ${id}: result`)));
  return [...out.values()];
})();

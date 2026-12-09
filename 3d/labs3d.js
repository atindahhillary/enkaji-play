// Hands-on Labs in 3D: each lab is a small live Maasai Mara world built from the same 3D cast as the
// stories and games. The physics and the results table are the same as the 2D labs (labs.js), so the
// learning output is identical. Loaded only on lab pages; phones without WebGL fall back to 2D.
import { THREE, SG, LITE, person, rest, wave, dance, point, hold, cow, hut, acacia, boma, brick, BRICK_COLS, ball, matte, gloss, stone } from './cast3d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const box = (w, h, d, mat, x, y, z) => mesh(SG(THREE.BoxGeometry, w, h, d), mat, x, y, z);
const cyl = (r1, r2, h, mat, x, y, z, seg = 24) => mesh(SG(THREE.CylinderGeometry, r1, r2, h, seg), mat, x, y, z);
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
// A thin rope between two points (a stretched cylinder).
function ropeSeg(mat) { const m = mesh(SG(THREE.CylinderGeometry, .025, .025, 1, 8), mat); m.castShadow = false; m.set = (a, b) => { const d = b.clone().sub(a), len = Math.max(.001, d.length()); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }; return m; }
// Flat number / word labels that always face the camera.
function label(text, { size = 64, color = '#2a1a12', bg = 'rgba(255,255,255,.9)', scale = .5 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `900 ${size}px Inter, system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + size * .6; c.width = w; c.height = size * 1.4;
  g.font = `900 ${size}px Inter, system-ui, sans-serif`; g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, c.width, c.height, size * .3); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(scale * w / c.height, scale, 1); s.renderOrder = 10; return s;
}

// ---------- The stage: a Mara world, a camera you can turn, a clock, confetti ----------
function stage(el, { cam = [0, 3, 8], look = [0, .8, 0], spin = .7 } = {}) {
  const canvas = document.createElement('canvas'); canvas.className = 'lab3d-canvas'; el.appendChild(canvas);
  const low = (navigator.hardwareConcurrency || 4) <= 4 || Math.min(screen.width, screen.height) < 500;
  LITE.on = low;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.5)); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; // soft shadows cost a lot on small phones
  const scene = new THREE.Scene();
  const skyC = document.createElement('canvas'); skyC.width = 2; skyC.height = 128; const sg = skyC.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#2fa8f5'); gr.addColorStop(.62, '#bfe8ff'); gr.addColorStop(1, '#e6f6ff'); sg.fillStyle = gr; sg.fillRect(0, 0, 2, 128);
  const sky = new THREE.CanvasTexture(skyC); sky.colorSpace = THREE.SRGBColorSpace; scene.background = sky; scene.fog = new THREE.Fog('#bfe8ff', 22, 60);
  const hemi = new THREE.HemisphereLight('#ffffff', '#b9c98a', 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff6ea', 1.9); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 40 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; scene.add(sun);
  const ground = mesh(SG(THREE.PlaneGeometry, 120, 120), matte('#86cc52', 1)); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; scene.add(ground);
  for (const [x, z, s] of [[-18, -26, 7], [-4, -30, 9], [12, -27, 7.5], [26, -32, 9]]) { const h = ball(1, matte(x % 2 ? '#5fb43c' : '#8fd05a', 1), x, 0, z, s * 1.6, s * .55, s); h.castShadow = false; scene.add(h); }
  for (const [x, z, s] of [[-9, -9, 1.4], [10, -11, 1.6], [-14, -16, 1.2]]) { const t = acacia(); t.position.set(x, 0, z); t.scale.setScalar(s); scene.add(t); }
  { const h = hut(); h.position.set(7, 0, -13); h.scale.setScalar(1.3); scene.add(h); }
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, .1, 200);
  const target = V3(...look), home = V3(...cam), off = home.clone().sub(target);
  let yaw = 0, yawGoal = 0, drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: yawGoal, moved: false }; });
  addEventListener('pointerup', () => { setTimeout(() => drag = null, 0); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; yawGoal = Math.max(-spin, Math.min(spin, drag.yaw - dx / 220)); });
  const ticks = new Set(); let follow = null, alive = true, last = performance.now();
  const S = {
    THREE, scene, camera, renderer, canvas, target, low, rigs: [],
    tick: fn => { ticks.add(fn); return () => ticks.delete(fn); },
    follow: v => { follow = v; },
    wasDrag: () => drag && drag.moved,
    // Runs fn(k) for k from 0 to 1 over ms milliseconds, then resolves.
    tween: (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); fn(k); if (k >= 1) { ticks.delete(f); res(); } }; ticks.add(f); }),
    // Six-colour brick confetti bursting from a point.
    confetti(at) {
      const bits = Array.from({ length: low ? 18 : 30 }, (_, i) => { const b = box(.12, .08, .12, gloss(BRICK_COLS[i % 6]), at.x, at.y, at.z); b.castShadow = false; b.v = V3((Math.random() - .5) * 4, 3 + Math.random() * 3, (Math.random() - .5) * 4); scene.add(b); return b; });
      S.tween(1800, () => { for (const b of bits) { b.v.y -= .16; b.position.addScaledVector(b.v, .016); b.rotation.x += .2; b.rotation.y += .15; } }).then(() => bits.forEach(b => scene.remove(b)));
    },
    // A character cheers: the win dance for a couple of seconds.
    cheer(rig) { const r0 = rig.root.rotation.y; return S.tween(2600, k => dance(rig, k * 2.6 * 1.6, 8)).then(() => { rest(rig); rig.root.rotation.y = r0; }); },
  };
  // Sized from the ResizeObserver's own measurement: reading el.clientWidth here forced a full page layout (~1.5 s slow phone).
  const fit = w => { w = Math.round(w) || 640; const h = Math.round(w * 9 / 16); renderer.setSize(w, h, false); canvas.style.width = '100%'; canvas.style.height = 'auto'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(es => fit(es[0].contentRect.width)); ro.observe(el);
  // Compile the shaders off the main thread (KHR_parallel_shader_compile) once the lab has built its scene,
  // then start drawing. Before, the first frame compiled them all at once and froze the page for a second or more.
  let odd = false;
  const loop = now => {
    if (!el.isConnected) { alive = false; renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); return; }
    if (low && (odd = !odd)) return; // small phones draw at 30 fps: smoother taps, less heat and battery
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (const f of [...ticks]) f(now, dt);
    // Talking heads (talk-anim.js sets window.enkajiTalk): the voiced character's head stretches with the clip.
    const T = window.enkajiTalk; for (const r of S.rigs) { const k = T && T.on && T.who === r.voice ? T.amp : 0; r.head.scale.set(1 + .03 * k, 1 + .07 * k, 1); }
    if (follow) target.lerp(follow, .08);
    yaw += (yawGoal - yaw) * .12; const o = off.clone().applyAxisAngle(V3(0, 1, 0), yaw + Math.sin(now / 4000) * .03);
    camera.position.copy(target).add(o); camera.lookAt(target); renderer.render(scene, camera);
  };
  Promise.resolve().then(() => renderer.compileAsync ? renderer.compileAsync(scene, camera) : null).catch(() => {}).then(() => { last = performance.now(); renderer.setAnimationLoop(loop); });
  return S;
}
// The control panel under the 3D view (same controls as the 2D lab).
const panel = (el, html) => { const p = document.createElement('div'); p.className = 'lab-ctl'; p.innerHTML = html; el.appendChild(p); return p; };
const pick = (p, attr, fn) => p.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => { if (fn(b.getAttribute(attr), b) !== false) p.querySelectorAll(`[${attr}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const C = { girl: { kind: 'girl', wrap: '#1E88E5', collar: ['#FDD835', '#ffffff', '#E53935'] }, boy: { kind: 'boy', wrap: '#E53935', collar: ['#1E88E5', '#ffffff'], skin: '#6e381f' }, mama: { kind: 'woman', wrap: '#c62828', collar: ['#E53935', '#ffffff', '#1E88E5', '#FDD835'], skin: '#7f4428' } };
function cast(S, who, x, z, ry = 0, s = 1) { const r = person(C[who]); rest(r); r.root.position.set(x, 0, z); r.root.rotation.y = ry; r.root.scale.setScalar(s); S.scene.add(r.root); r.voice = { girl: 'child', mama: 'sanau' }[who]; S.rigs.push(r); return r; }
function jerrycan(s = 1) {
  const g = new THREE.Group(), y = gloss('#f2c418');
  g.add(box(.42, .52, .26, y, 0, .26, 0)); g.add(cyl(.05, .05, .09, matte('#333', .5), .12, .56, 0));
  const h = mesh(SG(THREE.TorusGeometry, .1, .025, 8, 20, Math.PI), y, -.06, .52, 0); g.add(h); g.scale.setScalar(s); return g;
}

// ---------- 1. Ramp to the Boma ----------
function ramp3d(el, api) {
  const S = stage(el, { cam: [1.5, 3.2, 8.5], look: [1.5, .5, 0] }), U = .02; // 1 unit = 50 cm
  let stones = 1, surf = 'dust', busy = false;
  const ramp = new THREE.Group(); S.scene.add(ramp);
  const ground = box(11.5, .03, 1.1, matte(SURF[surf].col, 1), 5.75, .015, 0); S.scene.add(ground);
  // A measuring tape with centimetre marks every 50 cm.
  const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 128; const tg = tc.getContext('2d');
  tg.fillStyle = '#ffd54f'; tg.fillRect(0, 0, 2048, 128); tg.fillStyle = '#2a1a12'; tg.font = '900 44px Inter, sans-serif'; tg.textAlign = 'center';
  for (let cm = 0; cm <= 500; cm += 10) { const x = cm / 500 * 2000 + 20; tg.fillRect(x - 2, 0, 4, cm % 50 ? 30 : 60); if (cm % 50 === 0) tg.fillText(cm, x, 110); }
  const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
  const tape = mesh(SG(THREE.PlaneGeometry, 10.24, .5), new THREE.MeshStandardMaterial({ map: tt, roughness: .8 }), 5.1, .035, .75); tape.rotation.x = -Math.PI / 2; S.scene.add(tape);
  // The boma gate at 300 cm: the goal.
  const gate = new THREE.Group(); gate.position.set(6, 0, 0); S.scene.add(gate);
  for (const z of [-.7, .7]) gate.add(cyl(.06, .07, 1.3, matte('#6d4c41'), 0, .65, z));
  gate.add(box(.08, .08, 1.5, matte('#6d4c41'), 0, 1.3, 0)); const flag = label('BOMA 300 cm', { scale: .35 }); flag.position.set(0, 1.65, 0); gate.add(flag);
  { const b = boma(1.6, Math.PI * 1.3, Math.PI * .85); b.position.set(7.6, 0, -.2); S.scene.add(b); const k = cow('#a0612c', '#f4efe6'); k.position.set(7.8, 0, -.6); k.scale.setScalar(.55); k.rotation.y = -2.4; S.scene.add(k); }
  const naserian = cast(S, 'girl', -3.2, -1.1, .6, .7), lemayian = cast(S, 'boy', 5.4, -1.7, .2, .7);
  // The bottle-top car: a red matchbox body on four blue bottle-top wheels.
  const car = new THREE.Group(), wheels = [];
  car.add(box(.5, .2, .32, gloss('#E53935'), 0, .2, 0));
  for (const [x, z] of [[-.17, .2], [.17, .2], [-.17, -.2], [.17, -.2]]) { const w = cyl(.1, .1, .06, gloss('#1E88E5'), x, .1, z, 18); w.rotation.x = Math.PI / 2; car.add(w); wheels.push(w); }
  S.scene.add(car);
  const build = () => {
    ramp.clear(); const h = stones * .2;
    for (let i = 0; i < stones; i++) { const s = ball(.34, matte('#8d8d8d', .9), -3, .1 + i * .2, 0, 1.2, .3, .9); ramp.add(s); }
    const len = Math.hypot(3, h), plank = box(len, .07, .9, matte('#8d5a34', .8), -1.5, h / 2 + .04, 0); plank.rotation.z = -Math.atan2(h, 3); ramp.add(plank);
    ground.material = matte(SURF[surf].col, 1);
    car.position.set(-2.8, h + .05, 0); car.rotation.z = -Math.atan2(h, 3); S.follow(null); S.target.set(1.5, .5, 0);
    p.querySelector('[data-out]').textContent = `Ramp: ${stones} stone${stones > 1 ? 's' : ''} high (${stones * 8} cm). Ground: ${SURF[surf].t}.`;
  };
  const p = panel(el, `<div class="row"><b>Stones under the ramp</b><button class="btn alt" data-st="-1" aria-label="Fewer stones">➖</button><button class="btn alt" data-st="1" aria-label="More stones">➕</button></div>
    <div class="row"><b>Ground</b>${Object.entries(SURF).map(([k, s]) => `<button class="chip" data-sf="${k}" aria-pressed="${k === surf}">${s.t}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>▶ Naserian, let it go!</button><span class="small mute" data-out></span></div>`);
  p.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { if (busy) return; stones = Math.max(1, Math.min(4, stones + +b.dataset.st)); SND.play('brick'); build(); });
  pick(p, 'data-sf', k => { if (busy) return false; surf = k; build(); });
  p.querySelector('[data-go]').onclick = async () => {
    if (busy) return; busy = true; build();
    const h = stones * .08, cm = Math.round(Math.max(5, Math.min(520, jitter3((h - .03) / SURF[surf].c * 100))));
    point(naserian); SND.play('whoosh'); S.follow(car.position);
    const top = stones * .2 + .05;
    await S.tween(700, k => { const e = k * k; car.position.set(-2.8 + e * 2.8, top - e * top + .02, 0); wheels.forEach(w => w.rotation.y += .3); });
    car.rotation.z = 0;
    let cheered = false;
    await S.tween(900 + cm * 3, k => { const e = 1 - (1 - k) ** 2, x = e * (cm / 50); car.position.set(x, .02, 0); wheels.forEach(w => w.rotation.y += .25 * (1 - k)); if (!cheered && cm >= 300 && x >= 6) { cheered = true; S.confetti(V3(6, 1.2, 0)); SND.play('cheer'); S.cheer(lemayian); } });
    rest(naserian); busy = false;
    const msg = cm > 500 ? 'It rolled right off the tape, more than 500 cm!' : cm >= 300 ? `It rolled ${cm} cm and passed the boma gate!` : `It rolled ${cm} cm along the ground.`;
    if (cm < 300) wave(lemayian, .2);
    p.querySelector('[data-out]').textContent = msg; api.record({ stones, ground: SURF[surf].t, cm: cm > 500 ? '500+' : cm }); api.say(msg);
  };
  build();
}
const jitter3 = (v, q = .05) => v * (1 + (Math.random() * 2 - 1) * q);

// ---------- 2. Water from the Well ----------
function pulley3d(el, api) {
  const S = stage(el, { cam: [2.2, 3.2, 8], look: [1, 1.6, 0] });
  let set = 'one', litres = 10, busy = false;
  const stoneM = matte('#9e9e9e', .9), wood = matte('#6d4c41', .9), ropeM = matte('#c8a165', .9);
  const well = new THREE.Group(); S.scene.add(well);
  well.add(mesh(SG(THREE.CylinderGeometry, 1, 1.05, .8, 40, 1, true), stoneM, 0, .4, 0));
  well.add(mesh(SG(THREE.CircleGeometry, .98, 40), matte('#1b1410', 1), 0, .3, 0)).rotation; well.children.at(-1).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; well.add(ball(.16, stoneM, Math.cos(a) * 1.02, .82, Math.sin(a) * 1.02, 1.2, .7, 1)); }
  for (const x of [-1.2, 1.2]) well.add(cyl(.08, .1, 3.3, wood, x, 1.65, 0));
  well.add(box(2.7, .14, .14, wood, 0, 3.25, 0));
  const wheel = mesh(SG(THREE.TorusGeometry, .22, .05, 10, 28), wood, 0, 3.0, 0); S.scene.add(wheel);
  const low = mesh(SG(THREE.TorusGeometry, .17, .05, 10, 24), matte('#a1887f', .9)); S.scene.add(low);
  const can = jerrycan(); S.scene.add(can);
  const ropes = [ropeSeg(ropeM), ropeSeg(ropeM), ropeSeg(ropeM)]; ropes.forEach(r => S.scene.add(r));
  const naserian = cast(S, 'girl', 2.8, .3, -1.3, .8);
  const meter = () => p.querySelector('[data-meter]');
  const pose = lift => {
    const P = PULL[set], y = .35 + lift * 2.1, hands = naserian.root.position.clone().add(V3(-.35, 1.05, .1));
    can.scale.setScalar(.7 + litres / 40); can.position.set(0, y, 0);
    wheel.visible = P.n >= 1; low.visible = P.n === 2; ropes[1].visible = P.n >= 1; ropes[2].visible = P.n === 2;
    if (P.n === 0) { naserian.root.position.set(1.15, 0, .3); hold(naserian); ropes[0].set(V3(0, y + .55, 0), V3(.85, 1.7, .3)); }
    else { naserian.root.position.set(2.8, 0, .3); hold(naserian);
      if (P.n === 1) { ropes[0].set(V3(0, y + .55, 0), V3(0, 2.8, 0)); ropes[1].set(V3(.2, 3.0, 0), hands); }
      else { low.position.set(0, y + .75, 0); ropes[0].set(V3(-.17, y + .75, 0), V3(-.2, 3.0, 0)); ropes[2].set(V3(.17, y + .75, 0), V3(.2, 3.25, 0)); ropes[1].set(V3(.2, 3.0, 0), hands); } }
  };
  const p = panel(el, `<div class="row"><b>How to pull</b>${Object.entries(PULL).map(([k, q]) => `<button class="chip" data-ps="${k}" aria-pressed="${k === set}">${q.t}</button>`).join('')}</div>
    <div class="row"><b>Water</b>${[5, 10, 20].map(l => `<button class="chip" data-l="${l}" aria-pressed="${l === litres}">${l} litres</button>`).join('')}</div>
    <div class="row"><b>Pull needed</b><div class="lab-meter"><i data-meter></i></div><b data-mtxt>0 kg</b></div>
    <div class="row"><button class="btn big" data-go>💪 Pull the water up</button><span class="small mute" data-out></span></div>`);
  pick(p, 'data-ps', k => { if (busy) return false; set = k; pose(0); });
  pick(p, 'data-l', k => { if (busy) return false; litres = +k; pose(0); });
  p.querySelector('[data-go]').onclick = async () => {
    if (busy) return; busy = true; pose(0);
    const P = PULL[set], force = +(litres * (1 + .06 * P.n) / P.ma).toFixed(1), rope = 2 * P.ma, ok = force <= P.cap;
    meter().style.width = Math.min(100, force / 22 * 100) + '%'; meter().style.background = ok ? '#43A047' : '#E53935'; p.querySelector('[data-mtxt]').textContent = force + ' kg';
    naserian.hips.rotation.x = .25; naserian.root.rotation.z = 0;
    if (!ok) { await S.tween(1400, k => { can.rotation.z = Math.sin(k * 40) * .08 * (1 - k); naserian.root.rotation.y = -1.3 + Math.sin(k * 30) * .08; });
      await S.tween(500, k => { naserian.hips.position.y = naserian.base - k * .35; }); SND.play('no'); await sleep(700); naserian.hips.position.y = naserian.base; }
    else { SND.play('whoosh'); await S.tween(1300 * P.ma, k => { pose(ease(k)); wheel.rotation.z -= .12; low.rotation.z += .1; naserian.root.position.x += Math.sin(k * 40) * .002; });
      SND.play('clink'); S.confetti(V3(0, 3, 0)); await S.cheer(naserian); pose(0); }
    naserian.hips.rotation.x = 0; can.rotation.z = 0; busy = false;
    const msg = ok ? `Lifted! It took a ${force} kg pull, and Naserian pulled ${rope} metres of rope.` : `Too heavy! It needs a ${force} kg pull. Naserian sat down! Try another way to pull.`;
    p.querySelector('[data-out]').textContent = msg; api.record({ way: P.t, litres, pull: force + ' kg', rope: rope + ' m', lifted: ok ? 'Yes' : 'No' }); api.say(msg);
  };
  pose(0);
}

// ---------- 3. The See-saw ----------
function seesaw3d(el, api) {
  const S = stage(el, { cam: [0, 3.4, 9], look: [0, 1, 0], spin: .9 });
  const seats = {}, objs = {}; let choose = 'girl', angle = 0, goal = 0;
  const logM = matte('#6d4c41', .9);
  const log = cyl(.38, .38, 1.4, logM, 0, .38, 0); log.rotation.x = Math.PI / 2; S.scene.add(log);
  const pivot = new THREE.Group(); pivot.position.set(0, .8, 0); S.scene.add(pivot);
  pivot.add(box(6.6, .12, .7, matte('#a1887f', .8), 0, 0, 0));
  const discs = [];
  for (const pos of [-4, -3, -2, -1, 1, 2, 3, 4]) { const d = cyl(.17, .17, .03, gloss('#ffffff'), pos * .78, .08, .2); d.userData.pos = pos; pivot.add(d); discs.push(d); const n = label(String(Math.abs(pos)), { scale: .28 }); n.position.set(pos * .78, -.32, .45); pivot.add(n); }
  const makeLoad = k => { if (LOADS[k].img) { const r = person(C[k]); rest(r); r.root.scale.setScalar(k === 'mama' ? .55 : .5); r.root.position.y = .06; return r.root; }
    if (k === 'stone') { const s = stone(); s.scale.setScalar(1.3); s.position.y = .06; return s; } const j = jerrycan(.9); j.position.y = .06; return j; };
  const status = () => {
    const tq = Object.entries(seats).reduce((s, [p, k]) => s + (+p) * LOADS[k].kg, 0); goal = Math.max(-.22, Math.min(.22, -tq * .0022));
    const L = Object.entries(seats).filter(([p]) => p < 0).reduce((s, [p, k]) => s - p * LOADS[k].kg, 0), R = Object.entries(seats).filter(([p]) => p > 0).reduce((s, [p, k]) => s + p * LOADS[k].kg, 0);
    p.querySelector('[data-out]').textContent = `Left turning force: ${L}. Right turning force: ${R}. ${Math.abs(L - R) <= 2 ? 'Balanced!' : L > R ? 'The left side goes down.' : 'The right side goes down.'}`;
    return { L, R };
  };
  S.tick(() => { angle += (goal - angle) * .08; pivot.rotation.z = angle; });
  const place = pos => {
    if (objs[pos]) { pivot.remove(objs[pos]); delete objs[pos]; delete seats[pos]; }
    else { seats[pos] = choose; const o = makeLoad(choose); o.position.x = pos * .78; pivot.add(o); objs[pos] = o; S.tween(300, k => o.position.y = .06 + (1 - k) * .8); }
    SND.play('tap'); const { L, R } = status(); if (L && R && Math.abs(L - R) <= 2) { SND.play('cheer'); S.confetti(V3(0, 2.2, 0)); }
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  S.canvas.addEventListener('click', e => { if (S.wasDrag()) return; const r = S.canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, S.camera);
    const hit = ray.intersectObjects(discs)[0]; if (hit) place(hit.object.userData.pos); });
  const p = panel(el, `<div class="row"><b>Choose who or what to place</b>${Object.entries(LOADS).map(([k, L]) => `<button class="chip" data-pk="${k}" aria-pressed="${k === choose}">${L.t} (${L.kg} kg)</button>`).join('')}</div>
    <p class="small mute" style="margin:4px 0">Then tap a white seat on the plank (or a number below). Seats are numbered by how far they are from the middle. Tap again to take it off. Drag to look around.</p>
    <div class="row">${[-4, -3, -2, -1, 1, 2, 3, 4].map(q => `<button class="chip" data-seat="${q}">${q < 0 ? '⬅' : ''}${Math.abs(q)}${q > 0 ? '➡' : ''}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>📝 Record this test</button><button class="btn alt" data-clear>↩ Empty the plank</button><span class="small mute" data-out></span></div>`);
  pick(p, 'data-pk', k => { choose = k; });
  p.querySelectorAll('[data-seat]').forEach(b => b.onclick = () => place(+b.dataset.seat));
  p.querySelector('[data-clear]').onclick = () => { for (const k in objs) { pivot.remove(objs[k]); delete objs[k]; delete seats[k]; } status(); };
  p.querySelector('[data-go]').onclick = () => {
    const { L, R } = status(), side = s => Object.entries(seats).filter(([q]) => s * q > 0).map(([q, k]) => `${LOADS[k].t} at ${Math.abs(q)}`).join(' + ') || 'nothing', bal = Math.abs(L - R) <= 2;
    api.record({ left: side(-1), right: side(1), balanced: bal ? 'Yes' : 'No' }); api.say(bal ? 'Balanced! Well done.' : 'Not balanced yet. Move someone nearer or further from the middle.');
  };
  status();
}

// ---------- 4. A Bridge over the Talek ----------
function bridge3d(el, api) {
  const S = stage(el, { cam: [0, 3.6, 8.6], look: [0, .6, 0] });
  let mat = 'sticks', des = 'beam', busy = false;
  const cap = () => Math.floor(BMAT[mat].s * BDES[des].f * 1.5), cost = () => BMAT[mat].cost * BDES[des].parts;
  const water = mesh(SG(THREE.PlaneGeometry, 6.4, 30), new THREE.MeshPhysicalMaterial({ color: '#4fb3e8', roughness: .1, clearcoat: 1 }), 0, .03, 0); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; S.scene.add(water);
  const bankM = matte('#a7834a', 1);
  for (const x of [-4.7, 4.7]) S.scene.add(box(3.2, .5, 30, bankM, x, .1, 0));
  const ripple = Array.from({ length: 10 }, (_, i) => { const r = mesh(SG(THREE.TorusGeometry, .25, .02, 6, 20), matte('#ffffff', .4), -2.5 + (i % 5) * 1.2, .05, -6 + Math.floor(i / 5) * 9); r.rotation.x = -Math.PI / 2; r.castShadow = false; S.scene.add(r); return r; });
  S.tick(now => ripple.forEach((r, i) => { r.position.z = ((r.position.z + 6 + .01) % 15) - 6; r.scale.setScalar(1 + .15 * Math.sin(now / 400 + i)); }));
  const lemayian = cast(S, 'boy', -4.4, 1.5, .8, .75); const river = label('TALEK RIVER', { scale: .4 }); river.position.set(0, .3, 2.6); S.scene.add(river);
  const bridge = new THREE.Group(), L = new THREE.Group(), R = new THREE.Group(); bridge.add(L, R); S.scene.add(bridge);
  L.position.set(-3.1, .36, 0); R.position.set(3.1, .36, 0);
  let cows = [];
  const build = (sag = 0) => {
    L.clear(); R.clear(); L.rotation.z = R.rotation.z = 0;
    const m = BMAT[mat], th = mat === 'reeds' ? .05 : mat === 'sticks' ? .08 : .12, M = matte(m.col, .85), n = 12;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = u * 6.2, y = -Math.sin(u * Math.PI) * sag, seg = box(6.2 / n + .02, th, 1, M, 0, 0, 0);
      const half = u < .5 ? L : R; seg.position.set(u < .5 ? x : x - 6.2, y, 0); half.add(seg); }
    if (des === 'arch') for (let i = 0; i < 14; i++) { const u = (i + .5) / 14, x = u * 6.2, y = -.32 + Math.sin(u * Math.PI) * (.28 - sag * .5), s = box(.48, th, .12, M);
      s.position.set(u < .5 ? x : x - 6.2, y, .42); s.rotation.z = Math.cos(u * Math.PI) * .45; (u < .5 ? L : R).add(s); const s2 = s.clone(); s2.position.z = -.42; (u < .5 ? L : R).add(s2); }
    if (des === 'truss') for (let i = 0; i < 8; i++) for (const z of [.45, -.45]) { const u = i / 8, x = u * 6.2, w = 6.2 / 8, a = box(Math.hypot(w / 2, .55), th * .8, .06, M), b = a.clone();
      a.position.set(x + w / 4, .27 - Math.sin((u + .06) * Math.PI) * sag, z); a.rotation.z = Math.atan2(.55, w / 2); b.position.set(x + 3 * w / 4, .27 - Math.sin((u + .12) * Math.PI) * sag, z); b.rotation.z = -Math.atan2(.55, w / 2);
      for (const s of [a, b]) { if (s.position.x >= 3.1) s.position.x -= 6.2; (u < .5 ? L : R).add(s); } }
    p.querySelector('[data-cost]').textContent = `Cost: ${cost()} of ${BUDGET} shillings${cost() > BUDGET ? ' (too much!)' : ''}`;
  };
  const clearCows = () => { cows.forEach(c => S.scene.remove(c)); cows = []; };
  const p = panel(el, `<div class="row"><b>Shape</b>${Object.entries(BDES).map(([k, d]) => `<button class="chip" data-ds="${k}" aria-pressed="${k === des}">${d.t}</button>`).join('')}</div>
    <div class="row"><b>Material</b>${Object.entries(BMAT).map(([k, m]) => `<button class="chip" data-mt="${k}" aria-pressed="${k === mat}">${m.t} (${m.cost} sh a part)</button>`).join('')}</div>
    <div class="row"><b data-cost></b></div><div class="row"><button class="btn big" data-go>🐄 Test: walk the cows across</button><span class="small mute" data-out></span></div>`);
  pick(p, 'data-ds', k => { if (busy) return false; des = k; clearCows(); build(); });
  pick(p, 'data-mt', k => { if (busy) return false; mat = k; clearCows(); build(); });
  p.querySelector('[data-go]').onclick = async () => {
    if (busy) return;
    if (cost() > BUDGET) { const m = `Over budget! That bridge costs ${cost()} shillings. Choose a cheaper material or shape.`; p.querySelector('[data-out]').textContent = m; api.say(m); return; }
    busy = true; clearCows(); build(); const max = cap(); let load = 0, broke = false;
    while (el.isConnected && load < 18) {
      const c = cow(['#a0612c', '#f4efe6', '#3a2a20'][load % 3], ['#f4efe6', '#2b1d16', '#f4efe6'][load % 3]); c.scale.setScalar(.3); S.scene.add(c); cows.push(c);
      const slot = load, tx = -2.4 + (slot % 9) * .6, tz = slot < 9 ? .2 : -.25;
      await S.tween(420, k => { c.position.set(-5.5 + (tx + 5.5) * k, .42 + Math.abs(Math.sin(k * 9)) * .06, tz); });
      load++; SND.play('moo');
      const sag = Math.min(1, load / Math.max(1, max)) * .32; build(sag); cows.forEach((cw, i) => { const u = (-2.4 + (i % 9) * .6 + 3.1) / 6.2; cw.position.y = .42 - Math.sin(u * Math.PI) * sag; });
      if (load > max) { broke = true; break; }
      await sleep(160);
    }
    if (broke) { SND.play('no'); await S.tween(900, k => { L.rotation.z = -k * .9; R.rotation.z = k * .9; cows.forEach((cw, i) => { cw.position.y = .42 - k * .36; cw.rotation.z = Math.sin(i + k * 6) * .4 * k; }); });
      S.tick(now => cows.forEach((cw, i) => { cw.position.y = .08 + Math.sin(now / 300 + i) * .04; })); wave(lemayian, .3); }
    else { S.confetti(V3(0, 1.6, 0)); SND.play('cheer'); S.cheer(lemayian); }
    busy = false;
    const held = broke ? load - 1 : load, msg = broke ? `Crash! It held ${held} cows, then broke. The toy cows are swimming in the Talek!` : `Amazing! It held all ${held} cows and did not break.`;
    p.querySelector('[data-out]').textContent = msg; api.record({ shape: BDES[des].t, material: BMAT[mat].t, cost: cost() + ' sh', cows: held }); api.say(msg);
  };
  build();
}

// ---------- 5. Keep the Enkaji Dry ----------
function roof3d(el, api) {
  const S = stage(el, { cam: [0, 3, 7.4], look: [0, 1.1, 0] });
  let roof = 'thatch', slope = 'gentle', busy = false;
  const wallM = matte('#b9814f', .95);
  // The enkaji is cut open at the front so you can see inside.
  S.scene.add(mesh(SG(THREE.CylinderGeometry, 1.5, 1.55, 1.5, 40, 1, true, Math.PI * .35, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: '#b9814f', roughness: .95, side: THREE.DoubleSide }), 0, .75, 0));
  const floor = mesh(SG(THREE.CircleGeometry, 1.5, 40), matte('#6d4c41', 1), 0, .02, 0); floor.rotation.x = -Math.PI / 2; S.scene.add(floor);
  const top = new THREE.Group(); top.position.y = 1.5; S.scene.add(top);
  const cupG = new THREE.Group(); cupG.position.set(.5, 0, .3); S.scene.add(cupG);
  cupG.add(mesh(SG(THREE.CylinderGeometry, .2, .17, .45, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .45, roughness: .1, side: THREE.DoubleSide }), 0, .23, 0));
  const waterIn = cyl(.18, .165, 1, gloss('#4fc3f7'), 0, 0, 0); cupG.add(waterIn);
  const ml = label('0 ml', { scale: .32 }); ml.position.set(.5, .75, .3); S.scene.add(ml);
  const lemayian = cast(S, 'boy', -.5, .1, .4, .7);
  const N = S.low ? 160 : 320, drops = new THREE.InstancedMesh(SG(THREE.CylinderGeometry, .01, .01, .25, 4), new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: .8 }), N); drops.visible = false; S.scene.add(drops);
  const pos = Array.from({ length: N }, () => V3((Math.random() - .5) * 10, Math.random() * 6, (Math.random() - .5) * 8)), o = new THREE.Object3D();
  const leakDrops = Array.from({ length: 4 }, () => { const d = ball(.04, gloss('#4fc3f7'), 0, -5, 0); S.scene.add(d); return d; });
  let raining = 0, leakRate = 0;
  S.tick((now, dt) => {
    if (!raining) return;
    for (let i = 0; i < N; i++) { const q = pos[i]; q.y -= dt * 9; if (q.y < 0) q.y += 6; const under = Math.hypot(q.x, q.z) < 1.7 && q.y < 2.4; o.position.copy(q); o.scale.setScalar(under ? 0 : 1); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); }
    drops.instanceMatrix.needsUpdate = true;
    leakDrops.forEach((d, i) => { if (leakRate < .04) { d.position.y = -5; return; } d.position.x = i < 2 ? .5 + (i - .5) * .05 : -.5 + (i - 2.5) * .2; d.position.z = i < 2 ? .3 : .1; d.position.y -= dt * 3; if (d.position.y < (i < 2 ? .4 : 1.3)) d.position.y = 1.45 - i * .1; });
  });
  const build = () => {
    top.clear(); const r = ROOF[roof], h = { flat: .12, gentle: .75, steep: 1.6 }[slope];
    const m = roof === 'plastic' ? new THREE.MeshPhysicalMaterial({ color: r.col, roughness: .25, clearcoat: .8 }) : matte(r.col, .95);
    top.add(mesh(SG(THREE.ConeGeometry, 1.95, h, 40), m, 0, h / 2, 0));
    if (roof === 'thatch') for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = box(.03, .02, 1.9, matte('#a87d3a'), Math.cos(a) * .95, h / 2, Math.sin(a) * .95); s.lookAt(0, h, 0); top.add(s); }
    if (roof === 'leaves') for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, lf = ball(.5, matte('#5c9a33', .8), Math.cos(a) * 1.1, h * .35, Math.sin(a) * 1.1, 1.6, .08, .5); lf.rotation.y = -a; top.add(lf); }
    setMl(0);
  };
  const setMl = v => { ml.material.map?.dispose(); ml.material.dispose(); const n = label(`${Math.round(v)} ml`, { scale: .32 }); ml.material = n.material; ml.scale.copy(n.scale); waterIn.scale.y = Math.max(.001, Math.min(.42, v / 160 * .42)); waterIn.position.y = waterIn.scale.y / 2 + .01; };
  const p = panel(el, `<div class="row"><b>Roof</b>${Object.entries(ROOF).map(([k, r]) => `<button class="chip" data-rf="${k}" aria-pressed="${k === roof}">${r.t}</button>`).join('')}</div>
    <div class="row"><b>Slope</b>${Object.entries(SLOPE).map(([k, s]) => `<button class="chip" data-sl="${k}" aria-pressed="${k === slope}">${s.t}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-go>🌧️ Make it rain</button><span class="small mute" data-out></span></div>`);
  pick(p, 'data-rf', k => { if (busy) return false; roof = k; build(); });
  pick(p, 'data-sl', k => { if (busy) return false; slope = k; build(); });
  p.querySelector('[data-go]').onclick = async () => {
    if (busy) return; busy = true; build();
    const total = jitter3(500 * ROOF[roof].leak * SLOPE[slope].f * (roof === 'card' ? 1.4 : 1), .08);
    leakRate = ROOF[roof].leak * SLOPE[slope].f; raining = 1; drops.visible = true; S.scene.background = new THREE.Color('#6d7f93'); S.scene.fog.color.set('#8a9aab');
    const arms = leakRate > .1; if (arms) { lemayian.AL.sh.rotation.set(-2.6, 0, .4); lemayian.AR.sh.rotation.set(-2.6, 0, -.4); }
    let shown = 0; await S.tween(4200, k => { const v = total * k; if (Math.round(v) !== shown) { shown = Math.round(v); setMl(v); } });
    raining = 0; drops.visible = false; leakDrops.forEach(d => d.position.y = -5); rest(lemayian);
    S.scene.background = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#2fa8f5'); gr.addColorStop(.62, '#bfe8ff'); gr.addColorStop(1, '#e6f6ff'); g.fillStyle = gr; g.fillRect(0, 0, 2, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); S.scene.fog.color.set('#bfe8ff');
    busy = false; const mlv = Math.round(total);
    if (mlv < 40) { S.confetti(V3(0, 2.6, 0)); SND.play('cheer'); S.cheer(lemayian); }
    const msg = mlv < 40 ? `Dry! Only ${mlv} ml of water got inside the enkaji.` : `Drip, drip! ${mlv} ml of water got inside the enkaji.`;
    p.querySelector('[data-out]').textContent = msg; api.record({ roof: ROOF[roof].t, slope: SLOPE[slope].t, water: mlv + ' ml' }); api.say(msg);
  };
  build();
}

// ---------- 6. Code the Herder ----------
function herder3d(el, api) {
  const S = stage(el, { cam: [0, 5.2, 7], look: [0, .2, 0], spin: .6 });
  let lv = 0, prog = [], bugs = 0, busy = false, rep = 1;
  const L = () => HERD_LEVELS[lv], cell = 1.05, at = (x, y) => V3((x - 3) * cell, 0, (y - 2) * cell);
  const field = new THREE.Group(); S.scene.add(field);
  const calf = cow('#a0612c', '#f4efe6'); calf.scale.setScalar(.46); S.scene.add(calf);
  const lemayian = cast(S, 'boy', -4.6, -1.5, .9, .7);
  const ladybird = new THREE.Group(); ladybird.add(ball(.16, gloss('#E53935'), 0, .16, 0, 1, .6, 1.2)); ladybird.add(ball(.08, matte('#111'), 0, .2, .17)); for (const [x, z] of [[.07, -.05], [-.07, .05], [0, -.12]]) ladybird.add(ball(.03, matte('#111'), x, .25, z)); ladybird.visible = false; S.scene.add(ladybird);
  const draw = () => {
    field.clear();
    for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { const t = box(cell * .96, .08, cell * .96, matte((x + y) % 2 ? '#8cc456' : '#79b347', 1), 0, .04, 0); t.position.add(at(x, y)); field.add(t); }
    for (const [x, y] of L().rocks) { const a = acacia(); a.scale.setScalar(.33); a.position.copy(at(x, y)); field.add(a); }
    const [bx, by] = L().boma, b = boma(.48, Math.PI * 1.6, Math.PI * .7); b.position.copy(at(bx, by)); field.add(b);
    const mama = cow('#3a2a20', '#f4efe6'); mama.scale.setScalar(.3); mama.position.copy(at(bx, by)).add(V3(.15, 0, -.2)); mama.rotation.y = -1.8; field.add(mama);
    calf.position.copy(at(...L().start)).add(V3(0, .08, 0)); calf.rotation.set(0, 0, 0); ladybird.visible = false;
    p.querySelector('[data-prog]').innerHTML = prog.length ? prog.map(q => `<span class="lab-blk">${q.rep > 1 ? `🔁${q.rep}× ` : ''}${DIRS[q.d][2]}</span>`).join('') : '<span class="small mute">Your code will show here.</span>';
    p.querySelector('[data-hint]').textContent = `Level ${lv + 1}: ${L().hint}`;
  };
  const face = { right: 0, left: Math.PI, up: Math.PI / 2, down: -Math.PI / 2 };
  const p = panel(el, `<p class="small" data-hint></p><div class="lab-prog" data-prog></div>
    <div class="row"><b>Add a step</b>${Object.entries(DIRS).map(([k, d]) => `<button class="btn alt" data-dir="${k}" aria-label="${k}">${d[2]}</button>`).join('')}<button class="chip" data-rep aria-pressed="false">🔁 Repeat next step ×<span>1</span></button></div>
    <div class="row"><button class="btn big" data-go>▶ Run my code</button><button class="btn alt" data-undo>↩ Undo</button><button class="btn alt" data-clr>Clear</button><span class="small mute" data-out></span></div>`);
  const repBtn = p.querySelector('[data-rep]'), resetRep = () => { rep = 1; repBtn.querySelector('span').textContent = 1; repBtn.setAttribute('aria-pressed', false); };
  repBtn.onclick = () => { rep = rep >= 4 ? 1 : rep + 1; repBtn.querySelector('span').textContent = rep; repBtn.setAttribute('aria-pressed', rep > 1); };
  p.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { if (busy || prog.length >= 12) return; prog.push({ d: b.dataset.dir, rep }); resetRep(); SND.play('tap'); draw(); });
  p.querySelector('[data-undo]').onclick = () => { if (!busy) { prog.pop(); draw(); } };
  p.querySelector('[data-clr]').onclick = () => { if (!busy) { prog = []; draw(); } };
  p.querySelector('[data-go]').onclick = async () => {
    if (busy || !prog.length) return; busy = true; draw();
    let [x, y] = L().start, moved = 0, bad = null;
    for (const d of prog.flatMap(q => Array(q.rep).fill(q.d))) {
      calf.rotation.y = face[d]; const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx > 6 || ny > 4 || L().rocks.some(([a, b]) => a === nx && b === ny)) { bad = [nx, ny]; break; }
      const from = calf.position.clone(), to = at(nx, ny).add(V3(0, .08, 0));
      await S.tween(330, k => { calf.position.lerpVectors(from, to, k); calf.position.y = .08 + Math.sin(k * Math.PI) * .25; }); SND.play('step');
      x = nx; y = ny; moved++; if (!el.isConnected) return;
    }
    const home = !bad && x === L().boma[0] && y === L().boma[1];
    if (bad || !home) {
      bugs++; SND.play('no');
      if (bad) { ladybird.visible = true; ladybird.position.copy(calf.position).lerp(at(Math.max(0, Math.min(6, bad[0])), Math.max(0, Math.min(4, bad[1]))), .5); await S.tween(600, k => { calf.rotation.z = Math.sin(k * 30) * .15 * (1 - k); ladybird.rotation.y = k * 6; }); }
      busy = false; const m = bad ? 'Bug! The calf bumped into something, and a ladybird bug came out. Fix your code and run again.' : 'Not home yet. Add more steps or fix one.'; p.querySelector('[data-out]').textContent = m; api.say(m); return;
    }
    SND.play('moo'); S.confetti(calf.position.clone().add(V3(0, .6, 0))); S.cheer(lemayian);
    const blocks = prog.length, msg = `Home! ${blocks} blocks moved the calf ${moved} steps.`;
    p.querySelector('[data-out]').textContent = msg; api.record({ level: lv + 1, blocks, steps: moved, bugs }); api.say(msg);
    await sleep(2200); busy = false;
    if (lv < HERD_LEVELS.length - 1 && el.isConnected) { lv++; prog = []; bugs = 0; draw(); }
  };
  draw();
}

export const MOUNT3D = { ramp: ramp3d, pulley: pulley3d, seesaw: seesaw3d, bridge: bridge3d, roof: roof3d, herder: herder3d };
// WebGL check, so phones without it go straight to the 2D labs.
// A cheap check: making a throwaway WebGL context cost ~0.1 s; a phone that has the API but no working WebGL
// makes the real renderer throw, and app.js then falls back to 2D.
export const canRun3D = () => !!(window.WebGL2RenderingContext || window.WebGLRenderingContext);

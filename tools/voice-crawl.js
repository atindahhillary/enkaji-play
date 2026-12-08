// Visits every page of the running site and lists each line it can speak, so the recording script misses nothing.
// Usage: node tools/serve.js (in another terminal), then: node tools/voice-crawl.js <out.json>
// Needs playwright-core (installed with the global @playwright/cli).
const path = require('path'), fs = require('fs');
const PW = process.env.PW_CORE || path.join(process.env.APPDATA || '', 'npm/node_modules/@playwright/cli/node_modules/playwright-core');
const { chromium } = require(PW);
const BASE = process.env.BASE || 'http://localhost:5177/';
(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' }); // the installed Chrome, no browser download
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Fresh visitor with the voice guide on, as a mother would see it.
  await page.addInitScript(() => { localStorage.setItem('enkaji', JSON.stringify({ seen: 1, role: 'mama', vg: true })); window.__said = []; });
  await page.goto(BASE + '#/home');
  const ids = await page.evaluate(() => ({
    game: GAMES.map(g => g.id), activity: ACTIVITIES.map(a => a.id), lab: LABS.map(l => l.id), story: STORIES.map(s => s.id), module: MODULES.map((m, i) => m.id || i + 1),
  }));
  const routes = ['welcome', 'home', 'games', 'mothers', 'activities', 'stories', 'training', 'labs', 'progress', 'guide', 'cards', 'bricks',
    ...Object.entries(ids).flatMap(([r, list]) => list.map(id => `${r}/${id}`))];
  const lines = new Map(); // text -> { text, where:Set, kind }
  const put = (text, where, kind) => { text = (text || '').replace(/\s+/g, ' ').trim(); if (!text || !/[a-z]/i.test(text)) return; const l = lines.get(text) || { text, kind, where: new Set() }; l.where.add(where); lines.set(text, l); };
  for (const r of routes) {
    await page.evaluate(() => { window.__said = []; const s = window.speak; if (!s.__wrapped) { window.speak = function (t, ...a) { window.__said.push(t); return s.call(this, t, ...a); }; window.speak.__wrapped = 1; } });
    await page.goto(BASE + '#/' + r); await page.waitForTimeout(900);
    const got = await page.evaluate(() => ({
      said: window.__said.slice(),
      say: [...document.querySelectorAll('[data-say]')].filter(b => (b.dataset.lang || 'en') === 'en').map(b => b.dataset.say),
      labels: window.VOICE_GUIDE && VOICE_GUIDE.labels ? VOICE_GUIDE.labels() : [],
    }));
    got.said.forEach(t => put(t, r, 'page intro'));
    got.say.forEach(t => put(t, r, 'listen button'));
    got.labels.forEach(t => put(t, r, 'tap to hear'));
  }
  const team = await page.evaluate(() => [['unplugged', typeof UNPLUGGED_LINES !== 'undefined' ? UNPLUGGED_LINES : []], ['labs-offline', typeof LAB_OFFLINE_LINES !== 'undefined' ? LAB_OFFLINE_LINES : []], ['voiceguide', typeof VOICE_GUIDE_LINES !== 'undefined' ? VOICE_GUIDE_LINES : []]]);
  const out = [...lines.values()].map(l => ({ text: l.text, kind: l.kind, where: [...l.where].slice(0, 4).join(', ') + (l.where.size > 4 ? ` +${l.where.size - 4}` : '') }));
  fs.writeFileSync(process.argv[2] || 'voice-crawl.json', JSON.stringify({ routes: routes.length, errors, lines: out, team: Object.fromEntries(team) }, null, 1));
  console.log(routes.length, 'pages,', out.length, 'lines,', errors.length, 'page errors');
  await browser.close();
})();

// Anonymous usage for the admin dashboard (admin.html).
// POST: a phone that opted in sends play counts under a random id. No names, voices, photos or typed text:
//       every field is checked against a fixed shape and anything else is dropped.
// GET:  the admin dashboard reads every phone's latest counts, with the admin password (env ADMIN_PASSWORD).
// Storage: Upstash Redis over REST (env KV_REST_API_URL + KV_REST_API_TOKEN, set by the Vercel Upstash integration).
const crypto = require('crypto');

const ORIGINS = ['https://enkaji-play.vercel.app', 'https://appassets.androidplatform.net']; // the site and the Android app
const MAX_BODY = 6000; // bytes
const MAX_DEVICES = 50000; // stop accepting new ids past this, so a flood cannot fill the database
const KEY = 'enk:dev', ID = /^[a-z0-9]{16,40}$/, GAME = /^[a-z0-9]{2,20}$/, DAY = /^\d{4}-\d\d-\d\d$/;
const ROLES = ['child', 'mama', 'leader', ''], LEVELS = ['little', 'starter', 'mixed', ''], PLATS = ['android', 'ios', 'web'];

const URL_ = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmds) {
  const r = await fetch(URL_() + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('store ' + r.status);
  const out = await r.json();
  const bad = out.find(x => x.error); if (bad) throw new Error('store ' + bad.error);
  return out.map(x => x.result);
}

const int = (v, max) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.round(+v))) : 0;
const num = (v, lo, hi) => Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v * 100) / 100)) : 0;
const pick = (v, list) => list.includes(v) ? v : list[list.length - 1];

// Keeps only the known shape. Returns the clean record or null.
function clean(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b) || !ID.test(b.id || '')) return null;
  const games = {};
  for (const [g, x] of Object.entries(b.games || {}).slice(0, 40)) {
    if (!GAME.test(g) || !x || typeof x !== 'object') continue;
    games[g] = { d: int(x.d, 3650), t: int(x.t, 3), w: [0, 1, 2].map(i => int((x.w || [])[i], 100000)) };
  }
  const skills = {};
  for (const s of ['num', 'calc', 'mind']) { const x = (b.skills || {})[s]; if (x && typeof x === 'object') skills[s] = { th: num(x.th, -3, 4), n: int(x.n, 100000) }; }
  return {
    id: b.id, plat: pick(b.plat, PLATS), role: pick(b.role, ROLES), level: pick(b.level, LEVELS), maa: !!b.maa,
    stars: int(b.stars, 1e6), badges: int(b.badges, 500), acts: int(b.acts, 5000), labs: int(b.labs, 500),
    days: (Array.isArray(b.days) ? b.days : []).filter(d => typeof d === 'string' && DAY.test(d)).slice(-90),
    games, skills, seen: Date.now(),
  };
}

// Constant-time password check, with a per-address lock after 8 wrong tries in 15 minutes.
async function authorised(req) {
  const want = process.env.ADMIN_PASSWORD || '';
  const got = String(req.headers.authorization || '').replace(/^Bearer /, '');
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const lock = 'enk:try:' + crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
  const [tries] = await redis([['GET', lock]]);
  if (+tries >= 8) return 'locked';
  const h = s => crypto.createHash('sha256').update(s).digest();
  const ok = want.length >= 12 && crypto.timingSafeEqual(h(got), h(want));
  if (!ok) await redis([['INCR', lock], ['EXPIRE', lock, 900]]);
  return ok;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const origin = req.headers.origin || '', same = origin === 'https://' + req.headers.host;
  if (ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Methods', 'POST'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).end(); }
  if (!URL_() || !TOKEN()) return res.status(503).json({ error: 'The usage store is not set up yet.' });
  try {
    if (req.method === 'POST') {
      if (origin && !same && !ORIGINS.includes(origin)) return res.status(403).json({ error: 'Not allowed.' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body;
      if (JSON.stringify(body || '').length > MAX_BODY) return res.status(413).json({ error: 'Too large.' });
      const rec = clean(body);
      if (!rec) return res.status(400).json({ error: 'Bad record.' });
      const [has, n] = await redis([['HEXISTS', KEY, rec.id], ['HLEN', KEY]]);
      if (!has && n >= MAX_DEVICES) return res.status(507).json({ error: 'Full.' });
      await redis([['HSET', KEY, rec.id, JSON.stringify(rec)]]);
      return res.status(204).end();
    }
    if (req.method === 'GET') {
      const ok = await authorised(req);
      if (ok === 'locked') return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
      if (!ok) return res.status(401).json({ error: 'Wrong password.' });
      const [flat] = await redis([['HGETALL', KEY]]);
      const devices = [];
      for (let i = 1; i < (flat || []).length; i += 2) { try { devices.push(JSON.parse(flat[i])); } catch {} }
      return res.status(200).json({ devices, now: Date.now() });
    }
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'Use GET or POST.' });
  } catch (e) {
    console.error('usage', e.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
};
module.exports.clean = clean; // for check.js

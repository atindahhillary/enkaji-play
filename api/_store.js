// Shared by api/usage.js and api/assess.js: the Redis store, the admin password check and the allowed origins.
// Files starting with _ are not served as endpoints by Vercel.
const crypto = require('crypto');

const ORIGINS = ['https://enkaji-play.vercel.app', 'https://appassets.androidplatform.net']; // the site and the Android app
const URL_ = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ready = () => !!(URL_() && TOKEN());
async function redis(cmds) {
  const r = await fetch(URL_() + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('store ' + r.status);
  const out = await r.json();
  const bad = out.find(x => x.error); if (bad) throw new Error('store ' + bad.error);
  return out.map(x => x.result);
}
// The caller's address, only ever stored as a short hash.
const ipHash = req => crypto.createHash('sha256').update(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x').digest('hex').slice(0, 16);

// Constant-time password check, with a per-address lock after 8 wrong tries in 15 minutes.
async function authorised(req) {
  const want = process.env.ADMIN_PASSWORD || '';
  const got = String(req.headers.authorization || '').replace(/^Bearer /, '');
  const lock = 'enk:try:' + ipHash(req);
  const [tries] = await redis([['GET', lock]]);
  if (+tries >= 8) return 'locked';
  const h = s => crypto.createHash('sha256').update(s).digest();
  const ok = want.length >= 12 && crypto.timingSafeEqual(h(got), h(want));
  if (!ok) await redis([['INCR', lock], ['EXPIRE', lock, 900]]);
  return ok;
}

// Sets the CORS headers. Returns true when a browser on another site is calling.
function foreign(req, res) {
  const origin = req.headers.origin || '', same = origin === 'https://' + req.headers.host;
  if (ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  return !!origin && !same && !ORIGINS.includes(origin);
}
function preflight(res) { res.setHeader('Access-Control-Allow-Methods', 'POST'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).end(); }
const body = req => typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body;
const int = (v, max) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.round(+v))) : 0;
const pick = (v, list) => list.includes(v) ? v : list[list.length - 1];

module.exports = { ready, redis, ipHash, authorised, foreign, preflight, body, int, pick };

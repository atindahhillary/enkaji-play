// Six Bricks assessments (SNaPCLaP) for the admin dashboard.
// POST: a phone whose facilitator switched sending on sends one finished assessment: a student NUMBER, a group label,
//       the ratings, the practice results and the comment. Photos and voices never come here, only how many there are.
//       { del: id } removes one that was deleted on the phone; the id is random and known only to that phone.
// GET:  the assessments a page at a time (?c=cursor, next is 0 at the end), with the admin password.
const { ready, redis, ipHash, authorised, foreign, preflight, body: readBody, int, pick } = require('./_store');

const MAX_BODY = 8000, MAX_RECORDS = 50000, MAX_PER_HOUR = 400; // a whole school may share one address
const KEY = 'enk:asm', ID = /^[a-f0-9]{32}$/, DAY = /^\d{4}-\d\d-\d\d$/;
const SKILLS = ['se', 'nu', 'nc', 'vs', 'au', 'mo', 'cr', 'li', 'lc', 'ph'];
const TASKS = Array.from({ length: 10 }, (_, i) => 't' + (i + 1));
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);

// Keeps only the known shape. Returns the clean record, or null if it is not a finished assessment.
function clean(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b) || !ID.test(b.id || '') || !['pre', 'post', 'prog'].includes(b.kind)) return null;
  const prog = b.kind === 'prog', ratings = {}, seen = {}, play = {};
  for (const k of prog ? TASKS : SKILLS) {
    const v = (b.ratings || {})[k];
    if (!Number.isInteger(v) || v < 1 || v > 5) return null; // every item must be rated
    ratings[k] = v;
    if (prog) continue;
    const s = (b.seen || {})[k]; if (Number.isInteger(s)) seen[k] = int(s, b.kind === 'pre' ? 6 : 100);
    const p = (b.play || {})[k]; if (['yes', 'help', 'notyet'].includes(p)) play[k] = p;
  }
  const student = String(b.student ?? '');
  if (!prog && !/^\d{1,6}$/.test(student)) return null; // a number, so a name cannot be sent by mistake
  return { id: b.id, kind: b.kind, student: prog ? '' : student, group: text(b.group, 40), date: DAY.test(b.date || '') ? b.date : '', lang: pick(b.lang, ['sw', 'en']),
    ratings, seen, play, comment: text(b.comment, 1500), photos: int(b.photos, 99), audio: int(b.audio, 99), got: Date.now() };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const other = foreign(req, res);
  if (req.method === 'OPTIONS') return preflight(res);
  if (!ready()) return res.status(503).json({ error: 'The assessment store is not set up yet.' });
  try {
    if (req.method === 'POST') {
      if (other) return res.status(403).json({ error: 'Not allowed.' });
      const b = readBody(req);
      if (JSON.stringify(b || '').length > MAX_BODY) return res.status(413).json({ error: 'Too large.' });
      const del = b && ID.test(b.del || '') ? b.del : null, rec = del ? null : clean(b);
      if (!del && !rec) return res.status(400).json({ error: 'Bad record.' });
      const rl = 'enk:asr:' + ipHash(req);
      const [, n] = await redis([['SET', rl, 0, 'EX', 3600, 'NX'], ['INCR', rl]]);
      if (n > MAX_PER_HOUR) return res.status(429).json({ error: 'Too many at once. Try again in an hour.' });
      if (del) { await redis([['HDEL', KEY, del]]); return res.status(204).end(); }
      const [has, total] = await redis([['HEXISTS', KEY, rec.id], ['HLEN', KEY]]);
      if (!has && total >= MAX_RECORDS) return res.status(507).json({ error: 'Full.' });
      await redis([['HSET', KEY, rec.id, JSON.stringify(rec)]]);
      return res.status(204).end();
    }
    if (req.method === 'GET') {
      const ok = await authorised(req);
      if (ok === 'locked') return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
      if (!ok) return res.status(401).json({ error: 'Wrong password.' });
      const cur = /[?&]c=(\d{1,20})\b/.exec(req.url || '');
      const [[next, flat]] = await redis([['HSCAN', KEY, cur ? cur[1] : '0', 'COUNT', 1000]]);
      const records = [];
      for (let i = 1; i < (flat || []).length; i += 2) { try { records.push(JSON.parse(flat[i])); } catch {} }
      return res.status(200).json({ records, next: +next ? String(next) : '0' });
    }
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'Use GET or POST.' });
  } catch (e) {
    console.error('assess', e.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
};
module.exports.clean = clean; // for check.js

// Plan with AI: turns a facilitator's choices into a short Six Bricks lesson plan with Claude.
// Every input is picked from a fixed list, so no child names or free text ever reach the model.
// The key comes from the Vercel env var ANTHROPIC_API_KEY (never in the repo).
const Anthropic = require('@anthropic-ai/sdk');

const MODEL = 'claude-haiku-5-5'; // fast and cheap: a plan is short and high-volume
const GRADES = ['PP1', 'PP2', 'Grade 1', 'Grade 2', 'Grade 3'];
const STRANDS = {
  literacy: ['Listening and speaking', 'Reading: letter sounds and words', 'Writing: pre-writing and letters', 'Language use: new words and sentences'],
  numeracy: ['Classification and sorting', 'Numbers: counting and number sense', 'Measurement: longer, heavier, more', 'Geometry: shapes and patterns'],
};
const MINUTES = [10, 15, 20, 30, 40];
const MATERIALS = ['Six Bricks', 'sticks', 'stones', 'beans', 'bottle tops', 'maize seeds', 'beads', 'sand to draw in', 'paper and pencil'];
const MAMA = { reads: 'reads well', some: 'reads a little', none: 'does not read' };
const LANGS = { en: 'Kenyan English', sw: 'Kiswahili' };
const FOLLOW = {
  simpler: 'Make this plan simpler: fewer steps, shorter sentences, easier for a young child and for a mother who may not read. Keep the same grade, strand, time and materials.',
  another: 'Give me a different plan for the same choices: new activities, not the ones above.',
};
const ORIGINS = ['https://enkaji-play.vercel.app', 'https://appassets.androidplatform.net']; // the site and the Android app
const MAX_BODY = 8000; // bytes of JSON we accept
const MAX_TOKENS = 4000; // caps the answer (thinking + plan)

const SYSTEM = `You help facilitators and Mothers Who Teach in the Maasai Mara, Kenya, plan play-based foundational literacy and numeracy for children aged 4 to 9 (PP1 to Grade 3), using the Six Bricks approach (six LEGO DUPLO bricks per child, from Care for Education) and Kenya's Competency-Based Education (CBE).
Rules:
- Stay on early literacy, numeracy and learning through play. Everything must be safe and right for young children: no food that can choke (no whole nuts, warn to watch small beans and seeds with PP1), no sharp tools, no fire, no punishment or shaming.
- Use only the materials listed. If Six Bricks are not listed, use the materials given in their place.
- Use the Mara: cattle, goats, beads, the boma, the market, the river, the acacia tree.
- Write in the requested language, in short plain sentences a tired adult can follow. Kenyan English spelling (colour, centre, practise).
- The check for understanding uses CBE's four levels: Exceeding expectations (EE), Meeting expectations (ME), Approaching expectations (AE), Below expectations (BE). Describe what the child does at each level.
- Coaching tips are things the facilitator can SAY to a mother. If the mother does not read, tips must need no reading or writing: show, copy, count aloud, sing, point.
- Give 2 or 3 activities, exactly 3 tips. Minutes for warm-up and activities must add up to no more than the time available.
- Never invent children's names, and never ask for personal information.`;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'summary', 'warmup', 'activities', 'check', 'tips'],
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    warmup: { type: 'object', additionalProperties: false, required: ['mins', 'steps'], properties: { mins: { type: 'integer' }, steps: { type: 'array', items: { type: 'string' } } } },
    activities: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['name', 'mins', 'materials', 'steps', 'say'],
        properties: { name: { type: 'string' }, mins: { type: 'integer' }, materials: { type: 'array', items: { type: 'string' } }, steps: { type: 'array', items: { type: 'string' } }, say: { type: 'string' } },
      },
    },
    check: { type: 'object', additionalProperties: false, required: ['task', 'EE', 'ME', 'AE', 'BE'], properties: { task: { type: 'string' }, EE: { type: 'string' }, ME: { type: 'string' }, AE: { type: 'string' }, BE: { type: 'string' } } },
    tips: { type: 'array', items: { type: 'string' } },
  },
};

// Checks the request against the fixed lists. Returns { value } or { error }.
function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Send a JSON object.' };
  if (JSON.stringify(body).length > MAX_BODY) return { error: 'Request too large.' };
  const { grade, focus, strand, mins, materials, mama, lang, follow, previous } = body;
  if (!GRADES.includes(grade)) return { error: 'Pick a grade.' };
  if (!STRANDS[focus]) return { error: 'Pick literacy or numeracy.' };
  if (!STRANDS[focus].includes(strand)) return { error: 'Pick a strand.' };
  if (!MINUTES.includes(mins)) return { error: 'Pick the time available.' };
  if (!Array.isArray(materials) || !materials.length || materials.length > MATERIALS.length || !materials.every(m => MATERIALS.includes(m))) return { error: 'Pick materials from the list.' };
  if (!MAMA[mama]) return { error: "Pick the mother's reading level." };
  if (!LANGS[lang]) return { error: 'Pick a language.' };
  if (follow !== undefined && !FOLLOW[follow]) return { error: 'Unknown follow-up.' };
  if (follow && !previous) return { error: 'A follow-up needs the previous plan.' };
  const value = { grade, focus, strand, mins, materials: [...new Set(materials)], mama, lang };
  if (follow) {
    const prev = cleanPlan(previous);
    if (!prev) return { error: 'The previous plan is not valid.' };
    value.follow = follow; value.previous = prev;
  }
  return { value };
}

// Keeps only the known fields of a plan, trimmed, so nothing else is replayed to the model or the page.
function cleanPlan(p) {
  const s = (x, n = 400) => typeof x === 'string' ? x.trim().slice(0, n) : '';
  const list = (x, k, n) => Array.isArray(x) ? x.slice(0, k).map(y => s(y, n)).filter(Boolean) : [];
  const int = x => Math.max(0, Math.min(60, parseInt(x, 10) || 0));
  if (!p || typeof p !== 'object' || !s(p.title)) return null;
  const c = p.check || {};
  return {
    title: s(p.title, 120), summary: s(p.summary, 300),
    warmup: { mins: int(p.warmup?.mins), steps: list(p.warmup?.steps, 5, 300) },
    activities: (Array.isArray(p.activities) ? p.activities : []).slice(0, 3).map(a => ({ name: s(a?.name, 120), mins: int(a?.mins), materials: list(a?.materials, 8, 80), steps: list(a?.steps, 8, 300), say: s(a?.say, 300) })).filter(a => a.name),
    check: { task: s(c.task), EE: s(c.EE, 250), ME: s(c.ME, 250), AE: s(c.AE, 250), BE: s(c.BE, 250) },
    tips: list(p.tips, 3, 300),
  };
}

const ask = v => `Plan one session.
Grade: ${v.grade}
Focus: ${v.focus}, CBE strand: ${v.strand}
Time available: ${v.mins} minutes
Materials at home: ${v.materials.join(', ')}
The mother ${MAMA[v.mama]}.
Write everything in ${LANGS[v.lang]}.`;

// shortcut: per-instance memory, so limits reset when Vercel starts a new instance; move to Vercel KV/Upstash if it is abused.
const HITS = new Map(), WINDOW = 10 * 60 * 1000, LIMIT = 10;
function limited(ip, now = Date.now()) {
  const recent = (HITS.get(ip) || []).filter(t => now - t < WINDOW);
  recent.push(now); HITS.set(ip, recent);
  if (HITS.size > 5000) HITS.clear();
  return recent.length > LIMIT;
}

let client;
async function handler(req, res) {
  const origin = req.headers.origin;
  if (ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Methods', 'POST'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).end(); }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'Too many plans in a short time. Wait ten minutes and try again.' });
  const { value, error } = validate(req.body);
  if (error) return res.status(400).json({ error });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'The AI is not set up yet.' });

  const messages = [{ role: 'user', content: ask(value) }];
  if (value.follow) messages.push({ role: 'assistant', content: JSON.stringify(value.previous) }, { role: 'user', content: FOLLOW[value.follow] });
  try {
    client = client || new Anthropic({ timeout: 25000, maxRetries: 1 });
    const msg = await client.messages.create({
      model: MODEL, max_tokens: MAX_TOKENS, system: SYSTEM, messages,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    });
    if (msg.stop_reason !== 'end_turn') return res.status(502).json({ error: 'The AI could not finish this plan.', reason: msg.stop_reason });
    const text = msg.content.find(b => b.type === 'text')?.text;
    const plan = cleanPlan(JSON.parse(text || 'null'));
    if (!plan || !plan.activities.length) return res.status(502).json({ error: 'The AI gave an empty plan.' });
    return res.status(200).json({ plan, model: MODEL });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'The AI is busy. Try again in a minute.' });
    if (e instanceof Anthropic.APIConnectionError) return res.status(504).json({ error: 'Could not reach the AI.' });
    if (e instanceof Anthropic.APIError) { console.error('assistant api', e.status, e.message); return res.status(502).json({ error: 'The AI had a problem.' }); }
    console.error('assistant', e); return res.status(500).json({ error: 'Something went wrong.' });
  }
}

module.exports = handler;
Object.assign(module.exports, { validate, cleanPlan, limited, GRADES, STRANDS, MINUTES, MATERIALS });

// Sound effects synthesised with Web Audio (no audio files) and Kenyan-voice selection for speech.
// Kept soft: every effect peaks well below speech so nothing startles a small child.

const SND = (() => {
  let ac, on = true;
  try { on = localStorage.getItem('enkaji-sound') !== 'off'; } catch {}
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; };

  // One enveloped oscillator note.
  function tone(f, t0, dur, { type = 'sine', vol = .12, slide = 0, attack = .008 } = {}) {
    const a = ctx(); if (!a || !on) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(t0, dur, { vol = .05, freq = 2000, q = 1 } = {}) {
    const a = ctx(); if (!a || !on) return;
    const len = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination); s.start(t);
  }
  const fx = {
    pop: () => { tone(520, 0, .12, { vol: .1, slide: 380 }); },
    tap: () => {}, // button taps are silent everywhere (owner's choice, 9 Dec 2026)
    step: () => { tone(880, 0, .06, { type: 'triangle', vol: .06 }); }, // a cow or calf taking a step in a game
    brick: () => { noise(0, .05, { vol: .08, freq: 1800, q: 3 }); tone(300, 0, .08, { type: 'square', vol: .03 }); },
    clink: () => { tone(2400, 0, .25, { type: 'sine', vol: .05 }); tone(3600, .01, .18, { vol: .03 }); },
    coin: () => { tone(1320, 0, .12, { type: 'square', vol: .035 }); tone(1980, .07, .3, { type: 'square', vol: .03 }); },
    // Low sawtooth with a falling glide through a lowpass reads as a gentle "mooo".
    moo: () => {
      const a = ctx(); if (!a || !on) return;
      const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(175, t + .25); o.frequency.linearRampToValueAtTime(120, t + .9);
      f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(900, t + .3); f.frequency.linearRampToValueAtTime(350, t + .9);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .12); g.gain.linearRampToValueAtTime(.0001, t + 1);
      o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + 1.05);
    },
    bleat: () => { [0, .12, .24].forEach(d => tone(520, d, .11, { type: 'triangle', vol: .05, slide: -60 })); },
    bell: () => { tone(660, 0, .9, { vol: .05 }); tone(990, 0, .7, { vol: .03 }); }, // cow bell / enkorkor
    yes: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .3, { type: 'triangle', vol: .08 })); },
    no: () => { tone(330, 0, .16, { type: 'triangle', vol: .06 }); tone(262, .14, .22, { type: 'triangle', vol: .06 }); },
    cheer: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .06, .5, { type: 'triangle', vol: .06 })); noise(.1, .5, { vol: .025, freq: 3000, q: .5 }); },
    drumHi: () => { tone(300, 0, .16, { vol: .12, slide: -80 }); noise(0, .05, { vol: .03, freq: 2200 }); },
    drum: () => { tone(110, 0, .25, { vol: .14, slide: -50 }); noise(0, .08, { vol: .03, freq: 600 }); },
    whoosh: () => { noise(0, .3, { vol: .03, freq: 900, q: .7 }); },
  };
  // Story music bed: soft kalimba-like plucks in D major pentatonic at 96 bpm, a low drum pulse
  // and a light shaker. Layers enter one per bar (no startling jump), and the bed ducks while
  // anyone is speaking so the narrator always sits on top.
  let bed = null;
  function music(on) {
    if (!on) { if (bed) { clearInterval(bed.iv); const a = ctx(); if (a) bed.g.gain.setTargetAtTime(0, a.currentTime, .3); bed = null; } return; }
    const a = ctx(); if (!a || bed || !SND_ON()) return;
    const g = a.createGain(); g.gain.value = 0; g.connect(a.destination); g.gain.setTargetAtTime(1, a.currentTime, 1.2);
    const pluck = (f, t, v) => { const o = a.createOscillator(), o2 = a.createOscillator(), e = a.createGain(); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .005); e.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(e); o2.connect(e); e.connect(g); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1); };
    const D = [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3];
    const melody = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 3, 4, 6, 5, 4, 2]; // two bars of eighths, resolves home
    const bass = [146.8, 146.8, 110, 123.5]; // D D A B, one per bar
    const eighth = 60 / 96 / 2; let n = 0, next = a.currentTime + .1;
    bed = { g, iv: setInterval(() => {
      const duck = voiceBusy() ? .35 : 1; // the music dips under any voice: Sanau, Mama or the phone
      g.gain.setTargetAtTime(duck, a.currentTime, .25);
      while (next < a.currentTime + .25) {
        const bar = Math.floor(n / 8);
        pluck(D[melody[n % 16]], next, .035);
        if (bar >= 1 && n % 8 === 0) { const o = a.createOscillator(), e = a.createGain(); o.frequency.value = bass[bar % 4]; e.gain.setValueAtTime(0, next); e.gain.linearRampToValueAtTime(.06, next + .02); e.gain.exponentialRampToValueAtTime(.0001, next + 1.6); o.connect(e).connect(g); o.start(next); o.stop(next + 1.7); }
        if (bar >= 2 && n % 2 === 1) { const len = a.sampleRate * .05, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); const src = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain(); src.buffer = b; f.type = 'highpass'; f.frequency.value = 5000; e.gain.value = .012; src.connect(f).connect(e).connect(g); src.start(next); }
        n++; next += eighth;
      }
    }, 80) };
  }
  const SND_ON = () => on;
  const FX_MS = { yes: 520, cheer: 760, moo: 1000, bleat: 380, bell: 700, no: 380, coin: 380, clink: 260, whoosh: 300 };
  let fxUntil = 0;
  return {
    music: v => { try { music(v); } catch {} },
    // Each effect notes how long it rings, so speech can wait for it instead of talking over it.
    play: k => { try { if (fx[k] && on) { fx[k](); fxUntil = Math.max(fxUntil, performance.now() + (FX_MS[k] || 150)); } } catch {} },
    get quietIn() { return Math.max(0, fxUntil - performance.now()); },
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('enkaji-sound', on ? 'on' : 'off'); } catch {} if (!on) { stopSpeech(); music(false); } return on; },
  };
})();

// ---------- Mama's Voice: real recordings of Maa words, stored on this device (IndexedDB) ----------
const REC = (() => {
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('enkaji-voice', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('clips', mode), q = fn(t.objectStore('clips')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  const cache = {};
  let keys = new Set();
  const ready = (async () => { try { keys = new Set(await tx('readonly', s => s.getAllKeys())); } catch {} })();
  return {
    ready, has: k => keys.has(k),
    async play(k) {
      if (!keys.has(k)) return false;
      try {
        if (!cache[k]) cache[k] = URL.createObjectURL(await tx('readonly', s => s.get(k)));
        return await playVoice(cache[k]);
      } catch { return false; }
    },
    // Records up to `ms` milliseconds from the microphone and saves it under key k.
    async record(k, ms = 3000) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream), parts = [];
      mr.ondataavailable = e => parts.push(e.data);
      const done = new Promise(r => mr.onstop = r);
      mr.start(); setTimeout(() => mr.state !== 'inactive' && mr.stop(), ms);
      await done; stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(parts, { type: mr.mimeType || 'audio/webm' });
      await tx('readwrite', s => s.put(blob, k)); keys.add(k); delete cache[k];
      return true;
    },
    async remove(k) { await tx('readwrite', s => s.delete(k)); keys.delete(k); delete cache[k]; },
  };
})();

// ---------- One voice channel ----------
// Only one voice ever speaks: starting any clip or phone speech stops whatever was speaking before.
let voiceAudio = null;
// Tells the talking animation (talk-anim.js) when a voice starts and stops.
const voiceEvt = (state, who, audio) => dispatchEvent(new CustomEvent('enkaji:voice', { detail: { state, who, audio } }));
const VOICE_KEY_WHO = k => /^c_/.test(k) ? 'child' : 'sanau';
function newVoice(src, who) {
  const a = voiceAudio = src instanceof HTMLMediaElement ? src : new Audio(src);
  a.addEventListener('playing', () => voiceEvt('start', who, a));
  ['ended', 'pause', 'error'].forEach(t => a.addEventListener(t, () => voiceEvt('end', who, a)));
  return a;
}
function playVoice(src) {
  stopSpeech();
  const a = newVoice(src, 'sanau');
  return a.play().then(() => a, () => { if (voiceAudio === a) voiceAudio = null; return false; });
}
function voiceBusy() {
  if (voiceAudio && !voiceAudio.paused && !voiceAudio.ended) return true;
  try { return window.EnkajiApp ? EnkajiApp.speaking() : !!(window.speechSynthesis && speechSynthesis.speaking); } catch { return false; }
}

// Sanau's recorded script lines: look up a line by its exact text.
let LINE_BY_TEXT = null;
function lineKey(text) {
  if (typeof VOICE_SCRIPT === 'undefined' || typeof SANAU_LINES === 'undefined' || !SANAU_LINES.size) return null;
  if (!LINE_BY_TEXT) {
    LINE_BY_TEXT = {};
    VOICE_SCRIPT.forEach(p => p.lines.forEach(([k, t]) => { LINE_BY_TEXT[t] = k; }));
    if (typeof STORIES !== 'undefined') STORIES.forEach(s => s.pages.forEach((p, i) => { LINE_BY_TEXT[p.en] = STORY_LINE_KEY(s.id, i, 'en'); LINE_BY_TEXT[p.sw] = STORY_LINE_KEY(s.id, i, 'sw'); }));
  }
  let k = LINE_BY_TEXT[text];
  if (window.MAA_MODE) {
    // Maa mode plays Sanau's Maa version. A longer game line gets the Maa of the script line inside it.
    if (!k) { const t = Object.keys(LINE_BY_TEXT).find(t => t.length > 8 && text.includes(t)); k = t && LINE_BY_TEXT[t]; }
    const m = k && (MAA_OF[k] || k.replace(/_(en|sw)$/, '')) + '_maa';
    if (m && SANAU_LINES.has(m)) return m;
  }
  return k && SANAU_LINES.has(k) ? k : null;
}
// The recorded clip for this exact text from Sanau or the child (voice/clips.js), by who is speaking now.
// speak.who is 'child' while Naserian hosts a game or a child's line is tapped, else 'sanau'.
function clipKey(text) {
  if (typeof VOICE_CLIPS === 'undefined') return null;
  const ks = [VOICE_CLIPS[speak.who === 'child' ? 'child' : 'sanau'][text]].filter(Boolean);
  // Maa mode: only a Maa take will do.
  return (window.MAA_MODE ? ks.map(k => VOICE_CLIPS.maa[k]).find(Boolean) : ks[0]) || null;
}
// Plays Sanau's (or the child's) clip for this text if recorded. Returns true if it is playing.
function playLine(text, onend, retry) {
  // The speaker's own take, then Sanau's older clips. (Joined lines below may borrow the other speaker's take.)
  const k = clipKey(text) || lineKey(text); if (!k || !SND.on) return false;
  stopSpeech();
  const a = newVoice(`voice/${k}.mp3`, VOICE_KEY_WHO(k));
  let done = false; const fin = () => { if (!done) { done = true; onend && onend(); } };
  // A missing or broken clip falls back to the phone voice (and is not tried again).
  const fail = () => { if (done) return; done = true; SANAU_LINES.delete(k); if (typeof VOICE_CLIPS !== 'undefined') { VOICE_CLIPS.drop(k); } retry ? retry() : onend && onend(); };
  a.onended = fin; a.onerror = fail;
  // play() also rejects when a newer line cuts this one off (AbortError) or the browser blocks sound
  // before the first tap (NotAllowedError). Neither means the clip is broken: never retry it in the phone voice.
  a.play().catch(e => {
    if (voiceAudio !== a || (e && (e.name === 'AbortError' || e.name === 'NotAllowedError'))) { if (voiceAudio === a) fin(); else done = true; return; }
    fail();
  });
  return true;
}

// ---------- Joined lines: a changing sentence spoken from Sanau's recorded pieces ----------
// "Mama needs 34 sticks for the fire." -> mama needs | thirty | four | sticks for the fire. Longest recorded piece wins.
// Returns the clip keys, or null when any part is not recorded yet (the phone voice is used instead).
let PIECES = null; const CPIECES = {};
const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// 345 -> three hundred and forty five (British/Kenyan "and"). Up to 999, enough for the labs (500 cm).
const numWords = n => n <= 20 ? [EN_NUM[n]] : n < 100 ? [EN_TENS[Math.floor(n / 10)], ...(n % 10 ? [EN_NUM[n % 10]] : [])]
  : [EN_NUM[Math.floor(n / 100) % 10], 'hundred', ...(n % 100 ? ['and', ...numWords(n % 100)] : [])];
console.assert(numWords(345).join(' ') === 'three hundred and forty five' && numWords(500).join(' ') === 'five hundred' && numWords(17)[0] === 'seventeen', 'numWords');
function composeKeys(text) {
  if (typeof VOICE_SCRIPT2 === 'undefined' || typeof SANAU_LINES === 'undefined') return null;
  if (!PIECES) {
    PIECES = new Map();
    const add = (t, k) => { if (SANAU_LINES.has(k) || (typeof SANAU !== 'undefined' && SANAU.has(k))) PIECES.set(VOICE_WORDS(t).join(' '), k); };
    VOICE_SCRIPT.forEach(p => p.lines.forEach(([k, t]) => add(t, k)));
    VOICE_SCRIPT2.forEach(p => p.lines.forEach(t => add(t, VOICE_KEY2(t))));
  }
  // A sentence is said by one voice only: the speaker's own pieces if they cover it, else the other speaker's.
  // Sanau's pieces are her older clips plus her new takes; the child's are the child's takes.
  if (typeof VOICE_CLIPS !== 'undefined' && !CPIECES.sanau) {
    const m = w2 => Object.entries(VOICE_CLIPS[w2]).map(([t, k]) => [VOICE_WORDS(t).join(' '), k]);
    CPIECES.sanau = new Map([...PIECES, ...m('sanau')]); CPIECES.child = new Map(m('child'));
  }
  const who = speak.who === 'child' ? 'child' : 'sanau';
  const sets = CPIECES.sanau ? [CPIECES[who], CPIECES[who === 'child' ? 'sanau' : 'child']] : [PIECES];
  const w = VOICE_WORDS(text).flatMap(x => /^\d+$/.test(x) ? numWords(+x) : [x]);
  for (const P of sets) { const keys = P.size && cover(w, P); if (keys) return keys; }
  return null;
}
// Longest recorded piece first; null when any word is not covered.
function cover(w, P) {
  const keys = [];
  for (let i = 0; i < w.length;) {
    let hit = 0;
    for (let n = Math.min(12, w.length - i); n > 0 && !hit; n--) { const k = P.get(w.slice(i, i + n).join(' ')); if (k) { keys.push(k); hit = n; } }
    if (!hit) return null;
    i += hit;
  }
  return keys.length ? keys : null;
}
console.assert(String(cover(['a', 'b', 'c'], new Map([['a b', 1], ['c', 2], ['a', 3]]))) === '1,2' && cover(['x'], new Map()) === null, 'cover');
// Plays clips one after another on the voice channel. Any new speech (stopSpeech) ends the sequence.
function playSeq(keys, onend) {
  stopSpeech(); const gen = ++playSeq.gen; let i = 0;
  const pre = keys.map(k => { const a = new Audio(`voice/${k}.mp3`); a.preload = 'auto'; return a; });
  const next = () => {
    if (gen !== playSeq.gen) return;
    if (i >= keys.length) { voiceAudio = null; onend && onend(); return; }
    const k = keys[i], a = newVoice(pre[i++], VOICE_KEY_WHO(k));
    a.onended = next; a.onerror = next; a.play().catch(next);
  };
  next(); return true;
}
playSeq.gen = 0;

// Stop any speech: the browser's, or Android's when running inside the app.
function stopSpeech() {
  playSeq.gen++;
  try { if (voiceAudio) { voiceAudio.onended = voiceAudio.onerror = null; voiceAudio.pause(); voiceAudio = null; } } catch {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch {} try { window.EnkajiApp && EnkajiApp.stop(); } catch {} }

// Play Sanau's recorded clip for a Maa word, if there is one. Resolves to the Audio, or false.
function playSanau(k) {
  if (typeof SANAU === 'undefined' || !SANAU.has(k) || !SND.on) return Promise.resolve(false);
  return playVoice(`voice/${k}.mp3`);
}

// ---------- Kenyan voices ----------
// Edge and some Android phones ship Kenyan voices (en-KE, sw-KE). Maa has no voice anywhere,
// so Maa words are spoken by the Swahili voice using a Swahili-style respelling (see MAA in data.js).
const VOICE = (() => {
  let list = [];
  const load = () => { list = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
  if (window.speechSynthesis) { load(); speechSynthesis.onvoiceschanged = load; }
  const by = langs => {
    for (const l of langs) {
      const m = list.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l.toLowerCase()));
      if (m.length) return m.find(v => /natural|online|google/i.test(v.name)) || m[0];
    }
    return null;
  };
  return {
    // East African voices only: never a British, American or other western voice. English falls back to
    // a Swahili voice, which reads English with an East African accent.
    pick: lang => lang === 'sw' ? by(['sw-KE', 'sw-TZ', 'sw-UG', 'sw']) : by(['en-KE', 'sw-KE', 'en-TZ', 'en-UG', 'sw-TZ', 'sw']),
    kenyan: lang => { const v = VOICE.pick(lang); return !!v && /(-KE|^sw)/i.test(v.lang.replace('_', '-')); },
    label() {
      const e = VOICE.pick('en'), s = VOICE.pick('sw');
      return { en: e ? e.name.replace(/Microsoft |Online |\(Natural\)| - .*$/g, '').trim() + ' (' + e.lang + ')' : 'none', sw: s ? s.name.replace(/Microsoft |Online |\(Natural\)| - .*$/g, '').trim() + ' (' + s.lang + ')' : 'none' };
    },
  };
})();

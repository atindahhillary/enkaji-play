// Builds the Sanau and child recording scripts (HTML, printed to PDF) and voice/lines.json (spoken text -> clip key).
// Usage: node tools/voice-inventory.js . inv.json && node tools/voice-crawl.js crawl.json && node tools/voice-script.js . inv.json <outDir> crawl.json
const fs = require('fs'), path = require('path');
const [site, invFile, out, crawlFile] = process.argv.slice(2);
const crawl = crawlFile ? JSON.parse(fs.readFileSync(crawlFile, 'utf8')) : { lines: [], team: {} };
const inv = JSON.parse(fs.readFileSync(invFile, 'utf8'));
const W = t => (t.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || []);
const X = t => 'x_' + W(t).join('_'); // same key rule as VOICE_KEY2 in voicelines.js
const have = new Set(fs.readdirSync(path.join(site, 'voice')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));

// line: { key, text, lang: 'en+maa' | 'en' | 'sw' | 'maa', note, where }
const S = [], C = []; // Sanau parts, child parts
const part = (arr, title, intro) => { const p = { title, intro, lines: [] }; arr.push(p); return p; };
const seen = new Set();
const norm = t => W(t).join(' '), seenText = new Set(); // one clip per text and voice
// Lines Sanau already recorded (rounds 1 and 2) are never asked for again, whatever key a new feature gives them.
{ const ctx = {}; require('vm').runInNewContext(fs.readFileSync(path.join(site, 'voicelines.js'), 'utf8') + ';this.V=VOICE_SCRIPT;this.V2=VOICE_SCRIPT2;this.K2=VOICE_KEY2', ctx);
  ctx.V.forEach(pp => pp.lines.forEach(([k, t]) => { if (have.has(k)) seenText.add('s:' + norm(t)); }));
  ctx.V2.forEach(pp => pp.lines.forEach(t => { if (have.has(ctx.K2(t))) seenText.add('s:' + norm(t)); })); }
// Kiswahili words and syllables (the Silabi game and a few game lines). A line made only of these is Kiswahili.
const SW = new Set(('ma ba ji ju a mo to shu ka ngo mbu zi fa li hi ndi sha nga ki ko mbe pi lo ne ru se wa bo mama baba maji jua moto shuka ngoma mbuzi tofali mahindi shanga kikombe '
  + 'hesabu tena sikiliza jenga neno vijiti na hiyo ni tafadhali tafuta moja mbili tatu nne tano sita saba nane tisa kumi ishirini thelathini arobaini hamsini sitini sabini themanini tisini').split(' '));
const isSw = t => W(t).length > 0 && W(t).every(w => SW.has(w)) && !/^(mama|baba)$/i.test(t.trim());
const add = (p, key, text, lang, where, note) => {
  const tk = (key.startsWith('c_') ? 'c:' : 's:') + (lang === 'maa' ? 'maa:' : '') + norm(text);
  if (have.has(key) || seen.has(key) || seenText.has(tk)) return;
  seen.add(key); seenText.add(tk); p.lines.push({ key, text, lang, where, note });
};
// Key for a longer line: its first words plus a short hash, so it stays readable and unique.
const K = (t, pre = '') => {
  const w = W(t); if (w.length <= 10) return pre + 'x_' + w.join('_');
  let h = 0; for (const c of norm(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pre + 'u_' + w.slice(0, 6).join('_') + '_' + h.toString(36).slice(0, 5);
};

// ================= SANAU =================
let p = part(S, 'Home and Mama pages', 'These play when Mama or a visitor taps a Listen button. Say each in Kenyan English, then in Maa.');
add(p, 'n_home_hook', 'Supa! Takwenya! Every enkaji is a classroom. Six bricks, five minutes a day, and the best teacher a child will ever have: Mama. Games, stories and activities in Maa and English. No reading needed.', 'en+maa', 'Home page, Listen', 'Wording changed: "Maa, Swahili and English" becomes "Maa and English".');
add(p, 'n_role_mama', 'Mama. Picture and voice guides for teaching at home.', 'en+maa', 'Home, Mama card');
add(p, 'n_role_leader', 'Facilitator training sessions.', 'en+maa', 'Home, Facilitator card');
add(p, 'n_mama_hero', "Takwenya Mama! You are your child's first and best teacher. You do not need to read to teach. Look at the pictures, press the listen button, and play together for five minutes every day.", 'en+maa', 'Mama page, top');
add(p, 'n_mama_together', 'Play together on the phone. Sit with your child. Sort the harvest, milk the cow, and play the drum. Then play the same game with real beans, cups and a tin drum.', 'en+maa', 'Mama page');
add(p, 'n_mama_choose', 'Choose your child. Little One is three to five years. School Starter is six to eight years.', 'en+maa', 'Mama page');
add(p, 'n_impact', "In the Maasai Mara, 96.8 percent of mothers cannot read. Only 40 percent take part in their children's learning at public schools. Girls are married from as young as 17. Early marriage, the need for a husband's consent, and clan politics keep mothers out of school life. Our play-based programme starts closing the gap, making literacy equitable and accessible, as a first step to empowering indigenous women.", 'en', 'Impact box', 'Say "ninety-six point eight percent".');
add(p, 'n_install_android', 'Open this page in Chrome. Tap the menu with three dots at the top right. Then tap Install app, or Add to Home screen.', 'en+maa', 'Install help, Android phones');
add(p, 'n_install_iphone', 'Open this page in Safari. Tap the share button. Then tap Add to Home Screen.', 'en+maa', 'Install help, iPhone');
inv.moments.forEach((t, i) => add(p, `n_moment_${i + 1}`, t, 'en+maa', 'Mama page, everyday moments'));
inv.greet.forEach((t, i) => add(p, `n_greet_${i + 1}`, t, 'en+maa', 'Mama page, how we greet in Maa'));
inv.phrases.filter(x => !x.maa).forEach((x, i) => add(p, `n_phrase_${i + 1}`, x.en, 'en+maa', 'Mama page, phrases', `Kiswahili on screen: "${x.sw}". Give the Maa way to say it.`));

p = part(S, 'The six brick colours in English', 'Short words. Sanau already recorded the Maa colours.');
inv.bricks.forEach(b => add(p, X(b.name), b.name, 'en', 'Brick Play, tap a brick'));

p = part(S, 'Names of activities, labs and stories', 'Said when Mama taps a card, and at the start of each page. Say it in English, then in Maa.');
inv.activities.forEach(a => add(p, K(a.t), a.t, 'en+maa', 'Activity title'));
inv.labs.forEach(l => add(p, K(l.t), l.t, 'en+maa', 'Lab title'));
inv.stories.forEach(s => add(p, K(s.t), s.t, 'en+maa', 'Story title'));
inv.modules.forEach(m => add(p, K(m.t), m.t, 'en', 'Training module title'));

p = part(S, 'Activities for Mama and child', 'Each activity has steps and questions. Read slowly, like talking to a mother sitting with her child. Then say it in Maa.');
inv.activities.forEach(a => {
  a.steps.forEach((t, i) => add(p, `n_act_${a.id}_${i + 1}`, t, 'en+maa', `Activity: ${a.t}, step ${i + 1}`));
  a.ask.forEach((t, i) => add(p, `n_act_${a.id}_q${i + 1}`, t, 'en+maa', `Activity: ${a.t}, question`));
});

p = part(S, 'Hands-on Labs', 'The story, the building steps, what happened and the challenge. Then say it in Maa.');
inv.labs.forEach(l => {
  add(p, `n_lab_${l.id}_scene`, l.scene, 'en+maa', `Lab: ${l.t}, story`);
  l.build.forEach((t, i) => add(p, `n_lab_${l.id}_b${i + 1}`, t, 'en+maa', `Lab: ${l.t}, build step ${i + 1}`));
  add(p, `n_lab_${l.id}_explain`, l.explain, 'en+maa', `Lab: ${l.t}, explain`);
  add(p, `n_lab_${l.id}_elab`, l.elaborate, 'en+maa', `Lab: ${l.t}, challenge`);
});

p = part(S, 'Lab results (short pieces, English only)', 'The app joins these pieces with numbers, so read each piece on its own. Say units in full: cm = "centimetres", kg = "kilograms", ml = "millilitres".');
['It rolled right off the tape, more than 500 cm!', 'It rolled', 'cm along the ground.', 'Lifted! It took a', 'kg pull, and you pulled', 'metres of rope.',
  'Too heavy! It needs a', 'kg pull. Try another way to pull.', 'Balanced! Well done.', 'Not balanced yet. Move someone nearer or further from the middle.',
  'Over budget! That bridge costs', 'shillings. Choose a cheaper material or shape.', 'Crash! It held', 'cows, then broke. The toy cows fell in the river.',
  'Amazing! It held all', 'cows and did not break.', 'Dry! Only', 'ml of water got inside the enkaji.', 'Drip, drip!',
  'Bug! The calf bumped into something. Fix your code and run again.', 'Not home yet. Add more steps or fix one.', 'Home!', 'blocks moved the calf', 'steps.',
].forEach(t => add(p, X(t), t, 'en', 'Labs, result'));

p = part(S, "Game lines for Mama, Koko and Ruth", 'These are the games where Mama, Koko or Ruth is the host. Say it in English, then in Maa.');
[['Eeh! A perfect copy.', 'Copy the Model'],
  ['Look at the herd this morning. Now they come home.', 'Count the Cattle'], ['Oh no! Which cow did not come home?', 'Count the Cattle'], ['That one is home. Look again!', 'Count the Cattle'],
  ['Count again, touch each cow.', 'Count the Cattle'], ['cows are home.', 'Count the Cattle'],
  ...['brown', 'white', 'black', 'red', 'grey'].map(c => [`You found the ${c} cow!`, 'Count the Cattle']),
  ['I am making a collar for the ceremony.', 'Bead Patterns'], ['The pattern goes round and round.', 'Bead Patterns'],
  ['Say the pattern out loud with me.', 'Bead Patterns'], ['Make your own collar. Every collar is beautiful!', 'Bead Patterns'], ['Show your collar to Mama!', 'Bead Patterns'],
  ['Go to Talek market and find the shuka!', 'Colour Hunt'], ['Please find the', 'Colour Hunt (then a colour, then "shuka")'], ['shuka', 'Colour Hunt'], ['That is', 'Colour Hunt, Harvest'],
  ['Here is your coin back.', "Ruth's Market"], ['Now press Pay Ruth.', "Ruth's Market"], ['Pay me the exact money, please.', "Ruth's Market"], ['Not enough. You need', "Ruth's Market"], ['more.', "Ruth's Market"], ['Too much!', "Ruth's Market"],
  ['That is beans. Find the beans basket.', 'Sort the Harvest'], ['That is maize. Find the maize basket.', 'Sort the Harvest'], ['That is stones. Find the stones basket.', 'Sort the Harvest'],
  ['Now count them again with Mama!', 'Sort the Harvest'], ['beans', 'Sort the Harvest'], ['maize', 'Sort the Harvest'], ['stones', 'Sort the Harvest'],
  ['Mama needs', 'Milking Time, Firewood'], ['cup of milk.', 'Milking Time'], ['cups of milk.', 'Milking Time'], ['Tap the cow to fill each cup. Then press stop.', 'Milking Time'],
  ['Exactly! You stopped at the right time!', 'Milking Time'], ['Not yet. We need', 'Milking Time'], ['Too many! Mama asked for', 'Milking Time'], ['Pour some back.', 'Milking Time'],
  ['Which cup has more milk?', 'Milking Time'], ['Which cup has less milk?', 'Milking Time'], ['Yes! That cup has more milk.', 'Milking Time'], ['Yes! That cup has less milk.', 'Milking Time'], ['Look again. Compare the milk.', 'Milking Time'],
  ['Almost!', 'Drum Echo'], ['You played it just like Mama!', 'Drum Echo'],
  ['sticks for the fire.', "Mama's Firewood"], ['Use bundles of ten and single sticks.', "Mama's Firewood"], ['tens and', "Mama's Firewood"], ['ones make', "Mama's Firewood"], ['ones.', "Mama's Firewood"], ['is', "Mama's Firewood, Market"],
  ['Not enough yet.', "Mama's Firewood"], ['Too many sticks!', "Mama's Firewood"],
  ['Karibu!', "Ruth's Market"], ['shillings.', "Ruth's Market"],
].forEach(([t, g]) => add(p, X(t), t, /^[a-z]/.test(t) || !/[.!?]$/.test(t) ? 'en' : 'en+maa', g)); // a piece with no full stop is joined to others: English only

p = part(S, 'Market things (English)', 'Ruth sells these. One word or two at a time.');
['sweet, pipi', 'onion', 'tomato', 'mandazi', 'banana', 'salt', 'egg', 'tea leaves', 'roast maize', 'cup of milk', 'cup of sugar'].forEach(t => add(p, X(t), t, 'en', "Ruth's Market"));
p = part(S, 'Colours in English (cows and cloth)', '');
['red', 'orange', 'green', 'blue', 'sky blue', 'yellow', 'white', 'black', 'brown', 'grey'].forEach(t => add(p, X(t), t, 'en', 'Colour Hunt, Count the Cattle'));

const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const TENS = ['thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
p = part(S, 'Numbers in English', 'Say each number on its own, clearly, with a short pause between.');
[...EN_NUM, ...TENS, 'hundred', 'and', 'point'].forEach(t => add(p, X(t), t, 'en', 'Games and labs, joined with other pieces'));
p = part(S, 'Maa numbers 11 to 100 (only if Sanau is happy to)', 'Sanau already recorded Nabo to Tomon (1 to 10). With these, the cattle, herd and firewood games can count past ten in Maa. Please also write the spelling.');
['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', ...TENS, 'one hundred'].forEach((t, i) => add(p, `maa_n_${t.replace(' ', '')}`, t, 'maa', 'Maa numbers', 'Say the Maa number only.'));

p = part(S, 'Kiswahili word building (Silabi game only)', 'This one game teaches Kiswahili reading, so it stays in Kiswahili. Say each syllable short and clear.');
['Jenga neno:', 'Build the word for this picture. Tap the syllables in order.'].forEach((t, i) => add(p, i ? X(t) : X(t), t, i ? 'en+maa' : 'sw', 'Silabi za Nyumbani'));
['mama', 'baba', 'maji', 'jua', 'moto', 'shuka', 'ngoma', 'mbuzi', 'tofali', 'mahindi', 'shanga', 'kikombe'].forEach(t => add(p, X(t), t, 'sw', 'Silabi, whole word'));
['ma', 'ba', 'ji', 'ju', 'a', 'mo', 'to', 'shu', 'ka', 'ngo', 'mbu', 'zi', 'fa', 'li', 'hi', 'ndi', 'sha', 'nga', 'ki', 'ko', 'mbe'].forEach(t => add(p, X(t), t, 'sw', 'Silabi, syllable'));

p = part(S, 'Facilitator training (English only)', 'Facilitators read English, so no Maa is needed here. A calm teaching voice.');
inv.modules.forEach((m, mi) => m.ideas.forEach((t, i) => add(p, `n_mod_${mi + 1}_${i + 1}`, t, 'en', `Training: ${m.t}`)));

// ================= CHILD =================
p = part(C, 'Naserian says hello', 'Naserian is the girl on the screen. The child is her voice. Sanau (or the parent) says each line first, the child copies it. Keep it playful.');
add(p, 'c_role_child', 'I want to play! Let us go to the games!', 'en+maa', 'Home page, child card', 'New wording for the child card (was "A child wants to play. Go to the games.").');
add(p, 'c_letsplay', 'Let us play and learn!', 'en+maa', 'Start of Naserian games');
add(p, 'c_iko', 'Iko!', 'maa', 'Reply when Mama says Takwenya');
add(p, 'c_ipa', 'Ipa!', 'maa', 'Reply when someone says Supa');
add(p, 'c_supa', 'Supa!', 'maa', 'Greeting');

p = part(C, 'Code the Cow (Naserian)', 'Short and excited.');
[['The cow is thirsty! Give her steps to reach the water.', 'en+maa'], ['Watch out for trees!', 'en+maa'], ['Pole! A bug. Fix the code and run again.', 'en+maa'],
  ['The cow is still thirsty. Add more steps.', 'en+maa'], ['Your code worked! That is what programmers do!', 'en+maa']].forEach(([t, l]) => add(p, 'c_' + X(t).slice(2), t, l, 'Code the Cow'));

p = part(C, 'Letter Sounds (Naserian)', 'Say the letter SOUND, not the letter name: "c" is "k-k", "m" is "mmm". Sanau or the parent shows how.');
['Which picture starts with the letter', 'Find the picture that starts with the letter', 'That is', 'starts with', 'Yes!', 'is for'].forEach(t => add(p, 'c_' + X(t).slice(2), t, 'en', 'Letter Sounds, joined with a letter and a word'));
['C', 'G', 'H', 'T', 'D', 'M', 'B', 'S', 'W', 'F', 'L'].forEach(t => add(p, 'c_' + X(t).slice(2), t, 'en', 'Letter sound'));
['cow', 'goat', 'hut', 'tree', 'drum', 'maize', 'beads', 'sun', 'water', 'fire', 'cup', 'lamb'].forEach(t => add(p, 'c_' + X(t).slice(2), t, 'en', 'Picture word'));

p = part(C, 'The Herd Comes and Goes (Naserian)', 'The app joins these pieces with numbers.');
[['There are', 'en'], ['cows in the boma.', 'en'], ['more cows come home!', 'en'], ['cows go to the river to drink.', 'en'], ['How many cows are in the boma now?', 'en+maa'],
  ['Count the cows again.', 'en+maa'], ['plus', 'en'], ['take away', 'en'], ['is', 'en']].forEach(([t, l]) => add(p, 'c_' + X(t).slice(2), t, l, 'The Herd Comes and Goes'));

p = part(C, 'Counting', 'Counting in English, then Maa. The child counts as the cows come home.');
EN_NUM.forEach(t => add(p, 'c_' + X(t).slice(2), t, 'en', 'Herd game numbers'));
inv.numbers.forEach(n => add(p, `c_n${n.n}`, n.maa, 'maa', 'Maa counting'));

p = part(C, 'Cheers and praise', 'Big happy voice. These play when a child wins or tries again.');
[['Yay! Sidai oleng!', 'maa'], ['Well done!', 'en+maa'], ['Try again, you can!', 'en+maa'], ['Your turn!', 'en+maa'], ['I did it!', 'en+maa'], ['Again! Again!', 'en+maa'], ['Wow!', 'en']].forEach(([t, l]) => add(p, 'c_' + X(t).slice(2), t, l, 'Wins and tries'));

p = part(C, 'Maa words a child knows', 'Single words. The child says them the way children at home say them.');
['Yeyo', 'Koko', 'Enkerai', 'Enkaji', 'Enkang', 'Enkare', 'Kule', 'Isaen', 'Enkashe', 'Inkishu', 'Enkiteng', 'Enkine', 'Enkerr', 'Tadua!', 'Ee', 'Ashe oleng'].forEach(t => add(p, 'c_maa_' + W(t).join('_'), t, 'maa', 'Maa word buttons'));
inv.bricks.forEach(b => add(p, 'c_colour_' + b.k, { r: 'Olonyokie', o: 'Oloyara', g: 'Olonyori', b: 'Olpus', p: 'Olpus onuko', y: 'Osigitoi' }[b.k] + ' (' + b.name + ')', 'maa', 'Brick colours'));

// ================= the new team work and every page (from tools/voice-crawl.js) =================
const T = crawl.team || {};
const mlang = t => isSw(t) ? 'sw' : !/[.!?]$/.test(t) ? 'en' : 'en+maa'; // joining pieces (no full stop) are English only
const teamPart = (arr, title, intro, list, who) => {
  const p = part(arr, title, intro);
  (list || []).filter(l => (l.who || 'sanau') === who && /[a-z]/i.test(l.text)).forEach(l => add(p, K(l.text, who === 'child' ? 'c_' : ''), l.text, mlang(l.text), l.where || title));
};
teamPart(S, 'Games with real things (Mama, Koko and Ruth)', 'The same games played with real beans, cups, stones and a tin drum. Say it in English, then in Maa.', T.unplugged, 'sanau');
teamPart(C, 'Games with real things (Naserian)', 'Naserian helps the child play with real things.', T.unplugged, 'child');
teamPart(S, 'Labs with local materials', 'Mama or the facilitator runs the lab step by step with the phone. Say it in English, then in Maa. Say units in full.', T['labs-offline'], 'sanau');
teamPart(S, 'Voice guide: what each page says', 'When the voice guide is on, each page greets Mama and says what to do there.', T.voiceguide, 'sanau');
// A line that only strings together lines already in the script (a title + "Step 1" + a step, or a game sentence
// made of pieces and numbers) is played as those clips joined, so it is not recorded again. Same idea as composeKeys.
const Wd = t => W(t).map(x => /^\d+$/.test(x) && +x <= 20 ? EN_NUM[+x] : x); // "Step 1" and "step one" match
const composable = t => {
  const known = new Set([...S, ...C].flatMap(pp => pp.lines.map(l => Wd(l.text).join(' '))).concat(EN_NUM, TENS, W(t).filter(x => /^\d+$/.test(x))));
  const w = Wd(t), ok = [true];
  for (let i = 0; i < w.length; i++) if (ok[i]) for (let j = i + 1; j <= w.length; j++) if (known.has(w.slice(i, j).join(' '))) ok[j] = true;
  return !!ok[w.length];
};
const fresh = l => !composable(l.text) && !seenText.has('c:' + norm(l.text));
p = part(S, 'Buttons, menus and cards', 'Tap once to hear, tap again to open. Short and clear, like naming a thing. Say it in English, then in Maa.');
add(p, 'x_step', 'Step', 'en', 'Listen to all steps: "Step" + number + the step');
crawl.lines.filter(l => l.kind !== 'listen button' && fresh(l)).forEach(l => add(p, K(l.text), l.text, 'en+maa', l.where));
p = part(S, 'Other Listen buttons', 'Listen buttons found on the pages that are not in an earlier part.');
crawl.lines.filter(l => l.kind === 'listen button' && fresh(l)).forEach(l => add(p, K(l.text), l.text, 'en+maa', l.where));
// Facilitator-only pages stay English.
S.forEach(pp => pp.lines.forEach(l => { if (/^(training|module|guide|cards)/i.test(l.where) && l.lang === 'en+maa') l.lang = 'en'; }));

// ================= recording sessions =================
// Sanau records the most-heard lines first (the order in the strategy). Activities are long, so they fill two sessions.
// Line numbers follow this order, so the full script, the simple reading script and the clip cutter all agree.
const SESSIONS = [
  [1, 'Game lines', ['Game lines for Mama, Koko and Ruth', 'Games with real things (Mama, Koko and Ruth)', 'Numbers in English', 'Market things (English)', 'Colours in English (cows and cloth)', 'The six brick colours in English']],
  [2, 'Buttons, pages and names', ['Voice guide: what each page says', 'Buttons, menus and cards', 'Home and Mama pages', 'Names of activities, labs and stories', 'Other Listen buttons']],
  [3, 'Activities, first half', ['Activities for Mama and child#1']],
  [4, 'Activities, second half', ['Activities for Mama and child#2']],
  [5, 'Labs, Kiswahili, Maa numbers and training', ['Hands-on Labs', 'Labs with local materials', 'Lab results (short pieces, English only)', 'Kiswahili word building (Silabi game only)', 'Maa numbers 11 to 100 (only if Sanau is happy to)', 'Facilitator training (English only)']],
];
{ const act = S.find(pp => pp.title === 'Activities for Mama and child'), half = Math.ceil(act.lines.length / 2);
  // split between two activities, never inside one
  let cut = half; while (cut < act.lines.length && act.lines[cut].key.split('_').slice(0, 3).join('_') === act.lines[cut - 1].key.split('_').slice(0, 3).join('_')) cut++;
  S.splice(S.indexOf(act), 1, { ...act, title: act.title + '#1', lines: act.lines.slice(0, cut) }, { ...act, title: act.title + '#2', lines: act.lines.slice(cut) }); }
const ordered = SESSIONS.flatMap(([n, name, titles]) => titles.map((t, i) => { const pp = S.find(x => x.title === t); if (!pp) throw new Error('no part ' + t); pp.session = i ? null : `Session ${n}: ${name}`; pp.title = pp.title.replace(/#\d$/, ''); return pp; }));
if (ordered.length !== S.length) throw new Error('a part is missing from SESSIONS: ' + S.filter(x => !ordered.includes(x)).map(x => x.title));
S.splice(0, S.length, ...ordered);
C.forEach((pp, i) => { pp.session = i ? null : 'One session (with breaks)'; });
for (const arr of [S, C]) { let n = 0; arr.forEach(pp => pp.lines.forEach(l => { l.no = ++n; })); }

// ================= output =================
const words = t => t.split(/\s+/).length;
const stats = parts => { let n = 0, clips = 0, w = 0; parts.forEach(p => p.lines.forEach(l => { n++; clips += l.lang === 'en+maa' ? 2 : 1; w += words(l.text) * (l.lang === 'en+maa' ? 2 : 1); })); return { n, clips, w, min: Math.round(w / 110) }; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LANG = { 'en+maa': 'English, then Maa', en: 'English only', sw: 'Kiswahili', maa: 'Maa only' };
function html(title, who, parts, howto) {
  let n = 0; const st = stats(parts);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>
  @page{size:A4;margin:16mm 15mm}body{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#222;font-size:12pt;line-height:1.45}
  h1{font-size:24pt;margin:0 0 4px;color:#B71C1C}h2{font-size:16pt;color:#0D47A1;border-bottom:3px solid #F57C00;padding-bottom:4px;margin-top:26px;break-after:avoid}
  .sub{color:#555;margin:0 0 14px}.box{background:#FFF3E0;border-left:5px solid #F57C00;padding:10px 14px;margin:12px 0;break-inside:avoid}
  .ln{display:grid;grid-template-columns:44px 1fr;gap:10px;padding:9px 0;border-bottom:1px solid #ddd;break-inside:avoid}
  .no{font-weight:800;font-size:15pt;color:#B71C1C}.say{font-size:14pt;font-weight:600}.meta{font-size:9pt;color:#666;margin-top:3px}
  .tag{display:inline-block;font-size:9pt;font-weight:700;padding:1px 7px;border-radius:9px;background:#E3F2FD;color:#0D47A1;margin-right:6px}
  .tag.maa{background:#FFEBEE;color:#B71C1C}.tag.sw{background:#E8F5E9;color:#1B5E20}.note{font-size:10pt;color:#6B5200;margin-top:3px}
  .w{border-bottom:1px dotted #999;height:20px;margin-top:6px;font-size:9pt;color:#999}ol li{margin:3px 0}
  h2.sess{break-before:page;background:#B71C1C;color:#fff;border:0;border-radius:8px;padding:8px 12px}
  </style></head><body>
  <h1>${title}</h1><p class="sub">Enkaji Play · voice of ${who} · ${st.n} lines, about ${st.clips} clips, roughly ${st.min} minutes of speaking</p>
  ${howto}
  ${parts.filter(p => p.lines.length).map(p => `${p.session ? `<h2 class="sess">${esc(p.session)}</h2>` : ''}<h2>${esc(p.title)}</h2>${p.intro ? `<p>${esc(p.intro)}</p>` : ''}${p.lines.map(l => { return `<div class="ln"><div class="no">${l.no}</div><div>
    <span class="tag ${l.lang === 'maa' ? 'maa' : l.lang === 'sw' ? 'sw' : ''}">${LANG[l.lang]}</span><div class="say">${esc(l.text)}</div>
    ${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}${l.lang === 'en+maa' ? '<div class="w">Maa (write it if you can)</div>' : ''}
    <div class="meta">${esc(l.where)} · file: ${l.key}</div></div></div>`; }).join('')}`).join('')}
  </body></html>`;
}
// The simple reading script: only what the reader needs, big and clear. Same line numbers as the full script.
function simple(title, parts, rules, cue) {
  const sessMin = []; let cur = null;
  parts.forEach(p => { if (p.session) sessMin.push(cur = { p, w: 0 }); p.lines.forEach(l => { cur.w += words(l.text) * (l.lang === 'en+maa' ? 2 : 1); }); });
  const mins = new Map(sessMin.map(s => [s.p, Math.max(2, Math.round(s.w / 110))]));
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>
  @page{size:A4;margin:14mm 14mm 16mm}body{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#1d1d1d;font-size:13pt;line-height:1.4;margin:0}
  h1{font-size:26pt;margin:0;color:#B71C1C}.rules{display:flex;gap:10px;margin:12px 0 6px}.rules div{flex:1;background:#FFF3E0;border-radius:12px;padding:10px 12px;font-weight:700;font-size:13pt;text-align:center}
  .rules b{display:block;font-size:22pt;color:#B71C1C}.tip{color:#444;margin:6px 0 0;font-size:12pt}
  .sess{break-before:page;background:#B71C1C;color:#fff;border-radius:10px;padding:10px 14px;margin:0 0 6px;font-size:18pt;font-weight:800}.sess.first{break-before:auto;margin-top:18px}.sess span{float:right;font-weight:600;font-size:13pt;padding-top:4px}
  h2{font-size:15pt;color:#0D47A1;margin:16px 0 4px;break-after:avoid}
  .l{display:grid;grid-template-columns:22px 52px 1fr;gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px solid #e3e3e3;break-inside:avoid}
  .bx{width:16px;height:16px;border:2px solid #888;border-radius:4px;align-self:center}.n{font-weight:800;font-size:17pt;color:#B71C1C;text-align:right}
  .t{font-size:17pt;font-weight:600}.c{display:block;font-size:11pt;font-weight:700;color:#0D47A1;margin-top:2px}.c.maa{color:#B71C1C}.c.en{color:#666}.note{display:block;font-size:11pt;color:#6B5200;font-weight:600}.in{margin:0 0 4px;color:#444;font-size:11.5pt}
  </style></head><body><h1>${title}</h1>${rules}
  ${parts.filter(p => p.lines.length).map(p => `${p.session ? `<div class="sess${p === parts.find(x => x.session) ? ' first' : ''}">${esc(p.session)}<span>about ${mins.get(p)} min</span></div>` : ''}<h2>${esc(p.title)}</h2>${p.intro ? `<p class="in">${esc(p.intro)}</p>` : ''}
  ${p.lines.map(l => `<div class="l"><div class="bx"></div><div class="n">${l.no}</div><div><span class="t">${esc(l.text)}</span>${cue(l)}${l.note && !/^(New wording|Wording changed)/.test(l.note) ? `<span class="note">${esc(l.note)}</span>` : ''}</div></div>`).join('')}`).join('')}
  </body></html>`;
}
const cueS = l => ({ 'en+maa': '<span class="c">➜ then say it in Maa</span>', en: '<span class="c en">English only</span>', maa: '<span class="c maa">Maa only</span>', sw: '<span class="c">Kiswahili</span>' })[l.lang];
const cueC = l => ({ 'en+maa': '<span class="c">Sanau says it, the child copies. Then the same in Maa.</span>', en: '<span class="c en">Sanau says it, the child copies</span>', maa: '<span class="c maa">Maa: Sanau says it, the child copies</span>', sw: '<span class="c">Kiswahili</span>' })[l.lang];
const rulesS = `<div class="rules"><div><b>1</b>Say the number</div><div><b>2</b>Say it in English</div><div><b>3</b>Say it in Maa</div></div>
<p class="tip">Slowly and warmly, like talking to a mother with her child. A mistake? Say the number again and read the whole line again. Tick the box when a line is done. One session at a time, with water and breaks.</p>`;
const rulesC = `<div class="rules"><div><b>1</b>Sanau says the number</div><div><b>2</b>Sanau says the line</div><div><b>3</b>The child copies it</div></div>
<p class="tip">A parent stays in the room and has signed the consent form. 10 to 15 minutes, then play, then a little more. Happy and natural is best. Keep the child's best try and tick the box.</p>`;
const howS = `<div class="box"><b>Ashe oleng, Sanau!</b> Your words, numbers, colours, game praise and all four stories are already in the app. This script covers everything else, so the phone's computer voice can be switched off for good.</div>
<h2>How to record</h2><ol>
<li>A quiet room with soft things around (a shuka on the wall, a mattress). No radio, no cows close by. The phone about one hand away from the mouth.</li>
<li>Record one part per file. Name the file by the part, for example <b>Sanau part 3.m4a</b>. Short sessions of about 20 minutes, with water.</li>
<li>For every line: say the <b>number</b>, wait a second, say it in <b>Kenyan English</b>, wait a second, then say it in <b>Maa</b>. The number lets us cut the clips without mistakes.</li>
<li>Speak warmly, a little slower than normal, like talking to a mother sitting with her child. If you make a mistake, say the number again and repeat the whole line.</li>
<li>Lines marked <b>English only</b> need no Maa. <b>Maa only</b> lines are Maa words. <b>Kiswahili</b> is only for the Silabi reading game.</li>
<li>If a sentence sounds strange in Maa, say it the way a mother would naturally say it. The meaning matters more than word for word.</li></ol>`;
const howC = `<div class="box"><b>For the adult helping the child.</b> The child does not need to read. You say each line, the child copies it. Keep the child's best try. Children get tired fast: 10 to 15 minutes, then play, then a little more.</div>
<h2>Before you start</h2><ol>
<li><b>Permission first.</b> A parent or guardian signs the consent form. The child's name and face are not used anywhere in the app or online. Only the voice is used, as "Naserian".</li>
<li>A parent stays in the room the whole time. The child can stop whenever they want.</li>
<li>Best voice: a girl of about 6 to 9 years who speaks Maa at home and some English.</li>
<li>Same quiet room as Sanau. Phone about one hand away. Record one part per file, for example <b>Naserian part 2.m4a</b>.</li>
<li>For each line: the adult says the <b>number</b> out loud, then the line in English, the child copies. For Maa lines, Sanau says the Maa and the child copies.</li>
<li>Happy and natural beats perfect. Little giggles are fine.</li></ol>`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'sanau.html'), html('Sanau: recording script, round 3', 'Sanau (Yeyo, Koko, Ruth and narrator)', S, howS));
fs.writeFileSync(path.join(out, 'child.html'), html("Naserian: child's recording script", 'a child (Naserian)', C, howC));
fs.writeFileSync(path.join(out, 'sanau-read.html'), simple('Sanau: reading script', S, rulesS, cueS));
fs.writeFileSync(path.join(out, 'child-read.html'), simple('Naserian: reading script', C, rulesC, cueC));
const man = { sanau: S.flatMap(p => p.lines.map(l => ({ no: l.no, key: l.key, lang: l.lang, text: l.text, where: l.where }))), child: C.flatMap(p => p.lines.map(l => ({ no: l.no, key: l.key, lang: l.lang, text: l.text, where: l.where }))) };
fs.writeFileSync(path.join(out, 'voice-manifest.json'), JSON.stringify(man, null, 1));
// voice/lines.json is what the app will look up once clips arrive: text -> key per voice; the Maa clip is <key>_maa.
const map = list => Object.fromEntries(list.filter(l => l.lang !== 'maa').map(l => [l.text, l.key]));
fs.writeFileSync(path.join(site, 'voice', 'lines.json'), JSON.stringify({ sanau: map(man.sanau), child: map(man.child) }));
// self-check: keys unique per voice
for (const [k, v] of Object.entries(man)) { const s = new Set(v.map(l => l.key)); if (s.size !== v.length) throw new Error(k + ' has duplicate keys: ' + v.map(l => l.key).filter((x, i, a) => a.indexOf(x) !== i)); }
const ss = stats(S), cs = stats(C);
console.log('sanau', ss, 'child', cs);

// The strategy page gets the real numbers, then all three are printed to PDF with the installed Edge.
const mins = ss.min + cs.min, oldKB = fs.readdirSync(path.join(site, 'voice')).filter(f => f.endsWith('.mp3')).reduce((a, f) => a + fs.statSync(path.join(site, 'voice', f)).size, 0) / 1024;
const fill = { DATE: new Date().toISOString().slice(0, 10), ROUTES: crawl.routes || 'all', S_N: ss.n, S_CLIPS: ss.clips, S_MIN: ss.min, S_SESS: Math.ceil(ss.min / 20), C_N: cs.n, C_CLIPS: cs.clips, C_MIN: Math.max(1, cs.min), MB: Math.round(oldKB / 1024 + mins * 0.36 * 1.3) }; // 48 kbps = 0.36 MB a minute, +30% pauses
fs.writeFileSync(path.join(out, 'strategy.html'), fs.readFileSync(path.join(__dirname, 'voice-strategy.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => fill[k] ?? m));
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
if (edge) for (const [f, pdf] of [['strategy', 'Enkaji-Play-voice-strategy'], ['sanau', 'Sanau-recording-script-round3'], ['child', 'Child-Naserian-recording-script'], ['sanau-read', 'Sanau-reading-script'], ['child-read', 'Child-Naserian-reading-script']]) {
  require('child_process').execFileSync(edge, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${path.resolve(out, pdf + '.pdf')}`, 'file:///' + path.resolve(out, f + '.html').replace(/\\/g, '/')], { stdio: 'ignore' });
  console.log('printed', pdf + '.pdf');
}

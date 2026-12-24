// Smoke test: load data+art in a VM and render every scene/avatar/build without a DOM.
const fs=require('fs'),vm=require('vm');const ctx={matchMedia:()=>({matches:false})};vm.createContext(ctx);
ctx.UNPLUGGED_MOUNT={};ctx.document={addEventListener(){}};for(const f of ['data.js','art.js','games.js','labs.js','sel.js'])vm.runInContext(fs.readFileSync(process.argv[2]+'/'+f,'utf8'),ctx);
const voiced=new Set(fs.readdirSync(process.argv[2]+'/voice').map(f=>f.replace('.mp3','')));ctx.voiced=voiced;
vm.runInContext(`for(const l of LABS){if(typeof l.mount!=='function'||!l.cols.length||!l.local.length||!l.build.length||l.predict.length<2)throw 'lab '+l.id}
for(const k of [...SANAU,...SANAU_LINES])if(!voiced.has(k))throw 'missing clip '+k;

for(const a of ACTIVITIES){if(!buildSVG(a.demo).includes('<svg'))throw a.id}

for(const s of STORIES){s.pages.forEach(p=>p.s()); if(!ACT[s.act])throw s.id}
for(const k in TILE_ART)TILE_ART[k]();for(const k in MAA)if(!MAA[k].w||!SANAU.has(k))throw 'maa '+k;if(Object.keys(GAME_MOUNT).length!==18)throw 'games';
avatarSVG({kind:'girl'});for(const f in FEEL)if(!selFace(f).includes('<svg'))throw 'face '+f;lambSVG();
for(const m of MODULES)for(const q of m.quiz)if(q.a>=q.o.length)throw 'quiz';
'all good: '+ACTIVITIES.length+' activities, '+STORIES.length+' stories'`,ctx);
console.log(vm.runInContext("'ok'",ctx));

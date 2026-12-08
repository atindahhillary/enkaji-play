// Lists the narration text in the site data (activities, labs, modules, stories...) for tools/voice-script.js.
// Usage: node tools/voice-inventory.js . inv.json
const vm=require('vm'),fs=require('fs'),D=process.argv[2];
const stub=new Proxy(function(){return stub},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':stub,apply:()=>stub,construct:()=>stub});
const ctx={console,window:{},document:stub,navigator:{userAgent:''},localStorage:stub,matchMedia:()=>({matches:false}),setTimeout,Math,JSON,Set,Map,Object,Array,String,Promise};
vm.createContext(ctx);
const run=(f,expose)=>{let src=fs.readFileSync(D+'/'+f,'utf8');src+='\n;'+expose.map(n=>`try{globalThis.${n}=${n}}catch(e){}`).join(';');try{vm.runInContext(src,ctx,{filename:f})}catch(e){console.error(f,e.message)}};
run('data.js',['ACTIVITIES','MODULES','MOMENTS','GREET_WAYS','PHRASES','MAA','NUMBERS','BRICKS']);
run('voicelines.js',['VOICE_SCRIPT','VOICE_SCRIPT2']);
// pull STORIES and LABS literal blocks only
const grab=(f,name)=>{const s=fs.readFileSync(D+'/'+f,'utf8');const i=s.indexOf('const '+name+' =');let d=0,j=s.indexOf('[',i);for(let k=j;k<s.length;k++){if(s[k]=='[')d++;else if(s[k]==']'&&--d==0){return vm.runInContext("("+s.slice(j,k+1)+")",ctx)}}};
"simBridge simHerder simPulley simRamp simRoof simSeesaw ".trim().split(/ +/).forEach(n=>ctx[n]=null);ctx.STORIES=grab('art.js','STORIES');ctx.LABS=grab('labs.js','LABS');
const c=ctx,o={};
o.activities=c.ACTIVITIES.map(a=>({id:a.id,t:a.t,steps:a.steps,ask:a.ask}));
o.modules=c.MODULES.map(m=>({t:m.t,ideas:(m.ideas||[]).map(x=>x.h+'. '+x.p)}));
o.moments=c.MOMENTS.map(m=>m.t+'. '+m.p);o.greet=c.GREET_WAYS.map(g=>g.t+'. '+g.p);o.phrases=c.PHRASES;
o.labs=c.LABS.map(l=>({id:l.id,t:l.t,scene:l.scene+' '+l.q,build:l.build,explain:l.explain,elaborate:l.elaborate}));
o.stories=c.STORIES.map(s=>({id:s.id,t:s.t,pages:s.pages.map(p=>({en:p.en,sw:p.sw}))}));
o.maa=c.MAA;o.numbers=c.NUMBERS;o.bricks=c.BRICKS.map(b=>({k:b.k,name:b.name,sw:b.sw}));
fs.writeFileSync(process.argv[3],JSON.stringify(o,null,1));
const w=s=>(s||'').split(/\s+/).length;let n=0,words=0;const cnt=a=>a.forEach(s=>{n++;words+=w(s)});
o.activities.forEach(a=>{cnt(a.steps);cnt(a.ask)});o.modules.forEach(m=>cnt(m.ideas));cnt(o.moments);cnt(o.greet);
o.labs.forEach(l=>{cnt([l.scene,l.explain,l.elaborate]);cnt(l.build)});
console.log('activities',o.activities.length,'modules',o.modules.length,'labs',o.labs.length,'stories',o.stories.length,'pages',o.stories.reduce((a,s)=>a+s.pages.length,0),'phrases',o.phrases.length);
console.log('narration lines',n,'words',words,'~minutes',Math.round(words/130));

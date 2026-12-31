'use strict';
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const forecast=Function('return '+html.slice(html.indexOf('function conditionForecast('),html.indexOf('function progressSource(')))();
const now=Date.UTC(2026,5,30,10);
const s={seconds:60,limits:{min:15,max:22},unit:'°C'};
const samples=(value=21,slope=.25)=>Array.from({length:16},(_,i)=>({at:new Date(now-60000*i).toISOString(),quality:'Buena',value:value-slope*i}));
const check=(rows,sensor=s)=>forecast(sensor,rows,now);
const x=samples();
assert.equal(check(x).at,new Date(now+240000).toISOString());
assert.equal(check(samples(16,-.25)).at,check(x).at);
assert(!check(samples(17)).at);
assert(!check(samples(20,0)).flag);
assert(!check([]).flag);
assert(!check(x.slice(0,9)).flag);
assert(!check(x,{seconds:60}).flag);
assert(!check(x,{...s,limits:{min:15}}).flag);
assert(!forecast(s,x,now+121000).flag);
assert(!forecast(s,x,now-1000).flag);
assert(check(samples(24)).flag);
for(const i of [0,4]){
 const a=samples();a[i].quality='Dudosa';assert(!check(a).flag);
}
const hole=samples();hole.splice(4,1);assert(!check(hole).flag);
const noisy=samples();noisy[1].value=17;assert(!check(noisy).flag);
assert(!check(samples().reverse()).flag);
console.log('OK 16 escenarios de proyección, continuidad y calidad');
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const model=require('../proyecto-prueba.json'),batch=require('../serie-simulada.json');
const service=require('../review.cjs')();
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 await new Promise(r=>service.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+service.server.address().port;
 const key=service.invite('Prueba','Demo','editor');
 const asset=batch.asset;
 const post=async op=>{
  const res=await fetch(base+'/review',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,origin:base},body:JSON.stringify(op)});
  assert.equal(res.status,200);return res.json();
 };
 try{
  const r=await post({op:'submit',note:'Demostración',version:0,revision:'',count:0,model:{id:model.studio.id,name:'Banco de ensayos',rows:[{id:asset,label:'QF-01',summary:'Canal simulado'}]}});
  const common={target:asset,revision:r.revision};
  await post({...common,op:'sensor',epoch:0,payload:{id:batch.sensor,metric:'Temperatura',source:batch.source,origin:batch.origin,unit:batch.unit,calibration:'2024-01-01',seconds:60}});
  await post({...common,op:'limits',epoch:1,payload:{sensor:batch.sensor,unit:batch.unit,min:22,max:25,reason:'Ensayo ilustrativo, sin valor normativo'}});
  await post({...common,op:'samples',epoch:2,payload:batch});
  const p=await b.newPage({viewport:{width:1450,height:1250}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/#account');await p.fill('#stKey',key);await p.click('#stJoin');
  await p.waitForFunction(()=>document.getElementById('trStatus').textContent.includes('Consultado'));
  await p.locator('#trend').evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}));
  await p.waitForTimeout(600);
  const expected=batch.samples.filter(r=>r.quality==='Buena'&&(r.value>25||r.value<22)).length;
  const line=await p.locator('#trChart svg path[stroke="#007d78"]').getAttribute('d');
  assert(!/NaN|Infinity/.test(line));assert.equal(line.split('M').length-1,50);
  assert.equal(await p.locator('#trChart svg rect').count(),expected);
  assert.equal(await p.locator('#trChart svg circle').count(),54-expected);
  assert.equal(await p.locator('#trChart tbody tr').count(),56);
  assert.match(await p.innerText('#trChart'),/Intervalos largos · 1/);
  if(process.env.AYORK_PREVIEW)await p.locator('#trend').screenshot({path:'tendencia.png'});
  await p.click('#trChart summary');
  assert.equal(await p.locator('#trChart tbody tr:visible').count(),56);
  assert.deepEqual(errors,[]);console.log('PASS gráfico, 56 muestras, 2 sin evaluar, 1 hueco, '+expected+' fuera de rango');
 }finally{await b.close();service.server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

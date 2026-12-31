'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const seed=fs.readFileSync(path.resolve(__dirname,'../ejemplos/demanda-r19.json'),'utf8');
  const result=await page.evaluate(input=>{
   const checks=[],ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
   const alt=JSON.parse(input);
   alt.project.name='Viviendas Ejemplo · Alimentadores Norte y Sur';
   alt.project.docCode='ALIM-020';
   alt.project.docRev='01';
   alt.project.retService='1.2';
   alt.project.retBasis='Acometida de prueba, calculada a plena carga';
   alt.circuits.forEach(c=>{
    c.length=3;c.r=1.02;c.x=.157;c.ampacity=90;c.tempFactor=1;c.groupFactor=1;
    if(c.type==='Estufa'){c.w=7000;c.breaker=40}
   });
   state=readProject(alt);$('splash')?.click();projectWrite();projectRead();
   ok(!document.querySelector('#assemblies')&&!document.querySelector('[data-page="assemblies"]'),'Armados removido');
   ok(state.assemblies.length>0,'Referencias anteriores conservadas');
   go('assemblies',{instant:true});ok($('conductors').classList.contains('active'),'Marcador antiguo dirige a Conductores');
   const data={
    NORTE:{l:'12',t:'30',q:'3',term:'75',br:'250',limit:'3',neutral:'8',mode:'Lineales verificadas',icc:'5',cut:'10',source:'Datos ficticios de Cu 90, terminal y máximo de neutro'},
    SUR:{l:'16',t:'30',q:'4',term:'75',br:'300',limit:'3',neutral:'8',mode:'Lineales verificadas',icc:'6',cut:'10',source:'Datos ficticios de Cu 90, terminal y máximo de neutro'}
   };
   $('feed20').open=true;
   for(const el of $('feed20rows').querySelectorAll('fieldset')){
    el.querySelectorAll('[data-key]').forEach(input=>input.value=data[el.dataset.feed20][input.dataset.key]);
   }
   $('feed20').querySelector('button').click();
   ok($('feed20message').textContent==='Alimentadores registrados','Registro por interfaz');
   const base=Feed20.calculate();
   ok(base.rows.length===2&&base.rows.every(r=>r.choice&&!r.issues.length),'Dos propuestas válidas');
   for(const row of base.rows){
    ok(row.choice.ph.amp>=row.param.br&&row.choice.nn.amp>=row.inN&&row.choice.ph.w.maxBk>=row.param.br,'Márgenes '+row.id);
    ok(row.choice.nn.w.mm2>=row.basePE.mm2&&row.choice.drop+row.worst<=5,'Neutro mínimo y caída '+row.id);
   }
   const source=JSON.parse(state.project.feed20);
   const mutate=(id,k,v)=>{
    state.project.feed20=JSON.stringify(source.map(r=>r.id===id?{...r,[k]:v}:r));
    return Feed20.calculate().rows.find(r=>r.id===id);
   };
   const harmonic=mutate('SUR','mode','IEEE 519');
   ok(Math.abs(harmonic.inN-1.73*harmonic.peak)<1e-8&&!harmonic.choice,'Retie 173 % y catálogo insuficiente');
   ok(!mutate('SUR','q','3').choice,'Neutro cuenta en agrupamiento');
   ok(!mutate('SUR','br','125').choice,'In inferior a Ib');
   ok(!mutate('SUR','l','1000').choice,'Caída impide selección');
   ok(mutate('SUR','cut','4').issues.some(x=>x.includes('inferior a Icc')),'Corte insuficiente');
   ok(mutate('SUR','neutral','').baseN>base.rows[1].baseN,'Sin soporte de placa se usa cota superior');
   ok(!mutate('SUR','mode','IEC 60364-5-52 externo').choice,'IEC externo no habilita resultado automático');
   state.project.feed20=JSON.stringify(source);
   go('reports',{instant:true});renderReport();
   const rows=Feed20.calculate().rows.map(r=>({id:r.id,phase:r.peak,neutral:r.inN,drop:r.choice.drop,ph:r.choice.ph.w.awg,nn:r.choice.nn.w.awg,label:Feed20.label(r),
    printed:['Ib '+fmt(r.peak,2)+' A','IN '+fmt(r.inN,2)+' A','ΔV '+fmt(r.choice.drop,2)+' %']}));
   return {checks,rows,issue:issueCode18(),sample:JSON.stringify(state,null,2)};
  },seed);
  const ev=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const download=await ev;
  assert(download.suggestedFilename().includes(result.issue));
  await download.saveAs('alimentadores20.xlsx');
  const topology=await page.locator('.diagram-demand19').evaluate(e=>e.outerHTML);
  for(const row of result.rows){
   assert(topology.includes(row.label));
   assert(row.printed.every(value=>topology.includes(value)));
   assert((await page.locator('#reportStatus .fband').allTextContents()).some(v=>v.includes(row.label)));
  }
  await page.locator('#planNumber').selectOption({label:'Plano U-04 · Tableros'});
  const svgEvent=page.waitForEvent('download');await page.evaluate(()=>downloadPlan());
  assert.equal(fs.readFileSync(await (await svgEvent).path(),'utf8'),topology);
  await page.emulateMedia({media:'print'});
  assert(await page.locator('.folio').evaluateAll(nodes=>nodes.every(el=>el.scrollHeight<1027&&el.scrollWidth<=704)));
  await page.pdf({path:'alimentadores20.pdf',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:390,height:844});
  for(const [id,name] of [['settings','Respaldo y recuperación'],['about','Qué incluye esta versión'],['conductors','Alimentadores y neutro por tablero']]){
   await page.evaluate(key=>go(key,{instant:true}),id);
   assert(await page.getByText(name,{exact:true}).first().isVisible());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync('alimentadores20.svg',topology);
  fs.writeFileSync('alimentadores20.json',result.sample);
  fs.writeFileSync('prueba20.json',JSON.stringify({issue:result.issue,rows:result.rows,checks:result.checks},null,2));
  console.log('PASS',result.issue,result.rows,result.checks.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


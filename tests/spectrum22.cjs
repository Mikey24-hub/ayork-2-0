'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.AYORK_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const seed=fs.readFileSync(path.resolve(__dirname,'../ejemplos/paralelos-r21.json'),'utf8');
  const run=await page.evaluate(raw=>{
   const checks=[],ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
   const close=(a,b)=>Math.abs(a-b)<1e-8;
   const spec='1;150;0;130;-120;125;120\n3;20;0;16;180;10;90\n5;10;90;0;0;4;-90\n9;4;180;7;90;0;0';
   const ref=Spectrum22.analyze(spec);
   ok(close(ref.neutral1,Math.sqrt(525)),'Fundamental desequilibrada');
   ok(close(ref.third,Math.sqrt(116)),'Tercer armónico con cancelación parcial');
   ok(close(ref.inN,Math.sqrt(742)),'RMS de órdenes distintos');
   ok(close(ref.rms,Math.sqrt(23016)),'Composición de fase');
   const same=Spectrum22.analyze('1;100;0;100;-120;100;120\n3;15;0;15;0;15;0');
   ok(same.neutral1<1e-10&&close(same.inN,45),'Contraste con caso equilibrado');
   for(const invalid of [spec+'\n3;1;0;2;0;0;0','1;20;0;10;-120;5;120',spec.replace('150;0','-150;0')]){
    let rejected=false;try{Spectrum22.analyze(invalid)}catch(e){rejected=true}ok(rejected,'Datos espectrales inválidos');
   }
   const sample=JSON.parse(raw);
   sample.project.name='Alimentadores 3F · Caso armónico desequilibrado';
   sample.project.docCode='ESP-022';
   const configs=JSON.parse(sample.project.feed20),s=configs.find(x=>x.id==='SUR');
   Object.assign(s,{mode:Spectrum22.mode,spec22:spec,iz22:'1/0=140;2/0=150',thermal22:'Estudio ficticio: Cu 90 °C en ductos separados, Iz ajustada, medición simultánea y evaluación de protección de neutro.'});
   sample.project.feed20=JSON.stringify(configs);
   state=readProject(sample);$('splash')?.click();projectWrite();projectRead();
   go('conductors',{instant:true});$('feed20').open=true;
   ok($('feed20rows').querySelector('[data-feed20="SUR"] textarea').value===spec,'Lectura del espectro en la interfaz');
   const all=Feed20.calculate().rows,S=all.find(x=>x.id==='SUR');
   ok(S.choice&&close(S.inN,Math.sqrt(742))&&S.choice.ph.w.awg===S.choice.nn.w.awg,'Dimensionamiento con térmica documentada');
   const saved=state.project.feed20;
   const invalid=(key,value)=>{
    state.project.feed20=JSON.stringify(configs.map(c=>c.id==='SUR'?{...c,[key]:value}:c));
    return Feed20.calculate().rows.find(x=>x.id==='SUR');
   };
   ok(!invalid('thermal22','').choice,'Soporte térmico obligatorio para calibre');
   ok(!invalid('iz22','1/0=60').choice,'Bloqueo por ampacidad térmica');
   ok(!invalid('spec22',spec.replace('150;0','90;0')).choice,'Bloqueo por fase de diseño no cubierta');
   state.project.feed20=saved;
   go('reports',{instant:true});renderReport();
   return {issue:issueCode18(),checks,neutral:S.inN,third:S.dc.spectrum.third,in1:S.dc.spectrum.neutral1,phase:S.peak,drop:S.choice.drop,label:Feed20.label(S),sample:JSON.stringify(state,null,2)};
  },seed);
  const downloading=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const doc=await downloading;
  assert(doc.suggestedFilename().includes(run.issue));
  await doc.saveAs('espectro22.xlsx');
  const topology=await page.locator('.diagram-demand19').evaluate(x=>x.outerHTML);
  assert(topology.includes(run.issue)&&topology.includes(run.label)&&topology.includes('27,24 A'));
  assert((await page.locator('#reportStatus').textContent()).includes('Espectro del neutro'));
  await page.emulateMedia({media:'print'});
  await page.pdf({path:'espectro22.pdf',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>go('conductors',{instant:true}));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  assert.deepEqual(errors,[]);
  fs.writeFileSync('espectro22.svg',topology);
  fs.writeFileSync('espectro22.json',run.sample);
  const {sample,...data}=run;
  fs.writeFileSync('prueba22.json',JSON.stringify(data,null,2));
  console.log('PASS '+run.checks.length+' · '+run.issue);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});


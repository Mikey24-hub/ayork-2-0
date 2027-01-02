'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  page.on('dialog',d=>d.accept());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.join(root,'index.html')).href+'#dashboard');
  await page.evaluate(()=>$('splash')?.click());
  const solarIds=['solKwh','solHsp','solPr','solPanelW','solVmp','solVoc','solTariff','solCostWp','pvNs','pvBeta','pvTemp','pvMax'];
  const values=()=>page.evaluate(ids=>ids.map(id=>$(id).value),solarIds);
  const assertBlank=async()=>{
   const entries=await page.evaluate(()=>[...document.querySelectorAll('.page input,.page textarea')]
    .filter(el=>['number','text','date','search','url','textarea'].includes(el.type)&&el.value!=='')
    .map(el=>[el.closest('.page').id,el.id||el.name,el.value]));
   assert.deepEqual(entries,[],'Los campos de datos deben quedar vacíos en todas las secciones.');
  };
  assert((await values()).every(v=>v===''));
  await assertBlank();
  await page.getByRole('button',{name:'Cargar ejemplo integral',exact:true}).click();
  await page.waitForFunction(()=>state.project.docCode==='AY-D01');
  const check=await page.evaluate(()=>{
   const embedded=JSON.parse($('integratedExample29').textContent);
   return {embedded,solar:pvNote(state.project),mesh:!!meshSimulation(state.project),asset:state.studio.assets[0].tag,circuits:totals().valid};
  });
  assert.deepEqual(check.embedded,JSON.parse(fs.readFileSync(path.join(root,'ejemplos/vivienda-integral-ayork.json'),'utf8')));
  assert(check.solar.includes('40 × 500 W'),check.solar);assert(check.solar.includes('545'));
  assert(check.mesh);assert.equal(check.asset,'QF-01');assert.equal(check.circuits,7);
  const audit=await page.evaluate(()=>{
   const checklist=projectChecklist();
   return {score:checklist.score,pending:checklist.pending.map(row=>row[0]),
    coordination:state.circuits.every(c=>R15.study(state.project,c)?.ready),
    solarAC:R15.study(state.project)?.ready,status:$('projectStatus').textContent};
  });
  assert.deepEqual(audit,{score:100,pending:[],coordination:true,solarAC:true,status:'Prediseño'});
  assert(await page.evaluate(()=>{
   const p=state.project;
   const demo=p.trainingEvidence30;delete p.trainingEvidence30;
   const pending=projectChecklist().pending.some(row=>row[0]==='Diseñador y matrícula');
   p.trainingEvidence30=demo;
   return pending;
  }));
  for(const id of ['dashboard','project','loads','balance','conductors','protections','grounding','lightning','solar','norms','reports','studio','account','settings','about']){
   await page.evaluate(id=>go(id,{instant:true}),id);
   assert(await page.locator('#'+id).isVisible(),id);
  }
  assert(await page.getByRole('heading',{name:'Qué incluye esta versión'}).isVisible());
  assert(await page.getByRole('heading',{name:'Cómo se usa AYORK'}).isVisible());
  assert((await values()).every(Boolean));
  await page.evaluate(()=>{go('reports',{instant:true});projectRead({save:false});renderReport()});
  const issue=await page.evaluate(()=>issueCode18());
  const pdfSummary=await page.locator('.summary35').textContent();
  assert.match(pdfSummary,/Favorable parcial6 \/ 7/);
  assert.match(pdfSummary,/Datos completos1 \/ 7/);
  assert.doesNotMatch(pdfSummary,/Circuitos válidos|Avance técnico/);
  const waiting=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const workbook=await waiting;
  assert(workbook.suggestedFilename().includes(issue));
  const bytes=fs.readFileSync(await workbook.path());
  assert(bytes.includes(Buffer.from(issue)));
  const version=await page.evaluate(()=>engineeringReport38.version);
  assert.match(version,/^[A-F0-9]{8}$/);
  for(const name of ['Resumen ejecutivo','Datos y cargas','Memorias de cálculo','Dashboards y análisis','Diagramas y figuras','Criterios y trazabilidad','Registro emisión','xl/tables/table1.xml','xl/charts/chart1.xml','xl/media/figura1.png',version]){
   assert(bytes.includes(Buffer.from(name)),name);
  }
  for(const heading of await page.locator('.reportVersion38').allTextContents()){
   assert(heading.includes(version));
  }
  assert(await page.evaluate(()=>{
   const original=state.project.retSolar,pv=JSON.parse(original);
   const before=engineeringReport38;
   pv[0]='1968';
   state.project.retSolar=JSON.stringify(pv);
   try{
    const updated=buildEngineeringReport38();
    return updated.version!==before.version&&updated.emission===before.emission
     &&updated.sheets.some(sheet=>sheet.includes('1968 kWh/mes'));
   }finally{state.project.retSolar=original}
  }));
  const drawing=await page.locator('.folio .diagram').first().evaluate(el=>el.outerHTML);
  assert(drawing.includes(issue));
  assert(drawing.includes('7 ramales')&&drawing.includes('#edf5f6'));
  assert((await page.locator('.folio').allTextContents()).join(' ').includes('1920 kWh/mes'));
  if(process.env.AYORK_EXAMPLE_OUTPUT){
   await workbook.saveAs('Vivienda-integral.xlsx');
   fs.writeFileSync('Vivienda-integral.svg',drawing);
   await page.emulateMedia({media:'print'});
   await page.pdf({path:'Vivienda-integral.pdf',preferCSSPageSize:true});
   await page.emulateMedia({media:'screen'});
  }
  await page.evaluate(()=>{window.print=()=>{window.versionAtPrint38=engineeringReport38.version}});
  const paired=page.waitForEvent('download');
  await page.getByRole('button',{name:'Emitir Excel y abrir PDF',exact:true}).click();
  const pairedWorkbook=await paired;
  await page.waitForFunction(()=>window.versionAtPrint38);
  assert.equal(await page.evaluate(()=>window.versionAtPrint38),version);
  assert(fs.readFileSync(await pairedWorkbook.path()).includes(Buffer.from(version)));
  await page.evaluate(()=>go('settings',{instant:true}));
  await page.locator('#resetBrowser26 summary').click();
  await page.evaluate(()=>{window.beforeExampleReset29=true});
  await page.getByRole('button',{name:'Restablecer proyecto',exact:true}).click();
  await page.waitForFunction(()=>!window.beforeExampleReset29&&typeof projectChecklist==='function'&&projectChecklist().score===0&&state.circuits.length===0);
  await page.evaluate(()=>go('solar',{instant:true}));
  assert((await values()).every(v=>v===''));
  assert.match(await page.locator('#solOut').textContent(),/Completa consumo/);
  await assertBlank();
  await page.evaluate(()=>{
   for(const id of ['cndSize','cndAwg','pType','sequence'])if($(id).value)throw Error('Selección con datos de estudio: '+id);
   calcPFC();calcConduit();distributeApartments();
  });
  assert.match(await page.locator('#aptDistOut').textContent(),/Indica/);
  assert.deepEqual(errors,[]);
  console.log('PASS ejemplo integral, 15 pantallas, 7 circuitos, malla y Solar FV sin valores al restablecer · '+issue);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

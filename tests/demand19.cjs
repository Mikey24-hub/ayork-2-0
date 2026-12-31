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
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const seed=fs.readFileSync(path.resolve(__dirname,'../ejemplos/ejemplo-r17.json'),'utf8');
  const checks=await page.evaluate(input=>{
   $('splash')?.click();
   const a=Demand19, results=[],eq=(x,y,label)=>{
    if(Math.abs(x-y)>1e-8|| !Number.isFinite(x))throw Error(label+': '+x+' vs '+y);
    results.push(label);
   };
   const close=(lines,...rows)=>a.scope({id:'QA',area:0,lines},rows);
   const make=(kind,qty,w,connection='AB',flc=0,motorVA=0)=>({kind,qty,w,va:w,connection,plate:kind==='dryer'?Math.max(5000,w):w,flc,motorVA});
   eq(a.generalVA(112800),41430,'D5(a) carga general');
   eq(a.generalVA(225600),70350,'D4(a) carga general');
   const d5=close('ABC',make('stove',4,12000),make('stove',3,12000,'BC'),make('stove',3,12000,'CA'));
   eq(d5.parts[4],34500,'D5(a) equivalente trifásico');
   eq(d5.parts[4]+a.generalVA(112800),75930,'D5(a) subtotal combinado');
   eq(close('AB',make('stove',2,15000)).parts[4],12650,'220.55 n.1');
   eq(close('AB',make('stove',1,10000),make('stove',1,18000)).parts[4],12650,'220.55 n.2');
   eq(close('AB',make('stove',2,12000),make('stove',1,1500)).parts[4],12500,'220.55 umbral');
   eq(close('AB',make('dryer',4,3500)).parts[5],20000,'Secadoras 4');
   eq(close('AB',make('dryer',4,3500),make('dryer',1,6000)).parts[5],22100,'Secadoras 5 con placas distintas');
   eq(close('ABC',make('dryer',2,5000),make('dryer',1,5000,'BC'),make('dryer',1,5000,'CA')).parts[5],30000,'Secadoras 3F');
   eq(close('AB',make('dryer',14,5000)).parts[5],70000,'Secadoras 14 sin extrapolar');
   eq(close('AB',make('dryer',24,5000)).parts[5],41400,'Secadoras 24');
   eq(close('ABC',make('motor',2,500,'AN',10,1200),make('motor',1,1200,'ABC',6,Math.sqrt(3)*208*6)).parts[3],2700+Math.sqrt(3)*208*6,'430.24 mayor por amperios y único incremento');
   eq(close('AB',make('fixed',4,1000)).parts[1],3000,'220.53 cuatro artefactos');
   eq(close('AB',make('small',1,500),make('laundry',1,600)).parts[0],3000,'220.52 mínimo por circuito');
   eq(close('AB',{...make('other',1,800),continuous:true}).demand,1000,'Carga continua 125 %');

   const original=readProject(JSON.parse(input));
   const sample=original.circuits[0];
   original.project.type='multifamiliar';
   original.project.name='Viviendas Ejemplo · Tableros Norte y Sur';
   original.project.docCode='DEM-019';original.project.docRev='01';
   delete original.project.demand19;
   original.circuits=[
    ['Iluminación Norte','Iluminación','AN',1,2000,.9,'NORTE','general',0,''],
    ['Tomacorrientes Sur','Tomacorrientes','BN',1,1800,.9,'SUR','general',0,''],
    ['Pequeños artefactos Norte','Cocina','AN',1,1000,1,'NORTE','small',0,''],
    ['Lavandería Sur','Lavandería','CN',1,800,1,'SUR','laundry',0,''],
    ['Estufas AB · placa común','Estufa','AB',4,12000,1,'NORTE','stove',0,'Placa simulada 12 kW por equipo a 208 V'],
    ['Estufas BC · placa común','Estufa','BC',3,12000,1,'SUR','stove',0,'Placa simulada 12 kW por equipo a 208 V'],
    ['Estufas CA · placa común','Estufa','CA',3,12000,1,'SUR','stove',0,'Placa simulada 12 kW por equipo a 208 V'],
    ['Secadoras AB','Secadora','AB',2,4500,1,'NORTE','dryer',0,'Placa simulada 4,5 kW por equipo a 208 V'],
    ['Secadoras BC','Secadora','BC',1,4500,1,'SUR','dryer',0,'Placa simulada 4,5 kW por equipo a 208 V'],
    ['Secadoras CA','Secadora','CA',1,4500,1,'SUR','dryer',0,'Placa simulada 4,5 kW por equipo a 208 V'],
    ['Motor monofásico','Motor / bomba','AN',1,700,.8,'NORTE','motor',10,'FLC simulada de referencia'],
    ['Motor trifásico','Motor / bomba','ABC',1,1100,.8,'SUR','motor',6,'FLC simulada de referencia']
   ].flatMap(row=>Array.from({length:row[3]},(_,i)=>[row[3]>1?row[0]+' '+(i+1):row[0],...row.slice(1,3),1,...row.slice(4)])).map(([name,type,connection,qty,w,pf,board,kind,flc,ref],i)=>{
    const id='d19-'+i;
    return {...sample,id,name,type,connection,qty,w,pf,continuous:false,scVerified:false,cu14:undefined,pair15:undefined,fixture19:{board,kind,flc:flc?String(flc):'',ref}};
   });
   delete original.studio;
   const entries=original.circuits.map(c=>({id:c.id,...c.fixture19}));
   original.circuits.forEach(c=>delete c.fixture19);
   state=readProject(original);projectWrite();projectRead();
   go('loads',{instant:true});$('d19config').open=true;
   $('d19boards').value='NORTE;AB;70\nSUR;ABC;55';
   $('d19support').value='Caso ficticio. Inventario simplificado de cálculo; verificar circuitos reglamentarios por vivienda.';
   [...$('d19rows').rows].forEach((tr,i)=>tr.querySelectorAll('[data-d19]').forEach(el=>el.value=entries[i][el.dataset.d19]));
   [...$('d19config').querySelectorAll('button')].find(b=>b.textContent==='Guardar demanda por tableros').click();
   if($('d19message').textContent!=='Estudio registrado')throw Error($('d19message').textContent);
   const r=a.calculate();
   if(!r.scopesReady)throw Error(JSON.stringify(r.scopes));
   eq(r.scopes[0].parts[4],34500,'Estufas general desde circuitos');
   eq(r.scopes[0].parts[5],30000,'Secadoras general desde circuitos');
   const disconnected=JSON.parse(state.project.demand19);
   disconnected.loads[0].board='FALTA';
   const saved=state.project.demand19;
   state.project.demand19=JSON.stringify(disconnected);
   if(a.calculate().scopesReady)throw Error('Se aprobó circuito sin tablero');
   state.project.demand19=saved;
   go('reports',{instant:true});renderReport();
   return {results,sample:JSON.stringify(state,null,2),issue:issueCode18(),scopes:r.scopes.map(s=>({id:s.id,demand:s.demand,printed:fmt(s.demand,2)+' VA'}))};
  },seed);
  const event=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  await (await event).saveAs('demanda19.xlsx');
  const diagrams=page.locator('#reportStatus .diagram');
  const topology=page.locator('#reportStatus .diagram-demand19');
  const svg=await topology.evaluate(el=>el.outerHTML);
  for(const board of checks.scopes){
   assert(svg.includes(board.printed),board.printed);
   assert((await page.locator('#reportStatus .fband').allTextContents()).some(v=>v.includes('Demanda '+board.printed)));
  }
  assert(svg.includes(checks.issue));
  await page.locator('#planNumber').selectOption({label:'Plano U-04 · Tableros'});
  const diagramEvent=page.waitForEvent('download');
  await page.evaluate(()=>downloadPlan());
  const download=await diagramEvent;
  assert.equal(svg,fs.readFileSync(await download.path(),'utf8'));
  await page.emulateMedia({media:'print'});
  assert(await page.locator('.folio').evaluateAll(nodes=>nodes.every(x=>x.scrollHeight<1027&&x.scrollWidth<=704)));
  await page.pdf({path:'demanda19.pdf',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>go('loads',{instant:true}));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  assert.deepEqual(errors,[]);
  fs.writeFileSync('demanda19.svg',svg);
  for(let i=0;i<await diagrams.count()-1;i++)fs.writeFileSync('ramales19-'+(i+1)+'.svg',await diagrams.nth(i).evaluate(el=>el.outerHTML));
  fs.writeFileSync('demanda19.json',checks.sample);
  fs.writeFileSync('prueba-demanda19.json',JSON.stringify({issue:checks.issue,scopes:checks.scopes,checks:checks.results},null,2));
  console.log('PASS '+checks.results.length+' cálculos, descarga XLSX, PDF, SVG, móvil · '+checks.issue);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});


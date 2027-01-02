'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];
  page.on('pageerror',x=>errors.push(x.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const seed=fs.readFileSync(path.resolve(__dirname,'../ejemplos/alimentadores-r20.json'),'utf8');
  const run=await page.evaluate(input=>{
   const checks=[],ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
   const alt=JSON.parse(input),table=JSON.parse(alt.project.demand19),cfg=JSON.parse(alt.project.feed20);
   const north=table.loads.filter(a=>a.board==='NORTE'),keep=new Set(north.map(a=>a.id));
   const template=alt.circuits.find(c=>keep.has(c.id));
   alt.project.name='Alimentadores en paralelo · Caso de verificación';
   alt.project.docCode='PAR-021';alt.project.docRev='01';
   table.boards.find(x=>x.id==='SUR').area='15';
   table.ref='Prueba ficticia. Se representan ramas de carga agregada de un tablero equilibrado, sin reutilizar el esquema R20.';
   alt.circuits=alt.circuits.filter(c=>keep.has(c.id));
   for(const ph of 'ABC'){
    const id='arm-'+ph;
    alt.circuits.push({...template,id,type:'Otro',name:'Grupo monofásico electrónico fase '+ph,connection:ph+'N',continuous:false,
     qty:1,w:14400,pf:1,length:4,r:.39,x:.144,ampacity:170,tempFactor:1,groupFactor:1,breaker:150,scVerified:false,cu14:undefined,pair15:undefined});
    north.push({id,board:'SUR',kind:'other',flc:'',ref:''});
   }
   table.loads=north;
   alt.project.demand19=JSON.stringify(table);
   const geometry='Caso simulado: juegos idénticos Cu 90, igual longitud y terminales aptos. Un juego completo por ducto.';
   const n=cfg.find(x=>x.id==='NORTE'),s=cfg.find(x=>x.id==='SUR');
   Object.assign(n,{sets:'2',layout:'Canalizaciones separadas',geometry});
   Object.assign(s,{sets:'2',layout:'Canalizaciones separadas',geometry,br:'200',mode:Parallel21.iec,il:'150',i3:'30',trip:'45',ih:'50',
    iecIz:'1/0=140;2/0=155;3/0=190',evidence:'Caso simulado equilibrado 120/208 V. Espectro y base IEC por ducto de ejemplo. N fundamental cero.'});
   alt.project.feed20=JSON.stringify(cfg);
   state=readProject(alt);$('splash')?.click();projectWrite();projectRead();
   go('conductors',{instant:true});$('feed20').open=true;
   ok($('feed20rows').querySelector('[data-key=sets]').value==='2','Controles de paralelo y JSON');
   const initial=Feed20.calculate().rows;
   const A=initial.find(x=>x.id==='NORTE'),B=initial.find(x=>x.id==='SUR');
   ok(initial.every(x=>x.choice&&!x.issues.length),JSON.stringify(initial.map(x=>x.issues)));
   ok(A.choice.ph.w.mm2>=53.5&&A.choice.nn.w.mm2>=53.5,'NTC 310.10(H) mínimo');
   ok(A.choice.ph.amp===300&&A.dc.count===2,'Suma de Iz de dos juegos');
   ok(Math.abs(B.peak-Math.hypot(150,50))<1e-9&&B.inN===135&&B.dc.k===.86,'IEC 2024 k e intensidades RMS');
   ok(B.choice.ph.w.awg===B.choice.nn.w.awg&&B.choice.ph.w.awg==='1/0','Misma sección IEC');
   ok(Math.abs(B.choice.drop-(2*16*150*Math.hypot(.39,.144)/(10*208*2)))<1e-9,'Caída fundamental por dos juegos');
   ok(Parallel21.factor(30.01)===.82&&Number.isNaN(Parallel21.factor(50.01)),'Tramo conservador y límite IEC');
   const saved=state.project.feed20;
   const change=(id,k,v)=>{
    state.project.feed20=JSON.stringify(cfg.map(x=>x.id===id?{...x,[k]:v}:x));
    return Feed20.calculate().rows.find(x=>x.id===id);
   };
   ok(!change('NORTE','geometry','').choice,'Bloqueo de reparto sin soporte');
   ok(!change('NORTE','layout','Canalización compartida').choice,'Agrupamiento de dos juegos en un ducto');
   const common=JSON.parse(state.project.feed20);
   common.find(x=>x.id==='NORTE').q='6';
   state.project.feed20=JSON.stringify(common);
   const cc=Feed20.calculate().rows.find(x=>x.id==='NORTE');
   ok(cc.choice&&cc.choice.ph.fg===.8,'Seis portadores en ducto compartido');
   ok(!change('SUR','i3','46').choice,'Tercer orden no puede superar RMS 3n');
   ok(!change('SUR','iecIz','1/0=70').choice,'Bloqueo por base térmica IEC insuficiente');
   ok(!change('SUR','layout','Canalización compartida').choice,'Dominio IEC paralelo solo ductos separados');
   state.project.feed20=saved;
   go('reports',{instant:true});renderReport();
   return {checks,issue:issueCode18(),sample:JSON.stringify(state,null,2),
    rows:Feed20.calculate().rows.map(r=>({id:r.id,sets:r.dc.count,ib:r.peak,inN:r.inN,drop:r.choice.drop,ix:r.choice.ph.amp,k:r.dc.k??null,label:Feed20.label(r)}))};
  },seed);
  const x=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const download=await x;
  assert(download.suggestedFilename().includes(run.issue));
  await download.saveAs('paralelos21.xlsx');
  const svg=await page.locator('.diagram-demand19').evaluate(e=>e.outerHTML);
  for(const row of run.rows)assert(svg.includes(row.label));
  await page.emulateMedia({media:'print'});
  const count=await page.locator('.folio').count();
  const technicalText=()=>page.locator('.printBlock21').evaluateAll(blocks=>blocks.flatMap(block=>{
   const rows=[...block.querySelectorAll('.fcalc')];
   return (rows.length?rows:[...block.children].filter(el=>!el.classList.contains('continuation37'))).map(el=>el.textContent);
  }).join('').replace(/\s/g,''));
  const original=await technicalText();
  await page.evaluate(()=>window.removeEventListener('beforeprint',compactReport21));
  await page.pdf({path:'sin-compactar21.pdf',preferCSSPageSize:true});
  await page.evaluate(()=>window.addEventListener('beforeprint',compactReport21));
  await page.evaluate(()=>compactReport21());
  const packed=await page.locator('.folio').count();
  assert(packed<count,[count,packed].join(' '));
  assert.equal(await technicalText(),original);
  assert(await page.locator('.folio').evaluateAll(x=>x.every(e=>e.scrollHeight<1027)));
  await page.pdf({path:'paralelos21.pdf',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>go('conductors',{instant:true}));
  assert(await page.getByText('Alimentadores y neutro por tablero',{exact:true}).isVisible());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  assert.deepEqual(errors,[]);
  fs.writeFileSync('paralelos21.svg',svg);
  fs.writeFileSync('paralelos21.json',run.sample);
  fs.writeFileSync('prueba21.json',JSON.stringify({issue:run.issue,rows:run.rows,checks:run.checks,count,packed},null,2));
  console.log('PASS',run.issue,count,'→',packed,run.checks.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


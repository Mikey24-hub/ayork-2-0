const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs');
const entry=process.argv[2]||require('node:path').join(__dirname,'..','index.html');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 let staticServer;
 try{
 const page=await b.newPage({viewport:{width:1280,height:850}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 page.on('dialog',async d=>{console.log('dialog',d.message().slice(0,140));await d.accept()});
 await page.route(/^https?:/,r=>r.abort());
 await page.goto(pathToFileURL(entry).href);
 await page.waitForTimeout(700);
 const checks=await page.evaluate(async()=>{
 const checks=[];
 function ok(v,label){if(!v)throw Error(label);checks.push(label)}
 loadResidentialExample();
 ok(totals().valid===state.circuits.length&&totals().valid>0,'residential example');
 applyZonePreset(0);projectRead();
 ok($('pCity').value===state.project.city&&$('zOr').value===$('pOR').value&&$('zOr').value,'zone synchronization');
 loadResidentialExample();
 const c={...defaults(),qty:1,w:1200,pf:1,connection:'AN',length:20,r:2,x:0,ampacity:20,breaker:15,tempFactor:1,groupFactor:1,vdLimit:3,isc:6,icu:10,scVerified:true};
 ok(circuitCalc(c).I===10,'single phase');
 ok(Math.abs(circuitCalc({...c,connection:'ABC'}).I-1200/(208*Math.sqrt(3)))<1e-9,'three phase');
 ok(Math.abs(conductorCalc(c).drop-2/3)<1e-9,'voltage drop');
 ok(!conductorCalc({...c,continuous:true,breaker:10}).ampOk,'continuous load');
 ok(!conductorCalc({...c,icu:4}).scOk&&conductorCalc({...c,icu:4}).reason.includes('inferior'),'breaking capacity');
 ok(!conductorCalc({...c,scVerified:false}).scReady,'legacy confirmation');
 const missing={...c,isc:'',icu:''};autoSizeCircuit(missing);
 ok(!missing.isc&&!missing.icu&&!autoSizeCircuit({...c,length:''}).ok,'no invented values');
 state.project.vLN=-120;
 ok(!circuitCalc(c).valid,'voltage range');state.project.vLN=120;
 const old=state;
 state={...old,project:{...old.project,phases:1},circuits:[{...c,connection:'BN'}]};
 renderAll();ok(state.circuits[0].connection==='BN'&&totals().valid===0,'phase preservation');
 state.project.phases=3;
 state.circuits=['AN','BN','CN'].map(connection=>({...c,id:crypto.randomUUID(),connection}));
 ok(totals().neutralA<1e-9,'balanced neutral');
 state.circuits[0].locked=true;suggestBalance();
 ok(!Object.hasOwn(proposal.assign,state.circuits[0].id),'fixed phase');
 const sample='Bomba, "patio"; A\nsur';
 Object.assign(state.circuits[0],{name:sample,notes:'=texto',pf:0.8,x:0,continuous:true});
 let blob;const original=download;download=b=>blob=b;exportCSV();download=original;
 const csv=await blob.text(),back=readCSV(csv);
 ok(back[0].name===sample&&back[0].notes==='=texto'&&back[0].x===0&&back[0].continuous&&back[0].locked&&new Set(back.map(x=>x.id)).size===3,'CSV round trip');
 ok(readCSV(csv.replace('"0.8"','"0,8"'))[0].pf===.8,'decimal comma');
 let failed=false;try{readCSV(csv+'"')}catch{failed=true}ok(failed,'reject invalid CSV');
 const restored=readProject({...state,circuits:[c,c,{...c,id:"bad'"}]});
 ok(new Set(restored.circuits.map(x=>x.id)).size===3,'id normalization');
 failed=false;try{readProject({...state,assemblies:[{url:'bad'}]})}catch{failed=true}ok(failed,'reject invalid links');
 state.circuits=[{...c,w:60000}];renderAll();renderUnifilarSVG();
 ok($('unifilarBox').textContent.includes('Pendiente'),'over 400 A');
 state=old;projectWrite();go('reports');await persist();
 ok(readProject(JSON.parse(localStorage.getItem('ayork-v2'))).circuits.length===state.circuits.length,'JSON reload');
 $('docClient').value='Familia Rivera · Ejemplo ilustrativo';$('docCode').value='EL-024';$('docRev').value='02';updateDelivery();
 ok($('reportStatus').querySelectorAll('.diagram').length===1,'one drawing');
 ok($('reportStatus').querySelectorAll('.fcalc').length===7,'calculation rows');
 return checks;
 });
 console.log(checks);
 await page.emulateMedia({media:'print'});
 console.log('print',await page.locator('body').innerText().then(s=>s.slice(0,260)));
 assert(await page.locator('#reportSheet').isVisible());
 await page.setViewportSize({width:704,height:1020});
 const sizes=()=>page.locator('.folio').evaluateAll(els=>els.map(el=>[el.offsetHeight,el.scrollWidth]));
 console.log('sheets',await sizes());
 const plan=await page.locator('.diagram').first().evaluate(el=>el.outerHTML);
 if(process.env.AYORK_PREVIEW)require('node:fs').writeFileSync('plan.svg',plan);
 assert((await sizes()).every(([h,w])=>h<1027&&w<=704));
 if(process.env.AYORK_PREVIEW)await page.pdf({path:'client.pdf',preferCSSPageSize:true});
 await page.evaluate(()=>{
 const sample=state.circuits[0];
 state.circuits=Array.from({length:19},(_,i)=>({...sample,id:crypto.randomUUID(),name:'Cocina, iluminación & tomas del área de preparación de alimentos y comedor auxiliar '+i,w:i===8?'':sample.w}));
 renderReport();
 });
 assert.equal(await page.locator('.diagram').count(),3);
 assert.equal(await page.locator('.fcalc').count(),19);
 assert.equal(await page.locator('.folio').count(),13);
 console.log('extended',await sizes());
 assert((await sizes()).every(([h,w])=>h<1027&&w<=704));
 if(process.env.AYORK_PREVIEW)await page.pdf({path:'extended.pdf',preferCSSPageSize:true});
 await page.evaluate(()=>{loadState();projectWrite()});
 await page.emulateMedia({media:'screen'});
 await page.setViewportSize({width:1360,height:980});
 await page.evaluate(()=>{
  go('grounding',{instant:true});const p=state.project;
  Object.assign(p,{gShape:'Malla rectangular',gX:16,gY:12,gDepth:0.6,gNx:4,gNy:3,gRods:'Cuatro esquinas',gSample:true,gUse:'Subestación',gLevel:'MT',gRef:'Subestación MT',gRaw:'2;0,2;10\n2;0,21;10\n1;0,1;25',gSoil:'Homogéneo',gCover:'Sin capa superficial',gAccess:'Público general',gWire:'Cobre · ejemplo',gJoint:'Pendiente'});
  p.name='Ejemplo didáctico de malla';p.docCode='SPT-DEMO';p.docClient='Caso ilustrativo';p.designer='Sin asignar';p.license='Pendiente';p.earthing='';p.phases='';p.vLN='';p.vLL='';p.earthFault='';p.earthTime='';p.soilRho='';p.address='';p.or='';state.circuits=[];projectWrite();
  const ok=(v,label)=>{if(!v)throw Error(label)};
  const m=groundGeometry(p);
  ok(m.total===124&&m.vertical===9.6&&m.nodes.length===20,'quantity');
  ok(groundGeometry({...p,gShape:'Anillo'}).total===56,'ring');
  ok(groundGeometry({...p,gNx:1.2})===null,'fraction');
  ok(groundGeometry({...p,gShape:'Varilla aislada'}).vertical===2.4,'rod');
  ok(rodModel({...p,soilRho:100})===null,'grid isolation');
  const a=calcWennerMulti(p.gRaw);
  ok(Math.abs(a[0].rho-125.66370614)<1e-7&&a[1].rho===null&&a.length===3,'Wenner boundary');
  ok(calcWennerMulti('1;0;1')[0].rho===null,'zero probe');
  const b={...p,earthTime:0.5,gStudy:'Test',gContact:81};
  ok(calcTouchStep(b).includes('80 V RMS · 81 V supera'),'public');
  ok(calcTouchStep({...b,gAccess:'Ocupacional con EPP'}).includes('164 V RMS'),'occupational');
  ok(calcTouchStep({...b,earthTime:0.35}).includes('sin fila'),'no interpolation');
  ok(calcTouchStep({...b,gCover:'Con capa superficial'}).includes('Pendiente'),'no extrapolation');
  ok(groundCriteria({...b,gOR:'or',earthFault:10000,earthTime:1,gMetal:'Cu blando',gAmbient:'40 °C confirmados'}).flat().join(' ').includes('35,4664'),'Kf');
  ok(groundCriteria({...b,gRg:0.2,gIg:500}).flat().join(' ').includes('100 V'),'GPR');
  ok(readProject(JSON.parse(JSON.stringify(state))).project.gRaw===p.gRaw,'JSON');
  for(let i=0;i<=12;i++){
   $('gSeek').value=i*100;$('gSeek').dispatchEvent(new Event('input'));
   ok(!$('gScenes').innerHTML.includes('NaN'),'scene '+i);
  }
  $('gPick').value='X01';$('gPick').dispatchEvent(new Event('change'));
  ok($('gDetail').textContent.includes('16 m'),'inspection');
  $('gEnd').click();$('gPlay').click();
 });

 await page.waitForTimeout(460);
 await page.evaluate(()=>{if(+$('gSeek').value<=0||+$('gSeek').value>=1200)throw Error('no motion');$('gPlay').click();$('gEnd').click()});
 if(process.env.AYORK_PREVIEW){
 await page.locator('#gScenes').screenshot({path:'ground.png'});
 const svgDownload=page.waitForEvent('download');
 await page.locator('#gExport').click();
 await (await svgDownload).saveAs('mesh.svg');
 const csvDownload=page.waitForEvent('download');
 await page.locator('#gCsv').click();
 await (await csvDownload).saveAs('mesh.csv');
 await page.evaluate(()=>go('reports',{instant:true}));
 await page.emulateMedia({media:'print'});
 assert.equal(await page.locator('.folio').count(),4);
 await page.pdf({path:'ground.pdf',preferCSSPageSize:true});
 await page.emulateMedia({media:'screen'});
 }
 await page.evaluate(()=>{go('grounding',{instant:true});$('gEnd').click()});
 await page.evaluate(p=>{
  window.snapshot8=localStorage.getItem("ayork-v2");Object.assign(state.project,p);projectWrite();$('simRun').click();
  if(!$('simView').querySelector('svg'))throw Error($('simMsg').textContent);
  const r=meshSimulation(p),a=r.analytical;
  if(Math.abs(a.Em-1002.1)>1||Math.abs(a.R-2.78)>.01||Math.abs(r.limits.touch-621)>1||Math.abs(r.gpr-r.ig*r.R)>.001||Math.abs(r.transfer.v+r.transfer.soil-r.gpr)>.001)throw Error('B1');
  const b=meshAnalytic({...r.m,vertical:150,rods:[{m:7.5}]},400,.01,1908);
  if(Math.abs(b.Em-747.4)>2||Math.abs(b.Es-548.9)>2)throw Error(JSON.stringify(b));
  const corners=meshSimulation({...p,gRods:'Cuatro esquinas',rodL:2.4,rodD:.016,simMode:'Ig documentada',gIg:1908,simPath:'Tierra remota hacia la malla',simX:0,simY:0});
  if(corners.R>=r.R||corners.transfer.v!==corners.transfer.soil||!r.limits.touch70||Math.abs(r.limits.touch70/r.limits.touch-157/116)>1e-6)throw Error('rods/limits');
  const z=meshSimulation({...p,earthFault:6360,simPath:'Fasor externo del estudio',simAngle:180,simV:100});
  if(Math.abs(z.step.v-2*r.step.v)>.001||Math.abs(z.transfer.v-z.transfer.soil-100)>.001||z.map[3][2]!==z.map[29][30])throw Error('field');
  for(const bad of [{simSf:0},{simDf:.8},{soilRho:-1},{simD:0},{freq:40}]){let ok=false;try{meshSimulation({...p,...bad})}catch{ok=true}if(!ok)throw Error('invalid')}
  go('reports',{instant:true});projectRead();renderReport();
  if(!$('simView').textContent)throw Error('lost simulation');
 },{"gShape":"Malla rectangular","gX":70,"gY":70,"gNx":10,"gNy":10,"gDepth":0.5,"gSoil":"Homogéneo","gRods":"Sin varillas","freq":60,"soilRho":400,"simD":10,"gStudy":"Anexo B.1","gOR":"Ejemplo","earthFault":3180,"simSf":0.6,"simDf":1,"simMode":"Falla × Sf × Df","simSurface":2500,"simThickness":0.102,"simShock":0.5,"gCover":"Con capa superficial","simPath":"Malla a punto externo","simX":150,"simY":35,"simAsset":"Servicio de ejemplo"});
 if(process.env.AYORK_PREVIEW){await page.emulateMedia({media:'print'});assert.equal(await page.locator('.folio').count(),6);await page.pdf({path:'simulation.pdf',preferCSSPageSize:true});await page.emulateMedia({media:'screen'})}
 assert(await page.evaluate(async()=>{
  state=readProject(JSON.parse(window.snapshot8));projectWrite();return persist();
 }));
 await page.evaluate(()=>{go('grounding',{instant:true});state.project.simD=11;renderReport();if($('simView').textContent)throw Error('stale');$('simDemo').click()});
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(800);
 if(process.env.AYORK_PREVIEW)await page.locator('#gScenes').screenshot({path:'mobile-mesh.png'});
 console.log('Mobile width',await page.evaluate(()=>document.documentElement.scrollWidth));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.reload();
 await page.waitForTimeout(400);
 assert(await page.evaluate(()=>totals().valid>0));
 await page.evaluate(()=>{localStorage.setItem('ayork-v2','broken')});
 await page.reload();
 assert(await page.evaluate(async()=>!await persist()&&localStorage.getItem('ayork-v2')==='broken'));
 const quotaContext=await b.newContext();
 const quotaPage=await quotaContext.newPage();
 await quotaPage.goto(pathToFileURL(entry).href);
 assert.equal(await quotaPage.evaluate(async()=>{
  const setItem=Storage.prototype.setItem;
  Storage.prototype.setItem=()=>{throw Error('quota')};
  try{return await persist()}finally{Storage.prototype.setItem=setItem}
 }),false);
 assert(await quotaPage.locator('#saveWarning').isVisible());
 assert.match(await quotaPage.locator('#saveWarning').innerText(),/sin guardar/i);
 assert(await quotaPage.evaluate(()=>persist()));
 await quotaContext.close();
 assert.deepEqual(errors,[]);
 const twoTabs=await b.newContext();
 const [left,right]=await Promise.all([twoTabs.newPage(),twoTabs.newPage()]);
 // Compare tabs on an explicit shared origin, as GitHub Pages serves the app.
 const bytes=fs.readFileSync(entry);
 staticServer=http.createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/'){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(bytes);
 });
 await new Promise((resolve,reject)=>staticServer.once('error',reject).listen(0,'127.0.0.1',resolve));
 const projectUrl='http://127.0.0.1:'+staticServer.address().port+'/#project';
 await left.goto(projectUrl);
 assert(await left.evaluate(()=>{state.project.name='Base';return persist()}));
 await right.goto(projectUrl);
 await right.evaluate(()=>{state.project.address='Dirección del borrador';projectWrite()});
 assert(await left.evaluate(()=>{state.project.name='Nombre guardado';return persist()}));
 assert.equal(await right.evaluate(()=>persist()),false);
 assert(await right.locator('#saveConflictActions').isVisible());
 const draftDownload=right.waitForEvent('download');
 await right.getByRole('button',{name:'Exportar borrador JSON'}).click();
 const draft=JSON.parse(require('node:fs').readFileSync(await (await draftDownload).path(),'utf8'));
 assert.equal(draft.project.address,'Dirección del borrador');
 assert.equal(await left.evaluate(()=>JSON.parse(localStorage.getItem(projectStorageKey)).project.name),'Nombre guardado');
 right.on('dialog',d=>d.accept());
 await right.getByRole('button',{name:'Recargar proyecto guardado'}).click();
 await right.waitForFunction(()=>$('pName').value==='Nombre guardado');
 const results=await Promise.all([left,right].map((tab,i)=>tab.evaluate(async name=>{
  const getItem=Storage.prototype.getItem;
  const cached=storedProject;
  Storage.prototype.getItem=function(key){
   return this===localStorage&&key===projectStorageKey?cached:getItem.call(this,key);
  };
  try{state.project.name=name;return await persist()}
  finally{Storage.prototype.getItem=getItem}
 },'Cambio simultáneo '+i)));
 assert.equal(results.filter(Boolean).length,1);
 await left.waitForFunction(name=>JSON.parse(localStorage.getItem(projectStorageKey)).project.name===name,
  'Cambio simultáneo '+results.indexOf(true));
 await twoTabs.close();
 console.log('PASS conflicto entre pestañas, exportación del borrador, recarga y guardado simultáneo');
 console.log('PASS');
 }finally{
  await b.close();
  if(staticServer?.listening)await new Promise(resolve=>staticServer.close(resolve));
 }
})().catch(e=>{console.error(e);process.exitCode=1});



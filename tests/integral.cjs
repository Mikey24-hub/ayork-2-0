const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const {server,invite,revoke}=require('../review.cjs')();
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const errors=[];
 async function page(href){
  const page=await browser.newPage({viewport:{width:1450,height:940}});
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('dialog',d=>d.accept());
  await page.goto(href);await page.waitForTimeout(370);return page;
 }
 try{
 const p=await page(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await p.evaluate(()=>loadResidentialExample());
 await p.evaluate(()=>go('loads',{instant:true}));
 await p.locator('#circuits button').filter({hasText:'Activos'}).first().click();
 await p.click('#stNew');
 const part={maker:'Laboratorio de prueba',ref:'Muestra 01',rev:'A',source:'https://example.org/ficha',issued:'2024-01-01',checked:'2025-01-01',spec:'Corriente de referencia',value:'20',license:'Ejemplo didáctico'};
 for(const [k,v] of Object.entries(part))await p.fill('#stPart [name="'+k+'"]',v);
 await p.selectOption('#stPart [name=kind]','Interruptor');
 await p.click('#stPart button[type=submit],#stPart button.primary');
 await p.fill('#stTag','QF-01');await p.click('#stBind');
 await p.waitForSelector('#stDetach');
 const backup=await p.evaluate(()=>JSON.stringify(state));
 assert.match(await p.innerText('#stInfo'),/20 A/);
 const test=await p.evaluate(()=>{
  const clone=()=>JSON.parse(JSON.stringify(state));
  const errs=[];
  for(const fn of [d=>d.studio.assets[0].part='missing',d=>d.studio.parts[0].source='javascript:void(0)',d=>d.studio.parts[0].value='-1',d=>d.studio.version=9,d=>d.studio.assets.push(d.studio.assets[0])]){
   const d=clone();fn(d);try{readProject(d)}catch(e){errs.push(e.message)}
  }
  const old=clone();delete old.studio;readProject(old);
  let r=circuitCalc(state.circuits[0]),before=$('stInfo').textContent;
  const c=state.circuits[0];
  if(conductorCalc({...c,groupFactor:1.1}).status!=='PENDIENTE'||autoSizeCircuit({...c,groupFactor:1.1}).ok||autoSizeCircuit({...c,tempFactor:1.05}).ok)throw Error('Factores fuera del alcance');
  if(conductorCalc({...c,length:1e308,r:1e308}).status!=='PENDIENTE')throw Error('Desbordamiento');
  const orig=state.circuits[0].w;state.circuits[0].w=2*orig;renderAll();
  if(before===$('stInfo').textContent||Math.abs(circuitCalc(state.circuits[0]).I-2*r.I)>1e-9)throw Error('Sin vínculo eléctrico');
  state.circuits[0].w=orig;renderAll();
  return errs;
 });
 assert.equal(test.length,5);
 if(process.env.AYORK_PREVIEW)require('node:fs').writeFileSync('ejemplo.json',backup);
 await p.reload();await p.waitForSelector('#studio.active');
 assert.equal(await p.evaluate(()=>state.studio.assets.length),1);
 await p.selectOption('#stPick',{index:1});
 const before=await p.innerHTML('#stScene');
 await p.selectOption('#stView',{label:'Planta'});assert.notEqual(before,await p.innerHTML('#stScene'));
 await p.selectOption('#stView',{label:'Isométrica'});
 for(const [id,name] of [['stExport','activos.csv'],['stSvg','modelo.svg']]){
  const d=p.waitForEvent('download');await p.click('#'+id);const file=await d;
  if(process.env.AYORK_PREVIEW)await file.saveAs(name);
 }
 if(process.env.AYORK_PREVIEW){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(800);await p.screenshot({path:'modelo.png'})}
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);
 const width=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('Móvil',width);assert(width<=390);
 await p.setViewportSize({width:1450,height:940});
 await p.click('#stReport');await p.emulateMedia({media:'print'});
 assert.match(await p.locator('.folio .diagram').first().textContent(),/QF-01/);
 assert.match(await p.locator('.folio').last().innerText(),/QF-01/);
 if(process.env.AYORK_PREVIEW)await p.pdf({path:'inventario.pdf',preferCSSPageSize:true});
 console.log('OK catálogo, vínculos, recálculo, JSON, móvil, informe y descargas');
 const edit=invite('A','Ana','editor'),review=invite('A','Luis','revisor'),read=invite('A','Eva','lector'),other=invite('B','Leo','editor');
 const post=async(key,body,origin=url)=>{const r=await fetch(url+'/review',{method:'POST',headers:{Authorization:'Bearer '+key,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});return [r.status,await r.json()]};
 const login=async key=>{
  const x=await page(url+'/#account');await x.fill('#stKey',key);await x.click('#stJoin');await x.waitForSelector('#stWork:visible');return x;
 };
 assert.equal((await post(edit,{op:'submit',version:0,revision:'',count:0,note:'Inválido',model:{id:'Z',name:'Prueba',rows:[]}}))[0],422);
 assert.equal((await post('invalid',{op:'read'}))[0],401);
 assert.equal((await post(edit,{op:'read'},'https://example.org'))[0],403);
 const ed=await login(edit);
 await ed.setInputFiles('#importFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(backup)});
 await ed.waitForFunction(()=>state.studio?.assets.length===1);
 assert.equal(await ed.evaluate(()=>localStorage.getItem('ayork-v2')),null);
 async function act(x,op,note){
  await x.fill('#stNote',note);
  const wait=x.waitForResponse(r=>r.url()===url+'/review'&&JSON.parse(r.request().postData()).op!=='series');
  await x.click('[data-op='+op+']');const response=await wait;assert.equal(response.status(),200,await response.text());await x.waitForTimeout(120);
 }
 await act(ed,'submit','Entrega inicial');
 assert.equal(await ed.innerText('#projectStatus').then(x=>x.toLowerCase()),'en revisión');
 const rv=await login(review);
 assert.match(await rv.innerText('#stVersions'),/QF-01/);
 const first=(await post(read,{op:'read'}))[1],body={revision:first.revision,version:1,count:0,op:'approve',note:'Prueba'};
 assert.equal((await post(edit,body))[0],403);assert.equal((await post(read,body))[0],403);
 assert.equal((await post(other,{op:'read'}))[1].versions.length,0);
 assert.equal((await post(other,body))[0],409);
 await rv.selectOption('#stTarget',{index:1});await act(rv,'comment','Revisar <equipo>');assert.equal(await rv.locator('#stVersions equipo').count(),0);
 assert.equal((await post(review,body))[0],409);
 await act(rv,'return','Actualizar potencia');
 await ed.click('#stRefresh');await ed.waitForSelector('#stVersions details');
 await ed.waitForFunction(()=>$('projectStatus').textContent==='Requiere correcciones',null,{timeout:2500});
 await ed.evaluate(()=>{state.circuits[0].w*=2;renderAll()});
 await act(ed,'submit','Potencia actualizada');
 await rv.click('#stRefresh');await rv.waitForSelector('[data-op=approve]');
 await act(rv,'approve','Visto bueno documental');
 async function clickAndCheck(page,selector){
  const w=page.waitForResponse(r=>r.url()===url+'/review'&&(selector==='[data-series]'||JSON.parse(r.request().postData()).op!=='series'));await page.click(selector);
  const res=await w;await page.waitForTimeout(180);assert.equal(res.status(),200,selector+' '+res.status());
 }
 await clickAndCheck(ed,'#stRefresh');
 assert.match(await ed.textContent('#progressReview'),/Ficha aprobada por/);
 await ed.evaluate(()=>{state.project.address+=' cambio';persist()});
 await ed.waitForFunction(()=>$('projectStatus').textContent==='Cambios sin revisar',null,{timeout:2500});
 await ed.evaluate(()=>{state.project.address=state.project.address.slice(0,-7);persist()});
 await ed.waitForFunction(()=>$('projectStatus').textContent==='Ficha aprobada',null,{timeout:2500});
 console.log('OK revisión, devolución, aprobación de ficha y edición fuera del resumen');
 await clickAndCheck(ed,'#opSave');
 const copyWait=ed.waitForEvent('download');await clickAndCheck(ed,'#opGet');
 const stored=JSON.parse(require('node:fs').readFileSync(await (await copyWait).path(),'utf8'));
 assert.equal(stored.studio.assets[0].tag,'QF-01');
 await ed.click('#opCreate summary');
 await ed.fill('#opOrder [name=task]','Inspección de la documentación');
 await ed.fill('#opOrder [name=owner]','Equipo de pruebas');
 await ed.fill('#opOrder [name=due]','2025-12-01');
 await clickAndCheck(ed,'#opOrder button');
 await ed.click('#opCreate summary');
 for(const step of ['startOrder','finishOrder']){
  await ed.fill('#opOrders [name=note]','Acta de ejemplo');
  await clickAndCheck(ed,'[data-step='+step+'] button');
 }
 await clickAndCheck(rv,'#stRefresh');
 assert.equal(await rv.locator('#opVault').isVisible(),false);
 await rv.fill('#opOrders [name=note]','Cierre del caso simulado');
 await clickAndCheck(rv,'[data-step=closeOrder] button');
 await clickAndCheck(ed,'#stRefresh');
 assert.match(await ed.innerText('#opOrders'),/Cerrada/);
 await ed.click('#opAdd summary');
 for(const [k,v] of Object.entries({id:'TEMP_01',metric:'Temperatura',source:'Ensayo de banco',seconds:'60',calibration:'2024-01-01'}))await ed.fill('#opSensor [name='+k+']',v);
 await ed.selectOption('#opUnit','°C');
 await clickAndCheck(ed,'#opSensor button');await ed.click('#opAdd summary');
 const temp=ed.waitForEvent('download');await ed.click('[data-template]');
 const batch=JSON.parse(require('node:fs').readFileSync(await (await temp).path(),'utf8'));
 batch.samples=[{at:'2025-01-01T12:00:00.000Z',value:23.2,quality:'Buena'},{at:'2025-01-01T12:03:00.000Z',value:25.7,quality:'Dudosa'}];
 const uploaded=ed.waitForResponse(r=>r.url()===url+'/review'&&JSON.parse(r.request().postData()).op!=='series');
 await ed.setInputFiles('[data-import]',{name:'datos.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(batch))});
 assert.equal((await uploaded).status(),200);await ed.waitForSelector('.opMetric');
 assert.match(await ed.innerText('#opSignals'),/Dato antiguo/);
 await ed.waitForSelector('#trChart svg');
 await ed.click('#trConfig summary');
 await ed.fill('#trRule [name=min]','18');
 await ed.fill('#trRule [name=max]','22');
 await ed.fill('#trRule [name=reason]','Escenario de prueba, sin valor normativo');
 await clickAndCheck(ed,'#trRule button');
 await ed.waitForFunction(()=>document.getElementById('trChart').innerText.includes('1 de 1'));
 assert.match(await ed.innerText('#trChart'),/No evaluable/);
 assert.equal(await ed.locator('#trChart svg rect').count(),1);
 await ed.selectOption('#trAuto','15');
 await ed.selectOption('#trWindow','3600');
 await ed.waitForFunction(()=>document.getElementById('trStatus').innerText.includes('Consultado'));
 const previous=await ed.innerText('#trStatus');
 await ed.waitForFunction(x=>document.getElementById('trStatus').innerText!==x,previous,{timeout:24000});
 await ed.selectOption('#trAuto','0');
 await clickAndCheck(rv,'#stRefresh');
 await rv.waitForSelector('#trChart svg');
 assert.equal(await rv.locator('#trConfig').isVisible(),false);
 assert.match(await rv.innerText('#trChart'),/1 de 1/);
 console.log('OK límites, calidad, gráfico, actualización periódica y permisos');
 
 await ed.evaluate(()=>go('studio',{instant:true}));
 await ed.selectOption('#stPick',{index:1});
 assert.match(await ed.innerText('#opHint'),/25[.,]7 °C/);
 await ed.click('#opJump');
 const series=ed.waitForEvent('download');await clickAndCheck(ed,'[data-series]');
 assert.equal(JSON.parse(require('node:fs').readFileSync(await (await series).path(),'utf8')).samples.length,2);
 if(process.env.AYORK_PREVIEW){
  await ed.setViewportSize({width:1450,height:1430});
  await ed.click('#opOrders details summary');
  await ed.click('#opSignals details summary');
  await ed.locator('#opPanel').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await ed.waitForTimeout(500);
  await ed.locator('#trend').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await ed.waitForTimeout(400);
  await ed.locator('#trend').screenshot({path:'historico.png'});
  require('node:fs').writeFileSync('preview-muestras.json',JSON.stringify(batch,null,2));
  require('node:fs').writeFileSync('preview-proyecto.json',JSON.stringify(stored,null,2));
 }
 assert.match(await ed.innerText('#condition'),/Calidad insuficiente/);
 assert.match(await ed.textContent('#stScene'),/SIM · Dudosa/);
 assert.equal(await ed.locator('#coDraft').count(),0);
 const now=Date.now()-5000;
 const ramp=Array.from({length:16},(_,i)=>({at:new Date(now-(15-i)*60000).toISOString(),value:18.5+i*.2,quality:'Buena'}));
 async function upload(data,id='TEMP_01'){
  const event=ed.waitForResponse(r=>r.url()===url+'/review'&&JSON.parse(r.request().postData()).op==='samples',{timeout:6000});
  await ed.setInputFiles('[data-import='+id+']',{name:'serie.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  assert.equal((await event).status(),200);
 }
 await upload({...batch,samples:ramp});
 await ed.waitForFunction(()=>$('condition').innerText.includes('Posible cruce'),null,{timeout:6000});
 assert.match(await ed.textContent('#stScene'),/SIM · 21[.,]5/);
 assert.equal(await ed.locator('#coDraft').count(),0);
 const dl=ed.waitForEvent('download');await ed.click('#coFile');
 const file=await dl;await file.saveAs('condicion.html');
 const rep=await page(pathToFileURL(path.resolve('condicion.html')).href);
 assert.match(await rep.innerText('body'),/SIMULACIÓN/);
 assert.match(await rep.innerText('body'),/Posible cruce del máximo/);
 assert.equal(await rep.locator('script').count(),0);
 assert.equal(await rep.locator('svg circle').count(),16);
 assert(!(await rep.content()).includes(edit));
 const ec=ed.waitForEvent('download');await ed.click('#coExcel38');
 const conditionWorkbook=await ec;
 const cv=conditionWorkbook.suggestedFilename().match(/-([A-F0-9]{8})\.xlsx$/)[1];
 assert.equal(file.suggestedFilename(),'AYORK-Condicion-TEMP_01-'+cv+'.html');
 assert.match(await rep.innerText('header'),new RegExp(cv));
 const contents=require('node:fs').readFileSync(await conditionWorkbook.path());
 for(const value of [cv,'Lecturas','Posible cruce','xl/media/figura1.png','21.5']){
  assert(contents.includes(Buffer.from(value)),value);
 }
 await conditionWorkbook.saveAs('condicion.xlsx');
 await rep.pdf({path:'condicion.pdf',format:'A4',printBackground:true});await rep.close();
 await ed.evaluate(()=>go('studio',{instant:true}));
 await ed.locator('#stScene').screenshot({path:'gemelo.png'});
 await ed.evaluate(()=>go('account',{instant:true}));
 await ed.locator('#trend').screenshot({path:'pronostico.png'});
 console.log('OK proyección simulada, modelo 3D, informe autónomo y PDF');
 await ed.click('#opAdd summary');
 for(const [k,v] of Object.entries({id:'BANCO',metric:'Temperatura',source:'Banco ficticio',seconds:'60',calibration:'2024-01-01'}))await ed.fill('#opSensor [name='+k+']',v);
 await ed.selectOption('#opUnit','°C');await ed.selectOption('#opSensor [name=origin]','Medido');
 await clickAndCheck(ed,'#opSensor button');await ed.click('#opAdd summary');
 await ed.selectOption('#trSensor','BANCO');
 if(!await ed.locator('#trConfig').evaluate(e=>e.open))await ed.click('#trConfig summary');
 await ed.fill('#trRule [name=max]','22');await ed.fill('#trRule [name=reason]','Prueba aislada de interfaz');
 await clickAndCheck(ed,'#trRule button');
 await upload({...batch,source:'Banco ficticio',origin:'Medido',sensor:'BANCO',samples:ramp},'BANCO');
 await ed.waitForSelector('#coDraft',{timeout:5000});
 await ed.locator('.fieldSetup summary').click();
 const form=ed.locator('[data-device=BANCO]');
 await form.locator('[name=host]').fill('192.168.30.14');await form.locator('[name=mac]').fill('AA:BB:CC:11:22:33');
 await form.locator('[name=component]').fill('temperature:100');
 async function config(){
  const event=ed.waitForEvent('download',{timeout:5000});await form.locator('button').click();
  const c=JSON.parse(require('node:fs').readFileSync(await (await event).path(),'utf8'));
  assert.equal(c.mac,'AABBCC112233');assert.equal(c.project,stored.studio.id);assert.equal(c.sensor,'BANCO');
  assert.equal(c.component,'temperature:100');assert.equal(c.unit,'°C');assert.equal(c.port,80);assert.equal(c.origin,'Medido');
  return c;
 }
 assert.equal((await config()).verified,false);
 await form.locator('[name=verified]').check();await form.locator('[name=checkRef]').fill('ACTA-12');
 assert.equal((await config()).checkRef,'ACTA-12');
 await ed.locator('.fieldSetup summary').click();
 console.log('OK archivo de conexión Shelly sin credenciales, contraste y vínculo del canal');
 await ed.click('#coDraft');assert.match(await ed.inputValue('#opOrder [name=task]'),/BANCO/);
 assert.equal((await post(read,{op:'read'}))[1].orders.length,1);
 await ed.click('#opCreate summary');
 console.log('OK canal de ensayo declarado medido, borrador sin registro automático');
 await ed.setViewportSize({width:390,height:844});await ed.waitForTimeout(400);
 assert(await ed.evaluate(()=>document.documentElement.scrollWidth<=390));
 console.log('OK respaldo completo, orden con revisión, canal, importación, inspector y exportación');
 const last=(await post(read,{op:'read'}))[1];
 assert.equal(last.versions[1].decision.revision,last.revision);assert.equal(last.versions[0].status,'Observada');
 assert.equal(last.versions[1].status,'Aprobada');assert.equal(last.versions[0].comments.length,1);
 assert(!JSON.stringify(last).includes(edit));assert(revoke('A','Eva'));assert.equal((await post(read,{op:'read'}))[0],401);
 const exp=rv.waitForEvent('download');await rv.click('#stHistory');const history=JSON.parse(require('node:fs').readFileSync(await (await exp).path(),'utf8'));assert.equal(history.versions.length,2);assert(!JSON.stringify(history).includes(review));
 await rv.click('#stExit');await rv.waitForSelector('#stJoin:visible');assert.equal((await post(review,{op:'read'}))[0],401);
 await ed.click('#stExit');await ed.waitForSelector('#stJoin:visible');assert.equal(await ed.locator('#stScene [data-live],#coFile').count(),0);
 assert.deepEqual(errors,[]);
 console.log('OK dos equipos, tres roles, aislamiento, conflictos, comentarios, decisiones, revocación y salida');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

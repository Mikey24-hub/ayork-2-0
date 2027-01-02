'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes,createHash}=require('node:crypto');
const service=require('../review.cjs');

(async()=>{
 const file='expedientes-qa-'+randomBytes(8).toString('hex')+'.sqlite';
 const password='Cuenta de ensayo '+randomBytes(16).toString('hex');
 const browser=await chromium.launch({channel:'chrome'});
 let server,app,base;
 async function stop(){if(server?.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()})}
 async function start(){
  app=service(file);server=app.server;
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
 }
 const api=async(route,body,token)=>{
  const r=await fetch(base+route,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
  return {status:r.status,data:await r.json()};
 };
 const docs=(key,body,project='norte')=>api('/document-review',{project,...body},key);
 try{
  await start();
  const invite=app.registerInvite('ProyectoQA','Gestora','lector');
  const registration=await api('/account/register',{invitation:invite,password});
  assert.equal(registration.status,200);
  app.setManager('ProyectoQA','Gestora',true);
  const manager=(await api('/account/login',{team:'ProyectoQA',user:'Gestora',password})).data.token;
  const invitation=app.registerInvite('ProyectoQA','Editor','editor');
  const reviewerInvitation=app.registerInvite('ProyectoQA','Revision','revisor');
  assert.equal((await api('/account/register',{invitation:reviewerInvitation,password})).status,200);
  const reader=app.invite('ProyectoQA','Consulta','lector');
  const other=app.invite('OtroEquipo','Revision','revisor');
  for(const key of ['norte','sur'])assert.equal((await api('/project',{op:'create',project:key,label:key},manager)).status,200);
  for(const [user,role,project] of [['Revision','revisor','norte'],['Consulta','lector','norte'],['Consulta','lector','sur']])
   assert.equal((await api('/project',{op:'grant',user,role,project},manager)).status,200);
  assert.equal((await docs(other,{op:'list'})).status,403);
  assert.equal((await docs(manager,{op:'list'})).status,403);

  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#dashboard');await page.evaluate(()=>$('splash')?.click());
  await page.getByRole('button',{name:'Cuenta',exact:true}).click();
  assert(await page.locator('#ayorkLogin22').isVisible());
  await page.locator('#ayorkRegister22 [name=invitation]').fill(invitation);
  await page.locator('#ayorkRegister22 [name=password]').fill(password);
  const registered=page.waitForResponse(r=>r.url()===base+'/account/register');
  await page.locator('#ayorkRegister22 button').click();
  const editor=(await (await registered).json()).token;
  await page.waitForFunction(()=>$('stRole').textContent.includes('Editor'));
  assert.equal((await api('/project',{op:'grant',user:'Editor',role:'editor',project:'norte'},manager)).status,200);
  await page.locator('#reloadProjects24').click();
  await page.waitForFunction(()=>$('pickProject24').options.length===2);
  await page.selectOption('#pickProject24','norte');
  await page.waitForFunction(()=>$('stRole').textContent.endsWith('norte'));
  let reviewer=(await api('/account/login',{team:'ProyectoQA',user:'Revision',password})).data.token;
  const sample=fs.readFileSync(path.resolve(__dirname,'../ejemplos/armonicos-r22.json'),'utf8');
  const fixture=await page.evaluate(raw=>{
   state=readProject(JSON.parse(raw));projectWrite();projectRead();
   return {issue:issueCode18(),version:engineeringReport38.version};
  },sample);
  assert.equal(fixture.issue,'A1605948');
  await page.evaluate(()=>go('reports',{instant:true}));
  const pdf=await page.pdf({preferCSSPageSize:true});
  await page.getByRole('button',{name:'Cuenta',exact:true}).click();
  await page.locator('#documentReview25 summary').click();
  await page.waitForFunction(()=>$('docList25').textContent.includes('Sin expedientes'));
  assert.equal(await page.locator('#versionDocs38').textContent(),fixture.version);
  await page.locator('#submitDocs25 [name=pdf]').setInputFiles({name:'memoria.pdf',mimeType:'application/pdf',buffer:pdf});
  await page.locator('#submitDocs25 [name=note]').fill('Base de revisión con expediente de contraste.');
  await page.locator('#submitDocs25 [name=confirmed]').check();
  await page.locator('#submitDocs25 button').click();
  await page.waitForFunction(()=>$('docDetail25').textContent.includes('Revisión 1'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  const one=(await docs(reader,{op:'list'})).data.revisions[0];
  assert.equal(one.status,'En revisión');
  const detail=(await docs(reader,{op:'detail',id:one.id})).data;
  assert(detail.files.length>=3);assert.equal(detail.issue,fixture.issue);
  const files=[];
  for(const item of detail.files){
   const found=await docs(reader,{op:'file',id:one.id,name:item.name});
   assert.equal(found.status,200);
   const bytes=Buffer.from(found.data.content,'base64');
   assert.equal(createHash('sha256').update(bytes).digest('hex'),item.digest);
   if(item.kind==='memoria')assert.deepEqual(bytes,pdf);
   if(item.kind==='excel'||item.kind==='unifilar'){
    assert(bytes.includes(Buffer.from(fixture.issue)));
    assert(bytes.includes(Buffer.from(fixture.version)));
   }
   files.push({...item,content:found.data.content});
  }
  assert.equal((await docs(reader,{op:'file',id:one.id,name:'calculos.xlsx'},'sur')).status,404,'Una autorización en Sur no abre Norte.');
  assert.equal((await docs(reader,{op:'submit'})).status,403);
  const decision={op:'decide',category:'calculos',id:one.id,manifest:one.manifest,approved:true,note:'Contrastado'};
  assert.equal((await docs(editor,decision)).status,403);
  assert.equal((await docs(reviewer,{...decision,manifest:'0'.repeat(64)})).status,409);
  assert.equal((await docs(reviewer,{...decision,op:'comment',category:'planos',note:'Verifiqué la identificación de las láminas.'})).status,200);
  const approvePage=await browser.newPage();
  approvePage.on('pageerror',e=>errors.push(e.message));
  approvePage.on('dialog',d=>d.accept());
  await approvePage.goto(base+'/#dashboard');await approvePage.evaluate(()=>$('splash')?.click());
  await approvePage.getByRole('button',{name:'Cuenta',exact:true}).click();
  await approvePage.locator('#ayorkLogin22 [name=team]').fill('ProyectoQA');
  await approvePage.locator('#ayorkLogin22 [name=user]').fill('Revision');
  await approvePage.locator('#ayorkLogin22 [name=password]').fill(password);
  const loggedIn=approvePage.waitForResponse(r=>r.url()===base+'/account/login');
  await approvePage.locator('#ayorkLogin22 button').click();
  reviewer=(await (await loggedIn).json()).token;
  await approvePage.waitForFunction(()=>$('pickProject24').options.length===2);
  await approvePage.selectOption('#pickProject24','norte');
  await approvePage.waitForFunction(()=>$('stRole').textContent.endsWith('norte'));
  await approvePage.locator('#documentReview25 summary').click();
  await approvePage.locator('#docList25 button').first().click();
  for(const report of files){
   const saved=approvePage.waitForEvent('download');
   await approvePage.getByRole('button',{name:'Descargar '+report.name,exact:true}).click();
   const download=await saved;
   assert.equal(download.suggestedFilename(),report.name);
   assert.equal(createHash('sha256').update(fs.readFileSync(await download.path())).digest('hex'),report.digest);
  }
  await approvePage.locator('#decideDocs25 [name=category]').selectOption('calculos');
  await approvePage.locator('#decideDocs25 [name=note]').fill('Contrastado en el expediente.');
  await approvePage.getByRole('button',{name:'Aprobar grupo'}).click();
  await approvePage.waitForFunction(()=>$('docDetail25').textContent.includes('Cálculos · Aprobada'));
  assert.equal((await docs(reviewer,{op:'detail',id:one.id})).data.status,'En revisión');
  assert.equal((await docs(reviewer,decision)).status,409);
  await approvePage.locator('#decideDocs25 [name=category]').selectOption('planos');
  await approvePage.locator('#decideDocs25 [name=note]').fill('Láminas verificadas contra memoria y Excel.');
  await approvePage.getByRole('button',{name:'Aprobar grupo'}).click();
  await approvePage.waitForFunction(()=>$('docDetail25').textContent.includes('Planos · Aprobada'));
  const all=await docs(reviewer,{op:'detail',id:one.id});
  assert.equal(all.data.status,'Aprobada');assert.equal(all.data.events.length,4);
  const draft={op:'submit',previous:one.id,design:detail.design,issue:fixture.issue,note:'Aclaración de las láminas.',pdfConfirmed:true,files};
  assert.equal((await docs(editor,draft)).status,409,'Los mismos archivos no crean otra revisión.');
  const modified=files.map(f=>f.kind!=='unifilar'?f:{...f,content:Buffer.concat([Buffer.from(f.content,'base64'),Buffer.from('\n')]).toString('base64')});
  const invalid=await docs(editor,{...draft,issue:'00000000',files:modified});
  assert.equal(invalid.status,422,'Rechaza planos o Excel de otra emisión.');
  const two=await docs(editor,{...draft,files:modified});
  assert.equal(two.status,200,JSON.stringify(two.data).slice(0,300));
  assert.equal(two.data.status,'En revisión');
  assert(two.data.changes.length>0&&two.data.changes.every(f=>f.change==='Modificado'&&f.name.endsWith('.svg')));
  assert.equal((await docs(reviewer,decision)).status,409);
  const observed=await docs(reviewer,{...decision,id:two.data.id,manifest:two.data.manifest,approved:false,note:'Requiere aclaración de alcance.'});
  assert.equal(observed.data.status,'Observada');
  await api('/project',{op:'grant',user:'Consulta',role:null,project:'norte'},manager);
  assert.equal((await docs(reader,{op:'detail',id:one.id})).status,403);
  assert.deepEqual(errors,[]);
  await approvePage.close();
  await page.close();
  await stop();await start();
  const fresh=app.invite('ProyectoQA','Revision','revisor');
  const list=await docs(fresh,{op:'list'});
  assert.deepEqual(list.data.revisions.map(r=>r.status),['Observada','Aprobada']);
  console.log('PASS presentación desde la página, SHA, aislamiento, decisiones separadas e historial persistente');
 }finally{
  await browser.close();
  await stop();
  if(fs.existsSync(file))fs.unlinkSync(file);
 }
})().catch(err=>{console.error(err);process.exitCode=1});

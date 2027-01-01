'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const service=require('../review.cjs');

(async()=>{
 const file='proyectos-qa-'+randomBytes(8).toString('hex')+'.sqlite';
 const password='Cuenta de ensayos '+randomBytes(15).toString('hex');
 const browser=await chromium.launch({channel:'chrome'});
 let server;
 async function stop(){
  if(server?.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
 }
 try{
  let app,base;
  async function start(){
   app=service(file);server=app.server;
   await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
   base='http://127.0.0.1:'+server.address().port;
  }
  await start();
  const api=async(path,body,key)=>{
   const r=await fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(body)});
   return {status:r.status,data:await r.json()};
  };
  const project=(key,body)=>api('/project',body,key);
  const review=(key,body)=>api('/review',body,key);
  const register=async(team,user,role)=>{
   const call=await api('/account/register',{invitation:app.registerInvite(team,user,role),password});
   assert.equal(call.status,200);return call.data.token;
  };
  const login=async(team,user)=>{
   const call=await api('/account/login',{team,user,password});
   assert.equal(call.status,200);return call.data.token;
  };
  await register('Equipo','Gestora','lector');
  app.setManager('Equipo','Gestora',true);
  const admin=await login('Equipo','Gestora');
  const ed=await register('Equipo','Editora','editor');
  const rd=await register('Equipo','Lectura','lector');
  const rv=await register('Equipo','Revision','revisor');
  await register('Otro','Gestora','lector');
  app.setManager('Otro','Gestora',true);
  const apart=await login('Otro','Gestora');
  assert.equal((await project(rd,{op:'create',project:'norte',label:'Norte'})).status,403);
  assert.equal((await project(admin,{op:'catalog',team:'Otro'})).status,422);
  async function create(key,name){
   const r=await project(admin,{op:'create',project:key,label:name});assert.equal(r.status,200,JSON.stringify(r.data));
  }
  const grant=(user,role,key)=>project(admin,{op:'grant',project:key,user,role});
  await create('norte','Edificio Norte');await create('sur','Edificio Sur');
  assert.equal((await project(apart,{op:'create',project:'norte',label:'Distinto equipo'})).status,200);
  assert.equal((await grant('Lectura','editor','norte')).status,422);
  for(const [who,role,id] of [['Editora','editor','norte'],['Editora','editor','sur'],['Lectura','lector','norte'],['Revision','revisor','norte']])
   assert.equal((await grant(who,role,id)).status,200);
  assert.equal((await review(admin,{op:'read',project:'norte'})).status,403,'Un gestor sin permiso no abre ingeniería.');
  assert.deepEqual((await project(rd,{op:'list'})).data.projects.map(p=>p.id),['general','norte']);
  const model=name=>({id:'plano',name,rows:[{id:'c_c1',label:'Cuadro',summary:'Protección de ensayo'}]});
  const submit=(id,name)=>review(ed,{op:'submit',...(id?{project:id}:{}),version:0,revision:'',count:0,note:'Ensayo',model:model(name)});
  let n=await submit('norte','Memoria privada Norte'),s=await submit('sur','Memoria privada Sur');
  assert.equal(n.status,200);assert.equal(s.status,200);
  const legacy=await submit(null,'Trabajo histórico');
  assert.equal(legacy.status,200);
  const copy=(project,revision,name)=>review(ed,{op:'copySave',project,revision,epoch:0,payload:{project:{project:{name},studio:{id:'plano',version:1,assets:[],parts:[]},circuits:[{id:'c1'}]}}});
  assert.equal((await copy('norte',n.data.revision,'Respaldo Norte')).status,200);
  assert.equal((await copy('sur',s.data.revision,'Respaldo Sur')).status,200);
  const readCopy=(id,key)=>review(key,{op:'copyRead',project:id,payload:{seq:1}});
  assert.equal((await readCopy('norte',ed)).data.body.project.name,'Respaldo Norte');
  assert.equal((await readCopy('sur',ed)).data.body.project.name,'Respaldo Sur');
  assert.equal((await readCopy('norte',rd)).status,403);
  assert.equal((await readCopy('sur',rd)).status,403);
  assert.equal((await review(rd,{op:'history',project:'sur'})).status,403);
  assert.equal((await review(apart,{op:'read',project:'norte'})).status,403);
  const good=await review(rd,{op:'read',project:'norte'});
  assert.equal(good.data.versions[0].model.name,'Memoria privada Norte');
  assert.deepEqual(good.data.copies,[]);
  assert.equal((await review(rv,{op:'approve',project:'sur',revision:s.data.revision,version:1,count:0,note:'Revisión'})).status,403);
  assert.equal((await review(rv,{op:'approve',project:'norte',revision:n.data.revision,version:1,count:0,note:'Revisión'})).status,200);
  assert.equal((await grant('Lectura',null,'norte')).status,200);
  assert.equal((await review(rd,{op:'read',project:'norte'})).status,403);
  const personal=await project(rd,{op:'access'});
  assert.equal(personal.status,200);
  assert(personal.data.rows.some(x=>x.kind==='Apertura de proyecto'&&x.project==='norte'));
  assert(personal.data.rows.some(x=>x.kind==='Acceso denegado'&&x.project===null));
  assert.equal((await project(rd,{op:'access',user:'Editora'})).status,403);
  assert.equal((await project(admin,{op:'access',user:'Lectura'})).data.user,'Lectura');
  assert.equal((await project(apart,{op:'access',user:'Lectura'})).status,404);
  assert.equal((await project(admin,{op:'restrict',project:'general',label:'Proyecto histórico'})).status,200);
  assert.equal((await review(rd,{op:'read'})).status,403);
  assert.equal((await grant('Lectura','lector','general')).status,200);
  assert.equal((await review(rd,{op:'read'})).data.versions[0].model.name,'Trabajo histórico');
  const hist=await review(rd,{op:'history'});
  assert(hist.data.events.every(x=>x.action==='submit'));
  for(let i=0;i<53;i++)assert.equal((await review(ed,{op:'read',project:i%2?'norte':'sur'})).status,200);
  const first=(await project(ed,{op:'access'})).data;
  assert.equal(first.rows.length,50);
  assert(first.next);
  const older=(await project(ed,{op:'access',before:first.next})).data;
  assert(older.rows.length>0&&older.rows.every(x=>x.id<first.next));

  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#account');
  await page.evaluate(()=>$('splash')?.click());
  await page.locator('#ayorkLogin22 [name=team]').fill('Equipo');
  await page.locator('#ayorkLogin22 [name=user]').fill('Gestora');
  await page.locator('#ayorkLogin22 [name=password]').fill(password);
  await page.locator('#ayorkLogin22 button').click();
  await page.waitForFunction(()=>$('stWork')&&!$('stWork').hidden);
  assert(await page.locator('#opPanel').isHidden(),'Gestora sin permisos de proyecto.');
  await page.locator('#projectAdmin24 summary').click();
  await page.locator('#grant24 [name=project]').selectOption('norte');
  await page.locator('#grant24 [name=user]').fill('Gestora');
  await page.locator('#grant24 [name=role]').selectOption('lector');
  await page.locator('#grant24 button[type=submit]').click();
  await page.waitForFunction(()=>$('stRole').textContent.includes('Edificio Norte'));
  await page.locator('#projectHistory24 summary').click();
  await page.locator('#access24 [name=user]').fill('Lectura');
  await page.locator('#access24 button[type=submit]').click();
  await page.waitForFunction(()=>$('accessRows24').textContent.includes('Acceso denegado'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
  assert.deepEqual(errors,[]);
  await page.close();
  await stop();
  await start();
  const saved=await login('Equipo','Lectura');
  assert((await project(saved,{op:'access'})).data.rows.some(x=>x.kind==='Apertura de proyecto'));
  assert.equal((await review(saved,{op:'read',project:'norte'})).status,403);
  assert.equal((await review(saved,{op:'read'})).data.versions[0].model.name,'Trabajo histórico');
  const plain=fs.readFileSync(file);
  assert(!plain.includes(Buffer.from(password))&&!plain.includes(Buffer.from(rd)));
  console.log('PASS proyectos, respaldo, revisión, revocación inmediata, histórico privado, UI móvil y persistencia');
 }finally{
  await browser.close();
  await stop();
  if(fs.existsSync(file))fs.unlinkSync(file);
 }
})().catch(e=>{console.error(e);process.exitCode=1});

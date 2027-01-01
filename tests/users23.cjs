'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const service=require('../review.cjs');

(async()=>{
 const file='gestores-qa-'+randomBytes(8).toString('hex')+'.sqlite';
 const oldPassword='Prueba anterior '+randomBytes(12).toString('hex');
 const newPassword='Prueba nueva '+randomBytes(12).toString('hex');
 const browser=await chromium.launch({channel:'chrome'});
 let server;
 try{
  const app=service(file);server=app.server;
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const request=async(path,data,token)=>{
   const r=await fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
   return {status:r.status,value:await r.json()};
  };
  const register=async(team,user,role)=>{
   const invitation=app.registerInvite(team,user,role),r=await request('/account/register',{invitation,password:oldPassword});
   assert.equal(r.status,200,JSON.stringify(r.value));return r.value.token;
  };
  const login=(team,user,password=oldPassword)=>request('/account/login',{team,user,password});
  const manage=(token,data)=>request('/account/manage',data,token);
  const registrar=await register('EquipoQA','Gestora','lector');
  const editor=await register('EquipoQA','Operador','editor');
  await register('OtroEquipo','OtraCuenta','lector');
  const temporary=app.invite('EquipoQA','Temporal','lector');
  assert.equal((await manage(temporary,{op:'list'})).status,403);
  assert.equal((await manage(editor,{op:'list'})).status,403);
  assert.equal(app.setManager('EquipoQA','Gestora',true),true);
  assert.equal((await manage(registrar,{op:'list'})).status,401);
  const temporaryManager=app.invite('EquipoQA','Gestora','lector');
  assert.equal((await manage(temporaryManager,{op:'list'})).status,403);
  const leader=(await login('EquipoQA','Gestora')).value.token;
  let roster=await manage(leader,{op:'list'});
  assert.equal(roster.status,200);
  assert.deepEqual(roster.value.rows.map(m=>m.user),['Gestora','Operador','Temporal']);
  assert(roster.value.rows.every(m=>Object.keys(m).sort().join(',')==='enabled,manager,registered,role,user'));
  const me=(await request('/review',{op:'read'},leader)).value.me;
  assert.equal(me.role,'lector');assert.equal(me.manager,true);
  assert.equal((await request('/review',{op:'submit'},leader)).status,403);
  assert.equal((await manage(leader,{op:'list',team:'OtroEquipo'})).status,422);
  assert.equal((await manage(leader,{op:'role',user:'Gestora',role:'editor'})).status,403);
  assert.equal((await manage(leader,{op:'recover',user:'Gestora'})).status,403);
  const invited=await manage(leader,{op:'invite',user:'Visita',role:'lector'});
  assert.equal(invited.status,200);
  const visitor=await request('/account/register',{invitation:invited.value.code,password:oldPassword});
  assert.equal(visitor.status,200);
  assert.equal((await request('/review',{op:'read'},visitor.value.token)).value.me.role,'lector');
  assert.equal((await manage(leader,{op:'role',user:'Operador',role:'revisor'})).status,200);
  assert.equal((await request('/review',{op:'read'},editor)).status,401);
  const operator=await login('EquipoQA','Operador');
  assert.equal((await request('/review',{op:'read'},operator.value.token)).value.me.role,'revisor');
  assert.equal((await manage(leader,{op:'state',user:'Operador',enabled:false})).status,200);
  assert.equal((await login('EquipoQA','Operador')).status,401);
  assert.equal((await manage(leader,{op:'state',user:'Operador',enabled:true})).status,200);
  const resumed=(await login('EquipoQA','Operador')).value.token;
  const expired=(await manage(leader,{op:'recover',user:'Operador'})).value.code;
  const clock=Date.now;
  try{
   const now=clock();
   Date.now=()=>now+16*60*1000;
   assert.equal((await request('/account/reset',{recovery:expired,password:newPassword})).status,401);
  }finally{Date.now=clock}
  const superseded=(await manage(leader,{op:'recover',user:'Operador'})).value.code;
  const recovery=(await manage(leader,{op:'recover',user:'Operador'})).value.code;
  assert.equal((await request('/account/reset',{recovery:superseded,password:newPassword})).status,401);
  const attempts=await Promise.all([1,2].map(()=>request('/account/reset',{recovery,password:newPassword})));
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,401]);
  assert.deepEqual(attempts.find(x=>x.status===200).value,{ok:true});
  assert.equal((await request('/review',{op:'read'},resumed)).status,401);
  assert.equal((await login('EquipoQA','Operador')).status,401);
  assert.equal((await login('EquipoQA','Operador',newPassword)).status,200);

  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.goto(base+'/#account');await page.evaluate(()=>$('splash')?.click());
  await page.locator('#ayorkLogin22 [name=team]').fill('EquipoQA');
  await page.locator('#ayorkLogin22 [name=user]').fill('Gestora');
  await page.locator('#ayorkLogin22 [name=password]').fill(oldPassword);
  await page.locator('#ayorkLogin22 button').click();
  await page.locator('#manage23 summary').click();
  await page.waitForFunction(()=>$('userRows23').textContent.includes('Operador'));
  const row=page.locator('#userRows23 .check').filter({hasText:'Operador'});
  await row.getByRole('button',{name:'Emitir recuperación'}).click();
  await page.waitForFunction(()=>$('secretCode23').value.length===32);
  const uiCode=await page.locator('#secretCode23').inputValue();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.locator('#stExit').click();
  await page.locator('#ayorkRecovery23 summary').click();
  await page.locator('#ayorkReset23 [name=recovery]').fill(uiCode);
  await page.locator('#ayorkReset23 [name=password]').fill(oldPassword);
  await page.locator('#ayorkReset23 button').click();
  await page.waitForFunction(()=>$('stResponse').textContent.includes('Contraseña actualizada'));
  assert(await page.locator('#stWork').isHidden());
  assert(await page.locator('#secretCode23').inputValue()==='');
  assert.equal((await login('EquipoQA','Operador')).status,200);
  assert.equal(app.revoke('EquipoQA','Gestora'),true);
  assert.equal(app.reactivate('EquipoQA','Gestora'),true);
  const reactivated=await login('EquipoQA','Gestora');
  assert.equal(reactivated.status,200);
  assert.equal((await manage(reactivated.value.token,{op:'list'})).status,200);
  assert.deepEqual(errors,[]);

  const db=new DatabaseSync(file,{readOnly:true});
  try{
   const log=db.prepare('SELECT payload FROM audit_events').all().map(x=>x.payload).join('\\n');
   for(const action of ['Cambio de rol','Usuario suspendido','Usuario reactivado','Recuperación emitida','Contraseña restablecida'])assert(log.includes(action));
   for(const secret of [oldPassword,newPassword,recovery,uiCode])assert(!log.includes(secret)&&!fs.readFileSync(file).includes(Buffer.from(secret)));
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,6);
  }finally{db.close()}
  console.log('PASS roles, gestión por equipo, vigencia y uso único, revocación, interfaz móvil y auditoría');
 }finally{
  await browser.close();
  if(server?.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
  if(fs.existsSync(file))fs.unlinkSync(file);
 }
})().catch(e=>{console.error(e);process.exitCode=1});

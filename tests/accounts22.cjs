'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const start=require('../review.cjs');
(async()=>{
 const file='cuentas-prueba-'+randomBytes(8).toString('hex')+'.sqlite';
 const password='Ejemplo privado '+randomBytes(16).toString('hex');
 const browser=await chromium.launch({channel:'chrome'});
 let app;
 try{
  async function activate(){
   app=start(file);
   await new Promise((resolve,reject)=>app.server.once('error',reject).listen(0,'127.0.0.1',resolve));
   return 'http://127.0.0.1:'+app.server.address().port;
  }
  async function stop(){
   if(!app?.server.listening)return;
   await new Promise(resolve=>{app.server.close(resolve);app.server.closeAllConnections()});
  }
  let url=await activate();
  const code=app.registerInvite('ProyectoQA','UsuarioQA','lector');
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url+'/#account');
  await page.evaluate(()=>$('splash')?.click());
  await page.locator('#ayorkRegister22 [name=invitation]').fill(code);
  await page.locator('#ayorkRegister22 [name=password]').fill(password);
  await page.locator('#ayorkRegister22 button').click();
  await page.waitForFunction(()=>$('stWork')&&!$('stWork').hidden);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  const post=(route,data,token='')=>fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:url,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  assert.equal((await post('/account/register',{invitation:code,password})).status,401);
  const session=await post('/account/login',{team:'ProyectoQA',user:'UsuarioQA',password});
  assert.equal(session.status,200);
  const {token}=await session.json();
  const read=await post('/review',{op:'read'},token);
  assert.equal(read.status,200);
  assert.equal((await read.json()).me.role,'lector');
  const bad=await post('/account/login',{team:'ProyectoQA',user:'UsuarioQA',password:'Contraseña equivocada'});
  assert.equal(bad.status,401);
  assert(!JSON.stringify(await bad.json()).includes('UsuarioQA'));
  assert.equal((await post('/review',{op:'exit'},token)).status,200);
  assert.equal((await post('/review',{op:'read'},token)).status,401);
  await stop();
  url=await activate();
  await page.goto(url+'/#account');
  await page.evaluate(()=>$('splash')?.click());
  await page.locator('#ayorkLogin22 [name=team]').fill('ProyectoQA');
  await page.locator('#ayorkLogin22 [name=user]').fill('UsuarioQA');
  await page.locator('#ayorkLogin22 [name=password]').fill(password);
  await page.locator('#ayorkLogin22 button').click();
  await page.waitForFunction(()=>$('stWork')&&!$('stWork').hidden);
  assert(await page.locator('#stAccounts22').isHidden());
  await page.locator('#stExit').click();
  await page.waitForFunction(()=>$('stWork').hidden);
  app.revoke('ProyectoQA','UsuarioQA');
  assert.equal((await post('/account/login',{team:'ProyectoQA',user:'UsuarioQA',password})).status,401);
  const db=new DatabaseSync(file,{readOnly:true});
  try{
   const account=db.prepare('SELECT salt,digest FROM accounts').get();
   assert.equal(account.salt.length,16);
   assert.equal(account.digest.length,32);
   assert(!fs.readFileSync(file).includes(Buffer.from(password)));
   const events=db.prepare('SELECT payload FROM audit_events').all().map(x=>JSON.parse(x.payload).action);
   assert(events.includes('Registro de cuenta')&&events.includes('Inicio de sesión'));
  }finally{db.close()}
  assert.deepEqual(errors,[]);
  console.log('PASS registro, uso único, rol, reinicio, salida, revocación y SQLite');
 }finally{
  await browser.close();
  if(app?.server.listening)await new Promise(resolve=>{app.server.close(resolve);app.server.closeAllConnections()});
  if(fs.existsSync(file))fs.unlinkSync(file);
 }
})().catch(err=>{console.error(err);process.exitCode=1});


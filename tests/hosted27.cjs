'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const http=require('node:http');
const origin='https://ayork.example.com';
const root=path.resolve(__dirname,'..');
const app=require('../review.cjs');
const run=promisify(execFile);
const password='Contraseña de ejemplo 2027';

function request(port,target,body,headers={}){
 return new Promise((resolve,reject)=>{
  const data=body===undefined?undefined:JSON.stringify(body);
  const req=http.request({host:'127.0.0.1',port,path:target,method:data?'POST':'GET',headers:{
   Host:'ayork.example.com','X-Forwarded-Proto':'https',...(data?{Origin:origin,'Content-Type':'application/json'}:{}),...headers
  }},res=>{
   let body='';res.setEncoding('utf8');
   res.on('data',chunk=>{body+=chunk});res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}));
  });
  req.on('error',reject);req.end(data);
 });
}

(async()=>{
 assert.throws(()=>require('../team-origin.cjs')('https://user@ayork.example.com/'));
 assert.throws(()=>require('../team-origin.cjs')('http://ayork.example.com/'));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ayork-hosted-'));
 const file=path.join(dir,'equipos.sqlite');
 let server;
 async function start(){
  const service=app(file,null,origin);
  server=service.server;
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  return service;
 }
 async function stop(){
  if(server?.listening)await new Promise(resolve=>server.close(resolve));
 }
 try{
  const service=await start(), port=server.address().port;
  assert.equal((await request(port,'/',undefined,{Host:'otro.example.com'})).status,403);
  assert.equal((await request(port,'/',undefined,{'X-Forwarded-Proto':'http'})).status,403);
  assert.equal((await request(port,'/',undefined)).status,200);
  assert.equal((await request(port,'/index.html')).status,200);
  assert.equal((await request(port,'/docs/EJEMPLO-COMPLETO-AYORK.html')).status,200);
  assert.equal((await request(port,'/docs/%2e%2e/review.cjs')).status,404);
  assert.equal((await request(port,'/equipos.sqlite')).status,404);
  const invitation=service.registerInvite('QA','Creador','editor');
  assert.equal((await request(port,'/account/register',{invitation,password},{Origin:'https://otro.example.com'})).status,403);
  assert.equal((await request(port,'/account/register',{invitation,password})).status,200);
  assert.equal(service.setManager('QA','Creador',true),true);
  await stop();
  await start();
  const port2=server.address().port;
  const login=await request(port2,'/account/login',{team:'QA',user:'Creador',password});
  assert.equal(login.status,200);
  const bearer={Authorization:'Bearer '+JSON.parse(login.body).token};
  assert.equal((await request(port2,'/project',{op:'list'},bearer)).status,200);
  assert.equal((await request(port2,'/account/manage',{op:'list'},bearer)).status,200);
  await stop();
  if(process.platform!=='win32'){
   const socket=path.join(dir,'admin.sock');
   const child=spawn(process.execPath,[path.join(root,'hosted.cjs')],{
    env:{...process.env,AYORK_DATA_DIR:dir,AYORK_ADMIN_SOCKET:socket,AYORK_HOSTED_ORIGIN:origin,AYORK_PORT:String(port2)},
    stdio:['ignore','pipe','pipe']
   });
   const exit=new Promise(resolve=>child.once('exit',resolve));
   try{
    await new Promise((resolve,reject)=>{
     const time=setTimeout(()=>reject(Error('No inició el servicio alojado.')),8000);
     child.stdout.on('data',b=>{if(b.includes('AYORK listo')){clearTimeout(time);resolve()}});
     child.once('exit',code=>{clearTimeout(time);reject(Error('Servicio alojado salió con código '+code))});
    });
    assert.equal(fs.statSync(socket).mode&0o777,0o600);
    const invoke=(...args)=>run(process.execPath,[path.join(root,'admin-hosted.cjs'),socket,...args]);
    const {stdout}=await invoke('registro','QA','Revision','revisor');
    assert.equal((await request(port2,'/account/register',{invitation:stdout.trim(),password})).status,200);
    const backup=await invoke('respaldo');
    assert(fs.existsSync(backup.stdout.trim()));
   }finally{child.kill();await exit;}
  }
  console.log('PASS origen HTTPS detrás de proxy, registro por invitación, sesión y SQLite persistente');
 }finally{
  await stop();
  for(const name of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,name));
  fs.rmdirSync(dir);
 }
})().catch(error=>{console.error(error);process.exitCode=1});

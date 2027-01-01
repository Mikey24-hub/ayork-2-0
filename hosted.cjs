'use strict';
const fs=require('node:fs'),net=require('node:net'),path=require('node:path');
const origin=require('./team-origin.cjs')(process.env.AYORK_HOSTED_ORIGIN);
const data=process.env.AYORK_DATA_DIR;
const socket=process.env.AYORK_ADMIN_SOCKET;
const port=Number(process.env.AYORK_PORT||8787);
if(process.platform==='win32'||!origin||!data||!socket||!path.isAbsolute(data)||!path.isAbsolute(socket)||
   !Number.isInteger(port)||port<1024||port>65535)
 throw Error('En Linux configura AYORK_HOSTED_ORIGIN, AYORK_DATA_DIR y AYORK_ADMIN_SOCKET.');
process.umask(0o077);
const app=require('./review.cjs')(path.join(data,'equipos.sqlite'),null,origin.origin);
const admin=net.createServer(client=>{
 let request='';
 client.setEncoding('utf8');client.setTimeout(5000,()=>client.destroy());
 client.on('error',()=>client.destroy());
 client.on('data',chunk=>{
  request+=chunk;
  if(request.length>400)return client.destroy();
  if(!request.includes('\n'))return;
  const args=request.trim().split(/\s+/);
  const [action,team,user,role]=args;
  try{
   let result;
   if(action==='registro'&&args.length===4)result=app.registerInvite(team,user,role);
   else if(action==='administrador'&&args.length===3)result=app.setManager(team,user,true)?'Permiso asignado.':'Permiso vigente.';
   else if(action==='recuperar'&&args.length===3)result=app.issueRecovery(team,user);
   else if(action==='respaldo'&&args.length===1)result=app.backup();
   else throw Error('Usa registro, administrador, recuperar o respaldo.');
   client.end(JSON.stringify({ok:true,result})+'\n');
  }catch(error){client.end(JSON.stringify({ok:false,error:error.status?error.message:'La orden administrativa no se completó.'})+'\n')}
 });
});
admin.listen(socket,()=>{
 fs.chmodSync(socket,0o600);
 app.server.listen(port,'127.0.0.1',()=>console.log('AYORK listo en '+origin.origin+'/#account'));
});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
 admin.close();
 app.server.close();
});

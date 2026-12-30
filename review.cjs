// Servicio efímero para revisiones en un equipo de confianza. Node 22+.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes,randomUUID}=require('node:crypto');
const roles=['editor','revisor','lector'];
const clean=(s,n=120)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x1f]/.test(s);
const uid=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
function service(){
 const sessions=new Map(),rooms=new Map(),events=[],limits=new Map();
 const audit=(u,action,v)=>events.push({team:u.team,user:u.user,role:u.role,action,v,date:new Date().toISOString()});
 function invite(team,user,role){
  if(!uid(team)||!uid(user)||!roles.includes(role))throw Error('Usa equipo, nombre y rol válidos.');
  if(!rooms.has(team))rooms.set(team,{versions:[],members:new Map()});
  const room=rooms.get(team);
  if(room.members.has(user.toLowerCase()))throw Error('Identidad ya asignada a este equipo.');
  const key=randomBytes(32).toString('base64url'),u={team,user,role,expires:Date.now()+3600000};
  room.members.set(user.toLowerCase(),role);sessions.set(key,u);audit(u,'Acceso temporal',0);return key;
 }
 function revoke(team,user){
  for(const [key,u] of sessions)if(u.team===team&&u.user===user){sessions.delete(key);audit(u,'Revocación',0);return true}
  return false;
 }
 const server=http.createServer(async(req,res)=>{
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const host='127.0.0.1:'+server.address().port;
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'");
  if(req.headers.host!==host)return send(403,'Origen inválido');
  if(req.method==='GET'&&req.url==='/'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('<head>','<head><meta name="ayork-review" content="local">'));
  }
  if(req.method!=='POST'||req.url!=='/review')return send(404,'Ruta no disponible');
  if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,'Origen inválido');
  const bucket=Math.floor(Date.now()/60000);
  if(!limits.has(bucket)){limits.clear();limits.set(bucket,0)}
  limits.set(bucket,limits.get(bucket)+1);
  if(limits.get(bucket)>180)return send(429,'Espera un minuto.');
  const key=(req.headers.authorization||'').replace(/^Bearer /,'');
  const u=sessions.get(key);
  if(!u||u.expires<=Date.now())return send(401,'Sesión inválida o vencida.');
  try{
   let size=0,chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>150000)return send(413,'Revisión demasiado grande.');chunks.push(chunk)}
   if(sessions.get(key)!==u||u.expires<=Date.now())return send(401,'Acceso finalizado.');
   const {op,version,note,target,model,revision,count}=JSON.parse(Buffer.concat(chunks).toString());
   const room=rooms.get(u.team),list=room.versions,last=list.at(-1),v=list.length;
   const fail=()=>send(403,'Acción no autorizada.');
   if(op==='exit'){sessions.delete(key);audit(u,'Salida',v);return send(200,true)}
   if(op!=='read'){
    if(u.role==='lector')return fail();
    if(count!==(last?.comments.length||0)||version!==v||revision!==(last?.id||''))return send(409,'La versión cambió. Actualiza antes de continuar.');
    if(!clean(note,500))return send(422,'Escribe el motivo en una línea.');
    if(op==='submit'){
     if(u.role!=='editor')return fail();
     if(v>=50||!uid(model?.id)||!clean(model.name)||!Array.isArray(model.rows)||!model.rows.length||model.rows.length>300||
       model.rows.some(r=>!(typeof r?.id==="string"&&/^[a-z0-9_-]{1,82}$/i.test(r.id))||!clean(r.label,240)||!clean(r.summary,800))||new Set(model.rows.map(r=>r.id)).size!==model.rows.length||
       (last&&last.model.id!==model.id))return send(422,'Revisa proyecto, identificación, datos y límites del equipo.');
     const snapshot={id:model.id,name:model.name,rows:model.rows.map(({id,label,summary})=>({id,label,summary}))};
     if(last&&JSON.stringify(snapshot)===JSON.stringify(last.model))return send(409,'Esta versión ya existe.');
     list.push({id:randomUUID(),v:v+1,model:snapshot,status:'En revisión',author:u.user,note,comments:[],date:new Date().toISOString()});
    }else{
     if(!last||last.status==='Aprobada')return send(409,'La revisión no está abierta.');
     if(op==='comment'){
      if(last.comments.length>=200||!last.model.rows.some(r=>r.id===target))return send(422,'Elemento inválido o límite alcanzado.');
      last.comments.push({target,note,user:u.user,role:u.role,date:new Date().toISOString()});
     }else if(['approve','return'].includes(op)){
      if(u.role!=='revisor'||u.user===last.author||last.status!=='En revisión')return fail();
      last.status=op==='approve'?'Aprobada':'Observada';
      last.decision={user:u.user,role:u.role,note,date:new Date().toISOString(),revision:last.id};
     }else return fail();
    }
    audit(u,op,list.length);
   }
   const current=list.at(-1);
   send(200,{me:u,versions:list,events:events.filter(e=>e.team===u.team),revision:current?.id||''});
  }catch{send(400,'Datos inválidos.')}
 });
 return {server,invite,revoke};
}
module.exports=service;
if(require.main===module){
 const {server,invite,revoke}=service();
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/#studio\nUna sesión por persona. Escribe alta EQUIPO USUARIO editor|revisor|lector o baja EQUIPO USUARIO. Exporta el historial antes de cerrar.'));
 require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  const [op,t,n,r]=line.trim().split(/\s+/);
  try{if(op==='alta')console.log('Acceso privado de una hora · '+invite(t,n,r));
   else if(op==='baja')console.log(revoke(t,n)?'Revocado':'Sin acceso activo');
   else console.log('Usa alta o baja.');
  }catch(e){console.log(e.message)}
 });
}
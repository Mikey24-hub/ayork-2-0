// Revisión y operación local. Node 24. Sesiones privadas en memoria.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes,randomUUID}=require('node:crypto');
const roles=['editor','revisor','lector'];
const clean=(s,n=120)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x1f]/.test(s);
const uid=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const {operate,check,units}=require('./operations.cjs');
function service(file=':memory:'){
 const db=require('./storage.cjs')(file),sessions=new Map(),limits=new Map();
 function invite(team,user,role){
  if(!uid(team)||!uid(user)||!roles.includes(role))throw Error('Usa equipo, nombre y rol válidos.');
  const u=db.grant(team,user,role);
  for(const [key,x] of sessions)if(x.expires<=Date.now()||(x.team===team&&x.user===user))sessions.delete(key);
  const key=randomBytes(32).toString('base64url');sessions.set(key,{...u,expires:Date.now()+3600000});return key;
 }
 function revoke(team,user){
  const ok=db.revoke(team,user);
  for(const [key,x] of sessions)if(x.team===team&&x.user.toLowerCase()===user.toLowerCase())sessions.delete(key);
  return ok;
 }
 function handle(u,b,size){
   const {team,user,expires,role}=u,m=db.member(team,user);
   check(m?.enabled&&m.generation===u.generation&&m.role===role&&expires>Date.now(),'Sesión vencida o revocada.',401);
   const {op,version,note,target,model,revision,count}=b;
   check(size<=(op==='copySave'?2100000:150000),'Solicitud demasiado grande.',413);
   const room=db.get(team),list=room.versions,last=list.at(-1),v=list.length;
   const send=(status,message)=>check(false,message,status);
   const fail=()=>check(false,'Acción no autorizada.',403);
   if(op==='exit'){db.audit(room,u,'Salida');db.put(team,room);return true}
   if(!['submit','comment','approve','return','read'].includes(op)){
    const response=operate(db,u,room,b);
    db.put(team,room);if(response)return response;
   }else if(op!=='read'){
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
     const retained=new Set(snapshot.rows.map(r=>r.id));
     if(room.orders.some(o=>o.status!=='Cerrada'&&!retained.has(o.asset)))return send(409,'Hay activos con órdenes abiertas. Termina sus revisiones antes de retirarlos.');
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
    db.audit(room,u,op);db.put(team,room);
   }
   const sensors=room.sensors.map(s=>({...s,recent:db.recent(team,s,12)}));
   return {...room,sensors,units,copies:role==='editor'?db.copies(team):[],revision:list.at(-1)?.id||'',me:{team,user,role,expires}};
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
   for await(const chunk of req){size+=chunk.length;if(size>2100000)return send(413,'Revisión demasiado grande.');chunks.push(chunk)}
   if(sessions.get(key)!==u||u.expires<=Date.now())return send(401,'Acceso finalizado.');
   const body=JSON.parse(Buffer.concat(chunks).toString());
   const answer=db.tx(()=>handle(u,body,size));
   if(body.op==='exit')sessions.delete(key);
   send(200,answer);
  }catch(e){
   if(e.status===401)sessions.delete(key);
   if(e.status)return send(e.status,e.message);
   if(e instanceof SyntaxError||e instanceof TypeError)return send(400,'Datos inválidos.');
   send(503,'Almacenamiento no disponible. Conserva tu respaldo y reintenta.');
  }
 });
 server.on('close',db.close);
 return {server,invite,revoke,backup:db.backup};
}
module.exports=service;
if(require.main===module){
 const dir=path.join(require('node:os').homedir(),'.ayork-local');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'equipos.sqlite');
 const {server,invite,revoke,backup}=service(file);
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/#studio\nDatos locales en '+file+'\nalta EQUIPO USUARIO editor|revisor|lector · baja EQUIPO USUARIO · respaldo'));
 require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  const [op,t,n,r]=line.trim().split(/\s+/);
  try{if(op==='alta')console.log('Acceso privado de una hora · '+invite(t,n,r));
   else if(op==='baja'&&t&&n)console.log(revoke(t,n)?'Revocado':'Sin acceso activo');
   else if(op==='respaldo')console.log('Copia comprobada en '+backup());
   else console.log('Usa alta, baja o respaldo.');
  }catch(e){console.log(e.message)}
 });
}
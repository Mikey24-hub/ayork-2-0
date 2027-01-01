// Revisión y operación local. Node 24. Sesiones privadas en memoria.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes,randomUUID}=require('node:crypto');
const roles=['editor','revisor','lector'];
const clean=(s,n=120)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x1f]/.test(s);
const uid=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const {operate,check,units}=require('./operations.cjs');
function service(file=':memory:',secure=null,hostedOrigin=null){
 const hosted=require('./team-origin.cjs')(hostedOrigin);
 if(hosted&&secure)throw Error('Elige un solo modo de transporte.');
 if(secure){
  const {host,cert,key,ca}=secure;
  if(require('node:net').isIPv4(host)===false||!/^(?:127\.0\.0\.1$|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)||!cert||!key||!ca)throw Error('El modo privado requiere IPv4 privada concreta y certificados.');
 }
 const db=require('./storage.cjs')(file),sessions=new Map();
 const takeRequest=require('./review-limits.cjs')();
 function invite(team,user,role){
  if(!uid(team)||!uid(user)||!roles.includes(role))throw Error('Usa equipo, nombre y rol válidos.');
  return issueSession(db.grant(team,user,role));
 }
 const accounts=require('./accounts22.cjs')(db,u=>({token:issueSession({...u,passwordAuth:true})}),invalidate);
 const users=require('./users23.cjs')(db,accounts,invalidate);
 const projects=require('./projects24.cjs')(db);
 const documents=require('./review-docs25.cjs').handler(db,db.documents);
 function invalidate(team,user){
  for(const [key,x] of sessions)if(x.team===team&&x.user.toLowerCase()===user.toLowerCase())sessions.delete(key);
 }
 function issueSession(u){
  for(const [key,x] of sessions)if(x.expires<=Date.now()||x.team===u.team&&x.user.toLowerCase()===u.user.toLowerCase())sessions.delete(key);
  const key=randomBytes(32).toString('base64url');
  if(u.passwordAuth)projects.event(u,null,'Inicio con contraseña');
  sessions.set(key,{...u,expires:Date.now()+3600000});return key;
 }
 function revoke(team,user){
  const ok=db.revoke(team,user);
  invalidate(team,user);
  return ok;
 }
 function handle(me,selected,b,size){
   const {item,role}=selected,team=item.room,user=me.user,u={...me,team,role};
   const {op,version,note,target,model,revision,count}=b;
   check(size<=(op==='copySave'?2100000:150000),'Solicitud demasiado grande.',413);
   if(op==='history'&&b.payload!==undefined){
    const {after,through}=b.payload||{};
    check(Number.isSafeInteger(after)&&Number.isSafeInteger(through)&&after>0&&after<through,'Página de auditoría inválida.');
    return db.auditPage(team,after,through,item.id==='general'&&!item.legacy);
   }
   const room=db.get(team),list=room.versions,last=list.at(-1),v=list.length;
   const send=(status,message)=>check(false,message,status);
   const fail=()=>check(false,'Acción no autorizada.',403);
   const sensors=()=>room.sensors.map(s=>({...s,recent:db.recent(team,s,12)}));
   if(op==='history')return {...db.auditPage(team,undefined,undefined,item.id==='general'&&!item.legacy),versions:list,orders:room.orders,sensors:sensors()};
   if(!['submit','comment','approve','return','read'].includes(op)){
    const response=operate(db,u,room,b);
    if(response)return response;
    db.put(team,room);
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
     if(model.source!==undefined){
      if(typeof model.source!=='string'||!/^[0-9a-f]{64}$/.test(model.source))return send(422,'Huella de versión inválida.');
      snapshot.source=model.source;
     }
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
   return {...room,sensors:sensors(),units,copies:role==='editor'?db.copies(team):[],revision:list.at(-1)?.id||'',me:{...me,role,project:item.id,projectName:item.label}};
 }
 const server=secure?require('node:https').createServer({key:secure.key,cert:secure.cert,ca:secure.ca,minVersion:'TLSv1.3',requestCert:true,rejectUnauthorized:true}):http.createServer();
 server.on('request',async(req,res)=>{
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const host=hosted?.host??((secure?.host||'127.0.0.1')+':'+server.address().port);
  const origin=hosted?.origin??((secure?'https://':'http://')+host);
  if(secure&&!req.socket.authorized)return send(403,'Certificado obligatorio.');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'");
  if(req.headers.host!==host)return send(403,'Origen inválido');
  if(hosted&&(req.socket.remoteAddress!=='127.0.0.1'||req.headers['x-forwarded-proto']!=='https'))
   return send(403,'Abre la dirección HTTPS del servicio.');
  if(req.method==='GET'&&['/','/index.html','/AYORK.html'].includes(req.url)){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('<head>','<head><meta name="ayork-review" content="local">'));
  }
  if(hosted&&req.method==='GET'&&require('./hosted-assets.cjs')(req.url,res))return;
  const accountAction=req.url==='/account/login'?'login':req.url==='/account/register'?'register':req.url==='/account/reset'?'reset':'';
  const manageRequest=req.url==='/account/manage',projectRequest=req.url==='/project',docsRequest=req.url==='/document-review';
  if(req.method!=='POST'||req.url!=='/review'&&!accountAction&&!manageRequest&&!projectRequest&&!docsRequest)return send(404,'Ruta no disponible');
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,'Origen inválido');
  if(accountAction){
   const retryAfter=takeRequest(null);
   if(retryAfter){res.setHeader('Retry-After',retryAfter);return send(429,'Espera antes de reintentar.')}
   try{
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>4096)return send(413,'Solicitud demasiado grande.');chunks.push(chunk)}
    const cn=secure?req.socket.getPeerCertificate().subject?.CN:undefined;
    if(secure&&!cn)return send(403,'Identidad de certificado inválida.');
    return send(200,await accounts.perform(accountAction,JSON.parse(Buffer.concat(chunks).toString('utf8')),cn));
   }catch(e){return send(e.status|| (e instanceof SyntaxError?400:503),e.status?e.message:'No se pudo procesar el acceso.')}
  }
  const key=(req.headers.authorization||'').replace(/^Bearer /,'');
  const u=sessions.get(key);
  const certificateMismatch=secure&&u&&req.socket.getPeerCertificate().subject?.CN!==u.user;
  const retryAfter=takeRequest(u&&u.expires>Date.now()&&!certificateMismatch?u:null);
  if(retryAfter){
   res.setHeader('Retry-After',retryAfter);
   return send(429,'Límite de consultas alcanzado. Reintenta en '+retryAfter+' s.');
  }
  if(certificateMismatch)return send(403,'El certificado no corresponde al usuario.');
  if(!u||u.expires<=Date.now())return send(401,'Sesión inválida o vencida.');
  try{
   let size=0,chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>(docsRequest?10100000:manageRequest||projectRequest?4096:2100000))return send(413,'Solicitud demasiado grande.');chunks.push(chunk)}
   if(sessions.get(key)!==u||u.expires<=Date.now())return send(401,'Acceso finalizado.');
   const body=JSON.parse(Buffer.concat(chunks).toString());
   const me=projects.current(u);
   if(!u.passwordAuth&&!u.accessLogged){
    projects.event(me,null,'Inicio con código temporal');
    u.accessLogged=true;
   }
   if(manageRequest)return send(200,users.manage(u,body));
   if(projectRequest)return send(200,projects.handle(u,body));
   if(docsRequest){
    const selected=projects.authorize(me,body?.project);
    return send(200,db.tx(()=>documents(me,selected,body)));
   }
   if(body.op==='exit'){
    db.tx(()=>{projects.event(me,null,'Salida');db.audit(db.get(me.team),me,'Salida')});
    sessions.delete(key);
    return send(200,true);
   }
   const selected=projects.authorize(me,Object.hasOwn(body,'project')?body.project:'general');
   const answer=db.tx(()=>{
    if(body.op==='read'&&u.lastReadProject!==selected.item.id)projects.event(me,selected.item.id,'Apertura de proyecto');
    return handle(me,selected,body,size);
   });
   if(body.op==='read')u.lastReadProject=selected.item.id;
   send(200,answer);
  }catch(e){
   if(e.status===401)sessions.delete(key);
   if(e.status)return send(e.status,e.message);
   if(e instanceof SyntaxError||e instanceof TypeError)return send(400,'Datos inválidos.');
   send(503,'Almacenamiento no disponible. Conserva tu respaldo y reintenta.');
  }
 });
 server.on('close',db.close);
 return {server,invite,revoke,registerInvite:accounts.invite,setManager:users.setManager,reactivate:users.reactivate,issueRecovery:users.issueRecovery,backup:db.backup,capture:(c,opts)=>require('./gateway.cjs').capture(projects.gateway(c),c,opts)};
}
module.exports=service;
if(require.main===module){
 if(process.env.AYORK_HOSTED_ORIGIN)throw Error('Inicia el servicio alojado mediante hosted.cjs.');
 const dir=path.join(require('node:os').homedir(),'.ayork-local');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'equipos.sqlite');
 const config=process.env.AYORK_PRIVATE_CONFIG;
 let secure=null,port=0;
 if(config!==undefined){
  const c=JSON.parse(fs.readFileSync(config,'utf8'));
  if(!Number.isInteger(c.port)||c.port<1024||c.port>65535)throw Error('Puerto privado inválido.');
  port=c.port;
  secure={host:c.host,cert:fs.readFileSync(c.cert),key:fs.readFileSync(c.key),ca:fs.readFileSync(c.ca)};
 }
 const {server,invite,revoke,registerInvite,setManager,reactivate,issueRecovery,backup,capture}=service(file,secure);
 const host=secure?.host||'127.0.0.1';
 server.listen(port,host,()=>console.log((secure?'https://':'http://')+host+':'+server.address().port+'/#studio\nDatos locales en '+file+'\nalta EQUIPO USUARIO editor|revisor|lector · registro EQUIPO USUARIO ROL · administrador EQUIPO USUARIO · sin-admin EQUIPO USUARIO · recuperar EQUIPO USUARIO · reactivar EQUIPO USUARIO · baja EQUIPO USUARIO · respaldo · probar ARCHIVO · leer ARCHIVO · seguir ARCHIVO · parar'));
 let loop=null,running=false;
 async function run(list,job,preview=false){
  if(running)return;
  running=true;
  const start=Date.now(),cache=new Map();
  try{
   for(const c of list){
    if(job&&loop!==job)break;
    try{
     const r=await capture(c,{preview,cache});
     console.log(preview?'Prueba sin guardar':'Lectura guardada',r.channel,r.stamp,r.value,r.unit,r.quality,r.flags?.join(', ')||'');
    }catch(e){
     console.log('Lectura rechazada',c?.sensor||'—',e.status===422?e.message:'Comprueba red, permisos, reloj y respuesta del equipo.');
    }
   }
  }finally{
   running=false;
   if(job&&loop===job)job.timer=setTimeout(()=>run(list,job),Math.max(1000,list[0].period*1000-(Date.now()-start)));
  }
 }
 require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  const [op,t,n,r]=line.trim().split(/\s+/);
  try{if(op==='alta')console.log('Acceso privado de una hora · '+invite(t,n,r));
   else if(op==='registro')console.log('Invitación privada, de un solo uso y de una hora · '+registerInvite(t,n,r));
   else if(op==='administrador'||op==='sin-admin')console.log(setManager(t,n,op==='administrador')?'Permiso actualizado. Inicia sesión de nuevo.':'Permiso sin cambios.');
   else if(op==='recuperar')console.log('Código privado de recuperación · 15 minutos · '+issueRecovery(t,n));
   else if(op==='reactivar')console.log(reactivate(t,n)?'Usuario reactivado.':'El usuario ya está activo.');
   else if(op==='baja'&&t&&n)console.log(revoke(t,n)?'Revocado':'Sin acceso activo');
   else if(op==='respaldo')console.log('Copia comprobada en '+backup());
   else if(op==='parar'){clearTimeout(loop?.timer);loop=null;console.log('Sin nuevos ciclos. La lectura en curso puede finalizar.')}
   else if(op==='probar'||op==='leer'||op==='seguir'){
    if(loop||running)return console.log('Ya existe una lectura o ciclo activo.');
    const files=line.trim().slice(op.length).split('|');
    if(files.length>24)throw Error();
    const list=files.map(f=>JSON.parse(fs.readFileSync(f.trim(),'utf8').replace(/^\uFEFF/,'')));
    const c=list[0];
    if(list.length>1&&(list.some(x=>x.protocol!=='shelly'||x.period!==c.period||x.team!==c.team||x.project!==c.project||(x.workspace||'general')!==(c.workspace||'general'))||new Set(list.map(x=>x.sensor)).size!==list.length))return console.log('Agrupa canales Shelly distintos del mismo equipo, proyecto y periodo.');
    if(op==='seguir'){
     if(!Number.isInteger(c.period)||c.period<5||c.period>86400)return console.log('Define period entre 5 y 86400 segundos.');
     loop={};
    }
    run(list,loop,op==='probar');
   }else console.log('Usa alta, baja, respaldo, probar, leer, seguir o parar.');
  }catch(e){console.log(['alta','registro','administrador','sin-admin','recuperar','reactivar'].includes(op)?e.message:'Operación rechazada. Comprueba parámetros, archivo y permisos.')}
 });
}

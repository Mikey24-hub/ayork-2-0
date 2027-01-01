'use strict';
const {check}=require('./operations.cjs');
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,39}$/.test(s);
const account=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const roles=['lector','editor','revisor'];
module.exports=function projects(db){
 const p=db.projects;
 function current(u){
  const m=db.member(u.team,u.user);
  check(m?.enabled&&m.generation===u.generation&&m.role===u.role&&u.expires>Date.now(),'Sesión inválida o revocada.',401);
  return {team:u.team,user:m.name,role:m.role,expires:u.expires,manager:u.passwordAuth===true&&db.isManager(u.team,u.user)};
 }
 const legacy=team=>({id:'general',label:'Proyecto compartido existente',room:team,legacy:true});
 const scope=(team,key)=>p.find(team,key)||(key==='general'?legacy(team):null);
 function capability(u,key){
  if(key.legacy)return u.role;
  const grant=p.role(u.team,key.id,u.user);
  return grant==='lector'||grant===u.role?grant:null;
 }
 function event(u,key,kind){p.log(u.team,u.user,key,kind)}
 function authorize(u,key='general'){
  check(id(key),'Identificador de proyecto inválido.',422);
  const item=scope(u.team,key),role=item&&capability(u,item);
  if(!role){event(u,null,'Acceso denegado');check(false,'Proyecto no disponible para esta cuenta.',403)}
  return {item,role};
 }
 function handle(u,data){
  check(data&&typeof data==='object'&&!Array.isArray(data)&&!Object.hasOwn(data,'team'),'Solicitud de proyecto inválida.',422);
  const me=current(u),{op}=data;
  if(op==='list'){
   const list=p.catalog(me.team);
   if(!list.some(x=>x.id==='general'))list.unshift(legacy(me.team));
   return {projects:list.flatMap(x=>{
    const role=capability(me,x);
    return role?[{id:x.id,label:x.label,role}]:[];
   }),me};
  }
  if(op==='access'){
   const name=data.user??me.user,before=data.before??Number.MAX_SAFE_INTEGER;
   check(account(name)&&Number.isSafeInteger(before)&&before>0,'Consulta de accesos inválida.');
   check(name.toLowerCase()===me.user.toLowerCase()||me.manager,'Solo puedes consultar tus accesos.',403);
   const target=db.member(me.team,name);
   check(target,'Usuario no disponible.',404);
   const rows=p.history(me.team,target.name,before);
   return {user:target.name,rows:rows.slice(0,50),next:rows.length>50?rows[49].id:null};
  }
  check(me.manager,'Gestión reservada a gestores autenticados con contraseña.',403);
  if(op==='catalog'){
   const items=p.catalog(me.team);
   if(!items.some(x=>x.id==='general'))items.unshift(legacy(me.team));
   return {projects:items.map(x=>({id:x.id,label:x.label,restricted:!x.legacy}))};
  }
  const key=data.project;
  check(id(key),'Identificador de proyecto inválido.');
  if(op==='create'||op==='restrict'){
   check((op==='restrict')===(key==='general'),'El proyecto existente solo admite la operación de restringir.');
   const label=typeof data.label==='string'?data.label.trim():'';
   check(label.length>0&&label.length<=100&&!/[\x00-\x1f]/.test(label),'Indica un nombre válido.');
   db.tx(()=>{
    check(!p.find(me.team,key),'Ya existe una configuración para ese proyecto.',409);
    check(p.catalog(me.team).length<50,'Se alcanzó el máximo de proyectos.',409);
    p.create(me.team,key,label);
    db.audit(db.get(me.team),me,op==='restrict'?'Proyecto existente restringido':'Proyecto incorporado',key);
   });
   return {ok:true};
  }
  check(p.find(me.team,key),'Proyecto no disponible.',404);
  if(op==='roster')return {rows:p.roster(me.team,key)};
  check(op==='grant'&&account(data.user),'Operación inválida.');
  const member=db.member(me.team,data.user),role=data.role;
  check(member,'Usuario no disponible.',404);
  check(role===null||(member.enabled&&roles.includes(role)&&(role==='lector'||role===member.role)),'Asigna lector o el mismo rol vigente en el equipo.');
  db.tx(()=>{
   check(role===null||p.role(me.team,key,member.name)||p.roster(me.team,key).length<200,'Se alcanzó el máximo de permisos por proyecto.',409);
   p.assign(me.team,key,member.name,role);
   db.audit(db.get(me.team),me,role===null?'Permiso de proyecto retirado':'Permiso de proyecto asignado',
    key+' · '+member.name+(role?' · '+role:''));
  });
  return {ok:true};
 }
 function gateway(c){
  if(c.workspace===undefined||c.workspace==='general')return db;
  check(id(c.workspace),'Identificador de proyecto inválido.');
  const item=p.find(c.team,c.workspace);
  check(item,'Proyecto de telemetría no disponible.',404);
  return {...db,get:()=>db.get(item.room),recent:(_,s,n)=>db.recent(item.room,s,n),sample:(_,s,row)=>db.sample(item.room,s,row)};
 }
 return {current,authorize,event,handle,gateway};
};

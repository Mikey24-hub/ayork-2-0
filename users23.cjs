'use strict';
const {check}=require('./operations.cjs');
const roles=['editor','revisor','lector'];
const identifier=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const consoleIdentity=team=>({team,user:'consola',role:'administración local'});

module.exports=function userAdministration(db,accounts,invalidate){
 function setManager(team,user,enabled){
  check(identifier(team)&&identifier(user)&&typeof enabled==='boolean','Indica equipo y usuario válidos.',422);
  const changed=db.tx(()=>{
   const member=db.member(team,user);
   check(member&&db.account(team,member.name)&&(!enabled||member.enabled),'Primero registra y habilita la cuenta.',409);
   if(db.isManager(team,member.name)===enabled)return null;
   db.setManager(team,member.name,enabled);
   db.updateMember(team,member.name,member.role,member.enabled);
   db.audit(db.get(team),consoleIdentity(team),enabled?'Delegación de gestión':'Retiro de gestión',member.name);
   return member.name;
  });
  if(changed)invalidate(team,changed);
  return Boolean(changed);
 }
 function manage(session,data){
  const {team,user,generation}=session;
  const actor=db.member(team,user);
  check(actor?.enabled&&actor.generation===generation&&session.expires>Date.now(),'Sesión finalizada.',401);
  check(session.passwordAuth===true&&db.isManager(team,user),'Gestión reservada a gestores autenticados con contraseña.',403);
  check(data&&typeof data==='object'&&!Array.isArray(data)&&!Object.hasOwn(data,'team'),'Solicitud de gestión inválida.',422);
  const {op}=data;
  if(op==='list'){
   const after=data.after??'';
   check(after===''||identifier(after),'Cursor inválido.',422);
   const rows=db.listMembers(team,after);
   const next=rows.length>100?rows[99].user:null;
   return {rows:rows.slice(0,100),next};
  }
  check(identifier(data.user),'Indica un usuario válido.',422);
  const old=db.member(team,data.user);
  check(user.toLowerCase()!==data.user.toLowerCase()&&!db.isManager(team,data.user),'Las cuentas gestoras se administran desde consola.',403);
  if(op==='invite'){
   check(roles.includes(data.role),'Selecciona un rol válido.',422);
   check(!old||old.enabled&&old.role===data.role,'Ajusta el estado y el rol antes de emitir la invitación.',409);
   check(!db.account(team,data.user),'El usuario ya tiene cuenta.',409);
   const name=old?.name??data.user;
   const code=accounts.invite(team,name,data.role);
   db.tx(()=>db.audit(db.get(team),session,'Invitación emitida',name));
   return {code,minutes:60};
  }
  check(old,'Usuario inexistente.',404);
  if(op==='recover')return {code:accounts.issueRecovery(team,old.name,session),minutes:15};
  check(op==='role'||op==='state','Operación inválida.',422);
  check(op==='role'?roles.includes(data.role):typeof data.enabled==='boolean','Valor de gestión inválido.',422);
  const role=op==='role'?data.role:old.role,enabled=op==='state'?data.enabled:Boolean(old.enabled);
  if(role===old.role&&enabled===Boolean(old.enabled))return {ok:true};
  db.tx(()=>{
   db.updateMember(team,old.name,role,enabled);
   db.audit(db.get(team),session,op==='role'?'Cambio de rol':enabled?'Usuario reactivado':'Usuario suspendido',
    op==='role'?old.name+' · '+old.role+' → '+role:old.name);
  });
  invalidate(team,old.name);
  return {ok:true};
 }
 function reactivate(team,user){
  check(identifier(team)&&identifier(user),'Indica equipo y usuario válidos.',422);
  const changed=db.tx(()=>{
   const former=db.member(team,user);
   check(former,'Usuario inexistente.',404);
   if(former.enabled)return null;
   db.updateMember(team,former.name,former.role,true);
   db.audit(db.get(team),consoleIdentity(team),'Usuario reactivado',former.name);
   return former.name;
  });
  if(changed)invalidate(team,changed);
  return Boolean(changed);
 }
 return {setManager,manage,reactivate,issueRecovery:(team,user)=>accounts.issueRecovery(team,user,consoleIdentity(team))};
};

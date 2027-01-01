'use strict';
const {createHash,randomBytes,scrypt,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const derive=promisify(scrypt);
const params={N:32768,r:8,p:3,maxmem:48*1024*1024};
const dummySalt=randomBytes(16);
const dummyDigest=randomBytes(32);
const identifier=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const validPassword=s=>typeof s==='string'&&Buffer.byteLength(s,'utf8')<=512&&Array.from(s).length>=15;
const error=(status,message)=>Object.assign(new Error(message),{status});
const unauthenticated=()=>error(401,'No se pudo validar el acceso.');
const duration=60*60*1000;

module.exports=function accountService(db,issueSession,invalidate){
 const invitations=new Map(),recoveries=new Map();
 const resetDuration=15*60*1000;
 const resetKey=code=>createHash('sha256').update(code).digest('hex');
 function issueRecovery(team,user,actor){
  if(!identifier(team)||!identifier(user))throw error(422,'Indica equipo y usuario válidos.');
  const member=db.member(team,user);
  if(!member?.enabled||!db.account(team,member.name))throw error(409,'Se requiere una cuenta habilitada.');
  for(const [key,item] of recoveries){
   if(item.expires<=Date.now()||item.team===team&&item.user.toLowerCase()===member.name.toLowerCase())recoveries.delete(key);
  }
  if(recoveries.size>=300)throw error(429,'Espera a que venzan los códigos anteriores.');
  const code=randomBytes(24).toString('base64url');
  db.tx(()=>db.audit(db.get(team),actor,'Recuperación emitida',member.name));
  recoveries.set(resetKey(code),{team,user:member.name,generation:member.generation,expires:Date.now()+resetDuration});
  return code;
 }
 async function reset(data,certificateName){
  const code=data.recovery;
  const key=typeof code==='string'&&/^[A-Za-z0-9_-]{32}$/.test(code)?resetKey(code):'';
  const invitation=recoveries.get(key);
  if(!invitation||invitation.expires<=Date.now()||certificateName!=null&&certificateName!==invitation.user)throw unauthenticated();
  const {team,user,generation}=invitation;
  const salt=randomBytes(16);
  const digest=await derive(data.password,salt,32,params);
  db.tx(()=>{
   const member=db.member(team,user);
   if(recoveries.get(key)!==invitation||invitation.expires<=Date.now()||!member?.enabled||member.generation!==generation||!db.account(team,user))throw unauthenticated();
   db.resetAccount(team,user,salt,digest);
   db.updateMember(team,user,member.role,member.enabled);
   db.audit(db.get(team),{team,user,role:member.role},'Contraseña restablecida');
  });
  recoveries.delete(key);
  invalidate(team,user);
  return {ok:true};
 }
 let pending=0;

 function invite(team,user,role){
  if(!identifier(team)||!identifier(user)||!['editor','revisor','lector'].includes(role))throw error(422,'Usa equipo, usuario y rol válidos.');
  if(db.account(team,user))throw error(409,'Ya existe una cuenta para ese usuario.');
  for(const [key,a] of invitations){
   if(a.expires<=Date.now()||a.team===team&&a.user.toLowerCase()===user.toLowerCase())invitations.delete(key);
  }
  if(invitations.size>=300)throw error(429,'Espera a que venzan las invitaciones anteriores.');
  const userData=db.grant(team,user,role);
  const code=randomBytes(24).toString('base64url');
  invitations.set(code,{...userData,expires:Date.now()+duration});
  return code;
 }

 async function perform(action,data,certificateName){
  if(!data||!validPassword(data.password)){
   if(action==='register'||action==='reset')throw error(422,'Usa una contraseña de al menos 15 caracteres.');
   throw unauthenticated();
  }
  if(pending>=2)throw error(429,'El servicio está ocupado. Reintenta en unos segundos.');
  pending++;
  try{
   if(action==='reset')return await reset(data,certificateName);
   if(action==='register'){
    const token=data.invitation;
    const item=typeof token==='string'&&token.length===32?invitations.get(token):null;
    if(!item||item.expires<=Date.now()||(certificateName!=null&&certificateName!==item.user))throw unauthenticated();
    const salt=randomBytes(16);
    const digest=await derive(data.password,salt,32,params);
    db.tx(()=>{
     const member=db.member(item.team,item.user);
     if(invitations.get(token)!==item||item.expires<=Date.now()||!member?.enabled||member.generation!==item.generation||db.account(item.team,item.user))throw unauthenticated();
     db.addAccount(item.team,item.user,salt,digest);
     db.audit(db.get(item.team),item,'Registro de cuenta');
    });
    invitations.delete(token);
    return issueSession(item);
   }
   if(!identifier(data.team)||!identifier(data.user))throw unauthenticated();
   const team=data.team,member=db.member(team,data.user),account=db.account(team,data.user);
   const digest=await derive(data.password,account?Buffer.from(account.salt):dummySalt,32,params);
   const matched=timingSafeEqual(digest,account?Buffer.from(account.digest):dummyDigest);
   const current=db.member(team,data.user);
   if(!matched||!account||!member?.enabled||!current?.enabled||current.generation!==member.generation||certificateName!=null&&certificateName!==current.name)throw unauthenticated();
   const identity={team,user:current.name,role:current.role,generation:current.generation};
   db.tx(()=>db.audit(db.get(team),identity,'Inicio de sesión'));
   return issueSession(identity);
  }finally{pending--}
 }
 return {invite,perform,issueRecovery};
};


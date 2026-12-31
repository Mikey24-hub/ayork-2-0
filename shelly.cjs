'use strict';
// Cliente de consulta. Solo dos RPC de lectura desde la consola de AYORK.
const http=require('node:http'),{isIPv4}=require('node:net');
const {createHash,randomBytes}=require('node:crypto');
const {check}=require('./operations.cjs');
const fields={total_act_power:'W'};
for(const phase of 'abc')for(const [field,unit] of Object.entries({voltage:'V',current:'A',act_power:'W',freq:'Hz'}))fields[phase+'_'+field]=unit;
function validate(c){
 const local=c.origin==='Simulado';
 check(isIPv4(c.host)&& (local?c.host==='127.0.0.1'&&Number.isInteger(c.port)&&c.port>=1024&&c.port<=65535:
  c.origin==='Medido'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(c.host)&&!/[.](0|255)$/.test(c.host)&&c.port===80),'Usa una IPv4 privada de equipo autorizado. Simulación solo en 127.0.0.1.');
 check(typeof c.mac==='string'&&/^[A-F0-9]{12}$/.test(c.mac)&&!/^0{12}$/.test(c.mac),'Falta MAC base del instrumento.');
 check((c.model==='SNSN-0043X'&&typeof c.component==='string'&&/^temperature:[1-9]\d{2}$/.test(c.component)&&c.field==='tC'&&c.unit==='°C')||
  (c.model==='SPEM-003CEBEU'&&c.component==='em:0'&&Object.hasOwn(fields,c.field)&&fields[c.field]===c.unit),'Revisa modelo, componente, fase y unidad.');
 check(typeof c.verified==='boolean'&&(!c.verified||(typeof c.checkRef==='string'&&/^[\w.-]{3,64}$/.test(c.checkRef))),'Falta referencia del acta de contraste.');
 check(Number.isInteger(c.period)&&c.period>=5&&c.period<=86400,'Intervalo inválido.');
}
function get(c,path,authorization){
 return new Promise((resolve,reject)=>{
  let length=0;
  const req=http.get({host:c.host,port:c.port,path,agent:false,signal:AbortSignal.timeout(4000),
    headers:{Accept:'application/json',...(authorization?{Authorization:authorization}:{})}},res=>{
    const data=[];
    res.on('data',b=>{length+=b.length;if(length>65536)res.destroy(Error('Respuesta demasiado grande.'));else data.push(b)});
    res.on('error',reject);
    res.on('end',()=>resolve({code:res.statusCode,challenge:res.headers['www-authenticate'],body:Buffer.concat(data).toString('utf8')}));
  });
  req.on('error',reject);
 });
}
function digest(header,domain,path,password){
 check(typeof header==='string'&&/^Digest /i.test(header),'El equipo no solicitó Digest.');
 const attrs=Object.fromEntries([...header.matchAll(/(\w+)\s*=\s*(?:"([^"]*)"|([^,\s]+))/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));
 const {realm,nonce,algorithm,qop}=attrs;
 check(realm===domain&&algorithm?.toUpperCase()==='SHA-256'&&qop?.split(',').some(x=>x.trim()==='auth')&&nonce&&/^[a-z0-9+/=_.:-]+$/i.test(nonce),'Desafío Digest incompatible.');
 const H=t=>createHash('sha256').update(t).digest('hex');
 const nc='00000001',cnonce=randomBytes(12).toString('hex');
 const response=H([H('admin:'+realm+':'+password),nonce,nc,cnonce,'auth',H('GET:'+path)].join(':'));
 return 'Digest username="admin", realm="'+realm+'", nonce="'+nonce+'", uri="'+path+'", algorithm=SHA-256, response="'+response+'", qop=auth, nc='+nc+', cnonce="'+cnonce+'"';
}
function identity(c,info){
 check(info?.mac===c.mac&&info.model===c.model&&info.auth_en===true&&typeof info.auth_domain==='string'&&/^[\w.-]{1,100}$/.test(info.auth_domain)&&
  (c.model!=='SPEM-003CEBEU'||info.profile==='triphase'),'Identidad, autenticación o perfil de equipo incompatible.');
}
async function poll(c){
 validate(c);
 const password=process.env['AYORK_SHELLY_'+c.mac];
 check(password,'Falta la variable de sesión del instrumento.');
 const device=await get(c,'/rpc/Shelly.GetDeviceInfo');
 check(device.code===200,'No se pudo identificar el instrumento.');
 const info=JSON.parse(device.body);identity(c,info);
 const path='/rpc/Shelly.GetStatus',challenge=await get(c,path);
 check(challenge.code===401,'Se requiere autenticación activa.');
 const data=await get(c,path,digest(challenge.challenge,info.auth_domain,path,password));
 check(data.code===200,'Consulta rechazada por el equipo.');
 return {info,status:JSON.parse(data.body)};
}
function decode(c,{info,status}){
 validate(c);identity(c,info);
 const sys=status?.sys,reading=status?.[c.component],time=sys?.unixtime;
 check(sys?.mac===c.mac&&Number.isSafeInteger(time)&&Math.abs(Date.now()-time*1000)<=Math.min(c.period*1000,30000),'Comprueba MAC, hora y sincronización del equipo.');
 check(reading?.id===Number(c.component.split(':')[1])&&Number.isFinite(reading[c.field]),'Lectura ausente o inválida.');
 const keys=['errors','a_errors','b_errors','c_errors','n_errors'];
 check(keys.every(k=>!(k in reading)||(Array.isArray(reading[k])&&!reading[k].length)),'El instrumento informa un error. Consulta su interfaz.');
 const flags=['a_flags','b_flags','c_flags'].flatMap(k=>reading[k]||[]);
 check(flags.length<=24&&flags.every(x=>typeof x==='string'&&x.length<=80),'Indicadores incompatibles.');
 return {at:new Date().toISOString(),value:reading[c.field],quality:c.verified?'Buena':'Dudosa',
  meta:{protocol:'shelly',model:c.model,mac:c.mac,component:c.component,field:c.field,deviceTime:new Date(time*1000).toISOString(),flags,checkRef:c.verified?c.checkRef:null}};
}
module.exports={validate,poll,decode};
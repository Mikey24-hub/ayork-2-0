'use strict';
const {randomUUID}=require('node:crypto');
const {Buffer}=require('node:buffer');
function check(ok,message='Datos inválidos.',code=422){
 if(!ok)throw Object.assign(Error(message),{status:code});
}
const plain=(v,n=120)=>typeof v==='string'&&v.trim().length&&v.length<=n&&!/[\x00-\x1f]/.test(v);
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const units=['V','A','kW','kWh','Hz','°C','%','Ω','kVA','W','mA'];
function ingest(db,team,sensor,p,user,meta={protocol:'json'}){
 const target=sensor?.asset,now=new Date().toISOString();
   check(sensor&&p.asset===target&&p.schema===1&&p.origin===sensor.origin&&p.source===sensor.source&&p.unit===sensor.unit&&Array.isArray(p.samples)&&p.samples.length>0&&p.samples.length<=500,'El lote no coincide con el canal, activo, fuente o unidad. Máximo 500 muestras.');
   for(const x of p.samples){
    check(typeof x?.at==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x.at)&&Number.isFinite(Date.parse(x.at))&&new Date(x.at).toISOString()===x.at&&x.at<=now&&x.at.slice(0,10)>=sensor.calibration&&
      Number.isFinite(x.value)&&['Buena','Dudosa','Inválida'].includes(x.quality),'Verifica la fecha UTC, la calibración, el valor numérico y la calidad.');
    check(db.sample(team,sensor,{at:x.at,value:x.value,quality:x.quality,received:now,user,meta})===1,'Muestra repetida. Se rechazó el lote completo.',409);
   }
}
function operate(db,u,room,b){
 const {team,user,role}=u,{op,target,payload:p,epoch}=b;
 const last=room.versions.at(-1);
 const editor=role==='editor',now=new Date().toISOString();
 const permit=ok=>check(ok,'Acción no autorizada.',403);
 if(op==='copyRead'){
  permit(editor);check(Number.isSafeInteger(p?.seq));
  const body=db.read(team,p.seq);check(body,'Copia inexistente.',404);
  db.audit(room,u,op,String(p.seq));return {body:JSON.parse(body)};
 }
 if(op==='series'){
  const sensor=room.sensors.find(s=>s.id===p?.sensor&&s.asset===target);
  check(sensor,'Canal inexistente.',404);
  return {sensor,rows:db.recent(team,sensor,1000)};
 }
 permit(op==='closeOrder'?role==='revisor':editor);
 check(last&&b.revision===last.id&&epoch===room.epoch,'Hay cambios de otro usuario. Actualiza antes de continuar.',409);
 check(p&&typeof p==='object'&&!Array.isArray(p));
 let detail=target;
 if(op==='copySave'){
  const d=p.project;
  check(d?.studio?.id===last.model.id&&d.studio.version===1&&Array.isArray(d.circuits)&&Array.isArray(d.studio.assets)&&Array.isArray(d.studio.parts)&&plain(d.project?.name),'El proyecto no pertenece a la entrega del equipo.');
  const ids=[...d.circuits.map(c=>'c_'+c?.id),...d.studio.assets.map(a=>'a_'+a?.id)];
  check(ids.length===last.model.rows.length&&new Set(ids).size===ids.length&&last.model.rows.every(r=>ids.includes(r.id)),'Publica primero los cambios de circuitos o activos.');
  const body=JSON.stringify(d),seq=db.copies(team).length+1;
  check(seq<=100&&Buffer.byteLength(body)<=2000000,'Límite de archivo o copias alcanzado.');
  check(body!==db.read(team,seq-1),'Ya existe una copia idéntica.',409);
  db.save(team,seq,user,body);detail=String(seq);
 }else{
  const asset=last.model.rows.find(r=>r.id===target&&r.id.startsWith('a_'));
  check(asset,'Selecciona un activo de la última versión.');
  if(op==='order'){
   check(plain(p.task,240)&&plain(p.owner,80)&&day(p.due)&&['Preventivo','Correctivo','Inspección'].includes(p.type)&&['Baja','Media','Alta'].includes(p.priority)&&room.orders.length<500,'Revisa tarea, responsable, prioridad y fecha.');
   const item={id:randomUUID(),asset:target,label:asset.label,version:last.v,task:p.task,owner:p.owner,due:p.due,type:p.type,priority:p.priority,status:'Abierta',history:[{user,role,at:now,status:'Abierta'}]};
   room.orders.push(item);detail=item.id;
  }else if(['startOrder','finishOrder','closeOrder'].includes(op)){
   const o=room.orders.find(o=>o.id===p.id&&o.asset===target);
   const [before,after]={startOrder:['Abierta','En ejecución'],finishOrder:['En ejecución','Por revisar'],closeOrder:['Por revisar','Cerrada']}[op];
   check(o&&o.status===before,'La orden cambió de estado.',409);
   check(plain(p.note,500),'Registra la evidencia o el motivo de la transición.');
   o.status=after;o.history.push({user,role,at:now,status:after,note:p.note});detail=o.id;
  }else if(op==='sensor'){
   check(plain(p.id,60)&&/^[A-Za-z0-9_-]+$/.test(p.id)&&plain(p.source)&&plain(p.metric)&&units.includes(p.unit)&&
    Number.isInteger(p.seconds)&&p.seconds>0&&p.seconds<=86400&&day(p.calibration)&&p.calibration<=now.slice(0,10)&&
    ['Simulado','Medido'].includes(p.origin)&&room.sensors.length<100,'Revisa canal, origen, unidad, intervalo y calibración.');
   check(!room.sensors.some(s=>s.id.toLowerCase()===p.id.toLowerCase()),'Canal repetido en el equipo.',409);
   room.sensors.push({id:p.id,asset:target,label:asset.label,metric:p.metric,unit:p.unit,origin:p.origin,source:p.source,seconds:p.seconds,calibration:p.calibration,author:user,date:now});
   detail=p.id;
   }else if(op==='limits'){
   const s=room.sensors.find(s=>s.asset===target&&s.id===p.sensor);
   check(s&&p.unit===s.unit&&plain(p.reason,200),'Indica la fuente del criterio y verifica la unidad.');
   const {min,max}=p;
   check([min,max].every(x=>x===null||Number.isFinite(x))&&(min===null||max===null||min<max),'Revisa el intervalo de aviso.');
   s.limits={min,max,user,date:now,reason:p.reason};
   detail={sensor:s.id,...s.limits};
  }else if(op==='samples'){
   const sensor=room.sensors.find(s=>s.asset===target&&s.id===p.sensor);
   ingest(db,team,sensor,p,user);
   detail=sensor.id+' · '+p.samples.length;
  }else permit(false);
 }
 room.epoch++;db.audit(room,u,op,detail);
}
module.exports={check,operate,units,ingest};
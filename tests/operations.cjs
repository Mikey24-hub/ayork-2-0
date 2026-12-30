'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const service=require('../review.cjs');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'ayork-tests-'));
const file=path.join(folder,'test.sqlite');
const source=JSON.parse(fs.readFileSync(path.join(__dirname,'../proyecto-prueba.json')));
const asset='a_'+source.studio.assets[0].id;
const rows=[...source.circuits.map(c=>({id:'c_'+c.id,label:c.name,summary:'Pruebas'})),{id:asset,label:'QF-01',summary:'Ejemplo'}];
const model={id:source.studio.id,name:source.project.name,rows};
const order={type:'Inspección',task:'Revisar documentación',owner:'Responsable',priority:'Alta',due:'2026-01-01'};
const channel={id:'TEMP01',metric:'Temperatura',unit:'°C',source:'Banco de pruebas',origin:'Simulado',seconds:30,calibration:'2024-01-01'};
const point=t=>({at:new Date(t).toISOString(),value:21.4,quality:'Buena'});
const batch={schema:1,asset,sensor:channel.id,source:channel.source,unit:channel.unit,origin:channel.origin,samples:[point('2025-01-01'),point('2025-01-02')]};
let s,base;
async function start(f){s=service(f);await new Promise(r=>s.server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+s.server.address().port}
async function stop(){await new Promise(r=>s.server.close(r))}
async function api(key,op,b={},status=200){
 const res=await fetch(base+'/review',{method:'POST',headers:{Origin:base,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({op,...b})});
 const r=await res.json();assert.equal(res.status,status,op+' '+(typeof r==='string'?r:''));return r;
}
(async()=>{
 await start(file);
 let key=s.invite('Equipo','Autor','editor'),review=s.invite('Equipo','Jefe','revisor'),reader=s.invite('Equipo','Lector','lector');
 const b=s.invite('Externo','Autor','editor');
 const first=await api(key,'submit',{version:0,revision:'',count:0,model,note:'Primera'});
 const rev=first.revision;
 let epoch=0;
 async function act(who,op,payload,status=200){
  const r=await api(who,op,{payload,target:asset,epoch,revision:rev},status);
  if(status===200&&r.epoch!=null)epoch=r.epoch;
  return r;
 }
 await act(key,'copySave',{project:source});await act(reader,'copyRead',{seq:1},403);
 await act(b,'copyRead',{seq:1},404);
 await act(key,'copySave',{project:source},409);
 await act(key,'copySave',{project:{...source,studio:{...source.studio,id:'ajeno'}}},422);
 await act(reader,'order',order,403);await act(review,'order',order,403);
 await act(key,'order',{...order,due:'2026-02-30'},422);
 const open=await act(key,'order',order),id=open.orders[0].id;
 await api(key,'order',{epoch:0,target:asset,revision:rev,payload:order},409);
 await api(key,'submit',{version:1,count:0,revision:rev,note:'Retirar',model:{...model,rows:rows.slice(0,-1)}},409);
 await act(key,'closeOrder',{id,note:'Sin ejecución'},403);
 await act(review,'closeOrder',{id,note:'Sin ejecución'},409);
 await act(key,'startOrder',{id,note:'Asignada'});await act(key,'finishOrder',{id,note:'Acta 1'});
 const close=await act(review,'closeOrder',{id,note:'Revisada'});
 assert.equal(close.orders[0].history.length,4);
 await act(key,'sensor',channel);await act(key,'sensor',channel,409);
 await act(reader,'samples',batch,403);
 await act(key,'samples',{...batch,unit:'A'},422);
 await act(key,'samples',{...batch,origin:'Medido'},422);
 await act(key,'samples',{...batch,source:'Otro'},422);
 await act(key,'samples',{...batch,samples:[point(Date.now()+86400000)]},422);
 await act(key,'samples',{...batch,samples:[{...point('2025-01-01'),value:null}]},422);
 await act(key,'samples',batch);
 await act(key,'samples',{...batch,samples:[point('2025-01-03'),batch.samples[0]]},409);
 const series=await act(reader,'series',{sensor:channel.id});assert.equal(series.rows.length,2);
 await act(b,'series',{sensor:channel.id},404);
 assert.equal((await api(b,'read')).orders.length,0);
 assert(s.revoke('Equipo','Lector'));
 const backup=s.backup();assert(fs.existsSync(backup));await stop();
 for(const f of [file,backup]){
  await start(f);
  await api(key,'read',{},401);
  assert.throws(()=>s.invite('Equipo','Autor','revisor'));
  assert.throws(()=>s.invite('Equipo','Lector','lector'));
  const fresh=s.invite('Equipo','Autor','editor');
  const r=await api(fresh,'read');
  assert.equal(r.versions.length,1);assert.equal(r.orders[0].status,'Cerrada');
  assert.equal(r.sensors[0].recent.length,2);assert.equal(r.sensors[0].recent[0].at,batch.samples[1].at);
  assert.deepEqual((await act(fresh,'copyRead',{seq:1})).body,source);
  assert(!fs.readFileSync(f).includes(key));await stop();
 }
 console.log('PASS SQLite, reinicio, restauración, aislamiento, revocación, órdenes, telemetría y rollback');
})().catch(e=>{console.error(e);if(s?.server.listening)s.server.close();process.exitCode=1});
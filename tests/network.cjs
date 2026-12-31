'use strict';
const assert=require('node:assert/strict'),net=require('node:net'),https=require('node:https'),path=require('node:path');
const service=require('../review.cjs');
const reviewLimits=require('../review-limits.cjs');
const certs=JSON.parse(require('node:child_process').execFileSync(process.env.AYORK_PYTHON||'python',[path.join(__dirname,'fixtures.py')],{windowsHide:true}));
const host='127.0.0.1';
const listen=s=>new Promise(r=>s.listen(0,host,()=>r(s.address().port)));
const stop=s=>new Promise(r=>s.close(r));
const fixture=require('../proyecto-prueba.json');
const asset='a_'+fixture.studio.assets[0].id;
const sensor={id:'TEMP_01',source:'Banco',metric:'Temperatura',unit:'°C',origin:'Simulado',calibration:'2024-01-01',seconds:10};
const cfg={team:'Test',project:fixture.studio.id,asset,sensor:sensor.id,source:sensor.source,unit:sensor.unit,origin:sensor.origin};
const mod={...cfg,protocol:'modbus',address:12,device:1,signed:true,scale:0.1,offset:0};
const mqtt={...cfg,protocol:'mqtt',topic:'test/temperatura'};
function checkBudgets(){
 const take=reviewLimits(),time=61000;
 const editor={team:'Equipo',user:'Editor'},reader={team:'Equipo',user:'Lector'},other={team:'Otro',user:'Editor'};
 for(let i=0;i<30;i++)assert.equal(take(null,time),0);
 assert.equal(take(null,time),59);
 for(let i=0;i<120;i++)assert.equal(take(editor,time),0);
 assert.equal(take(editor,time),59);
 for(let i=0;i<60;i++)assert.equal(take(reader,time),0);
 assert.equal(take(reader,time),59);
 assert.equal(take(other,time),0);
 for(let i=181;i<900;i++)assert.equal(take({team:'Grupo'+i,user:'Editor'},time),0);
 assert.equal(take({team:'GrupoNuevo',user:'Editor'},time),59);
 assert.equal(take(editor,120000),0);
 assert.equal(take(null,120000),0);
}
async function bridge(app,c,invalid=false){
 const server=net.createServer(sock=>{
  sock.on('error',()=>{});
  let stage=0,buf=Buffer.alloc(0);
  sock.on('data',data=>{
   buf=Buffer.concat([buf,data]);
   if(c.protocol==='modbus'){
    if(buf.length<12)return;
    assert.equal(buf.subarray(2).toString('hex'),'000000060104000c0001');
    const bytes=Buffer.concat([buf.subarray(0,2),Buffer.from('00000005010402ff85','hex')]);
    if(invalid)bytes[1]^=1;
    sock.write(bytes.subarray(0,3));setTimeout(()=>sock.end(bytes.subarray(3)),15);
   }else if(buf.length>=2&&buf.length>=2+buf[1]){
    if(stage++===0){
     assert.equal(buf[0],16);assert.equal(buf.subarray(4,8).toString(),'MQTT');buf=Buffer.alloc(0);
     sock.write(Buffer.from('20020000','hex'));return;
    }
    assert.equal(buf[0],130);assert.equal(buf.subarray(6,-1).toString(),c.topic);
    const payload=Buffer.from(JSON.stringify({...cfg,at:'2025-06-01T02:03:04.000Z',value:24,quality:'Buena'}));
    const size=2+c.topic.length+payload.length;
    const msg=Buffer.concat([Buffer.from([invalid?49:48,128+size%128,Math.floor(size/128),0,c.topic.length]),Buffer.from(c.topic),payload]);
    sock.write(Buffer.concat([Buffer.from('9003000100','hex'),msg.subarray(0,2)]));setTimeout(()=>sock.end(msg.subarray(2)),15);
   }
  });
 });
 const port=await listen(server);
 try{return await app.capture({...c,port})}finally{await stop(server)}
}
(async()=>{
 checkBudgets();
 assert.throws(()=>service(':memory:',{host:'0.0.0.0',ca:certs.ca,...certs.localhost}));
 const app=service(':memory:',{host,ca:certs.ca,...certs.localhost});
 const port=await listen(app.server),key=app.invite('Test','Autor','editor'),reader=app.invite('Test','Otro','lector');
 function post(body,who='Autor',token=key,status=200){
  return new Promise((resolve,reject)=>{
   const r=https.request({host,port,agent:false,method:'POST',path:'/review',ca:certs.ca,...certs[who],headers:{origin:'https://'+host+':'+port,authorization:'Bearer '+token,'content-type':'application/json'}},res=>{
    let raw='';res.on('data',b=>raw+=b);res.on('end',()=>{
     if(res.statusCode!==status)return reject(Error('HTTP '+res.statusCode+' '+body.op));
     resolve(JSON.parse(raw));
    });
   });r.on('error',reject);r.end(JSON.stringify(body));
  });
 }
 try{
  await assert.rejects(post({op:'read'},'none'),e=>e.code?.includes('CERTIFICATE_REQUIRED')||e.code==='ECONNRESET');
  await post({op:'read'},'Otro',key,403);
  const state=await post({op:'submit',count:0,version:0,revision:'',note:'Caso sintético',model:{id:cfg.project,name:'Ensayo',rows:[{id:asset,label:'Equipo',summary:'Prueba'}]}});
  const rev={revision:state.revision,target:asset};
  await post({...rev,op:'sensor',epoch:0,payload:sensor});
  const rule={...rev,op:'limits',epoch:1,payload:{sensor:sensor.id,min:0,max:22,unit:sensor.unit,reason:'Ensayo'}};
  await post(rule,'Otro',reader,403);
  await post({...rule,payload:{...rule.payload,min:30}},'Autor',key,422);
  await post(rule);
  await assert.rejects(bridge(app,mod,true));await assert.rejects(bridge(app,mqtt,true));
  await bridge(app,mod);await bridge(app,mqtt);
  const data=await post({...rev,op:'series',payload:{sensor:sensor.id}},'Otro',reader);
  assert.equal(data.rows.length,2);assert.equal(data.rows[0].value,-12.3);assert.equal(data.rows[0].quality,'Dudosa');
  assert.equal(data.rows[0].meta.protocol,'modbus');assert.equal(data.rows[1].meta.protocol,'mqtt');assert.equal(data.rows[1].value,24);
  assert.equal(data.sensor.limits.max,22);
  console.log('PASS TLS mutuo, identidad, permisos, cuotas por usuario/equipo y global, MQTT y Modbus fragmentados, tramas rechazadas y persistencia');
 }finally{await stop(app.server)}
})().catch(e=>{console.error(e.message);process.exitCode=1});

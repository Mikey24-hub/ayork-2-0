'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),{createHash,randomUUID}=require('node:crypto');
const service=require('../review.cjs'),{validate,decode}=require('../shelly.cjs');
const host='127.0.0.1',listen=s=>new Promise(r=>s.listen(0,host,()=>r(s.address().port))),stop=s=>new Promise(r=>s.close(r));
const H=x=>createHash('sha256').update(x).digest('hex');
function fixture(meter){
 const mac=meter?'02000000FF10':'02000000FF20',password=randomUUID(),realm='ensayo-'+mac.toLowerCase(),nonce='prueba1234';
 const model=meter?'SPEM-003CEBEU':'SNSN-0043X';
 const info={mac,model,auth_en:true,auth_domain:realm,...(meter?{profile:'triphase'}:{})};
 const status={sys:{mac,unixtime:Math.floor(Date.now()/1000)-3},...(meter?{'em:0':{id:0,a_current:4.5,a_voltage:120.4,total_act_power:-230.7,a_flags:['undervoltage']}}:{'temperature:100':{id:100,tC:23.4}})};
 process.env['AYORK_SHELLY_'+mac]=password;
 const item={info,status,mac,model,reads:0};
 item.server=http.createServer((req,res)=>{
  assert.equal(req.method,'GET');
  if(req.url==='/rpc/Shelly.GetDeviceInfo'){assert(!req.headers.authorization);return res.end(JSON.stringify(info))}
  assert.equal(req.url,'/rpc/Shelly.GetStatus');
  const auth=req.headers.authorization;
  if(!auth){
   res.writeHead(401,{'WWW-Authenticate':'Digest qop="auth", realm="'+realm+'", nonce="'+nonce+'", algorithm=SHA-256'});
   return res.end();
  }
  const cn=/cnonce="([a-f0-9]+)"/.exec(auth)[1];
  const response=H(H('admin:'+realm+':'+password)+':'+nonce+':00000001:'+cn+':auth:'+H('GET:/rpc/Shelly.GetStatus'));
  if(!auth.includes('response="'+response+'"')){res.writeHead(401);return res.end()}
  item.reads++;const data=JSON.stringify(status);res.write(data.slice(0,8));setTimeout(()=>res.end(data.slice(8)),10);
 });
 return item;
}
(async()=>{
 const app=service(),temp=fixture(false),em=fixture(true),url='http://'+host+':'+await listen(app.server);
 const key=app.invite('Banco','Ana','editor');
 async function post(params){
  const r=await fetch(url+'/review',{method:'POST',headers:{origin:url,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify(params)});
  const body=await r.json();assert.equal(r.status,200,JSON.stringify(body).slice(0,80));return body;
 }
 try{
  const model={id:'prueba',name:'Piloto',rows:[{id:'a_1',label:'Medidor',summary:'Tablero'},{id:'a_2',label:'Sensor',summary:'Sonda'}]};
  const v=await post({op:'submit',model,note:'Ensayo',version:0,count:0,revision:''});
  const base={team:'Banco',project:model.id,asset:'a_1',period:60,protocol:'shelly',origin:'Simulado',host,port:await listen(em.server),source:'Instrumento ficticio',model:em.model,mac:em.mac,component:'em:0',verified:true,checkRef:'LAB-1'};
  const a={...base,unit:'A',field:'a_current',sensor:'IA'},b={...base,unit:'V',field:'a_voltage',sensor:'VA'},w={...base,unit:'W',field:'total_act_power',sensor:'PT'};
  const t={...base,asset:'a_2',unit:'°C',field:'tC',sensor:'TEMP',mac:temp.mac,model:temp.model,port:await listen(temp.server),component:'temperature:100',verified:false};
  let epoch=0;
  for(const c of [a,b,w,t])await post({op:'sensor',revision:v.revision,epoch:epoch++,target:c.asset,payload:{id:c.sensor,metric:c.field,unit:c.unit,origin:c.origin,calibration:'2024-01-01',seconds:c.period,source:c.source}});
  const rows=async c=>(await post({op:'series',target:c.asset,payload:{sensor:c.sensor}})).rows;
  assert.equal((await app.capture(t,{preview:true})).value,23.4);assert.equal((await rows(t)).length,0);
  const cache=new Map();
  for(const c of [a,b,w,t])await app.capture(c,{cache});
  assert.equal(em.reads,1);assert.equal(temp.reads,2);
  const first=(await rows(a))[0];assert.equal(first.quality,'Buena');assert.equal(first.value,4.5);
  assert.equal(first.meta.checkRef,'LAB-1');assert.deepEqual(first.meta.flags,['undervoltage']);
  assert.equal((await rows(b))[0].value,120.4);assert.equal((await rows(w))[0].value,-230.7);
  assert.equal((await rows(t))[0].quality,'Dudosa');
  await assert.rejects(app.capture(a),/repetida/);
  await assert.rejects(app.capture({...a,field:'b_current'}));
  const k='AYORK_SHELLY_'+temp.mac,p=process.env[k];process.env[k]='ensayo';
  await assert.rejects(app.capture(t),/rechazada/);process.env[k]=p;
  temp.status.sys.unixtime+=1;await app.capture({...t,verified:true});assert.equal((await rows(t))[0].quality,'Buena');
  for(const edit of [{mac:temp.mac},{period:5},{asset:t.asset},{project:'otro'}])await assert.rejects(app.capture({...a,...edit}));
  for(const edit of [{unit:'V'},{field:'reset'},{checkRef:''},{component:'em1:0'},{host:'192.168.0.1'},{origin:'Medido',port:80},{origin:'Medido',port:80,host:'8.8.8.8'}])assert.throws(()=>validate({...a,...edit}));
  validate({...t,host:'192.168.20.33',origin:'Medido',port:80});
  for(const edit of [{a_current:null},{errors:['phase_sequence']},{a_errors:['out_of_range:current']},{id:1}])assert.throws(()=>decode(a,{info:em.info,status:{...em.status,'em:0':{...em.status['em:0'],...edit}}}));
  for(const edit of [{unixtime:null},{unixtime:1},{mac:'000000000000'}])assert.throws(()=>decode(t,{info:temp.info,status:{...temp.status,sys:{...temp.status.sys,...edit}}}));
  for(const edit of [{auth_en:false},{profile:'monophase'},{model:'otro'}])assert.throws(()=>decode(a,{info:{...em.info,...edit},status:em.status}));
  assert.equal((await rows(a)).length,1);
  // Lanzar exactamente la consola de distribución con directorio de usuario temporal.
  const os=require('node:os'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'ayork-piloto-'));
  const env={...process.env,USERPROFILE:home,HOME:home};
  delete env.AYORK_PRIVATE_CONFIG;
  assert.equal(cp.execFileSync(process.execPath,['-p','require("os").homedir()'],{env,encoding:'utf8'}).trim(),home);
  const proc=cp.spawn(process.execPath,[path.resolve(__dirname,'../review.cjs')],{env,cwd:home,windowsHide:true});
  let log='';proc.stdout.on('data',d=>log+=d);proc.stderr.on('data',d=>log+=d);
  async function waitFor(pattern){
   for(let i=0;i<160;i++){
    const m=log.match(pattern);if(m){log=log.slice(m.index+m[0].length);return m}
    await new Promise(r=>setTimeout(r,50));
   }
   throw Error('La consola no respondió a '+pattern);
  }
  try{
   const local=(await waitFor(/(http:\/\/127\.0\.0\.1:\d+)\/#studio/))[1];
   proc.stdin.write('alta Banco Ana editor\n');
   const token=(await waitFor(/una hora · ([\w-]+)/))[1];
   async function api(params){
    const r=await fetch(local+'/review',{method:'POST',headers:{origin:local,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(params)});
    assert.equal(r.status,200);return r.json();
   }
   const ver=await api({op:'submit',model,note:'Ensayo',version:0,count:0,revision:''});
   let count=0;
   for(const c of [a,b,t]){
    await api({op:'sensor',revision:ver.revision,epoch:count++,target:c.asset,payload:{id:c.sensor,metric:c.field,unit:c.unit,origin:c.origin,calibration:'2024-01-01',seconds:c.period,source:c.source}});
    fs.writeFileSync(path.join(home,c.sensor+'.json'),JSON.stringify(c));
   }
   em.status.sys.unixtime=temp.status.sys.unixtime=Math.floor(Date.now()/1000)-2;
   proc.stdin.write('probar IA.json\n');await waitFor(/Prueba sin guardar IA/);
   const history=()=>api({op:'series',target:a.asset,payload:{sensor:a.sensor}});
   assert.equal((await history()).rows.length,0);
   proc.stdin.write('leer TEMP.json\n');await waitFor(/Lectura guardada TEMP/);
   const initial=em.reads;
   proc.stdin.write('seguir IA.json | VA.json\n');await waitFor(/Lectura guardada VA/);
   proc.stdin.write('parar\n');await waitFor(/Sin nuevos ciclos/);
   assert.equal(em.reads,initial+1);assert.equal((await history()).rows.length,1);
   console.log('PASS consola real con base aislada, probar, leer, seguir dos canales y parar');
  }finally{proc.kill()}
  console.log('PASS dos simuladores HTTP Digest, 4 canales, agrupación, prueba sin guardar, SQLite, calidad, banderas, rechazo de errores, identidad, periodo y reloj');
 }finally{await Promise.all([app.server,em.server,temp.server].map(stop))}
})().catch(e=>{console.error(e);process.exitCode=1});
'use strict';
// Los conectores solo se inician desde la consola y se limitan a un puente local.
const shelly=require('./shelly.cjs');
const net=require('node:net');
const {randomBytes}=require('node:crypto');
const {check,ingest}=require('./operations.cjs');
const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const word=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b};
const utf=s=>Buffer.concat([word(Buffer.byteLength(s)),Buffer.from(s)]);
function packet(type,...chunks){
 const body=Buffer.concat(chunks),length=[];let n=body.length;
 do{const rest=n%128;n=Math.floor(n/128);length.push(rest+(n?128:0))}while(n);
 return Buffer.concat([Buffer.from([type,...length]),body]);
}
function validate(c){
 check(c&&['mqtt','modbus','shelly'].includes(c.protocol)&&(c.protocol==='shelly'||valid(c.port,1024,65535))&&
  ['team','project','asset','sensor'].every(k=>typeof c[k]==='string'&&/^[a-z0-9_-]{1,82}$/i.test(c[k]))&&
  typeof c.source==='string'&&typeof c.unit==='string'&&['Simulado','Medido'].includes(c.origin),'Configuración incompleta.');
 if(c.protocol==='shelly')return shelly.validate(c);
 if(c.protocol==='mqtt'){
  check(typeof c.topic==='string'&&/^[A-Za-z0-9_.:/-]{1,180}$/.test(c.topic),'Se necesita un tema MQTT exacto.');
 }else{
  check(valid(c.device,1,247)&&valid(c.address,0,65535)&&typeof c.signed==='boolean'&&
   Number.isFinite(c.scale)&&c.scale!==0&&Number.isFinite(c.offset),'Revisa registro, signo, escala y desplazamiento.');
 }
}
function receive(c){
 validate(c);
 if(c.protocol==='shelly')return shelly.poll(c).then(data=>shelly.decode(c,data));
 return new Promise((resolve,reject)=>{
  const sock=net.createConnection({host:'127.0.0.1',port:c.port});
  const tx=randomBytes(2),timer=setTimeout(()=>finish(Error('Tiempo agotado.')),20000);
  let buffer=Buffer.alloc(0),stage=0,done=false;
  function finish(err,x){
   if(done)return;done=true;clearTimeout(timer);sock.destroy();if(err)reject(err);else resolve(x);
  }
  sock.on('error',()=>finish(Error('Puente local no disponible.')));
  sock.on('end',()=>finish(Error('Trama incompleta.')));
  sock.on('connect',()=>{
   if(c.protocol==='modbus'){
    sock.write(Buffer.concat([tx,word(0),word(6),Buffer.from([c.device,4]),word(c.address),word(1)]));
   }else{
    sock.write(packet(16,utf('MQTT'),Buffer.from([4,2,0,30]),utf('AYORK'+randomBytes(8).toString('hex'))));
   }
  });
  function parse(){
   if(c.protocol==='modbus'){
    if(buffer.length<7)return;
    check(buffer.subarray(0,2).equals(tx)&&buffer.readUInt16BE(2)===0&&buffer.readUInt16BE(4)===5&&buffer[6]===c.device);
    if(buffer.length<11)return;
    check(buffer.length===11&&buffer[7]===4&&buffer[8]===2);
    const raw=c.signed?buffer.readInt16BE(9):buffer.readUInt16BE(9);
    const value=raw*c.scale+c.offset;check(Number.isFinite(value));
    finish(null,{at:new Date().toISOString(),value,quality:'Dudosa',raw});return;
   }
   while(!done&&buffer.length>1){
    let i=1,n=0,m=1;
    for(;;){
     if(i>=buffer.length)return;
     const b=buffer[i++];n+=(b&127)*m;check(n<=4096&&i<=5);
     if(b<128)break;
     check(i<5);m*=128;
    }
    if(buffer.length<i+n)return;
    const type=buffer[0],data=buffer.subarray(i,i+n);buffer=buffer.subarray(i+n);
    if(stage===0){
     check(type===32&&data.equals(Buffer.from([0,0])));stage=1;
     sock.write(packet(130,word(1),utf(c.topic),Buffer.from([0])));
    }else if(stage===1){
     check(type===144&&data.equals(Buffer.from([0,1,0])));stage=2;
    }else{
     check(type===48&&data.length>2&&data.subarray(0,2+data.readUInt16BE(0)).equals(utf(c.topic)));
     const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(2+data.readUInt16BE(0))));
     check(x.sensor===c.sensor&&x.asset===c.asset&&x.source===c.source&&x.unit===c.unit&&x.origin===c.origin);
     finish(null,{at:x.at,value:x.value,quality:x.quality});
    }
   }
  }
  sock.on('data',chunk=>{
   try{check(buffer.length+chunk.length<=8192);buffer=Buffer.concat([buffer,chunk]);parse()}
   catch{finish(Error('Trama incompatible o metadatos incorrectos.'))}
  });
 });
}
function bind(db,c){
 validate(c);
 const room=db.get(c.team),model=room.versions.at(-1)?.model;
 const s=room.sensors.find(s=>s.id===c.sensor&&s.asset===c.asset);
 check(model?.id===c.project&&model.rows.some(r=>r.id===c.asset)&&s&&s.unit===c.unit&&s.source===c.source&&s.origin===c.origin,'El canal no coincide con el proyecto o el activo.');
 return s;
}
async function capture(db,c,options={}){
 const s=bind(db,c);
 const native=c.protocol==='shelly';
 let sample;
 if(native){
  check(s.seconds===c.period,'El periodo no coincide con el del canal.');
  const cache=options.cache||new Map(),id=JSON.stringify([c.host,c.port,c.mac,c.model]);
  if(!cache.has(id))cache.set(id,shelly.poll(c));
  sample=shelly.decode(c,await cache.get(id));
 }else sample=await receive(c);
 return db.tx(()=>{
  const current=bind(db,c);check(current.date===s.date);
  if(native){
   const prev=db.recent(c.team,current,1)[0]?.meta;
   if(prev?.protocol==='shelly'){
    check(['mac','model','field','component'].every(k=>prev[k]===sample.meta[k]),'El instrumento o la magnitud cambió. Crea un canal nuevo.');
    if(!options.preview)check(prev.deviceTime<sample.meta.deviceTime,'Hora de instrumento repetida o anterior.');
   }
  }
  const result={channel:c.sensor,stamp:sample.at,value:sample.value,unit:c.unit,quality:sample.quality,flags:sample.meta?.flags};
  if(options.preview)return result;
  const meta=native?sample.meta:c.protocol==='modbus'?{protocol:c.protocol,device:c.device,address:c.address,scale:c.scale,offset:c.offset,signed:c.signed,raw:sample.raw}:{protocol:c.protocol,topic:c.topic};
  ingest(db,c.team,current,{schema:1,asset:c.asset,source:c.source,origin:c.origin,unit:c.unit,samples:[sample]},'Pasarela',meta);
  return result;
 });
}
module.exports={capture,receive,bind};
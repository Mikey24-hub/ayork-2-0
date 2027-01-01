const Spectrum22=(()=>{
 const mode='Fasores 3F desequilibrados';
 const fields=[['spec22','Espectro común · orden;A;∠A;B;∠B;C;∠C'],['iz22','Iz corregida por conductor · calibre=A'],['thermal22','Estudio térmico y protección del neutro']];
 const rms=v=>Math.hypot(...v);
 const num=v=>v.trim()!==''?Number(v.trim().replace(',','.')):NaN;
 function analyze(source){
  const rows=String(source||'').trim().split(/\r?\n/).filter(s=>s.trim()).map(s=>s.split(';').map(num));
  if(rows.length<2||rows.length>50||rows.some(r=>r.length!==7||!Number.isInteger(r[0])||r[0]<1||r[0]>50||
   r.slice(1).some((v,i)=>!Number.isFinite(v)||(i%2===0?(v<0||v>100000):Math.abs(v)>360)))||
   new Set(rows.map(r=>r[0])).size!==rows.length||![1,3].every(h=>rows.some(r=>r[0]===h)))
   throw Error('Usa 2 a 50 órdenes únicos. Incluye 1 y 3, magnitudes RMS y ángulos absolutos comunes a las tres fases.');
  const orders=rows.sort((a,b)=>a[0]-b[0]).map(row=>{
   const sum=fn=>[1,3,5].reduce((v,i)=>v-row[i]*fn(row[i+1]*Math.PI/180),0);
   const re=sum(Math.cos),im=sum(Math.sin);
   return {row,re,im,neutral:Math.hypot(re,im)};
  });
  const phase=[1,3,5].map(i=>rms(orders.map(o=>o.row[i])));
  const fundamental=orders[0];
  return {orders,phase,rms:Math.max(...phase),inN:rms(orders.map(o=>o.neutral)),
   neutral1:fundamental.neutral,fundamental:Math.max(fundamental.row[1],fundamental.row[3],fundamental.row[5]),
   third:orders.find(o=>o.row[0]===3).neutral};
 }
 function apply(d,scope,design,dc){
  if(d.mode!==mode)return dc;
  dc.unbalanced=true;dc.evidence=d.thermal22||'';
  if(scope.lines!=='ABC')dc.errors.push('El análisis fasorial requiere tres fases con neutro.');
  try{dc.spectrum=analyze(d.spec22)}catch(e){dc.errors.push(e.message)}
  const limits=new Map();
  for(const token of String(d.iz22||'').split(';')){
   const [wire,amps,...rest]=token.split('=').map(s=>s.trim());
   const v=amps===undefined?NaN:num(amps);
   if(rest.length||!REF_WIRES.some(x=>x.awg===wire)||limits.has(wire)||!(v>0&&v<=2000)){
    dc.errors.push('Indica Iz térmica ya corregida por calibre, por ejemplo 1/0=115;2/0=145.');break
   }
   limits.set(wire,v);
  }
  dc.limits=limits;
  if(!dc.evidence.trim())dc.errors.push('Documenta el escenario, la instalación, el estudio térmico y la protección de N.');
  if(dc.spectrum&&dc.spectrum.phase.some((v,i)=>v+1e-7<design[i]))dc.errors.push('El espectro no cubre la envolvente de diseño de una o más fases.');
  return dc;
 }
 function eligible(ph,nn,dc,breaker){
  if(!dc.unbalanced)return true;
  const cap=dc.limits.get(ph.w.awg)*dc.count;
  return ph.w.awg===nn.w.awg&&cap>=breaker&&cap>=dc.spectrum.inN;
 }
 return {mode,fields,analyze,apply,eligible};
})();


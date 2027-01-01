const Parallel21=(()=>{
 const fields=[
  ['sets','Conductores en paralelo por fase y N'],['layout','Tendido paralelo'],
  ['geometry','Soporte de simetría y terminales'],['il','IEC · I₁ de diseño por fase (A)'],
  ['i3','IEC · I₃ conocida por fase (A)'],['trip','IEC · RMS de armónicos 3n por fase (A)'],
  ['ih','IEC · RMS de todos los armónicos por fase (A)'],['iecIz','IEC · IzB corregida por calibre, antes de armónicos'],
  ['evidence','IEC · Soporte espectral y del caso equilibrado']
 ];
 const iec='IEC 60364-5-52:2024',layouts=['Canalizaciones separadas','Canalización compartida'];
 const factors=[.99,.98,.96,.93,.89,.86,.82,.78,.74,.71];
 const number=x=>x==null||String(x).trim()===''?NaN:Number(x);
 function factor(percent){
  return Number.isFinite(percent)&&percent>=0&&percent<=50?factors[Math.max(0,Math.ceil(percent/5-1e-12)-1)]:NaN;
 }
 function inputs(d,lines,q,peak){
  const count=String(d.sets??'').trim()===''?1:number(d.sets);
  const parallel=count>1,validCount=Number.isInteger(count)&&count>=1&&count<=6;
  const errors=[];
  if(!validCount||parallel&&(!layouts.includes(d.layout)||!d.geometry?.trim()))errors.push('Paralelos · declara cantidad, tendido y verificación de igualdad, reparto y terminales.');
  const minQ=(lines.length+1)*(parallel&&d.layout===layouts[1]?count:1);
  if(q<minQ)errors.push('Portadores por canalización inferiores a '+minQ+' (incluye neutro).');
  const harmonic=d.mode===iec;
  if(!harmonic)return {count,minQ,errors,harmonic,layout:d.layout,geometry:d.geometry};
  const [il,i3,trip,ih]=[d.il,d.i3,d.trip,d.ih].map(number);
  const percent=100*trip/il,k=factor(percent),rms=Math.hypot(il,ih),inN=3*trip;
  const ratings=new Map();
  const tokens=String(d.iecIz||'').split(';').map(v=>v.trim());
  for(const text of tokens){
   const [size,amp,...rest]=text.split('=').map(v=>v.trim());
   const value=number(amp?.replace(',','.'));
   if(!REF_WIRES.some(w=>w.awg===size)||!Number.isFinite(value)||value<=0||value>2000||rest.length||ratings.has(size)){
    errors.push('IzB IEC requiere calibres válidos y únicos. Ejemplo 3/0=190;4/0=215.');
    break;
   }
   ratings.set(size,value);
  }
  if(lines!=='ABC'||!(il>=peak&&il>0&&i3>=0&&trip>=i3&&ih>=trip&&ih<=il&&Number.isFinite(k))||!d.evidence?.trim())
   errors.push('IEC · caso 3F equilibrado documentado, I₁ ≥ envolvente, 0 ≤ I₃ ≤ I₃ₙ ≤ Iₕ y contenido triplen ≤ 50 %.');
  if(parallel&&d.layout===layouts[1])errors.push('IEC en paralelo · usa grupos simétricos separados con IzB por grupo, o documenta un cálculo térmico externo.');
  return {count,minQ,errors,harmonic,il,i3,trip,ih,percent,k,rms,inN,ratings,evidence:d.evidence||'',layout:d.layout,geometry:d.geometry};
 }
 function eligible(phase,neutral,cfg){
  if(!cfg.harmonic)return true;
  if(phase.w.awg!==neutral.w.awg)return false;
  const thermalBase=cfg.ratings.get(phase.w.awg)*cfg.count;
  return cfg.il<=cfg.k*thermalBase&&Math.hypot(cfg.rms,cfg.inN/Math.sqrt(3))<=thermalBase;
 }
 return {fields,iec,layouts,factor,inputs,eligible};
})();


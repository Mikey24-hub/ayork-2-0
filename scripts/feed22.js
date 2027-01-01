const Feed20=(()=>{
 const fields=[
  ['l','Longitud de ida (m)'],['t','Ambiente (°C)'],['q','Portadores agrupados'],['term','Terminales (°C)'],
  ['br','Interruptor (A)'],['limit','Objetivo caída alim. (%)'],['neutral','Máx. A de N por unidad de estufa/secadora'],['mode','Cargas no lineales'],
  ['icc','Icc (kA)'],['cut','Icn/Icu (kA)'],['source','Soporte de entradas'],...Parallel21.fields,...Spectrum22.fields
 ];
 const modes=['Lineales verificadas','IEEE 519','IEEE 1100','IEC 60364-5-52 externo',Parallel21.iec,Spectrum22.mode];
 const N=x=>typeof x==='number'||typeof x==='string'&&x.trim()?Number(x):NaN;
 const between=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
 const F=x=>fmt(x,2),E=escapeHTML;
 const numbers=x=>x.every(Number.isFinite);
 const cord=w=>w?w.awg+(+w.awg>=250?' kcmil':' AWG'):'—';
 function decode(p){
  if(!p.feed20)return [];
  if(typeof p.feed20!=='string'||p.feed20.length>280000)throw Error('Registro de alimentadores inválido.');
  const data=JSON.parse(p.feed20);
  if(!Array.isArray(data)||data.length>12||data.some(a=>!a||typeof a.id!=='string'||!/^[A-Z0-9-]{1,14}$/.test(a.id)||fields.some(([k])=>{const optional=[...Parallel21.fields,...Spectrum22.fields].some(([name])=>name===k); const limit=k==='spec22'?16000:optional?360:k==='source'?120:k==='mode'?64:25;return a[k]===undefined&&optional?false:typeof a[k]!=='string'||a[k].length>limit}))||
    new Set(data.map(a=>a.id)).size!==data.length)throw Error('Registro de alimentadores inválido.');
  return data;
 }
 function branch(c,r=circuitCalc(c)){
  const [l,R,X]=[c.length,c.r,c.x].map(N);
  if(!r.valid||!(l>0&&R>0&&X>=0))return NaN;
  return (c.connection==='ABC'?Math.sqrt(3):2)*r.I*l*(R*r.pf+X*Math.sqrt(Math.max(0,1-r.pf*r.pf)))/(10*r.V);
 }
 function current(scope,items,p,declared){
  const phases=Array.from(scope.lines),sums={A:0,B:0,C:0},boost={A:0,B:0,C:0},neutralMotor={A:0,B:0,C:0},sumGeneral=items.filter(a=>a.kind==='general').reduce((sum,a)=>sum+a.qty*a.va,0);
  const VLN=N(p.vLN),VLL=N(p.vLL),reserve=Math.max(0,N(scope.area)*33-sumGeneral)/VLN;
  let neutral=reserve,applianceUpper=false;
  for(const a of items){
   const c=a.connection,LN=c.endsWith('N'),tri=c==='ABC',v=LN?VLN:VLL,motor=a.kind==='motor';
   let va=(a.kind==='dryer'?Math.max(a.va,a.plate):a.va)*a.qty;
   if(a.kind==='small'||a.kind==='laundry')va=Math.max(1500,va);
   const factor=!motor&&a.continuous?1.25:1;
   const unit=motor?a.flc:va*factor/(v*(tri?Math.sqrt(3):1))/a.qty;
   for(const phase of Array.from(c.replace('N',''))){
    sums[phase]+=a.qty*unit;
    if(motor)boost[phase]=Math.max(boost[phase],unit/4);
   }
   if(LN){
    neutral+=a.qty*unit;
    if(motor)neutralMotor[c[0]]=Math.max(neutralMotor[c[0]],unit/4);
   }else if(['stove','dryer'].includes(a.kind)){
    const full=va/VLN;
    neutral+=Number.isFinite(declared)?a.qty*declared*factor:full*factor;
    if(!Number.isFinite(declared))applianceUpper=true;
   }
  }
  const design=['A','B','C'].map(x=>phases.includes(x)?sums[x]+boost[x]+reserve:0);
  return {design,peak:Math.max(...design),neutral:neutral+Object.values(neutralMotor).reduce((a,b)=>a+b,0),reserve,applianceUpper};
 }
 function selection(scope,items,p,config,tails){
  const d=config||{},param=Object.fromEntries(fields.map(([k])=>[k,N(d[k])]));
  const {l,t,q,term,br,limit,icc,cut,neutral}=param;
  const {lines}=scope,V=N(p.vLN),U=N(p.vLL),three=lines==='ABC',method=d.mode;
  const currentData=current(scope,items,p,neutral);
  const {design,reserve,applianceUpper}=currentData;
  const dc=Spectrum22.apply(d,scope,design,Parallel21.inputs(d,lines,q,currentData.peak));
  const peak=dc.spectrum?.rms??(dc.harmonic&&Number.isFinite(dc.rms)?dc.rms:currentData.peak);
  const fundamental=dc.spectrum?.fundamental??(dc.harmonic?dc.il:peak);
  const issues=[...dc.errors],notes=[];
  if(dc.count>1)notes.push('Cada juego conserva composición y reparto documentados. Verificar canalización, conectores y PE.');
  if(dc.harmonic)notes.push('Neutro IEC: caso equilibrado con espectro documentado. La caída indicada es a 60 Hz.');
  const faultReady=icc>0&&cut>0;
  if(applianceUpper)notes.push('N de estufas/secadoras acotado con los VA de placa sobre V L-N.');
  if(scope.demand===null||!items.length)issues.push('Completa el estudio de demanda del tablero.');
  if(!(V>0&&V<=600&&(lines.length===1||U>0&&U<=600)&&N(p.freq)===60))issues.push('Usa tensiones válidas de BT y 60 Hz.');
  if(!(between(l,.01,1000)&&between(t,10,85)&&Number.isInteger(q)&&q>=dc.minQ&&q<=100&&[60,75].includes(term)&&between(br,15,800)&&between(limit,.1,5)&&d.source?.trim()&&modes.includes(method)&&(!d.neutral||between(neutral,0,10000))))issues.push('Completa longitud, temperatura, portadores, terminales, In, objetivo y soporte.');
  if(method==='IEC 60364-5-52 externo')issues.push('Adjunta dimensionamiento armónico externo; esta vía no se automatiza.');
  if(!three&&method!=='Lineales verificadas')issues.push('Verificar externamente cargas no lineales para este suministro.');
  if(term===75)notes.push('Verificar marcado de terminales a 75 °C en ambos extremos.');
  if(!(peak>0&&numbers([...design,currentData.neutral,reserve])))issues.push('Corriente de cálculo no válida.');
  const multiplier=three&&['IEEE 519','IEEE 1100'].includes(method)?1.73:0;
  const inN=dc.spectrum?.inN??(dc.harmonic?dc.inN:Math.max(currentData.neutral,peak*multiplier));
  const fundamentalN=dc.spectrum?.neutral1??(dc.harmonic?0:inN);
  const basePE=REF_WIRES.find(w=>w.awg===pe14(br));
  const worst=tails.length&&numbers(tails)?Math.max(...tails):NaN;
  const maxFeeder=Math.min(limit,Number.isFinite(worst)?5-worst:5);
  const candidates=REF_WIRES.filter(w=>dc.count===1||w.mm2>=53.5).map(w=>{
   const spec=cu14(w,t,q,term);
   return {w,z:Math.hypot(w.r,w.x),...spec,amp:spec?.amp*dc.count};
  });
  const pairs=[];
  if(!issues.length&&peak<=br&&basePE){
   const orig=candidates.find(u=>u.amp>=br&&u.w.maxBk>=br);
   const neutralSet=candidates.filter(u=>u.w.mm2>=basePE.mm2&&u.amp>=inN);
   for(const ph of candidates.filter(u=>u.amp>=br&&u.w.maxBk>=br)){
    for(const nn of neutralSet){
     if(!Parallel21.eligible(ph,nn,dc)||!Spectrum22.eligible(ph,nn,dc,br))continue;
     const ln=l*(fundamental*ph.z+fundamentalN*nn.z)/(10*V*dc.count);
     const ll=lines.length>1?2*l*fundamental*ph.z/(10*U*dc.count):0;
     const drop=Math.max(ln,ll);
     if(drop<=maxFeeder)pairs.push({ph,nn,drop,orig});
    }
   }
  }
  pairs.sort((a,b)=>lines.length*(a.ph.w.mm2-b.ph.w.mm2)+a.nn.w.mm2-b.nn.w.mm2||a.drop-b.drop);
  const choice=pairs[0];
  const service=N(p.retService);
  if(!choice&&!issues.length)issues.push(peak>br?'In inferior a corriente de diseño.':'Ningún calibre del catálogo satisface ampacidad, caída o contraste IEC en el alcance indicado.');
  if(choice&&!Number.isFinite(worst))issues.push('Faltan caídas de uno o más ramales.');
  if(!faultReady)issues.push('Documenta Icc e Icn/Icu.');
  else if(cut<icc)issues.push('Icn/Icu inferior a Icc.');
  if(!(between(service,0,3)&&p.retBasis?.trim()))issues.push('Verifica soporte y caída de acometida hasta el corte.');
  if(choice&&choice.ph.w.mm2>choice.orig.w.mm2)notes.push('Fase aumentada por caída. Revisar aumento proporcional del PE, NTC 250.122(B).');
  if(reserve>0)notes.push('Reserva general de '+F(reserve)+' A aplicada por fase y neutro.');
  return {id:scope.id,lines,design,peak,inN,baseN:dc.spectrum?.neutral1??(dc.harmonic?0:currentData.neutral),multiplier,choice,dc,fundamental,fundamentalN,maxFeeder,worst,param,V,U,source:d.source||'',method:method||'',basePE,issues,notes};
 }
 let cachedKey='',cachedValue=null;
 function calculate(){
  const p=state.project;
  const key=JSON.stringify([p.feed20,p.demand19,p.type,p.phases,p.sequence,p.vLN,p.vLL,p.freq,p.retService,p.retBasis,state.circuits]);
  if(key===cachedKey)return cachedValue;
  const a=Demand19.calculate(),data=decode(p),rows=a.scopes.slice(1).map(scope=>{
   const items=a.rows.filter(row=>row.board===scope.id);
   const tails=items.map(row=>branch(state.circuits.find(c=>c.id===row.key)));
   return selection(scope,items,p,data.find(b=>b.id===scope.id),tails);
  });
  const value={active:data.length>0,rows,byCircuit:new Map(a.data.loads.map(x=>[x.id,x.board]))};
  cachedKey=key;cachedValue=value;
  return value;
 }
 function route(c,drop){
  const p=state.project;
  if(!p.feed20)return routeCheck(p,drop);
  const a=calculate();
  if(!a.active)return routeCheck(p,drop);
  const row=a.rows.find(b=>b.id===a.byCircuit.get(c.id));
  return routeCheck({...p,retFeeder:row?.choice?.drop??'',retBasis:row?.source&&p.retBasis?row.source:''},drop);
 }
 function routes(ds){
  return ds.map((drop,i)=>route(state.circuits[i],drop));
 }
 function mount(){
  const el=$('feed20rows');
  if(!el)return;
  const a=calculate(),configs=decode(state.project),key=JSON.stringify([a.rows.map(r=>[r.id,r.lines]),configs]);
  if(el.dataset.key!==key){
   el.dataset.key=key;
   el.innerHTML=a.rows.map(a=>{
    const source=configs.find(x=>x.id===a.id)||{};
    return '<fieldset class="panel" data-feed20="'+E(a.id)+'"><legend><b>'+E(a.id+' · '+a.lines)+'</b></legend><div class="formgrid">'+fields.map(([k,label])=>{
     const value=source[k]??'';
     const opts=k==='mode'?modes:k==='layout'?Parallel21.layouts:null;
     const isText=['source','geometry','iecIz','evidence','iz22','thermal22'].includes(k);
     const control=k==='spec22'?'<textarea data-key="spec22" rows="4" maxlength="16000" placeholder="1;150;0;130;-120;125;120">'+E(value)+'</textarea>':opts?'<select data-key="'+k+'"><option value="">Selecciona</option>'+opts.map(x=>'<option'+(x===value?' selected':'')+'>'+E(x)+'</option>').join('')+'</select>':
      '<input data-key="'+k+'" type="'+(isText?'text':'number')+'" '+(isText?'maxlength="'+(k==='source'?120:360)+'"':'step="any"')+' value="'+E(value)+'">';
     return '<label class="field">'+label+control+'</label>';
    }).join('')+'</div></fieldset>';
   }).join('');
  }
  $('feed20result').innerHTML=a.active?a.rows.map(r=>'<div class="check"><div><strong>'+E(r.id)+' · Ib '+F(r.peak)+' A · N '+F(r.inN)+' A · '+E(label(r))+'</strong><small>'+E([...r.issues,...r.notes].join(' · ')||'Contraste preliminar')+'</small></div></div>').join(''):'<p class="hint">Guarda primero la demanda por tableros. Después registra los datos de cada alimentador.</p>';
 }
 function save(){
  const rows=[...$('feed20rows').querySelectorAll('[data-feed20]')].map(el=>{
   const r={id:el.dataset.feed20};
   el.querySelectorAll('[data-key]').forEach(input=>r[input.dataset.key]=input.value.trim());
   return r;
  });
  const json=JSON.stringify(rows);
  decode({feed20:json});state.project.feed20=json;persist();renderAll();
 }
 function label(r){
  const prefix=r.dc.count>1?r.dc.count+' × ':'';
  return !r.choice?'Calibre pendiente':'F '+prefix+cord(r.choice.ph.w)+' / N '+prefix+cord(r.choice.nn.w);
 }
 function sheets(title){
  const a=calculate();
  if(!a.active)return [];
  return a.rows.flatMap(r=>{
   const notes=[...r.issues,...r.notes];
   const report=title('Alimentador / '+r.id,'Fases y neutro')+
    '<div class="fmuted">RETIE 40284/2026 Libro 3 · NTC 2050 segunda actualización · '+E(r.lines)+'</div>'+
    '<div class="fnotes"><div><b>Corrientes de diseño A / B / C</b> · '+r.design.map(F).join(' / ')+' A</div>'+
    '<div><b>Fase de mayor corriente</b> · '+F(r.peak)+' A · In '+F(r.param.br)+' A</div>'+
    '<div><b>Neutro</b> · '+(r.dc.spectrum?'I₁ N '+F(r.dc.spectrum.neutral1)+' A · I₃ N '+F(r.dc.spectrum.third)+' A · RMS '+F(r.inN)+' A':r.dc.harmonic?'3 × '+F(r.dc.trip)+' A (3n) = '+F(r.inN)+' A':'base '+F(r.baseN)+' A · factor de fase '+F(r.multiplier)+' · requiere '+F(r.inN)+' A')+'</div>'+
    (r.dc.spectrum?'<div><b>RMS A / B / C</b> · '+r.dc.spectrum.phase.map(F).join(' / ')+' A · Iz térmica documentada '+F(r.dc.limits.get(r.choice?.ph.w.awg))+' A por juego</div>':'')+
    (r.dc.harmonic?'<div><b>IEC Anexo E</b> · I₁ '+F(r.dc.il)+' A · I₃ '+F(r.dc.i3)+' A · I RMS '+F(r.dc.rms)+' A · k '+F(r.dc.k)+' · IzB '+F(r.dc.ratings.get(r.choice?.ph.w.awg))+' A por juego</div>':'')+
    '<div><b>Instalación</b> · '+F(r.dc.count)+' juego(s) · Cu 90 °C · '+F(r.param.l)+' m · '+F(r.param.t)+' °C · '+F(r.param.q)+' portadores · terminal '+F(r.param.term)+' °C</div>'+
    '<div><b>Ampacidad corregida</b> · fase '+F(r.choice?.ph.amp)+' A / N '+F(r.choice?.nn.amp)+' A · PE base '+E(cord(r.basePE))+'</div>'+
    '<div><b>Caída a 60 Hz</b> · alimentador '+F(r.choice?.drop)+' % · ramal crítico '+F(r.worst)+' % · conjunto '+F((r.choice?.drop??NaN)+r.worst)+' %</div></div>'+
    '<div class="fband">'+E(label(r))+' · '+E(r.method||'Neutro pendiente')+'</div>'+
    '<div class="fnotes"><div>'+E(docShort(r.source,120))+'</div><div>'+E(docShort(r.dc.evidence||'',160))+'</div><div>'+E(docShort(notes.join(' · '),360))+'</div></div>'+
    '<div class="fmuted">Se suman corrientes por fase para una estimación conservadora. Confirma método de instalación, armónicos, disparo, conductor de protección y condiciones de campo.</div>';
   const orders=r.dc.spectrum?.orders||[], annexes=[];
   for(let i=0;i<orders.length;i+=12){
    const set=orders.slice(i,i+12);
    annexes.push(title('Armónicos / '+r.id+' / '+(i+1)+'–'+(i+set.length),'Espectro del neutro')+
     '<div class="fnotes">Fasores RMS con referencia angular común. Se suman por orden y se combinan sus magnitudes en RMS.</div>'+
     '<div class="fnotes">'+set.map(o=>'<div><b>Orden '+o.row[0]+'</b> · A '+F(o.row[1])+' ∠ '+F(o.row[2])+'° · B '+F(o.row[3])+' ∠ '+F(o.row[4])+'° · C '+F(o.row[5])+' ∠ '+F(o.row[6])+'° · N '+F(o.neutral)+' A</div>').join('')+'</div>');
   }
   return [report,...annexes];
  });
 }
 function workbook(fc){
  const a=calculate();
  if(!a.active||!a.rows.length)return {};
  const columns=['Tablero','A diseño','B diseño','C diseño','Fase máxima A','N base A','Factor N por fase','N diseño A','In (A)','Longitud (m)','Tensión L-N (V)','Tensión L-L (V)','Ft','Fg','Fase Cu','N Cu','Fase Iz90','Fase tope terminal','N Iz90','N tope terminal','Iz fase (A)','Iz N (A)','Z fase Ω/km','Z N Ω/km','ΔV alim. %','Ramal crítico %','ΔV conjunto %','Ib emitida','N emitida','ΔV alim. emitida','Cotejo','Revisión','% objetivo alim.','PE base','Fuente','Fase emitida','N emitido','Iz fase emitida (A)','Iz N emitida (A)','Juegos','I₁ fase A','I₃ fase A','I 3n fase A','I armónica total fase A','k IEC','IzB IEC por juego','IzB IEC·k total','N fundamental A','Fase fundamental A','Juegos emitidos','k IEC emitido','I₃ emitida A','Equivalente térmico A','IzB total IEC A','Soporte IEC','Tendido','Soporte de reparto','I₃ N (A)','Iz térmica por conductor','I₃ N emitida (A)'];
  const rows=[columns],clean=v=>Number.isFinite(v)?v:'';
  const spectral=[['Tablero','Orden','A RMS','A °','B RMS','B °','C RMS','C °','N real A','N imaginaria A','N por orden A']];
  a.rows.forEach((r,i)=>{
   const j=i+2,c=r.choice,p=r.param,d=r.dc,baseIEC=d.ratings?.get(c?.ph.w.awg);
   const formula=(f,v)=>fc(f.replaceAll('#',j),clean(v));
   const start=spectral.length+1,s=d.spectrum;
   if(s)for(const order of s.orders){
    const k=spectral.length+1;
    spectral.push([r.id,...order.row,
     fc('-C'+k+'*COS(RADIANS(D'+k+'))-E'+k+'*COS(RADIANS(F'+k+'))-G'+k+'*COS(RADIANS(H'+k+'))',order.re),
     fc('-C'+k+'*SIN(RADIANS(D'+k+'))-E'+k+'*SIN(RADIANS(F'+k+'))-G'+k+'*SIN(RADIANS(H'+k+'))',order.im),
     fc('SQRT(I'+k+'^2+J'+k+'^2)',order.neutral)]);
   }
   const end=spectral.length,range=col=>"'Espectro N'!"+col+start+':'+col+end;
   const at=(col,offset=0)=>"'Espectro N'!"+col+(start+offset);
   rows.push([r.id,...r.design.map(clean),formula(s?'MAX('+['C','E','G'].map(c=>'SQRT(SUMSQ('+range(c)+'))').join(',')+')':'IF(COUNT(AO#,AR#)=2,SQRT(AO#^2+AR#^2),MAX(B#:D#))',r.peak),clean(r.baseN),r.multiplier,formula(s?'SQRT(SUMSQ('+range('K')+'))':'IF(COUNT(AO#,AQ#)=2,3*AQ#,MAX(F#,E#*G#))',r.inN),clean(p.br),clean(p.l),clean(r.V),r.lines.length>1?clean(r.U):'',
    clean(c?.ph.ft),clean(c?.ph.fg),c?cord(c.ph.w):'',c?cord(c.nn.w):'',clean(c?.ph.w.iz90),clean(c?.ph.cap),clean(c?.nn.w.iz90),clean(c?.nn.cap),
    formula('IF(COUNT(M#,N#,Q#,R#)=4,AN#*MIN(Q#*M#*N#,R#),"")',c?.ph.amp),
    formula('IF(COUNT(M#,N#,S#,T#)=4,AN#*MIN(S#*M#*N#,T#),"")',c?.nn.amp),
    clean(c?.ph.z),clean(c?.nn.z),
    formula('IF(COUNT(J#,K#,W#,X#)=4,MAX(J#*(AW#*W#+AV#*X#)/(10*K#*AN#),IF(ISNUMBER(L#),2*J#*AW#*W#/(10*L#*AN#),0)),"")',c?.drop),
    clean(r.worst),formula('IF(COUNT(Y#,Z#)=2,Y#+Z#,"")',c?c.drop+r.worst:NaN),
    clean(r.peak),clean(r.inN),clean(c?.drop),
    fc((c?'IF(AND(COUNT(Y#,AB#,AC#,AD#,U#,V#,AL#,AM#)=8,EXACT(O#,AJ#),EXACT(P#,AK#),ABS(E#-AB#)<1E-7,ABS(H#-AC#)<1E-7,ABS(Y#-AD#)<1E-7,ABS(U#-AL#)<1E-7,ABS(V#-AM#)<1E-7,AN#=AX#,IF(ISNUMBER(BF#),AND(ABS(BF#-BH#)<1E-7,AN#*BG#>=MAX(H#,I#)),BH#=""),IF(ISNUMBER(AS#),AND(ABS(AS#-AY#)<1E-7,AP#=AZ#,ISNUMBER(AU#),AO#<=AU#,BA#<=BB#),AY#="")),"COINCIDE","DIFIERE")':'"PENDIENTE"').replaceAll('#',j),c?'COINCIDE':'PENDIENTE'),
    [...r.issues,...r.notes].join(' · ')||'Contraste preliminar',clean(p.limit),r.basePE?cord(r.basePE):'',r.source,c?cord(c.ph.w):'',c?cord(c.nn.w):'',clean(c?.ph.amp),clean(c?.nn.amp),clean(d.count),clean(d.il),clean(d.i3),clean(d.trip),clean(d.ih),
    formula('IF(COUNT(AO#,AQ#)=2,IF(AND(AO#>0,AQ#>=0,AQ#<=AO#*0.5),CHOOSE(MAX(1,ROUNDUP(20*AQ#/AO#-1E-12,0)),0.99,0.98,0.96,0.93,0.89,0.86,0.82,0.78,0.74,0.71),""),"")',d.k),
    clean(baseIEC),formula('IF(COUNT(AS#,AT#,AN#)=3,AS#*AT#*AN#,"")',d.k*baseIEC*d.count),
    formula(s?at('K'):'IF(ISNUMBER(AO#),0,H#)',r.fundamentalN),formula(s?'MAX('+['C','E','G'].map(c=>at(c)).join(',')+')':'IF(ISNUMBER(AO#),AO#,E#)',r.fundamental),
    clean(d.count),clean(d.k),clean(d.i3),formula('IF(ISNUMBER(AO#),SQRT(E#^2+H#^2/3),"" )',d.harmonic?Math.hypot(d.rms,d.inN/Math.sqrt(3)):NaN),formula('IF(ISNUMBER(AT#),AT#*AN#,"")',baseIEC*d.count),d.evidence||'',d.layout||'',d.geometry||'',s?fc(at('K',s.orders.findIndex(o=>o.row[0]===3)),s.third):'',clean(d.limits?.get(c?.ph.w.awg)),clean(s?.third)]);
  });
  return {Alimentadores:rows,...(spectral.length>1?{'Espectro N':spectral}:{})};
 }
 return {decode,calculate,selection,branch,route,routes,mount,save,sheets,workbook,label};
})();
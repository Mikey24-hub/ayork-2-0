const $=id=>document.getElementById(id), n=v=>Number(v), fmt=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('es-CO',{maximumFractionDigits:d}):'—', rad=d=>d*Math.PI/180;
const initialAssemblies=[
 {or:'CENS / referencia EPM',level:'MT 13,2 kV',code:'NC-RA2-304',rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-304.pdf'},
 {or:'CENS / referencia EPM',level:'MT 13,2 kV',code:'NC-RA2-402',rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-402.pdf'},
 {or:'CENS / referencia EPM',level:'MT 7,62 kV',code:'NC-RA3-404',rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/estructuras-homologadas-7.6kv/NC-RA3-404.pdf'},
 {or:'Enel Colombia',level:'BT',code:'LA320',rev:'Rev. 2 · 17/06/2019 · revalidar',url:'https://likinormas.enelcol.com.co/node/429/pdfla320-circuito-secundario-sencillo-en-conductor-trenzado-construccion-en-line'}
];
const blankProject={name:'',dept:'',city:'',address:'',or:'',designer:'',license:'',accounts:1,capacity:'',type:'residencial',start:'',stage:'Prediseño',phases:'',vLN:'',vLL:'',freq:'',sequence:'ABC',earthing:'',demandFactor:'',demandRef:'',demandNote:'',soilRho:'',rodL:'',rodD:'',earthFault:'',earthTime:'',earthMeasured:''};
let state={project:{...blankProject},circuits:[],assemblies:initialAssemblies.map(x=>({...x}))},proposal=null;
const types=['Iluminación','Tomacorrientes','Cocina','Lavandería','Electrodoméstico fijo','Estufa','Secadora','Aire acondicionado','Motor / bomba','Otro'];
const defaults=()=>({id:crypto.randomUUID(),name:'Circuito nuevo',type:'Otro',qty:1,w:0,pf:'',connection:'AN',phase:'A',length:'',continuous:false,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:'',source:''});
function loadState(){try{const raw=localStorage.getItem('ayork-v2');if(raw){const d=JSON.parse(raw);state={project:{...blankProject,...d.project},circuits:Array.isArray(d.circuits)?d.circuits:[],assemblies:Array.isArray(d.assemblies)&&d.assemblies.length?d.assemblies:initialAssemblies.map(x=>({...x}))}}}catch(e){console.warn('No se pudo leer el respaldo local',e)}}
function persist(){try{localStorage.setItem('ayork-v2',JSON.stringify(state));return true}catch(e){return false}}
function projectRead(){const p=state.project;const map={pName:'name',pDept:'dept',pCity:'city',pAddress:'address',pOR:'or',pDesigner:'designer',pLicense:'license',pAccounts:'accounts',pCapacity:'capacity',pType:'type',pStart:'start',pStage:'stage',phases:'phases',vLN:'vLN',vLL:'vLL',freq:'freq',sequence:'sequence',earthing:'earthing',demandFactor:'demandFactor',demandRef:'demandRef',demandNote:'demandNote',soilRho:'soilRho',rodL:'rodL',rodD:'rodD',earthFault:'earthFault',earthTime:'earthTime',earthMeasured:'earthMeasured'};
 Object.entries(map).forEach(([id,k])=>{const el=$(id);if(el)p[k]=el.value});p.accounts=n(p.accounts)||0;p.phases=p.phases===''?'':n(p.phases);persist();renderAll()}
function projectWrite(){const p=state.project;const map={pName:'name',pDept:'dept',pCity:'city',pAddress:'address',pOR:'or',pDesigner:'designer',pLicense:'license',pAccounts:'accounts',pCapacity:'capacity',pType:'type',pStart:'start',pStage:'stage',phases:'phases',vLN:'vLN',vLL:'vLL',freq:'freq',sequence:'sequence',earthing:'earthing',demandFactor:'demandFactor',demandRef:'demandRef',demandNote:'demandNote',soilRho:'soilRho',rodL:'rodL',rodD:'rodD',earthFault:'earthFault',earthTime:'earthTime',earthMeasured:'earthMeasured'};Object.entries(map).forEach(([id,k])=>{if($(id))$(id).value=p[k]??''});renderAll()}
function projectScope(){const p=state.project,accounts=n(p.accounts),cap=n(p.capacity),vmax=Math.max(n(p.vLN)||0,n(p.vLL)||0),special=p.type==='especial'||p.type==='publica'||p.type==='multifamiliar',gen=p.type==='generacion';
 let detailed=accounts>5||cap>15||vmax>240||p.type==='especial'||p.type==='publica'||p.type==='urbanizacion'||p.type==='educacion'||p.type==='grandesuperficies'||(p.type==='multifamiliar'&&accounts>4)||(p.type==='generacion'&&cap>=10);
 let basic=accounts===5&&cap>0&&cap<=15&&vmax>0&&vmax<=240&&p.type==='residencial';
 let scheme=accounts>=1&&accounts<=4&&cap>0&&cap<=15&&vmax>0&&vmax<=240&&p.type==='residencial';
 let msg='Clasificación pendiente: completa capacidad instalable y tensiones, y revisa el alcance completo del RETIE.';
 if(detailed)msg='El proyecto presenta condiciones asociadas a diseño previo conforme al Art. 3.3.1 (p. ej., más de cinco cuentas, capacidad superior a 15 kVA, tensión superior a 240 V, tipología especial o agrupación/multifamiliar con más de cuatro cuentas). Requiere clasificación profesional completa.';
 else if(p.type==='generacion'&&cap<10)msg='Proyecto con generación FNCER inferior a 10 kVA: revisar las disposiciones específicas y transitorias aplicables. No se concluye automáticamente que proceda esquema constructivo.';
 else if(basic)msg='Posible aplicación de diseño básico (Art. 3.3.1.2): cinco cuentas, capacidad ≤15 kVA y tensión ≤240 V, siempre que cumpla todas las condiciones y exclusiones del artículo.';
 else if(scheme)msg='Posible esquema constructivo (Art. 3.3.2): instalación básica, hasta cuatro cuentas, capacidad ≤15 kVA y tensión ≤240 V, si no está incluida en Art. 3.3.1.';
 $('scopeResult').textContent=msg;
}
function phaseAngles(){const p=state.project,k=n(p.phases);if(k===1)return {A:0};if(k===2)return p.sequence==='SPLIT'?{A:0,B:180}:{A:0,B:-120};if(k===3)return p.sequence==='ACB'?{A:0,B:120,C:-120}:{A:0,B:-120,C:120};return {}}
function cadd(a,b){return {re:a.re+b.re,im:a.im+b.im}}function csub(a,b){return {re:a.re-b.re,im:a.im-b.im}}function cmul(a,b){return {re:a.re*b.re-a.im*b.im,im:a.re*b.im+a.im*b.re}}function cscale(a,k){return {re:a.re*k,im:a.im*k}}function cabs(a){return Math.hypot(a.re,a.im)}function cang(a){return Math.atan2(a.im,a.re)}
function phasor(mag,ang){return {re:mag*Math.cos(ang),im:mag*Math.sin(ang)}}
function circuitCalc(c){const p=state.project,qty=n(c.qty),w=n(c.w),pf=n(c.pf),conn=c.connection,angs=phaseAngles(),valid=qty>0&&w>0&&pf>0&&pf<=1;
 if(!valid)return {valid:false,error:'Cantidad, potencia y fp deben ser mayores que cero; fp ≤ 1.'};
 const phases=Object.keys(angs),phaseNeutral=['AN','BN','CN'].includes(conn),phasePhase=['AB','BC','CA'].includes(conn);
 if(!phases.length|| (conn==='ABC'&&n(p.phases)!==3) || (phaseNeutral&&!phases.includes(conn[0])) || (phasePhase&&(!phases.includes(conn[0])||!phases.includes(conn[1]))) || (!phaseNeutral&&!phasePhase&&conn!=='ABC'))return {valid:false,error:'La conexión no corresponde al número de fases configurado.'};
 let P=qty*w,S=P/pf,Q=Math.sqrt(Math.max(0,S*S-P*P)),V=phaseNeutral?n(p.vLN):n(p.vLL);
 let I;
 if(!V)return {valid:false,error:'Falta registrar la tensión correspondiente en Datos del proyecto.'};
 I=conn==='ABC'?S/(Math.sqrt(3)*V):S/V;
 const phi=Math.acos(pf),curr={A:{re:0,im:0},B:{re:0,im:0},C:{re:0,im:0}},neutral={re:0,im:0};
 if(conn==='ABC'){
  ['A','B','C'].forEach(ph=>curr[ph]=phasor(I,rad(angs[ph])-phi));
 }else if(['AN','BN','CN'].includes(conn)){
  const ph=conn[0];curr[ph]=phasor(I,rad(angs[ph])-phi);neutral.re-=curr[ph].re;neutral.im-=curr[ph].im;
 }else{
  const a=conn[0],b=conn[1],va=phasor(1,rad(angs[a]||0)),vb=phasor(1,rad(angs[b]||0)),vab=csub(va,vb),angle=cang(vab);
  const ia=phasor(I,angle-phi);curr[a]=cadd(curr[a],ia);curr[b]=csub(curr[b],ia);
 }
 return {valid:true,P,S,Q,V,I,pf,phi,curr,neutral,connection:conn};
}
function totals(){let P=0,S=0,Q=0;const phase={A:{re:0,im:0},B:{re:0,im:0},C:{re:0,im:0}},neutral={re:0,im:0};let valid=0;
 state.circuits.forEach(c=>{const r=circuitCalc(c);if(!r.valid)return;P+=r.P;S+=r.S;Q+=r.Q;valid++;['A','B','C'].forEach(k=>phase[k]=cadd(phase[k],r.curr[k]));neutral.re+=r.neutral.re;neutral.im+=r.neutral.im});
 const names=Object.keys(phaseAngles()),mags=names.map(k=>cabs(phase[k])),avg=mags.length?mags.reduce((a,b)=>a+b,0)/mags.length:0,unbalance=avg?Math.max(...mags.map(x=>Math.abs(x-avg)))/avg*100:0;
 const df=state.project.demandFactor===''?null:n(state.project.demandFactor);
 return {P,S,Q,phase,neutral,neutralA:cabs(neutral),mags,names,unbalance,valid,df,demandVA:df!==null&&df>=0&&df<=1?S*df:null};
}
function conductorCalc(c){const r=circuitCalc(c);if(!r.valid)return {status:'PENDIENTE',reason:r.error};const vals=[c.ampacity,c.tempFactor,c.groupFactor,c.length,c.r,c.x,c.vdLimit];if(vals.some(v=>v===''||v===null||!Number.isFinite(n(v)))||n(c.length)<=0||n(c.ampacity)<=0||n(c.tempFactor)<=0||n(c.groupFactor)<=0||n(c.vdLimit)<=0||n(c.r)<0||n(c.x)<0)return {status:'PENDIENTE',reason:'Faltan datos o hay valores no válidos: ampacidad, factores, longitud, R/X y límite de caída.'};
 const amp=n(c.ampacity)*n(c.tempFactor)*n(c.groupFactor),breaker=n(c.breaker),isc=n(c.isc),icu=n(c.icu);
 const ampOk=amp>=r.I&&breaker>=r.I&&breaker<=amp;
 const cos=r.pf,sin=Math.sqrt(Math.max(0,1-cos*cos)),k=c.connection==='ABC'?Math.sqrt(3):2;
 const drop=k*r.I*n(c.length)*(n(c.r)*cos+n(c.x)*sin)/1000/r.V*100;
 const vdOk=drop<=n(c.vdLimit);
 const scReady=isc>0&&icu>0,scOk=scReady&&icu>=isc;
 return {status:ampOk&&vdOk&&scOk?'REVISAR OK*':'REVISAR',amp,ampOk,drop,vdOk,scReady,scOk,reason:!scReady?'Falta Icc disponible e Icu para comparar.':(!ampOk?'Revisar ampacidad/protección.':(!vdOk?'Caída supera el límite adoptado.':'Comprobaciones simplificadas favorables; falta revisión integral.'))};
}
function connectionOptions(){const ph=Object.keys(phaseAngles());const opts=[];ph.forEach(x=>opts.push(x+'N'));if(ph.length>=2){[['A','B'],['B','C'],['C','A']].forEach(pair=>{if(ph.includes(pair[0])&&ph.includes(pair[1]))opts.push(pair.join(''))})}if(ph.length===3)opts.push('ABC');return opts.length?opts:['AN']}
function renderCircuits(){const box=$('circuits');if(!state.circuits.length){box.innerHTML='<div class="empty">No hay circuitos registrados. Agrega el primero.</div>';return}
 box.innerHTML=state.circuits.map((c,i)=>{const connOpts=connectionOptions();if(!connOpts.includes(c.connection))c.connection=connOpts[0];const r=circuitCalc(c);return `<article class="circuit" data-id="${c.id}"><div class="circuithead"><b>${i+1}. ${escapeHTML(c.name||'Circuito sin nombre')}</b><div class="actions"><span class="tag ${r.valid?'ok':'pending'}">${r.valid?'Calculado':'Incompleto'}</span><button class="btn danger" onclick="removeCircuit('${c.id}')">Eliminar</button></div></div><div class="circuitgrid">${field(c,'name','Descripción','text')}${field(c,'type','Tipo','select',types)}${field(c,'qty','Cantidad','number')}${field(c,'w','W por unidad','number')}${field(c,'pf','Factor de potencia','number')}${field(c,'connection','Conexión','select',connOpts)}${field(c,'length','Longitud unidireccional (m)','number')}${field(c,'continuous','Carga continua','select',['No','Sí'])}${field(c,'ampacity','Ampacidad tabulada (A)','number')}${field(c,'tempFactor','Factor temperatura','number')}${field(c,'groupFactor','Factor agrupamiento','number')}${field(c,'breaker','Interruptor (A)','number')}${field(c,'icu','Icu / Icn equipo (kA)','number')}${field(c,'isc','Icc disponible (kA)','number')}${field(c,'r','R conductor (Ω/km)','number')}${field(c,'x','X conductor (Ω/km)','number')}${field(c,'vdLimit','Límite caída adoptado (%)','number')}${field(c,'source','Fuente tabla / fabricante','text')}</div><div class="results"><div class="result"><small>Potencia aparente</small><b>${r.valid?fmt(r.S,1)+' VA':'—'}</b></div><div class="result"><small>Corriente nominal</small><b>${r.valid?fmt(r.I,2)+' A':'—'}</b></div><div class="result"><small>Potencia reactiva</small><b>${r.valid?fmt(r.Q,1)+' var':'—'}</b></div><div class="result"><small>Verificación parametrizada</small><b>${r.valid?(conductorCalc(c).status):'Pendiente'}</b></div></div><p class="hint">${r.valid?'Tensión utilizada: '+fmt(r.V,1)+' V · ':''}${r.error||'Completa los datos de conductor y protección para ejecutar el cribado.'}</p></article>`}).join('');
}
function field(c,key,label,type,opts){let value=c[key]??'';if(key==='continuous')value=value?'Sí':'No';let input=type==='select'?`<select data-key="${key}">${opts.map(o=>`<option ${String(value)===String(o)?'selected':''}>${escapeHTML(o)}</option>`).join('')}</select>`:`<input data-key="${key}" type="${type}" ${type==='number'?'step="any"':''} value="${escapeHTML(value)}">`;return `<div class="cell"><label>${label}</label>${input}</div>`}
function escapeHTML(s){return String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function addCircuit(){state.circuits.push(defaults());persist();renderAll()}
function removeCircuit(id){state.circuits=state.circuits.filter(c=>c.id!==id);persist();renderAll()}
function renderBalance(){const t=totals(),bar=$('phaseBars');if(!t.valid){bar.textContent='No hay cargas válidas o faltan tensiones.';return}const max=Math.max(1,...t.mags);bar.innerHTML=t.names.map((ph,i)=>`<div class="barrow"><b class="phase">${ph}</b><div class="bar"><i style="width:${t.mags[i]/max*100}%"></i></div><b>${fmt(t.mags[i],2)} A</b></div>`).join('');['A','B','C'].forEach(ph=>$('i'+ph).textContent=t.names.includes(ph)?fmt(cabs(t.phase[ph]),2)+' A':'—');$('iN').textContent=fmt(t.neutralA,2)+' A';$('unbalance').textContent=fmt(t.unbalance,2)+' %'}
function suggestBalance(){const p=state.project;if(n(p.phases)!==3){$('balanceProposal').textContent='La propuesta automática está limitada a suministros trifásicos. Para otros sistemas, asigna manualmente y revisa el resultado.';proposal=null;return}
 const eligible=state.circuits.filter(c=>c.connection.endsWith('N')&&circuitCalc(c).valid);let ph={A:{re:0,im:0},B:{re:0,im:0},C:{re:0,im:0}},assign={};
 const score=x=>{const mags=['A','B','C'].map(k=>cabs(x[k])),avg=mags.reduce((a,b)=>a+b,0)/3;return avg?Math.max(...mags.map(v=>Math.abs(v-avg)))/avg:0};
 eligible.sort((a,b)=>circuitCalc(b).S-circuitCalc(a).S).forEach(c=>{let best='A',bestScore=Infinity,bestPh=null;['A','B','C'].forEach(k=>{const r=circuitCalc({...c,connection:k+'N'}),trial={A:{...ph.A},B:{...ph.B},C:{...ph.C}};trial[k]=cadd(trial[k],r.curr[k]);const s=score(trial);if(s<bestScore){bestScore=s;best=k;bestPh=trial}});assign[c.id]=best;ph=bestPh});
 proposal={assign,score:score(ph)};$('balanceProposal').innerHTML=`<p>Desbalance estimado de las cargas fase-neutro con la propuesta: <b>${fmt(proposal.score*100,2)} %</b>.</p><p class="hint">Heurística de asignación para cargas fase-neutro. No reubica cargas fase-fase/trifásicas ni verifica capacidad de barras, fases, neutro, protecciones o requisitos del OR.</p><div class="tablewrap"><table><thead><tr><th>Circuito</th><th>Fase actual</th><th>Fase propuesta</th></tr></thead><tbody>${eligible.map(c=>`<tr><td>${escapeHTML(c.name)}</td><td>${c.connection[0]}</td><td>${assign[c.id]}</td></tr>`).join('')}</tbody></table></div>`}
function applyBalance(){if(!proposal)return;Object.entries(proposal.assign).forEach(([id,ph])=>{const c=state.circuits.find(x=>x.id===id);if(c)c.connection=ph+'N'});proposal=null;persist();renderAll();$('balanceProposal').textContent='Propuesta aplicada. Verifica el resultado y actualiza planos.'}
function renderConductors(){const box=$('conductorResults');if(!state.circuits.length){box.textContent='No hay circuitos.';return}box.innerHTML='<div class="tablewrap"><table><thead><tr><th>Circuito</th><th>I diseño</th><th>Iz corregida</th><th>Interruptor</th><th>ΔV %</th><th>Ampacidad</th><th>Caída</th><th>Estado</th></tr></thead><tbody>'+state.circuits.map(c=>{const r=circuitCalc(c),v=conductorCalc(c);return `<tr><td>${escapeHTML(c.name)}</td><td>${r.valid?fmt(r.I,2)+' A':'—'}</td><td>${v.amp?fmt(v.amp,2)+' A':'—'}</td><td>${c.breaker?fmt(n(c.breaker),0)+' A':'—'}</td><td>${v.drop!==undefined?fmt(v.drop,2)+' %':'—'}</td><td>${v.ampOk===undefined?'Pendiente':v.ampOk?'Favorable*':'Revisar'}</td><td>${v.vdOk===undefined?'Pendiente':v.vdOk?'Favorable*':'Revisar'}</td><td><span class="tag ${v.status==='REVISAR OK*'?'ok':'pending'}">${v.status}</span></td></tr>`}).join('')+'</tbody></table></div><p class="hint">*Favorable solo en el cribado simplificado con los datos ingresados. No equivale a certificación de cumplimiento.</p>'}
function renderProtections(){const box=$('protectionResults');box.innerHTML='<div class="tablewrap"><table><thead><tr><th>Circuito</th><th>In</th><th>Iz corregida</th><th>Icc disponible</th><th>Icu/Icn</th><th>Comparación Icu</th><th>Estado</th></tr></thead><tbody>'+state.circuits.map(c=>{const r=circuitCalc(c),v=conductorCalc(c),sc=v.scReady?(v.scOk?'Icu ≥ Icc':'Icu < Icc'):'Pendiente';return `<tr><td>${escapeHTML(c.name)}</td><td>${c.breaker?fmt(n(c.breaker),1)+' A':'—'}</td><td>${v.amp?fmt(v.amp,1)+' A':'—'}</td><td>${c.isc?fmt(n(c.isc),2)+' kA':'—'}</td><td>${c.icu?fmt(n(c.icu),2)+' kA':'—'}</td><td>${sc}</td><td><span class="tag ${v.scOk&&v.ampOk?'ok':'pending'}">${v.scReady&&v.scOk&&v.ampOk?'Favorable*':'Pendiente / revisar'}</span></td></tr>`}).join('')+'</tbody></table></div>'}
const protectionList=['Corriente de diseño y condiciones de carga verificadas','Ampacidad corregida y protección del conductor revisadas','Icc máxima y mínima obtenidas en los puntos pertinentes','Capacidad de interrupción del equipo y tensión nominal verificadas','Curvas tiempo-corriente y coordinación/selectividad revisadas','Protección diferencial / falla a tierra definida según uso y ubicación','Necesidad, tipo, Uc, Up e instalación del DPS sustentados en evaluación de riesgo','Protección contra arco eléctrico cuando aplique','Certificados y fichas de producto vigentes verificados'];
function checklist(id,items){if($(id).dataset.ready==='1')return;$(id).dataset.ready='1';$(id).innerHTML=items.map((x,i)=>`<label class="check"><input type="checkbox" data-check="${id}-${i}"><span><strong>${x}</strong><small>Marcar solo después de revisar evidencia documental.</small></span></label>`).join('')}
function renderEarth(){const p=state.project,rho=n(p.soilRho),L=n(p.rodL),d=n(p.rodD);let R=null;if(rho>0&&L>0&&d>0&&8*L/d>1)R=rho/(2*Math.PI*L)*(Math.log(8*L/d)-1);$('rodEstimate').textContent=R!==null?fmt(R,2)+' Ω':'—';$('earthState').textContent=p.earthMeasured!==''?'Medición registrada':'Pendiente de medición';checklist('groundChecks',['Informe de resistividad y método de medición del suelo','Corriente de falla a tierra y tiempo de despeje del OR','Cálculo de tensiones de paso, contacto y transferidas, cuando aplique','Plano de ubicación, geometría, materiales y conexiones del SPT','Medición final de resistencia y continuidad de conductores','Verificación de equipotencialidad y conexiones accesibles'])}
function renderAssemblies(){const body=$('assemblyRows');if(!state.assemblies.length){body.innerHTML='<tr><td colspan="6">Sin referencias agregadas. Añade manuales oficiales y su versión.</td></tr>';return}body.innerHTML=state.assemblies.map((a,i)=>`<tr><td>${escapeHTML(a.or)}</td><td>${escapeHTML(a.level)}</td><td>${escapeHTML(a.code)}</td><td>${escapeHTML(a.rev)}</td><td>${a.url?`<a target="_blank" rel="noopener" href="${escapeHTML(a.url)}">Abrir fuente</a>`:'Sin enlace'}</td><td><button class="btn danger" onclick="removeAssembly(${i})">Eliminar</button></td></tr>`).join('')}
function addAssembly(){const or=prompt('Operador de red:');if(!or)return;const level=prompt('Nivel (BT/MT):')||'BT',code=prompt('Código / documento:')||'Pendiente',rev=prompt('Revisión / fecha:')||'Pendiente',url=prompt('URL oficial del documento (opcional):')||'';if(url&&!/^https:\/\//i.test(url)){alert('Solo se aceptan enlaces HTTPS.');return}state.assemblies.push({or,level,code,rev,url});persist();renderAssemblies()}
function removeAssembly(i){state.assemblies.splice(i,1);persist();renderAssemblies()}
function renderDashboard(){const t=totals();$('mW').textContent=fmt(t.P,0)+' W';$('mVA').textContent=fmt(t.S,0)+' VA';$('mN').textContent=state.circuits.length;$('mPend').textContent=state.circuits.filter(c=>conductorCalc(c).status!=='REVISAR OK*').length+(!state.project.designer||!state.project.license?1:0);
 const b=$('dashPhases');if(!t.valid)b.textContent='Agrega circuitos válidos.';else{const max=Math.max(1,...t.mags);b.innerHTML=t.names.map((ph,i)=>`<div class="barrow"><b class="phase">${ph}</b><div class="bar"><i style="width:${t.mags[i]/max*100}%"></i></div><b>${fmt(t.mags[i],2)} A</b></div>`).join('')}
 const p=state.project;$('projectSummary').innerHTML=`<b>${escapeHTML(p.name||'Proyecto sin nombre')}</b><p class="small">${escapeHTML([p.city,p.dept].filter(Boolean).join(', ')||'Ubicación pendiente')}</p><p class="small">OR: ${escapeHTML(p.or||'Pendiente')}<br>Suministro: ${p.phases} fase(s) · ${p.vLN||'—'} V L-N · ${p.vLL||'—'} V L-L<br>Diseñador: ${escapeHTML(p.designer||'Pendiente')}<br>Matrícula: ${escapeHTML(p.license||'Pendiente')}</p>`}
function renderScope(){projectScope()}
function renderReport(){const t=totals(),checks=state.circuits.map(c=>({c,v:conductorCalc(c)}));const pending=checks.filter(x=>x.v.status!=='REVISAR OK*').length;$('reportStatus').innerHTML=`<p><b>${escapeHTML(state.project.name||'Proyecto sin nombre')}</b> · ${state.circuits.length} circuitos · ${fmt(t.P,0)} W instalados · ${fmt(t.S,0)} VA instalados.</p><p>Datos válidos de carga: ${t.valid}/${state.circuits.length}. Verificaciones parametrizadas pendientes o por revisar: ${pending}.</p><div class="notice red">Este informe es preliminar. No incluye un cálculo reglamentario completo de demanda, cortocircuito, coordinación de protecciones, canalizaciones, armónicos, iluminación, planos ni dictamen de inspección.</div>`}
function renderAll(){renderCircuits();renderBalance();renderConductors();renderProtections();renderEarth();renderAssemblies();renderDashboard();renderScope();renderReport();const t=totals();$('sumP').textContent=fmt(t.P,0)+' W';$('sumS').textContent=fmt(t.S,0)+' VA';$('sumQ').textContent=fmt(t.Q,0)+' var';$('sumDemand').textContent=t.demandVA===null?'Pendiente':fmt(t.demandVA,0)+' VA';}
function go(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));$('crumb').textContent=({dashboard:'Panel principal',project:'Datos del proyecto',loads:'Cuadro de cargas',balance:'Equilibrio de fases',conductors:'Conductores',protections:'Protecciones',grounding:'Puesta a tierra',assemblies:'Armados BT / MT',norms:'Normativa',reports:'Informes'})[id];window.scrollTo({top:0,behavior:'smooth'})}
$('nav').addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b)go(b.dataset.page)});
$('circuits').addEventListener('change',e=>{const c=e.target.closest('.circuit');if(!c)return;const obj=state.circuits.find(x=>x.id===c.dataset.id);if(!obj)return;const k=e.target.dataset.key;if(!k)return;let v=e.target.value;if(k==='continuous')v=v==='Sí';else if(e.target.type==='number')v=v===''?'':n(v);obj[k]=v;persist();renderAll()});
document.querySelectorAll('#project input,#project select').forEach(el=>el.addEventListener('change',projectRead));
function saveProject(){projectRead();alert('Proyecto guardado localmente en este navegador.')}
function newProject(){if(!confirm('¿Crear un proyecto nuevo? Descarga un respaldo si deseas conservar el actual.'))return;state={project:{...blankProject},circuits:[],assemblies:state.assemblies};persist();projectWrite();go('project')}
function exportJSON(){projectRead();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});download(blob,'AYORK_respaldo.json')}
function exportCSV(){const rows=[['Circuito','Tipo','Cantidad','W unidad','P total W','fp','Conexion','V','S VA','I A','Longitud m','Ampacidad base A','Factor temp','Factor agrup.','Iz corregida A','Interruptor A','Icc kA','Icu kA','R ohm/km','X ohm/km','Caida %','Estado']];state.circuits.forEach(c=>{const r=circuitCalc(c),v=conductorCalc(c);rows.push([c.name,c.type,c.qty,c.w,r.valid?r.P:'',c.pf,c.connection,r.valid?r.V:'',r.valid?r.S:'',r.valid?r.I:'',c.length,c.ampacity,c.tempFactor,c.groupFactor,v.amp??'',c.breaker,c.isc,c.icu,c.r,c.x,v.drop??'',v.status])});const csv='\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'AYORK_cuadro_cargas.csv')}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
function printReport(){projectRead();go('reports');window.print()}
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d.project||!Array.isArray(d.circuits))throw new Error('Formato no reconocido');if(!confirm('¿Reemplazar el proyecto actual con el respaldo?'))return;state={project:{...blankProject,...d.project},circuits:d.circuits,assemblies:Array.isArray(d.assemblies)&&d.assemblies.length?d.assemblies:initialAssemblies.map(x=>({...x}))};persist();projectWrite();alert('Respaldo importado.')}catch(err){alert('No se pudo importar: '+err.message)}e.target.value=''});
loadState();projectWrite();checklist('protectionChecks',protectionList);renderAll();

/* === Motion AYORK (Splash, Orb, Partículas, Ripple, Scroll Reveal, 3D Tilt) === */
(()=>{const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>document.querySelectorAll(s);
const hero=document.querySelector('.hero-brand');if(!hero)return;
const logo=hero.querySelector('.logo');if(!logo)return;
const orb=document.createElement('div');orb.className='orb';logo.before(orb);orb.append(logo);
if(calm)return;
const sp=document.createElement('div');sp.id='splash';sp.title='Toque para omitir';
sp.append(logo.cloneNode(true),hero.querySelector('.ayname').cloneNode(true));
document.body.append(sp);sp.onclick=()=>sp.remove();setTimeout(()=>sp.remove(),2300);
const bar=document.createElement('div');bar.id='bar';document.body.append(bar);
addEventListener('click',e=>{const b=e.target.closest('.btn,.nav button');if(!b)return;
 const r=b.getBoundingClientRect(),s=document.createElement('span');s.className='rip';
 s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';b.append(s);setTimeout(()=>s.remove(),600);
 bar.classList.remove('go');void bar.offsetWidth;bar.classList.add('go')});
const io=new IntersectionObserver(es=>es.filter(x=>x.isIntersecting).forEach((x,i)=>{
 x.target.style.transitionDelay=i*80+'ms';x.target.classList.remove('rv');io.unobserve(x.target);
 setTimeout(()=>x.target.style.transitionDelay='',900)}));
q('.card.metric').forEach(el=>{el.classList.add('rv');io.observe(el);
 el.onpointermove=e=>{if(e.pointerType!=='mouse')return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  el.style.transform=`perspective(700px) rotateX(${-y*8}deg) rotateY(${x*8}deg) translateY(-4px)`};
 el.onpointerleave=()=>el.style.transform=''});
const cv=document.createElement('canvas');hero.prepend(cv);const c=cv.getContext('2d'),col=['#009457','#fca400','#e4072f','#5fd0ff'];
const P=Array.from({length:38},(_,i)=>({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.0012,vy:(Math.random()-.5)*.002,c:col[i%4]}));
(function loop(){requestAnimationFrame(loop);const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}c.clearRect(0,0,w,h);
 P.forEach((p,i)=>{p.x=(p.x+p.vx+1)%1;p.y=(p.y+p.vy+1)%1;c.globalAlpha=.9;c.fillStyle=p.c;
  c.beginPath();c.arc(p.x*w,p.y*h,2,0,7);c.fill();
  for(let j=i+1;j<P.length;j++){const o=P[j],d=Math.hypot((p.x-o.x)*w,(p.y-o.y)*h);
   if(d<90){c.globalAlpha=(1-d/90)*.35;c.strokeStyle=p.c;c.beginPath();c.moveTo(p.x*w,p.y*h);c.lineTo(o.x*w,o.y*h);c.stroke()}}})})()})();


/* === Motor de Auto-dimensionamiento (Tablas de Referencia Cu THHN/THWN-2 en PVC) === */
const REF_WIRES=[
 {awg:'14',mm2:2.08,iz60:15,iz75:20,iz90:25,r:10.2,x:0.19,maxBk:15},
 {awg:'12',mm2:3.31,iz60:20,iz75:25,iz90:30,r:6.6,x:0.177,maxBk:20},
 {awg:'10',mm2:5.26,iz60:30,iz75:35,iz90:40,r:3.9,x:0.164,maxBk:30},
 {awg:'8',mm2:8.37,iz60:40,iz75:50,iz90:55,r:2.56,x:0.171,maxBk:999},
 {awg:'6',mm2:13.3,iz60:55,iz75:65,iz90:75,r:1.61,x:0.167,maxBk:999},
 {awg:'4',mm2:21.2,iz60:70,iz75:85,iz90:95,r:1.02,x:0.157,maxBk:999},
 {awg:'3',mm2:26.7,iz60:85,iz75:100,iz90:115,r:0.82,x:0.154,maxBk:999},
 {awg:'2',mm2:33.6,iz60:95,iz75:115,iz90:130,r:0.62,x:0.148,maxBk:999},
 {awg:'1',mm2:42.4,iz60:110,iz75:130,iz90:145,r:0.49,x:0.151,maxBk:999},
 {awg:'1/0',mm2:53.5,iz60:125,iz75:150,iz90:170,r:0.39,x:0.144,maxBk:999},
 {awg:'2/0',mm2:67.4,iz60:145,iz75:175,iz90:195,r:0.33,x:0.141,maxBk:999},
 {awg:'3/0',mm2:85.0,iz60:165,iz75:200,iz90:225,r:0.259,x:0.138,maxBk:999},
 {awg:'4/0',mm2:107.2,iz60:195,iz75:230,iz90:260,r:0.207,x:0.135,maxBk:999},
 {awg:'250',mm2:127.0,iz60:215,iz75:255,iz90:290,r:0.171,x:0.135,maxBk:999},
 {awg:'300',mm2:152.0,iz60:240,iz75:285,iz90:320,r:0.144,x:0.135,maxBk:999},
 {awg:'350',mm2:177.0,iz60:260,iz75:310,iz90:350,r:0.125,x:0.131,maxBk:999},
 {awg:'500',mm2:253.0,iz60:320,iz75:380,iz90:430,r:0.089,x:0.128,maxBk:999}
];
const STD_BREAKERS=[15,20,25,30,35,40,45,50,60,70,80,90,100,110,125,150,175,200,225,250,300,350,400];
const refGndAwg=bk=>bk<=15?'14':bk<=20?'12':bk<=60?'10':bk<=100?'8':bk<=200?'6':bk<=300?'4':'3';

function autoSizeCircuit(c){
 const r=circuitCalc(c);
 if(!r.valid) return {ok:false,msg:r.error};
 const L=n(c.length)>0?n(c.length):15;
 const vdLim=n(c.vdLimit)>0?n(c.vdLimit):3;
 const tF=n(c.tempFactor)>0?n(c.tempFactor):1.0;
 const gF=n(c.groupFactor)>0?n(c.groupFactor):1.0;
 const isCont=c.continuous||/Iluminación|Aire|Motor|Calentador|Estufa/i.test(c.type||'');
 const iReq=r.I*(isCont?1.25:1.0);
 const minBk=c.type==='Iluminación'?15:20;
 const bk=STD_BREAKERS.find(b=>b>=Math.max(iReq,minBk));
 if(!bk) return {ok:false,msg:'Corriente supera rango de interruptores de referencia (400 A).'};
 const cos=r.pf,sin=Math.sqrt(Math.max(0,1-cos*cos)),k=c.connection==='ABC'?Math.sqrt(3):2;
 const chosen=REF_WIRES.find(w=>{
  const izBase=Math.min(w.iz75,w.iz90);
  const izCorr=izBase*tF*gF;
  const drop=k*r.I*L*(w.r*cos+w.x*sin)/1000/r.V*100;
  return izCorr>=bk && bk<=w.maxBk && drop<=vdLim;
 });
 if(!chosen) return {ok:false,msg:'Ningún calibre de referencia cumple ampacidad y caída ≤ '+vdLim+'%.'};
 const izBase=Math.min(chosen.iz75,chosen.iz90);
 c.length=L; c.vdLimit=vdLim; c.tempFactor=tF; c.groupFactor=gF;
 c.ampacity=izBase; c.r=chosen.r; c.x=chosen.x; c.breaker=bk;
 if(!c.icu) c.icu=10; if(!c.isc) c.isc=6;
 c.source='Ref. NTC 2050 Cu THHN/THWN-2 (75°C) AWG '+chosen.awg+' · Tierra AWG '+refGndAwg(bk);
 return {ok:true,awg:chosen.awg,bk,gnd:refGndAwg(bk)};
}

function autoSizeAll(){
 if(!state.circuits.length){alert('Primero agrega circuitos o carga el ejemplo residencial.');return}
 let ok=0,fail=0;
 state.circuits.forEach(c=>{const res=autoSizeCircuit(c);if(res.ok)ok++;else fail++});
 persist();renderAll();
 alert(`Auto-dimensionamiento de prediseño completado: ${ok} circuito(s) calculado(s)`+(fail?`, ${fail} con error/pendiente.`:'.')+'\nNota: Valores de referencia Cu THHN 75°C PVC. Verifica contra RETIE/NTC 2050 vigente y fabricante.');
}

function loadResidentialExample(){
 if(state.circuits.length && !confirm('¿Cargar el proyecto residencial de ejemplo? Esto reemplazará los circuitos actuales.'))return;
 state.project={
  ...blankProject,
  name:'Vivienda Unifamiliar Ejemplo — Montería',
  dept:'Córdoba',city:'Montería',address:'Cra. 14 # 45-20 (Ejemplo)',
  or:'Afinia (confirmar factura)',designer:'Ing. Ejemplo (Reemplazar)',license:'Por registrar',
  accounts:1,capacity:12,type:'residencial',stage:'Prediseño',
  phases:3,vLN:120,vLL:208,freq:60,sequence:'ABC',earthing:'TN-C-S',
  demandFactor:0.75,demandRef:'Ref. prediseño — verificar Art. 220 NTC 2050',
  demandNote:'Factor referencial editable para demostración',
  soilRho:85,rodL:2.4,rodD:0.016,earthFault:1200,earthTime:0.15,earthMeasured:''
 };
 state.circuits=[
  {id:crypto.randomUUID(),name:'Iluminación general',type:'Iluminación',qty:16,w:15,pf:0.95,connection:'AN',length:18,continuous:true,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Tomacorrientes sala / comedor',type:'Tomacorrientes',qty:8,w:180,pf:0.9,connection:'AN',length:22,continuous:false,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Cocina (artefactos pequeños)',type:'Cocina',qty:2,w:1200,pf:0.95,connection:'BN',length:15,continuous:false,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Zona de lavandería',type:'Lavandería',qty:1,w:1500,pf:0.85,connection:'CN',length:20,continuous:false,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Aire acondicionado 18.000 BTU',type:'Aire acondicionado',qty:1,w:1950,pf:0.88,connection:'AB',length:16,continuous:true,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Calentador eléctrico ducha',type:'Electrodoméstico fijo',qty:1,w:3500,pf:1.0,connection:'BC',length:12,continuous:false,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''},
  {id:crypto.randomUUID(),name:'Motobomba trifásica 1.5 HP',type:'Motor / bomba',qty:1,w:1120,pf:0.82,connection:'ABC',length:28,continuous:true,ampacity:'',tempFactor:'',groupFactor:'',breaker:'',icu:'',isc:'',r:'',x:'',vdLimit:3,source:''}
 ];
 state.circuits.forEach(c=>autoSizeCircuit(c));
 persist();projectWrite();renderAll();
}

/* === Catálogo Ilustrativo de Armados BT / MT y Acometidas en Colombia === */
const COLOMBIA_ASSEMBLIES=[
 {or:'Enel Colombia',level:'Acometida BT',tag:'ac',code:'AE201 / AE301 (Ref. Likinormas)',title:'Acometida aérea BT monofásica / trifásica a medidor',desc:'Derivación aérea desde red trenzada secundaria de BT hacia poste/mástil y caja de medidor residencial, con protección termomagnética y SPT.',mats:['Conductor concéntrico o trenzado Cu/Al según calibre de diseño','Conector de perforación (IPC) para derivación en red BT','Aislador tipo carrete / tensor y percha porta-aislador','Tubo conduit galvanizado / capacete de entrada','Caja de medidor homologada por el OR e interruptor totalizador','Varilla de puesta a tierra 2,4 m + conector y conductor desnudo'],rev:'Consultar vigencia en Likinormas',url:'https://likinormas.enelcol.com.co/node/905/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',code:'LA320',title:'Circuito secundario sencillo en conductor trenzado (en línea)',desc:'Estructura de paso en línea para red aérea urbana de baja tensión en conductor trenzado autoportante.',mats:['Poste de concreto de 8 m / 9 m según diseño','Herraje de suspensión / grapa de suspensión para neutro mensajero','Percha o cinta metálica acero inoxidable + hebillas','Aislador de retención / carrete donde aplique derivación','Conductor multiplexado trenzado (según proyecto)'],rev:'Rev. 2 · 17/06/2019 · revalidar',url:'https://likinormas.enelcol.com.co/node/429/pdfla320-circuito-secundario-sencillo-en-conductor-trenzado-construccion-en-line'},
 {or:'Enel Colombia',level:'BT',tag:'bt',code:'LA321 / LA322 (Ref. Likinormas)',title:'Retención / fin de línea BT en conductor trenzado',desc:'Anclaje final o cambio de dirección en redes secundarias trenzadas para absorber tracción mecánica del conductor.',mats:['Poste de concreto con resistencia mecánica según esfuerzo','Grapa de retención tipo cuña para neutro mensajero','Gancho o ojo de retención con cinta inoxidable','Conector bimetálico / capuchón aislante en puntas'],rev:'Consultar vigencia en Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',code:'NC-RA2-304',title:'Estructura MT 13,2 kV homologada (RA2-304)',desc:'Armado aéreo de media tensión 13,2 kV homologado por CENS/EPM para distribución rural o urbana.',mats:['Poste de concreto 12 m (o 14 m según vano y despejes RETIE)','Cruceta metálica o fibra de vidrio según especificación','Aisladores de pin / suspensión 15 kV homologados','Diagonales (pie de amigo), pernos de máquina y arandelas','Amarras preformadas o grapas según conductor','Sistema de puesta a tierra cuando aplique'],rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-304.pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',code:'NC-RA2-402',title:'Estructura MT 13,2 kV homologada (RA2-402)',desc:'Armado de retención/transición homologado en 13,2 kV según norma técnica CENS / EPM.',mats:['Poste de concreto 12 m con carga de rotura adecuada','Doble cruceta metálica / canal U galvanizada','Aisladores poliméricos tipo suspensión 15 kV','Grapas de retención de aluminio / acero galvanizado','Pernos roscados, espigos y tuercas con contratuerca','Bajante de protección / retenida si el esfuerzo lo requiere'],rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-402.pdf'},
 {or:'EPM / CENS',level:'MT 7,62 kV',tag:'mt',code:'NC-RA3-404',title:'Estructura MT 7,62 kV homologada (RA3-404)',desc:'Armado monofásico/bifásico homologado para redes rurales de 7,62 kV.',mats:['Poste de concreto de 10 m o 12 m según vano','Soporte / cruceta galvanizada','Aisladores de suspensión / pin clase 15 kV','Herrajes de fijación y conector de línea viva','Retenida o contrapeso según ángulo'],rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/estructuras-homologadas-7.6kv/NC-RA3-404.pdf'},
 {or:'EPM / CENS',level:'Transformación',tag:'mt',code:'Normas de Construcción EPM',title:'Subestación / montaje de transformador en poste MT/BT',desc:'Portal oficial de normas de construcción para montaje de transformadores, cortacircuitos, DPS y bajantes BT.',mats:['Transformador de distribución (potencia según estudio de demanda)','Cortacircuitos fusible tipo expulsión 15 kV + eslabón fusible','Pararrayos / DPS de media tensión tipo distribución','Soporte / abrazadera para montaje de transformador en poste','Bajantes BT en conductor aislado y caja de protección/medida','Malla o sistema de puesta a tierra (neutro y tanque interconectados)'],rev:'Portal oficial EPM',url:'https://www.epm.com.co/clientesyusuarios/energia/proveedores-y-contratistas/normas-de-construccion/'},
 {or:'Air-e / Afinia',level:'Acometida BT',tag:'ac',code:'Normas Técnicas Región Caribe',title:'Acometidas, medidores y redes BT/MT — Afinia / Air-e',desc:'Referencia de entrada para proyectos en Córdoba, Atlántico, Bolívar, Magdalena, Cesar, La Guajira y Sucre.',mats:['Caja de medidor y tablero conforme a manual vigente del OR','Acometida aérea concéntrica o subterránea en ducto PVC/PEAD','Interruptor automático general y barraje de neutro/tierra','Conector bimetálico de derivación y tubería de bajada','Sistema de puesta a tierra accesible para medición'],rev:'Confirmar con manual vigente del OR',url:'https://www.air-e.com/normativas'},
 {or:'RETIE / General',level:'BT',tag:'bt',code:'Resolución 40284 de 2026',title:'Reglamento Técnico de Instalaciones Eléctricas (RETIE)',desc:'Marco obligatorio de seguridad en Colombia para diseño, construcción, distancias de seguridad, SPT y certificación de instalaciones.',mats:['Documentación y memorias de cálculo firmadas por persona competente','Certificados de conformidad de producto vigentes','Verificación de distancias mínimas de seguridad y espacios de trabajo','Protocolos de prueba de aislamiento y puesta a tierra'],rev:'Diario Oficial · 1-jul-2026',url:'https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-instalaciones-el%C3%A9ctricas-retie/'}
];

function renderCatalog(){
 const grid=document.getElementById('asmCatalog');
 if(!grid)return;
 const fOr=(document.getElementById('catOR')||{}).value||'Todos';
 const fLv=(document.getElementById('catLevel')||{}).value||'Todos';
 const items=COLOMBIA_ASSEMBLIES.filter(a=>(fOr==='Todos'||a.or.includes(fOr))&&(fLv==='Todos'||a.level===fLv));
 if(!items.length){grid.innerHTML='<div class="empty">No hay armados para ese filtro.</div>';return}
 grid.innerHTML=items.map(a=>`<article class="asm-card">
  <div class="asm-top"><span class="asm-badge ${a.tag}">${escapeHTML(a.level)}</span><small style="color:#5c6f82;font-weight:700">${escapeHTML(a.or)}</small></div>
  <h4>${escapeHTML(a.code)} — ${escapeHTML(a.title)}</h4>
  <p>${escapeHTML(a.desc)}</p>
  <b style="font-size:11px;color:#10243a;margin-top:4px">Materiales principales de referencia:</b>
  <ul class="asm-mats">${a.mats.map(m=>`<li>${escapeHTML(m)}</li>`).join('')}</ul>
  <div class="asm-foot"><span>${escapeHTML(a.rev)}</span><a target="_blank" rel="noopener" href="${escapeHTML(a.url)}">Ver documento oficial ↗</a></div>
 </article>`).join('');
}

document.addEventListener('DOMContentLoaded',()=>{
 const dashAct=document.querySelector('#dashboard .head .actions');
 if(dashAct && !document.getElementById('btnLoadEx')){
  const b=document.createElement('button');b.id='btnLoadEx';b.className='btn accent';b.textContent='⚡ Cargar ejemplo residencial';b.onclick=loadResidentialExample;dashAct.prepend(b);
 }
 const condHead=document.querySelector('#conductors .head');
 if(condHead && !document.getElementById('btnAutoSize')){
  const d=document.createElement('div');d.className='actions';
  const b=document.createElement('button');b.id='btnAutoSize';b.className='btn accent';b.textContent='⚡ Auto-dimensionar todo (NTC 2050 Ref.)';b.onclick=autoSizeAll;
  d.append(b);condHead.append(d);
 }
 const asmSec=document.getElementById('assemblies');
 if(asmSec && !document.getElementById('asmCatalog')){
  const wrap=document.createElement('div');wrap.className='panel';wrap.style.marginTop='16px';
  wrap.innerHTML=`<h3>Catálogo de Armados BT / MT y Acometidas (Colombia)</h3>
   <p class="hint">Referencias documentales de operadores de red en Colombia con materiales principales típicos. Verifica siempre la última revisión en el portal oficial del OR antes de construir.</p>
   <div class="cat-filters">
    <select id="catOR" onchange="renderCatalog()"><option value="Todos">Todos los operadores</option><option value="Enel Colombia">Enel Colombia</option><option value="EPM / CENS">EPM / CENS</option><option value="Air-e / Afinia">Air-e / Afinia</option><option value="RETIE">RETIE / General</option></select>
    <select id="catLevel" onchange="renderCatalog()"><option value="Todos">Todos los niveles</option><option value="Acometida BT">Acometida BT</option><option value="BT">Baja tensión (BT)</option><option value="MT 13,2 kV">MT 13,2 kV</option><option value="MT 7,62 kV">MT 7,62 kV</option><option value="Transformación">Transformación</option></select>
   </div>
   <div id="asmCatalog" class="asm-grid"></div>`;
  asmSec.append(wrap);
  renderCatalog();
 }
});


/* === Catálogo Ampliado de Estructuras Aéreas BT/MT y Decodificador (Colombia) === */
COLOMBIA_ASSEMBLIES.push(
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'En línea / 0°–5°',code:'LA320',title:'Circuito secundario sencillo trenzado — En línea (0°–5°)',meaning:'LA = Línea Aérea · 3 = Baja Tensión (BT) · 20 = Configuración sencilla en línea (tangente).',desc:'Paso recto de conductor trenzado autoportante BT con deflexión mínima (0° a 5°).',mats:['Poste concreto 8 m / 9 m','Grapa de suspensión para neutro mensajero','Percha o cinta acero inoxidable + hebillas','Conductor trenzado multiplexado'],rev:'Rev. 2 · 17/06/2019 · revalidar',url:'https://likinormas.enelcol.com.co/node/429/pdfla320-circuito-secundario-sencillo-en-conductor-trenzado-construccion-en-line'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Ángulo 5°–30°',code:'LA32x (Ref. Ángulo suave BT)',title:'Cambio de dirección suave en red trenzada BT (5°–30°)',meaning:'LA = Línea Aérea · 3 = BT · Serie 32x = Configuraciones de red secundaria trenzada según ángulo.',desc:'Aplica cuando la red secundaria BT hace una curva leve entre 5° y 30°. Verificar código exacto en Likinormas según calibre.',mats:['Poste concreto con esfuerzo acorde al tiro','Grapa de suspensión/retención angular','Cinta metálica acero inoxidable + hebillas','Aislador/soporte según ángulo y calibre'],rev:'Consultar código exacto en Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Ángulo 30°–60°',code:'LA32x (Ref. Ángulo medio BT)',title:'Ángulo medio en red trenzada BT (30°–60°)',meaning:'LA = Línea Aérea · 3 = BT · Configuraciones de doble anclaje o retención angular.',desc:'Se usa cuando la línea BT gira entre 30° y 60°; exige retención mecánica en ambos lados del poste.',mats:['Poste concreto de mayor rotura (según vano)','2 grapas de retención tipo cuña para neutro','Gancho / ojo de retención + cinta inoxidable','Conectores y capuchones aislantes'],rev:'Consultar código exacto en Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Ángulo 60°–90°',code:'LA32x (Ref. Ángulo fuerte / 90° BT)',title:'Ángulo fuerte / esquina 90° en red BT trenzada',meaning:'LA = Línea Aérea · 3 = BT · Estructuras de doble retención para deflexión severa (60° a 90°).',desc:'Para esquinas pronunciadas de 60° a 90° en baja tensión. Requiere cálculo mecánico de tiro y eventualmente retenida.',mats:['Poste de concreto de alta carga de rotura','2 grapas de retención tipo cuña','Soporte de doble anclaje / percha','Retenida o viento si el esfuerzo lo exige'],rev:'Consultar código exacto en Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Fin de línea / Retención',code:'LA32x (Ref. Fin de línea BT)',title:'Retención terminal / Fin de línea BT en conductor trenzado',meaning:'LA = Línea Aérea · 3 = BT · Terminal de circuito secundario para absorber el 100 % de la tensión mecánica.',desc:'Se utiliza al final de un circuito secundario BT o en puntos de seccionamiento mecánico.',mats:['Poste de concreto con esfuerzo terminal','Grapa de retención tipo cuña','Gancho / ojo de retención + cinta inoxidable','Capuchones termocontraíbles en extremos libres'],rev:'Consultar código exacto en Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'Enel Colombia',level:'MT 13,2 kV',tag:'mt',angle:'En línea / 0°–5°',code:'LA2xx (Ref. Tangente MT)',title:'Estructuras aéreas MT 11,4 / 13,2 kV — En línea y ángulos',meaning:'LA = Línea Aérea · 2 = Media Tensión (MT 11,4/13,2 kV) · xx = Geometría (alineación, bandera, volada, ángulo, retención).',desc:'Catálogo completo de Enel Colombia para líneas aéreas de media tensión: tangente (0°–5°), ángulos (5°–30°, 30°–60°, 60°–90°), fin de línea y derivaciones.',mats:['Poste concreto 12 m / 14 m','Cruceta metálica o polimérica','Aisladores pin o suspensión 15 kV','Diagonales, pernos, arandelas y SPT'],rev:'Portal oficial Likinormas MT',url:'https://likinormas.enelcol.com.co/normas/lineas-aereas-urbanas-de-distribucion/'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',angle:'Ángulo 0°–5° / En línea',code:'NC-RA2-0xx / 1xx (Serie)',title:'Estructuras RA2 — Alineación y ángulos suaves MT 13,2 kV',meaning:'NC = Norma Construcción · RA = Red Aérea · 2 = 13,2 kV · Primer dígito del sufijo indica función estructural (alineación/ángulo/retención/derivación).',desc:'Serie oficial de EPM/CENS para tramos rectos y deflexiones suaves en 13,2 kV.',mats:['Poste concreto 12 m','Cruceta galvanizada o FRP','Aisladores pin 15 kV + espigos','Amarras preformadas y pernos de máquina'],rev:'Portal oficial CENS / EPM',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-301.pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',angle:'Ángulo 30°–60° / 60°–90°',code:'NC-RA2-304 / NC-RA2-402',title:'Estructuras homologadas MT 13,2 kV — Retención y ángulos',meaning:'NC = Norma Construcción · RA2 = Red Aérea 13,2 kV · 304 / 402 = Código específico de configuración en doble cruceta / retención / ángulo.',desc:'Documentos oficiales de CENS/EPM para estructuras homologadas de 13,2 kV (retención, cambio de dirección y transición).',mats:['Poste concreto 12 m / 14 m','Doble cruceta metálica','Aisladores de suspensión poliméricos 15 kV','Grapas de retención + retenida si aplica'],rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-402.pdf'},
 {or:'EPM / CENS',level:'MT 7,62 kV',tag:'mt',angle:'Fin de línea / Retención',code:'NC-RA3-404',title:'Estructura homologada MT 7,62 kV (RA3-404)',meaning:'NC = Norma Construcción · RA = Red Aérea · 3 = Nivel 7,62 kV · 404 = Configuración de retención / ángulo.',desc:'Aplicable a circuitos rurales monofásicos/bifásicos de 7,62 kV del grupo EPM/CENS.',mats:['Poste concreto 10 m / 12 m','Cruceta/soporte galvanizado','Aisladores suspensión/pin clase 15 kV','Herrajes de retención y conectores'],rev:'Rev. 0 · 2020 · revalidar',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/estructuras-homologadas-7.6kv/NC-RA3-404.pdf'},
 {or:'Air-e / Afinia',level:'BT',tag:'bt',angle:'Todos (0°–90° y Fin de línea)',code:'Normas BT / MT Caribe',title:'Estructuras aéreas y acometidas — Afinia / Air-e',meaning:'Los códigos se clasifican por nivel de tensión, número de fases, configuración (alineación, ángulo suave/medio/fuerte 90°, retención/fin de línea) y tipo de conductor.',desc:'Referencia oficial de entrada para proyectos en la región Caribe (Córdoba, Atlántico, Bolívar, Magdalena, Cesar, La Guajira y Sucre).',mats:['Postes de concreto según vano y ángulo','Crucetas, perchas, aisladores y grapas homologadas','Conductores trenzados BT o desnudos/ecológicos MT','Caja de medidor y SPT conforme a manual vigente'],rev:'Confirmar con manual vigente del OR',url:'https://www.air-e.com/normativas'},
 {or:'ESSA / Grupo EPM',level:'MT 13,2 kV',tag:'mt',angle:'Derivación',code:'Normas Técnicas ESSA / EPM',title:'Derivaciones, crucetas y estructuras aéreas Grupo EPM',meaning:'Comparte la lógica NC-RA (Red Aérea) con sufijo por nivel de tensión y función (tangente, ángulo, fin de línea, derivación, transformación).',desc:'Portal de normas técnicas para consulta de planos constructivos vigentes de redes aéreas y subterráneas.',mats:['Según plano específico de la norma NC-RA','Verificar calibre, herrajes, vano máximo y retenidas','Incluir SPT y distancias mínimas RETIE'],rev:'Portal oficial EPM',url:'https://www.epm.com.co/clientesyusuarios/energia/proveedores-y-contratistas/normas-de-construccion/'}
);

// Normalizar campo angle en los registros iniciales que no lo tenían
COLOMBIA_ASSEMBLIES.forEach(a=>{
 if(!a.angle){
  if(a.level==='Acometida BT') a.angle='Acometida';
  else if(a.level==='Transformación') a.angle='Transformación';
  else a.angle='En línea / 0°–5°';
 }
 if(!a.meaning){
  a.meaning='Consulta el significado exacto de cada dígito en el manual oficial enlazado del operador.';
 }
});

function renderCatalog(){
 const grid=document.getElementById('asmCatalog');
 if(!grid)return;
 const fOr=(document.getElementById('catOR')||{}).value||'Todos';
 const fLv=(document.getElementById('catLevel')||{}).value||'Todos';
 const fAng=(document.getElementById('catAngle')||{}).value||'Todos';
 const q=((document.getElementById('catSearch')||{}).value||'').trim().toLowerCase();
 const items=COLOMBIA_ASSEMBLIES.filter(a=>{
  const okOr=fOr==='Todos'||a.or.includes(fOr);
  const okLv=fLv==='Todos'||a.level===fLv;
  const okAng=fAng==='Todos'||(a.angle||'').toLowerCase().includes(fAng.toLowerCase());
  const okQ=!q||[a.code,a.title,a.desc,a.meaning,a.or,a.level,a.angle].join(' ').toLowerCase().includes(q);
  return okOr&&okLv&&okAng&&okQ;
 });
 if(!items.length){grid.innerHTML='<div class="empty">No hay armados para ese filtro o búsqueda.</div>';return}
 grid.innerHTML=items.map(a=>`<article class="asm-card">
  <div class="asm-top"><div class="asm-meta"><span class="asm-badge ${a.tag}">${escapeHTML(a.level)}</span><span class="asm-angle">${escapeHTML(a.angle||'General')}</span></div><small style="color:#5c6f82;font-weight:700">${escapeHTML(a.or)}</small></div>
  <h4>${escapeHTML(a.code)} — ${escapeHTML(a.title)}</h4>
  <div class="asm-meaning"><b>¿Qué significa el código?</b> ${escapeHTML(a.meaning)}</div>
  <p>${escapeHTML(a.desc)}</p>
  <b style="font-size:11px;color:#10243a;margin-top:2px">Materiales principales:</b>
  <ul class="asm-mats">${a.mats.map(m=>`<li>${escapeHTML(m)}</li>`).join('')}</ul>
  <div class="asm-foot"><span>${escapeHTML(a.rev)}</span><a target="_blank" rel="noopener" href="${escapeHTML(a.url)}">Ver documento oficial ↗</a></div>
 </article>`).join('');
}

document.addEventListener('DOMContentLoaded',()=>{
 const filters=document.querySelector('#assemblies .cat-filters');
 if(filters && !document.getElementById('catAngle')){
  filters.insertAdjacentHTML('beforeend',`
   <select id="catAngle" onchange="renderCatalog()">
    <option value="Todos">Todos los ángulos / funciones</option>
    <option value="En línea">En línea / 0°–5° (Tangente)</option>
    <option value="5°–30°">Curva / Ángulo 5°–30°</option>
    <option value="30°–60°">Curva / Ángulo 30°–60°</option>
    <option value="60°–90°">Curva / Ángulo 60°–90° (Esquina)</option>
    <option value="Fin de línea">Fin de línea / Retención</option>
    <option value="Derivación">Derivación</option>
    <option value="Acometida">Acometida</option>
    <option value="Transformación">Transformación</option>
   </select>
   <input id="catSearch" type="search" placeholder="Buscar código (ej. LA320, RA2, 90°, fin de línea)..." oninput="renderCatalog()">
  `);
 }
 const catalogGrid=document.getElementById('asmCatalog');
 if(catalogGrid && !document.getElementById('nomenGuide')){
  catalogGrid.insertAdjacentHTML('beforebegin',`<div id="nomenGuide" class="nomen-grid">
   <div class="nomen-card"><b>Enel Colombia (Likinormas)</b><span class="nomen-code">LA</span> Línea Aérea · <span class="nomen-code">2xx</span> MT (11,4 / 13,2 kV) · <span class="nomen-code">3xx</span> BT (Baja Tensión) · <span class="nomen-code">AE</span> Acometidas.<br>Los últimos dígitos indican si es en línea, ángulo (5°–30°, 30°–60°, 60°–90°), fin de línea o derivación.</div>
   <div class="nomen-card"><b>EPM / CENS / ESSA (Grupo EPM)</b><span class="nomen-code">NC</span> Norma Construcción · <span class="nomen-code">RA</span> Red Aérea · <span class="nomen-code">1</span> BT · <span class="nomen-code">2</span> 13,2 kV · <span class="nomen-code">3</span> 7,62 kV.<br>El sufijo numérico (ej. <b>-304</b>, <b>-402</b>, <b>-404</b>) define la geometría (alineación, retención, ángulo o transición).</div>
   <div class="nomen-card"><b>Air-e / Afinia (Región Caribe)</b>Se clasifican por nivel de tensión (BT / MT), número de fases, función mecánica (tangente, ángulo suave/medio/fuerte 90°, fin de línea) y tipo de conductor. Verifica siempre la revisión vigente en el portal del OR.</div>
  </div>`);
 }
 renderCatalog();
});


/* === PDFs Directos Verificados Adicionales (CENS / Grupo EPM y Enel Colombia) === */
COLOMBIA_ASSEMBLIES.push(
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Fin de línea / Retención',code:'LA321 (PDF Directo)',title:'Final de circuito secundario sencillo en conductor trenzado',meaning:'LA = Línea Aérea · 3 = BT · 21 = Final de línea / retención terminal en red trenzada.',desc:'Plano y lista oficial de materiales para terminación de circuito secundario trenzado (grapa retención aislada g2, cinta acero inoxidable, tensores h1, caja distribución b4).',mats:['Grapa retención aislada para red trenzada BT (g2)','Cinta acero inoxidable 5/8" x 0,03"','Tensores de acometida (h1)','Caja de distribución aérea BT (b4) y poste 10 m'],rev:'PDF oficial Likinormas',url:'https://likinormas.enelcol.com.co/node/439/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Fin de línea / Retención',code:'LA321-1 (PDF Directo)',title:'Final de circuito secundario trenzado con amarre preformado',meaning:'LA = Línea Aérea · 3 = BT · 21-1 = Alternativa terminal con amarre preformado.',desc:'Versión alternativa para fin de línea BT usando amarre preformado. Incluye referencia a templetes LA411, LA413, LA415 y LA419.',mats:['Amarre preformado y grapa de retención','Abrazadera / perno de ojo tipo 2','Templete según esfuerzo (LA411/413/415/419)','Tensores de acometida según calibre'],rev:'PDF oficial Likinormas',url:'https://likinormas.enelcol.com.co/node/434/pdf'},
 {or:'Enel Colombia',level:'BT',tag:'bt',angle:'Derivación',code:'LA322 (PDF Directo)',title:'Circuito secundario sencillo con derivación en conductor trenzado',meaning:'LA = Línea Aérea · 3 = BT · 22 = Derivación en red secundaria trenzada.',desc:'Estructura para derivar un nuevo ramal de baja tensión desde una red trenzada existente.',mats:['Grapa de retención (g2) y de suspensión (g4)','Abrazadera / perno de ojo tipo 2 (ET-461)','Caja de distribución aérea BT (b4)','Tensores de acometida (h1)'],rev:'PDF oficial Likinormas',url:'https://likinormas.enelcol.com.co/node/429/pdf'},
 {or:'Enel Colombia',level:'Acometida BT',tag:'ac',angle:'Acometida',code:'AE301 (PDF Directo)',title:'Caja para medidor monofásico (troquelada) — Especificaciones',meaning:'AE = Acometidas y Equipos de Medida · 301 = Caja para medidor monofásico.',desc:'Especificación oficial de caja de medidor monofásico troquelada, recubrimiento epóxico, grado IK10 y borna de puesta a tierra.',mats:['Caja lámina SAE 1010 o polimérica IK10','Borna puesta a tierra 100 A (cobre/bronce/latón)','Recubrimiento epóxico RAL 7032 resistente UV'],rev:'PDF oficial Likinormas',url:'https://likinormas.enelcol.com.co/node/905/pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',angle:'Ángulo 30°–60°',code:'NC-RA2-1002 (PDF Directo)',title:'Doble circuito 13,2 kV — Configuración ángulo cruceta 2400 mm',meaning:'NC = Norma Construcción · RA2 = Red Aérea 13,2 kV · 1002 = Doble circuito en ángulo.',desc:'Plano homologado Grupo EPM/CENS para ángulo en doble circuito 13,2 kV con cruceta de 2400 mm y tablas de utilización mecánica.',mats:['Poste concreto según vano y ángulo','Crucetas de 2400 mm y herrajes','Aisladores y grapas según calibre','Vientos según norma RA6-001'],rev:'PDF oficial CENS/EPM · Rev. 0',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-1002.pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',angle:'Fin de línea / Retención',code:'NC-RA2-709 (PDF Directo)',title:'Red compacta 13,2 kV — Estructura terminal cruceta 1500 mm',meaning:'NC = Norma Construcción · RA2 = Red Aérea 13,2 kV · 709 = Red compacta terminal.',desc:'Estructura terminal para red compacta 13,2 kV con cruceta de 1500 mm, SPT (RA6-010) y vientos (RA6-001).',mats:['Cruceta 1500 mm (o PRFV en zona costera)','Grapa preformada según conductor','Sistema de puesta a tierra RA6-010','Viento/retenida RA6-001'],rev:'PDF oficial CENS/EPM · Rev. 0',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-709.pdf'},
 {or:'EPM / CENS',level:'MT 13,2 kV',tag:'mt',angle:'En línea / 0°–5°',code:'NC-RA2-209 (PDF Directo)',title:'Estructura en semibandera 13,2 kV (RA2-209)',meaning:'NC = Norma Construcción · RA2 = Red Aérea 13,2 kV · 209 = Configuración en semibandera.',desc:'Configuración básica en semibandera para líneas de 13,2 kV del Grupo EPM.',mats:['Poste concreto 12 m según vano','Cruceta / soporte en semibandera','Aisladores 15 kV y diagonales','Herrajes y pernos galvanizados'],rev:'PDF oficial CENS/EPM · Rev. 0',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-209.pdf'},
 {or:'EPM / CENS',level:'MT 34,5 kV',tag:'mt',angle:'Fin de línea / Retención',code:'NC-RA1-707 (PDF Directo)',title:'Retención 34,5 kV con cruceta de 2400 mm (RA1-707)',meaning:'NC = Norma Construcción · RA1 = Red Aérea 34,5 kV · 707 = Retención con cruceta 2400 mm.',desc:'Norma de construcción homologada Grupo EPM para retención en 34,5 kV con cruceta de 2400 mm.',mats:['Poste concreto según cálculo mecánico','Cruceta 2400 mm y herrajes','Grapa preformada según conductor','Vientos según RA6-001'],rev:'PDF oficial CENS/EPM · Rev. 0',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-34.5kv/NC-RA1-707.pdf'},
 {or:'EPM / CENS',level:'MT 34,5 kV',tag:'mt',angle:'Fin de línea / Retención',code:'NC-RA1-543 (PDF Directo)',title:'Estructura en Hache terminal 34,5 kV (cruceta 4500 mm)',meaning:'NC = Norma Construcción · RA1 = Red Aérea 34,5 kV · 543 = Estructura en H terminal.',desc:'Estructura doble poste (en Hache) configuración terminal con cruceta de 4500 mm para 34,5 kV.',mats:['2 postes de concreto según esfuerzo','Cruceta de 4500 mm','Aisladores de suspensión clase 35 kV','Vientos y SPT RA6-010'],rev:'PDF oficial CENS/EPM · 2023',url:'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-34.5kv/NC-RA1-543.pdf'}
);
document.addEventListener('DOMContentLoaded',()=>renderCatalog());


/* === Visor de PDF integrado === */
function ensurePdfModal(){
 let m=document.getElementById('pdfModal');
 if(m)return m;
 m=document.createElement('div');m.id='pdfModal';m.className='pdf-modal';
 m.innerHTML=`<div class="pdf-box" role="dialog" aria-modal="true">
  <div class="pdf-head"><b id="pdfTitle">Documento</b><div class="pdf-actions"><a id="pdfDownload" href="#" download>⬇ Descargar</a><a id="pdfExt" href="#" target="_blank" rel="noopener">↗ Abrir aparte</a><button class="close" onclick="closePdf()">Cerrar ✕</button></div></div>
  <iframe id="pdfFrame" class="pdf-frame" title="Visor de norma técnica"></iframe>
 </div>`;
 m.addEventListener('click',e=>{if(e.target===m)closePdf()});
 document.body.appendChild(m);
 return m;
}
function openPdf(title,src,fallbackUrl){
 const m=ensurePdfModal();
 document.getElementById('pdfTitle').textContent=title;
 document.getElementById('pdfFrame').src=src;
 document.getElementById('pdfDownload').href=src;
 document.getElementById('pdfExt').href=fallbackUrl||src;
 m.classList.add('open');
}
function closePdf(){
 const m=document.getElementById('pdfModal');
 if(!m)return;
 m.classList.remove('open');
 document.getElementById('pdfFrame').src='about:blank';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePdf()});


/* === Vincular PDFs integrados localmente en docs/normas/ === */
const LOCAL_PDF_MAP={
 'https://likinormas.enelcol.com.co/node/439/pdf':'docs/normas/Enel_LA321_FinLinea_BT.pdf',
 'https://likinormas.enelcol.com.co/node/434/pdf':'docs/normas/Enel_LA321-1_FinLinea_Preformado_BT.pdf',
 'https://likinormas.enelcol.com.co/node/429/pdf':'docs/normas/Enel_LA322_Derivacion_BT.pdf',
 'https://likinormas.enelcol.com.co/node/905/pdf':'docs/normas/Enel_AE301_CajaMedidor_Monofasico.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-209.pdf':'docs/normas/CENS_NC-RA2-209_13.2kV_Semibandera.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-301.pdf':'docs/normas/CENS_NC-RA2-301_13.2kV.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-304.pdf':'docs/normas/CENS_NC-RA2-304_13.2kV.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-402.pdf':'docs/normas/CENS_NC-RA2-402_13.2kV.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-709.pdf':'docs/normas/CENS_NC-RA2-709_13.2kV_Compacta_Terminal.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-13.2kv/NC-RA2-1002.pdf':'docs/normas/CENS_NC-RA2-1002_13.2kV_DobleCircuito_Angulo.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/estructuras-homologadas-7.6kv/NC-RA3-404.pdf':'docs/normas/CENS_NC-RA3-404_7.62kV.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-34.5kv/NC-RA1-543.pdf':'docs/normas/CENS_NC-RA1-543_34.5kV_Hache_Terminal.pdf',
 'https://www.cens.com.co/Portals/cens/institucional/Especificaciones/Documentos-en-revision/Estructuras-homologadas-34.5kv/NC-RA1-707.pdf':'docs/normas/CENS_NC-RA1-707_34.5kV_Retencion.pdf'
};
COLOMBIA_ASSEMBLIES.forEach(a=>{if(LOCAL_PDF_MAP[a.url])a.localPdf=LOCAL_PDF_MAP[a.url]});

const _origRenderCatalog=renderCatalog;
renderCatalog=function(){
 _origRenderCatalog();
 const cards=document.querySelectorAll('#asmCatalog .asm-card');
 const fOr=(document.getElementById('catOR')||{}).value||'Todos';
 const fLv=(document.getElementById('catLevel')||{}).value||'Todos';
 const fAng=(document.getElementById('catAngle')||{}).value||'Todos';
 const q=((document.getElementById('catSearch')||{}).value||'').trim().toLowerCase();
 const items=COLOMBIA_ASSEMBLIES.filter(a=>{
  const okOr=fOr==='Todos'||a.or.includes(fOr);
  const okLv=fLv==='Todos'||a.level===fLv;
  const okAng=fAng==='Todos'||(a.angle||'').toLowerCase().includes(fAng.toLowerCase());
  const okQ=!q||[a.code,a.title,a.desc,a.meaning,a.or,a.level,a.angle].join(' ').toLowerCase().includes(q);
  return okOr&&okLv&&okAng&&okQ;
 });
 cards.forEach((card,i)=>{
  const a=items[i];if(!a)return;
  const foot=card.querySelector('.asm-foot');if(!foot)return;
  if(a.localPdf){
   const link=foot.querySelector('a');
   if(link){
    link.textContent='📄 Ver PDF aquí';
    link.removeAttribute('target');
    link.href='#';
    link.onclick=e=>{e.preventDefault();openPdf(a.code+' — '+a.title,a.localPdf,a.url)};
   }
  }
 });
};
document.addEventListener('DOMContentLoaded',()=>renderCatalog());


/* === Upgrade Multidisciplinario: Memoria Paso a Paso, Unifilar SVG y Corrección FP === */
function buildMemoHTML(){
 const p=state.project,t=totals();
 if(!state.circuits.length) return '<div class="empty">Agrega circuitos o carga el ejemplo residencial para generar la memoria de cálculo paso a paso.</div>';
 let html=`<div class="memo-card"><b>Resumen General del Sistema</b><div class="memo-formula">P = Σ(qty × W) = ${fmt(t.P,1)} W · S = Σ(P/fp) = ${fmt(t.S,1)} VA · Q = ${fmt(t.Q,1)} var · I_N (fundamental) = ${fmt(t.neutralA,2)} A</div><span>Tensión L-N: ${p.vLN||'—'} V · Tensión L-L: ${p.vLL||'—'} V · Fases: ${p.phases||'—'} · Desbalance: ${fmt(t.unbalance,2)} %</span></div>`;
 state.circuits.forEach((c,i)=>{
  const r=circuitCalc(c),v=conductorCalc(c);
  if(!r.valid){html+=`<div class="memo-card"><b>${i+1}. ${escapeHTML(c.name)}</b><br><span style="color:#b93838">Pendiente: ${escapeHTML(r.error)}</span></div>`;return}
  const fI=c.connection==='ABC'?'I = S / (√3 × V_LL)':'I = S / V';
  const subI=c.connection==='ABC'?`${fmt(r.S,1)} / (1.732 × ${fmt(r.V,1)}) = ${fmt(r.I,2)} A`:`${fmt(r.S,1)} / ${fmt(r.V,1)} = ${fmt(r.I,2)} A`;
  const k=c.connection==='ABC'?'1.732':'2';
  const fVd=v.drop!==undefined?`ΔV% = (${k} × ${fmt(r.I,2)} × ${c.length} × (${c.r}×${r.pf} + ${c.x}×${fmt(Math.sin(r.phi),3)})) / (1000 × ${fmt(r.V,1)}) × 100 = ${fmt(v.drop,2)} %`:'Faltan L, R, X o límite de caída.';
  html+=`<div class="memo-card"><b>${i+1}. ${escapeHTML(c.name)} (${escapeHTML(c.connection)})</b>
   <div class="memo-formula">P = ${c.qty} × ${c.w} W = ${fmt(r.P,1)} W · S = P / fp = ${fmt(r.P,1)} / ${r.pf} = ${fmt(r.S,1)} VA<br>${fI} → ${subI}<br>${fVd}</div>
   <span><b>Iz corregida:</b> ${v.amp!==undefined?fmt(v.amp,1)+' A':'Pendiente'} · <b>Interruptor:</b> ${c.breaker?c.breaker+' A':'—'} · <b>Estado cribado:</b> ${v.status}</span></div>`;
 });
 const rho=n(p.soilRho),L=n(p.rodL),d=n(p.rodD);
 if(rho>0&&L>0&&d>0&&8*L/d>1){
  const R=rho/(2*Math.PI*L)*(Math.log(8*L/d)-1);
  html+=`<div class="memo-card"><b>Sistema de Puesta a Tierra (Electrodo vertical aislado)</b><div class="memo-formula">R ≈ ρ / (2πL) × [ln(8L/d) − 1] = ${rho} / (2π×${L}) × [ln(8×${L}/${d}) − 1] = ${fmt(R,2)} Ω</div><span>Nota: Aproximación preliminar; no reemplaza estudio de resistividad ni tensiones de paso y contacto RETIE.</span></div>`;
 }
 return html;
}

function renderUnifilarSVG(){
 const wrap=document.getElementById('unifilarBox');
 if(!wrap)return;
 const p=state.project,cs=state.circuits;
 if(!cs.length){wrap.innerHTML='<div class="empty">Agrega circuitos para generar el diagrama unifilar dinámico.</div>';return}
 const colW=120,pad=60,W=Math.max(520,pad*2+cs.length*colW),H=290,busY=110;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Diagrama unifilar preliminar">`;
 svg+=`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff" rx="8"/>`;
 svg+=`<text x="${W/2}" y="26" text-anchor="middle" font-family="Segoe UI,Arial" font-size="14" font-weight="700" fill="#10243a">DIAGRAMA UNIFILAR PRELIMINAR — ${escapeHTML(p.name||'PROYECTO AYORK')}</text>`;
 svg+=`<text x="${W/2}" y="44" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#5c6f82">Sistema: ${p.phases||'—'} fase(s) · ${p.vLN||'—'}/${p.vLL||'—'} V · ${p.freq||60} Hz</text>`;
 // Alimentador principal
 svg+=`<line x1="${W/2}" y1="56" x2="${W/2}" y2="${busY}" stroke="#10243a" stroke-width="4"/>`;
 svg+=`<circle cx="${W/2}" cy="76" r="10" fill="#edf4fd" stroke="#1d4e89" stroke-width="2"/><text x="${W/2}" y="80" text-anchor="middle" font-size="9" font-weight="700" fill="#1d4e89">M</text>`;
 // Barraje
 svg+=`<line x1="${pad-10}" y1="${busY}" x2="${W-pad+10}" y2="${busY}" stroke="#e4072f" stroke-width="6" stroke-linecap="round"/>`;
 svg+=`<text x="${pad-10}" y="${busY-10}" font-size="10" font-weight="700" fill="#e4072f">BARRAJE PRINCIPAL</text>`;
 cs.forEach((c,i)=>{
  const x=pad+i*colW+colW/2;
  const r=circuitCalc(c);
  const label=(c.name||'C'+(i+1)).slice(0,15);
  svg+=`<line x1="${x}" y1="${busY}" x2="${x}" y2="${busY+36}" stroke="#10243a" stroke-width="2"/>`;
  svg+=`<rect x="${x-16}" y="${busY+36}" width="32" height="22" rx="4" fill="#fff8e9" stroke="#d99a31" stroke-width="2"/>`;
  svg+=`<text x="${x}" y="${busY+50}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#76501a">${c.breaker?c.breaker+'A':'—'}</text>`;
  svg+=`<line x1="${x}" y1="${busY+58}" x2="${x}" y2="${busY+92}" stroke="#10243a" stroke-width="2"/>`;
  svg+=`<polygon points="${x-7},${busY+92} ${x+7},${busY+92} ${x},${busY+106}" fill="#16845b"/>`;
  svg+=`<text x="${x}" y="${busY+124}" text-anchor="middle" font-size="10" font-weight="700" fill="#10243a">${escapeHTML(label)}</text>`;
  svg+=`<text x="${x}" y="${busY+138}" text-anchor="middle" font-size="9.5" fill="#4a5d70">${escapeHTML(c.connection)} · ${r.valid?fmt(r.I,1)+' A':'—'}</text>`;
  svg+=`<text x="${x}" y="${busY+152}" text-anchor="middle" font-size="9" fill="#6b7f93">${r.valid?fmt(r.P,0)+' W':'Pendiente'}</text>`;
 });
 svg+=`</svg>`;
 wrap.innerHTML=svg;
}

function calcPFC(){
 const P=n((document.getElementById('pfcP')||{}).value);
 const pf1=n((document.getElementById('pfc1')||{}).value);
 const pf2=n((document.getElementById('pfc2')||{}).value);
 const out=document.getElementById('pfcOut');
 if(!out)return;
 if(!(P>0&&pf1>0&&pf1<1&&pf2>pf1&&pf2<=1)){
  out.innerHTML='Ingresa P (kW) > 0, FP actual (0 < FP₁ < 1) y FP objetivo (FP₁ < FP₂ ≤ 1).';
  return;
 }
 const t1=Math.tan(Math.acos(pf1)),t2=Math.tan(Math.acos(pf2));
 const Qc=P*(t1-t2);
 const S1=P/pf1,S2=P/pf2;
 out.innerHTML=`<div class="memo-formula">Qc = P × [tan(arccos(FP₁)) − tan(arccos(FP₂))]<br>Qc = ${fmt(P,2)} × [${fmt(t1,3)} − ${fmt(t2,3)}] = <b>${fmt(Qc,2)} kVAR</b></div><span>Potencia aparente antes: <b>${fmt(S1,2)} kVA</b> → después: <b>${fmt(S2,2)} kVA</b> (reducción de ${fmt(S1-S2,2)} kVA).</span>`;
}

function renderSeniorExtras(){
 const memo=document.getElementById('memoBox');
 if(memo) memo.innerHTML=buildMemoHTML();
 renderUnifilarSVG();
}

const _origRenderAllSenior=renderAll;
renderAll=function(){
 _origRenderAllSenior();
 renderSeniorExtras();
};

document.addEventListener('DOMContentLoaded',()=>{
 const balSec=document.getElementById('balance');
 if(balSec && !document.getElementById('pfcPanel')){
  const p=document.createElement('div');p.id='pfcPanel';p.className='panel';p.style.marginTop='16px';
  p.innerHTML=`<h3>Corrección del Factor de Potencia (Banco de Condensadores)</h3>
   <p class="hint">Cálculo preliminar de potencia reactiva capacitiva requerida (kVAR) para mejorar el factor de potencia.</p>
   <div class="pfc-grid">
    <div><label>Potencia activa P (kW)</label><input id="pfcP" type="number" step="0.1" value="10" oninput="calcPFC()"></div>
    <div><label>FP actual (FP₁)</label><input id="pfc1" type="number" step="0.01" min="0.1" max="0.99" value="0.75" oninput="calcPFC()"></div>
    <div><label>FP objetivo (FP₂)</label><input id="pfc2" type="number" step="0.01" min="0.1" max="1" value="0.95" oninput="calcPFC()"></div>
   </div>
   <div id="pfcOut" class="memo-card" style="margin-top:10px"></div>`;
  balSec.append(p);
  calcPFC();
 }
 const repSec=document.getElementById('reports');
 if(repSec && !document.getElementById('unifilarBox')){
  const u=document.createElement('div');u.className='panel';u.style.marginTop='16px';
  u.innerHTML=`<h3>Diagrama Unifilar Dinámico (Preliminar)</h3><p class="hint">Se genera automáticamente a partir de los circuitos registrados en el cuadro de cargas.</p><div id="unifilarBox" class="unifilar-wrap"></div>`;
  repSec.append(u);
  const m=document.createElement('div');m.className='panel';m.style.marginTop='16px';
  m.innerHTML=`<h3>Memoria de Cálculo Paso a Paso (Fórmula, Sustitución y Resultado)</h3><div id="memoBox"></div>`;
  repSec.append(m);
 }
 renderSeniorExtras();
});


/* === Modo Minimalista (Toggle) y Widgets del Panel Principal === */
function initMotionToggle(){
 const top=document.querySelector('.top');
 if(!top||document.getElementById('motionToggle'))return;
 const saved=localStorage.getItem('ayork-calm')==='1';
 if(saved)document.body.classList.add('calm');
 const btn=document.createElement('button');
 btn.id='motionToggle';btn.className='motion-toggle';
 const sync=()=>{const c=document.body.classList.contains('calm');btn.textContent=c?'○ Animación: Baja':'✦ Animación: Minimalista'};
 btn.onclick=()=>{document.body.classList.toggle('calm');localStorage.setItem('ayork-calm',document.body.classList.contains('calm')?'1':'0');sync()};
 sync();
 top.appendChild(btn);
}

function renderWidgets(){
 const box=document.getElementById('dashboardWidgets');
 if(!box)return;
 const t=totals(),p=state.project;
 const hasLoad=t.valid>0;
 const unb=t.unbalance;
 const unbClass=!hasLoad?'':(unb<=10?'ok':(unb<=20?'warn':'bad'));
 const unbLabel=!hasLoad?'Pendiente':(unb<=10?'Equilibrado':(unb<=20?'Aceptable':'Revisar balance'));
 const rho=n(p.soilRho),L=n(p.rodL),d=n(p.rodD);
 let rEst=null;if(rho>0&&L>0&&d>0&&8*L/d>1)rEst=rho/(2*Math.PI*L)*(Math.log(8*L/d)-1);
 const pdfCount=typeof COLOMBIA_ASSEMBLIES!=='undefined'?COLOMBIA_ASSEMBLIES.filter(a=>a.localPdf).length:13;
 box.innerHTML=`
  <div class="w-card">
   <div class="w-head"><span>Equilibrio de fases</span><i class="w-dot ${unbClass}"></i></div>
   <div class="w-val">${hasLoad?fmt(unb,1)+' %':'—'}</div>
   <div class="w-sub">${unbLabel}${hasLoad?' · Neutro: '+fmt(t.neutralA,1)+' A':''}</div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Puesta a tierra (SPT)</span><i class="w-dot ${rEst!==null||p.earthMeasured!==''?'ok':''}"></i></div>
   <div class="w-val">${p.earthMeasured!==''?fmt(n(p.earthMeasured),1)+' Ω':(rEst!==null?fmt(rEst,1)+' Ω':'—')}</div>
   <div class="w-sub">${p.earthMeasured!==''?'Medición registrada':'Estimación varilla aislada'}</div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Normas integradas</span><i class="w-dot ok"></i></div>
   <div class="w-val">${pdfCount} PDFs</div>
   <div class="w-sub">Enel Colombia y CENS/EPM listos para ver dentro de la app.</div>
   <div class="w-actions" style="grid-template-columns:1fr"><button onclick="go('assemblies')">📄 Abrir biblioteca BT / MT</button></div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Accesos rápidos</span><i class="w-dot ok"></i></div>
   <div class="w-actions">
    <button onclick="addCircuit();go('loads')">＋ Circuito</button>
    <button onclick="autoSizeAll()">⚡ Dimensionar</button>
    <button onclick="go('reports')">▤ Unifilar / Memo</button>
    <button onclick="exportJSON()">⬇ Respaldo JSON</button>
   </div>
  </div>
 `;
}

const _origRenderAllWidgets=renderAll;
renderAll=function(){
 _origRenderAllWidgets();
 renderWidgets();
};

document.addEventListener('DOMContentLoaded',()=>{
 initMotionToggle();
 const dash=document.getElementById('dashboard');
 const cards=dash&&dash.querySelector('.grid.cards');
 if(cards && !document.getElementById('dashboardWidgets')){
  const w=document.createElement('div');
  w.id='dashboardWidgets';
  w.className='widgets-row';
  cards.after(w);
  renderWidgets();
 }
});


/* === Sección de Ajustes + Widgets Avanzados === */
const DEFAULT_SETTINGS={calm:false,vdDefault:3,tempDefault:1,groupDefault:1};
function loadSettings(){
 try{return {...DEFAULT_SETTINGS,...JSON.parse(localStorage.getItem('ayork-settings')||'{}')}}catch(e){return {...DEFAULT_SETTINGS}}
}
function saveSettings(s){
 try{localStorage.setItem('ayork-settings',JSON.stringify(s));localStorage.setItem('ayork-calm',s.calm?'1':'0')}catch(e){}
}
function applySettings(){
 const s=loadSettings();
 document.body.classList.toggle('calm',!!s.calm);
}
function renderSettingsPage(){
 const sec=document.getElementById('settings');
 if(!sec)return;
 const s=loadSettings();
 const chk=document.getElementById('setCalm');if(chk)chk.checked=!s.calm;
 const vd=document.getElementById('setVd');if(vd)vd.value=s.vdDefault;
 const tf=document.getElementById('setTemp');if(tf)tf.value=s.tempDefault;
 const gf=document.getElementById('setGroup');if(gf)gf.value=s.groupDefault;
}

function updateSettingFromUI(){
 const s=loadSettings();
 const chk=document.getElementById('setCalm');
 const vd=document.getElementById('setVd');
 const tf=document.getElementById('setTemp');
 const gf=document.getElementById('setGroup');
 if(chk) s.calm=!chk.checked;
 if(vd && n(vd.value)>0) s.vdDefault=n(vd.value);
 if(tf && n(tf.value)>0) s.tempDefault=n(tf.value);
 if(gf && n(gf.value)>0) s.groupDefault=n(gf.value);
 saveSettings(s);
 applySettings();
}

function clearAllLocalData(){
 if(!confirm('¿Eliminar todos los proyectos y circuitos guardados localmente en este navegador? Se recomienda exportar un respaldo JSON antes.'))return;
 localStorage.removeItem('ayork-v2');
 state={project:{...blankProject},circuits:[],assemblies:initialAssemblies.map(x=>({...x}))};
 persist();projectWrite();renderAll();
 alert('Datos locales restablecidos.');
}

// Sobrescribir renderWidgets con los 3 widgets adicionales de ingeniería
renderWidgets=function(){
 const box=document.getElementById('dashboardWidgets');
 if(!box)return;
 const t=totals(),p=state.project;
 const hasLoad=t.valid>0;
 const unb=t.unbalance;
 const unbClass=!hasLoad?'':(unb<=10?'ok':(unb<=20?'warn':'bad'));
 const unbLabel=!hasLoad?'Pendiente':(unb<=10?'Equilibrado':(unb<=20?'Aceptable':'Revisar balance'));

 const rho=n(p.soilRho),L=n(p.rodL),d=n(p.rodD);
 let rEst=null;if(rho>0&&L>0&&d>0&&8*L/d>1)rEst=rho/(2*Math.PI*L)*(Math.log(8*L/d)-1);

 const pdfCount=typeof COLOMBIA_ASSEMBLIES!=='undefined'?COLOMBIA_ASSEMBLIES.filter(a=>a.localPdf).length:13;

 // Caída de tensión máxima entre todos los circuitos
 let maxVd=null,maxVdLim=3,maxVdName='';
 state.circuits.forEach(c=>{
  const v=conductorCalc(c);
  if(v.drop!==undefined && (maxVd===null || v.drop>maxVd)){
   maxVd=v.drop;maxVdLim=n(c.vdLimit)||3;maxVdName=c.name||'Circuito';
  }
 });
 const vdPct=maxVd!==null?Math.min(100,maxVd/Math.max(1,maxVdLim)*100):0;
 const vdClass=maxVd===null?'':(maxVd<=maxVdLim?'ok':'bad');

 // Capacidad vs Carga instalada (kVA)
 const capKVA=n(p.capacity);
 const loadKVA=t.S/1000;
 const capPct=capKVA>0?Math.min(100,loadKVA/capKVA*100):0;
 const capClass=capKVA<=0?'':(capPct<=80?'ok':(capPct<=100?'warn':'bad'));

 // Progreso de circuitos verificados
 const totalC=state.circuits.length;
 const okC=state.circuits.filter(c=>conductorCalc(c).status==='REVISAR OK*').length;
 const progPct=totalC?Math.round(okC/totalC*100):0;

 box.innerHTML=`
  <div class="w-card">
   <div class="w-head"><span>Equilibrio de fases</span><i class="w-dot ${unbClass}"></i></div>
   <div class="w-val">${hasLoad?fmt(unb,1)+' %':'—'}</div>
   <div class="w-sub">${unbLabel}${hasLoad?' · Neutro: '+fmt(t.neutralA,1)+' A':''}</div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Caída de tensión máx.</span><i class="w-dot ${vdClass}"></i></div>
   <div class="w-val">${maxVd!==null?fmt(maxVd,2)+' %':'—'}</div>
   <div class="w-sub">${maxVd!==null?escapeHTML(maxVdName)+' (límite '+maxVdLim+' %)':'Completa L, R y X en circuitos'}</div>
   ${maxVd!==null?`<div class="w-bar"><i class="${vdClass}" style="width:${vdPct}%"></i></div>`:''}
  </div>
  <div class="w-card">
   <div class="w-head"><span>Uso de capacidad (kVA)</span><i class="w-dot ${capClass}"></i></div>
   <div class="w-val">${capKVA>0?fmt(capPct,0)+' %':'—'}</div>
   <div class="w-sub">${fmt(loadKVA,2)} kVA / ${capKVA>0?fmt(capKVA,1)+' kVA':'Sin definir'}</div>
   ${capKVA>0?`<div class="w-bar"><i class="${capClass}" style="width:${capPct}%"></i></div>`:''}
  </div>
  <div class="w-card">
   <div class="w-head"><span>Avance de verificación</span><i class="w-dot ${totalC&&okC===totalC?'ok':(totalC?'warn':'')}"></i></div>
   <div class="w-val">${totalC?progPct+' %':'—'}</div>
   <div class="w-sub">${okC} de ${totalC} circuitos con cribado favorable*</div>
   <div class="w-bar"><i class="${totalC&&okC===totalC?'ok':'warn'}" style="width:${progPct}%"></i></div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Puesta a tierra (SPT)</span><i class="w-dot ${rEst!==null||p.earthMeasured!==''?'ok':''}"></i></div>
   <div class="w-val">${p.earthMeasured!==''?fmt(n(p.earthMeasured),1)+' Ω':(rEst!==null?fmt(rEst,1)+' Ω':'—')}</div>
   <div class="w-sub">${p.earthMeasured!==''?'Medición registrada':'Estimación varilla aislada'}</div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Normas integradas</span><i class="w-dot ok"></i></div>
   <div class="w-val">${pdfCount} PDFs</div>
   <div class="w-sub">Enel Colombia y CENS/EPM con visor integrado.</div>
   <div class="w-actions" style="grid-template-columns:1fr"><button onclick="go('assemblies')">📄 Abrir biblioteca BT / MT</button></div>
  </div>
  <div class="w-card">
   <div class="w-head"><span>Accesos rápidos</span><i class="w-dot ok"></i></div>
   <div class="w-actions">
    <button onclick="addCircuit();go('loads')">＋ Circuito</button>
    <button onclick="autoSizeAll()">⚡ Dimensionar</button>
    <button onclick="go('reports')">▤ Unifilar / Memo</button>
    <button onclick="go('settings')">⚙ Ajustes</button>
   </div>
  </div>
 `;
};

// Soportar navegación a 'settings'
const _origGoSettings=go;
go=function(id){
 if(id==='settings'){
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='settings'));
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page==='settings'));
  const cr=$('crumb');if(cr)cr.textContent='Ajustes';
  renderSettingsPage();
  window.scrollTo({top:0,behavior:'smooth'});
  return;
 }
 _origGoSettings(id);
};

document.addEventListener('DOMContentLoaded',()=>{
 applySettings();
 // Añadir botón Ajustes en la barra lateral
 const nav=document.getElementById('nav');
 if(nav && !nav.querySelector('button[data-page="settings"]')){
  nav.insertAdjacentHTML('beforeend','<button data-page="settings"><span class="ico">⚙</span>Ajustes</button>');
 }
 // Crear sección Ajustes dentro de .content
 const content=document.querySelector('.content');
 if(content && !document.getElementById('settings')){
  content.insertAdjacentHTML('beforeend',`
   <section class="page" id="settings">
    <div class="head"><div><div class="eyebrow">Preferencias del sistema</div><h1>Ajustes</h1><p>Personaliza las animaciones, parámetros de prediseño y gestión de datos locales de AYORK 2.0.</p></div></div>
    <div class="set-grid">
     <div class="panel">
      <h3>Interfaz y animaciones</h3>
      <div class="set-row">
       <div><b>Activar animaciones minimalistas</b><small>Si lo desactivas, se eliminan transiciones, splash y partículas para máximo rendimiento.</small></div>
       <label class="switch"><input id="setCalm" type="checkbox" checked onchange="updateSettingFromUI()"><span class="slider"></span></label>
      </div>
     </div>
     <div class="panel">
      <h3>Criterios de prediseño por defecto</h3>
      <p class="hint">Valores de referencia editables. No sustituyen el criterio profesional ni la edición vigente de RETIE / NTC 2050.</p>
      <div class="formgrid" style="grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
       <div class="field"><label>Caída máx. por defecto (%)</label><input id="setVd" type="number" step="0.5" min="1" max="10" onchange="updateSettingFromUI()"></div>
       <div class="field"><label>Factor temperatura (fT)</label><input id="setTemp" type="number" step="0.01" min="0.5" max="1.2" onchange="updateSettingFromUI()"></div>
       <div class="field"><label>Factor agrupamiento (fG)</label><input id="setGroup" type="number" step="0.05" min="0.4" max="1" onchange="updateSettingFromUI()"></div>
      </div>
     </div>
    </div>
    <div class="panel" style="margin-top:16px">
     <h3>Gestión de datos locales</h3>
     <p class="hint">Todos tus proyectos se guardan localmente en el navegador (<code>localStorage</code>). Exporta respaldos JSON para moverlos entre equipos.</p>
     <div class="actions" style="margin-top:12px">
      <button class="btn" onclick="exportJSON()">⬇ Exportar respaldo JSON</button>
      <button class="btn" onclick="document.getElementById('importFile').click()">⬆ Importar respaldo JSON</button>
      <button class="btn danger" onclick="clearAllLocalData()">🗑 Restablecer datos locales</button>
     </div>
    </div>
   </section>
  `);
  renderSettingsPage();
 }
 renderWidgets();
});


/* === Módulo Solar FV (Prediseño §2.4) y Llenado de Tubería PVC === */
function calcSolar(){
 const kwhMes=n((document.getElementById('solKwh')||{}).value);
 const hsp=n((document.getElementById('solHsp')||{}).value);
 const pr=n((document.getElementById('solPr')||{}).value);
 const panelW=n((document.getElementById('solPanelW')||{}).value);
 const out=document.getElementById('solOut');
 if(!out)return;
 if(!(kwhMes>0&&hsp>0&&pr>0&&pr<=1&&panelW>0)){
  out.innerHTML='Completa consumo mensual (>0), HSP (>0), PR (0–1) y potencia del panel (>0).';
  return;
 }
 const kwhDia=kwhMes/30;
 const kwp=kwhDia/(hsp*pr);
 const nPanels=Math.ceil((kwp*1000)/panelW);
 const realKwp=nPanels*panelW/1000;
 const genMes=realKwp*hsp*pr*30;
 const invKw=Math.max(1,Math.ceil(realKwp/0.5)*0.5);
 out.innerHTML=`<div class="memo-card">
  <b>Resultado de Prediseño Fotovoltaico</b>
  <div class="memo-formula">E_día = ${fmt(kwhMes,0)} / 30 = ${fmt(kwhDia,2)} kWh/día<br>P_FV = E_día / (HSP × PR) = ${fmt(kwhDia,2)} / (${hsp} × ${pr}) = <b>${fmt(kwp,2)} kWp</b><br>N° Paneles = ⌈(${fmt(kwp,2)} × 1000) / ${panelW}⌉ = <b>${nPanels} paneles de ${panelW} W</b></div>
  <div class="results" style="margin-top:10px">
   <div class="result"><small>Potencia real instalada</small><b>${fmt(realKwp,2)} kWp</b></div>
   <div class="result"><small>Generación mensual est.</small><b>${fmt(genMes,0)} kWh/mes</b></div>
   <div class="result"><small>Inversor sugerido (ref.)</small><b>${fmt(invKw,1)} kW</b></div>
   <div class="result"><small>Cobertura estimada</small><b>${fmt(genMes/kwhMes*100,0)} %</b></div>
  </div>
  <p class="hint" style="margin-top:8px">Nota: Estimación preliminar. Para conexión a red (AGPE/FNCER) verificar requisitos de inversor, protecciones DC/AC, DPS, puesta a tierra y trámite ante el operador de red conforme al RETIE vigente.</p>
 </div>`;
}

// Áreas aproximadas de referencia (mm²) THHN/THWN-2 y áreas internas de PVC Schedule 40
const CONDUIT_PVC={
 '1/2"':196,
 '3/4"':343,
 '1"':556,
 '1 1/4"':962,
 '1 1/2"':1314,
 '2"':2165
};
const WIRE_AREA_MM2={
 '14':6.26,'12':8.58,'10':13.6,'8':23.6,'6':32.7,'4':53.2,'2':74.7,'1/0':119.7,'2/0':143.4,'3/0':172.8,'4/0':208.8
};
function calcConduit(){
 const size=(document.getElementById('cndSize')||{}).value||'3/4"';
 const awg=(document.getElementById('cndAwg')||{}).value||'12';
 const qty=n((document.getElementById('cndQty')||{}).value);
 const out=document.getElementById('cndOut');
 if(!out)return;
 if(!(qty>=1)){out.innerHTML='Ingresa una cantidad válida de conductores (≥ 1).';return}
 const aTube=CONDUIT_PVC[size]||343;
 const aWire=(WIRE_AREA_MM2[awg]||8.58)*qty;
 const pct=aWire/aTube*100;
 const lim=qty===1?53:(qty===2?31:40);
 const ok=pct<=lim;
 out.innerHTML=`<div class="memo-card" style="border-left-color:${ok?'#16845b':'#b93838'}">
  <b>Ocupación estimada: ${fmt(pct,1)} % (máx. ref. ${lim} % para ${qty} conductor${qty>1?'es':''})</b>
  <div class="memo-formula">Área conductores = ${qty} × ${WIRE_AREA_MM2[awg]} mm² = ${fmt(aWire,1)} mm² · Área PVC ${size} = ${aTube} mm²</div>
  <span>${ok?'✅ Dentro del límite de referencia.':'⚠ Excede el límite de referencia: selecciona una tubería de mayor diámetro.'}</span>
 </div>`;
}

// Ampliar go() para incluir 'solar'
const _origGoSolar=go;
go=function(id){
 if(id==='solar'){
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='solar'));
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page==='solar'));
  const cr=$('crumb');if(cr)cr.textContent='Solar FV';
  calcSolar();
  window.scrollTo({top:0,behavior:'smooth'});
  return;
 }
 _origGoSolar(id);
};

document.addEventListener('DOMContentLoaded',()=>{
 const nav=document.getElementById('nav');
 const settingsBtn=nav&&nav.querySelector('button[data-page="settings"]');
 if(nav && !nav.querySelector('button[data-page="solar"]')){
  const btn='<button data-page="solar"><span class="ico">☀</span>Solar FV</button>';
  if(settingsBtn) settingsBtn.insertAdjacentHTML('beforebegin',btn);
  else nav.insertAdjacentHTML('beforeend',btn);
 }
 const content=document.querySelector('.content');
 if(content && !document.getElementById('solar')){
  content.insertAdjacentHTML('beforeend',`
   <section class="page" id="solar">
    <div class="head"><div><div class="eyebrow">Energías renovables</div><h1>Dimensionamiento Solar FV</h1><p>Estimación preliminar de paneles e inversor según consumo mensual y radiación solar local (HSP).</p></div></div>
    <div class="panel">
     <h3>Parámetros del sistema</h3>
     <div class="formgrid">
      <div class="field"><label>Consumo mensual (kWh/mes)</label><input id="solKwh" type="number" min="1" value="350" oninput="calcSolar()"></div>
      <div class="field"><label>Horas Solar Pico — HSP (h/día)</label><input id="solHsp" type="number" step="0.1" min="1" max="8" value="5.0" oninput="calcSolar()"></div>
      <div class="field"><label>Factor de desempeño (PR)</label><input id="solPr" type="number" step="0.01" min="0.5" max="0.95" value="0.80" oninput="calcSolar()"></div>
      <div class="field"><label>Potencia por panel (W)</label><input id="solPanelW" type="number" min="100" value="550" oninput="calcSolar()"></div>
     </div>
     <p class="hint">Referencia HSP Colombia: Costa Caribe ~5.0–5.5 h/día · Valle/Eje Cafetero ~4.5–4.9 h/día · Altiplano/Bogotá ~4.0–4.4 h/día (verificar con atlas solar IDEAM).</p>
    </div>
    <div id="solOut" style="margin-top:16px"></div>
   </section>
  `);
  calcSolar();
 }
 const condSec=document.getElementById('conductors');
 if(condSec && !document.getElementById('conduitPanel')){
  condSec.insertAdjacentHTML('beforeend',`
   <div id="conduitPanel" class="panel" style="margin-top:16px">
    <h3>Cálculo rápido de llenado de tubería PVC (Ref. NTC 2050)</h3>
    <p class="hint">Regla de referencia de ocupación máxima: 53 % (1 conductor), 31 % (2 conductores), 40 % (3 o más conductores). Verificar áreas exactas con ficha del fabricante.</p>
    <div class="formgrid">
     <div class="field"><label>Diámetro tubería PVC</label><select id="cndSize" onchange="calcConduit()"><option value='1/2"'>1/2"</option><option value='3/4"' selected>3/4"</option><option value='1"'>1"</option><option value='1 1/4"'>1 1/4"</option><option value='1 1/2"'>1 1/2"</option><option value='2"'>2"</option></select></div>
     <div class="field"><label>Calibre Cu THHN (AWG)</label><select id="cndAwg" onchange="calcConduit()"><option>14</option><option selected>12</option><option>10</option><option>8</option><option>6</option><option>4</option><option>2</option><option>1/0</option><option>2/0</option><option>3/0</option><option>4/0</option></select></div>
     <div class="field"><label>Cantidad de conductores</label><input id="cndQty" type="number" min="1" value="3" oninput="calcConduit()"></div>
    </div>
    <div id="cndOut" style="margin-top:12px"></div>
   </div>
  `);
  calcConduit();
 }
});

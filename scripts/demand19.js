const Demand19=(()=>{
const kinds={
 general:'Alumbrado y tomas generales',small:'Pequeños artefactos · circuito de 1 500 VA',laundry:'Lavandería · circuito de 1 500 VA',
 fixed:'Artefacto fijo elegible · 220.53',stove:'Cocción doméstica · 220.55',dryer:'Secadora doméstica · 220.54',
 motor:'Motor individual · 430.6(A)',other:'Otra carga al 100 %'
};
const arrangements=['A','B','C','AB','BC','CA','ABC'];
const f=x=>fmt(x,2),text=escapeHTML;
const number=x=>((typeof x==='number'||typeof x==='string')&&String(x).trim()!=='')?Number(x):NaN;
const range=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const generalVA=va=>Math.min(va,3000)+.35*Math.min(117000,Math.max(0,va-3000))+.25*Math.max(0,va-120000);
function dryerFactor(q){
 if(q<=4)return 1;
 if(q<=11)return [.85,.75,.65,.60,.55,.50,.47][q-5];
 if(q<=13)return .47-.01*(q-11);
 // This copy of the second update omits 14–23. Diversity is optional.
 if(q<=23)return 1;
 if(q<=42)return .35-.005*(q-23);
 return .25;
}
const cookingC=q=>q===0?0:q<=5?5000+3000*q:q<=40?1000*(15+q):1000*(25+.75*q);
const quantities=rows=>rows.reduce((sum,r)=>sum+r.qty,0);
const total=(rows,key)=>rows.reduce((sum,r)=>sum+r.qty*r[key],0);
const guess=c=>({
 'Iluminación':'general','Tomacorrientes':'general','Cocina':'small','Lavandería':'laundry',
 'Estufa':'stove','Secadora':'dryer','Motor / bomba':'motor'
}[c.type]||'other');
function decode(p){
 if(!p.demand19)return {boards:[],loads:[],ref:''};
 if(typeof p.demand19!=='string'||p.demand19.length>100000)throw Error('Registro de demanda inválido.');
 const data=JSON.parse(p.demand19);
 const validText=(value,limit)=>typeof value==='string'&&value.length<=limit;
 if(!data||!Array.isArray(data.boards)||!Array.isArray(data.loads)||!validText(data.ref,200)||data.boards.length>12||data.loads.length>450||
  data.boards.some(b=>!b||!validText(b.id,14)||!/^[A-Z0-9-]+$/.test(b.id)||b.id==='GENERAL'||!arrangements.includes(b.lines)||!validText(b.area,18))||
  new Set(data.boards.map(b=>b.id)).size!==data.boards.length||
  data.loads.some(a=>!a||!validText(a.id,80)||!validText(a.board,14)||!Object.hasOwn(kinds,a.kind)||!validText(a.flc,18)||!validText(a.ref,120))||
  new Set(data.loads.map(a=>a.id)).size!==data.loads.length)throw Error('Registro de demanda inválido.');
 return data;
}
function appliance(rows,lines,isDry){
 const eligible=isDry?rows:rows.filter(r=>r.w>1750&&r.w<=27000);
 const full=isDry?0:total(rows.filter(r=>!eligible.includes(r)),'va');
 let qty=quantities(eligible),scale=1,base=total(eligible,'plate'),extra=0,fallback=full;
 const notes=[];
 if(lines==='ABC'&&qty>=2){
  // Annex D5(a): double the largest pair for the table, then convert its VA to three-phase equivalent.
  const pairs=['AB','BC','CA'].map(pair=>quantities(eligible.filter(r=>r.connection===pair)));
  if(pairs.reduce((a,b)=>a+b,0)!==qty||new Set(eligible.map(r=>r.plate)).size!==1){
   const max=Math.max(...eligible.map(r=>r.plate));
   fallback+=1.5*2*qty*max;
   notes.push('Grupo 3F mixto: reserva a placa máxima sin diversidad. Verificar distribución y corriente de fase.');
   return {qty:0,scale:1,base:0,extra:0,fallback,notes};
  }
  qty=2*Math.max(...pairs);scale=1.5;base=qty*eligible[0].plate;
 }
 if(!isDry&&qty){
  const above=eligible.some(r=>r.w>12000);
  if(above&&eligible.some(r=>r.w<=8750)){
   fallback+=base*scale;
   notes.push('Cocción de rangos mixtos: se conserva carga de placa sin diversidad.');
   return {qty:0,scale:1,base:0,extra:0,fallback,notes};
  }
  if(above){
   const avg=total(eligible.map(r=>({...r,equivalent:Math.max(r.w,12000)})),'equivalent')/quantities(eligible);
   extra=Math.max(0,Math.floor((avg-12000)/1000+.5));
  }
 }
 if(isDry&&qty>=14&&qty<=23)notes.push('Secadoras 14–23: se mantiene 100 % porque la copia consultada omite ese intervalo.');
 return {qty,scale,base,extra,fallback,notes};
}
function scope(board,rows,issues=[]){
 if(!rows.length)issues.push('Tablero sin circuitos');
 const subset=(...keys)=>rows.filter(r=>keys.includes(r.kind));
 const s=appliance(subset('stove'),board.lines,false),d=appliance(subset('dryer'),board.lines,true);
 const motors=subset('motor');
 const largest=motors.slice().sort((a,b)=>b.flc-a.flc||b.motorVA-a.motorVA)[0];
 const area=number(board.area),lighting=board.lighting??total(subset('general'),'va');
 const ancillary=subset('small','laundry').reduce((sum,r)=>sum+Math.max(r.va*r.qty,1500),0);
 const fixed=subset('fixed'),fixedCount=quantities(fixed),fixedVA=total(fixed,'va');
 const other=total(subset('other'),'va');
 const moving=total(motors,'motorVA'),big=largest?.motorVA??0;
 const duty=subset(...Object.keys(kinds).filter(k=>k!=='motor')).filter(r=>r.continuous).reduce((sum,r)=>{
  const basis=r.kind==='dryer'?r.plate:r.va;
  return sum+(r.kind==='small'||r.kind==='laundry'?Math.max(r.qty*basis,1500):r.qty*basis)*.25;
 },0);
 const parts=[
  generalVA(Math.max(area*33,lighting)+ancillary),
  fixedVA*(fixedCount>=4?.75:1),
  other,moving+big*.25,
  Math.min(s.base,cookingC(s.qty)*(1+s.extra*.05))*s.scale+s.fallback,
  d.base*dryerFactor(d.qty)*d.scale+d.fallback,duty
 ];
 if(parts.some(x=>!Number.isFinite(x)))issues.push('Carga numérica fuera de alcance');
 return {...board,parts,issues,notes:[...s.notes,...d.notes],count:rows.length,
  inputs:[area,lighting,ancillary,fixedCount,fixedVA,other,moving,big,s.qty,s.base,s.extra,s.scale,s.fallback,d.qty,d.base,d.scale,d.fallback,duty],
  demand:issues.length?null:parts.reduce((a,b)=>a+b,0)};
}
function calculate(p=state.project,cs=state.circuits){
 const data=decode(p),issues=[],diagnostics=[];
 if(!data.boards.length)return {data,scopes:[],scopesReady:false,diagnostics};
 if(!data.ref.trim())issues.push('Falta soporte del alcance residencial y del reparto de áreas.');
 const active=Object.keys(phaseAngles()).join('');
 const supported=String(p.type)==='residencial'||String(p.type)==='multifamiliar';
 if(!supported||!active)issues.push('Requiere suministro residencial válido.');
 if(active==='ABC'&&!range(number(p.vLL)/number(p.vLN),1.68,1.79))issues.push('El método 3F requiere suministro en estrella con neutro.');
 const mapped=new Map(data.loads.map(a=>[a.id,a]));
 const byBoard=new Map(data.boards.map(b=>[b.id,[]]));
 const local=new Map(data.boards.map(b=>[b.id,[]]));
 if(cs.some(c=>!mapped.has(c.id)))issues.push('Hay circuitos nuevos sin clasificar.');
 const rows=[];
 const invalid=(a,id,message)=>{
  diagnostics.push(id+' · '+message);
  local.get(a?.board)?.push(id+' · '+message);
 };
 for(const [i,c] of cs.entries()){
  const id='C-'+docNo(i+1),a=mapped.get(c.id);
  const b=data.boards.find(b=>b.id===a?.board),r=circuitCalc(c);
  if(!b){invalid(a,id,'Selecciona tablero válido');continue}
  if(!r.valid||r.P>1e10||r.S>1e10||+c.qty>100000||!Array.from(c.connection.replace('N','')).every(x=>b.lines.includes(x))){invalid(a,id,'Revisar entradas o conexión del tablero');continue}
  const flc=number(a.flc),w=+c.w,va=r.S/+c.qty;
  if((['motor','dryer','stove'].includes(guess(c))&&a.kind!==guess(c))||(a.kind==='motor'&&(!range(flc,.01,10000)||!a.ref.trim()))){invalid(a,id,'Verifica la categoría especial y, para motor, su FLC y fuente');continue}
  if(['stove','dryer'].includes(a.kind)&&(!a.ref.trim()||!range(w,1,1000000))){invalid(a,id,'Documenta placa y tensión aplicable');continue}
  if(['small','laundry'].includes(a.kind)&&!c.connection.endsWith('N')){invalid(a,id,'Los 1 500 VA se aplican por ramal bifilar de vivienda');continue}
  if(a.kind==='fixed'&&!a.ref.trim()){invalid(a,id,'Identifica la elegibilidad para 220.53');continue}
  const plate=a.kind==='dryer'?Math.max(5000,w,va):w;
  const row={id,key:c.id,board:b.id,kind:a.kind,qty:+c.qty,connection:c.connection,w,va,plate,continuous:c.continuous,ref:a.ref,
   motorVA:a.kind==='motor'?r.V*flc*(c.connection==='ABC'?Math.sqrt(3):1):0,flc:a.kind==='motor'?flc:0};
  rows.push(row);byBoard.get(b.id).push(row);
 }
 const boardIssues=b=>[
  ...issues,...local.get(b.id),...(!range(number(b.area),0,1e6)?['Área servida pendiente']:[]),
  ...(![...b.lines].every(x=>active.includes(x))?['Fases ajenas al suministro']:[])
 ];
 const boards=data.boards.map(b=>scope(b,byBoard.get(b.id),boardIssues(b)));
 const area=data.boards.reduce((sum,b)=>sum+number(b.area),0);
 const lighting=boards.reduce((sum,b)=>sum+Math.max(b.inputs[0]*33,b.inputs[1]),0);
 const all=scope({id:'GENERAL',area,lines:active,lighting},rows,[
  ...new Set([...issues,...boards.flatMap(b=>b.issues),...diagnostics]),
  ...(!(area>0)?['Documenta el área residencial total']:[])
 ]);
 return {data,rows,scopes:[all,...boards],scopesReady:all.demand!==null,diagnostics};
}
function layout(data){
 const cfg=$('d19config');
 if(!cfg)return;
 cfg.querySelector('textarea').value=data.boards.map(b=>[b.id,b.lines,b.area].join(';')).join('\n');
 $('d19support').value=data.ref;
 const map=new Map(data.loads.map(a=>[a.id,a]));
 $('d19rows').innerHTML=state.circuits.map((c,i)=>{
  const a=map.get(c.id),selected=a?.kind||guess(c);
  return '<tr><td>C-'+docNo(i+1)+' · '+text(c.name)+'</td><td><input aria-label="Tablero circuito '+(i+1)+'" data-d19="board" size="10" maxlength="14" value="'+text(a?.board||'')+'"></td>'+
   '<td><select aria-label="Categoría circuito '+(i+1)+'" data-d19="kind">'+Object.entries(kinds).map(([k,v])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+text(v)+'</option>').join('')+'</select></td>'+
   '<td><input aria-label="FLC circuito '+(i+1)+'" data-d19="flc" type="number" min="0" step="any" value="'+text(a?.flc||'')+'"></td>'+
   '<td><input aria-label="Soporte circuito '+(i+1)+'" data-d19="ref" maxlength="120" value="'+text(a?.ref||'')+'"></td></tr>';
 }).join('');
 cfg.dataset.circuits=state.circuits.map(c=>c.id+'='+c.name).join('|');
 cfg.dataset.saved=state.project.demand19||'';
}
function save(){
 const cfg=$('d19config');
 const boards=$('d19boards').value.trim().split(/\r?\n/).filter(x=>x.trim()).map(line=>{
  const fields=line.split(';').map(v=>v.trim());
  if(fields.length!==3)throw Error('Escribe una fila por tablero con código, fases y área.');
  return {id:fields[0].toUpperCase(),lines:fields[1].toUpperCase(),area:fields[2].replace(',','.')};
 });
 const loads=[...$('d19rows').rows].map((tr,i)=>{
  const out={id:state.circuits[i].id};
  tr.querySelectorAll('[data-d19]').forEach(el=>out[el.dataset.d19]=el.value.trim().slice(0,el.dataset.d19==='flc'?18:120));
  out.board=out.board.toUpperCase();return out;
 });
 const p=state.project,serialized=JSON.stringify({boards,loads,ref:$('d19support').value.trim()});
 decode({demand19:serialized});p.demand19=serialized;cfg.dataset.saved=serialized;persist();renderAll();
}
function render(){
 const cfg=$('d19config');
 if(!cfg)return;
 if(cfg.dataset.circuits!==state.circuits.map(c=>c.id+'='+c.name).join('|')||cfg.dataset.saved!==(state.project.demand19||''))layout(decode(state.project));
 const a=calculate();
 $('d19status').innerHTML=a.scopes.length?'<div class="tablewrap"><table><thead><tr><th>Alcance</th><th>Circuitos</th><th>Demanda (VA)</th><th>Estado</th></tr></thead><tbody>'+
  a.scopes.map(s=>'<tr><td>'+text(s.id)+'</td><td>'+s.count+'</td><td>'+(s.demand===null?'—':f(s.demand))+'</td><td>'+text(s.issues[0]||s.notes.join(' ')||'Revisión profesional')+'</td></tr>').join('')+
  '</tbody></table></div>':'<p class="hint">Guarda los tableros y asigna cada circuito para calcular la demanda.</p>';
}
function annex(title){
 const a=calculate();
 return a.scopes.map(s=>title('Demanda residencial / '+s.id,'Alimentadores y acometida')+
  '<div class="fmuted">NTC 2050 segunda actualización · Método estándar · RETIE 40284/2026 Libro 3</div>'+
  '<div class="fnotes">'+['Alumbrado y artefactos de uso general','Artefactos fijos','Otras cargas','Motores al 100 % + 25 % del mayor','Cocción doméstica','Secadoras','Incremento por otras cargas continuas'].map((name,i)=>'<div><b>'+text(name)+'</b> · '+(Number.isFinite(s.parts[i])?f(s.parts[i])+' VA':'Pendiente')+'</div>').join('')+'</div>'+
  '<div class="fband">Demanda '+(s.demand===null?'pendiente':f(s.demand)+' VA')+' · '+text(s.lines)+' · '+s.count+' circuitos</div>'+
  '<div class="fnotes"><div>'+text(docShort(a.data.ref,170))+'</div><div>'+text(docShort([...s.issues,...s.notes].join(' · '),310))+'</div></div>'+
  '<div class="fmuted">El total general se recalcula desde circuitos únicos. Los VA de motores utilizan la FLC documentada. Verificar corrientes de fase, neutro, tensión, caída y protecciones para el diseño definitivo.</div>');
}
function diagram(){
 const a=calculate();
 if(!a.scopes.length)return '';
 const s=a.scopes[0],summary=s.demand===null?'Demanda general pendiente':'Demanda general '+f(s.demand)+' VA';
 const title=(x,y,v,style='')=>'<text x="'+x+'" y="'+y+'" '+style+'>'+text(v)+'</text>';
 const line=(x,y,a,b)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="#137f75" stroke-width="2" fill="none"/>';
 const h=125+42*(a.scopes.length-1),map=new Map(a.data.loads.map(x=>[x.id,x.board]));
 let svg='<svg class="diagram diagram-demand19" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 '+h+'" role="img" aria-label="Unifilar de tableros" font-family="Arial, sans-serif" fill="#14334b"><rect width="700" height="'+h+'" fill="white"/>';
 svg+=title(12,21,'SUMINISTRO Y TABLEROS','font-size="13" font-weight="bold"')+title(688,21,issueCode18(),'text-anchor="end" font-size="13"');
 svg+=title(12,47,summary,'font-size="15" font-weight="bold"')+line(33,60,33,h-39);
 for(const [i,b] of a.scopes.slice(1).entries()){
  const y=85+i*42,ids=state.circuits.flatMap((c,j)=>map.get(c.id)===b.id?['C-'+docNo(j+1)]:[]);
  svg+=line(33,y-5,97,y-5)+line(59,y-5,73,y-15)+'<circle cx="33" cy="'+(y-5)+'" r="4" fill="#137f75"/>'+
   title(105,y,b.id+' · '+b.lines,'font-size="14" font-weight="bold"')+
   title(282,y,b.demand===null?'Pendiente':f(b.demand)+' VA','font-size="14"')+
   title(448,y,(ids.length<=4?ids.join(' · '):ids.slice(0,3).join(' · ')+' · +'+(ids.length-3))||'Sin circuitos','font-size="12"');
 }
 return svg+title(12,h-9,'Esquema funcional · confirmar protecciones, conductores y tensión por tablero','font-size="12"')+'</svg>';
}
function workbook(fc){
 const a=calculate();
 if(!a.scopes.length)return {};
 const names=['Alcance','Fases','Área m²','VA generales conectados','VA pequeños artefactos/lav.','Fijos · cantidad','Fijos VA','Otros VA','Motores · suma VA','Motor mayor VA','Cocción · cantidad de tabla','Cocción · base VA','Incrementos de 5 %','Cocción · conversión 3F','Cocción · VA sin diversidad','Secadoras · cantidad de tabla','Secadoras · base VA','Secadoras · conversión 3F','Secadoras · VA sin diversidad','Incremento VA de cargas continuas','General VA','Fijos VA demanda','Motores VA demanda','Cocción VA demanda','Secadoras VA demanda','Demanda VA','Emitida VA','Cotejo','Estado / observaciones'];
 const sheet=[names],register=[['Circuito','Tablero','Categoría','Cantidad','Conexión','W unitarios','VA unitarios','VA de placa aplicables','FLC de motor A','VA unitarios de motor','Fuente']];
 for(const row of a.rows)register.push([row.id,row.board,kinds[row.kind],row.qty,row.connection,row.w,row.va,row.plate,row.flc||'',row.motorVA||'',row.ref]);
 a.scopes.forEach((s,i)=>{
  const j=i+2;
  const expr=[
   'MIN(MAX(C#*33,D#)+E#,3000)+0.35*MIN(117000,MAX(0,MAX(C#*33,D#)+E#-3000))+0.25*MAX(0,MAX(C#*33,D#)+E#-120000)',
   'G#*IF(F#>=4,0.75,1)',
   'I#+0.25*J#',
   'MIN(L#,IF(K#=0,0,IF(K#<=5,5000+3000*K#,IF(K#<=40,1000*(15+K#),1000*(25+0.75*K#))))*(1+0.05*M#))*N#+O#',
   'Q#*IF(P#<=4,1,IF(P#<=11,CHOOSE(P#-4,0.85,0.75,0.65,0.60,0.55,0.50,0.47),IF(P#<=13,0.47-0.01*(P#-11),IF(P#<=23,1,IF(P#<=42,0.35-0.005*(P#-23),0.25)))))*R#+S#'
  ];
  const results=[s.parts[0],s.parts[1],s.parts[3],s.parts[4],s.parts[5]];
  sheet.push([s.id,s.lines,...s.inputs.map(x=>Number.isFinite(x)?x:''),
   ...expr.map((x,k)=>fc(x.replaceAll('#',j),Number.isFinite(results[k])?results[k]:'')),
   fc(s.demand===null?'""':('SUM(U#:Y#)+H#+T#').replaceAll('#',j),s.demand??''),s.demand??'',
   fc(s.demand===null?'"PENDIENTE"':('IF(ABS(Z#-AA#)<=MAX(1,ABS(AA#))*1E-8,"COINCIDE","DIFIERE")').replaceAll('#',j),s.demand===null?'PENDIENTE':'COINCIDE'),
   [...s.issues,...s.notes].join(' · ')||'Revisión profesional']);
 });
 return {Demanda:sheet,'Registro demanda':register};
}
return {decode,render,save,calculate,annex,diagram,workbook,scope,dryerFactor,cookingC,generalVA};
})();

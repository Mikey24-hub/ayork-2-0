const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const style='<style>#opJump{margin-top:12px}.side,.top,#ayorkProgressBar,#splash,#stNew,#stReport,#stLoad,#stDetach,#stExport,#stExit,#stHistory,#stVersions,#stCommands,#stTargetLabel,#stNoteLabel,#stRemote .actions:has(#stKey),#studio .panel:has(#stSearch),#trAuto,#studio label:has(#trAuto),#saveWarning,#stPreview,#stResponse,#stRole~button,[data-series]{display:none!important}.app{display:block!important}.main{max-width:1380px;margin:auto}#studio .head h1{font-size:26px}</style>';
const init=" window.addEventListener('load',()=>{\n  loadResidentialExample();\n  state.circuits=state.circuits.slice(0,3);\n  const d=data(),part={id:id(),kind:'Interruptor',maker:'Laboratorio',ref:'Ensayo',rev:'A',source:'https://example.org/ensayo',issued:'2024-01-01',checked:'2025-01-01',spec:'Corriente nominal',value:'20',unit:'A',license:'Ilustrativo',notes:'',model:'',cad:''};\n  d.parts=[part];\n  d.assets=state.circuits.map((c,i)=>({id:id(),part:part.id,circuit:c.id,tag:'QF-0'+(i+1)}));\n  state.project.name='Tablero de demostración';\n  go('studio',{instant:true});\n  const model=snapshot(),sensors=d.assets.map((a,i)=>({id:'TEMP_0'+(i+1),asset:'a_'+a.id,metric:'Temperatura',unit:'°C',origin:'Simulado',seconds:60,source:'Ensayo ficticio',calibration:'2025-01-01',limits:{min:18,max:25},recent:[]}));\n  room={me:{team:'AYORK',user:'Ensayo',role:'lector'},orders:[],copies:[],units:['°C'],sensors,versions:[{v:1,model,comments:[],author:'Ensayo',status:'Simulación',date:'',note:''}]};\n  function restart(){\n   const now=Date.now()-1000;\n   sensors.forEach((s,i)=>s.recent=Array.from({length:16},(_,j)=>({at:new Date(now-60000*j).toISOString(),value:i===0?24.5-j*.2:i===1?26+.3*Math.sin(j):23+.2*Math.cos(j),quality:i===2&&j===0?'Dudosa':'Buena'})));\n   review();\n  }\n  $('stRefresh').onclick=restart;restart();\n  $('stRefresh').textContent='Reiniciar ensayo';\n  $('trReload').onclick=restart;\n  $('stRole').textContent='Simulación sin conexión';\n  $('stRemote').firstElementChild.textContent='Selecciona un interruptor en el modelo. Reinicia el ensayo para generar una nueva serie con la hora actual.';\n  $('stName').textContent='QF-01 · Tendencia ascendente　 /　 QF-02 · Fuera de límites　 /　 QF-03 · Calidad dudosa';\n  $('stPick').onchange=()=>{selected=$('stPick').value;inspect();if(selected.startsWith('a_')){$('opAsset').value=selected;assetChange()}};\n  window.scrollTo(0,0);\n });";
function buildDemo(source){
 let html=source.replace(/\r\n/g,'\n');
 function replace(mark,text,label){
  const updated=html.replace(mark,()=>text);
  if(updated===html)throw Error('Revisar plantilla de la demostración: '+label);
  html=updated;
 }
 replace('</head>',style+'</head>','estilos');
 replace('Modelo de instalación</h1>','Gemelo eléctrico · Simulación</h1>','título');
 replace(/localReview=!!document.querySelector\('meta\[name="ayork-review"\]'\)/,'localReview=true','modo local');
 replace(/const n=\+\+seq,session=room,sensor=active.id,target=active.asset;[^]*?(?=\n  \}\n  function choose\(\))/,
  "fetched=true;series=active.recent;draw();hint();$('trStatus').textContent='Simulación en memoria · '+active.id;return;",'histórico simulado');
 replace(/function postReview\(body\)\{[^]*?(?=\n \}\n async function exportHistory)/,
  "function postReview(){throw Error('Demostración sin conexión.');",'transporte sin red');
 replace("$('opJump').onclick=()=>{go('account',{noScroll:true});",
  "$('opJump').onclick=()=>{",'navegación interna de la demostración');
 replace('return {render,openCircuit,remove,append,validate,localReview,',
  init.replace("  loadResidentialExample();","  $('studio').append($('teamAccount26'));\n  loadResidentialExample();")+
   '\n return {render,openCircuit,remove,append,validate,localReview,','arranque de la simulación');
 replace('<script>','<script>\nconst demoStorage={getItem(){return null},setItem(){}};\n','almacenamiento en memoria');
 return html.replaceAll('localStorage.','demoStorage.');
}
module.exports=buildDemo;
if(require.main===module){
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 fs.writeFileSync(path.join(root,'Demo-Gemelo.html'),buildDemo(html));
}

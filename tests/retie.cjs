'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
 const p=await b.newPage({viewport:{width:1270,height:910}});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await p.evaluate(()=>$('splash')?.click());await p.waitForTimeout(700);
 const cases=await p.evaluate(()=>{
 const checks=[],ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
 loadResidentialExample();
 const a=state.project,route={retService:'3',retFeeder:'2',retBasis:'Anexo'};
 ok(!routeCheck(route,3).high&&routeCheck(route,3).ready,'3 y 5 límites inclusivos');
 ok(routeCheck({...route,retService:'3.0001'},1).high,'acometida superior');
 ok(routeCheck(route,3.0001).high,'suma superior');
 ok(!routeCheck({...route,retFeeder:''},3).ready&&!routeCheck({...route,retService:'-1'},3).ready,'ausentes y negativos');
 ok(!routeCheck({...route,retBasis:''},3).ready,'sin sustento');
 const neutral={phases:3,retNL:'Sí',retI:100,retIz:172.99,retNRule:'IEEE 519'};
 ok(neutralStudy(neutral).high&&neutralStudy(neutral).required===173,'neutro 173 %');
 ok(!neutralStudy({...neutral,retIz:173}).high,'umbral neutro');
 ok(!neutralStudy({...neutral,retNRule:'IEC 60364-5-52'}).required,'IEC externo');
 const pv={modules:10,voc:50,beta:-0.3,tmin:-5,max:545,panels:21};
 const y=pvString(pv);ok(Math.abs(y.voltage-545)<1e-8&&y.rem===1&&y.high,'Voc frío');
 ok(!pvString({...pv,beta:0})&&!pvString({...pv,modules:22}),'rechazo FV');
 Object.assign(a,route,{retMain:60,retBus:80,retBreak:10,iccMax:12,start:'2025-12-31',retGen:10});
 projectWrite();ok(retieReview().over&&$('scopeResult').textContent.includes('FNCER'),'capacidad de corte y FNCER');
 ok($('retNorm').textContent.includes('anterior a 2026'),'transición');
 $('pStart').value='2026-01-01';$('retBreak').value='15';$('retExcept').value='q · Ensayo <sin área clasificada>';projectRead();
 ok($('retNorm').textContent.includes('No procede')&&!retieReview().over,'inicio 2026');
 ok($('reportStatus').textContent.includes('Ensayo <sin área clasificada>')&&!$('reportStatus').querySelector('sin'),'exclusiones en memoria');
 ok(Math.abs(calcDemandBreakdown().totalDem-totals().S*.75)<1e-6,'demanda sustentada');
 a.demandRef='';ok(totals().demandVA===null&&calcDemandBreakdown().totalDem===totals().S,'sin diversidad inventada');
 const c=state.circuits[0];a.retFeeder=4.99;ok(!conductorCalc(c).vdOk,'presupuesto de ramal');
 a.retFeeder=1.25;
 Object.assign(a,{docCode:'EL-024',docRev:'03',docClient:'Ensayo ilustrativo',retExcept:'q · Caso simulado sin áreas clasificadas. Verificar el uso en sitio.',retAct:'Banco de prueba',retBoard:'Tablero de ejemplo',retChange:'R03 · Prueba de cálculo',retRisk:'Análisis pendiente de desarrollo',retAssume:'Cargas ficticias. Revisar placa y factores de demanda.',retNL:'Sí',retI:'30',retIz:'50',retNRule:'IEEE 519'});
 projectWrite();
 for(const [k,v] of Object.entries({solKwh:1200,solHsp:4,solPr:.8,solPanelW:500,solVmp:40,solVoc:50,pvNs:10,pvBeta:-.3,pvTemp:-5,pvMax:545}))$(k).value=v;
 calcSolar();ok($('pvReview').textContent.includes('545'),'FV visible');
 recordSolarCase();ok(pvNote(a).includes('Revisar límite')&&$('reportStatus').textContent.includes('Caso FV registrado'),'memoria FV');
 const copy=readProject(JSON.parse(JSON.stringify(state)));
 ok(copy.project.retSolar===a.retSolar&&copy.project.retFeeder===1.25,'JSON');
 renderUnifilarSVG();ok($('unifilarBox').textContent.includes('N blanco')&&$('unifilarBox').textContent.includes('C-01'),'unifilar interactivo');
 ok($('reportStatus').querySelector('.diagram').textContent.includes('R03')&&$('reportStatus').querySelector('.diagram').textContent.includes('60 A'),'plano');
 go('reports',{instant:true});return checks;
 });
 console.log(cases.length,cases);
 await p.emulateMedia({media:'print'});
 const sizes=await p.locator('.folio').evaluateAll(nodes=>nodes.map(el=>[el.scrollHeight,el.scrollWidth]));console.log(sizes);
 assert(sizes.every(([h,w])=>h<1027&&w<=704));
 await p.pdf({path:'retie.pdf',preferCSSPageSize:true});
 const fs=require('node:fs');fs.writeFileSync('retie.svg',await p.locator('.diagram').first().evaluate(e=>e.outerHTML));
 for(const [fn,str] of [['exportUnifilarDXF','RETIE 40284'],['exportExcelAYORK','Título 26']]){
  const ev=p.waitForEvent('download',{timeout:6000});await p.evaluate(f=>window[f](),fn);
  assert(fs.readFileSync(await (await ev).path(),'utf8').includes(str));
 }
 await p.emulateMedia({media:'screen'});await p.setViewportSize({width:390,height:840});
 for(const name of ['project','norms','conductors','protections','solar']){
  await p.evaluate(k=>go(k,{instant:true}),name);await p.waitForTimeout(120);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=390),name);
 }
 assert.deepEqual(errors,[]);console.log('PASS PDF, SVG, DXF, XLS y móvil');
 }finally{await b.close()}
})()
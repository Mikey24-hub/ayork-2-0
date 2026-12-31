const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:639,height:544}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('dialog',d=>d.accept());
 await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await p.evaluate(()=>$('splash')?.click());await p.waitForTimeout(600);
 async function status(label,score){
  const result=await p.evaluate(()=>[$('projectStatus').textContent,$('ayorkProgressFill').style.width,$('progressTasks').children.length]);
  console.log(result);assert.equal(result[0],label);if(score!==undefined)assert.equal(result[1],score+'%');
 }
 await status('Sin iniciar',0);
 assert.equal(await p.locator('#progressTasks button').count(),14);
 await p.click('#ayorkProgressBar summary',{timeout:4500});
 await p.click('[data-field=pName]',{timeout:4500});
 assert.equal(await p.evaluate(()=>document.activeElement.id),'pName');
 await p.fill('#pName','Edificio');await p.press('#pName','Tab');
 await status('En elaboración',5);
 await p.evaluate(()=>{loadResidentialExample();go('dashboard',{instant:true})});
 await status('Prediseño');
 await p.evaluate(()=>{state.circuits[1].length='';persist()});
 assert.equal(await p.locator('[data-dest=loads]').count(),1);
 await p.evaluate(()=>{
  state.circuits=state.circuits.slice(0,1);
  Object.assign(state.project,{license:'PRUEBA-42',designer:'Profesional ficticio',billConfirmed:true,docCode:'P01',docRev:'01',stage:'Aprobado',retService:1,retFeeder:1,retBasis:'Ensayo'});
  Ground.checks.forEach((_,i)=>state.project['gCheck'+i]=true);
  Object.assign(state.circuits[0],{ampacity:30,breaker:20,icu:10,isc:5,scVerified:true,r:1,x:0.1,vdLimit:5});
  renderAll();
 });
 await status('Prediseño',100);
 await p.evaluate(()=>{state.circuits[0].icu=2;persist()});
 await status('Requiere correcciones',90);
 await p.evaluate(()=>{$('ayorkProgressBar').open=true;window.scrollTo(0,0)});
 await p.waitForTimeout(500);
 await p.screenshot({path:'avance.png'});
 await p.setViewportSize({width:360,height:725});
 assert(await p.evaluate(()=>$('ayorkProgressBar').scrollWidth<=$('ayorkProgressBar').clientWidth));
 await p.evaluate(()=>newProject());await status('Sin iniciar',0);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const original=fs.readFileSync(path.resolve(__dirname,'../ejemplos/ejemplo-r17.json'),'utf8');
  const snapshot=await page.evaluate(input=>{
   $('splash')?.click();state=readProject(JSON.parse(input));projectWrite();projectRead();renderAll();
   go('reports',{instant:true});renderReport();
   return {issue:issueCode18(),totals:totals(),rows:state.circuits.map((c,i)=>{
    const r=circuitCalc(c),v=conductorCalc(c);
    return {id:'C-'+docNo(i+1),connection:c.connection,breaker:+c.breaker,name:c.name,
     pw:r.P,va:r.S,amp:r.I,drop:v.drop,printed:[fmt(r.P,2)+' W',fmt(r.S,2)+' VA',fmt(r.I,2)+' A',fmt(v.drop,2)+' %'],
     diagram:[fmt(r.P,1)+' W',fmt(r.S,1)+' VA',fmt(r.I,2)+' A','ΔV '+fmt(v.drop,2)+' %']};
   })};
  },original);
  const xlsx=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const exportFile=await xlsx;
  assert.equal(exportFile.suggestedFilename(),'AYORK-'+snapshot.issue+'.xlsx');
  await exportFile.saveAs('cotejo.xlsx');
  const diagrams=await page.locator('#reportStatus .diagram').evaluateAll(nodes=>nodes.map(node=>[node.outerHTML,[...node.querySelectorAll('g')].map(g=>g.textContent)]));
  const rowTexts=await page.locator('#reportStatus .fcalc').allTextContents();
  assert.equal(rowTexts.length,snapshot.rows.length);
  snapshot.rows.forEach((row,i)=>{
   const graphic=diagrams[Math.floor(i/7)][1][i%7];
   for(const value of [row.id,row.connection,...row.diagram])assert(graphic.includes(value),[row.id,value,graphic].join(' '));
   for(const value of [row.id,row.connection,...row.printed])assert(rowTexts[i].includes(value),[row.id,value,rowTexts[i]].join(' '));
  });
  diagrams.forEach(([svg],i)=>{
   assert(svg.includes(snapshot.issue));fs.writeFileSync('unifilar-'+(i+1)+'.svg',svg);
  });
  assert((await page.locator('#reportStatus .folio .fhead').allTextContents()).every(x=>x.includes(snapshot.issue)));
  await page.emulateMedia({media:'print'});
  assert(await page.locator('.folio').evaluateAll(nodes=>nodes.every(x=>x.scrollHeight<1027&&x.scrollWidth<=704)));
  await page.pdf({path:'memoria.pdf',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  const svgEvent=page.waitForEvent('download');
  await page.evaluate(()=>downloadPlan());
  const svgFile=await svgEvent;
  assert(svgFile.suggestedFilename().includes(snapshot.issue));
  assert.equal(fs.readFileSync(await svgFile.path(),'utf8'),diagrams[0][0]);
  const changed=await page.evaluate(()=>{state.circuits[0].w=+state.circuits[0].w+1;return issueCode18()});
  assert.notEqual(changed,snapshot.issue);
  assert.deepEqual(errors,[]);
  fs.writeFileSync('cotejo.json',JSON.stringify(snapshot,null,2));
  console.log('PASS Excel, memoria y SVG · '+snapshot.issue+' · '+snapshot.rows.length+' circuitos');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});


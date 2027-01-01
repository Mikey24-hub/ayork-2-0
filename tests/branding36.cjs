'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto(pathToFileURL(path.join(root,'index.html')).href+'#dashboard');
  await page.evaluate(()=>$('splash')?.click());
  await page.getByRole('button',{name:'Cargar ejemplo integral',exact:true}).click();
  const issue=await page.evaluate(()=>{projectRead({save:false});return issueCode18()});
  const logo=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=250;canvas.height=85;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#08776d';ctx.fillRect(0,0,250,85);
   ctx.fillStyle='#ffffff';ctx.font='bold 26px sans-serif';ctx.fillText('EMPRESA QA',22,54);
   return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.evaluate(()=>go('settings',{instant:true}));
  await page.getByRole('textbox',{name:'Empresa',exact:true}).fill('Ingeniería & Diseño QA');
  await page.getByRole('textbox',{name:'NIT o identificación'}).fill('ID-QA-001');
  await page.getByRole('textbox',{name:'Contacto comercial'}).fill('contacto@example.invalid');
  await page.getByRole('textbox',{name:'Dirección comercial'}).fill('Dirección de prueba');
  await page.getByRole('checkbox',{name:'Incluir espacio para firma profesional'}).check();
  await page.locator('#deliverySettings36 [name=logo]').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(logo,'base64')});
  await page.getByRole('button',{name:'Guardar identidad'}).click();
  await page.waitForFunction(()=>$('deliveryStatus36').textContent.includes('guardada'));
  await page.reload();
  await page.evaluate(()=>$('splash')?.click());
  assert.equal(await page.getByRole('textbox',{name:'Empresa',exact:true}).inputValue(),'Ingeniería & Diseño QA');
  assert(await page.locator('#deliveryLogoPreview36').isVisible());
  await page.evaluate(()=>{go('reports',{instant:true});projectRead({save:false});renderReport()});
  assert.equal(await page.evaluate(()=>issueCode18()),issue);
  const cover=page.locator('#reportStatus .folio').first();
  assert.match(await cover.textContent(),/Ingeniería & Diseño QA/);
  assert.match(await cover.locator('.deliverySign36').textContent(),/Firma profesional.*SIM-AYORK-01/);
  assert(await cover.getByRole('img',{name:'Logo de empresa'}).isVisible());
  const plan=await page.locator('#reportStatus .diagram').first().evaluate(svg=>svg.outerHTML);
  assert(plan.includes('data:image/png;base64,')&&plan.includes('Ingeniería &amp; Diseño QA')&&plan.includes('Firma profesional')&&plan.includes(issue));
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
  const workbook=await download;
  const bytes=fs.readFileSync(await workbook.path());
  for(const marker of [issue,'xl/media/identity.png','xl/drawings/drawing1.xml','Ingeniería &amp; Diseño QA','Firma profesional'])assert(bytes.includes(Buffer.from(marker)),marker);
  if(process.env.AYORK_BRAND_TEST_OUTPUT){
   await workbook.saveAs('Vivienda-integral.xlsx');
   fs.writeFileSync('Vivienda-integral.svg',plan);
   await page.emulateMedia({media:'print'});
   await page.pdf({path:'Vivienda-integral.pdf',preferCSSPageSize:true});
   await page.emulateMedia({media:'screen'});
  }
  await page.evaluate(()=>go('settings',{instant:true}));
  await page.getByRole('button',{name:'Retirar logo'}).click();
  assert(await page.locator('#deliveryLogoPreview36').isHidden());
  assert.equal(await page.getByRole('textbox',{name:'Empresa',exact:true}).inputValue(),'Ingeniería & Diseño QA');
  assert.deepEqual(errors,[]);
  console.log('PASS logo, datos, persistencia, firma y emisión común '+issue);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const entry=process.env.AYORK_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const dashboard=new URL(entry);
  dashboard.hash='dashboard';
  await page.goto(dashboard.href);
  await page.evaluate(()=>$('splash')?.click());
  assert(await page.evaluate(()=>document.body.classList.contains('calm')));
  await page.getByRole('button',{name:'Cuenta',exact:true}).click();
  assert(await page.getByRole('heading',{name:'Cuenta y revisión de equipo'}).isVisible());
  assert(await page.locator('#ayorkLogin22').isHidden());
  const address=page.getByRole('textbox',{name:'Dirección del servicio AYORK'});
  await address.fill('http://example.invalid');
  await page.getByRole('button',{name:'Abrir servicio de equipo'}).click();
  assert.match(await page.locator('#teamServiceStatus26').textContent(),/HTTPS/);
  await address.fill('http://127.0.0.1:44321/#dashboard');
  await page.getByRole('button',{name:'Abrir servicio de equipo'}).click();
  assert.equal(await page.locator('#teamServiceStatus26 a').getAttribute('href'),'http://127.0.0.1:44321/#studio');
  await page.locator('.nav [data-page=settings]').click();
  assert(await page.getByRole('heading',{name:'Ajustes',exact:true}).isVisible());
  assert.equal(await page.locator('#settingsMode26').textContent(),'Espacio de trabajo del navegador');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.getByRole('checkbox',{name:'Activar animaciones'}).check();
  assert(!(await page.evaluate(()=>document.body.classList.contains('calm'))));
  await page.reload();
  await page.evaluate(()=>$('splash')?.click());
  assert(await page.getByRole('checkbox',{name:'Activar animaciones'}).isChecked());
  const saving=page.waitForEvent('download');
  await page.getByRole('button',{name:'Exportar respaldo JSON'}).click();
  const file=await saving;
  const data=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
  assert(data.project&&Array.isArray(data.circuits));
  await page.getByRole('button',{name:'Parámetros por circuito'}).click();
  assert(await page.locator('#loads').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS Cuenta visible, enlace al servicio, preferencias, respaldo y navegación móvil');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

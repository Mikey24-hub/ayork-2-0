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
  const menu=page.getByRole('button',{name:'Menú',exact:true});
  async function settings(){
   await menu.click();
   await page.getByRole('button',{name:'Ajustes',exact:true}).click();
  }
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const entry=process.env.AYORK_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const dashboard=new URL(entry);
  dashboard.hash='dashboard';
  await page.goto(dashboard.href);
  await page.evaluate(()=>$('splash')?.click());
  assert(await page.evaluate(()=>document.body.classList.contains('calm')));
  assert(await page.locator('#nav').isHidden());
  await menu.click();
  assert.deepEqual(await page.locator('#nav [role=group]').evaluateAll(groups=>groups.map(g=>g.getAttribute('aria-label'))),
   ['Proyecto','Estudios eléctricos','Entregables y activos','Configuración']);
  assert.equal(await page.locator('#nav [aria-current=page]').getAttribute('data-page'),'dashboard');
  await page.keyboard.press('Escape');
  assert(await page.locator('#nav').isHidden());
  await page.getByRole('button',{name:'Cuenta',exact:true}).click();
  assert(await page.getByRole('heading',{name:'Cuenta y equipo'}).isVisible());
  assert.equal(new URL(page.url()).hash,'#account');
  assert(await page.locator('#studio').isHidden());
  assert(await page.locator('#ayorkLogin22').isHidden());
  const address=page.getByRole('textbox',{name:'Dirección del servicio AYORK'});
  await address.fill('http://example.invalid');
  await page.getByRole('button',{name:'Abrir servicio de equipo'}).click();
  assert.match(await page.locator('#teamServiceStatus26').textContent(),/HTTPS/);
  await address.fill('http://127.0.0.1:44321/#dashboard');
  await page.getByRole('button',{name:'Abrir servicio de equipo'}).click();
  assert.equal(await page.locator('#teamServiceStatus26 a').getAttribute('href'),'http://127.0.0.1:44321/#account');
  await settings();
  assert(await page.locator('#nav').isHidden());
  assert.equal(await page.locator('#nav [aria-current=page]').getAttribute('data-page'),'settings');
  assert(await page.getByRole('heading',{name:'Ajustes',exact:true}).isVisible());
  assert.equal(await page.locator('#settingsMode26').textContent(),'Espacio de trabajo del navegador');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.getByRole('checkbox',{name:'Activar animaciones'}).check();
  await page.getByRole('checkbox',{name:'Contraste reforzado'}).check();
  await page.getByRole('checkbox',{name:'Vista previa compacta de informes'}).check();
  await page.getByRole('checkbox',{name:'Mostrar el detalle del avance al iniciar'}).check();
  assert(!(await page.evaluate(()=>document.body.classList.contains('calm'))));
  await page.reload();
  await page.evaluate(()=>$('splash')?.click());
  assert(await page.getByRole('checkbox',{name:'Activar animaciones'}).isChecked());
  assert(await page.getByRole('checkbox',{name:'Contraste reforzado'}).isChecked());
  assert(await page.getByRole('checkbox',{name:'Vista previa compacta de informes'}).isChecked());
  assert(await page.getByRole('checkbox',{name:'Mostrar el detalle del avance al iniciar'}).isChecked());
  assert(await page.evaluate(()=>document.body.classList.contains('contrast35')&&
   document.body.classList.contains('compactReports35')&&$('ayorkProgressBar').open));
  const saving=page.waitForEvent('download');
  await page.getByRole('button',{name:'Exportar respaldo JSON'}).click();
  const file=await saving;
  const data=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
  assert(data.project&&Array.isArray(data.circuits));
  await page.getByRole('button',{name:'Parámetros por circuito'}).click();
  assert(await page.locator('#loads').isVisible());
  assert(await page.evaluate(()=>{state.project.name='Ensayo de restablecimiento';state.circuits.push(defaults());return persist()}));
  await settings();
  await page.locator('#resetBrowser26 summary').click();
  page.once('dialog',dialog=>dialog.accept());
  await page.evaluate(()=>{window.settingsBeforeReset=true});
  await page.getByRole('button',{name:'Restablecer proyecto',exact:true}).click();
  await page.waitForFunction(()=>!window.settingsBeforeReset&&document.getElementById('dashboard')?.classList.contains('active'));
  await page.evaluate(()=>$('splash')?.click());
  assert.equal(new URL(page.url()).hash,'#dashboard');
  assert(await page.getByRole('button',{name:'Cargar ejemplo integral'}).isVisible());
  assert(await page.getByRole('link',{name:'Abrir guía del ejemplo'}).isVisible());
  assert(await page.evaluate(()=>!state.project.name&&state.circuits.length===0&&projectChecklist().score===0));
  await settings();
  assert(await page.getByRole('checkbox',{name:'Activar animaciones'}).isChecked());
  assert.deepEqual(errors,[]);
  console.log('PASS Cuenta visible, enlace al servicio, preferencias, respaldo y navegación móvil');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

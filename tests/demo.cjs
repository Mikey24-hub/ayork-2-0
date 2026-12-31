const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
require('../scripts/demo.cjs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1350,height:910}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push('Red inesperada')});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../Demo-Gemelo.html')).href);
 await p.waitForTimeout(1300);
 console.log((await p.innerText('body')).slice(0,430));
 await p.screenshot({path:'demo.png'});
 assert.equal(await p.locator('#stScene [data-live]').count(),3);
 assert.match(await p.innerText('#condition'),/Posible cruce/);
 await p.locator('#stScene [data-live]').nth(1).click({timeout:4000});
 assert.match(await p.innerText('#condition'),/fuera de límites/);
 await p.selectOption('#opAsset',{index:2});
 assert.match(await p.innerText('#condition'),/Calidad insuficiente/);
 await p.click('#stRefresh',{timeout:4000});
 await p.setViewportSize({width:390,height:840});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
 assert.deepEqual(errors,[]);console.log('OK demo sin red, tres activos, navegación 3D y móvil');
 }finally{await b.close()}
})()
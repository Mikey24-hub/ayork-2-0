'use strict';

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
if(!process.argv[2])throw Error('Indica un directorio de publicación nuevo.');
const dest=path.resolve(process.argv[2]);
const entries=[
 'index.html','AYORK.html','AYORK_logo.svg','registro_normativo.json','THIRD-PARTY-R17.txt',
 'proyecto-prueba.json','muestras.json','serie-simulada.json',
 'docs','excel','ejemplos','examples'
];

const utf8=new TextDecoder('utf-8',{fatal:true});
const index=utf8.decode(fs.readFileSync(path.join(root,'index.html')));
assert(/^<!DOCTYPE html>/i.test(index),'El documento principal debe comenzar con la declaración HTML.');
assert.equal(index,fs.readFileSync(path.join(root,'AYORK.html'),'utf8'),'Las entradas HTML deben coincidir.');
// Fail before producing a Pages artifact if an inline script was damaged in transit.
let inlineScripts=0;
for(const [,attrs,body] of index.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/\bsrc\s*=|application\/json/i.test(attrs))continue;
 new vm.Script(body,{filename:'index.html (script '+(++inlineScripts)+')'});
}
assert(inlineScripts>0,'Falta el arranque JavaScript de AYORK.');
fs.mkdirSync(dest);
for(const name of entries)fs.cpSync(path.join(root,name),path.join(dest,name),{recursive:true});
const hosted=require('../team-origin.cjs')(process.env.AYORK_PUBLIC_SERVICE_URL);
if(hosted){
 const placeholder='<meta name="ayork-team-origin" content="">';
 assert(index.includes(placeholder),'Falta la configuración del enlace de Cuenta.');
 const published=index.replace(placeholder,'<meta name="ayork-team-origin" content="'+hosted.origin+'">');
 for(const name of ['index.html','AYORK.html'])fs.writeFileSync(path.join(dest,name),published);
}
for(const match of index.matchAll(/["']((?:docs\/|excel\/)[^"'#]+\.(?:pdf|html|md|xlsx)|AYORK_logo\.svg)["']/g)){
 assert(fs.statSync(path.join(dest,match[1])).isFile(),'Recurso estático ausente: '+match[1]);
}

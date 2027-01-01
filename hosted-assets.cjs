'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=fs.realpathSync(__dirname);
const types={
 '.json':'application/json','.html':'text/html; charset=utf-8','.md':'text/plain; charset=utf-8',
 '.pdf':'application/pdf','.svg':'image/svg+xml','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 '.txt':'text/plain; charset=utf-8'
};
const assets=new Set(['AYORK_logo.svg','registro_normativo.json','proyecto-prueba.json','muestras.json','serie-simulada.json','THIRD-PARTY-R17.txt']);
module.exports=function sendAsset(raw,res){
 let relative;
 try{relative=decodeURIComponent(raw.split('?')[0]).slice(1)}catch{return false}
 if(!assets.has(relative)&&! /^(?:docs|ejemplos|examples|excel)\/[\p{L}\p{N} _()./-]+$/u.test(relative))return false;
 const type=types[path.extname(relative).toLowerCase()];
 if(!type||relative.split('/').some(segment=>!segment||segment==='.'||segment==='..'))return false;
 let file,stat;
 try{
  file=fs.realpathSync(path.join(root,relative));
  if(!file.startsWith(root+path.sep))return false;
  stat=fs.statSync(file);
 }catch{return false}
 if(!stat.isFile())return false;
 res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size});
 const stream=fs.createReadStream(file);
 stream.on('error',()=>res.destroy());
 res.on('close',()=>stream.destroy());
 stream.pipe(res);
 return true;
};

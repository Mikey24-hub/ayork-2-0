const fs=require('node:fs'),src=fs.readFileSync('index.html','utf8');
const Arc=new Function(src.slice(src.indexOf('class ArcFlashCalculator {'),src.indexOf('}//end of ArcFlashCalculator class')+1)+';return ArcFlashCalculator')();
let n=0,fail=0,max=[0,0,0],example;
for(const row of fs.readFileSync('tests/arc-vectors.csv','utf8').trim().split(/\r?\n/).slice(1)){
 const [ec,...str]=row.split(','),[v,k,g,d,t,w,h,b,...want]=str.map(Number);
 for(let j=0;j<=1;j++){
 const model=new Arc(v*1000,k,ec,g,d/25.4,w/25.4,h/25.4,b/25.4,t,!!j);
 const got=[model.I_arc,model.E,model.AFB];
 const delta=got.map((x,i)=>Math.abs(x/want[i+3*j]-1));
 if(delta.some(v=>!Number.isFinite(v)||v>0.0001)){fail++;example??={row,j,got,delta}}
 max=max.map((v,i)=>Math.max(v,delta[i]));n++;
 }
}
console.log({n,fail,max,example});if(fail||n!==300)process.exitCode=1;

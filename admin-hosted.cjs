'use strict';
const net=require('node:net');
const [socket,...args]=process.argv.slice(2);
if(!socket||!args.length)throw Error('Indica el socket y la orden de administración.');
const client=net.createConnection(socket,()=>client.write(args.join(' ')+'\n'));
let result='';
client.setEncoding('utf8');client.setTimeout(6000,()=>client.destroy(Error('El servicio no respondió.')));
client.on('data',chunk=>{result+=chunk});
client.on('end',()=>{
 const body=JSON.parse(result);
 if(body.ok)console.log(body.result);
 else{console.error(body.error);process.exitCode=1}
});
client.on('error',error=>{console.error(error.message);process.exitCode=1});

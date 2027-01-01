'use strict';
module.exports=function teamOrigin(value){
 if(!value)return null;
 const url=new URL(value);
 if(url.protocol!=='https:'||!url.hostname.includes('.')||
    url.username||url.password||url.pathname!=='/'||url.search||url.hash)
  throw Error('Indica un origen HTTPS completo del servicio AYORK, sin ruta, parámetros ni credenciales.');
 return url;
};

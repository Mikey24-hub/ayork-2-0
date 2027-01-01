'use strict';

module.exports=function reviewLimits(){
 let windowId=-1,authenticated=0,anonymous=0;
 const teams=new Map(),users=new Map();

 return function take(identity,now=Date.now()){
  const minute=Math.floor(now/60000);
  if(minute!==windowId){
   windowId=minute;
   authenticated=anonymous=0;
   teams.clear();
   users.clear();
  }
  const retryAfter=60-Math.floor(now%60000/1000);
  if(!identity){
   if(anonymous>=30)return retryAfter;
   anonymous++;
   return 0;
  }
  const {team,user}=identity;
  const key=team+'\0'+user;
  const teamCount=teams.get(team)||0,userCount=users.get(key)||0;
  if(authenticated>=900||teamCount>=180||userCount>=120)return retryAfter;
  authenticated++;
  teams.set(team,teamCount+1);
  users.set(key,userCount+1);
  return 0;
 };
};

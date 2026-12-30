'use strict';
const {DatabaseSync}=require('node:sqlite');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
module.exports=function storage(file=':memory:'){
 const db=new DatabaseSync(file);
 db.exec('PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;');
 const schema=db.prepare('PRAGMA user_version').get().user_version;
 if(schema!==0&&schema!==1)throw Error('Versión de almacenamiento incompatible.');
 if(!schema)db.exec('BEGIN IMMEDIATE;'+
 'CREATE TABLE teams (team TEXT PRIMARY KEY, payload TEXT NOT NULL);'+
 'CREATE TABLE members (team TEXT REFERENCES teams, name TEXT COLLATE NOCASE, role TEXT NOT NULL, enabled INTEGER NOT NULL, generation TEXT NOT NULL, PRIMARY KEY(team,name));'+
 'CREATE TABLE copies (team TEXT REFERENCES teams, seq INTEGER, author TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(team,seq));'+
 'CREATE TABLE samples (team TEXT REFERENCES teams, asset TEXT, sensor TEXT, stamp TEXT, payload TEXT NOT NULL, PRIMARY KEY(team,asset,sensor,stamp));'+
 'PRAGMA user_version=1; COMMIT;');
 function tx(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const value=fn();db.exec('COMMIT');return value}
  catch(err){db.exec('ROLLBACK');throw err}
 }
 const get=team=>JSON.parse(db.prepare('SELECT payload FROM teams WHERE team=?').get(team).payload);
 const put=(team,room)=>db.prepare('UPDATE teams SET payload=? WHERE team=?').run(JSON.stringify(room),team);
 const member=(team,name)=>db.prepare('SELECT * FROM members WHERE team=? AND name=?').get(team,name);
 function audit(room,u,action,detail=''){
  room.events.push({team:u.team,user:u.user,role:u.role,action,detail,v:room.versions.length,date:new Date().toISOString()});
 }
 function grant(team,user,role){
  return tx(()=>{
   const old=member(team,user);
   if(old&&(old.role!==role||old.name!==user||!old.enabled))throw Error('Nombre reservado, rol incompatible o miembro revocado.');
   const generation=randomUUID(),u={team,user,role,generation};
   db.prepare('INSERT OR IGNORE INTO teams VALUES(?,?)').run(team,JSON.stringify({versions:[],events:[],orders:[],sensors:[],epoch:0}));
   db.prepare('INSERT INTO members VALUES(?,?,?,1,?) ON CONFLICT(team,name) DO UPDATE SET generation=excluded.generation').run(team,user,role,generation);
   const room=get(team);audit(room,u,old?'Sesión renovada':'Alta');put(team,room);
   return u;
  });
 }
 function revoke(team,name){
  return tx(()=>{
   const m=member(team,name);if(!m?.enabled)return false;
   db.prepare('UPDATE members SET enabled=0 WHERE team=? AND name=?').run(team,name);
   const room=get(team);audit(room,{team,user:m.name,role:m.role},'Revocación');put(team,room);return true;
  });
 }
 function backup(){
  if(file===':memory:')throw Error('Sin archivo persistente.');
  const dest=path.join(path.dirname(file),'respaldo-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.sqlite');
  if(fs.existsSync(dest))throw Error('El respaldo ya existe.');
  db.prepare('VACUUM INTO ?').run(dest);
  const copy=new DatabaseSync(dest,{readOnly:true});
  try{if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Respaldo no verificado.')}
  finally{copy.close()}
  return dest;
 }
 const copies=t=>db.prepare('SELECT seq,author,stamp FROM copies WHERE team=? ORDER BY seq DESC').all(t);
 const read=(t,n)=>db.prepare('SELECT body FROM copies WHERE team=? AND seq=?').get(t,n)?.body;
 const save=(t,n,user,body)=>db.prepare('INSERT INTO copies VALUES(?,?,?,?,?)').run(t,n,user,new Date().toISOString(),body);
 const sample=(t,s,row)=>db.prepare('INSERT OR IGNORE INTO samples VALUES(?,?,?,?,?)').run(t,s.asset,s.id,row.at,JSON.stringify(row)).changes;
 const recent=(t,s,n)=>db.prepare('SELECT payload FROM samples WHERE team=? AND asset=? AND sensor=? ORDER BY stamp DESC LIMIT ?').all(t,s.asset,s.id,n).map(x=>JSON.parse(x.payload));
 return {tx,get,put,member,audit,grant,revoke,backup,copies,read,save,sample,recent,close:()=>db.close()};
};
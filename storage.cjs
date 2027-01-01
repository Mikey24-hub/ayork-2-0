'use strict';
const {DatabaseSync}=require('node:sqlite');
const projectStore=require('./project-store24.cjs');
const documentStore=require('./review-docs25.cjs');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
module.exports=function storage(file=':memory:'){
 const db=new DatabaseSync(file);
 db.exec('PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;');
 function tx(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const value=fn();db.exec('COMMIT');return value}
  catch(err){db.exec('ROLLBACK');throw err}
 }
 try{
  tx(()=>{
   const schema=db.prepare('PRAGMA user_version').get().user_version;
   if(![0,1,2,3,4,5,6].includes(schema))throw Error('Versión de almacenamiento incompatible.');
   if(!schema)db.exec(`
    CREATE TABLE teams (team TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE members (team TEXT REFERENCES teams, name TEXT COLLATE NOCASE, role TEXT NOT NULL, enabled INTEGER NOT NULL, generation TEXT NOT NULL, PRIMARY KEY(team,name));
    CREATE TABLE copies (team TEXT REFERENCES teams, seq INTEGER, author TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(team,seq));
    CREATE TABLE samples (team TEXT REFERENCES teams, asset TEXT, sensor TEXT, stamp TEXT, payload TEXT NOT NULL, PRIMARY KEY(team,asset,sensor,stamp));
   `);
   if(schema<2)db.exec(`
    CREATE TABLE audit_events (id INTEGER PRIMARY KEY AUTOINCREMENT, team TEXT NOT NULL REFERENCES teams, payload TEXT NOT NULL);
    CREATE INDEX audit_events_team_id ON audit_events(team,id);
    INSERT INTO audit_events(team,payload)
     SELECT teams.team,event.value FROM teams, json_each(teams.payload,'$.events') AS event
     ORDER BY teams.team,CAST(event.key AS INTEGER);
    UPDATE teams SET payload=json_remove(payload,'$.events') WHERE json_type(payload,'$.events') IS NOT NULL;
    PRAGMA user_version=2;
   `);
   if(schema<3)db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      team TEXT NOT NULL, name TEXT COLLATE NOCASE NOT NULL, salt BLOB NOT NULL, digest BLOB NOT NULL,
      PRIMARY KEY(team,name), FOREIGN KEY(team,name) REFERENCES members(team,name)
    );
    PRAGMA user_version=3;
   `);
   if(schema<4)db.exec(`
    CREATE TABLE IF NOT EXISTS team_managers(
      team TEXT NOT NULL, name TEXT COLLATE NOCASE NOT NULL, PRIMARY KEY(team,name),
      FOREIGN KEY(team,name) REFERENCES members(team,name)
    );
    PRAGMA user_version=4;
   `);
   if(schema<5)projectStore.migrate(db);
   if(schema<6)documentStore.migrate(db);
  });
 }catch(e){db.close();throw e}
 const get=team=>JSON.parse(db.prepare('SELECT payload FROM teams WHERE team=?').get(team).payload);
 const put=(team,room)=>db.prepare('UPDATE teams SET payload=? WHERE team=?').run(JSON.stringify(room),team);
 const member=(team,name)=>db.prepare('SELECT * FROM members WHERE team=? AND name=?').get(team,name);
 const insertEvent=db.prepare('INSERT INTO audit_events(team,payload) VALUES(?,?)');
 const latestEvent=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM audit_events WHERE team=?');
 const readEvents=db.prepare('SELECT id,payload FROM audit_events WHERE team=? AND id>? AND id<=? ORDER BY id LIMIT 501');
 const projectReadEvents=db.prepare(`SELECT id,payload FROM audit_events WHERE team=? AND id>? AND id<=?
   AND json_extract(payload,'$.action') IN ('submit','comment','approve','return','copyRead','copySave','order','startOrder','finishOrder','closeOrder','sensor','limits','samples')
   ORDER BY id LIMIT 501`);
 function audit(room,u,action,detail=''){
  insertEvent.run(u.team,JSON.stringify({team:u.team,user:u.user,role:u.role,action,detail,v:room.versions.length,date:new Date().toISOString()}));
 }
 function auditPage(team,after=0,through=latestEvent.get(team).id,projectOnly=false){
  const rows=(projectOnly?projectReadEvents:readEvents).all(team,after,through);
  const more=rows.length>500;
  if(more)rows.pop();
  return {events:rows.map(row=>JSON.parse(row.payload)),through,next:more?rows.at(-1).id:null};
 }
 function grant(team,user,role){
  return tx(()=>{
   const old=member(team,user);
   if(old&&(old.role!==role||old.name!==user||!old.enabled))throw Error('Nombre reservado, rol incompatible o miembro revocado.');
   const generation=randomUUID(),u={team,user,role,generation};
   db.prepare('INSERT OR IGNORE INTO teams VALUES(?,?)').run(team,JSON.stringify({versions:[],orders:[],sensors:[],epoch:0}));
   db.prepare('INSERT INTO members VALUES(?,?,?,1,?) ON CONFLICT(team,name) DO UPDATE SET generation=excluded.generation').run(team,user,role,generation);
   audit(get(team),u,old?'Sesión renovada':'Alta');
   return u;
  });
 }
 function revoke(team,name){
  return tx(()=>{
   const m=member(team,name);if(!m?.enabled)return false;
   db.prepare('UPDATE members SET enabled=0 WHERE team=? AND name=?').run(team,name);
   audit(get(team),{team,user:m.name,role:m.role},'Revocación');return true;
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
 const account=(t,n)=>db.prepare('SELECT salt,digest FROM accounts WHERE team=? AND name=?').get(t,n);
 const addAccount=(t,n,salt,digest)=>db.prepare('INSERT INTO accounts(team,name,salt,digest) VALUES(?,?,?,?)').run(t,n,salt,digest);
 const resetAccount=(t,n,salt,digest)=>db.prepare('UPDATE accounts SET salt=?,digest=? WHERE team=? AND name=?').run(salt,digest,t,n);
 const updateMember=(t,n,role,enabled)=>db.prepare('UPDATE members SET role=?,enabled=?,generation=? WHERE team=? AND name=?').run(role,Number(enabled),randomUUID(),t,n);
 const managerRow=db.prepare('SELECT 1 FROM team_managers WHERE team=? AND name=?');
 const isManager=(t,n)=>Boolean(managerRow.get(t,n));
 const addManager=db.prepare('INSERT INTO team_managers(team,name) VALUES(?,?)');
 const delManager=db.prepare('DELETE FROM team_managers WHERE team=? AND name=?');
 const setManager=(t,n,on)=>(on?addManager:delManager).run(t,n);
 const memberRows=db.prepare(`SELECT m.name AS user,m.role,m.enabled,a.name IS NOT NULL AS registered,
           g.name IS NOT NULL AS manager
    FROM members m
    LEFT JOIN accounts a ON a.team=m.team AND a.name=m.name
    LEFT JOIN team_managers g ON g.team=m.team AND g.name=m.name
    WHERE m.team=? AND m.name>? COLLATE NOCASE ORDER BY m.name COLLATE NOCASE LIMIT 101`);
 const listMembers=(t,after)=>memberRows.all(t,after);
 return {projects:projectStore.connect(db),documents:documentStore.repository(db),tx,get,put,member,account,addAccount,resetAccount,updateMember,isManager,setManager,listMembers,audit,auditPage,grant,revoke,backup,copies,read,save,sample,recent,close:()=>db.close()};
};

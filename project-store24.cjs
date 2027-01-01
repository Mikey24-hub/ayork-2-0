'use strict';
const {randomUUID}=require('node:crypto');
const emptyRoom=()=>JSON.stringify({versions:[],orders:[],sensors:[],epoch:0});
function migrate(db){
 db.exec(`
  CREATE TABLE IF NOT EXISTS team_projects(
    team TEXT NOT NULL REFERENCES teams, project TEXT NOT NULL, label TEXT NOT NULL,
    room TEXT NOT NULL UNIQUE REFERENCES teams, PRIMARY KEY(team,project)
  );
  CREATE TABLE IF NOT EXISTS project_members(
    team TEXT NOT NULL, project TEXT NOT NULL, name TEXT COLLATE NOCASE NOT NULL,
    role TEXT NOT NULL CHECK(role IN('lector','editor','revisor')),
    PRIMARY KEY(team,project,name),
    FOREIGN KEY(team,project) REFERENCES team_projects(team,project),
    FOREIGN KEY(team,name) REFERENCES members(team,name)
  );
  CREATE TABLE IF NOT EXISTS access_events(
    id INTEGER PRIMARY KEY, team TEXT NOT NULL, name TEXT COLLATE NOCASE NOT NULL,
    project TEXT, kind TEXT NOT NULL, stamp TEXT NOT NULL,
    FOREIGN KEY(team,name) REFERENCES members(team,name)
  );
  CREATE INDEX IF NOT EXISTS access_events_user ON access_events(team,name,id DESC);
  PRAGMA user_version=5;
 `);
}
function connect(db){
 const find=db.prepare('SELECT project AS id,label,room FROM team_projects WHERE team=? AND project=?');
 const catalog=db.prepare('SELECT project AS id,label,room FROM team_projects WHERE team=? ORDER BY project');
 const createRoom=db.prepare('INSERT INTO teams(team,payload) VALUES(?,?)');
 const insert=db.prepare('INSERT INTO team_projects(team,project,label,room) VALUES(?,?,?,?)');
 const grantRole=db.prepare('SELECT role FROM project_members WHERE team=? AND project=? AND name=?');
 const roster=db.prepare('SELECT p.name AS user,p.role,m.role AS teamRole,m.enabled FROM project_members p JOIN members m ON m.team=p.team AND m.name=p.name WHERE p.team=? AND p.project=? ORDER BY p.name');
 const set=db.prepare(`INSERT INTO project_members(team,project,name,role) VALUES(?,?,?,?)
   ON CONFLICT(team,project,name) DO UPDATE SET role=excluded.role`);
 const drop=db.prepare('DELETE FROM project_members WHERE team=? AND project=? AND name=?');
 const log=db.prepare('INSERT INTO access_events(team,name,project,kind,stamp) VALUES(?,?,?,?,?)');
 const history=db.prepare('SELECT id,project,kind,stamp FROM access_events WHERE team=? AND name=? AND id<? ORDER BY id DESC LIMIT 51');
 return {
  find:(team,id)=>find.get(team,id),
  catalog:team=>catalog.all(team),
  create(team,id,label){
   const room=id==='general'?team:'@proyecto/'+randomUUID();
   if(id!=='general')createRoom.run(room,emptyRoom());
   insert.run(team,id,label,room);
  },
  role:(team,id,user)=>grantRole.get(team,id,user)?.role,
  roster:(team,id)=>roster.all(team,id),
  assign:(team,id,user,role)=>role===null?drop.run(team,id,user):set.run(team,id,user,role),
  log:(team,user,project,kind)=>log.run(team,user,project,kind,new Date().toISOString()),
  history:(team,user,before)=>history.all(team,user,before)
 };
}
module.exports={connect,migrate};

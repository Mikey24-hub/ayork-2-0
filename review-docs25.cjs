'use strict';
const {createHash,randomUUID}=require('node:crypto');
const {check}=require('./operations.cjs');
const roleGroups=['planos','calculos'];
const MAX_TOTAL=7*1024*1024;
const limits={memoria:4*1024*1024,excel:2*1024*1024,unifilar:512*1024};
const extensions={memoria:'.pdf',excel:'.xlsx',unifilar:'.svg'};
const sourceId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const issuance=s=>typeof s==='string'&&/^[0-9A-F]{8}$/.test(s);
const noteOk=s=>typeof s==='string'&&s.trim()&&s.length<=500&&!/[\x00-\x1f]/.test(s);
const stamp=()=>new Date().toISOString();
const sha=data=>createHash('sha256').update(data).digest('hex');
function migrate(db){
 db.exec(`
  CREATE TABLE IF NOT EXISTS document_revisions(
   room TEXT NOT NULL REFERENCES teams, id TEXT PRIMARY KEY, seq INTEGER NOT NULL,
   design TEXT NOT NULL, issue TEXT NOT NULL, manifest TEXT NOT NULL, note TEXT NOT NULL,
   author TEXT NOT NULL, stamp TEXT NOT NULL,
   UNIQUE(room,seq), UNIQUE(room,manifest)
  );
  CREATE TABLE IF NOT EXISTS document_files(
   revision TEXT NOT NULL REFERENCES document_revisions(id), name TEXT NOT NULL, kind TEXT NOT NULL,
   digest TEXT NOT NULL, bytes BLOB NOT NULL, PRIMARY KEY(revision,name)
  );
  CREATE TABLE IF NOT EXISTS document_events(
   id INTEGER PRIMARY KEY, revision TEXT NOT NULL REFERENCES document_revisions(id),
   action TEXT NOT NULL, category TEXT, author TEXT NOT NULL, role TEXT NOT NULL, note TEXT NOT NULL, stamp TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS document_unique_decision ON document_events(revision,category)
   WHERE action IN('Aprobada','Observada');
  CREATE INDEX IF NOT EXISTS document_timeline ON document_events(revision,id);
  PRAGMA user_version=6;
 `);
}
function decodeFiles(value,issue){
 check(Array.isArray(value)&&value.length>=3&&value.length<=14,'Adjunta Excel, memoria y hasta doce láminas unifilares.');
 let total=0;
 const names=new Set(), files=[];
 for(const f of value){
  check(f&&Object.hasOwn(limits,f.kind)&&typeof f.name==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(f.name)&&
   f.name.toLowerCase().endsWith(extensions[f.kind])&&!names.has(f.name.toLowerCase()),'Nombre, tipo o duplicado de archivo inválido.');
  check(typeof f.content==='string'&&f.content.length<=Math.ceil(limits[f.kind]/3)*4&&/^[A-Za-z0-9+/]+={0,2}$/.test(f.content)&&f.content.length%4===0,'Archivo inválido o demasiado grande.');
  const bytes=Buffer.from(f.content,'base64');
  check(bytes.length>0&&bytes.length<=limits[f.kind],'Archivo inválido o demasiado grande.');
  total+=bytes.length;check(total<=MAX_TOTAL,'El expediente supera 7 MB.');
  const header=bytes.subarray(0,256).toString('utf8').trimStart();
  check(f.kind==='excel'?bytes.subarray(0,4).equals(Buffer.from([80,75,3,4])):f.kind==='memoria'?header.startsWith('%PDF-')&&bytes.subarray(-2048).includes('%%EOF'):header.startsWith('<svg ')&&bytes.subarray(-24).includes('</svg>'),'El tipo del archivo no coincide con su extensión.');
  if(f.kind!=='memoria')check(bytes.includes(Buffer.from(issue,'ascii')),'El Excel y todas las láminas deben incluir el código de emisión del expediente.');
  const name=f.name.toLowerCase();
  names.add(name);
  files.push({name,kind:f.kind,bytes,digest:sha(bytes)});
 }
 for(const k of ['excel','memoria'])check(files.filter(f=>f.kind===k).length===1,'Se requiere exactamente un Excel y una memoria.');
 check(files.some(f=>f.kind==='unifilar'),'El expediente requiere al menos una lámina.');
 return files.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
function repository(db){
 const revisions=db.prepare('SELECT * FROM document_revisions WHERE room=? ORDER BY seq DESC LIMIT 30');
 const latest=db.prepare('SELECT * FROM document_revisions WHERE room=? ORDER BY seq DESC LIMIT 1');
 const rev=db.prepare('SELECT * FROM document_revisions WHERE room=? AND id=?');
 const prior=db.prepare('SELECT id FROM document_revisions WHERE room=? AND seq=?');
 const insert=db.prepare('INSERT INTO document_revisions VALUES(?,?,?,?,?,?,?,?,?)');
 const saveFile=db.prepare('INSERT INTO document_files VALUES(?,?,?,?,?)');
 const fetchFile=db.prepare('SELECT name,kind,digest,bytes FROM document_files WHERE revision=? AND name=?');
 const files=db.prepare('SELECT name,kind,digest,length(bytes) AS size FROM document_files WHERE revision=? ORDER BY name');
 const getEvents=db.prepare('SELECT action,category,author,role,note,stamp FROM document_events WHERE revision=? ORDER BY id');
 const insertEvent=db.prepare('INSERT INTO document_events(revision,action,category,author,role,note,stamp) VALUES(?,?,?,?,?,?,?)');
 const hasHash=db.prepare('SELECT 1 FROM document_revisions WHERE room=? AND manifest=?');
 return {revisions,latest,rev,prior,insert,saveFile,fetchFile,files,getEvents,insertEvent,hasHash};
}
function handler(db,repo){
 const no=()=>check(false,'Acción de expediente no autorizada.',403);
 const entry=(revision,action,category,u,note)=>repo.insertEvent.run(revision,action,category,u.user,u.effectiveRole,note,stamp());
 function metadata(r,full=false){
  const events=repo.getEvents.all(r.id);
  const decisions=Object.fromEntries(events.filter(e=>e.action==='Aprobada'||e.action==='Observada').map(e=>[e.category,e]));
  const status=roleGroups.every(k=>decisions[k]?.action==='Aprobada')?'Aprobada':
   events.some(e=>e.action==='Sustituida')?'Sustituida':roleGroups.some(k=>decisions[k]?.action==='Observada')?'Observada':'En revisión';
  const result={id:r.id,sequence:r.seq,design:r.design,issue:r.issue,manifest:r.manifest,note:r.note,author:r.author,stamp:r.stamp,status,decisions};
  if(!full)return result;
  const files=repo.files.all(r.id),prior=repo.prior.get(r.room,r.seq-1);
  const previous=new Map((prior?repo.files.all(prior.id):[]).map(f=>[f.name,f.digest]));
  const changes=[];
  for(const f of files){
   const old=previous.get(f.name);
   if(old!==f.digest)changes.push({name:f.name,change:old?'Modificado':'Añadido'});
   previous.delete(f.name);
  }
  for(const name of previous.keys())changes.push({name,change:'Retirado'});
  return {...result,files,events,changes};
 }
 return function handle(u,scope,b){
  const room=scope.item.room;
  const actor={...u,effectiveRole:scope.role};
  check(b&&typeof b==='object'&&!Array.isArray(b),'Solicitud de expediente inválida.');
  if(b.op==='list')return {revisions:repo.revisions.all(room).map(r=>metadata(r)),role:scope.role};
  if(b.op==='submit'){
   if(scope.role!=='editor')return no();
   check(sourceId(b.design)&&issuance(b.issue)&&noteOk(b.note)&&b.pdfConfirmed===true,'Identifica el diseño y confirma el código de emisión impreso en el PDF.');
   const last=repo.latest.get(room);
   check(b.previous===(last?.id??null),'Hay una revisión nueva. Actualiza los expedientes antes de continuar.',409);
   const seq=(last?.seq??0)+1;
   check(seq<=30,'El proyecto alcanzó el límite de treinta revisiones.');
   const shared=db.get(room).versions.at(-1)?.model?.id;
   check((!last||last.design===b.design)&&(!shared||shared===b.design),'El expediente pertenece a un diseño distinto del proyecto.');
   const contents=decodeFiles(b.files,b.issue);
   const id=randomUUID(),manifest=sha(JSON.stringify([b.issue,contents.map(({name,kind,digest})=>[name,kind,digest])]));
   check(!repo.hasHash.get(room,manifest),'Estos mismos archivos ya se publicaron en el proyecto.',409);
   repo.insert.run(room,id,seq,b.design,b.issue,manifest,b.note.trim(),u.user,stamp());
   for(const f of contents)repo.saveFile.run(id,f.name,f.kind,f.digest,f.bytes);
   entry(id,'Presentada',null,actor,b.note.trim());
   if(last&&metadata(last).status==='En revisión')entry(last.id,'Sustituida',null,actor,'Se presentó una nueva revisión.');
   return metadata(repo.rev.get(room,id),true);
  }
  check(typeof b.id==='string'&&b.id.length===36,'Identifica la revisión.');
  const row=repo.rev.get(room,b.id);
  check(row,'Revisión no disponible.',404);
  if(b.op==='detail')return metadata(row,true);
  if(b.op==='file'){
   check(typeof b.name==='string'&&b.name.length<=80,'Identifica el archivo.');
   const f=repo.fetchFile.get(row.id,b.name);
   check(f,'Archivo no disponible.',404);
   return {name:f.name,digest:f.digest,content:Buffer.from(f.bytes).toString('base64')};
  }
  check(b.op==='comment'||b.op==='decide','Acción de expediente inválida.');
  if(scope.role==='lector')return no();
  check(roleGroups.includes(b.category)&&noteOk(b.note),'Selecciona el grupo e indica el motivo.');
  check(repo.latest.get(room)?.id===row.id&&row.manifest===b.manifest,'El expediente cambió. Abre la revisión actual.',409);
  const state=metadata(row,true);
  check(state.status!=='Sustituida'&&state.status!=='Aprobada','Esta revisión está cerrada.',409);
  check(state.events.length<30,'Se alcanzó el límite de anotaciones.');
  if(b.op==='decide'){
   if(scope.role!=='revisor'||u.user.toLowerCase()===row.author.toLowerCase())return no();
   check(typeof b.approved==='boolean'&&!state.decisions[b.category],'El grupo ya tiene una decisión.',409);
   entry(row.id,b.approved?'Aprobada':'Observada',b.category,actor,b.note.trim());
  }else entry(row.id,'Comentario',b.category,actor,b.note.trim());
  return metadata(row,true);
 };
}
module.exports={repository,migrate,handler};

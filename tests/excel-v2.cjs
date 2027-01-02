'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'..');
const outDir=process.env.AYORK_EXCEL_V2_OUT||null;

function inspectXlsx(filePath){
 const script=`
import json, sys, zipfile, xml.etree.ElementTree as ET
NS = {'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
with zipfile.ZipFile(sys.argv[1]) as z:
    names = z.namelist()
    xml_errors = []
    for n in names:
        if n.endswith('.xml') or n.endswith('.rels') or n.endswith('.vml'):
            try:
                ET.fromstring(z.read(n))
            except Exception as e:
                xml_errors.append(f'{n}: {e}')
    wb = ET.fromstring(z.read('xl/workbook.xml'))
    sheets = [{'name': s.attrib['name'], 'state': s.attrib.get('state', 'visible')} for s in wb.findall('.//m:sheet', NS)]
    defined = [d.attrib.get('name') + '=' + (d.text or '') for d in wb.findall('.//m:definedName', NS)]
    charts = sorted([n for n in names if n.startswith('xl/charts/chart') and n.endswith('.xml')])
    media = sorted([n for n in names if n.startswith('xl/media/')])
    tables = sorted([n for n in names if n.startswith('xl/tables/')])
    comments = sorted([n for n in names if n.startswith('xl/comments')])
    chart_types = {}
    for ch in charts:
        txt = z.read(ch).decode()
        for t in ['barChart','lineChart','doughnutChart','scatterChart']:
            if f'<c:{t}>' in txt:
                chart_types.setdefault(ch, []).append(t)
    # Check duplicate autoFilter on worksheets with tables
    ws_autofilters = [n for n in names if n.startswith('xl/worksheets/sheet') and n.endswith('.xml') and '<autoFilter' in z.read(n).decode()]
    # Read sheet2 (Datos y cargas) key cell values/formulas
    sh2 = ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
    def read_cells(ws):
        out = {}
        for c in ws.findall('.//m:c', NS):
            ref = c.attrib['r']
            f = c.find('m:f', NS)
            v = c.find('m:v', NS)
            t = c.find('.//m:t', NS)
            out[ref] = {'f': f.text if f is not None else None, 'v': v.text if v is not None else (t.text if t is not None else None)}
        return out
    sh1_cells = read_cells(ET.fromstring(z.read('xl/worksheets/sheet1.xml')))
    sh2_cells = read_cells(sh2)
    sh7_cells = read_cells(ET.fromstring(z.read('xl/worksheets/sheet7.xml')))
    sh6_xml = z.read('xl/worksheets/sheet6.xml').decode()
    print(json.dumps({
        'xml_errors': xml_errors,
        'sheets': sheets,
        'defined': defined,
        'charts': len(charts),
        'chart_types': chart_types,
        'media': media,
        'tables': tables,
        'comments': comments,
        'ws_autofilters': ws_autofilters,
        'sh1': {k: sh1_cells[k] for k in ['B8','E8','H8','K8','B12','E12','H12','K12','J5'] if k in sh1_cells},
        'sh2_M': {k: v for k, v in sh2_cells.items() if k.startswith('M') and k[1:].isdigit() and int(k[1:]) >= 6},
        'sh2_N': {k: v for k, v in sh2_cells.items() if k.startswith('N') and k[1:].isdigit() and int(k[1:]) >= 6},
        'sh2_I': {k: v for k, v in sh2_cells.items() if k.startswith('I') and k[1:].isdigit() and int(k[1:]) >= 6},
        'sh7_summary': {k: sh7_cells[k] for k in ['P2','Q2','P3','Q3','P4','Q4','P5','Q5','P6','Q6','Q8','Q9','Q10','Q11'] if k in sh7_cells},
        'sh6_has_cotejo': 'COINCIDE' in sh6_xml,
        'sh6_xml_len': len(sh6_xml),
        'sh2_xml_len': len(z.read('xl/worksheets/sheet2.xml')),
        'sh4_has_dv': '<dataValidations' in z.read('xl/worksheets/sheet4.xml').decode(),
        'sh4_merges_overlap': False,
        'sh2_table_ref': ET.fromstring(z.read('xl/tables/table1.xml')).attrib['ref'] if tables else None,
        'sh2_outline': 'outlineLevel="1"' in z.read('xl/worksheets/sheet2.xml').decode(),
        'sh8_protected': '<sheetProtection' in z.read('xl/worksheets/sheet8.xml').decode(),
        'sh6_has_sel': 'Margen mínimo (ms)' in sh6_xml,
        'sh6_has_iec': 'IEC 60909' in sh6_xml,
        'sh6_has_ieee': 'IEEE 1584' in sh6_xml,
        'sh6_has_lsi': 'Tiempo mín. (s)' in sh6_xml,
        'sh6_has_fus': 'Fusibles (A²s)' in sh6_xml,
        'sh6_has_icc': 'Aporte a falla' in sh6_xml,
    }, ensure_ascii=False))
`;
 const r=cp.spawnSync('python3',['-c',script,filePath],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
 return JSON.parse(r.stdout);
}

async function downloadXlsx(page,target){
 const wait=page.waitForEvent('download');
 await page.getByRole('button',{name:'Excel del proyecto (.xlsx)',exact:true}).click();
 const dl=await wait;
 await dl.saveAs(target);
 return dl.suggestedFilename();
}

(async()=>{
 const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ayork-xlsx-v2-'));
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('dialog',d=>d.accept());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.join(root,'index.html')).href+'#dashboard');
  await page.evaluate(()=>$('splash')?.click());

  // --- CASE 1: Integral example (7 circuits, 3-phase, annexes) ---
  await page.getByRole('button',{name:'Cargar ejemplo integral',exact:true}).click();
  await page.waitForFunction(()=>state.project.docCode==='AY-D01');
  await page.evaluate(()=>{go('reports',{instant:true});projectRead({save:false});renderReport()});
  const f7=path.join(tmp,'integral-7.xlsx');
  await downloadXlsx(page,f7);
  if(outDir){fs.mkdirSync(outDir,{recursive:true});fs.copyFileSync(f7,path.join(outDir,'AYORK-Ejemplo-V2.xlsx'));}
  const d7=inspectXlsx(f7);
  assert.deepEqual(d7.xml_errors,[],'XML errors in 7-circuit workbook');
  assert.deepEqual(d7.sheets.map(s=>[s.name,s.state]),[
   ['Resumen ejecutivo','visible'],
   ['Datos y cargas','visible'],
   ['Memorias de cálculo','visible'],
   ['Dashboards y análisis','visible'],
   ['Diagramas y figuras','visible'],
   ['Criterios y trazabilidad','visible'],
   ['Calc','hidden'],
   ['Registro emisión','hidden']
  ]);
  assert.deepEqual(d7.ws_autofilters,[],'Worksheet must not duplicate table autoFilter');
  assert.equal(d7.sh2_table_ref,'A5:AF12');
  assert.equal(d7.sh2_outline,true);
  assert.equal(d7.sh8_protected,true);
  assert.equal(d7.sh6_has_cotejo,true);
  assert.ok(d7.charts>=12,'Expected native charts for executive, dashboard, and annexes: '+d7.charts);
  assert.ok(d7.comments.length===1,'Expected comments for missing AWG/PE');
  assert.ok(Math.abs(Number(d7.sh1.B8.v)-12.15)<0.001,'kW');
  assert.ok(Math.abs(Number(d7.sh1.E8.v)-13.225)<0.001,'kVA');
  assert.ok(Math.abs(Number(d7.sh7_summary.Q2.v)-28.98)<0.02,'Fase A');
  assert.ok(Math.abs(Number(d7.sh7_summary.Q3.v)-44.28)<0.02,'Fase B');
  assert.ok(Math.abs(Number(d7.sh7_summary.Q4.v)-35.31)<0.02,'Fase C');
  assert.ok(Math.abs(Number(d7.sh7_summary.Q5.v)-5.93)<0.02,'Neutro');
  assert.ok(Math.abs(Number(d7.sh7_summary.Q6.v)-0.2235)<0.001,'Desbalance');
  assert.equal(d7.sh7_summary.Q8.v,'6','6 FAVORABLE PARCIAL');
  assert.equal(d7.sh7_summary.Q9.v,'1','1 REVISAR');
  assert.equal(d7.sh7_summary.Q10.v,'0','0 PENDIENTE');
  assert.equal(d7.sh1.H12.v,'1 de 7','1 datos completos');
  // Must NOT leak prototype AWG_PDF for C-02..C-07
  assert.equal(d7.sh2_I.I6.v,'12');
  assert.equal(d7.sh2_I.I7.v,null,'C-02 must not inherit hardcoded AWG_PDF');
  assert.equal(d7.sh2_I.I12.v,null,'C-07 must not inherit hardcoded AWG_PDF');
  // Annex tables & charts present
  assert.ok(d7.sh6_has_sel&&d7.sh6_has_iec&&d7.sh6_has_ieee&&d7.sh6_has_lsi&&d7.sh6_has_fus&&d7.sh6_has_icc);
  assert.ok(d7.defined.some(x=>x.startsWith('_xlnm.Print_Titles=')&&x.includes('$5:$5')));
  console.log('PASS caso 7 circuitos trifásico con anexos · charts='+d7.charts+' media='+d7.media.length);

  // --- CASE 2: Dynamic power mutation updates states, KPIs, and chart values ---
  const beforeIssue=await page.evaluate(()=>issueCode18());
  await page.evaluate(()=>{
   state.circuits[1].w=600; // C-02: 8*600 = 4800 W -> I=44.44 A > In=20 A -> REVISAR
   projectWrite();projectRead({save:false});renderAll();go('reports',{instant:true});
  });
  const afterIssue=await page.evaluate(()=>issueCode18());
  assert.notEqual(beforeIssue,afterIssue);
  const fMod=path.join(tmp,'integral-7-mod.xlsx');
  await downloadXlsx(page,fMod);
  const dMod=inspectXlsx(fMod);
  assert.deepEqual(dMod.xml_errors,[]);
  assert.equal(dMod.sh2_M.M7.v,'REVISAR','C-02 must flip to REVISAR after power increase');
  assert.equal(dMod.sh7_summary.Q8.v,'5','5 FAVORABLE PARCIAL');
  assert.equal(dMod.sh7_summary.Q9.v,'2','2 REVISAR');
  assert.ok(Number(dMod.sh1.B8.v)>15,'Updated kW');
  console.log('PASS cambio de potencia en C-02 actualiza estados, KPIs y gráficos');

  // --- CASE 3: 1 circuit, monofásico (1F), sin anexos ---
  await page.evaluate(()=>{
   const c=structuredClone(state.circuits[0]);
   c.qty=10;c.w=100;c.connection='AN';delete c.pair15;
   state.project={...blankProject,name:'Caso 1F mínimo',docCode:'M-01',docRev:'01',phases:1,vLN:'120',vLL:'',freq:'60',retService:'1',retFeeder:'1',retBasis:'Ensayo 1F',designer:'Ing. Prueba',license:'MAT-1'};
   state.circuits=[c];
   projectWrite();projectRead({save:false});renderAll();go('reports',{instant:true});
  });
  const f1=path.join(tmp,'mono-1.xlsx');
  await downloadXlsx(page,f1);
  const d1=inspectXlsx(f1);
  assert.deepEqual(d1.xml_errors,[]);
  assert.equal(d1.sh2_table_ref,'A5:AF6');
  assert.equal(d1.sh7_summary.Q6.v,'0','Monofásico desbalance = 0');
  assert.equal(d1.sh6_has_sel,false,'No annex selectivity');
  assert.equal(d1.sh6_has_iec,false,'No annex IEC');
  assert.equal(d1.sh6_has_ieee,false,'No annex IEEE');
  assert.equal(d1.sh6_has_lsi,false,'No annex LSI');
  assert.equal(d1.sh6_has_fus,false,'No annex fusibles');
  assert.equal(d1.sh6_has_icc,false,'No annex fault');
  console.log('PASS caso 1 circuito monofásico sin anexos · charts='+d1.charts);

  // --- CASE 4: 30 circuits, trifásico, datos faltantes (PENDIENTE) y sin anexos ---
  await page.evaluate(()=>{
   const conns=['AN','BN','CN','AB','BC','CA','ABC'];
   const cs=Array.from({length:30},(_,i)=>{
    const conn=conns[i%conns.length];
    const missing=i%5===0;
    return {
     id:'c30-'+i,name:'Circuito prueba '+(i+1),type:'Tomacorrientes',
     qty:2,w:300+(i*10),pf:0.9,connection:conn,length:15,continuous:i%3===0,
     ampacity:25,tempFactor:1,groupFactor:1,breaker:missing?'':20,
     icu:missing?'':10,isc:missing?'':3,r:6.6,x:0.177,vdLimit:3,
     source:'Prueba 30',scVerified:!missing
    };
   });
   state.project={...blankProject,name:'Caso 30 circuitos',docCode:'T-30',docRev:'01',phases:3,vLN:'120',vLL:'208',freq:'60',sequence:'ABC',retService:'1',retFeeder:'1.5',retBasis:'Soporte 30',designer:'Ing. Prueba',license:'MAT-30'};
   state.circuits=cs;
   projectWrite();projectRead({save:false});renderAll();go('reports',{instant:true});
  });
  const f30=path.join(tmp,'tri-30.xlsx');
  await downloadXlsx(page,f30);
  const d30=inspectXlsx(f30);
  assert.deepEqual(d30.xml_errors,[]);
  assert.equal(d30.sh2_table_ref,'A5:AF35');
  assert.equal(d30.sh7_summary.Q10.v,'6','6 circuits missing breaker/Icc/Icu -> PENDIENTE');
  assert.equal(d30.sh7_summary.Q8.v,'24','24 FAVORABLE PARCIAL');
  assert.equal(d30.sh1.H12.v,'0 de 30','0 complete (missing cu14)');
  assert.equal(d30.sh6_has_sel,false);
  console.log('PASS caso 30 circuitos trifásico con datos faltantes · charts='+d30.charts);

  // --- CASE 5: 0 circuits (NO EVALUADO) ---
  await page.evaluate(()=>{
   state.project={...blankProject,name:'Proyecto vacío',docCode:'V-00',docRev:'01'};
   state.circuits=[];
   projectWrite();projectRead({save:false});renderAll();go('reports',{instant:true});
  });
  const f0=path.join(tmp,'empty-0.xlsx');
  await downloadXlsx(page,f0);
  const d0=inspectXlsx(f0);
  assert.deepEqual(d0.xml_errors,[]);
  assert.equal(d0.sh2_table_ref,'A5:AF6','Table always keeps >=1 data row for Excel');
  assert.equal(d0.sh1.J5.v,'NO EVALUADO');
  assert.equal(d0.sh2_M.M6.v,'NO EVALUADO');
  console.log('PASS caso 0 circuitos (NO EVALUADO)');

  assert.deepEqual(errors,[],'Page errors');
  console.log('ALL EXCEL V2 CHECKS PASSED');
 }finally{
  await browser.close();
  if(!outDir)fs.rmSync(tmp,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});

"""Generador del libro AYORK (diseño eléctrico residencial).

Uso: python generar_excel_ayork.py exportacion_actual.xlsx memoria.pdf salida.xlsx
Lee entradas e imágenes de la exportación actual. Los datos de estudios anexos
están transcritos del PDF AY-D01 rev. 02 (ver ANEXOS): es un prototipo para
este proyecto, no el generador integrado en la aplicación.
"""
import io, sys, zipfile
import openpyxl, xlsxwriter
from pdf2image import convert_from_path
from PIL import Image
from xlsxwriter.utility import xl_rowcol_to_cell as rc

SRC, PDF, OUT = sys.argv[1:4]
old = openpyxl.load_workbook(SRC, data_only=True)
em, ctl = old["Emitido"], old["Control"]
ROWS = [[c.value for c in r] for r in em.iter_rows(min_row=2)]
N = len(ROWS)
ZIP = zipfile.ZipFile(SRC)
AWG_PDF = {"C-02": "12", "C-03": "10", "C-04": "12", "C-05": "12", "C-06": "12", "C-07": "12"}
SEL_MS = [60, 71.0899, 71.0899, 88.3648, 88.3648, 88.3648, 119.785]   # PDF p.10-16
SEL_A = [5000, 4000, 4000, 3000, 3000, 3000, 2000]

wb = xlsxwriter.Workbook(OUT)
NAVY, TEAL, GRAY, LIGHT, AMBER, RED = "#0B2745", "#0F766E", "#64748B", "#F1F5F9", "#B45309", "#B91C1C"
_fmt = {}
def F(**k):
    base = dict(font_name="Arial", font_size=9, valign="vcenter", font_color="#1E293B")
    base.update(k)
    key = tuple(sorted(base.items()))
    if key not in _fmt:
        _fmt[key] = wb.add_format(base)
    return _fmt[key]
TXT = F(); WRAP = F(text_wrap=True, valign="top"); NOTE = F(italic=True, font_color=GRAY, text_wrap=True, valign="top")
HEAD = F(bold=True, font_color="white", bg_color=NAVY, text_wrap=True, align="center", border=1, border_color="#CBD5E1")
def cell(num="General", **k): return F(num_format=num, bottom=1, bottom_color="#E2E8F0", **k)
def inp(num="General", **k): return cell(num, font_color="#0000FF", **k)
SEC = F(bold=True, font_size=12, font_color=NAVY, bottom=2, bottom_color=TEAL)

names = ["Resumen ejecutivo", "Datos y cargas", "Memorias de cálculo", "Dashboards y análisis",
         "Diagramas y figuras", "Criterios y trazabilidad", "Calc", "Registro emisión"]
sh = [wb.add_worksheet(n) for n in names]
RES, DAT, MEM, ANA, FIG, CRI, CAL, REG = sh
D, C, K, A = "'Datos y cargas'", "Calc", "'Criterios y trazabilidad'", "'Dashboards y análisis'"

def title(ws, text, sub, last="L"):
    ws.hide_gridlines(2)
    ws.set_row(0, 30); ws.set_row(1, 17)
    ws.merge_range(f"A1:{last}1", "AYORK  |  " + text, F(bold=True, font_size=16, font_color="white", bg_color=NAVY, indent=1))
    ws.merge_range(f"A2:{last}2", sub, F(font_color="white", bg_color=TEAL, indent=1))

def setup(ws, area, landscape=True, tall=0):
    ws.set_paper(9); ws.set_margins(0.3, 0.3, 0.4, 0.5); ws.center_horizontally()
    if landscape: ws.set_landscape()
    ws.fit_to_pages(1, tall); ws.print_area(area)
    ws.set_footer("&L&8AYORK · AY-D01 rev. 02 · SIMULACIÓN&R&8&A · &P / &N")

def status_cf(ws, rng):
    for word, bg, fg in [("REVISAR", "#FEF3C7", AMBER), ("PENDIENTE", "#E2E8F0", "#334155"),
                         ("INCOMPLETOS", "#FEF3C7", AMBER), ("NO CUMPLE", "#FEE2E2", RED),
                         ("FAVORABLE PARCIAL", "#CCFBF1", TEAL), ("DIFIERE", "#FEE2E2", RED)]:
        ws.conditional_format(rng, {"type": "text", "criteria": "begins with", "value": word,
                                    "format": wb.add_format({"bg_color": bg, "font_color": fg, "bold": True})})

def chart(kind, ttl, sub=None, xt=None, yt=None, legend=False, size=(480, 260)):
    ch = wb.add_chart({"type": kind, **({"subtype": sub} if sub else {})})
    ch.set_title({"name": ttl, "name_font": {"size": 11, "bold": True, "color": NAVY}, "overlay": False})
    ch.set_legend({"position": "bottom"} if legend else {"none": True})
    ch.set_size({"width": size[0], "height": size[1]})
    ch.set_chartarea({"border": {"color": "#CBD5E1"}})
    for ax, t, fn in (("x", xt, ch.set_x_axis), ("y", yt, ch.set_y_axis)):
        o = {"num_font": {"size": 8}}
        if t: o.update(name=t, name_font={"size": 9, "bold": False})
        if ax == "y": o["major_gridlines"] = {"visible": True, "line": {"color": "#E2E8F0"}}
        fn(o)
    return ch

def series(ch, name, cats, vals, color, labels=None, **k):
    s = {"name": name, "categories": cats, "values": vals, "fill": {"color": color}, "line": {"color": color}, "gap": 60}
    if labels: s["data_labels"] = {"value": True, "num_format": labels, "font": {"size": 8}}
    s.update(k); ch.add_series(s)

# ---------------- CRITERIOS (entradas de proyecto y anexos) ----------------
CRI.set_column("A:A", 30); CRI.set_column("B:E", 17); CRI.set_column("F:F", 30)
title(CRI, "Criterios y trazabilidad", "Fuentes, supuestos, entradas de proyecto, pendientes y versiones", "F")
r = 3
def sec(t):
    global r
    CRI.merge_range(r, 0, r, 5, t, SEC); r += 1
def pair(a, b, f=WRAP, h=None):
    global r
    CRI.write(r, 0, a, F(bold=True, valign="top", text_wrap=True))
    CRI.merge_range(r, 1, r, 5, b, f)
    if h: CRI.set_row(r, h)
    r += 1
    return r
sec("Datos de entrada del proyecto (editables en azul)")
P = {}
def entry(key, label, val, f):
    global r
    CRI.write(r, 0, label, TXT)
    if key == "sop": CRI.merge_range(r, 1, r, 5, val, f); CRI.set_row(r, 26)
    else: CRI.write(r, 1, val, f)
    P[key] = f"{K}!$B${r+1}"; r += 1
entry("dva", "ΔV acometida (%)", ctl["B6"].value, inp("0.00"))
entry("dvf", "ΔV alimentador (%)", ctl["B7"].value, inp("0.00"))
entry("fases", "Fases disponibles", ctl["B9"].value, inp("0"))
entry("sop", "Soporte del recorrido", ctl["B8"].value, inp(text_wrap=True))
CRI.data_validation(P["fases"].split("!")[1].replace("$", ""), {"validate": "list", "source": [1, 2, 3]})
r += 1; sec("Normas y referencias declaradas")
for a, b in [("RETIE 40284 de 2026", "Libro 3: título 26 f (caída de tensión), título 12 (puesta a tierra), 3.17 y 3.18."),
             ("NTC 2050, 2.ª actualización", "210.19, 210.20, 240.4, 250.122, 310.15, 690 y 705, según el caso."),
             ("NTC 4552-3", "Captación contra rayos (estudio preliminar anexo)."),
             ("IEC 60909 / IEEE 1584-2018", "Anexos didácticos con parámetros distintos a los del proyecto (ver limitaciones).")]:
    pair(a, b)
r += 1; sec("Fórmulas generales")
for a, b in [("Potencias", "P = cantidad × W por unidad;  S = P / fp"),
             ("Corriente", "I = S / V;  trifásica equilibrada: I = S / (√3·V L-L)"),
             ("Corriente de diseño", "Ib = 1,25·I si la carga es continua; Ib = I en otro caso"),
             ("Ampacidad", "Iz = mín(tope del terminal; Iz tabla × Ft × Fg)"),
             ("Caída de tensión", "ΔV% = k·I·L·(R cos φ + X sen φ) / (10·V);  k = √3 trifásico, 2 en los demás"),
             ("Corrientes por fase", "Suma fasorial a frecuencia fundamental; el neutro excluye armónicos"),
             ("Desbalance", "Máxima desviación respecto del promedio / promedio")]:
    pair(a, b)
r += 1; sec("Criterio único de estados (aplicar igual en la app y en el PDF)")
for a, b in [("FAVORABLE PARCIAL", "Calculado y cumple Ib ≤ In ≤ Iz, ΔV ramal ≤ objetivo, acometida ≤ 3 %, alimentador + ramal ≤ 5 % e Icu ≥ Icc. No es una aprobación."),
             ("REVISAR", "Incumple algún criterio anterior o la memoria registra REVISAR."),
             ("PENDIENTE", "Falta un dato que impide calcular o contrastar."),
             ("NO EVALUADO", "Fila sin circuito. La aprobación integral (demanda, coordinación, PE, tierra, campo) no se evalúa en este libro."),
             ("Datos COMPLETOS", "Todas las entradas, calibre y PE registrados. Es independiente del estado.")]:
    pair(a, b, h=26 if len(b) > 100 else None)
r += 1; sec("Supuestos, fuentes y limitaciones")
for a, b in [("Naturaleza de los datos", "SIMULACIÓN didáctica. Icc, Icu, estudios SIM-* y ensayos son ficticios según el PDF."),
             ("Fuentes documentales", "Exportación AYORK 86FF3FC4 (versión BC423DEF) y PDF AY-D01 rev. 02 de 22 páginas."),
             ("Calibres C-02 a C-07", "No venían en la exportación; se transcribieron de la memoria del PDF, págs. 3 y 4."),
             ("Alcance", "Prediseño. No autoriza construcción ni certifica cumplimiento."),
             ("Anexos no aplicables", "IEC 60909 usa 400 V / 50 Hz e IEEE 1584 usa 400 V; el proyecto es 208/120 V, 60 Hz."),
             ("Inconsistencia FV", "Inversor de 18 kW frente a entrega prevista/aprobada de 8/8 kW (PDF pág. 9)."),
             ("Inconsistencia de ficha", "El cribado de fabricante cita C-1 con 16 A (pág. 22); C-01 usa 20 A.")]:
    pair(a, b, h=26 if len(b) > 100 else None)
r += 1; sec("Resultados pendientes")
for a, b in [("Conductor PE", "Por verificar en C-02 a C-07."), ("Terminales 75 °C", "Por confirmar en C-02 a C-07."),
             ("Puesta a tierra", "Resistencia del sistema, contacto, conductor del electrodo y elevación de potencial."),
             ("Motor C-07", "Placa, corriente de arranque y protección de motor."),
             ("Protecciones", "Curvas reales de fabricante; las actuales son didácticas.")]:
    pair(a, b)
r += 1; CRI.set_h_pagebreaks([r - 1])
sec("Datos declarados de estudios anexos (origen de los gráficos)")
def table(head, rows, fmt="General"):
    global r
    CRI.write_row(r, 0, head, HEAD); r += 1
    first = r
    for row in rows:
        CRI.write(r, 0, row[0], cell())
        for j, v in enumerate(row[1:], 1):
            CRI.write(r, j, v, inp("General") if not isinstance(v, str) else cell(text_wrap=True))
        r += 1
    r += 1
    return first, r - 2
def ref(col, t): return f"={K}!${col}${t[0]+1}:${col}${t[1]+1}"
T_SEL = table(["Circuito", "Margen mínimo (ms)", "Corriente (A)", "Objetivo (ms)", "Fuente"],
              [[ROWS[i][0], SEL_MS[i], SEL_A[i], 40, f"SIM-SEL-0{i+1}, pág. {10+i}"] for i in range(N)])
T_LSI = table(["Corriente Schneider (A)", "Tiempo mín. (s)", "Tiempo máx. (s)"], [["150 A", 160, 200], ["600 A", 6.4, 8], ["720 A", 4.4, 5.5]])
# corrientes numéricas para el eje
for i, v in enumerate([150, 600, 720]): CRI.write_number(T_LSI[0] + i, 3, v, inp())
T_ARC = table(["Estudio de arco (J/cm²)", "Normal", "Reducida", "Umbral aviso"],
              [["Estudio 208 V (pág. 19)", 4.184, 5.0208, 5], ["IEEE 1584, 400 V (pág. 20)", 3.58391, 6.29023, 5]])
T_IEC = table(["IEC 60909, 400 V (kA)", "Máximo", "Mínimo"],
              [["Trifásica", 11.547, 7.3131], ["Bifásica", 10, 6.33333], ["Fase-tierra", 11.547, 7.3131], ["2 fases-tierra", 11.547, 7.3131]])
T_ICC = table(["Aporte a falla TP-01 (kA)", "kA"], [["Red", 6.00444], ["FV", 0.2]])
T_FUS = table(["Fusibles (A²s, pág. 18)", "A²s"], [["Despeje aguas abajo", 3000], ["Prearco aguas arriba", 5000]])
sec("Control de versiones")
pair("Emisión", "AY-D01 rev. 02 · 2/1/2027 · emisión 86FF3FC4 · informe BC423DEF")
CRI.write(r, 0, "Cotejo con la emisión", F(bold=True)); COTEJO = (r, 1); r += 2
setup(CRI, f"A1:F{r}", landscape=False)

# ---------------- DATOS Y CUADRO DE CARGAS ----------------
title(DAT, "Datos y cuadro de cargas", "Entradas en azul. Use + sobre las columnas para ver o editar las variables secundarias.", "N")
DAT.merge_range("A3:N3", "Estado: FAVORABLE PARCIAL no equivale a aprobado. SIMULACIÓN con datos ficticios.", NOTE)
heads = ["Código", "Descripción", "Fases", "Potencia (W)", "Tensión (V)", "Corriente (A)", "Ib (A)", "Protección (A)",
         "Conductor (AWG)", "Ampacidad Iz (A)", "ΔV ramal (%)", "ΔV total (%)", "Estado", "Datos",
         "Cantidad", "W por unidad", "fp", "Continua (1/0)", "Longitud (m)", "R (Ω/km)", "X (Ω/km)", "Iz tabla (A)", "Ft", "Fg",
         "Tope terminal (A)", "Objetivo ΔV (%)", "Icc (kA)", "Icu/Icn (kA)", "PE base", "Registro memoria", "S (VA)", "Lámina"]
widths = [9, 30, 7, 11, 10, 11, 9, 11, 11, 11, 10, 10, 20, 15] + [11]*15 + [16, 11, 9]
for i, w in enumerate(widths):
    DAT.set_column(i, i, w, None, {"level": 1, "hidden": True} if i >= 14 else {})
DAT.set_column(32, 32, 3, None, {"collapsed": True})
DAT.set_row(3, 30)
tdata = []
H0 = 4
for i, x in enumerate(ROWS):
    n = H0 + 1 + i; e = n + 1
    (code, desc, con, qty, wu, fp, v, cont, L, R, X, In, izt, ft, fg, tope, obj, icc, icu, awg, pe, lam, reg) = x[:23]
    awg = awg or AWG_PDF.get(code, "")
    f = {
     3: f'=IF(AND(ISNUMBER(O{e}),ISNUMBER(P{e}),ISNUMBER(Q{e}),ISNUMBER(E{e})),IF(AND(O{e}>0,O{e}=INT(O{e}),P{e}>0,Q{e}>0,Q{e}<=1,E{e}>0,OR(C{e}="AN",AND({P["fases"]}>=2,OR(C{e}="BN",C{e}="AB")),AND({P["fases"]}=3,OR(C{e}="CN",C{e}="BC",C{e}="CA",C{e}="ABC")))),O{e}*P{e},""),"")',
     30: f'=IF(ISNUMBER(D{e}),D{e}/Q{e},"")',
     5: f'=IF(ISNUMBER(AE{e}),AE{e}/(E{e}*IF(C{e}="ABC",SQRT(3),1)),"")',
     6: f'=IF(ISNUMBER(F{e}),F{e}*IF(R{e}=1,1.25,1),"")',
     9: f'=IF(AND(ISNUMBER(V{e}),ISNUMBER(W{e}),ISNUMBER(X{e})),IF(ISNUMBER(Y{e}),MIN(Y{e},V{e}*W{e}*X{e}),V{e}*W{e}*X{e}),"")',
     10: f'=IF(AND(ISNUMBER(F{e}),ISNUMBER(S{e}),ISNUMBER(T{e}),ISNUMBER(U{e})),IF(C{e}="ABC",SQRT(3),2)*F{e}*S{e}*(T{e}*Q{e}+U{e}*SQRT(MAX(0,1-Q{e}^2)))/(10*E{e}),"")',
     11: f'=IF(AND(ISNUMBER(K{e}),ISNUMBER({P["dvf"]})),{P["dvf"]}+K{e},"")',
     12: f'=IF(A{e}="","NO EVALUADO",IF(COUNT(G{e},H{e},J{e},K{e},L{e},Z{e},AA{e},AB{e},{P["dva"]})<9,"PENDIENTE",IF(OR(G{e}>H{e},H{e}>J{e},K{e}>Z{e},L{e}>5,{P["dva"]}>3,AA{e}>AB{e},AD{e}="REVISAR"),"REVISAR",IF(LEN(TRIM({P["sop"]}))=0,"PENDIENTE","FAVORABLE PARCIAL"))))',
     13: f'=IF(AND(COUNT(E{e},H{e},O{e},P{e},Q{e},S{e},T{e},U{e},V{e},W{e},X{e},Z{e},AA{e},AB{e})=14,I{e}<>"",AC{e}<>""),"COMPLETOS","INCOMPLETOS")',
    }
    vals = [code, desc, con, f[3], v, f[5], f[6], In, awg, f[9], f[10], f[11], f[12], f[13],
            qty, wu, fp, cont, L, R, X, izt, ft, fg, tope, obj, icc, icu, pe or "", reg, f[30], lam]
    tdata.append(vals)
cols = []
for j, h in enumerate(heads):
    c = {"header": h}
    num = {3: "#,##0", 30: "#,##0.0", 5: "0.00", 6: "0.00", 9: "0.00", 10: "0.00", 11: "0.00"}.get(j, "General")
    is_f = j in (3, 5, 6, 9, 10, 11, 12, 13, 30)
    c["format"] = cell(num) if is_f else inp(num)
    if j in (7, 8): c["format"] = inp(num, align="center")
    if is_f: c["formula"] = tdata[0][j][1:]  # se sobrescribe fila a fila
    cols.append(c)
DAT.add_table(H0, 0, H0 + N, len(heads) - 1, {"name": "Cargas", "style": "Table Style Light 1",
              "columns": [{"header": c["header"], "format": c["format"]} for c in cols]})
DAT.write_row(H0, 0, heads, HEAD)
for i, vals in enumerate(tdata):
    for j, val in enumerate(vals):
        if isinstance(val, str) and val.startswith("="): DAT.write_formula(H0+1+i, j, val, cols[j]["format"])
        else: DAT.write(H0+1+i, j, val, cols[j]["format"])
    DAT.set_row(H0+1+i, 20)
    if vals[0] in AWG_PDF:
        DAT.write_comment(H0+1+i, 8, "Calibre transcrito de la memoria PDF (págs. 3-4). PE por verificar.")
last = H0 + 1 + N
col = lambda L: f"{D}!${L}$6:${L}${last}"
status_cf(DAT, f"M6:N{last}")
for L_, color in [("G", "#5EEAD4"), ("K", "#FCD34D")]:
    DAT.conditional_format(f"{L_}6:{L_}{last}", {"type": "data_bar", "bar_color": color, "bar_solid": True, "min_type": "num", "min_value": 0})
def valid(rng, opts): DAT.data_validation(rng, opts)
valid(f"C6:C{last}", {"validate": "list", "source": ["AN", "BN", "CN", "AB", "BC", "CA", "ABC"]})
valid(f"R6:R{last}", {"validate": "list", "source": [0, 1]})
valid(f"H6:H{last}", {"validate": "list", "source": [15, 20, 25, 30, 40, 50, 60]})
valid(f"I6:I{last}", {"validate": "list", "source": ["14", "12", "10", "8", "6", "4"]})
valid(f"Q6:Q{last}", {"validate": "decimal", "criteria": "between", "minimum": 0.01, "maximum": 1, "error_message": "fp entre 0,01 y 1"})
for rng in (f"E6:E{last}", f"O6:P{last}", f"S6:T{last}", f"V6:X{last}"):
    valid(rng, {"validate": "decimal", "criteria": ">", "value": 0})
DAT.freeze_panes(5, 2); DAT.repeat_rows(4); setup(DAT, f"A1:N{last}")

# ---------------- CALC (oculta): fasores y escenario ----------------
CAL.write_row(0, 0, ["phi", "Are", "Aim", "Bre", "Bim", "Cre", "Cim", "Ib esc", "ΔV esc", "ΔV tot esc", "Estado esc", "Uso Ib/In", "Ib continua", "Falla si continua"])
for i in range(N):
    e = 6 + i; n = i + 2; d = f"{D}!"
    con, I = f"{d}C{e}", f"N({d}F{e})"
    CAL.write_formula(n-1, 0, f"=IFERROR(ACOS({d}Q{e}),0)")
    def comp(ph, fn):
        off = {"A": 0, "B": -120, "C": 120}[ph]
        t = lambda a: f"{I}*{fn}(RADIANS({a})-A{n})"
        ll = {"A": [("AB", 30, ""), ("CA", 150, "-")], "B": [("BC", -90, ""), ("AB", 30, "-")], "C": [("CA", 150, ""), ("BC", -90, "-")]}[ph]
        f = f'IF(OR({con}="{ph}N",{con}="ABC"),{t(off)},0)'
        for code, ang, s in ll: f += f'{"-" if s else "+"}IF({con}="{code}",{t(ang)},0)'
        return "=" + f
    for j, (ph, fn) in enumerate([(p, f) for p in "ABC" for f in ("COS", "SIN")]):
        CAL.write_formula(n-1, 1+j, comp(ph, fn))
    CAL.write_formula(n-1, 7, f'=IF(ISNUMBER({d}F{e}),{d}F{e}*{A}!$C$36*IF(OR({A}!$C$34="Sí",{d}R{e}=1),1.25,1),"")')
    CAL.write_formula(n-1, 8, f'=IF(ISNUMBER({d}K{e}),{d}K{e}*{A}!$C$35*{A}!$C$36,"")')
    CAL.write_formula(n-1, 9, f'=IF(ISNUMBER(I{n}),{P["dvf"]}+I{n},"")')
    CAL.write_formula(n-1, 10, f'=IF(COUNT(H{n},I{n},{d}H{e},{d}J{e})<4,"PENDIENTE",IF(OR(H{n}>{d}H{e},{d}H{e}>{d}J{e},I{n}>{d}Z{e},J{n}>5),"NO CUMPLE","CUMPLE CRIBADO"))')
    CAL.write_formula(n-1, 11, f'=IFERROR({d}G{e}/{d}H{e},"")')
    CAL.write_formula(n-1, 12, f'=IFERROR({d}F{e}*1.25,"")')
    CAL.write_formula(n-1, 13, f'=IF(N(M{n})>N({d}H{e}),1,0)')
z = N + 1
for j, (ph, re, im) in enumerate([("Fase A", "B", "C"), ("Fase B", "D", "E"), ("Fase C", "F", "G")]):
    CAL.write(11+j, 0, ph)
    CAL.write_formula(11+j, 1, f"=SQRT(SUM({re}2:{re}{z})^2+SUM({im}2:{im}{z})^2)")
    CAL.write_formula(11+j, 2, f"=IFERROR(B{12+j}/AVERAGE($B$12:$B$14)-1,0)")
CAL.write(14, 0, "Neutro")
CAL.write_formula(14, 1, f"=SQRT(SUM(B2:B{z},D2:D{z},F2:F{z})^2+SUM(C2:C{z},E2:E{z},G2:G{z})^2)")
CAL.write(15, 0, "Desbalance")
CAL.write_formula(15, 1, "=IFERROR(MAX(ABS(B12-AVERAGE(B12:B14)),ABS(B13-AVERAGE(B12:B14)),ABS(B14-AVERAGE(B12:B14)))/AVERAGE(B12:B14),0)")
CAL.write(17, 0, "Estados"); 
for j, s in enumerate(["FAVORABLE PARCIAL", "REVISAR", "PENDIENTE", "NO EVALUADO"]):
    CAL.write(18+j, 0, s); CAL.write_formula(18+j, 1, f'=COUNTIF({col("M")},A{19+j})')
CAL.hide()

# ---------------- REGISTRO DE EMISIÓN (oculto) ----------------
hdr = [c.value for c in em[1]][:31]
REG.write_row(0, 0, hdr)
for i, x in enumerate(ROWS): REG.write_row(1+i, 0, ["" if v is None else v for v in x[:31]])
REG.hide(); REG.protect()
# columna emisión -> columna actual
pairs = [("A","A"),("B","B"),("C","C"),("D","O"),("E","P"),("F","Q"),("G","E"),("H","R"),("I","S"),("J","T"),("K","U"),("L","H"),
         ("M","V"),("N","W"),("O","X"),("P","Y"),("Q","Z"),("R","AA"),("S","AB"),("U","AC"),("V","AF"),("W","AD")]
num_pairs = [("X","D"),("Y","AE"),("Z","F"),("AA","G"),("AB","J"),("AC","K"),("AD","L")]
parts = [f"SUMPRODUCT(--({D}!{c}6:{c}{last}&\"\"='Registro emisión'!{o}2:{o}{N+1}&\"\"))={N}" for o, c in pairs]
parts += [f"ABS(SUM({D}!{c}6:{c}{last})-SUM('Registro emisión'!{o}2:{o}{N+1}))<0.000001" for o, c in num_pairs]
parts += [f"{P['dva']}={ctl['B19'].value}", f"{P['dvf']}={ctl['B20'].value}", f"{P['fases']}={ctl['B22'].value}"]
CRI.write_formula(COTEJO[0], COTEJO[1], f'=IF(AND({",".join(parts)}),"COINCIDE","DIFIERE: vuelva a emitir")', cell(bold=True))
status_cf(CRI, f"B{COTEJO[0]+1}")

# ---------------- MEMORIAS ----------------
title(MEM, "Memorias de cálculo", "Ecuación, sustitución y criterio por circuito. Definiciones generales en Criterios y trazabilidad.", "F")
for c_, w in zip("ABCDEF", [24, 34, 52, 12, 8, 22]): MEM.set_column(f"{c_}:{c_}", w)
r = 3; breaks = []
for i in range(N):
    e = 6 + i; d = f"{D}!"; g = lambda L: f"{d}{L}{e}"
    fx = lambda L, n=2: f"FIXED({g(L)},{n})"
    if i and i % 2 == 0: breaks.append(r)
    MEM.set_row(r, 22)
    MEM.merge_range(r, 0, r, 4, "", F(bold=True, font_size=12, font_color="white", bg_color=NAVY, indent=1))
    MEM.write_formula(r, 0, f'={g("A")}&"  ·  "&{g("B")}&"  ·  "&{g("C")}&" · "&{g("E")}&" V"', F(bold=True, font_size=12, font_color="white", bg_color=NAVY, indent=1))
    MEM.write_formula(r, 5, f'={g("M")}', F(bold=True, align="center", bg_color=LIGHT)); status_cf(MEM, f"F{r+1}")
    r += 1
    MEM.write_row(r, 0, ["Magnitud", "Ecuación", "Sustitución numérica", "Resultado", "Unidad", "Criterio"], HEAD); r += 1
    rows_ = [
        ("Potencia activa", "P = n × Pu", f'={g("O")}&" × "&{g("P")}', f'={g("D")}', "W", None, "0"),
        ("Potencia aparente", "S = P / fp", f'={g("D")}&" / "&{g("Q")}', f'={g("AE")}', "VA", None, "0.0"),
        ("Corriente", "I = S / (V·√3 si es 3F)", f'={fx("AE",1)}&" / ("&{g("E")}&IF({g("C")}="ABC"," × √3","")&")"', f'={g("F")}', "A", None, "0.00"),
        ("Corriente de diseño", "Ib = I × factor", f'={fx("F")}&" × "&IF({g("R")}=1,"1,25 (continua)","1,00")', f'={g("G")}', "A", f'=IF({g("G")}<={g("H")},"Cumple Ib ≤ In="&{g("H")}&" A","NO CUMPLE Ib ≤ In")', "0.00"),
        ("Ampacidad corregida", "Iz = mín(tope; Itab·Ft·Fg)", f'="mín("&IF(ISNUMBER({g("Y")}),{g("Y")},"sin tope")&"; "&{g("V")}&" × "&{g("W")}&" × "&{g("X")}&")"', f'={g("J")}', "A", f'=IF({g("H")}<={g("J")},"Cumple In ≤ Iz","NO CUMPLE In ≤ Iz")', "0.00"),
        ("Caída en el ramal", "ΔV = k·I·L·(R cosφ+X senφ)/(10V)", f'=IF({g("C")}="ABC","√3","2")&" × "&{fx("F")}&" × "&{g("S")}&" × ("&{g("T")}&" × "&{g("Q")}&" + "&{g("U")}&" × "&FIXED(SIN(Calc!A{i+2}),3)&") / (10 × "&{g("E")}&")"', f'={g("K")}', "%", f'=IF({g("K")}<={g("Z")},"Cumple ≤ "&{g("Z")}&" %","NO CUMPLE ≤ "&{g("Z")}&" %")', "0.00"),
        ("Caída acumulada", "ΔVt = ΔV alim. + ΔV", f'=FIXED({P["dvf"]},2)&" + "&{fx("K")}', f'={g("L")}', "%", f'=IF({g("L")}<=5,"Cumple ≤ 5 %","NO CUMPLE ≤ 5 %")', "0.00"),
        ("Poder de corte", "Icu ≥ Icc", f'={g("AB")}&" kA frente a "&{g("AA")}&" kA"', f'={g("AB")}-{g("AA")}', "kA", f'=IF({g("AA")}<={g("AB")},"Cumple (datos ficticios)","NO CUMPLE")', "0.0"),
    ]
    first = r
    for name, eq, sub, res, unit, crit, num in rows_:
        MEM.write(r, 0, name, cell(bold=True)); MEM.write(r, 1, eq, cell()); MEM.write_formula(r, 2, sub, cell())
        MEM.write_formula(r, 3, res, cell(num, bold=True, font_color=TEAL)); MEM.write(r, 4, unit, cell())
        if crit: MEM.write_formula(r, 5, crit, cell())
        else: MEM.write(r, 5, "", cell())
        r += 1
    status_cf(MEM, f"F{first+1}:F{r}")
    interp = (f'="Margen de protección: "&FIXED({g("H")}-{g("G")},2)&" A. Reserva de caída: "&FIXED({g("Z")}-{g("K")},2)&" puntos. "&'
              f'IF({g("AD")}="REVISAR","Memoria exige revisar placa, arranque y protección de motor.",IF(Calc!N{i+2}=1,"Sensible al supuesto: si la carga fuera continua, Ib superaría In.","Mantiene Ib ≤ In aun como carga continua."))&IF({g("N")}="INCOMPLETOS"," Falta verificar PE.","")')
    MEM.write(r, 0, "Interpretación", F(bold=True))
    MEM.merge_range(r, 1, r, 5, "", WRAP); MEM.write_formula(r, 1, interp, WRAP); MEM.set_row(r, 26)
    r += 2
MEM.set_h_pagebreaks(breaks); MEM.freeze_panes(2, 0); setup(MEM, f"A1:F{r}")

# ---------------- DASHBOARDS Y ANÁLISIS ----------------
title(ANA, "Dashboards y análisis", "Selectores y escenarios en las celdas amarillas", "L")
ANA.set_column("A:A", 2); ANA.set_column("B:B", 20); ANA.set_column("C:L", 12.5)
SEL = F(bg_color="#FEF9C3", font_color="#0000FF", bold=True, border=1, border_color=AMBER, align="center")
cats = f"={D}!$A$6:$A${last}"
ANA.merge_range("B4:L4", "1. Comparar una variable entre circuitos", SEC)
ANA.write("B5", "Variable", F(bold=True))
opts = {"Corriente de diseño Ib (A)": "G", "Potencia activa (W)": "D", "Potencia aparente (VA)": "AE", "Caída total (%)": "L", "Ampacidad Iz (A)": "J", "Longitud (m)": "S"}
ANA.merge_range("C5:E5", "Corriente de diseño Ib (A)", SEL)
ANA.data_validation("C5", {"validate": "list", "source": list(opts)})
ANA.write_row("B7", ["Circuito", "Valor"], HEAD)
for i in range(N):
    e = 6+i; n = 7+i
    ch_ = ",".join(f'IF($C$5="{k}",{D}!{v}{e}' for k, v in opts.items())
    ANA.write_formula(n, 1, f"={D}!A{e}", cell()); ANA.write_formula(n, 2, f'={ch_},""{")"*len(opts)}', cell("#,##0.00"))
c1 = chart("column", "Variable seleccionada por circuito", size=(700, 260))
series(c1, "Valor", f"={A}!$B$8:$B$14", f"={A}!$C$8:$C$14", TEAL, "#,##0.0")
ANA.insert_chart("E7", c1, {"x_offset": 10})
ANA.merge_range("B22:E22", "2. Comparar dos circuitos", SEC)
ANA.write("B23", "Circuitos", F(bold=True)); ANA.write("C23", "C-02", SEL); ANA.write("D23", "C-06", SEL)
ANA.data_validation("C23:D23", {"validate": "list", "source": cats})
ANA.write("E23", "Diferencia", HEAD)
for j, (lab, L_) in enumerate([("Potencia (W)", "D"), ("Corriente (A)", "F"), ("Ib (A)", "G"), ("Protección (A)", "H"), ("Iz (A)", "J"), ("ΔV total (%)", "L"), ("Estado", "M")]):
    n = 24+j
    ANA.write(n-1, 1, lab, cell(bold=True))
    for k, cc in enumerate("CD"):
        ANA.write_formula(n-1, 2+k, f'=INDEX({col(L_)},MATCH({cc}$23,{col("A")},0))', cell("#,##0.00"))
    if L_ != "M": ANA.write_formula(n-1, 4, f"=IFERROR(C{n}-D{n},\"\")", cell("+#,##0.00;-#,##0.00;0"))
status_cf(ANA, "C30:D30"); ANA.set_row(29, 26); ANA.conditional_format("C30:D30", {"type": "no_blanks", "format": wb.add_format({"font_size": 8})})
for c_ in "CD": ANA.write_formula(f"{c_}30", f'=INDEX({col("M")},MATCH({c_}$23,{col("A")},0))', cell(text_wrap=True, align="center", font_size=8))
ANA.merge_range("B32:L32", "3. Escenario hipotético (no modifica el diseño)", SEC)
ANA.merge_range("B33:L33", "Aplica los factores a todos los circuitos. Conserva protección y conductor actuales.", NOTE)
for n, lab, val, dv in [(34, "¿Todas continuas?", "Sí", {"validate": "list", "source": ["Sí", "No"]}),
                        (35, "Factor de longitud", 1, {"validate": "decimal", "criteria": "between", "minimum": 0.5, "maximum": 3}),
                        (36, "Factor de carga", 1, {"validate": "decimal", "criteria": "between", "minimum": 0.5, "maximum": 2})]:
    ANA.write(f"B{n}", lab, F(bold=True)); ANA.write(f"C{n}", val, SEL); ANA.data_validation(f"C{n}", dv)
ANA.write_row("B38", ["Circuito", "Ib base (A)", "Ib escen. (A)", "In (A)", "ΔVt base (%)", "ΔVt escen. (%)", "Resultado escen."], HEAD)
for i in range(N):
    e = 6+i; n = 39+i; q = i+2
    for j, (f_, num) in enumerate([(f"={D}!A{e}", "General"), (f"={D}!G{e}", "0.00"), (f"=Calc!H{q}", "0.00"), (f"={D}!H{e}", "0"),
                                    (f"={D}!L{e}", "0.00"), (f"=Calc!J{q}", "0.00"), (f"=Calc!K{q}", "General")]):
        ANA.write_formula(n-1, 1+j, f_, cell(num))
status_cf(ANA, "H39:H45")
S = lambda L_: f"={A}!${L_}$39:${L_}$45"
c2 = chart("column", "Ib del escenario frente a la protección", yt="A", legend=True, size=(520, 270))
series(c2, "Ib base", S("B"), S("C"), TEAL); series(c2, "Ib escenario", S("B"), S("D"), "#D97706"); series(c2, "Protección In", S("B"), S("E"), NAVY)
ANA.insert_chart("B47", c2)
c3 = chart("column", "Caída acumulada: base y escenario", yt="%", legend=True, size=(520, 270))
series(c3, "Base", S("B"), S("F"), TEAL); series(c3, "Escenario", S("B"), S("G"), "#D97706")
lim = chart("line", ""); ANA.write_column("M39", [5]*N, F(font_color="white"))
lim.add_series({"name": "Límite 5 %", "categories": S("B"), "values": S("M"), "line": {"color": RED, "dash_type": "dash"}})
c3.combine(lim); ANA.insert_chart("G47", c3, {"x_offset": 40})
ANA.merge_range("G22:L22", "4. Balance de fases", SEC)
ANA.write_row("G23", ["Fase", "Corriente (A)", "Desviación"], HEAD)
for j in range(3):
    ANA.write_formula(23+j, 6, f"=Calc!A{12+j}", cell()); ANA.write_formula(23+j, 7, f"=Calc!B{12+j}", cell("0.00")); ANA.write_formula(23+j, 8, f"=Calc!C{12+j}", cell("+0.0%;-0.0%"))
ANA.write("G27", "Neutro (A)", cell()); ANA.write_formula("H27", "=Calc!B15", cell("0.00"))
ANA.write("G28", "Desbalance", cell(bold=True)); ANA.write_formula("H28", "=Calc!B16", cell("0.00%", bold=True))
c4 = chart("column", "Desviación del promedio", size=(270, 185))
series(c4, "Desviación", f"={A}!$G$24:$G$26", f"={A}!$I$24:$I$26", "#D97706", "+0%;-0%")
c4.set_y_axis({"num_format": "0%", "min": -0.3, "max": 0.3}); c4.set_x_axis({"label_position": "low", "num_font": {"size": 8}})
ANA.insert_chart("J23", c4, {"x_offset": 5})
ANA.set_h_pagebreaks([31]); setup(ANA, "A1:L61")

# ---------------- DIAGRAMAS Y FIGURAS ----------------
title(FIG, "Diagramas y figuras", "Galería técnica. Esquemas conceptuales sin escala salvo indicación.", "Q")
FIG.set_column("A:H", 10.3); FIG.set_column("I:I", 2); FIG.set_column("J:Q", 10.3)
BW, BH = 590, 340
def card(idx, fid, name, desc, unit, refs, img=None, ch=None):
    k = idx - 1; row = 46 + (k//2)*23; c0 = 0 if k % 2 == 0 else 9
    FIG.merge_range(row, c0, row, c0+7, f"{fid}  ·  {name}", F(bold=True, font_size=11, font_color="white", bg_color=NAVY, indent=1))
    if img:
        data = ZIP.read(f"xl/media/{img}"); im = Image.open(io.BytesIO(data)).convert("RGBA")
        bg = Image.new("RGBA", im.size, "white"); bg.alpha_composite(im); b = io.BytesIO(); bg.convert("RGB").save(b, "PNG", dpi=(96, 96))
        s = min(BW/im.width, BH/im.height)
        FIG.insert_image(row+1, c0, img, {"image_data": b, "x_scale": s, "y_scale": s, "x_offset": int((BW-im.width*s)/2)+4, "y_offset": 6, "description": name})
    else:
        ch.set_size({"width": BW, "height": BH}); FIG.insert_chart(row+1, c0, ch, {"x_offset": 4, "y_offset": 6})
    FIG.merge_range(row+19, c0, row+20, c0+7, desc, WRAP)
    FIG.merge_range(row+21, c0, row+21, c0+7, f"Unidad/escala: {unit}  |  Relacionado: {refs}", NOTE)
cards = []
cards.append(("U-01", "Diagrama unifilar", "TP-01 y siete ramales. Imagen de la emisión BC423DEF: no cambia al editar los datos.", "sin escala", "Memorias C-01 a C-07", "figura1.png", None))
cards.append(("SPT-01", "Planta de la malla de tierra", "20 × 12 m, retícula 5 × 4 m, 140 m de conductor, 20 nodos, sin varillas. Resistencia y tensiones pendientes.", "m", "Criterios: pendientes", "figura2.png", None))
cards.append(("FV-CC", "Arreglo fotovoltaico CC", "2 MPPT × 2 cadenas × 10 módulos de 500 W. Voc en frío 545 V frente a 600 V declarados.", "esquema funcional", "PDF pág. 8", "figura3.png", None))
cards.append(("FV-CA", "Enlace CA del inversor", "QFV 80 A hacia TP-01. Entrega aprobada declarada 8 kW frente a inversor de 18 kW: conciliar.", "esquema funcional", "PDF pág. 9", "figura4.png", None))
c = chart("column", "Margen de selectividad QG / ramal", yt="ms")
series(c, "Margen mínimo", ref("A", T_SEL), ref("B", T_SEL), TEAL, "0")
l = chart("line", ""); l.add_series({"name": "Objetivo 40 ms", "categories": ref("A", T_SEL), "values": ref("D", T_SEL), "line": {"color": RED, "dash_type": "dash"}}); c.combine(l)
c.set_legend({"position": "bottom"})
cards.append(("PRO-01", "Selectividad por circuito", "Sustituye siete curvas casi idénticas por su margen mínimo. Curvas didácticas; no acredita selectividad total.", "ms", "Criterios: SIM-SEL-01 a 07", None, c))
c = wb.add_chart({"type": "scatter", "subtype": "straight_with_markers"})
c.set_title({"name": "Disparo de larga duración I²t", "overlay": False, "name_font": {"size": 11}})
for lab, L_, colr in [("Mínimo", "B", TEAL), ("Máximo", "C", "#D97706")]:
    c.add_series({"name": lab, "categories": ref("D", T_LSI), "values": ref(L_, T_LSI), "line": {"color": colr}, "marker": {"type": "circle", "size": 6, "fill": {"color": colr}, "border": {"color": colr}}})
c.set_x_axis({"name": "A (log)", "log_base": 10, "min": 100, "max": 1000}); c.set_y_axis({"name": "s (log)", "log_base": 10, "min": 1, "max": 1000}); c.set_legend({"position": "bottom"})
cards.append(("PRO-02", "MicroLogic 5.0P / 6.0P", "Ir 100 A, tr 8 s. Solo larga duración, según la ficha citada en el PDF (no verificada aquí).", "A y s, log-log", "PDF pág. 18", None, c))
c = chart("column", "Aportes a cortocircuito en TP-01", yt="kA")
series(c, "kA", ref("A", T_ICC), ref("B", T_ICC), TEAL, "0.00")
cards.append(("CC-01", "Aportes de red y FV", "Suma fasorial declarada 6,203 kA; Icc declarada del tablero 12 kA y corte 15 kA.", "kA", "PDF pág. 19", None, c))
c = chart("column", "IEC 60909: corrientes máximas y mínimas", yt="kA", legend=True)
series(c, "Máximo", ref("A", T_IEC), ref("B", T_IEC), NAVY); series(c, "Mínimo", ref("A", T_IEC), ref("C", T_IEC), TEAL)
cards.append(("CC-02", "Equivalentes IEC 60909", "Ejemplo didáctico a 400 V / 50 Hz. No representa este suministro.", "kA eficaces", "PDF pág. 20", None, c))
c = chart("column", "Energía incidente y umbral de aviso", yt="J/cm²", legend=True)
series(c, "Normal", ref("A", T_ARC), ref("B", T_ARC), TEAL, "0.00"); series(c, "Reducida", ref("A", T_ARC), ref("C", T_ARC), "#D97706", "0.00")
l = chart("line", ""); l.add_series({"name": "Aviso 5 J/cm²", "categories": ref("A", T_ARC), "values": ref("D", T_ARC), "line": {"color": RED, "dash_type": "dash"}}); c.combine(l)
cards.append(("ARC-01", "Arco eléctrico", "Dos estudios con supuestos distintos; no sumar ni mezclar. No define EPP ni autoriza trabajos.", "J/cm²", "PDF págs. 19 y 20", None, c))
c = chart("column", "Selectividad energética de fusibles", yt="A²s")
series(c, "A²s", ref("A", T_FUS), ref("B", T_FUS), TEAL, "#,##0")
cards.append(("PRO-03", "Comparación I²t de fusibles", "Despeje 3.000 frente a prearco 5.000 A²s. Falta la referencia que garantice los límites.", "A²s", "PDF pág. 18", None, c))
cards.append(("SPCR-01", "Esfera rodante", "R 50 m, punta de 5 m, alcance 11,84 m. Modelo de cubierta plana idealizada.", "m", "PDF pág. 17", "figura12.png", None))
cards.append(("SPCR-02", "Captación en 3D", "4 puntas de 6 m, cubierta 24 × 16 m, margen 9,33 m. No verifica ataques laterales.", "m", "PDF págs. 21 y 22", "figura19.png", None))
# El unifilar ocupa el ancho completo para que sea legible
FIG.merge_range("A4:Q4", "U-01  ·  Diagrama unifilar", F(bold=True, font_size=11, font_color="white", bg_color=NAVY, indent=1))
FIG.insert_image("D5", "figura1.png", {"image_data": io.BytesIO(ZIP.read("xl/media/figura1.png")), "x_scale": 1.02, "y_scale": 1.02, "x_offset": 30, "y_offset": 4, "description": "Diagrama unifilar U-01"})
FIG.merge_range("A43:Q43", cards[0][2], WRAP)
FIG.merge_range("A44:Q44", f"Unidad/escala: {cards[0][3]}  |  Relacionado: {cards[0][4]}", NOTE)
for i, cd in enumerate(cards[1:], 1): card(i, *cd[:5], img=cd[5], ch=cd[6])
FIG.set_h_pagebreaks([45] + [46 + 46*k for k in (1, 2)]); setup(FIG, f"A1:Q{46+23*6}"); FIG.fit_to_pages(0, 0); FIG.set_print_scale(68)

# ---------------- RESUMEN EJECUTIVO ----------------
RES.hide_gridlines(2); RES.set_column("A:A", 2); RES.set_column("B:M", 11.2); RES.set_column("N:N", 2)
RES.set_row(0, 34); RES.set_row(1, 20)
logo = convert_from_path(PDF, dpi=200, first_page=1, last_page=1)[0]
w, h = logo.size; logo = logo.crop((int(w*.055), int(h*.05), int(w*.235), int(h*.087)))
b = io.BytesIO(); logo.save(b, "PNG", dpi=(96, 96))
RES.merge_range("B1:C2", ""); RES.insert_image("B1", "logo.png", {"image_data": b, "x_scale": 140/logo.width, "y_scale": 140/logo.width, "y_offset": 18, "x_offset": 4})
RES.merge_range("D1:M1", "Diseño eléctrico residencial · Resumen ejecutivo", F(bold=True, font_size=18, font_color="white", bg_color=NAVY, indent=1))
RES.merge_range("D2:M2", ctl["B2"].value, F(font_size=11, font_color="white", bg_color=TEAL, indent=1))
for c0, c1_, lab, val in [("B", "D", "CÓDIGO / REVISIÓN", "AY-D01 · Rev. 02"), ("E", "G", "FECHA DE EMISIÓN", "2/1/2027"), ("H", "I", "EMISIÓN", "86FF3FC4")]:
    RES.merge_range(f"{c0}4:{c1_}4", lab, F(font_size=8, font_color=GRAY))
    RES.merge_range(f"{c0}5:{c1_}5", val, F(bold=True, font_size=11))
RES.merge_range("J4:M4", "ESTADO GENERAL", F(font_size=8, font_color=GRAY))
RES.merge_range("J5:M5", "", F())
RES.write_formula("J5", '=IF(Calc!B20>0,"REVISAR · PREDISEÑO",IF(Calc!B21>0,"PENDIENTE · PREDISEÑO","PREDISEÑO CON PENDIENTES"))', F(bold=True, font_size=12, align="center"))
status_cf(RES, "J5")
def kpi(row, c0, label, formula, num, note, accent=TEAL):
    RES.merge_range(row, c0, row, c0+2, label, F(font_size=8, bold=True, font_color=GRAY, bg_color=LIGHT, top=5, top_color=accent, indent=1))
    RES.merge_range(row+1, c0, row+1, c0+2, "", F())
    RES.write_formula(row+1, c0, formula, F(num_format=num, bold=True, font_size=22, font_color=NAVY, bg_color=LIGHT, indent=1, align="left"))
    RES.merge_range(row+2, c0, row+2, c0+2, "", F())
    f = F(font_size=8, font_color=GRAY, bg_color=LIGHT, indent=1)
    if note.startswith("="): RES.write_formula(row+2, c0, note, f)
    else: RES.write(row+2, c0, note, f)
for row in (7, 11): RES.set_row(row, 30)
kpi(6, 1, "POTENCIA ACTIVA CONECTADA", f'=SUM({col("D")})/1000', '0.00 "kW"', "Sin factor de demanda")
kpi(6, 4, "SUMA DE CARGAS APARENTES", f'=SUM({col("AE")})/1000', '0.00 "kVA"', "Suma aritmética")
kpi(6, 7, "CORRIENTE MÁXIMA DE FASE", "=MAX(Calc!B12:B14)", '0.00 "A"', '="Fase "&IF(Calc!B12=MAX(Calc!B12:B14),"A",IF(Calc!B13=MAX(Calc!B12:B14),"B","C"))')
kpi(6, 10, "DESBALANCE DE CORRIENTE", "=Calc!B16", "0.00%", "Sin límite declarado en el proyecto", "#D97706")
kpi(10, 1, "CRIBADO FAVORABLE PARCIAL", f'=Calc!B19&" de "&COUNTA({col("A")})', "General", "No equivale a aprobado")
kpi(10, 4, "CIRCUITOS POR REVISAR", "=Calc!B20", "0", f'="Pendientes de cálculo: "&Calc!B21&" · No evaluados: "&Calc!B22', "#D97706")
kpi(10, 7, "CIRCUITOS CON DATOS COMPLETOS", f'=COUNTIF({col("N")},"COMPLETOS")&" de "&COUNTA({col("A")})', "General", f'="Calculados: "&COUNT({col("K")})', "#D97706")
kpi(10, 10, "MAYOR CAÍDA ACUMULADA", f'=MAX({col("L")})', '0.00 "%"', "Límite alimentador + ramal: 5 %")
c = chart("bar", "Distribución de la potencia instalada", xt="W", size=(495, 260))
series(c, "W", cats, f"={D}!$D$6:$D${last}", TEAL, "#,##0"); c.set_y_axis({"reverse": True, "num_font": {"size": 8}})
RES.insert_chart("B15", c)
c = chart("column", "Corriente por fase", yt="A", size=(495, 260))
series(c, "A", "=Calc!$A$12:$A$14", "=Calc!$B$12:$B$14", NAVY, "0.0")
RES.insert_chart("H15", c, {"x_offset": 8})
RES.merge_range("B29:E29", "Resultado por estado", SEC)
RES.merge_range("G29:M29", "Hallazgos y acciones", SEC)
c = wb.add_chart({"type": "doughnut"})
c.add_series({"categories": "=Calc!$A$19:$A$22", "values": "=Calc!$B$19:$B$22", "points": [{"fill": {"color": x}} for x in (TEAL, "#D97706", "#94A3B8", "#CBD5E1")], "data_labels": {"value": True, "num_format": "0;;;", "font": {"color": "white", "bold": True}}})
c.set_legend({"position": "bottom"}); c.set_title({"none": True}); c.set_hole_size(58); c.set_size({"width": 325, "height": 300}); c.set_chartarea({"border": {"none": True}})
RES.insert_chart("B30", c)
finds = [
    ("ALTA", f'=IF(Calc!B20=0,"Ningún circuito marcado para revisar.",Calc!B20&" circuito(s) por revisar: "&INDEX({col("A")},MATCH("REVISAR",{col("M")},0))&IF(Calc!B20>1," y otros","")&". Confirmar placa, arranque y protección.")'),
    ("ALTA", "Puesta a tierra sin resistencia, contacto, conductor ni elevación de potencial. Completar estudio y mediciones."),
    ("ALTA", "FV: inversor de 18 kW frente a 8 kW aprobados en el caso. Conciliar antes de emitir."),
    ("MEDIA", '="Sensibilidad: "&SUM(Calc!N2:N8)&" circuito(s) superarían In si fueran carga continua. Confirmar régimen de uso."'),
    ("MEDIA", f'="Datos incompletos en "&COUNTIF({col("N")},"INCOMPLETOS")&" circuito(s): verificar conductor PE."'),
    ("MEDIA", '="Desbalance de "&FIXED(Calc!B16*100,2)&" %. Evaluar redistribución de cargas entre fases."'),
    ("NOTA", "Anexos IEC 60909 e IEEE 1584 usan 400 V: no aplican a este suministro sin recalcular."),
]
for i, (lvl, txt) in enumerate(finds):
    n = 29 + i
    RES.set_row(n, 34)
    bg = {"ALTA": "#FEF3C7", "MEDIA": "#FFFBEB", "NOTA": LIGHT}[lvl]
    RES.write(n, 6, lvl, F(bold=True, font_size=8, align="center", bg_color=bg, font_color=AMBER if lvl != "NOTA" else GRAY))
    RES.merge_range(n, 7, n, 12, "", F())
    f = F(text_wrap=True, bottom=1, bottom_color="#E2E8F0", indent=1)
    if txt.startswith("="): RES.write_formula(n, 7, txt, f)
    else: RES.write(n, 7, txt, f)
RES.merge_range("B41:M42", "SIMULACIÓN didáctica con datos ficticios. Prediseño sujeto a verificación profesional; no autoriza construcción ni certifica cumplimiento. Los hallazgos fijos de anexos provienen del PDF rev. 02.", NOTE)
setup(RES, "A1:N42", tall=1)
RES.activate()
wb.set_properties({"title": "AYORK AY-D01 rev. 02", "company": "AYORK"})
wb.close()

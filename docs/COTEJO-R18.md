# AYORK 2.0 · Cotejo de Excel, memoria y unifilar

## Emitir los tres documentos

1. Abre el mismo respaldo JSON en AYORK. Revisa tensión de suministro, calibre, corriente de protección, fuentes de los parámetros y revisión documental.
2. En **Informes**, usa **Excel del proyecto (.xlsx)**, **Imprimir memoria** y la descarga de cada lámina del unifilar. El identificador junto a la revisión coincide con el de **Control** en el libro. Identifica la versión del cuadro y los datos principales del unifilar. Sirve para detectar cambios de esos datos y no tiene función de firma profesional.
3. Consulta **Circuitos**, donde Excel calcula W, VA, corriente nominal, corriente para dimensionamiento de carga continua, ampacidad, caída y contraste de recorrido. **Emitido** contiene los valores de referencia del expediente. **Control** marca diferencias después de recalcular. Si cambia el proyecto, vuelve a generar los tres documentos desde AYORK. Las ediciones en Excel no modifican el proyecto de AYORK.
4. Para el estudio independiente de tableros y demanda usa **AYORK-Plantilla.xlsx**. **AYORK-Ejemplo.xlsx** conserva el caso anterior Los Robles, con varios tableros. El expediente de cotejo se identifica por separado como **Vivienda Unifamiliar Ejemplo — Montería**.

## Correcciones en las dos plantillas

| Referencia | Cambio |
|---|---|
| RETIE 40284 de 2026, Libro 3, título 26 f | Inicio incorpora caída de acometida hasta el dispositivo de corte y su soporte. Se verifica el límite del 3 %. Tableros conserva el límite combinado del 5 % para alimentador y ramal a plena carga de diseño. Los datos ausentes dejan el control pendiente. |
| NTC 2050 segunda actualización, 220.54 y 220.55 | Para una secadora se toma el mayor valor entre 5 000 VA y la placa registrada. Para una estufa doméstica de hasta 12 kW se conserva la menor cifra entre la carga registrada y 8 kW. Para varios equipos, estufas de mayor potencia o datos incompletos, el estudio pide cálculo específico y deja en blanco la demanda total y la selección que depende de ella. |
| NTC 2050 segunda actualización, 210.8 | El indicador de zona húmeda sirve para orientar la revisión. Debe comprobarse la ubicación reglamentaria, la tensión y la protección correspondiente. |
| NTC 2050 segunda actualización, 220.50 y art. 430 | Los motores requieren revisión específica. Se conservan los cálculos preliminares del ramal, y se suprime el subtotal de demanda del tablero hasta revisar las condiciones de aplicación. |

El cotejo del expediente toma cargas conectadas. Los métodos de demanda estándar u opcional, las excepciones de ampacidad y protección, el PE definitivo, el cortocircuito, la selectividad y los estudios especiales conservan su revisión propia. Debe confirmarse el régimen normativo aplicable al proyecto.

## Evidencia reproducible

- Ejecuta `node tests/reconciliation.cjs` con Node, Playwright y Chrome. Abre el caso de Montería, descarga un XLSX desde el botón de Informes, revisa los datos visibles por circuito, exporta PDF y SVG, y comprueba que el identificador cambie al modificar una carga.
- El libreto `tests/verify-excel.ps1` recalcula los tres libros en Excel de escritorio y comprueba valores por circuito y las transiciones de los avisos. Usa una carpeta desechable para conservar las copias entregadas.
- El expediente de muestra incluye siete circuitos, con conexiones fase–neutro, fase–fase y trifásica. Total conectado de **12 150 W** y **13 225,416 VA**.
- Se conservan los módulos previos y el paquete de instrucciones v7. La comprobación de ausencia de errores de cálculo de Excel se limita a los estados y casos ejecutados. No equivale a validar cada aplicación posible de cada fórmula.

[RETIE 40284 de 2026, Libro 3, p. 144](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=144) · [Portal oficial del RETIE](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-tecnico-de-instalaciones-electricas-retie/) · [ICONTEC, NTC 2050 segunda actualización](https://www.icontec.org/wp-content/uploads/2022/06/Huella-Confianza-ED1-2021.pdf#page=17)


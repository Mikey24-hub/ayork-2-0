# AYORK 2.0 · Revisión RETIE 2026

**30 de diciembre de 2026 · Revisión 13 · Prediseño · Revisión profesional pendiente**

Aplicar a una copia del proyecto. Conservar el original y los anexos. El avance mide documentación. El diseñador competente debe verificar el régimen, validar cálculos y planos con los datos reales, identificar su matrícula y firmar la revisión correspondiente. Las alertas y el porcentaje de avance no autorizan construcción ni energización.

## Cómo comprobar un proyecto

1. En Proyecto, documentar fecha de inicio, soporte, tipo de instalación, riesgos y exclusiones motivadas. Verificar el alcance de acreditación del organismo de inspección y la transición. Para obras iniciadas desde el 1 de enero de 2026 no procede inspección bajo Resolución 90708 de 2013. Conservar acta o contrato para sustentar inicios anteriores.
2. Ingresar cargas, fases, longitudes y factores de potencia de placa. Justificar la demanda. Sin sustento la aplicación conserva un escenario de carga conectada. Revisar por separado el método que corresponda al proyecto en Excel.
3. Sustentar las caídas a plena carga de diseño. La aplicación admite una acometida y un alimentador común a TP-01 mediante porcentajes de entrada. En redes con varios tableros reconstruir cada recorrido completo, incluidos tramos aguas arriba. El porcentaje de un ramal por sí solo es insuficiente.
4. Revisar neutro, PE, conductores y protecciones. Adjuntar estudios externos. En Solar FV registrar el escenario en la memoria y volver a registrarlo si cambia la ficha de fabricante.
5. Abrir la memoria, contrastar el unifilar con el tablero y revisar las alertas. Identificar cambios por revisión. En Excel consultar Panel, Cargas AB, Tableros T/U/X, Multifamiliar B38/B39 y Verificaciones. Corregir filas inválidas antes de usar totales, pues pueden quedar excluidas. No mezclar los resultados de los ejemplos web y Excel, que usan datos distintos.

## Matriz de control parcial

|Control|Entradas y operación|Referencia y límite|
|---|---|---|
|R13-01 · Demanda|W = cantidad × potencia unitaria. VA = W / FP. I = VA / V en circuito de dos hilos o VA / (√3 V) trifásico equilibrado.|Libro 3, 3.3.1.1. Revisar simultaneidad, cargas continuas y motores. NTC 2050, art. 220 según uso y condiciones.|
|R13-02 · Caída|ΔV % = k I L (R FP + X sen φ) / (10 V), L en m de ida, I en A, R y X en Ω/km, k = 2 o √3. Modelo de carga inductiva equilibrada.|Título 26 f. Acometida hasta corte ≤3 %. Alimentador más ramal ≤5 %. Comparar antes de redondear.|
|R13-03 · Conductores|Contrastar corriente de diseño y protección con la capacidad corregida por temperatura, agrupamiento y terminal. Neutro de referencia ≥1,73 I de fase para el supuesto trifásico no lineal del método IEEE. Revisar por separado la alternativa IEC con tercer armónico determinado.|3.27.1 f. Verificar instalación y datos de fabricante. En BT distinguir electrodo (250.66) y PE (250.122), artículos 3.12.2.2 y 3.12.2.3. Revisar aumentos de sección.|
|R13-04 · Protección|Comparar capacidad de corte e Icc prevista en el punto a la tensión aplicable. S de referencia = I en A × √t en s / k, resultado en mm².|3.27.2 y 3.27.3. Pendientes aportes de red y máquinas, curvas, selectividad, diferenciales, DPS y arco eléctrico.|
|R13-05 · Unifilar|Cotejar circuitos, conductores, neutro, PE, interruptor general y datos nominales del tablero con la revisión de obra.|3.17.8 y título 5. Confirmar identificación, fases, marca y características reales.|
|R13-06 · Solar FV|Voc frío = Ns × Voc STC × [1 + β (%/°C) × (T mínima − 25) / 100]. Marcar igualdad al máximo del inversor como falta de margen. Relación CC/CA 1,2 orientativa.|3.17.23 y 3.3.1 j. Evaluar el supuesto FNCER ≥10 kVA en potencia aparente. Pendientes ventana MPPT, corrientes de cadenas, fallas a tierra, seccionamiento, separación, señalización e interconexión.|
|R13-07 · Tierra|Conservar estudio de malla, resistividad, paso, contacto y transferencia con sus hipótesis. Consultar AYORK-IEEE80.md y registro_normativo.json.|3.12.1. Diferenciar tensión corporal y prospectiva. Requiere medición de campo y validación del modelo.|

## Evidencia

- Ejecutar desde la raíz con Node, Playwright y navegador instalado, mediante `node tests/retie.cjs`. Usar una carpeta de prueba para los archivos generados. Pasaron 22 controles, exportaciones PDF, SVG, DXF y XLS y vista móvil. El ejemplo de siete páginas deja dos avisos deliberados por neutro de 50 A frente a 51,9 A y Voc de 545 V igual al límite del inversor.
- Regresión local de navegador, avance, integración, operaciones, histórico, comunicaciones, instrumentos simulados, condición y gemelo. Sin intervención en equipos reales.
- Abrir Auditoria-AYORK.html en el paquete y buscar por hoja y celda. Se inventariaron 11.580 fórmulas del ejemplo y 11.581 de la plantilla. Cambiaron 299 por libro frente a la revisión anterior. De las 23.161, hubo 592 cotejos aritméticos coincidentes, 15.227 recálculos sin contraste independiente y 7.342 sin resultado en los escenarios. Se comprobaron los valores guardados y no se detectaron errores de celda. Se usó Artifact Tool, sin ejecución en Excel de escritorio. Quedan por validar los demás escenarios, la totalidad de las tablas y notas NTC 2050 y el recálculo nativo.
- Para cierre, el profesional responsable debe anotar nombre, matrícula, fecha, revisión, anexos y decisión sobre cada pendiente. Plantilla y ejemplo pendientes de aprobación.

## Fuentes

[Resolución 40284 de 2026, artículos 3 y 4](https://normograma.mintic.gov.co/mintic/compilacion/docs/resolucion_minminas_40284_2026.htm) · [Compilación del Ministerio](https://www.minenergia.gov.co/documents/16522/Resolucion-40284-23062026-compilada.pdf) · [Libro 3](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf) · [Título 26](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=143).
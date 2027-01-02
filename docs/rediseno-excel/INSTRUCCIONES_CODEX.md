# Tarea: integrar el nuevo Excel en el generador de AYORK

## Archivos de referencia (carpeta docs/rediseno-excel/)
- `AYORK-86FF3FC4_v2.xlsx`: resultado visual y funcional esperado.
- `generar_excel_ayork.py`: prototipo con la lógica, fórmulas, textos y diseño (Python, XlsxWriter).

## Antes de escribir código
1. Localiza el generador actual de Excel y de PDF, su lenguaje, librerías y pruebas.
2. Conserva el lenguaje del proyecto. No añadas un servicio Python solo para usar el prototipo.
3. Comprueba que la librería actual soporte fórmulas, tablas con filtros, validaciones, formato condicional, gráficos nativos, imágenes y configuración de impresión. Si no, propón la alternativa antes de cambiarla.

## El prototipo NO es código de producción
Lee una exportación anterior y el PDF, y tiene datos fijos. En la integración, todo debe salir del modelo de datos de la aplicación:
- fecha, código, revisión, identificadores y nombre del proyecto;
- número de circuitos (el prototipo supone 7 en rangos como 6:12, 39:45 y N2:N8);
- calibres (`AWG_PDF`), selectividad (`SEL_MS`, `SEL_A`) y demás estudios anexos;
- hallazgos, limitaciones, pendientes y descripciones de figuras;
- logo e imágenes, tomados de los recursos de la app.
Si un estudio o dato no existe, omite su gráfico, tarjeta y hallazgo. No inventes valores ni copies los del ejemplo.

## Hojas
1. Resumen ejecutivo (se abre primero): logo, identificación, estado, 8 KPI, gráficos de potencia y corriente por fase, estados y hallazgos.
2. Datos y cargas: una sola tabla filtrable, variables secundarias agrupadas y plegadas.
3. Memorias de cálculo: ecuación, sustitución, resultado, unidad, criterio e interpretación por circuito.
4. Dashboards y análisis: selector de variable, comparación de dos circuitos, balance de fases y escenario hipotético.
5. Diagramas y figuras: unifilar a ancho completo y el resto en dos columnas.
6. Criterios y trazabilidad: entradas de proyecto, normas, fórmulas, supuestos, pendientes, anexos y versiones.
Ocultas: cálculos auxiliares y registro de emisión.

## Criterio único de estados (Excel, panel web y PDF)
- FAVORABLE PARCIAL: Ib ≤ In ≤ Iz, ΔV ramal ≤ objetivo, acometida ≤ 3 %, alimentador + ramal ≤ 5 %, Icu ≥ Icc y soporte del recorrido registrado.
- REVISAR: incumple un criterio o la memoria registra REVISAR.
- PENDIENTE: falta un dato necesario.
- NO EVALUADO: no hay circuito.
- Datos COMPLETOS/INCOMPLETOS es independiente del estado (incluye calibre y PE).
Nunca mostrar "aprobado" ni 100 % de cumplimiento con pendientes. Quitar del PDF "circuitos válidos 7/7" y "avance 100 %".

## Requisitos
- Mantener fórmulas vivas y las funciones que ya existen.
- Gráficos nativos vinculados a celdas.
- Añadir pruebas con 1, 7 y 30 circuitos, sistema monofásico y trifásico, datos faltantes y sin anexos.
- Con los datos del ejemplo deben resultar: 12,15 kW; 13,225 kVA; fases 28,98 / 44,28 / 35,31 A; neutro 5,93 A; desbalance 22,35 %; 6 favorables parciales, 1 por revisar, 1 con datos completos.
- Abrir el archivo en Microsoft Excel sin avisos de reparación y revisar la impresión (pendiente de comprobar en el prototipo).
- Las demás especialidades quedan fuera de esta tarea: al final, lista cuáles existen en el repositorio y qué necesitaría cada una.
- Trabaja en una rama nueva y entrega un pull request; no publiques directo en la rama principal.

# AYORK 2.0 · Demanda residencial por tableros

## Uso

1. En Cuadro de cargas, abre **Demanda residencial por tableros · NTC 2050**. Registra los tableros con código, fases y área servida. La suma de áreas debe representar el alcance residencial sin duplicaciones. Admite cargas agrupadas del mismo equipo y exige distinguir los circuitos independientes al elaborar el plano definitivo.
2. Vincula cada circuito al tablero que lo alimenta. Clasifica alumbrado y tomas, circuitos de pequeños artefactos, lavandería, artefactos fijos elegibles, cocción, secadoras, motores individuales y otras cargas. Sustenta el inventario y verifica la capacidad y los circuitos mínimos exigibles de cada vivienda.
3. Para identificar motores, registra la corriente de plena carga aplicable conforme a 430.6(A) y su fuente. Para cocción, secadoras y artefactos fijos, registra los datos de placa y su soporte. Guarda el estudio.
4. Exporta **Excel del proyecto (.xlsx)**, la memoria y las láminas del unifilar en Informes. El esquema de distribución identifica la demanda general, las de cada tablero y los circuitos vinculados. Los ramales se desglosan en láminas separadas.

## Cálculo

| Concepto | Aplicación |
|---|---|
| Áreas y carga general | 220.12, 220.42 y 220.52. Se toma el mayor entre 33 VA/m² y la carga general registrada en cada tablero. Luego se añade el mayor entre el valor registrado y 1 500 VA para cada ramal de pequeños artefactos y lavandería documentado. El factor de 220.42 se aplica a la base de cada tablero o a la base agregada servida por la acometida. |
| Artefactos fijos | 220.53. Se aplica 75 % cuando hay al menos cuatro unidades elegibles bajo el mismo alimentador o acometida. Incluye únicamente inventario clasificado y sustentado como elegible. |
| Motores individuales | 220.50 y 430.6(A), 430.24. Se convierten a VA las corrientes de plena carga con la tensión y conexión registradas y se agrega una vez el 25 % del motor con mayor corriente dentro de cada alcance. Se conserva el incremento del 25 % para cargas no motrices continuas según su base. El total de VA no dimensiona conductores automáticamente. |
| Cocción doméstica | 220.55, columna C y notas 1 y 2. Se compara con la carga conectada. El aumento por encima de 12 kW se calcula en escalones del 5 % y trata la media fracción en sentido conservador. El caso particular de nota 3 es una opción normativa que esta versión no aplica. |
| Secadoras | 220.54. Se usa la placa compatible con la tensión, con mínimo de 5 000 VA por unidad. Se aplica la diversidad de la tabla consultada. La copia suministrada omite el intervalo 14–23. En ese intervalo se conserva el 100 % y se deja trazabilidad de la decisión. |
| Grupos trifásicos | Para varios equipos monofásicos de igual placa en pares de fases, se usa dos veces el máximo de unidades de un par y se lleva el resultado a VA equivalentes trifásicos multiplicando por 1,5. El ejemplo D5(a) permite contrastar la conversión para estufas. Los grupos heterogéneos quedan identificados con una reserva conservadora a placa máxima sin diversidad. |

El modelo supone tableros en paralelo bajo un suministro residencial común, sin transformadores ni tableros anidados. Un alcance trifásico se modela en estrella con neutro. La aplicación conserva el cálculo histórico por factor global para proyectos sin estudio por tableros. Las plantillas independientes R18 también se conservan y sus avisos de casos especiales siguen vigentes. El cálculo de esta etapa se entrega por el XLSX del proyecto, vinculado a la emisión de AYORK.

En el Excel, **Registro demanda** muestra la clasificación y las placas de cada circuito. **Demanda** recalcula a partir de los agregados por alcance exportados por AYORK. Para reasignar circuitos, cambiar número de unidades o modificar fase, actualiza el proyecto y vuelve a emitir. **Control** compara los resultados con la emisión. Al revisar un proyecto no se suman los subtotales ya diversificados de tableros para dimensionar la acometida.

Quedan sujetos a revisión el régimen aplicable del RETIE, las corrientes por fase y el neutro, armónicos, condiciones de instalación, protecciones, MCA de equipos combinados, motores de compresores herméticos, servicio intermitente y requisitos del operador. Los resultados y el esquema se identifican como prediseño.

## Pruebas

- `node tests/demand19.cjs` ejecuta las comprobaciones aritméticas y prueba la descarga de Excel y planos desde Chrome, la impresión de la memoria y la vista móvil. Genera los archivos `demanda19.xlsx`, `demanda19.pdf`, `demanda19.svg` y `prueba-demanda19.json` en el directorio de ejecución.
- `powershell -File tests/verify-demand19.ps1` recalcula el XLSX en Excel de escritorio y contrasta los tres alcances. Modifica temporalmente una base de demanda antes de cerrar el libro sin guardar.
- `node tests/reconciliation.cjs` confirma que el expediente R18 sigue funcionando al importarlo. Se conserva el caso de referencia de R17.

[RETIE 40284 de 2026, Libro 3, numeral 3.3.1.1](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=17) · [ICONTEC, NTC 2050 segunda actualización](https://www.icontec.org/wp-content/uploads/2022/06/Huella-Confianza-ED1-2021.pdf#page=17)


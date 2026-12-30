# AYORK 2.0 · Informe de revisión eléctrica y de software

**Colombia · 30 de diciembre de 2026 · Prediseño**

La revisión se centró en los dos HTML principales, los cálculos de puesta a tierra y las salidas que recibe el cliente. La base de comparación es el commit f0d255a1185dc87394b430fe16f84238d4a823f9 de la solicitud 6. Se revisaron los 19 archivos del paquete v4 como especificaciones. El instalador externo no se ejecutó. La rama principal y las credenciales se mantienen sin cambios.

## Uso sin instalación

Abre AYORK-2.0.html en Chrome. En **Puesta a tierra** pulsa **Reproducir** para ver el montaje. La demostración inicial no pasa al proyecto hasta elegir cargar el ejemplo. Para un trabajo real vacía el trazado del ejemplo y especifica los datos de la obra. El botón de vaciado conserva las lecturas y la longitud de varilla. Comprueba esos campos antes de continuar. Usa un proyecto nuevo para una obra diferente.

Guarda JSON antes de cambiar de archivo, equipo o dominio. El navegador conserva el estado por origen. En **Informes y exportación** selecciona papel A4 al 100 % y desactiva los encabezados del navegador.

## Matriz de revisión

| Función | Evidencia y alcance | Límite de uso |
|---|---|---|
| Registro Wenner | RETIE 3.12.4.1, ec. 6. La lectura de 2 m, 0,2 m y 10 Ω produce 125,664 Ω·m | Si b supera a/10 se bloquea la aproximación. Sin inversión de capas |
| Contacto | RETIE 3.12.1.g, tabla a. Con 0,5 s y sin recubrimiento, 81 V supera la referencia pública de 80 V. Columna ocupacional de 164 V bajo sus condiciones | Sin interpolación. Una comparación de tabla no acredita conformidad IEEE 80 |
| Conductor del electrodo | 3.12.2.2, ec. 4 y tabla a. Para cobre blando a 40 °C, 10 kA y 1 s se obtienen 35,4664 mm² antes de restricciones adicionales | Solo MT, AT y EAT y los tres casos de cobre indicados. No elige calibre comercial ni dimensiona la malla |
| Conductor de protección | 3.12.2.3. Se retiró la selección automática mediante una escala abreviada de interruptores | Contrastar PE de BT con tabla 250-122 de NTC 2050 segunda actualización. El conductor del electrodo de BT se trata en 3.12.2.2 |
| Resistencia del sistema | 3.12.3. Comparación de una lectura por finalidad y nivel. La estimación de varilla no alimenta el modelo de malla | El valor de referencia no acredita seguridad ni reemplaza las mediciones de 3.12.4 |
| Malla y cantidades | 16 × 12 m con 4 × 3 celdas. Cuatro tramos de 16 m más cinco de 12 m dan 124 m. Hay 20 nodos y 9,6 m verticales. Anillo de 56 m | Dimensiones y coordenadas en metros. No incluye puentes, cortes, obra, desperdicios ni conectores específicos |
| GPR | Con Ig de 500 A y Rg de 0,2 Ω aportadas por un estudio se obtienen 100 V en el modelo resistivo | No calcula Ig, Rg ni tensiones de malla, paso o transferencia. No equivale a tensión aplicada al cuerpo |
| Cargas y balance | Se conservan pruebas de corrientes mono y trifásicas, neutro equilibrado, caída de tensión y fases fijas. Se corrigió el tratamiento del tercer armónico del neutro | El usuario debe suministrar I₃ RMS. Sin certificación de demanda, tablas de conductores o coordinación |
| Fotovoltaica y canalizaciones | Se controlan entradas y se elimina la sugerencia de cadenas basada en un inversor genérico de 450 V | Validar fichas técnicas, temperaturas, límites del inversor, dimensiones y excepciones |
| Iluminación, rayos y presupuesto | El flujo medio requiere entradas completas. Se retiró el índice que sugería un DPS a partir de dos datos y los importes automáticos sin cotización | Pendientes estudio fotométrico, análisis de riesgo y presupuesto integral |
| Plantillas Excel | Lectura estructural de las dos plantillas de 13 hojas. Se encontraron 11 577 fórmulas en la plantilla y 11 576 en el ejemplo. Sin referencias literales #REF! ni celdas de error almacenadas | No se modificaron ni recalcularon en Excel. No se verificó equivalencia con la aplicación. La exportación XLS existente es HTML compatible, no un libro nativo |

## Pruebas y límites

- Node y Chrome con Playwright. Se probaron cambio de proyecto, recuperación JSON, fallos de almacenamiento, datos inválidos, identificación de tramos, 12 etapas, pausa, descarga de SVG y CSV y ancho móvil de 390 px. El caso de siete circuitos conserva cinco hojas y el de 19 circuitos ocupa doce. El ejemplo de malla incluye cuatro páginas revisadas visualmente.
- Para reproducir en el repositorio, ejecuta `node tests/ayork_tests.js` y `node tests/browser.cjs` con Playwright y Chrome disponibles. La variable `AYORK_PREVIEW=1` genera las muestras en el directorio de trabajo.
- La aplicación es autocontenida. El modelo geométrico y la proyección SVG se ejecutan localmente. Las salidas de campo y el respaldo permanecen bajo control del usuario. Los archivos históricos para CodePen no se sincronizaron.
- No se validó el sistema completo frente a software especializado ni un caso real de campo. Se requiere estudio de suelo, aportes a la falla, tiempos coordinados, condiciones superficiales y ambientales, uniones, potenciales transferidos y pruebas según obra. No usar para construcción sin revisión y firma competente. No se implementaron telemetría, gestión de mantenimiento ni migración de plataforma.
- Los datos heredados requieren contraste con las fuentes originales. Antes de confiar en proyectos antiguos revisa Icc, Icu/Icn, longitudes, factores, indicaciones previas de calibre PE y valores de ejemplo.

## Fuentes consultadas

- [Ministerio de Minas y Energía · RETIE](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-instalaciones-el%C3%A9ctricas-retie/)
- [Resolución 40284 de 2026 · artículo 3 y transitorios](https://minenergia.gov.co/documents/16522/Resolucion-40284-23062026-compilada.pdf#page=5)
- [Libro 3 · diseño del SPT, numeral 3.3.3.3](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=22)
- [Libro 3 · título 12, páginas 42 a 50](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=42)
- [Ministerio de Minas y Energía · RETILAP, Resolución 40286 de 2026](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-iluminaci%C3%B3n-y-alumbrado-p%C3%BAblico-retilap/)

La vigencia se debe revisar en la fecha de emisión de cada proyecto, junto con los transitorios y las condiciones del operador. El registro de métodos se incluye en registro_normativo.json.

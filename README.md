# AYORK

Aplicación web independiente de prediseño y documentación eléctrica, lista para ejecutarse desde cualquier navegador mediante **GitHub Pages** o de forma local sin instalación ni servidor.

[Informe final de auditoría, pruebas y despliegue](docs/Informe-auditoria-AYORK-2.0-actualizado.md)

## Piloto con instrumentos de campo

Abre [la guía de campo](docs/CAMPO.html) en el navegador. Para probar dos instrumentos simulados sobre la interfaz local ejecuta `node tests/field.cjs` con Node 24. La prueba crea un directorio temporal y utiliza credenciales sintéticas de proceso. No requiere acceso al tablero.

El cliente opcional de solo lectura permite consultar el Shelly Plus Uni SNSN-0043X con DS18B20 externo y el Pro 3EM SPEM-003CEBEU en perfil trifásico. La consulta se inicia en consola. El dispositivo de campo requiere IPv4 privada, puerto 80, autenticación Digest SHA-256 y red aislada de confianza. HTTP no cifra las mediciones. No uses contraseñas en archivos de configuración. Las lecturas nacen con calidad dudosa hasta que se declara y documenta su contraste. El sistema no verifica el acta de forma independiente. El soporte físico y el firmware de las unidades reales quedan pendientes de ensayo.

Desde el servidor, el editor genera el JSON en **Operación de activos → Canales de telemetría → Conectar instrumento Shelly**. Usa `probar ARCHIVO` sin persistir, `leer ARCHIVO` para una captura, `seguir ARCHIVO1 | ARCHIVO2` para una ronda y `parar` para finalizar. Máximo 24 canales distintos del mismo equipo, proyecto y periodo. Se reutiliza una consulta por instrumento en cada ronda. Cada canal se guarda por separado y un error en uno no bloquea el siguiente. Revisa la salida de consola. Los intervalos son objetivos de sondeo y pueden alargarse por problemas de red. Consulta [condición y mantenimiento](docs/CONDICION.md) y [avance y revisión](docs/AVANCE.md).

## Modelo y equipo

Abre **Modelo y equipo** o usa **Activos** desde el cuadro de cargas. Cada equipo se vincula a un circuito y a una ficha de catálogo con revisión fija. El inspector, el inventario, el unifilar y los anexos usan esos mismos identificadores.

Para sesiones de revisión en un equipo de confianza, ejecuta `node review.cjs` y abre la dirección local indicada. El servidor es opcional. SQLite guarda las revisiones, membresías, órdenes, canales y copias explícitas. Las sesiones de acceso duran una hora. Para mantenimiento, telemetría por archivo, recuperación y límites consulta [Operación](docs/OPERACION.md). Consulta la [guía de trabajo y pruebas](docs/AYORK-INTEGRAL.md) antes de compartir datos. El alojamiento estático conserva las funciones individuales.

## Históricos y pasarela

Consulta [la guía de seguimiento y acceso privado](docs/SEGUIMIENTO.md). Hay una serie ficticia reproducible, avisos por canal, consultas periódicas y adaptadores de lectura MQTT y Modbus a través de un puente de bucle local. El modo de red privada con certificados de cliente y servidor queda desactivado por defecto.

## Ejecutar en línea

- **App principal (Vercel):** https://ayork.vercel.app/
- **Respaldo (GitHub Pages):** https://mikey24-hub.github.io/ayork-2-0/

## Ejecutar localmente

1. Clona o descarga este repositorio.
2. Abre [`index.html`](index.html) (o [`AYORK.html`](AYORK.html)) en Chrome, Edge o Firefox.
3. Los proyectos se guardan localmente en el navegador usando `localStorage`.
4. Usa **Respaldo JSON** dentro de la app para exportar e importar tus proyectos en cualquier equipo.

El guardado usa Web Locks para coordinar pestañas. Si otra pestaña guarda primero, puedes exportar el borrador de la pestaña actual o recargar el proyecto guardado. En contextos sin Web Locks, conserva tu trabajo mediante el respaldo JSON.

## Verificación antes de entregar

1. Guarda una copia JSON antes de editar. El almacenamiento es local al navegador y al sitio. Si aparece un aviso de guardado, exporta el JSON antes de cerrar.
2. Confirma el suministro y comprueba que cada conexión corresponde a las fases disponibles. Una carga incompatible conserva su conexión y queda fuera de las sumas. La memoria identifica los resultados parciales.
3. Completa la longitud, el límite de caída y ambos factores de corrección antes de dimensionar. Revisa qué cargas marcaste como continuas. La estimación usa 1,25 veces la corriente nominal en esos casos. El modelo supone régimen sinusoidal inductivo y cargas trifásicas equilibradas. El cuadro distingue la magnitud de la suma compleja y la suma de VA individuales.
4. Comprueba la Icc en el punto de instalación y la capacidad de interrupción del dispositivo con documentación del proyecto y fabricante. Confirma los valores por circuito. Versiones anteriores podían rellenar 6 y 10 kA por defecto. Revisa también longitudes y factores de proyectos antiguos.
5. En **Informes y exportación**, revisa las observaciones por circuito antes de imprimir la memoria preliminar en A4. Valida el resultado con el profesional responsable. Los indicadores de avance miden datos rellenados.

Para importar circuitos usa la cabecera de **Descargar CSV**. Se admiten 23 columnas antiguas o las 27 actuales. Las antiguas no incluyen carga continua, límite de caída, fuente ni fase fija. Revisa esos campos después de importar. El CSV añade filas y requiere reconfirmar cortocircuito. El JSON reemplaza el proyecto.

## Memoria y planos para el cliente

En **Informes y exportación**, completa cliente, código del documento y revisión. Los datos quedan en el respaldo JSON. La fecha corresponde al día de generación. Si no especificas código o revisión, el documento usa AYORK y 01.

- **Imprimir memoria y planos** incluye resumen, corrientes por fase, planos U-01 en adelante y fichas de cálculo. Se añade el anexo de electrodo vertical cuando están disponibles los parámetros del modelo. Selecciona A4 vertical, 100 % y desactiva encabezados y pies del navegador. Comprueba los saltos de página en la vista previa.
- **Descargar plano SVG** guarda la lámina seleccionada en formato vectorial. Cada lámina muestra hasta siete ramales del mismo tablero. El código de cada circuito sigue el orden del cuadro de cargas. Los nombres largos se abrevian en el plano. Usa la memoria para identificarlos y conserva el respaldo JSON con los campos originales.
- Cada ficha muestra las sustituciones numéricas con redondeo de presentación. Los cálculos internos conservan la precisión original. Los datos ausentes y las comprobaciones pendientes requieren revisión.
- La vista interactiva es ilustrativa. Las opciones de animación y componentes no modifican los planos de entrega. Las protecciones generales, tierra, neutro, DPS y diferenciales requieren un diseño específico.

## Puesta a tierra y mallas

Abre **Puesta a tierra** y pulsa **Reproducir** para ver una demostración sin incorporar sus medidas al proyecto. El selector de capas, las vistas en planta y oblicua y la inspección de tramos permiten revisar el trazado. La animación explica el montaje y no simula el campo eléctrico.

1. Define aplicación, tensión, geometría y suelo. Registra el esquema en Datos del proyecto. Para una malla indica las dimensiones, la profundidad, la cantidad de celdas por eje y si hay varillas en las esquinas. Si las hay, completa su longitud. Usa **Vaciar geometría** para salir del ejemplo antes de registrar un trazado propio.
2. Registra la resistividad de diseño, la longitud y diámetro de varilla en metros, la corriente RMS del operador en amperios y el tiempo en segundos. Las lecturas de Wenner van en líneas separadas con formato `a;b;R` en m, m y Ω. Admite coma decimal y archivos de texto UTF-8 sin cabecera. No reemplaza el modelo del terreno.
3. Revisa cada criterio y conserva las fuentes y los pendientes. Descarga la planta SVG, el CSV de tramos y nodos y el respaldo JSON. Los anexos se imprimen desde **Informes y exportación**.
4. Consulta [alcance y evidencia](docs/AYORK-SPT.md) y [registro de métodos](registro_normativo.json). El resultado no sustituye estudios especializados ni equivale a certificación.

## Estudio de la malla y hojas de cálculo

En **Puesta a tierra** usa **Ver caso de referencia** para explorar el campo sin cambiar los datos del proyecto. **Simular y anexar a la memoria** genera SPT-04 y SPT-05 con el escenario actual. Después de editar datos del estudio o recargar, vuelve a simular. Revisa los [métodos, límites y pruebas](docs/AYORK-IEEE80.md).

Para los cálculos nuevos usa [la plantilla revisada](excel/AYORK-Plantilla.xlsx). El [ejemplo revisado](excel/AYORK-Ejemplo.xlsx) incluye datos didácticos. Las copias originales se conservan en la raíz solo como referencia histórica. Valida cada selección antes de usarla en obra.

## Pruebas

- Desde la raíz ejecuta `node tests/ayork_tests.js`.
- Para las pruebas de interfaz instala Playwright con `npm install --no-save --package-lock=false playwright` en un entorno de desarrollo con Google Chrome. Ejecuta `node tests/browser.cjs`. Se usa un perfil temporal sin acceso a tus proyectos guardados.
- El flujo de GitHub Pages ejecuta las suites de Node del repositorio con Node 24, Playwright, Chrome y Python con `cryptography`. Puedes construir el mismo sitio estático con `node scripts/build-pages.cjs RUTA_NUEVA`.
- Las pruebas cubren los HTML principales. Los archivos separados para CodePen son una copia anterior.

## Novedades implementadas

- **Módulos B a M:**
  - **B. Datos del proyecto y zonas**: selector de departamento/municipio de Colombia (temperatura, altitud, salinidad, operador de red, todo editable), confirmación con factura, transformador (kVA), Icc disponible, cuentas y fecha de inicio de obra.
  - **C. Cuadro de cargas**: desglose de demanda por tipo de carga con factor y sustento, reserva para ampliaciones (%), duplicar circuito e importación de CSV de AYORK en UTF-8.
  - **D. Equilibrio de fases**: rebalanceo automático respetando circuitos fijos, comparativa antes/después, reparto de apartamentos por fase y aporte RMS del tercer armónico del neutro.
  - **E. Conductores y canalizaciones**: explicación automática de por qué se descarta cada calibre.
  - **F. Protecciones**: matriz orientativa GFCI, AFCI, diferenciales y DPS.
  - **G. Puesta a tierra**: Wenner con control de profundidad, geometría animada, contraste parcial de contacto y conductor del electrodo.
  - **H. Unifilar**: exportación a AutoCAD (`.dxf`).
  - **I. Armados BT y MT**: resumen consolidado y referencia a los 13 PDF locales en `docs/normas/`.
  - **J. Otros cálculos**: flujo medio preliminar, registro de datos de rayos y cantidades de trazado.
  - **K. Informes y Excel**: exportación a Excel (`.xls`).
  - **L. Diseño y uso**: barra de avance global del proyecto, modo claro/oscuro y funcionamiento sin internet.
  - **M. Calidad y seguridad**: pruebas automáticas en `tests/ayork_tests.js` y autodiagnóstico en la app.
- **Energía solar FV y unifilar preliminar**: widgets/gráfico animado de generación mensual y diagrama unifilar interactivo animado con rótulo de proyecto.
- **Navegación e introducción**: persistencia de la sección activa al recargar (`#hash` y `localStorage`, incluyendo `solar`, `settings` y `about`), barra de avance dentro de `.content` y splash extendido para mostrar todas las letras de AYORK.
- **Acerca de AYORK**: nueva sección institucional con el concepto A-Y-O-R-K y el significado del logotipo.

## Contenido del repositorio

- `index.html` / `AYORK.html`: aplicación web independiente (sin librerías externas).
- `AYORK_logo.svg`: logotipo SVG de la aplicación.
- `CodePen_HTML.html`, `CodePen_CSS.css`, `CodePen_JS.js`: archivos separados listos para CodePen.
- `ROADMAP.md`: hoja de ruta con casillas de verificación (B a M).
- `tests/ayork_tests.js`: pruebas automáticas contra casos hechos a mano.
- `Diseno_Electrico_Plantilla_CORREGIDA.xlsx`: plantilla Excel corregida sin datos de ejemplo en verificaciones.
- `Diseno_Electrico_Ejemplo_MARCADO.xlsx`: libro ilustrativo marcado expresamente como ejemplo.
- `registro_normativo.json`: base normativa, alcance y limitaciones.
- `LEEME.txt`: notas de entrega original.
- `INFORME_QA.txt`: comprobaciones automatizadas y pruebas funcionales recomendadas.

## Criterios y seguridad

- RETIE consultado: Resolución 40284 del 23-jun-2026, publicada en el Diario Oficial el 1-jul-2026.
- AYORK es una herramienta de apoyo de prediseño y documentación; **no declara «CUMPLE RETIE»**.
- El diseño, construcción, declaración de cumplimiento y certificación deben estar a cargo de las personas y organismos competentes conforme al RETIE y a la legislación profesional aplicable.

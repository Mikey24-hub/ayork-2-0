# AYORK 2.0 · Modelo y equipo

Etapa de persistencia y operación tras el paquete integral v7 · 30 de diciembre de 2026 · Colombia

## Del circuito al equipo

1. Conserva el JSON original y abre index.html en Chrome. Para explorar la entrega puedes importar el archivo ejemplo.json del ZIP en Informes. Sus datos son ficticios. La URL de la ficha es un marcador de prueba.
2. En Cuadro de cargas elige **Activos** en el circuito. También puedes ir a **Modelo y equipo** desde el menú. Registra fabricante, referencia, revisión, ficha HTTPS, fechas, parámetro positivo con unidad y restricciones. La fecha de consulta debe ser igual o posterior a la publicación. Las fechas se comprueban contra el día UTC.
3. Selecciona la ficha y el circuito, asigna una etiqueta única y pulsa **Añadir activo**. Crea otra revisión para cambiar de especificación. Para sustituir un activo, respalda primero el proyecto, retíralo y vincula la nueva revisión. El activo nuevo tendrá otra identidad. Las fichas existentes conservan sus valores.
4. Selecciona un elemento en el dibujo o en el desplegable. El inspector identifica el plano U y el circuito C. Muestra los resultados del ramal. Al modificar las cargas, el inspector vuelve a consultar circuitCalc y conductorCalc. El parámetro de catálogo es informativo. Ninguna ficha valida automáticamente la compatibilidad ni cambia el diseño.
5. Cambia entre isométrica, planta y perfil. Hay seis elementos por vista. El selector permite pasar a los demás. El SVG muestra la vista activa y el CSV incluye todos los activos. El unifilar identifica el activo o la cantidad vinculada. El anexo ACT detalla los equipos de cada circuito.
6. Guarda un nuevo respaldo JSON. Conserva versiones por separado y evita abrirlas en versiones anteriores que desconocen los activos. Los respaldos, CSV e historiales no están cifrados. Usa almacenamiento y controles de acceso apropiados.

## Revisión local opcional

Se probó en Node 24.22.3. No requiere instalar servidores adicionales. Desde la carpeta extraída ejecuta `node review.cjs`. Usa la dirección 127.0.0.1 que imprime la consola. El proceso abre un puerto local aleatorio. No lo expongas a Internet, a la red industrial ni a otros equipos.

La persona que administra la consola genera accesos temporales de una hora. SQLite conserva la membresía al reiniciar. Repetir alta con los mismos datos renueva el acceso e invalida la sesión anterior. Utiliza un equipo lógico distinto para cada proyecto y un identificador diferente para cada persona. Se admiten letras ASCII, números, guion y subrayado. Ejemplos de comandos interactivos:

```text
alta obra1 disenador editor
alta obra1 revision revisor
alta obra1 consulta lector
baja obra1 consulta
```

Los códigos son privados. La persona que controla la consola puede verlos y asignar roles. Usa perfiles de navegador separados en una estación de confianza. Evita compartir pantalla, guardar códigos o pegarlos en proyectos. La baja bloquea solicitudes posteriores. No borra copias que el usuario haya descargado o visualizado. La baja persiste al reiniciar y reserva ese identificador. No se ofrece reasignación de roles desde el cliente.

- **Editor**. Abre el JSON en Informes y entra en Modelo y equipo. Introduce su código. Revisa la vista previa antes de enviar. Se comparte el nombre del proyecto y un resumen de circuitos, resultados, etiquetas y parámetros de activos. Excluye el respaldo completo, contactos, URLs de fichas, archivos CAD, mediciones de terreno y contraseñas. No escribas datos sensibles en campos compartidos.
- **Revisor**. Entra con su propio código y pulsa Actualizar. Comenta una fila o solicita cambios. Aprueba exclusivamente la versión de la ficha que haya revisado. La aprobación documental no autoriza construcción, energización u operación. Si cambia la versión o aparecen comentarios nuevos, vuelve a leerlos antes de decidir.
- **Lector**. Puede consultar y exportar el historial de su equipo. No puede alterar el registro compartido. Los cambios realizados en su formulario privado nunca se publican con este rol.
- La primera entrega fija el identificador del proyecto en el equipo. Los editores deben partir del mismo respaldo que incluya studio.id. Cada versión tiene identificador propio. Las diferencias se muestran respecto de la anterior. Los comentarios y decisiones registran autor, rol y fecha del servidor. Se compara el resumen enviado, con la precisión de presentación. Un cambio que no afecte a la ficha puede quedar fuera de la comparación.
- Las sesiones son temporales. Las revisiones, miembros, copias explícitas del proyecto, órdenes y muestras se guardan en SQLite. Consulta [operación y recuperación](OPERACION.md) antes de registrar datos. Límite de 50 versiones de revisión, 300 filas por entrega y 200 comentarios por versión. No hay sincronización automática, identidad corporativa ni firma electrónica.

## Decisión de arquitectura

Se mantienen las dos entradas HTML autónomas, equivalentes, con el módulo Studio encapsulado. Los enlaces de catálogo no se descargan automáticamente. La geometría 3D se proyecta en SVG a partir de vértices y cámaras. El tamaño de los símbolos y las posiciones son esquemáticos. No representan dimensiones del fabricante, distancias de seguridad ni ubicación real. Los enlaces a CAD y 3D son referencias documentales. El orden del plano se deriva del cuadro de cargas, con siete circuitos por lámina.

El objeto opcional studio versión 1 contiene id, parts y assets. La referencia fija se guarda en asset.part y la relación eléctrica en asset.circuit. No se duplican resultados en la biblioteca. Se conservan los proyectos antiguos sin este objeto. Ante referencias huérfanas, duplicados, versión desconocida o URL distinta de HTTPS se rechaza el respaldo. Eliminar un circuito vinculado exige confirmación. El modo individual necesita almacenamiento del navegador o respaldos. El servidor de revisiones desactiva la persistencia automática del proyecto compartido. Los accesos viven en memoria y las operaciones se autorizan por sesión, equipo y rol.

No se añadieron servicios de pago ni dependencias de ejecución. Se descartó un backend obligatorio para preservar el archivo autónomo. El piloto local exige una estación de confianza. Para uso distribuido quedan pendientes autenticación individual administrada, cifrado en tránsito y reposo, aislamiento entre organizaciones en red, revisión de seguridad y pruebas de concurrencia y capacidad. El gemelo incorpora canales de lectura por archivo, calidad y antigüedad. La conexión con redes industriales requiere una fase separada. No se conectó ningún equipo real.

## Inventario y límites de la revisión

Base de GitHub del cambio, fb4c778cf1641cd111077ef4082269551c6907c2. Se revisaron los 58 archivos del paquete, incluidas 24 especialidades y 27 documentos. Los scripts de instalación externos no se ejecutaron.

| Área | Evidencia o ruta | Alcance pendiente |
|---|---|---|
| BT y balance | circuitCalc, totals, pruebas de fases y neutro | Estudios completos de demanda y armónicos |
| Conductores y canalización | conductorCalc, autoSizeCircuit, calcConduit | Confirmar terminales, aislamiento y ocupación real |
| Protecciones | renderProtections y comparación de capacidad | Coordinación, selectividad y arco |
| Tierra | Ground, MeshStudy y regresiones B.1 y B.2 | Suelo no homogéneo, red externa y validación en sitio |
| Subestaciones | Corriente de falla aportada y símbolos | Flujo de potencia y estudio integral |
| MT y AT | renderAssemblies | Verificar cada especificación de operador |
| Fotovoltaica | calcSolar | Validación de strings y baterías |
| Iluminación | calcRetilap | Fotometría y aplicación del RETILAP |
| Rayos | calcLightning | Evaluación documentada del riesgo |
| CAD | sheetSVG, exportUnifilarDXF | Nueva etiqueta probada en SVG. DXF sin revisión nueva |
| Cantidades | renderBudget e inventario CSV | APU y precios de fabricante |
| Excel e informes | PDF con ACT y copias Excel previas | Sin nueva auditoría de Excel en esta entrega |
| Proyectos | readProject, persist, exportJSON | Migración descendente de activos |
| Mantenimiento | Órdenes por activo, prioridad, evidencia y cierre | Planes recurrentes y predicción |
| IoT | Lotes JSON de solo lectura | Conexión a sensores y protocolos |
| Analítica | renderDashboard | Indicadores de condición |
| Interfaz | Chrome móvil emulado y escritorio | Lectores de pantalla y otros navegadores |
| Visualización | Ground y Studio.scene | Levantamiento físico y modelos BIM |
| Documentación | Fichas y enlaces | Autenticidad y derechos de cada fuente |
| Seguridad | review.cjs | Auditoría externa y endurecimiento para producción |
| Colaboración | Versiones, decisiones y comentarios por fila | Coedición remota y autenticación corporativa |
| Biblioteca | Ficha por revisión y una magnitud por ficha | Catálogos oficiales y verificación independiente |
| Gemelo | Geometría conceptual, cálculo de ramal y muestras importadas | Datos en vivo y predicción |

## Cálculo y normativa

Se conservan las ecuaciones del motor. Para una carga válida se usa P = cantidad × W, S = P/fp e I = S/V o S/(√3 V) en trifásica equilibrada. La caída del ramal usa longitud en m, R y X en Ω/km y tensión en V. La agrupación del modelo se limita a factores positivos de hasta 1. La selección automática rechaza aumentos por temperatura que podrían exceder el supuesto de terminales. Es una restricción conservadora del selector. Los resultados no finitos quedan pendientes.

Se consultó el [portal del Ministerio](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-instalaciones-el%C3%A9ctricas-retie/) y el [Libro 3 de la Resolución 40284 de 2026](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf), artículos 3.3.1, 3.3.1.2 y 3.3.2, sobre el alcance del diseño. Determinar la transición, el tipo de instalación y las condiciones del operador para cada proyecto. Verificación normativa integral pendiente. Un rol de revisión no acredita competencia profesional.

## Reproducción de pruebas

Desde la raíz con Node y, para los dos últimos comandos, Playwright y Chrome disponibles:

```text
node --check review.cjs
node tests/ayork_tests.js
node tests/operations.cjs
node tests/browser.cjs
node tests/integral.cjs
```

La variable AYORK_PREVIEW=1 guarda evidencias ficticias de la prueba integral en el directorio de trabajo. Ejecutar en una copia de pruebas para conservar evidencias anteriores. La suite revisa el enlace entre activos y circuitos, cambio de potencia, respaldo anterior y actual, datos inválidos, descargas, vista de 390 px, impresión, dos equipos, tres roles, decisiones, cambios simultáneos, baja y salida. Para volver a la versión anterior conserva los archivos y JSON originales sin modificar. La base de datos se crea solo al iniciar el servicio. No se realizó un despliegue.
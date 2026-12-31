# Avance y revisión en AYORK 2.0

Abre **Avance técnico** sobre cualquier módulo. Cada fila pendiente indica su peso y abre la sección correspondiente. En Conductores y Protecciones consulta los resultados por circuito. Para modificar los valores entra al Cuadro de cargas.

## Cómo se calcula

Cada fila aporta todo su peso cuando se completa. La suma es 100 %. Los pesos son criterios de seguimiento de AYORK, sin valor normativo.

| Área | Requisitos y puntos |
|---|---|
| Identificación | Nombre 5, municipio y dirección 5, diseñador y matrícula 5 |
| Suministro | Datos eléctricos 10, confirmación por factura 5 |
| Cargas | Cálculos válidos 15, longitudes 5, demanda y referencia 5 |
| Dimensionamiento | Ampacidad, interruptor y caída 15, verificación de cortocircuito 10 |
| Tierra | Esquema y resistividad 5, falla y despeje 5, lista documental 5 |
| Documentación | Código y revisión 5 |

Completar los controles por circuito exige que se cumplan en todos los ramales. El catálogo inicial, los armados y la etapa manual no suman puntos. El ejemplo residencial incluye datos ilustrativos y debe sustituirse antes del uso profesional.

## Estado

Un proyecto vacío empieza **Sin iniciar**. Al registrar datos pasa a **En elaboración**. Con circuitos calculables se muestra **Prediseño**. Las inconsistencias detectadas por la lista tienen prioridad y muestran **Requiere correcciones**. La lista no cubre todos los requisitos de diseño o de seguridad.

En **Modelo y equipo**, actualiza el historial tras una decisión de otro usuario. El encabezado refleja la última consulta de la sesión. **En revisión**, **Requiere correcciones** por devolución y **Ficha aprobada** corresponden a la ficha coincidente con el proyecto abierto. Las decisiones de otras versiones se conservan en el historial. Un cambio de datos muestra **Cambios sin revisar** o una advertencia de correcciones. Envía otra versión para que pueda revisarse.

El servidor exige un revisor distinto del autor. La huella SHA-256 del respaldo normalizado se genera en el cliente y se compara junto con el contenido de la ficha. Sirve para detectar cambios locales. No acredita identidad profesional, ni sustituye la revisión del proyecto completo, la firma o la emisión. Las fichas antiguas sin huella conservan su historial y requieren un nuevo envío para vincularlas.

El HTML independiente permite trabajar en local. Para revisión compartida usa el paquete con Node 24 y sigue [Operación](OPERACION.md). No se importan aprobaciones desde JSON.

## Pruebas

Ejecuta `node tests/progress.cjs` y `node tests/integral.cjs` con Playwright y Chrome disponibles. La segunda prueba usa un servidor temporal local y cuentas de ensayo.

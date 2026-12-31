# AYORK 2.0 · Operación local y continuidad de datos
30 de diciembre de 2026

Consulta también [Históricos y acceso privado](SEGUIMIENTO.md) para la pasarela, el modo TLS opcional y el gráfico de hasta 1.000 muestras.

## Inicio

1. Extrae el ZIP en una carpeta de trabajo. Usa Node.js 24. Se probó la versión 24.22.3 con el módulo integrado node:sqlite. El servidor funciona sin instalar paquetes adicionales.
2. Abre una terminal en esa carpeta, ejecuta `node review.cjs` y conserva abierta la consola. Abre la dirección 127.0.0.1 que indica el programa en el navegador del mismo equipo. El puerto puede variar al reiniciar.
3. En la consola del servidor crea accesos locales. Cada línea genera un código privado temporal para una persona. No compartas códigos ni la consola.

```text
alta ejemplo autor editor
alta ejemplo supervisor revisor
alta ejemplo consulta lector
```

4. Abre perfiles de navegador separados. En Modelo y equipo entra con el código correspondiente. El editor importa un proyecto JSON desde Informes, confirma la vista previa y envía la primera versión con un motivo. Para la demostración usa proyecto-prueba.json. El proyecto de prueba contiene referencias ficticias.
5. En Respaldo del equipo pulsa **Guardar copia completa** para guardar también el diseño editable. Los editores pueden elegir una copia anterior, descargarla y abrirla desde Informes. Conserva el JSON privado antes de reemplazar el diseño en el navegador. Los revisores y lectores solo reciben los resúmenes y la información operativa del equipo.

Se mantiene el funcionamiento de index.html sin servidor para diseño, inventario y respaldo individual. Para datos comunes y operaciones se requiere el servicio local. No hay sincronización de borradores ni coedición en tiempo real. Pulsa **Actualizar** antes de actuar. Si hay conflicto, revisa los cambios y reintroduce la operación. Actualizar también limpia los formularios de operación.

## Persistencia y control de acceso

El directorio .ayork-local en el perfil de quien ejecuta Node contiene equipos.sqlite. El servidor sirve el HTML y la API local. No publica el directorio de la base. Cada equipo admite un proyecto, fijado por la primera ficha. Usa el mismo JSON con su identificador studio.id para todas sus entregas. Usa un nombre de equipo diferente para otro proyecto.

| Dato | Persistencia | Acceso |
|---|---|---|
| Roles y membresías | SQLite | Consola de confianza |
| Códigos de sesión | Memoria, máximo una hora | Titular del código y operador |
| Fichas, comentarios y decisiones | SQLite | Equipo asignado |
| Copias completas del proyecto | Solo al guardar expresamente | Editores del equipo |
| Órdenes y evidencia | SQLite | Lectura del equipo, ejecución del editor, cierre del revisor |
| Canales y lecturas | SQLite | Registro e importación por editor, consulta y descarga por equipo |

La persona que controla la consola administra las identidades. Repetir alta con los mismos datos renueva el acceso y deja sin efecto el anterior. Una identidad no cambia de rol. La orden `baja ejemplo consulta` deshabilita la membresía y reserva ese nombre incluso después de reiniciar. No hay reactivación desde la interfaz. El servidor revalida las solicitudes, pero no puede retirar información ya vista o descargada.

La revisión documental se limita al resumen enviado. Guardar una copia no aprueba ni publica una versión del diseño. Las órdenes y las muestras tienen historial propio y pueden añadirse sin alterar una aprobación previa. El proyecto editable puede contener información personal o comercial. Comprueba su contenido antes de guardarlo.

## Mantenimiento

Selecciona un activo de la última ficha en Operación de activos. Para navegar desde el gemelo, abre el mismo proyecto, selecciona el equipo y pulsa **Ver mantenimiento y canales**. El modelo privado y la ficha compartida deben tener el mismo identificador de proyecto y de activo.

- El editor crea una orden de inspección, mantenimiento preventivo o correctivo. Indica tarea, responsable, fecha y prioridad. El responsable es un campo documental, sin asignación automática de permisos.
- El editor registra el inicio y la evidencia de finalización. El revisor documenta el cierre. Cada transición conserva autor, rol y hora UTC. El vencimiento usa el día de Bogotá.
- La aplicación bloquea el retiro de un activo de la siguiente entrega si conserva órdenes sin cerrar. El historial exportado incluye órdenes de activos retirados. Conserva la misma identidad de activo cuando el equipo no haya cambiado.
- Los estados documentan tareas. No autorizan maniobras ni sustituyen permisos de trabajo, procedimientos de seguridad o inspecciones técnicas.

## Preparación de telemetría

El adaptador de archivo recibe JSON. La pasarela opcional solo se comunica con un puente ya autorizado en el mismo equipo. No conecta redes industriales, no consulta equipos físicos y no ejecuta órdenes de control. Los avisos se calculan en la vista activa. No hay notificaciones en segundo plano, mantenimiento predictivo ni verificación criptográfica de sensores.

Para reproducir el ensayo usa proyecto-prueba.json y el activo QF-01. Registra el canal TEMP_01 con magnitud Temperatura, unidad °C, fuente Ensayo de banco, origen Simulado, intervalo 60 s e inicio 2024-01-01. Importa muestras.json una vez. Deben aparecer dos lecturas. La más reciente vale 25,7 °C, está marcada como dudosa y corresponde al ensayo de enero de 2025. La etiqueta de antigüedad evita interpretarla como un estado actual.

Para otro activo descarga **Plantilla JSON** desde su canal. Es una plantilla sin valores utilizables hasta completar los campos. El contrato de transporte está en [telemetria.schema.json](telemetria.schema.json).

- Se comprueban esquema, activo, canal, fuente, origen y unidad. La unidad debe coincidir literalmente con el canal. La magnitud y el origen los declara el editor. La aplicación no convierte unidades ni certifica la procedencia física.
- Cada muestra contiene at en UTC con milisegundos, value numérico finito y quality entre Buena, Dudosa e Inválida. Se conserva incluso la lectura inválida con su etiqueta. El inspector muestra la más reciente y su calidad. No se infieren diagnósticos de estos valores.
- No se aceptan muestras futuras, anteriores al día de calibración o repetidas para el mismo canal y momento. Un error cancela todo el lote. El servidor registra fecha de recepción y usuario.
- La vista utiliza las últimas doce muestras. Se cuentan separaciones mayores a 1,5 intervalos y se marca como antigua la última lectura tras dos intervalos. Son reglas de presentación de este piloto. Los umbrales no expresan niveles de seguridad. La antigüedad se actualiza cada 15 s en la pantalla activa. Las nuevas lecturas compartidas se consultan con Actualizar.
- Descargar serie devuelve hasta las últimas mil muestras, ordenadas de reciente a antigua. El historial general incluye solo la ventana reciente. La copia SQLite conserva todas las muestras. Para una integración futura se requiere una pasarela autorizada de solo lectura, identidad de dispositivo, revisión de calibración y aislamiento entre redes.

## Recuperación y límites

Escribe `respaldo` en la consola del servidor. Se genera otro archivo SQLite con nombre único y se ejecuta una comprobación de integridad. Guarda copias en almacenamiento privado protegido. No existe programación automática de respaldos. El operador debe fijar periodicidad y retención. Para restaurar, detén el servicio, conserva el archivo actual y cualquier archivo auxiliar en una carpeta separada y coloca una copia del respaldo comprobado como equipos.sqlite en un perfil de prueba limpio. Inicia el servidor, renueva los accesos y contrasta las versiones, órdenes, copias y muestras antes de volver a usarlo.

SQLite y los archivos exportados no están cifrados por la aplicación. Usa una cuenta de sistema protegida, cifrado de disco y una estación de confianza. El operador local y cualquier persona con acceso al archivo pueden leerlo. La auditoría no está firmada. No publiques el modo HTTP local en la LAN ni en Internet. Consulta la guía de seguimiento para la opción de red privada con TLS mutuo. No sustituye un servidor corporativo con autenticación administrada. Los proyectos de la versión anterior que solo estuvieron en memoria no se pueden recuperar si la sesión ya se cerró sin exportarlos.

Por equipo se admiten 50 revisiones de hasta 300 filas, 100 copias completas de hasta 2 MB, 500 órdenes y 100 canales. Cada lote admite 500 muestras y la interfaz limita el archivo a 145 000 bytes. Las solicitudes válidas tienen presupuestos de 120 por usuario, 180 por equipo y 900 en total por minuto. Las solicitudes sin una sesión válida tienen un presupuesto compartido de 30 por minuto. Una respuesta 429 indica el tiempo de espera en `Retry-After`.

En el primer inicio con el esquema SQLite 2, el servidor mueve los eventos previos a una tabla de auditoría dentro de una transacción. Guarda una copia del archivo SQLite antes de actualizar. **Exportar historial** conserva el formato JSON y reúne los eventos de ese equipo en páginas de hasta 500, con un corte fijado al iniciar. SQLite y sus respaldos conservan todos los eventos y muestras. Planifica espacio y retención de respaldos según las necesidades del equipo. Los tiempos y el tamaño de la base siguen pendientes de validación a escala industrial.

## Pruebas reproducibles

Desde la raíz ejecuta `node tests/ayork_tests.js`, `node tests/operations.cjs`, `node tests/browser.cjs` y `node tests/integral.cjs`. Las dos últimas suites requieren Playwright y Chrome. La prueba de persistencia usa un directorio temporal con datos ficticios, vuelve a abrir la base y comprueba una copia independiente. La prueba de navegador usa dos equipos y tres roles. No se modifican credenciales externas ni la base del operador.

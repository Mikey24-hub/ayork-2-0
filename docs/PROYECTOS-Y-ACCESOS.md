# AYORK · Proyectos y accesos

## Asignar permisos

1. Inicia `node review.cjs` con Node.js 24 y abre la dirección que indica el servicio. En **Modelo y equipo**, entra con tu cuenta. El gestor necesita autenticarse con contraseña para administrar permisos.
2. En **Gestionar permisos por proyecto**, crea un proyecto con un código único en el equipo. Los proyectos nuevos empiezan sin permisos, incluso para el gestor que los crea.
3. Asigna a cada usuario **lector** o el mismo rol de ingeniería que tiene en el equipo. Un editor puede publicar y operar, un revisor puede aprobar según los controles de revisión, y un lector puede consultar. La gestión de permisos no concede acceso a planos, resultados ni respaldos.
4. Selecciona el proyecto compartido antes de publicar, consultar o descargar. La copia local que estás editando sigue en el navegador. Comprueba el nombre del proyecto y de la ficha antes de confirmar su publicación.

El **Proyecto compartido existente** mantiene sus datos y los permisos anteriores del equipo al actualizar. Para gestionarlo mediante asignaciones explícitas, pulsa **Restringir el proyecto existente** y después otorga los permisos necesarios. La restricción conserva sus revisiones, órdenes, respaldos y mediciones. Hasta que se asignen permisos, ningún miembro puede abrirlo. No se reabre automáticamente el acceso por equipo.

Los proyectos separados cuentan con revisiones, aprobaciones, copias, activos y series independientes. El servidor valida el permiso al recibir cada solicitud. Retirarlo bloquea accesos posteriores sin terminar la sesión del usuario en otros proyectos. El rol del equipo y las reglas de aprobación siguen siendo obligatorios. Los archivos de pasarela exportados para un proyecto independiente incluyen `workspace`; conserva ese valor al configurar la adquisición.

## Historial de accesos

Abre **Historial de accesos** para consultar tus eventos. Un gestor autenticado con contraseña puede indicar un usuario de su propio equipo. La consulta devuelve páginas de 50 registros, desde los más recientes. Se anotan inicios de sesión, aperturas de proyecto, denegaciones autenticadas y salidas explícitas, con hora UTC. No se incluye la identidad del proyecto en denegaciones. El registro está separado de la auditoría técnica y no almacena contraseñas, códigos, tokens ni IP.

La migración de SQLite agrega proyectos, asignaciones y accesos. Conserva las cuentas y la auditoría existente. Solo se registran eventos nuevos a partir de la actualización. El HTML estático conserva los cálculos y exportaciones. La colaboración requiere el servicio privado, con la misma configuración local o TLS mutuo de las versiones anteriores.

## Evidencia

- `node tests/projects24.cjs` comprueba acceso por equipo y proyecto, separación de respaldos y aprobaciones, revocación, restricción del proyecto anterior, páginas de historial, persistencia e interfaz móvil.
- `node tests/spectrum22.cjs` y `powershell -File tests/verify-spectrum22.ps1` regeneran y contrastan el expediente de prueba de AYORK. El cotejo no modifica los métodos de ingeniería.
- La interfaz identifica el producto como **AYORK**. Se conservan las referencias de revisión en los documentos históricos.

[OWASP · Autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [OWASP · Registro de eventos](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

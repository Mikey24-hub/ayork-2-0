# AYORK 2.0 R23 · Usuarios, roles y recuperación

## Activar un gestor de equipo

1. Ejecuta `node review.cjs` con Node.js 24 y abre la dirección que muestra el servicio.
2. Registra al responsable con el mecanismo de invitación existente. Desde la consola ejecuta `administrador EQUIPO USUARIO` después de que complete el registro. Usa `sin-admin EQUIPO USUARIO` para retirar la delegación.
3. El gestor vuelve a iniciar sesión con su contraseña y abre **Modelo y equipo → Usuarios y roles del equipo**.

El gestor puede consultar miembros de su equipo, emitir invitaciones, cambiar su rol entre lector, editor y revisor, suspender o reactivar usuarios y emitir un código de recuperación para cuentas activas. La delegación de gestión y las demás cuentas gestoras se administran desde la consola. Para reactivar una cuenta desde la consola usa `reactivar EQUIPO USUARIO`. Un gestor conserva su rol de ingeniería y las restricciones de aprobación existentes. El acceso por código temporal no habilita la gestión. Un cambio de rol o estado invalida las sesiones anteriores.

## Recuperar la contraseña

El gestor verifica la identidad de la persona por un canal privado y pulsa **Emitir recuperación**. Desde la consola también se puede usar `recuperar EQUIPO USUARIO`, incluso para una cuenta gestora. La persona abre **Recuperar contraseña** en la pantalla de acceso e ingresa el código y una contraseña nueva de al menos 15 caracteres. Después inicia sesión de nuevo.

Cada código caduca en 15 minutos, puede usarse una vez y reemplaza cualquier código de recuperación anterior de la cuenta. El código se guarda como huella en la memoria del servicio y se invalida al reiniciar. El cambio de contraseña usa el esquema scrypt existente e invalida las sesiones anteriores. El registro de auditoría identifica quién emitió el código y cuándo se restableció la contraseña. Las contraseñas y los códigos quedan fuera del historial.

La recuperación es asistida y no requiere correo. La consola y el servicio privado mantienen las reglas de acceso de AYORK. GitHub Pages y el HTML abierto como archivo funcionan para los cálculos, y las operaciones de cuenta requieren el servicio conectado. La migración local de SQLite agrega las delegaciones sin descartar cuentas, proyectos ni registros históricos.

## Pruebas reproducibles

- `node tests/users23.cjs` comprueba límites por equipo, separación de roles, cambios de permisos, caducidad, uso único concurrente, invalidación de sesiones y recuperación desde la interfaz móvil.
- `node tests/spectrum22.cjs` regenera el expediente de ingeniería. `powershell -File tests/verify-spectrum22.ps1` recalcula los fasores y el neutro en Excel y comprueba cambios de entrada.
- Las suites de R22 comprueban migración y auditoría, operación, TLS privado, acceso temporal y colaboración.

[OWASP · Recuperación de contraseña](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) · [OWASP · Autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

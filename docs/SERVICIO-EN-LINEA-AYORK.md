# Servicio colaborativo AYORK en un servidor

El equipo utiliza su navegador. GitHub Pages conserva el espacio de cálculo local y abre el dominio del servicio para iniciar sesión, registrar cuentas y revisar expedientes. La instalación necesita un servidor Linux disponible de manera continua, Node.js 24, un dominio o subdominio con DNS administrable, HTTPS y espacio persistente para SQLite. Los archivos de `deploy/` son plantillas para este escenario.

1. Instala Node.js 24 y Caddy en el servidor, crea el usuario de sistema `ayork` y copia el repositorio en `/opt/ayork`. Conserva restringido el acceso de escritura al código. Instala `deploy/ayork.service` en systemd y guarda `deploy/hosted.env.example` como `/etc/ayork/hosted.env` con el origen real.
2. Configura el DNS y usa `deploy/Caddyfile.example` con el mismo dominio. Caddy recibe HTTPS. El puerto 8787 del servicio escucha exclusivamente en `127.0.0.1`. Prueba la sintaxis del Caddyfile y activa los servicios. Verifica que los puertos públicos de Caddy estén disponibles y que el navegador acepte el certificado.
3. Desde el servidor, crea la invitación del creador con `sudo /usr/bin/env node /opt/ayork/admin-hosted.cjs /run/ayork/admin.sock registro MI_EQUIPO MI_USUARIO editor`. Usa el código en **Cuenta y equipo → Registrar cuenta**. Después ejecuta la orden `administrador MI_EQUIPO MI_USUARIO` con el mismo cliente y vuelve a iniciar sesión. Aquí eliges tu identidad en AYORK. El usuario de GitHub o Vercel representa otra cuenta.
4. Desde **Usuarios y roles del equipo** emite invitaciones individuales. Otorga permisos por proyecto y asigna una persona revisora distinta de quien entrega. Las invitaciones se muestran por el canal administrativo privado. Compártelas por un canal privado.
5. Configura la variable del repositorio `AYORK_PUBLIC_SERVICE_URL` con el origen HTTPS verificado y ejecuta el workflow de Pages. El botón **Cuenta** enlazará al servicio. Mientras la variable esté vacía se puede ingresar la dirección manualmente.
6. Mantén una sola instancia del servicio para conservar las sesiones en memoria. La orden `respaldo` del cliente administrativo genera una copia íntegra de SQLite. Guarda copias fuera del servidor con acceso restringido y ensaya su restauración antes de almacenar proyectos de clientes.

La configuración local con `node review.cjs` y el transporte privado con certificados siguen disponibles. El modo alojado comparte proyectos, documentos y telemetría importada. Los capturadores que necesitan acceso a una red de equipos se ejecutan en esa red conforme al flujo local existente.

[Documentación de HTTPS automático de Caddy](https://caddyserver.com/docs/automatic-https) · [Guía de proxy inverso de Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy)

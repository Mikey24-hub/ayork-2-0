# AYORK 2.0 R22 · Neutro desequilibrado y cuentas de equipo

## Espectro por tablero

En **Conductores → Alimentadores y neutro por tablero**, elige **Fasores 3F desequilibrados**. Registra órdenes (h) en filas `orden;A;ángulo A;B;ángulo B;C;ángulo C`. Las corrientes son magnitudes en A RMS y los ángulos están en grados con una referencia temporal común por orden. Las tres fases deben proceder del mismo punto y escenario simultáneo. Incluye los órdenes 1 y 3 y todos los órdenes significativos. Una componente de valor cero se declara explícitamente.

AYORK toma la suma compleja de las tres fases de cada orden y obtiene la corriente de retorno de N como su opuesto. Combina magnitudes de órdenes distintos por suma cuadrática. Reporta la componente fundamental, tercer orden y RMS total en el neutro. Verifica que el espectro declarado cubra las intensidades de diseño por fase.

El factor del Anexo E de IEC 60364-5-52:2024 sigue disponible para su dominio equilibrado. En el caso desequilibrado, AYORK verifica el espectro y exige una **Iz térmica documentada por conductor y por calibre**, con las correcciones de la instalación y los armónicos del escenario. Formato de entrada `1/0=140;2/0=155`. La selección de esta ruta se limita a fase y neutro de igual sección. Verifica por separado la protección del neutro y la instalación real. La caída de tensión que se muestra corresponde a la fundamental, por lo que la verificación de distorsión e impedancias armónicas queda en el estudio térmico y de calidad de energía. Se mantienen las comprobaciones de RETIE y NTC 2050 ya disponibles para los otros modos.

La hoja **Espectro N** reconstruye cada fasor en Excel. **Alimentadores** enlaza las magnitudes y resultados de ese espectro, y detecta diferencias respecto a la emisión. La memoria incluye el detalle por orden y el unifilar muestra la corriente eficaz resultante. Los tres comparten identificador.

## Registro e inicio de sesión

1. Extrae el ZIP e inicia el servicio con **Node.js 24** mediante `node review.cjs`. Abre la dirección que muestra la consola.
2. El administrador escribe `registro EQUIPO USUARIO lector`, o asigna `editor` o `revisor` de acuerdo con las responsabilidades del equipo. Comparte el código por un canal privado. Es de un solo uso, vence en una hora y se pierde si se reinicia el servicio antes de usarlo.
3. En **Modelo y equipo → Cuenta de AYORK** el usuario pega la invitación y crea su contraseña. Después puede entrar con equipo, usuario y contraseña. El rol lo fija el administrador. `baja EQUIPO USUARIO` revoca el acceso.
4. **Salir** invalida la sesión activa. Las sesiones duran una hora y se mantienen en memoria del servidor. Las cuentas persisten en SQLite con verificadores scrypt con sal. El registro y el acceso quedan en la auditoría sin guardar contraseñas ni tokens.

Se conserva el acceso por código de sesión temporal de la consola `alta`. La página estática de GitHub y el HTML abierto como archivo local conservan los cálculos y no ofrecen autenticación conectada. Para acceso compartido se requiere el servicio en un entorno privado. El modo de red privada existente exige TLS mutuo y vincula la cuenta al certificado. Esta versión no incorpora recuperación automática de contraseña. La migración local de SQLite agrega la tabla de cuentas y conserva proyectos, roles y auditoría.

## Pruebas

- `node tests/spectrum22.cjs` verifica fasores, cancelación parcial, RMS, límites del estudio, exportación y presentación móvil.
- `powershell -File tests/verify-spectrum22.ps1` recalcula el XLSX en Excel y modifica temporalmente un ángulo de prueba para verificar el cambio del neutro.
- `node tests/accounts22.cjs` verifica registro por invitación, persistencia tras reinicio, rol, vencimiento por cierre de sesión y revocación con una base desechable.

[RETIE 40284/2026, Libro 3](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=145) · [IEC 60364-5-52:2009+AMD1:2024](https://webstore.iec.ch/en/publication/103734) · [IEC 60364-4-43:2023](https://webstore.iec.ch/en/publication/28432) · NTC 2050, segunda actualización, 215.2, 220.61 y 310.15(B).


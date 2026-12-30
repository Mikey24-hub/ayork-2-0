# AYORK 2.0 · Históricos, pasarela y acceso privado

## Probar sin dispositivos

1. Extrae el paquete completo. En la carpeta principal ejecuta `node review.cjs` con Node 24. Utiliza la dirección local indicada. En la consola escribe `alta ejemplo autor editor`. El código de sesión dura una hora y debe mantenerse privado.
2. En Informes importa `proyecto-prueba.json`. Desde Modelo y equipo entra con el código, comprueba el resumen y envía la primera versión con un motivo. Para conservar el diseño editable elige Guardar copia completa. Consulta [la guía de operación](OPERACION.md) para roles, mantenimiento y recuperación.
3. En el activo QF-01 registra el canal TEMP_01, magnitud Temperatura, unidad °C, fuente Ensayo de banco, origen Simulado, intervalo de 60 segundos e inicio del ensayo 2024-01-01. Los archivos de prueba están ligados a los identificadores del JSON incluido.
4. Importa `serie-simulada.json` en el canal. En Configurar límites de aviso introduce 22 y 25 y registra como justificación «Ensayo ilustrativo». Son valores ficticios sin aplicación reglamentaria. El gráfico muestra 56 muestras, 54 de calidad buena, siete fuera del intervalo, dos sin evaluar y un intervalo largo. No cargues el mismo lote dos veces.
5. Prueba la ventana de una hora y abre la tabla. Una consulta manual o el seguimiento cada 15 o 60 segundos actualizan el canal seleccionado. Las consultas se suspenden al ocultar la pestaña o salir de Modelo y equipo. Pulsa Actualizar para renovar el resto de la ficha compartida.

## Cómo interpretar la vista

- El eje temporal está en UTC. Las ventanas se cuentan desde la última lectura disponible, con un tope de mil registros por consulta. El histórico de SQLite puede contener más datos. El gráfico no sustituye una auditoría de la serie completa.
- Los círculos son lecturas de calidad buena. Los cuadrados señalan valores estrictamente inferiores al mínimo o superiores al máximo. Las cruces identifican calidad dudosa o inválida. Se interrumpe la línea al perder calidad o al superar 1,5 intervalos nominales. Las lecturas antiguas se identifican tras dos intervalos.
- El editor puede establecer uno o ambos límites por canal. Dejar los dos en blanco desactiva el criterio. El servidor conserva autor, fecha, motivo y límites en la auditoría. El revisor y el lector pueden consultar. Si cambia el criterio, toda la ventana se vuelve a comparar con el criterio actual.
- Los avisos son informativos en pantalla. No hay notificaciones externas, alarmas enclavadas ni maniobras. La antigüedad de una lectura y el origen simulado deben considerarse antes de interpretar el resultado. Una interrupción puede dejar a la vista la última consulta con una advertencia.

## Pasarela de lectura

Se ejecuta desde la consola administrativa y está inactiva al iniciar. Los dos adaptadores solo usan 127.0.0.1 y puertos de 1024 a 65535. Se necesita un puente local de confianza. No se permite elegir destinos desde el navegador. No se configuró ni se conectó una red industrial.

- Los archivos `examples/mqtt.json` y `examples/modbus.json` son ejemplos de banco de pruebas. No los uses con servicios desconocidos. Primero verifica la asignación de equipo, proyecto, activo, canal, fuente, origen y unidad.
- Para una lectura escribe `leer examples/mqtt.json` o `leer examples/modbus.json` en la consola del servidor. Para repetir un solo adaptador usa `seguir` seguido de la ruta. `parar` cancela los ciclos futuros, aunque una lectura en curso puede finalizar. El parámetro period fija una espera entre ciclos de 5 a 86 400 segundos. Cada intento dispone de 20 segundos. Los errores no generan valores de sustitución.
- **MQTT 3.1.1**. Suscripción a un tema exacto con QoS 0 y sesión limpia. Cada ciclo espera una publicación posterior a la confirmación de suscripción y se desconecta. Rechaza mensajes retenidos, temas distintos y tramas incompatibles. La carga JSON contiene asset, sensor, source, origin y unit idénticos al archivo de configuración, además de at en UTC con milisegundos, value numérico y quality. Usa los mismos criterios que el [contrato JSON](telemetria.schema.json). El adaptador no publica. Puede perder mensajes entre ciclos. No es un consumidor continuo ni un cliente de broker remoto autenticado.
- **Modbus TCP**. Solo función 04 para un registro de entrada de 16 bits, dirección protocolaria de base cero, orden de bytes de red. device identifica la unidad. signed indica interpretación con signo. El valor se obtiene multiplicando la lectura bruta por scale y sumando offset. La hora es la de recepción. Se conserva la lectura bruta y la configuración de conversión. La calidad se registra como Dudosa porque el registro por sí solo no confirma validez ni calibración. Esas lecturas no generan avisos por magnitud.
- Los datos se validan contra la última ficha compartida antes y después de la lectura. Se conservan el protocolo y la hora de recepción. Los duplicados no se vuelven a almacenar. El origen declarado no representa una prueba independiente de autenticidad. Instala la pasarela solo en un sistema administrado y aislado de las redes de control.

Referencias de implementación en [OASIS MQTT 3.1.1](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html) y en la [especificación Modbus, apartado 6.4](https://www.modbus.org/file/secure/modbusprotocolspecification.pdf).

## Modo opcional de red privada

Sin configuración, el servicio usa HTTP exclusivamente en 127.0.0.1. El acceso privado exige una configuración previa del administrador y certificados válidos. No se incluyen claves ni se modificó ningún almacén de confianza. No se ha habilitado en la red del usuario.

El servicio admite la variable AYORK_PRIVATE_CONFIG con la ruta de un JSON externo al repositorio. Se requieren host, port, cert, key y ca. Usa una dirección IPv4 concreta de red privada o 127.0.0.1, un puerto de 1024 a 65535 y rutas absolutas a archivos PEM. cert es la cadena del servidor, key su clave privada y ca la entidad que autoriza a los clientes. El certificado de servidor debe cubrir la IP. Protege los archivos con permisos del sistema. Usa una autoridad dedicada que garantice nombres únicos. El CN del certificado cliente debe coincidir exactamente con el identificador del usuario creado en la consola. Además se exige el código temporal y la membresía activa de su equipo.

El servicio utiliza TLS 1.3 mutuo y valida el origen exacto. No admite comodines de escucha ni hace una degradación automática a HTTP al fallar la configuración. La prueba se ejecutó en bucle local con certificados efímeros de laboratorio sin tocar credenciales reales. No se probó desde una segunda máquina ni se evaluó una PKI corporativa. La validación de revocación PKI, la distribución segura de códigos, el cifrado de disco, los límites de capacidad y la revisión del acceso de red corresponden a una fase de puesta en servicio. No exponer a Internet ni abrir puertos sin autorización. Referencia del [módulo TLS de Node.js](https://nodejs.org/api/tls.html).

## Pruebas

Ejecutar en una copia de trabajo con Node 24. Las pruebas de navegador requieren Playwright y Chrome. La de red usa Python con cryptography y permite elegir el intérprete mediante AYORK_PYTHON. El generador de prueba crea certificados efímeros en memoria. No uses su salida como identificaciones reales.

```text
node tests/ayork_tests.js
node tests/operations.cjs
node tests/network.cjs
node tests/browser.cjs
node tests/integral.cjs
node tests/history.cjs
```

Las pruebas incluyen separación de equipos, almacenamiento y restauración, mantenimiento, credenciales temporales, límites de lectura, TLS mutuo, tramas fragmentadas, rechazo de datos, actualización periódica y correspondencia entre tabla y gráfico. No se utilizaron dispositivos de campo ni servicios de pago.
# AYORK 2.0 | Condición eléctrica y mantenimiento por tendencia

## Una prueba en dos minutos

Abre **Demo-Gemelo.html** del paquete en Chrome o Edge. Funciona sin servidor. Elige un interruptor en la escena o en el selector del inspector y pulsa **Ver mantenimiento y canales**. Si han pasado más de dos minutos desde la apertura, reinicia el ensayo.

| Activo | Qué verás | Cómo interpretarlo |
|---|---|---|
| QF-01 | Subida simulada de 0,2 °C por minuto hasta 24,5 °C | Si persiste la tendencia, el máximo de prueba de 25 °C se alcanzaría 150 segundos después de la última muestra. |
| QF-02 | 26 °C en el último registro | El dato ya supera el máximo de ensayo. Se informa el hecho observado. |
| QF-03 | Calidad dudosa | Se suspende la proyección. La cruz del gráfico identifica una lectura que no se evalúa. |

Las ubicaciones del modelo son conceptuales. El giro y las vistas de planta, perfil e isométrica cambian la proyección de la geometría 3D. La banda de color muestra un canal por activo. SIM identifica un ensayo y MED un origen declarado como medido. El color gris indica un dato ausente, antiguo o de calidad insuficiente. Coral indica una lectura fuera de límites. Ámbar identifica el cruce previsto para el canal analizado.

## Del proyecto a la orden

1. Para proyectos compartidos sigue [Operación](OPERACION.md) y [Seguimiento](SEGUIMIENTO.md). Con Node 24 inicia `node review.cjs`. El HTML personal conserva el diseño local. Las funciones de equipo y el almacenamiento SQLite requieren el servidor.
2. En **Modelo y equipo** abre el proyecto correspondiente a la última ficha compartida. Vincula los activos antes de enviar la ficha. Para superponer datos, el modelo local debe coincidir en proyecto, identificador y etiqueta del activo. Al cerrar sesión se eliminan las etiquetas de telemetría.
3. Selecciona el activo, el canal y la ventana. El seguimiento manual o cada 15 o 60 segundos actualiza el canal en pantalla mientras la pestaña está activa. Las demás etiquetas corresponden al último historial consultado. Actualiza el equipo para recibir cambios en otros canales y órdenes.
4. Confirma el origen, calibración, unidad e intervalo. El editor documenta los límites. Las muestras de la demo y los umbrales de ensayo no establecen valores admisibles para una instalación.
5. En un canal declarado medido, si hay un cruce observado o proyectado, el editor puede preparar una inspección cuando no hay otra orden abierta del activo. Revisa la tarea, el responsable y el vencimiento antes de guardarla. El cierre permanece bajo revisión. La plataforma no acciona equipos.
6. La consulta genera automáticamente un informe del activo y canal seleccionados. Pulsa **Descargar informe**, abre el HTML autónomo e imprime en A4 o selecciona **Guardar como PDF**. Revisa el contenido antes de compartirlo. El informe incluye proyecto, versión, activo, periodo UTC, procedencia declarada, calidad, gráfico, límites, proyección y resumen de órdenes. Omite códigos de sesión, notas de trabajo y responsables. No hay envíos programados ni distribución automática.

## Criterio de proyección

El cálculo utiliza las últimas 10 a 24 lecturas consecutivas de calidad buena de la ventana elegida. El tramo debe abarcar al menos ocho intervalos. Una separación superior a 1,5 intervalos o una lectura dudosa interrumpe el tramo. Si la última muestra es futura, tiene más de dos intervalos de antigüedad o no hay límites, se omite la proyección.

Se calcula una recta por mínimos cuadrados respecto al tiempo transcurrido. Se reservan las tres últimas lecturas y se contrasta su valor con la recta del tramo anterior. Tanto ese ajuste como el completo deben alcanzar R² de 0,85 y tener pendientes del mismo signo. El mayor error de control debe ser como máximo el 20 % del cambio estimado del tramo. Se busca el límite en la dirección de la pendiente hasta el menor de seis intervalos y la mitad del tramo observado. Solo se muestra una hora futura. Los límites vigentes se aplican a toda la vista histórica.

Son criterios de cribado del programa. El algoritmo anticipa posibles cruces de umbral. No calcula vida útil, probabilidad ni fecha de avería. La validación se hizo con datos sintéticos. Para uso en campo hay que contrastar fuentes, umbrales y desempeño con el historial real de cada equipo.

## Reproducibilidad

Con Node 24, Chrome y Playwright disponibles, ejecuta `node tests/condition.cjs`, `node tests/integral.cjs` y `node tests/demo.cjs`. La última prueba genera la demo desde el HTML de la aplicación. También puedes generarla con `node scripts/demo.cjs`. Las pruebas usan fixtures sintéticos, incluso para el flujo marcado como medido, y un servidor temporal en memoria.

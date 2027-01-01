# AYORK 2.0 · Informe final de corrección, pruebas y despliegue

**Cierre del despliegue en GitHub Actions:** 1 de enero de 2027, 02:46:57 UTC  
**Revisión publicada:** `main` · `2ca005bbdc50399971e5b03216fe52a472e11008`  
**Resultado:** cinco hallazgos corregidos, **22 de 22 suites aprobadas** en GitHub Actions y sitio público verificado en Chrome. Las 22 incluyen las 14 suites de la auditoría original. [Revisión publicada](https://github.com/Mikey24-hub/ayork-2-0/tree/2ca005bbdc50399971e5b03216fe52a472e11008) · [Ejecución de GitHub Actions](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53077657599)

## Correcciones y evidencia

| ID | Corrección | Verificación |
|---|---|---|
| **AY-01 · Pérdida de cambios entre pestañas** | El guardado compara la versión leída con la que está almacenada dentro de un bloqueo exclusivo de Web Locks. Ante un conflicto, conserva el borrador de la pestaña y ofrece exportarlo en JSON o recargar el proyecto guardado. La importación y el restablecimiento también usan el guardado protegido. | En Chrome, el intento de una pestaña con datos anteriores conservó el cambio ya guardado. Se descargó el borrador descartado del guardado, se recuperó el proyecto vigente y se comprobó que solo uno de dos guardados simultáneos se aplicó. También pasaron los casos de respaldo corrupto y fallo de cuota. |
| **AY-02 · Despliegue sin pruebas** | GitHub Actions construye el sitio desde una lista explícita de recursos, ejecuta las suites de Node del repositorio y publica el artefacto aprobado. El trabajo de despliegue depende del resultado de las pruebas. | El primer flujo en `main` omitió el despliegue al detectar desbordamientos móviles. Tras corregir el diseño, la prueba de navegador pasó sobre el HTML empaquetado y el despliegue final terminó con éxito. [Despliegue detenido por la compuerta](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53013032703) · [Despliegue final](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53077657599) |
| **AY-03 · Demostración incompatible con CRLF** | El generador normaliza los finales de línea y comprueba cada transformación del HTML. El transporte de la demostración queda desactivado. | Las entradas de prueba con LF y CRLF produjeron el mismo HTML. La variante generada desde CRLF pasó en Chrome, con tres activos, navegación 3D, vista móvil y cero solicitudes HTTP observadas. |
| **AY-04 · Presupuesto de peticiones compartido** | Hay presupuestos por minuto de 120 solicitudes por usuario, 180 por equipo y 900 autenticadas en total. Las solicitudes sin sesión válida tienen un presupuesto separado de 30. El servidor devuelve `Retry-After` al aplicar un límite. | La prueba determinista comprobó los umbrales, la renovación de ventana y que un segundo equipo conserva capacidad cuando el primero agota su cuota. La suite también aprobó las pruebas con TLS mutuo del servicio real. |
| **AY-05 · Auditoría dentro de la respuesta ordinaria** | El esquema SQLite 2 mueve la auditoría a una tabla indexada. La lectura ordinaria excluye el historial. La exportación conserva el formato JSON y consulta páginas de hasta 500 eventos con un corte fijo. La base y los respaldos conservan los eventos. | Se migraron 1.001 eventos de una base con esquema 1, preservando orden y contenido. Se verificó que los eventos posteriores al corte quedan fuera de esa exportación, que cada equipo recibe su historial y que la lectura ordinaria carece del arreglo de eventos. La interfaz descargó el historial mediante la suite integral. |

## PR integrados en `main`

| PR | Cambios integrados | Commit de integración |
|---|---|---|
| [#22](https://github.com/Mikey24-hub/ayork-2-0/pull/22) | Cinco correcciones de auditoría. Durante la integración se restauró el comienzo de las dos entradas HTML truncadas de R20 y se conectó el panel de alimentadores. | [`889f73f`](https://github.com/Mikey24-hub/ayork-2-0/commit/889f73fe087cb5265451e78bec28b54fb81df7b8) |
| [#24](https://github.com/Mikey24-hub/ayork-2-0/pull/24) | Ajuste de formularios para evitar el desbordamiento horizontal detectado por Chrome en Linux, con las mismas comprobaciones de ancho. | [`c7fc4ef`](https://github.com/Mikey24-hub/ayork-2-0/commit/c7fc4efa6eb19d0d91833188edfc70e02d20e5e9) |

Tras integrar el PR #24, `main` aprobó 19 suites y desplegó Pages. La revisión R22 auditada para este cierre es descendiente de `c7fc4ef` e incorpora el PR #25. [Ejecución tras el PR #24](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53013701474) · [PR #25](https://github.com/Mikey24-hub/ayork-2-0/pull/25)

## Resultados de GitHub Actions

El trabajo `test` de la ejecución `53077657599` registró **22 resultados individuales de aprobación**. El trabajo `deploy` terminó con éxito para el mismo commit. [Registro de pruebas](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53077657599/job/164359740023) · [Registro de despliegue](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53077657599/job/164360573314)

| Suite | Resultado | Cobertura principal |
|---|---|---|
| `ayork_tests.js` | Pasó | Sintaxis, módulos B–M y cálculos de referencia. |
| `accounts22.cjs` | Pasó | Cuentas y permisos de equipo en R22. |
| `advanced.cjs` | Pasó | Estudios R17, exportaciones y diseño móvil. |
| `arc-bench.cjs` | Pasó | Banco de 300 casos de arco eléctrico. |
| `browser.cjs` | Pasó | Artefacto estático, conflicto entre pestañas, exportaciones y móvil. |
| `condition.cjs` | Pasó | Calidad, continuidad y proyección de lecturas. |
| `coordination.cjs` | Pasó | Coordinación R15, interconexión FV y exportaciones. |
| `demand19.cjs` | Pasó | Demanda residencial por tablero y entregables R19. |
| `demo.cjs` | Pasó | Generación LF y CRLF, simulación 3D y móvil sin red. |
| `engineering.cjs` | Pasó | Controles R14, FV, planos y exportaciones. |
| `feed20.cjs` | Pasó | Alimentadores y neutro R20, unifilar y móvil. |
| `field.cjs` | Pasó | Shelly simulados, consola de operación y persistencia. |
| `history.cjs` | Pasó | Histórico de telemetría, avisos, huecos y gráfico. |
| `integral.cjs` | Pasó | Activos, revisiones, órdenes, permisos y exportación de historial. |
| `network.cjs` | Pasó | TLS mutuo, presupuestos de solicitudes, MQTT y Modbus. |
| `operations.cjs` | Pasó | SQLite, migración, paginación, restauración y reversión transaccional. |
| `parallel21.cjs` | Pasó | Conductores en paralelo y entregables R21. |
| `progress.cjs` | Pasó | Avance, edición, reinicio y presentación móvil. |
| `reconciliation.cjs` | Pasó | Cotejo de entregables y consistencia de la emisión. |
| `retie.cjs` | Pasó | Controles incorporados, memoria, planos y exportaciones. |
| `spectrum22.cjs` | Pasó | Espectro de armónicos y neutro desequilibrado en R22. |
| `studies.cjs` | Pasó | Estudios R16, entradas inválidas y exportaciones. |

## Evidencia en GitHub Pages

- La URL pública respondió **HTTP 200** en Chrome. El HTML descargado coincidió byte por byte con el archivo de `main` en la revisión `2ca005b`. El identificador del blob de Git calculado sobre la respuesta fue `3e3d91819ea0ef01912d48058adbb4923ba9693a`. [Sitio público](https://mikey24-hub.github.io/ayork-2-0/) · [Blob en GitHub](https://api.github.com/repos/Mikey24-hub/ayork-2-0/git/blobs/3e3d91819ea0ef01912d48058adbb4923ba9693a)
- En un perfil temporal con datos de prueba, dos pestañas abrieron el mismo proyecto. La primera guardó su cambio y la segunda, que tenía una versión anterior, conservó el borrador en memoria. La interfaz ofreció exportarlo o recargar el proyecto guardado.
- Se abrió el panel **Alimentadores y neutro por tablero**. El logotipo, la guía de campo y el aviso de terceros respondieron HTTP 200. La pestaña principal no registró excepciones de JavaScript durante la comprobación. [Guía de campo publicada](https://mikey24-hub.github.io/ayork-2-0/docs/CAMPO.html)

## Entrega y alcance

- La auditoría inicial se hizo sobre `752fc4b`. El parche local corresponde a esa revisión. Los PR integrados son la referencia para los cambios publicados. [Base de la auditoría](https://github.com/Mikey24-hub/ayork-2-0/tree/752fc4b31ea4c852f9fd5a7f5cd3534b282d3f2c)
- Las pruebas del flujo se ejecutaron en Ubuntu 24.04 con Node.js 24.22.3, Chrome, Playwright 1.62.1 y Python 3.12 con cryptography 50.0.2. La comprobación de la URL pública se hizo desde Chrome en Windows. Los ensayos del servidor y los instrumentos usaron bucle local y datos sintéticos.
- El guardado automático protegido requiere Web Locks. En un contexto que carezca del API, la aplicación indica cómo conservar el trabajo mediante JSON. El archivo SQLite se migra al abrirlo con el servidor actualizado. La guía de operación indica respaldar la base antes de actualizar.
- Quedan fuera de esta verificación los instrumentos físicos, la capacidad bajo carga sostenida, el recálculo de libros en Excel y la certificación eléctrica.

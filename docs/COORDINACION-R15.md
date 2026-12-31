# AYORK 2.0 · R15 · Coordinación e interconexión FV

**31 de diciembre de 2026 · Prediseño. Revisión por profesional competente pendiente.**

## Recorrido reproducible

Guarda un respaldo JSON antes de cargar el ejemplo de banco de pruebas en ejemplos/ejemplo-r15.json. Los equipos, datos del operador, registros y tiempos del ejemplo son ficticios. El caso ilustra una pareja de protecciones, sin evaluar el resto de los ramales.

1. En Proyecto completa tensiones, fases, frecuencia, datos del operador, capacidad FNCER, barra TP-01, QG y cortocircuito. Confirma la configuración y la revisión. Identifica si hay sistemas de emergencia o reserva con requisitos particulares.
2. En Solar FV registra la configuración CC interactiva. Después completa **Interconexión FV**. Distingue la potencia nominal de la salida, la entrega prevista y el valor permitido por el operador. Usa el estudio de falla que incluya todas las fuentes. Documenta la aptitud para realimentación, pruebas y desconexión. Guarda la revisión CA antes de registrar curvas.
3. Para cada ramal, en Cuadro de cargas completa Icc máxima y capacidad de corte a la tensión real. En Protecciones elige el ramal, transcribe el estudio y las curvas con envolventes y tolerancias y guarda antes de cambiar de circuito. No supongas que las dos protecciones conducen la misma corriente si hay aportes intermedios.
4. En Normativa revisa cobertura, pendientes y alertas. Comprueba los anexos impresos. Los registros se exportan a JSON y las conclusiones al XLS estático. Al modificar los datos relacionados, revisa los soportes y vuelve a registrar primero la conexión y después la coordinación. La vista previa recalcula con los datos actuales. La memoria advierte si cambió la base. El estado favorable de un contraste no equivale a aprobación.

## Motor TCC-15 · QG y ramal

NTC 2050 segunda actualización, 700.32 y 701.27 para los sistemas a los que aplican. [RETIE Libro 3, 3.8.1](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=30) y 3.3.1.1 m. El registro contempla datos del OR, máxima corriente asimétrica y potencia de cortocircuito, modelos, ajustes, tabla y soporte del manual de operación. No comparar kA asimétricos con kA simétricos como magnitudes intercambiables.

Por fila ingresa corriente en A, despeje máximo del ramal en segundos y actuación mínima de QG en segundos. Usa punto y coma entre campos. De 2 a 120 filas positivas y corrientes crecientes. El ejemplo sintético emplea

```text
100;2;4
1000;0,1;0,3
5000;0,02;0,08
```

- En radial y con corriente común, cada tramo se modela como t = t₀ (I / I₀)^a. El exponente es el cociente entre los incrementos de logaritmos de tiempo y corriente. Se contrasta Δt = 1000 (tQG mín − tRamal máx) en ms, donde el segundo término es el tiempo máximo de despeje del ramal. Se consideran los extremos del intervalo, los nudos y los extremos internos de la diferencia. Sin extrapolación. No suavizar discontinuidades instantáneas. Un contacto, solape o margen inferior al exigido requiere revisión. Comparaciones sin redondear con tolerancia numérica de 10⁻⁸ ms.
- La tabla de la pareja se contrasta por separado con la Icc máxima. Is es el límite selectivo documentado a tensión y ajustes específicos. Nunca se deduce Is de la capacidad de interrupción o de una protección de respaldo en cascada.
- Con aportes diferentes registra la corriente de falla y los tiempos obtenidos al evaluar cada dispositivo con su propia corriente. Solo se revisan los puntos del estudio externo. La continuidad queda pendiente. Para corrientes limitadas, altas energías, instantáneos, múltiples escalones, sobrecargas, fallas a tierra, coordinación diferencial, arranques y selectividad energética se requiere el estudio correspondiente y documentación del fabricante. Consultar IEC 60947-2, anexo A, cuando corresponda.
- En la muestra, desde 200 a 5000 A se obtiene una separación mínima de 60 ms a 5000 A frente al objetivo ficticio de 40 ms. El ensayo de mínimo interior usa 1/I² − 1/I en [1,4], con mínimo −250 ms a 2 A.

## Motor CA-15 · Inversor interactivo único

[RETIE Libro 3, 3.18.2 y 3.18.3](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=107) y NTC 2050 segunda actualización, páginas impresas 818–822 de la copia aportada. No se reproducen las normas.

|Control|Método y alcance|
|---|---|
|705.14, 705.60 y 705.65|Salida CA nominal permanente de placa. S = V I / 1000 kVA en monofásico o √3 VLL I / 1000 en trifásico equilibrado. Método ordinario con 1,25 I ≤ In QFV ≤ Iz corregida y límite de placa. Comprobar aparte excepciones, forma de onda, calidad, terminales y caída o elevación en CA.|
|705.12(A)|Para una sola generación, In QFV no supera el valor nominal de la acometida. Verificar admisibilidad conforme a 230.82(6) y ubicación según 705.31.|
|705.12(B)|Conexión directa a barra con carga. QG + 1,25 I no supera la capacidad de barra en método general. El método de 120 % presupone exactamente dos fuentes en extremos opuestos, dimensionamiento de cargas por el artículo 220 y advertencia permanente. Sin el soporte queda pendiente. No cubre otros métodos, derivaciones o alimentadores intermedios.|
|705.16 y 705.20–32|Comparar Icc total en cada punto con el poder de corte y el valor de cortocircuito del tablero. Verificar aportes, seccionamiento, desconexión dedicada, sujeción, rotulado y protección desde cada fuente.|
|705.40 y 705.42|Comparar peor tiempo ensayado con el máximo aplicable aportado. Registrar evidencia de pérdida de red, reconexión y pérdida de fase cuando corresponda. Sin umbrales predeterminados ni actuación sobre equipos.|
|Conexión al operador|Entrega prevista ≤ aprobada. Si es inferior a la potencia del inversor, incluso cero, se pide evidencia del control. Verificar condición de conexión, protecciones, medida y procedimiento aplicable ante OR, CREG y CNO. AYORK no presenta solicitudes ni comprueba la autenticidad documental. La autorización de energización sigue pendiente.|

El ejemplo usa 56 A, 70 A de diseño y una suma de 130 A sobre barra de 150 A. El tiempo de 120 ms y el límite de 150 ms son datos inventados del banco. No usarlos como ajustes de red.

## Reproducción y cierre

Ejecutar `node tests/coordination.cjs` con Node, Playwright y Chrome instalados. Se generan PDF, SVG y JSON locales. La revisión exige adjuntar curvas, tablas originales, memoria de cortocircuito, acta de ensayos, aprobación vigente del OR y registro firmado con nombre, matrícula, fecha y alcance. Los anexos identifican soportes declarados. La aprobación documental previa de una ficha no sustituye la firma del estudio.

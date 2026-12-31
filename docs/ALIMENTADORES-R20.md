# AYORK 2.0 R20 · Alimentadores y neutro

## Del tablero a los entregables

1. Registra el estudio residencial en **Cuadro de cargas** con un código por tablero y la asignación de todos los circuitos. La demanda del artículo 220 se mantiene en su anexo y en la hoja **Demanda**.
2. Abre **Conductores → Alimentadores y neutro por tablero**. Ingresa longitud de ida, temperatura, agrupamiento, temperatura de terminales, interruptor propuesto, caída objetivo, datos de cortocircuito y soporte. El modelo incluye todos los conductores del alimentador, también el neutro, en el mínimo de portadores declarado.
3. Identifica el tipo de carga. Si un conjunto de estufas o secadoras tiene carga de neutro documentada, registra el mayor valor unitario que lo cubra. Si se omite, AYORK usa la potencia aparente de referencia completa sobre V L–N para cada unidad. Solo usa cero cuando el equipo o el sistema documentado no necesita corriente de neutro.
4. Descarga de **Informes** el libro XLSX, la memoria y la lámina de tableros. Comprueba el identificador de emisión. En el XLSX, **Alimentadores** recalcula corriente máxima, neutro, ampacidades y caída a partir de las entradas exportadas. El cotejo compara corrientes, calibres, ampacidades y caída con la emisión. Los cambios de geometría, placas, fases o calibre deben registrarse de nuevo en AYORK para regenerar el expediente completo.

## Método y alcance

| Comprobación | Tratamiento en AYORK |
|---|---|
| Fases, NTC 2050, 215.2(A)(1), 220 y 430.24 | Para la selección se usa una envolvente de carga conectada por fase, sin trasladar a una sola fase el total diversificado del tablero. Suma las corrientes, aplica 125 % a las cargas no motrices continuas y añade 25 % del motor de mayor corriente de cada fase. La parte no asignada de la carga general por área se agrega a cada fase por precaución. Este método puede seleccionar una sección mayor y conserva por separado la demanda normalizada. |
| Neutro, 215.2(A)(2), 220.61 y 250.122 | Envolvente de corriente de las cargas L–N y aportes de equipos de cocina/secado. Sin reducción por cancelación fasorial ni por diversidad del neutro. Se respeta el calibre base de 250.122 como mínimo del neutro. |
| Cargas no lineales, RETIE Libro 3, 3.27.1 f | En 3F con neutro, si se adopta IEEE 519 o IEEE 1100, se toma el mayor entre la envolvente base de N y 1,73 veces la corriente de fase. La vía IEC 60364-5-52 se remite a estudio externo con tercer armónico medido o conocido con precisión. Los casos no lineales fuera del dominio trifásico se marcan pendientes. |
| Cu y protección, 110.14(C), 240.4 y 310.15(B) | Catálogo existente de Cu 90 °C. Se toma el menor valor entre ampacidad corregida y capacidad de terminal. Se contrasta Ib ≤ In ≤ Iz y los límites para conductores pequeños. El calibre de PE se muestra como base y se advierte si procede revisar el incremento proporcional de 250.122(B). |
| Caída de tensión, RETIE Libro 3, título 26 f | Con la corriente envolvente se acota la caída por fase y por neutro con el módulo de R+jX. Se verifica el peor tramo L–N o L–L, el máximo de 5 % para alimentador más ramal y el máximo de 3 % para acometida. Con estudio activo, cada ramal consulta el alimentador de su propio tablero. |
| Cortocircuito | Se contrasta la Icc registrada con la capacidad de interrupción registrada. Selección del calibre y corte son comprobaciones separadas. Verificar placa, tensión, coordinación, método de instalación y condiciones de ensayo. |

Dominio de prediseño con tableros aguas abajo en paralelo, hasta 600 V y 60 Hz. Un conductor de Cu por fase y neutro. Requieren revisión externa los conductores en paralelo, el dimensionamiento de la acometida, las condiciones especiales de 215.2(A)(3), neutros compartidos entre tableros, sobrecarga y armónicos fuera de los supuestos, y las excepciones de ajuste o de protección. Si la combinación no cabe en el catálogo disponible, AYORK muestra calibre pendiente.

## Compatibilidad

Armados BT/MT salió de la navegación y de la interfaz. Los respaldos antiguos pueden conservar el campo histórico y sus referencias documentales. Esto mantiene la importación de proyectos anteriores y los documentos del paquete v7.

## Evidencia

- `node tests/feed20.cjs` abre el proyecto, registra dos alimentadores por la interfaz y prueba límites de ampacidad, In, Icc, portadores, neutro, 173 %, longitud y unifilar. Comprueba Ajustes, Acerca de AYORK y la vista móvil.
- `powershell -File tests/verify-feed20.ps1` recalcula la hoja en Excel y verifica los calibres y las corrientes del archivo emitido. Cambia temporalmente calibre, longitud y factor de neutro para confirmar el aviso de diferencia, y cierra sin guardar.

[RETIE 40284/2026, Libro 3, título 26 f](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=144) · [RETIE, Libro 3, 3.27.1 f](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=145) · [ICONTEC, NTC 2050 segunda actualización](https://www.icontec.org/wp-content/uploads/2022/06/Huella-Confianza-ED1-2021.pdf#page=17)


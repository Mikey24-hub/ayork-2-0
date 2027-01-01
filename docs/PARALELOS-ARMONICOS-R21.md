# AYORK 2.0 R21 · Alimentadores en paralelo y neutro con armónicos

## Preparar el caso

En **Conductores → Alimentadores y neutro por tablero**, selecciona los conductores por fase y neutro. Para un solo juego se conservan las reglas de R20. Para dos a seis juegos se exige sección mínima de 1/0 AWG Cu por conductor, soporte de reparto e identificación del tendido.

Registra la verificación de longitud, material, sección, aislamiento, conexiones en ambos extremos, aptitud de terminales y características de las canalizaciones. En tendidos separados cada canalización contiene un juego completo. En canalización compartida, cuenta las fases y los neutros de todos los juegos junto con los demás conductores portadores. Confirma disposición, llenado, diámetro y disipación en sitio.

El cálculo suma las ampacidades individuales ajustadas. Para caída de tensión usa la longitud de un juego y su impedancia equivalente a 60 Hz dividida entre la cantidad de juegos, bajo reparto simétrico. La sección del PE se muestra como referencia a partir de la protección común. Para cada instalación confirma la disposición, el número y el calibre efectivo de los PE bajo 250.122(F), así como cualquier aumento que corresponda por 250.122(B).

## Ruta de armónicos

| Opción | Cálculo y alcance |
|---|---|
| IEEE 519 o IEEE 1100 | Se conserva la comprobación RETIE de 1,73 veces la corriente de fase en el caso trifásico con cargas no lineales. |
| IEC 60364-5-52:2024 | Se aplica el anexo E revisado, tabla E.52.1, para un caso trifásico equilibrado, cobre y misma sección en fase y neutro. En paralelo se limita a juegos separados equivalentes con IzB documentada por juego. |
| Evaluación externa | Se mantiene para casos no equilibrados, armónicos con reparto no uniforme, configuraciones fuera de alcance o contenido triplen superior al 50 %. |

En la ruta IEC registra los cuatro valores de diseño por fase en A RMS. **I₁** es la fundamental, **I₃** es el tercer orden conocido, **I₃ₙ** es el RMS de los órdenes múltiplos de tres, e **Iₕ** es el RMS del conjunto de armónicos. Documenta el punto, el espectro y el escenario de carga. La opción presupone un caso equilibrado con neutro fundamental despreciable y triplen superpuestos. No extrapoles este método a un neutro con desequilibrio sustancial.

La fase resulta de √(I₁² + Iₕ²) y el neutro de 3·I₃ₙ. El factor IEC se elige en el escalón inmediato superior del contenido 100·I₃ₙ/I₁. Para cada sección candidata da la **IzB IEC por juego** ya corregida por sus condiciones de instalación y agrupamiento, antes del factor de armónicos. Ejemplo de formato `1/0=140;2/0=155`. Debe proceder de la tabla o ficha apropiada y quedar identificada en el soporte. No se sustituye la base IEC por la ampacidad del catálogo NTC.

AYORK contrasta I₁ con el factor IEC por la IzB total y verifica adicionalmente la carga térmica equivalente mediante suma de cuadrados para la misma sección. Las comprobaciones de intensidades RMS y ampacidad NTC permanecen separadas. La caída corresponde a la fundamental y exige un estudio adicional si debe verificarse la distorsión de tensión o la impedancia armónica. Conservar evidencias de reparto real, maniobra, continuidad, protección y cortocircuito.

## Emisión y pruebas

- Usa el XLSX, la memoria y el unifilar generados desde el mismo proyecto. La hoja **Alimentadores** recalcula el número de juegos, corrientes, ampacidad, caída y factor IEC sobre las entradas exportadas. Para cambiar la selección de calibres, vuelve al proyecto y emite de nuevo.
- La impresión agrupa secciones consecutivas que caben en A4. Conserva las láminas numeradas, las secciones y el identificador de emisión. La vista de trabajo conserva la estructura anterior.
- `node tests/parallel21.cjs` compara el PDF convencional y el compacto, revisa controles de entrada, comprueba el contenido de los bloques y usa los botones reales del navegador.
- `powershell -File tests/verify-parallel21.ps1` recalcula el libro en Excel y comprueba el efecto de modificar temporalmente el número de juegos o la corriente triplen.

[RETIE 40284 de 2026, Libro 3, 3.27.1 f](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=145) · [IEC 60364-5-52 edición 3.1](https://webstore.iec.ch/en/publication/103734) · [Vista previa IEC 2024, anexo E](https://cdn.standards.iteh.ai/samples/iec/iec-60364-5-52-2009-amd1-2024/6ec43125c3f148d3b4fe58bb8ab26d8b/iec-60364-5-52-2009-amd1-2024.pdf#page=7) · NTC 2050 segunda actualización, 215.2, 250.122, 310.10(H) y 310.15(B).


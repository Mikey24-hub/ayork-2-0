# AYORK 2.0 · Malla y control de cálculo

## Cómo usar el estudio

1. En Puesta a tierra, abre el caso de referencia para explorar el mapa. Para trabajar con datos propios vacía la geometría de ejemplo y selecciona malla rectangular, terreno homogéneo y frecuencia de proyecto de 50 o 60 Hz. Registra longitudes en m, diámetro de la varilla en m y del conductor horizontal en mm. Indica el estudio de falla, la resistividad en Ω·m y la condición de la superficie.
2. Introduce la corriente máxima de malla documentada o la falla simétrica en A con su soporte, división Sf y decremento Df. No apliques Df dos veces. Justifica la duración del choque, las protecciones de respaldo y el escenario más desfavorable. El intervalo evaluado es de 0,03 a 3 s.
3. Para la transferencia registra el servicio, el sentido y las coordenadas del receptor en m. El origen es la esquina superior izquierda. Repite para cercas, tuberías, pantallas, neutros y demás servicios accesibles. Guarda el CSV de campo y el PDF de cada caso antes de cambiar la ruta. Solo se conserva un resultado activo. El respaldo JSON conserva las entradas y exige volver a simular.
4. Ejecuta **Simular y anexar a la memoria**. Revisa SPT-04 y SPT-05. Si falta una ruta o un límite, la evaluación está incompleta. Un valor dentro de un límite en un escenario no demuestra seguridad de la instalación.

## Qué calcula el modelo

Se consultó la traducción facilitada de IEEE Std 80-2013 cuya portada indica Cor 1-2015. [Ficha IEEE](https://standards.ieee.org/ieee/80/4089/) y [proyecto de revisión](https://standards.ieee.org/ieee/80/12145/). Confirmar la edición exigible para cada contrato y la versión oficial ante cualquier discrepancia.

- Ecuación 57 para Rg y ecuaciones 85 a 99 para Em y Es. La aproximación de malla requiere separación igual en ambos ejes, de 2,5 a 22,5 m, área de 6,25 a 10 000 m² y profundidad estrictamente entre 0,25 y 2,5 m. La interfaz admite hasta 20 celdas por eje, sin varillas o con cuatro en las esquinas.
- Ecuación 27 para Cs y ecuaciones 29, 30, 32 y 33 para umbrales. Se usa 50 kg en las comparaciones. El cálculo de 70 kg se muestra para contraste. La capa resistiva solo ajusta los límites. Si es más conductora que el suelo se requiere otro modelo.
- Aproximación numérica propia según el enfoque general de 16.8. Se integran fuentes lineales en un semiespacio homogéneo y sus imágenes. Se resuelven corrientes por segmento a potencial común. La suma de corrientes fija la resistencia y el campo se escala a la Ig elegida. Se detiene si la solución es no física o rebasa 490 elementos. El cambio de Rg al refinar no garantiza convergencia de las tensiones locales.
- La cuadrícula de 33 × 33 puntos cubre el rectángulo y 2 m adicionales por lado. La simetría reduce el barrido de paso de un metro, con 16 orientaciones y refinamiento en 32. El contacto supone metal accesible en toda la malla y hasta un metro fuera. Los máximos son muestras. Em y la envolvente de contacto corresponden a ubicaciones y modelos distintos.
- Transferencia prospectiva entre servicio y terreno local por diferencia fasorial. Los extremos ideales son GPR y cero. Para un servicio real se requiere el fasor recibido respecto de tierra remota con fase relativa a Ig. Revisar por separado contacto simultáneo entre metales, superficie en destino, inducción, retorno por redes conectadas, cerramientos, discontinuidades y suelos estratificados. El modelo no resuelve estas redes.

## Pruebas de referencia

El anexo B.1 usa 70 × 70 m, 10 × 10 celdas, profundidad 0,5 m, diámetro 10 mm, 400 Ω·m e Ig de 1 908 A. La estimación simplificada da Rg de 2,776 Ω y Em de 1 001,61 V frente a 2,78 Ω y 1 002,1 V redondeados en el ejemplo. B.2 contrasta solo las ecuaciones de longitudes equivalentes y Em y Es con 150 m de varilla. La geometría de las veinte varillas no se reproduce en la interfaz.

El modelo numérico de B.1 con 440 elementos da Rg de 2,638 Ω frente a 2,67 Ω del cálculo informático citado en el anexo. Su GPR es 5 034 V. El contacto muestreado supera el límite local de 621,04 V para 50 kg. El anexo usa 70 kg y redondea Cs. AYORK conserva la precisión interna. La ruta del PDF es ficticia. Ninguno de estos resultados corresponde a una obra real.

Se probaron simetría, proporcionalidad, fasor opuesto, cuatro varillas, rechazo de entradas inválidas, invalidación del informe, respaldo, ancho de 390 px e impresión de seis páginas en Chrome.

## Matriz de revisión de Excel

Las dos copias conservan los originales por separado. Se procesaron 23 153 fórmulas y se añadió un control por libro. Se revisaron 6 170 expresiones nuevas o modificadas mediante el motor de cálculo y comprobaciones estructurales. De las 23 155 posiciones finales, 579 admitieron contraste aritmético adicional sin diferencias, 15 235 solo se recalcularon y 7 341 devolvieron vacío. La segunda comprobación reutiliza algunos resultados intermedios del libro. El recálculo utilizó Artifact Tool. Falta la validación en Excel de escritorio. Las celdas auxiliares, ceros, valores inferidos y errores absorbidos por IFERROR requieren revisión con datos reales.

| Alcance | Fuente consultada | Resultado y condición |
|---|---|---|
| Inicio y Tableros | NTC 2050 segunda actualización, tablas 220.12 y 220.42 | Se ajustó la carga residencial a 33 VA/m². Los tramos de demanda general coinciden para vivienda. Revisar áreas y categorías. |
| Multifamiliar | 220.55 y 220.84 | Se cotejaron los tramos de la columna C y los factores opcionales. Verificar potencias de placa, notas de la tabla y elegibilidad antes de aplicar. |
| Cargas, Calc y Tableros | 310.15(B)(16), (2)(a) y (3)(a) | Se cotejaron las capacidades de cobre representadas. Se añadió agrupamiento al alimentador. Se limita la selección térmica a 21–55 °C, aislamiento de 90 °C y terminales de 60 o 75 °C. Verificar cantidad de portadores de corriente, método de instalación y excepciones. |
| PE | RETIE 3.12.2.3 y NTC 250.122 | Coinciden los escalones de cobre de 15 a 800 A representados. Verificar aumento por sobredimensionamiento, conductores en paralelo y excepciones. |
| Caída | RETIE Libro 3 título 26 literal f | Se añadió control de 3 % en acometida y tope combinado de 5 % en alimentador y ramal. Comprobar a plena carga de diseño. Revisar el supuesto de factor de potencia 0,9. |
| Verificaciones | RETIE 3.12 y controles de ingeniería | Resistencia de varilla orientativa. La sección térmica exige justificar k. Confirmar impedancias, aportes, despeje, capacidad de interrupción y coordinación con el estudio real. |
| Otras hojas | Enlaces, balance, catálogos y representación | Recálculo y revisión estructural. Faltan comprobaciones independientes del balance completo, ocupación de tubería, motores, protecciones, datos del operador y correspondencia del unifilar con la obra. |

Se ensayaron fallas de factor de potencia, cantidad, longitud, tensión, impedancia, resistividad y tiempo. Registrar el tablero antes de cargar circuitos. Revisar todas las exclusiones antes de utilizar totales. El estado OK solo describe controles internos.

[RETIE, Libro 3](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf) · [Portal del Ministerio](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-instalaciones-el%C3%A9ctricas-retie/)

Determinar el régimen de transición y la aplicabilidad de cada remisión. Los artículos 3.3.3.3 y 3.12 exigen abordar los riesgos de exposición. La tensión prospectiva no se ingresa como tensión aplicada al cuerpo en la tabla 3.12.1.a. Antes de emitir un diseño se necesitan revisión profesional, estudio del sitio y mediciones pertinentes.
# AYORK 2.0 · Ingeniería R14

**30 de diciembre de 2026 · Prediseño · Revisión profesional pendiente**

## Recorrido de uso

1. Guarda un respaldo JSON. Abre el proyecto o el ejemplo residencial. En Modelo de instalación registra las fichas de equipos con fabricante, revisión, procedencia y fecha. Vincula al ramal los activos de protección o conductores pertinentes.
2. En Conductores selecciona un ramal y completa el perfil Cu. Aplicar reemplaza ampacidad, factores, R/X de referencia y fuente, conserva el interruptor y revoca la confirmación de cortocircuito. Contrasta R/X con el fabricante. Una edición manual posterior de esos valores deja el perfil en revisión. El dimensionamiento automático omite los perfiles activos.
3. En Protecciones revisa las diferencias y en el cuadro de cargas corrobora Icc e Icu/Icn con el estudio correspondiente. Revisa la tensión de empleo, número de polos, curva, clase de equipo, capacidad de corte a esa tensión, diferenciales, DPS y selectividad.
4. En Solar FV completa el objetivo energético y las placas. Añade las referencias desde la biblioteca. La selección copia fabricante, modelo y revisión. Los parámetros se transcriben y verifican aparte. Confirma la mínima ambiente de diseño. Usa **Registrar en memoria** para conservar la versión evaluada. Los cambios en pantalla siguen como borrador hasta repetir el registro.
5. Revisa Normativa, avance, unifilar y memoria. Un escenario FV registrado reserva 5 puntos de los 15 de conductores para la revisión CC. El proyecto sin FV mantiene la distribución anterior. La aprobación documental sigue reservada al revisor. Usa JSON para conservar el proyecto completo. XLS es una salida estática, los libros XLSX de R13 se conservan sin cambios.

## Fichas de cálculo · versión 14.0

|ID|Datos y método|Criterio y límites|
|---|---|---|
|FV-14A|Escenario con un inversor, series iguales por seguidor. Conteo propuesto = módulos por serie × cadenas en paralelo × MPPT. Comparar con el objetivo mensual en kWh, HSP y PR.|La diferencia se marca aunque sea un sobredimensionamiento intencional. Modelos de placa homogéneos ≥100 W. Sin optimizadores, baterías ni seguidores con entradas desiguales.|
|FV-14B|Voc frío = Ns Voc [1 + βVoc (Tmin ambiente − 25)/100]. Vmp análogo con βVmp, usando Tmin como aproximación fría y la máxima de célula declarada. V, °C, %/°C.|NTC 2050 690.7, método de placa. Edificios uni/bifamiliares 600 V y otros edificios 1000 V. Comparar por separado con el inversor, sin margen si hay igualdad. La aproximación de MPPT exige validación de fabricante.|
|FV-14C|Por MPPT, comprobar Np Imp y Np Isc en STC frente a límites de entrada. Imax = 1,25 Np Isc. La salida común requiere antes de ajustes al menos 1,25 Imax y tras ajustes al menos Imax. Por cadena usar Np = 1.|690.8(A) y (B), método ordinario. Sin excepción al 100 %. Las ampacidades CC se ingresan con soporte. Verificar condiciones ambientales, bifacialidad y otros aportes. La tolerancia interna del 2 % en W frente a Imp × Vmp es una advertencia de coherencia.|
|FV-14D|Si se prevé fusible FV por cadena, comparar corriente nominal con 1,5625 Isc y tope del módulo. En red, Voc ≥80 V activa un aviso conservador de posible operación en ese rango.|690.9 y RETIE 3.17.23. La necesidad del fusible, excepciones, corriente inversa, tensión respecto a tierra, seccionamiento, arco, falla a tierra, rayos, sombras, maniobra e interconexión requieren verificación externa.|
|CU-14|Iz = mínimo entre ampacidad de aislamiento Cu 90 °C por factores de temperatura y agrupamiento, y ampacidad de la terminal limitante 60 o 75 °C. Temperatura efectiva 10 a 85 °C, fracción hacia la banda superior. Conteo entero positivo.|310.15(B)(16), (2)(a), (3)(a) y 110.14(C). Canalización ordinaria. Aplicar solo si corresponde la clasificación térmica y el método. Verificar exposición solar, neutro, agrupamiento y excepciones.|
|PR-14|Ib ≤ In ≤ Iz en A, límite ordinario 15/20/30 A para Cu 14/12/10 AWG. PE base de cobre por escalón superior hasta 800 A. Contraste de Ue con tensión del circuito y de polos con fases activas.|240.4(D), 250.122, RETIE 3.17.19 y 3.27.3. Sin dimensionar aumentos del PE, paralelos, maniobra del neutro, motores, selectividad ni excepciones. El unifilar muestra PE base, sujeto a revisión.|

## Verificación reproducible

Ejecutar desde la raíz con Node, Playwright y Chrome mediante `node tests/engineering.cjs`. Los valores se comparan sin redondeo previo. La prueba de punto flotante usa tolerancia absoluta de 10⁻⁸ para la ventana y la ampacidad.

- Caso FV ficticio de 40 módulos de 500 W, dos seguidores y dos cadenas por seguidor. A −5 °C, Voc = 545 V. Vmp entre 320 y 448 V. Dos cadenas de 13 A de Isc exigen 40,625 A antes y 32,5 A después de ajustes por salida común.
- Ramal 12 AWG Cu, 40 °C, cuatro activos, terminal 75 °C. El menor entre 30 × 0,91 × 0,8 y 25 resulta 21,84 A. Comprobar por separado el máximo ordinario de protección de 20 A.
- Los ejemplos conservan alertas intencionales. No representan una instalación aprobada. Adjuntar estudios y registrar nombre, matrícula, fecha, alcance y decisión del profesional responsable.

Fuentes consultadas · [Ministerio de Minas y Energía, RETIE](https://www.minenergia.gov.co/es/misional/energia-electrica-2/reglamentos-tecnicos/reglamento-t%C3%A9cnico-de-instalaciones-el%C3%A9ctricas-retie/) · [Libro 3, equipos y FV](https://www.minenergia.gov.co/documents/15921/Libro-3-Resolucion-40284-23-06-2026.pdf#page=91) · NTC 2050 segunda actualización aportada por el usuario, páginas impresas 107, 154, 188–189, 191 y 773–775. 


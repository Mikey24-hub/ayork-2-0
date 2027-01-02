# Motor de informes de AYORK

## Emitir un estudio

1. Completa los datos y revisa los avisos de los módulos que correspondan.
2. En **Entregables**, selecciona **Emitir Excel y abrir PDF**. AYORK descarga el libro y abre la impresión de la memoria. Selecciona **Guardar como PDF** en el navegador.
3. Compara el código de emisión y la versión del informe en la portada y en **Control** del Excel. La versión también queda en el atributo `data-ayork-report-version` de cada SVG.
4. En **Cuenta → Equipo y revisiones → Revisión documental**, adjunta ese PDF y confirma ambos códigos antes de enviar. AYORK adjunta el Excel y los unifilares de la versión actual. La revisión profesional sigue en el flujo de aprobación del proyecto.

En el Excel, **Circuitos** y las hojas de demanda, alimentadores y neutro conservan las fórmulas y filtros. **Emitido** guarda los valores del momento de emisión. **Indicadores** reúne potencias, avance y corrientes. **Anexos emitidos** transcribe las tablas, criterios, observaciones y referencias de la memoria. **Figuras** contiene los gráficos y planos emitidos. Para incorporar cambios de un estudio en el PDF, actualiza los datos en AYORK y vuelve a emitir.

La memoria y los unifilares conservan el logo, los datos de empresa y la reserva de firma configurados en Ajustes. Las figuras del PDF permanecen vectoriales. El libro incluye sus propias hojas y fórmulas y usa imágenes insertadas para las figuras compartidas.

## Informe de condición eléctrica

En **Cuenta → Operación de activos → Histórico y condición**, selecciona un canal y consulta la serie. **Excel de condición (.xlsx)** descarga las lecturas, el resumen y la gráfica. **Descargar informe** guarda la versión HTML imprimible. Ábrela y selecciona **Guardar como PDF** en el diálogo de impresión. El código del nombre de ambos archivos y del encabezado identifica la misma consulta. Si está activo el seguimiento automático, verifica el código de los dos archivos antes de enviarlos.

Los datos simulados mantienen su identificación. El informe utiliza la calidad registrada y los límites configurados del canal. Los resultados y la proyección se presentan para revisión.

## Implementación y comprobaciones

El motor reutiliza los cálculos de proyecto, demanda, alimentadores, conductores, protección, cortocircuito, arco, puesta a tierra, rayos y Solar FV. Captura la memoria y sus anexos antes de preparar el Excel. El empaquetador XLSX es compartido con condición eléctrica, que toma una instantánea de la consulta del canal. AYORK comprueba que el estudio siga vigente antes de abrir el PDF desde la emisión conjunta o de enviar un expediente.

La versión identifica el contenido de la emisión y es independiente de la revisión que asigna el profesional. El servicio vigente admite hasta 2 MB para el Excel, 4 MB para el PDF y 12 láminas unifilares por expediente.

Las pruebas de regresión cubren el ejemplo integral, el cotejo contra las fórmulas existentes, la identidad de empresa, la exportación de una serie simulada y el envío de un PDF generado en el navegador para revisión documental.

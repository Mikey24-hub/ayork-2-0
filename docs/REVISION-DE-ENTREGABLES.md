# Revisión de planos y cálculos en AYORK

Este flujo se ejecuta en el servicio colaborativo de AYORK. El administrador del equipo concede acceso al proyecto con el rol apropiado. La publicación estática de GitHub Pages ofrece la aplicación, mientras que el servicio y su base SQLite conservan las revisiones y los archivos.

Abre **Cuenta** en la barra superior o desde **Ajustes**. En GitHub Pages encontrarás el acceso al servicio del equipo. Si trabajas en tu computador, ejecuta `node review.cjs` con Node.js 24 y usa la dirección que imprime la terminal. Dentro del servicio, **Cuenta** abre el formulario de inicio de sesión y el registro por invitación. La invitación la emite el administrador. Si preparaste los cálculos en GitHub Pages, exporta el proyecto como JSON desde Ajustes e impórtalo en el servicio.

1. En el proyecto activo, exporta la memoria a PDF y anota el identificador de emisión que aparece en el documento.
2. Abre **Revisión de planos y cálculos**. Adjunta la memoria, verifica su emisión y presenta la revisión. AYORK genera el Excel y el unifilar del mismo proyecto y registra el identificador común.
3. Una persona con rol de revisor abre la revisión, descarga los documentos y registra su decisión para el grupo de planos y el grupo de cálculos. Cada decisión exige una justificación. El autor de la entrega debe tener un revisor distinto.
4. La revisión queda aprobada cuando ambos grupos se aprueban. Para incorporar correcciones, el editor presenta una nueva revisión. Las decisiones anteriores quedan en el historial.

El detalle identifica los archivos añadidos, modificados y retirados mediante sus huellas SHA-256. Cada evento conserva fecha, usuario y comentario. La aprobación registra la decisión documental del equipo. La firma y la responsabilidad profesional se gestionan de acuerdo con el proyecto.

La suite `node tests/documents25.cjs` registra al editor desde la interfaz, inicia sesión con la cuenta del revisor, presenta el expediente, descarga los archivos y aprueba ambos grupos. También comprueba el aislamiento por proyecto, las observaciones y la conservación del historial al reiniciar el servicio. Los archivos de cotejo corresponden al mismo caso de armónicos y comparten el identificador de emisión.

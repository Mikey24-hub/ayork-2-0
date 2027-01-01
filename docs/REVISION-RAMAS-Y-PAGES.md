# AYORK · Revisión de ramas y GitHub Pages

Se revisaron las doce ramas de trabajo con el commit más reciente por fecha de GitHub. La comparación tomó como base `main` en `82f0589`, la fusión del PR #27. Las doce ramas ya estaban contenidas en `main`. Una ejecución sin asociación indica que la consulta del commit no devolvió una ejecución por solicitud de cambios.

| Rama | Fecha UTC del commit | Commits exclusivos frente a main | Workflow asociado |
|---|---|---:|---|
| `codex/ayork-permisos-proyecto` | 2027-01-01 | 0 | Falló |
| `codex/ayork-cuentas-r23` | 2027-01-01 | 0 | Pasó |
| `codex/ayork-armonicos-y-cuentas-r22` | 2027-01-01 | 0 | Pasó |
| `codex/ayork-paralelos-r21` | 2027-01-01 | 0 | Pasó |
| `codex/ayork-correcciones-auditoria` | 2026-12-31 | 0 | Pasó |
| `codex/ayork-alimentadores-r20` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-demanda-r19` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-r17-r18` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-estudios-r16` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-coordinacion-r15` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-ingenieria-r14` | 2026-12-31 | 0 | Sin ejecución asociada |
| `codex/ayork-retie-2026` | 2026-12-31 | 0 | Sin ejecución asociada |

El [workflow de main](https://github.com/Mikey24-hub/ayork-2-0/actions/runs/53080180638) fallaba al interpretar el JavaScript de los dos HTML publicados. Comparé los archivos del PR #27 con el paquete local verificado. Las diferencias binarias correspondían a `index.html` y `AYORK.html`. También revisé un fallo previo de guardado simultáneo al ejecutar la prueba con archivos locales.

El [PR #28](https://github.com/Mikey24-hub/ayork-2-0/pull/28) restauró ambos HTML completos y confrontó el SHA del blob de GitHub con el local. El ensamblado de Pages comprueba UTF-8, igualdad de las dos entradas y sintaxis de los scripts en línea antes de copiar el sitio. La prueba de dos pestañas conserva la comprobación de conflicto y usa un origen HTTP compartido. No se excluyó ninguna suite del workflow.

GitHub Pages publica la aplicación estática. El inicio de sesión, los espacios privados y la aprobación documental se ejecutan con el servicio local `review.cjs`. Los documentos enviados a ese servicio permanecen en SQLite y no se publican en Pages.

[GitHub Docs · Workflows de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

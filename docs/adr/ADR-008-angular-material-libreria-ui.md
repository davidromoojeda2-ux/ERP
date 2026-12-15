# ADR-008 Angular Material y Angular CDK como kit de componentes de la web, envueltos en la librería compartida `ui`

| Campo | Valor |
|---|---|
| Estado | **Aceptada** por la persona responsable del proyecto el 2026-12-05, que eligió Angular Material en lugar de PrimeNG. **Confirmada** el 2026-12-15, al descartar [ADR-020](ADR-020-estilos-propios-cdk.md) |
| Fecha | Propuesta: 2026-12-04 (con PrimeNG) · Aceptada: 2026-12-05 (con Angular Material) |
| Archivo | Se llamaba `ADR-008-primeng-libreria-ui.md`; se renombró al cambiar de kit |
| Requisitos | RNF-13, RNF-23, RNF-24, RF-SEC-16; `docs/02` §9; `docs/04-direccion-visual-v2.md` |
| Relacionados | ADR-002 (Angular), ADR-014 (componentes que reciben el permiso) |

## Contexto
El ERP web tiene decenas de pantallas de datos: tablas con paginación, orden, columnas y exportación; filtros; formularios con campos de monto, serie e IMEI; diálogos y paneles. Restricciones:
- Toda pantalla se arma con la librería compartida `ui` y los tokens de la dirección visual v2, sin colores, tipografías ni espaciados literales (RNF-23).
- WCAG 2.2 AA (RNF-13); cada componente compartido tiene catálogo visual y pruebas propias.
- La dirección visual v2 ("etiqueta técnica") no es Material Design: el kit debe dejarse tematizar a fondo.

Si no se decide, cada pantalla elige componentes distintos, el estilo diverge y cambiar de kit obliga a tocar todas las pantallas.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| PrimeNG, envuelto en `ui` (propuesta del 2026-12-04) | Licencia MIT; catálogo amplio para ERP (tabla de datos avanzada, árbol, calendario); tematización por tokens de diseño | Ciclo de versiones ajeno al de Angular, con cambios de API entre versiones mayores; el soporte extendido de versiones antiguas es de pago | Medio |
| **Angular Material + Angular CDK, envueltos en `ui`** | Mantenido por el equipo de Angular y publicado con las mismas versiones mayores; licencia MIT; accesibilidad sólida; temas de Material 3 con variables CSS del sistema y ajustes por componente; CDK con tabla, overlay, scroll virtual, arrastrar y soltar y utilidades de accesibilidad | Impone el lenguaje de Material Design, que hay que adaptar a la dirección v2; menos componentes listos para datos densos (exportación, selección de columnas, columnas fijas) | Medio: más trabajo de estilo y algunos componentes propios sobre CDK |
| Librería propia solo sobre Angular CDK | Control total del diseño | Construir y mantener todos los controles de formulario, calendario y selectores, con su accesibilidad | Alto para el tamaño del equipo |

## Decisión
Se adopta **Angular Material con Angular CDK, siempre envueltos en la librería `ui`** (prefijo `ts-`), por decisión de la persona responsable del proyecto:
- Las pantallas usan solo componentes `ts-*` (`ts-data-table`, `ts-filter-bar`, `ts-form-field`, `ts-money-input`, `ts-serial-input`, `ts-status-badge`, `ts-permission-matrix`, `ts-action-button`…). Una regla de lint prohíbe importar `@angular/material` y `@angular/cdk` fuera de `libs/ui`.
- El tema de Material 3 se genera desde los tokens v2 (variables del sistema, densidad compacta para tablas y formularios, ajustes por componente). Stylelint prohíbe valores fuera de los tokens.
- Lo que Material no trae se construye en `ui` sobre CDK: `ts-data-table` (sobre `mat-table`, orden y paginador, más selección de columnas y exportación), `ts-permission-matrix`, `ts-money-input` y `ts-serial-input`.
- `ts-action-button` y la directiva `*hasPermission` reciben el permiso y ocultan o deshabilitan solos (ADR-014); el servidor sigue decidiendo.
- Catálogo en Storybook con pruebas de accesibilidad para cada componente de `ui`.

## Consecuencias
- Más fácil: actualizar Angular y el kit al mismo tiempo; accesibilidad de base; cambiar de kit tocando solo `ui`; mantener la coherencia visual entre agentes.
- Más difícil: alejar el aspecto de Material Design para cumplir la dirección v2; construir y probar los componentes de datos densos sobre CDK.
- Vigilar: que las pantallas se parezcan a `prototipos-v2/` y no a Material por defecto (comparar capturas en `tests/prototipos/`); que `ui` no se vuelva un simple reexporte sin valor; el tamaño del paquete.
- Revisar al cierre del Sprint 2, con la primera pantalla real comparada con su prototipo.

## Comparación del 2026-12-15
Antes de confirmar se compararon el mismo formulario, selector y tabla con Angular Material y con estilos propios (rama `chore/prueba-adr-020` de `techstore-web`, `libs/ui/src/experimento/INFORME.md`):
- **Peso:** Material suma unos 82 KiB comprimidos en la pantalla de prueba.
- **Código:** 590 líneas con Material frente a 735 propias.
- **Aspecto:** Material pidió muchos ajustes, y aun así cambian la etiqueta del campo y el paginador frente al prototipo. Al construir `ts-form-field` y `ts-data-table` se corrige o lo aprueba una persona.
- **Radio de los campos:** con `--radio-pildora` (`999px`) el `mat-form-field` se desborda; en la prueba se resolvió con `24px`.
- **Accesibilidad:** sin faltas en ambas opciones.

Material se instala con el primer control que lo necesite. Los componentes de `ui` ya hechos (botón, menú y estados) no se rehacen. Tailwind no se usa.

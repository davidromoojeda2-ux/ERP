# ADR-008 PrimeNG como kit de componentes de la web, envuelto en la librería compartida `ui`

| Campo | Valor |
|---|---|
| Estado | Propuesta. La valida la persona responsable del proyecto antes del Sprint 2, cuando se crea la librería `ui` |
| Fecha | 2026-12-04 |
| Requisitos | RNF-13, RNF-23, RNF-24, RF-SEC-16; `docs/02` §9; `docs/04-direccion-visual-v2.md` |
| Relacionados | ADR-002 (Angular), ADR-014 (componentes que reciben el permiso) |

## Contexto
El ERP web tiene decenas de pantallas de datos: tablas con paginación, orden, columnas y exportación; filtros; formularios con campos de monto, serie e IMEI; diálogos y paneles. Restricciones:
- Toda pantalla se arma con la librería compartida `ui` y los tokens de la dirección visual v2; cero colores, tipografías o espaciados literales (RNF-23).
- WCAG 2.2 AA (RNF-13); cada componente compartido con catálogo visual y pruebas propias.
- La dirección visual v2 ("etiqueta técnica") no es Material Design: el kit debe dejarse tematizar a fondo.

Si no se decide, cada pantalla elige componentes distintos, el estilo diverge y cambiar de kit obliga a tocar todas las pantallas.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **PrimeNG, envuelto en `ui`** | Licencia MIT; catálogo amplio para ERP (tabla de datos avanzada, árbol, calendario, editores); tematización por tokens de diseño | Las versiones mayores han cambiado APIs; el soporte extendido de versiones antiguas es de pago | Medio, contenido porque las pantallas solo ven `ui` |
| Angular Material + CDK | Mantenido por el equipo de Angular; accesibilidad sólida | Impone el lenguaje de Material Design, que choca con la dirección v2; menos componentes para datos densos | Medio: mucho trabajo de estilo para alejarse de Material |
| Librería propia sobre Angular CDK | Control total del diseño | Construir y mantener tabla de datos, calendario, selectores y su accesibilidad | Alto para el tamaño del equipo |

## Decisión
Se propone **PrimeNG como kit base, siempre envuelto en la librería `ui`** (prefijo `ts-`):
- Las pantallas usan solo componentes `ts-*` (`ts-data-table`, `ts-filter-bar`, `ts-form-field`, `ts-money-input`, `ts-serial-input`, `ts-status-badge`, `ts-permission-matrix`, `ts-action-button`…), nunca PrimeNG directo. Una regla de lint lo bloquea.
- El tema de PrimeNG se genera desde los tokens v2; Stylelint prohíbe valores fuera de los tokens.
- `ts-action-button` y la directiva `*hasPermission` reciben el permiso y ocultan o deshabilitan solos (ADR-014); el servidor sigue decidiendo.
- Catálogo en Storybook con pruebas de accesibilidad para cada componente de `ui`.

## Consecuencias
- Más fácil: armar una pantalla CRUD como composición de componentes `ui`; cambiar de kit tocando solo `ui`; mantener la coherencia visual entre agentes.
- Más difícil: cada componente nuevo de PrimeNG necesita su envoltorio antes de usarse; las actualizaciones mayores de PrimeNG se prueban en `ui` y en Storybook.
- Vigilar: el ciclo de versiones de PrimeNG frente al de Angular; que `ui` no se vuelva un simple reexporte sin valor; tamaño del paquete.
- Revisar al cierre del Sprint 2, con la primera pantalla real, y en cada actualización mayor de PrimeNG.

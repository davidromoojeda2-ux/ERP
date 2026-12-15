# ADR-020 Estilos propios con los tokens v2 y Angular CDK en la librería `ui`, sin Tailwind ni Angular Material

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-15 por la persona responsable del proyecto, que pidió la opción más liviana y después retirar Tailwind o dejarlo solo como apoyo; se retiró. Confirmada ese mismo día, tras ver la comparación con Angular Material |
| Fecha | 2026-12-15 |
| Requisitos | RNF-12, RNF-13, RNF-14, RNF-23, RNF-24 |
| Relacionados | Reemplaza a ADR-008. ADR-002 (Angular) |

## Contexto
ADR-008 eligió Angular Material, pero nunca se instaló. Los componentes de `ui` ya hechos (botón, menú, estados) usan SCSS propio con los tokens v2, y la dirección visual v2 («etiqueta técnica», formas suaves) no es Material Design. El ERP tiene decenas de pantallas de datos con tablas densas, filtros y formularios; cada componente debe cumplir WCAG 2.2 AA (RNF-13), usar solo los tokens v2 (RNF-23) y permitir cambiar de kit sin tocar las pantallas.

«Más liviano» no es por sí solo un criterio de calidad: hay que comparar el trabajo total y el resultado. Angular Material entrega controles completos listos (`form-field`, `select`, `autocomplete`, `datepicker`, `dialog`, `menu`, `tabs`, `tooltip`, `snackbar`, tabla con orden y paginador) con accesibilidad resuelta y la misma versión mayor que Angular, pero impone Material Design. Angular CDK aporta el comportamiento sin aspecto (overlay, diálogos, menú, listbox, foco, arrastrar y soltar, scroll virtual, `cdk-table`), no controles completos. Aun con Material, las piezas propias del ERP (tabla densa con exportación, selección y fijado de columnas; `ts-money-input`, `ts-serial-input`, `ts-branch-selector`, `ts-permission-matrix`) se construyen en `ui`.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **SCSS propio con tokens v2 + Angular CDK** | Es lo que ya funciona; un solo sistema de estilos, revisado por el lint; CDK aporta diálogos, menús, foco y tablas sin aspecto propio; control total del marcado y de la estructura | Los controles complejos (selector con búsqueda, calendario, autocomplete, paginador y orden de tabla) se construyen y mantienen en `ui`, con su accesibilidad | Medio: más trabajo en formularios y riesgo de accesibilidad propia |
| Lo mismo, con Tailwind como apoyo para acomodar | Menos SCSS de distribución en las pantallas | Dos formas de escribir lo mismo; otra dependencia y más reglas de lint para respetar los tokens | Medio |
| Angular Material + CDK (ADR-008) | Controles completos listos con accesibilidad de base; mantenidos por el equipo de Angular y en la misma versión mayor; Material 3 tematizable con variables CSS y densidad compacta | La opción más pesada; impone Material Design, que hay que tapar para cumplir v2; los datos densos y los campos propios siguen siendo trabajo de `ui` | Medio: sobrescritura de estilos y componentes propios sobre CDK |

## Decisión
- Estilos en SCSS, solo con los tokens v2 de `libs/ui/src/tokens`. Sin Tailwind, Angular Material ni otra librería de componentes.
- **Angular CDK**, de la misma versión mayor que Angular, se agrega cuando un componente de `ui` lo necesite. Solo se importa en `libs/ui`.
- Las pantallas usan componentes `ts-*`. La distribución que se repite pasa a `ui`.
- La decisión es reversible dentro de `ui`: si la revisión elige Angular Material, se envuelve detrás de los mismos `ts-*` sin tocar las pantallas; el coste es descartar los controles propios ya construidos.

## Revisión con criterios medibles
La decisión se revisa con datos, no por impresión. **Disparador:** cuando estén construidos `ts-data-table`, `ts-form-field` y el primer control complejo (`ts-select` con búsqueda o `ts-datepicker`), o al cerrar la primera historia con formulario y tabla grandes (por ejemplo, Catálogo o Garantías), lo que ocurra primero.

En esa revisión se comparan la variante actual y una rama de prueba con Angular Material detrás de los mismos `ts-*`, con estos criterios:

| Criterio | Cómo se mide | Umbral para reabrir la decisión |
|---|---|---|
| Esfuerzo de controles propios | Horas efectivas en `ui` para controles complejos frente al tiempo total de la historia | Más de 5 días-persona o más del 30 % del plazo de la historia |
| Accesibilidad | `pnpm test:storybook` (axe-core) en cada componente y prueba manual con teclado y lector de pantalla | Cualquier violación WCAG 2.2 AA al cerrar la historia, o un control que necesite más de un ciclo de corrección por accesibilidad |
| Fidelidad visual | Capturas comparadas con `prototipos-v2/` y `pnpm lint` (Stylelint de tokens) | En la variante con Material, `::ng-deep` o más de un 20 % de sobrescrituras de estilo en un componente |
| Peso | `pnpm build` de producción: tamaño gzip del paquete inicial y de estilos | Si la diferencia a favor de SCSS propio es menor de 50 KB gzip, el peso deja de contar como ventaja |
| Mantenimiento | Número de controles complejos propios y tiempo de actualización de Angular | Más de 3 controles complejos propios fuera del catálogo base, o más de 5 días-persona en una actualización de Angular |

## Comparación del 2026-12-15
Una prueba pequeña con el mismo formulario, selector y tabla en ambas opciones (rama `chore/prueba-adr-020` de `techstore-web`, `libs/ui/src/experimento/INFORME.md`):
- **Peso:** Angular Material suma unos 82 KiB comprimidos.
- **Código:** 735 líneas propias frente a 590 con Material.
- **Aspecto:** la opción propia sigue el prototipo; con Material cambian la etiqueta del campo y el paginador.
- **Accesibilidad:** sin faltas en ambas opciones.

No reemplaza la revisión con una historia real que se describe arriba.

## Consecuencias
- Más fácil: nada que migrar ni instalar; un solo lugar para cada estilo; cambiar de kit tocando solo `ui`.
- Más difícil: los controles complejos son trabajo propio y se prueban con teclado y lector de pantalla.
- El lint ya rechaza Angular Material en toda la web, CDK fuera de `ui` y los valores fuera de los tokens.
- Vigilar: que los controles propios no retrasen las historias ni acumulen deuda de accesibilidad; medir en la revisión, no dar la decisión por cerrada antes.

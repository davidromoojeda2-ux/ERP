# ADR-020 Estilos propios con los tokens v2 y Angular CDK en la librería `ui`, sin Tailwind ni Angular Material

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-15 por la persona responsable del proyecto, que pidió la opción más liviana y después retirar Tailwind o dejarlo solo como apoyo; se retiró |
| Fecha | 2026-12-15 |
| Requisitos | RNF-12, RNF-13, RNF-14, RNF-23, RNF-24 |
| Relacionados | Reemplaza a ADR-008. ADR-002 (Angular) |

## Contexto
ADR-008 eligió Angular Material, pero nunca se instaló. Los componentes de `ui` ya hechos (botón, menú, estados) usan SCSS propio con los tokens v2, y la dirección visual v2 no es Material Design.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **SCSS propio con tokens v2 + Angular CDK** | Es lo que ya funciona; un solo sistema de estilos, revisado por el lint; CDK aporta diálogos, menús, foco y tablas sin aspecto propio | Los controles complejos (calendario, selector) se construyen en `ui` | Medio: más trabajo en formularios |
| Lo mismo, con Tailwind como apoyo para acomodar | Menos SCSS de distribución en las pantallas | Dos formas de escribir lo mismo; otra dependencia y más reglas de lint para respetar los tokens | Medio |
| Angular Material + CDK (ADR-008) | Controles listos | La más pesada; hay que tapar el aspecto de Material | Medio |

## Decisión
- Estilos en SCSS, solo con los tokens v2 de `libs/ui/src/tokens`. Sin Tailwind, Angular Material ni otra librería de componentes.
- **Angular CDK**, de la misma versión mayor que Angular, se agrega cuando un componente de `ui` lo necesite. Solo se importa en `libs/ui`.
- Las pantallas usan componentes `ts-*`. La distribución que se repite pasa a `ui`.

## Consecuencias
- Más fácil: nada que migrar ni instalar; un solo lugar para cada estilo.
- Más difícil: los controles complejos son trabajo propio y se prueban con teclado y lector de pantalla.
- El lint ya rechaza Angular Material en toda la web, CDK fuera de `ui` y los valores fuera de los tokens.
- Revisar al terminar el catálogo, la primera función con tablas y formularios grandes.

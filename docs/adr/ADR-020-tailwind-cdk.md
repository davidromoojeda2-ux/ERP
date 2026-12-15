# ADR-020 Tailwind CSS con Angular CDK en la librería `ui`, sin Angular Material

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-15 por la persona responsable del proyecto, que pidió Tailwind con la opción más liviana |
| Fecha | 2026-12-15 |
| Requisitos | RNF-12, RNF-13, RNF-14, RNF-23, RNF-24 |
| Relacionados | Reemplaza a ADR-008. ADR-002 (Angular) |

## Contexto
ADR-008 eligió Angular Material, pero todavía no se instaló: los componentes de `ui` ya hechos (botón, menú, estados) son propios y usan los tokens v2. La dirección visual v2 no es Material Design. Se decidió usar Tailwind CSS en la web.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **Tailwind + Angular CDK** | Solo llega al navegador el CSS que se usa; el diseño sale de los tokens v2, sin un estilo ajeno que corregir; CDK aporta diálogos, menús, foco y tablas sin aspecto propio | Los controles complejos (calendario, selector) se construyen en `ui` y se prueban con teclado y lector | Medio: más trabajo en formularios |
| Tailwind + Angular Material | Controles listos | Dos sistemas de estilos que compiten; hay que tapar el aspecto de Material | Medio; es la más pesada |
| Solo Tailwind | Una dependencia menos | Rehacer a mano el manejo de foco, capas y accesibilidad | Alto para RNF-13 |

## Decisión
- **Tailwind CSS 4** (4.3.5 al decidir) y **Angular CDK**, de la misma versión mayor que Angular. Angular Material no se usa. Sin librerías de componentes ni complementos de Tailwind.
- Se instala con `tailwindcss`, `@tailwindcss/postcss` y `postcss` como dependencias de desarrollo, y un `.postcssrc.json` en `web/`. Angular lo integra sin más configuración.
- Va en un archivo `.css` propio, separado de los `.scss`: Tailwind 4 no está pensado para usarse dentro de Sass.
- El tema parte vacío (`--*: initial`) y solo expone los tokens v2 de `libs/ui/src/tokens`, que siguen siendo la única fuente. Así no existen colores ni tamaños de Tailwind ajenos a la dirección visual.
- No se carga su reinicio de estilos (*preflight*): `ui` ya tiene el suyo.
- Las pantallas usan componentes `ts-*` y utilidades de Tailwind para acomodarlos. CDK solo se importa en `libs/ui`.
- Sin valores arbitrarios (`p-[13px]`, `text-[#123456]`); el lint los rechaza (RNF-23).

## Consecuencias
- Más fácil: cumplir la dirección v2, mantener el paquete inicial pequeño y escribir menos SCSS.
- Más difícil: los controles complejos son trabajo propio.
- Migración: lo ya hecho en SCSS funciona y se pasa a Tailwind cuando se toque; no se reescribe todo de golpe.
- **Pendiente:** instalar Tailwind, conectar el tema y la regla de lint con la próxima pantalla. Hoy el lint ya rechaza Angular Material.
- Revisar al terminar el catálogo, la primera función con tablas y formularios grandes.

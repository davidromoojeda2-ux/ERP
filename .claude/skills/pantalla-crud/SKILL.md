---
name: pantalla-crud
description: Construye una pantalla del ERP web TechStore en Angular (standalone, signals, Tailwind CSS) con lista, filtros, detalle o formulario, permisos, estados vacíos y de error, fiel a la dirección visual v2 y al prototipo Figma. Úsala para cualquier pantalla nueva o cambio de pantalla en web/ (por ejemplo /pantalla-crud garantias).
argument-hint: <entidad o pantalla>
---

# /pantalla-crud

Argumento: entidad o pantalla (`$ARGUMENTS`).

## Insumos
1. Historia con criterios y el endpoint en `contracts/openapi/admin-api.yaml` (cliente generado en `web/libs/api-client`).
2. Prototipo: `prototipos-v2/web/web-*.html` y su nodo de Figma (tabla en `docs/README.md`). Dirección visual: `docs/04-direccion-visual-v2.md`. Para piezas visuales nuevas aplica la skill `frontend-design` sin salir de los tokens v2.
3. Skill `dominio-techstore` para textos, montos y permisos.

## Estructura (`web/projects/erp-admin/src/app/<feature>/`)
```text
<feature>/
├── <feature>.routes.ts          rutas lazy con canMatch por permiso
├── data/<feature>.store.ts      signalStore o servicio con signals: filtros, página, carga, error
├── ui/                          componentes de presentación sin inyección de servicios
└── pages/<feature>-list.page.ts, <feature>-detail.page.ts
```
- Límites (`docs/02` §9, los verifica el lint): solo `data/` usa `api-client`; `ui/` no importa `data/`; una función no importa otra.
- Componentes `standalone`, `ChangeDetectionStrategy.OnPush`, control de flujo `@if/@for`, `inject()`.
- Formularios (RNF-29, `docs/02` §11.2): Reactive Forms tipados con las reglas de forma del contrato (obligatorios, rangos, longitudes, patrones) y los validadores compartidos (RUC, DNI, IMEI) de `libs/ui`. El error aparece junto al campo al salir de él y un formulario inválido no se envía. Es ayuda al usuario: el servidor revalida todo, así que no omitas ninguna regla del servidor ni inventes una que el servidor no tenga.
- Tokens y componentes de `libs/ui` (colores `--mascara`, `--etiqueta`…, Barlow en un solo ancho, formas suaves de `docs/04`). No colores ni fuentes sueltas.

## Componentes reutilizables (RNF-23, constitución IX)
- Arma la pantalla con `libs/ui`: `ts-page-header`, `ts-filter-bar`, `ts-data-table`, `ts-form-field`, `ts-money-input`, `ts-serial-input`, `ts-status-badge`, `ts-confirm-dialog`, `ts-empty-state` / `ts-error-state` / `ts-loading`, `ts-action-button`. Acomódalos con utilidades de Tailwind, sin valores arbitrarios. No uses CDK directo en `pages/` ni en `ui/` de la feature, ni Angular Material en ninguna parte (ADR-020).
- Antes de crear un componente, busca en `libs/ui`. Si lo que necesitas ya aparece en otra pantalla, extráelo a `libs/ui` (con historia en Storybook, prueba y accesibilidad) en un commit `refactor(ui): ...` separado, y luego úsalo.
- Lo que queda en la feature es solo lo propio de esa pantalla, sin lógica de negocio en componentes de presentación.

## Permisos (RF-SEC-15, RF-SEC-16)
- La ruta usa `canMatch: [permissionGuard('<recurso>:view')]`; el menú sale de la autorización efectiva del usuario, no de una lista fija.
- Cada acción (crear, editar, eliminar, anular, aprobar, exportar, imprimir) va en `ts-action-button` o con `*hasPermission` usando el permiso exacto del catálogo del módulo; nunca compares nombres de perfil.
- "Eliminar" solo en maestros sin movimientos; en documentos, "Anular" (RN-27). Ambas piden confirmación con `ts-confirm-dialog`.
- Es solo UX: el servidor decide. Prueba que un usuario sin el permiso no ve el botón y que la ruta muestra "Sin acceso".
- Montos con `Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })`; fechas en `America/Lima`.

## Estados obligatorios
- Cargando (esqueleto), vacío con la acción siguiente, error con qué pasó y cómo seguir, sin permiso.
- Errores `ProblemDetail`: muestra el mensaje según `code`, no el texto crudo del servidor. Un `422` con `errors[]` marca cada `field` con el texto de su `code`; los errores sin campo van arriba del formulario.

## Pruebas
- Unitarias (Vitest) del store y de los componentes con lógica, incluidos los validadores del formulario y un `422` del servidor que se muestra en el campo correcto.
- Navegador con Playwright para Python (skill `webapp-testing`): humo de la pantalla, sin errores de consola, captura en `tests/` para el PR.
- Accesibilidad: foco visible, etiquetas en campos, contraste AA.

## Criterios de terminado
- `pnpm lint`, `pnpm test` y las pruebas de navegador pasan.
- La pantalla coincide con el prototipo (captura lado a lado en el PR).
- Sin estilos ni componentes duplicados fuera de `libs/ui`; lint de tokens en verde.
- Menú, ruta y botones probados con al menos dos perfiles (con y sin el permiso).

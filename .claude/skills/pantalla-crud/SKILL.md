---
name: pantalla-crud
description: Construye una pantalla del ERP web TechStore en Angular (standalone, signals, PrimeNG) con lista, filtros, detalle o formulario, permisos, estados vacíos y de error, fiel a la dirección visual v2 y al prototipo Figma. Úsala para cualquier pantalla nueva o cambio de pantalla en web/ (por ejemplo /pantalla-crud garantias).
argument-hint: <entidad o pantalla>
---

# /pantalla-crud

Argumento: entidad o pantalla (`$ARGUMENTS`).

## Insumos
1. Historia con criterios y el endpoint en `contracts/openapi/admin-api.yaml` (cliente generado en `web/libs/api-client`).
2. Prototipo: `prototipos-v2/*.html` y su nodo de Figma (tabla en `docs/README.md`). Dirección visual: `docs/04-direccion-visual-v2.md`. Para piezas visuales nuevas aplica la skill `frontend-design` sin salir de los tokens v2.
3. Skill `dominio-techstore` para textos, montos y permisos.

## Estructura (`web/projects/erp-admin/src/app/<feature>/`)
```text
<feature>/
├── <feature>.routes.ts          rutas lazy con canMatch por permiso
├── data/<feature>.store.ts      signalStore o servicio con signals: filtros, página, carga, error
├── ui/                          componentes de presentación sin inyección de servicios
└── pages/<feature>-list.page.ts, <feature>-detail.page.ts
```
- Componentes `standalone`, `ChangeDetectionStrategy.OnPush`, control de flujo `@if/@for`, `inject()`.
- Formularios: Reactive Forms tipados; validadores compartidos (RUC, DNI, IMEI) de `libs/ui`.
- Tokens y componentes de `libs/ui` (colores `--mascara`, `--etiqueta`…, Barlow / Barlow Semi Condensed). No colores ni fuentes sueltas.
- Permisos: directiva `*hasPermission` y guardas de ruta (solo UX: el servidor decide).
- Montos con `Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })`; fechas en `America/Lima`.

## Estados obligatorios
- Cargando (esqueleto), vacío con la acción siguiente, error con qué pasó y cómo seguir, sin permiso.
- Errores `ProblemDetail`: muestra el mensaje según `code`, no el texto crudo del servidor.

## Pruebas
- Unitarias (Vitest/Jest) del store y de los componentes con lógica.
- Navegador con Playwright para Python (skill `webapp-testing`): humo de la pantalla, sin errores de consola, captura en `tests/` para el PR.
- Accesibilidad: foco visible, etiquetas en campos, contraste AA.

## Criterios de terminado
- `npm run lint`, `npm test` y las pruebas de navegador pasan.
- La pantalla coincide con el prototipo (captura lado a lado en el PR).

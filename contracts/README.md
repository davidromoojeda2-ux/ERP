# contracts/

Contrato primero (constitución II, `CLAUDE.md`): toda operación HTTP o evento nace aquí antes de implementarse. Ningún endpoint ni campo existe si no está en esta carpeta.

| Carpeta | Contenido |
|---|---|
| `openapi/` | `admin-api.yaml` (ERP web vía BFF), `mobile-api.yaml` (app Kotlin), `sync-api.yaml` (protocolo de sincronización, `docs/02` §4) |
| `events/` | Un esquema JSON por evento de dominio (`docs/02` §2.3), por ejemplo `sale-confirmed.json` |
| `examples/` | Ejemplos y vectores de prueba que usan los mocks (`tools/mocks/`) y las pruebas de contrato |

## Reglas
- Solo el agente `contract-designer` edita esta carpeta, con la skill `/endpoint`.
- Escrituras reintentables con `Idempotency-Key`; errores `application/problem+json` con `code` estable; montos como string decimal; fechas ISO 8601; paginación por cursor.
- Lint con Spectral y ejemplos validados contra el esquema antes del PR.
- Un cambio incompatible necesita la aprobación del `arquitecto` y avisa a quién afecta (web, app, integraciones).
- Todo cambio sube `info.version` del YAML. La web y la app guardan en `contrato/` una copia sin editar de la versión que usan (ADR-019).
- Desde esa copia se generan los clientes `web/libs/api-client` y el de `mobile/`; no se escriben a mano.

Se llena desde el Sprint 2 (contratos v0 de ingreso y datos del usuario, `specs/005-h1-esqueleto-andante`).

# contracts/

Contrato primero (constitución II, `CLAUDE.md`): toda operación HTTP o evento nace aquí antes de implementarse. Ningún endpoint ni campo existe si no está en esta carpeta.

| Carpeta | Contenido |
|---|---|
| `openapi/` | `admin-api.yaml` (ERP web vía BFF), `mobile-api.yaml` (app Kotlin), `sync-api.yaml` (protocolo de sincronización, `docs/02` §4) |
| `events/` | Un esquema JSON por evento de dominio (`docs/02` §2.3), por ejemplo `sale-confirmed.json` |
| `examples/` | Ejemplos y vectores de prueba que usan los mocks (`mocks/`) y las pruebas de contrato |
| [`device-signature.md`](device-signature.md) | Cómo firma la app cada solicitud (CU-08). Su ejemplo comprobado está en `examples/device-signature.json`, que prueba el servidor y probará la app |

## Reglas
- Solo el agente `contract-designer` edita esta carpeta, con la skill `/endpoint`.
- Escrituras reintentables con `Idempotency-Key`; errores `application/problem+json` con `code` estable; montos como string decimal; fechas ISO 8601; paginación por cursor en historiales largos y por página con total en los listados que lo muestran.
- Lint con Spectral (`.spectral.yaml`) y ejemplos validados antes del PR: `pnpm test` en [`mocks/`](mocks/README.md).
- Cada ejemplo va dentro del YAML, que la web y la app copian solo, y en `examples/`; las pruebas comprueban que sean iguales.
- Un cambio incompatible necesita la aprobación del `arquitecto` y avisa a quién afecta (web, app, integraciones).
- Todo cambio sube `info.version` del YAML. La web y la app guardan en `contrato/` una copia sin editar de la versión que usan (ADR-019).
- Desde esa copia se generan los clientes `web/libs/api-client` y el de `mobile/`; no se escriben a mano.

Versión 0.1.0: datos propios y cierre de sesión (`specs/005-h1-esqueleto-andante`). Versión 0.2.0 de `admin-api.yaml`: usuarios, perfiles, designaciones e historial (`specs/007-cu-19-usuarios-perfiles`), con sus tres eventos. Versión 0.4.0: catálogo, precios y garantías (`specs/004-rf-cat-catalogo`), con sus tres eventos y los vectores `price-math.json` (lo genera `tools/contracts/generar_price_math.py`) y `ean13.json`; `getProductStock` y `listVariantCosts` se construyen en el Sprint 5. Para los equipos de la app (`specs/009-cu-08-equipos-mi-cuenta`): la firma versión 1, el evento `device-changed.json` y, desde `admin-api.yaml` 0.5.0 y `mobile-api.yaml` 0.2.0, las operaciones para registrar y aprobar un equipo. `admin-api.yaml` 0.6.0 y `mobile-api.yaml` 0.3.0 suman Mi cuenta, y `user-account-changed.json`, los cambios que hace la propia persona.

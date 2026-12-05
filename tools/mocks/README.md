# tools/mocks/

Servidores simulados generados desde `contracts/` (Prism para OpenAPI, WireMock para escenarios con estado), para que web y app avancen contra el contrato antes de que exista el backend (`docs/03` §3.1, días 1–2 del sprint).

| Mock (previsto) | Fuente | Sprint |
|---|---|---|
| API admin y móvil | `contracts/openapi/*.yaml` + `contracts/examples/` | S2 |
| Sincronización | `contracts/openapi/sync-api.yaml`, con cortes, duplicados y `CONFLICT` | S5–S12 |
| OSE/PSE | Respuestas de aceptación y rechazo de comprobantes | S8–S10 |

Los ejemplos salen de `contracts/examples/`; aquí solo va la configuración para levantarlos.

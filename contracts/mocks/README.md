# contracts/mocks/

Servidores simulados generados desde `contracts/` (Prism para OpenAPI, WireMock para escenarios con estado), para que web y app avancen contra el contrato antes de que exista el backend (`docs/03` §3.1, días 1–2 del sprint).

## Uso

En esta carpeta, con Node 24 y pnpm 12:

```powershell
pnpm install --frozen-lockfile
pnpm test             # lint, ejemplos y mocks
pnpm mock:admin       # API de la web en http://127.0.0.1:4010
pnpm mock:mobile      # API de la app en http://127.0.0.1:4011
```

Los mocks exigen una credencial, pero aceptan cualquier valor. Sin indicar nada responden con Ana; la cabecera `Prefer` elige otro ejemplo de `contracts/examples/me/`:

```powershell
curl.exe -H "Cookie: SESSION=x" -H "Prefer: code=200, example=rocio" http://127.0.0.1:4010/api/me
curl.exe -H "Authorization: Bearer x" -H "Prefer: code=403, example=no-access" http://127.0.0.1:4011/mobile/me
```

Son herramientas de desarrollo: no se publican ni se exponen a la red.

## Mocks

| Mock | Fuente | Sprint |
|---|---|---|
| API admin y móvil | `contracts/openapi/*.yaml` + `contracts/examples/` | Listo (H1-02) |
| Sincronización | `contracts/openapi/sync-api.yaml`, con cortes, duplicados y `CONFLICT` | S5–S12 |
| OSE/PSE | Respuestas de aceptación y rechazo de comprobantes | S8–S10 |

Los ejemplos salen de `contracts/examples/`; aquí solo va la configuración para levantarlos.

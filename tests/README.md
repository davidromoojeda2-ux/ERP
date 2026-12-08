# tests/

Pruebas de navegador con Playwright para Python y Chromium (`docs/03` §5.6). Las pruebas unitarias y de integración viven junto a su código, en `backend/`, `web/` y `mobile/`.

| Carpeta | Contenido |
|---|---|
| `prototipos/` | `verificar_prototipos.py`: comprueba que cada prototipo esté en su subcarpeta de `prototipos-v2/`, lo abre, revisa errores de consola y guarda capturas en `prototipos/capturas/` (no versionadas) |
| `e2e/` | Un archivo por historia con pantallas, `test_<historia>.py`, con el ID de escenario en el nombre de cada prueba (por ejemplo `MKT-01-E1`) |

Preparación: `pip install playwright` y `playwright install chromium`. Cada script levanta su propio servidor; no hace falta otro proceso.

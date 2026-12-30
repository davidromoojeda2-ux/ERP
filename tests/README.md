# tests/

Pruebas de navegador con Playwright para Python y Chromium (`docs/03` §5.6). Las pruebas unitarias y de integración viven junto a su código, en `backend/`, `web/` y `mobile/`.

| Carpeta | Contenido |
|---|---|
| `prototipos/` | `verificar_prototipos.py`: comprueba que cada prototipo esté en su subcarpeta de `prototipos-v2/`, lo abre, revisa errores de consola y guarda capturas en `prototipos/capturas/` (no versionadas) |
| `infra/` | `test_h1_01_entorno.py`: entorno local (spec 006) contra un entorno de prueba aparte. Necesita Docker encendido y `pip install -r tests/infra/requirements.txt`; se corre con `python -m pytest tests/infra`. `test_h1_18_imagen.py`: imagen del servidor sin root, con `/health` y cerrada a todo lo demás; antes ejecuta `mvn package -DskipTests` en `backend/`, y también corre en cada PR |
| `e2e/` | Un archivo por historia con pantallas, `test_<historia>.py`, con el ID de escenario en el nombre de cada prueba (por ejemplo `MKT-01-E1`). `test_h1_keycloak.py` prueba el ingreso con un Keycloak aparte; `test_h1_pagina_ingreso.py`, el diseño, el teclado y el contraste de su página; `test_h1_avisos_sesion.py`, la sesión vencida, la cuenta sin acceso y el ingreso caído; `test_h1_web.py`, la web con el servidor y las bases reales en puertos libres (`sistema.py`); `test_cu19_menu.py`, el menú por perfil, la dirección sin permiso y la persona sin perfil; `test_cu19_ingreso.py`, conectar el celular y escribir su código, con códigos calculados; `test_cu19_usuarios.py`, crear a una persona y darle perfiles; `test_cu08_mi_cuenta.py`, «Olvidé mi contraseña» en la página de ingreso; `test_cu19_cuentas.py`, desbloquear, dar contraseña, quitar el celular, cerrar sesiones, dar de baja y reactivar. Las de la web guardan capturas en `test-results/` (no versionadas). Necesita Docker encendido, el JDK 25, `pnpm install --frozen-lockfile` en `web/`, Edge o Chrome, y `pip install -r tests/e2e/requirements.txt`; se corre con `python -m pytest tests/e2e` |

Preparación: `pip install playwright` y `playwright install chromium`. Cada script levanta su propio servidor; no hace falta otro proceso.

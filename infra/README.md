# infra/

Infraestructura y operación de TechStore, según ADR-015: todo corre en la nube con Dokploy; la tienda no tiene servidor local. Dueño: agente `devops-agent` (stream A). Los workflows viven en `.github/`.

| Carpeta (prevista) | Contenido | Sprint |
|---|---|---|
| [`compose/`](compose/README.md) | `docker-compose` de desarrollo, con su guía: PostgreSQL, Keycloak, MongoDB (sesiones y caché); SeaweedFS (archivos S3, ADR-022) se suma con el catálogo (spec 004) | S1 |
| [`keycloak/`](keycloak/README.md) | Cuentas ficticias, página de ingreso y realm `techstore` (clientes BFF y app, MFA), sin secretos | S1–S3 |
| [`dokploy/`](dokploy/README.md) | Configuración de staging y producción, Traefik (TLS, balanceo entre réplicas, rate limit, WAF Coraza con el OWASP CRS, ADR-018) | S1–S2 |
| `observability/` | OpenTelemetry, Prometheus, Grafana, Loki; paneles y alertas (`docs/02` §11) | S2 |
| `backup/` | WAL-G o pgBackRest, PITR y runbook de restauración (RTO 4 h) | S2 |

## Desactivar una cuenta de prueba
Para probar que una persona desactivada deja de recibir datos (H1-E20). Solo toca las cuentas ficticias de H1, en `local` o `staging`:

```powershell
powershell -NoProfile -File tools/usuarios/desactivar-usuario.ps1 -Usuario ana
```

La corta primero en el ERP, en su siguiente solicitud, y después cierra sus sesiones e impide su ingreso en Keycloak. Si Keycloak falla, repite el comando.

En staging indica además `-Entorno staging`, `-ServidorDocker`, `-Contenedor` (el de PostgreSQL) y `-ArchivoClaves`, un archivo fuera de git con `TECHSTORE_KEYCLOAK_URL=http://localhost:18081` y `TECHSTORE_KEYCLOAK_ADMIN_PASSWORD`, y abre antes el [túnel](dokploy/README.md#entrar-a-la-administración-de-keycloak). Falta probarlo contra el servidor real (H1-21).

No hay comando para volver a activarla, y `crear-cuentas.ps1 -Recrear` solo la repone en Keycloak. En local, empieza de cero con `entorno.ps1 borrar-datos`. Se retira cuando CU-19 traiga la pantalla.

## Verificación de cada PR
[`verificar.yml`](../.github/workflows/verificar.yml) corre en GitHub Actions al abrir o cambiar un PR (H1-18). El PR muestra un solo resultado que importa, `verificar`: está en verde solo si los cuatro trabajos pasaron.

| Trabajo | Qué revisa | Cómo repetirlo en tu equipo |
|---|---|---|
| `servidor` | `mvn -B verify` desde cero, la [imagen](../backend/Dockerfile) sin root y con `/health`, y sus vulnerabilidades | En `backend/`, `mvn -B verify`; luego, en la raíz, `python -m pytest tests/infra/test_h1_18_imagen.py` |
| `contrato` | Lint, ejemplos y mocks del contrato | `pnpm test` en `contracts/mocks/` |
| `documentos` | Índice de la especificación al día | `python tools/docs/generar_indice.py --check` |
| `seguridad` | Secretos en toda la historia y vulnerabilidades de las herramientas | Mira los comandos en el workflow |

La web y la app tienen su propio `verificar.yml`, con la misma forma (H1-19). Los dos revisan además secretos y vulnerabilidades en `seguridad`.

| Repositorio | Trabajo | Qué revisa | Cómo repetirlo en tu equipo |
|---|---|---|---|
| `techstore-web` | `lint`, `pruebas`, `construir` | Formato, reglas y duplicados; pruebas; build de producción | `pnpm lint`, `pnpm test`, `pnpm build erp-admin` |
| `techstore-web` | `cliente` | Que el cliente de la API salga de `contrato/`, sin cambios a mano | `pnpm generate:api` y luego `git status` |
| `techstore-web` | `accesibilidad` | Componentes de `ui` con WCAG 2.2 AA | `pnpm test:storybook` |
| `techstore-app` | `app` | Pruebas, formato, Android Lint, duplicados, cobertura del dominio y límites de módulo; APK | `./gradlew check assembleDebug` |
| `techstore-app` | `equipo` | Pruebas en un emulador con Android 10 | El comando está en el `README.md` de la app |

- **Si falla `servidor`:** mira el motivo con `gh run view <id> --log-failed`. Si fue Maven, la ejecución guarda además `informes-servidor` por 7 días.
- **Si falla por una vulnerabilidad alta o crítica:** actualiza la librería. Puede aparecer sin que cambie el código, porque se publican cada día. Si no hay arreglo, una persona puede aceptarla en [`trivyignore.yaml`](../.github/trivyignore.yaml), con motivo y fecha de vencimiento.
- **Si falla por un secreto:** cámbialo en su servicio de inmediato. Borrarlo en otro commit no basta, porque sigue en la historia.
- **Cuántos commits revisa gitleaks:** gitleaks termina bien aunque no haya leído el repositorio, así que el paso exige que haya revisado todos los commits que tienen algo que leer. gitleaks solo lee los cambios de líneas en archivos que no se borran, y no cuenta los commits sin ninguno: los que solo borran archivos, solo agregan archivos vacíos (`.gitkeep`) o solo cambian permisos o nombres. Lo borrado ya se leyó en el commit que lo agregó. Por eso la cuenta se compara con los commits de `git log -m --text` que cambian alguna línea de un archivo que no se borra, y no con todos los commits. Así ya no falla sin una fuga, como pasó en el PR ERP#40. Sigue fallando si gitleaks deja alguno de esos commits sin leer o no lee el repositorio.
- **Aviso en Slack:** cada falla avisa en `#techstore-avisos` con el secreto `SLACK_WEBHOOK_URL` del repositorio. Sin ese secreto, la verificación funciona igual, pero no avisa.
- **Java de la imagen:** Trivy no lo revisa. Actualiza su versión en el [`Dockerfile`](../backend/Dockerfile) cada trimestre. El resto de lo que no se revisa está en [research R13](../specs/005-h1-esqueleto-andante/research.md).
- **Integración automática (ADR-026):** el workflow [`integrar-automatico.yml`](../.github/workflows/integrar-automatico.yml) corre en cada PR hacia `develop`. Lee las rutas críticas de [`CODEOWNERS`](../.github/CODEOWNERS) tal como están en `develop`, para que un PR no pueda quitarse de la lista, y las compara con los archivos del PR. Si no toca ninguna, activa `gh pr merge --auto --merge` y GitHub integra el PR en cuanto `verificar` pasa. Si toca alguna, quita la integración automática y el PR espera la aprobación del dueño del código. Los PR hacia `main` siempre esperan la aprobación de una persona. Los PR en borrador o desde un fork no se integran solos.
- **Protección de ramas:** la integración automática solo es segura con `develop` y `main` protegidas (T078). La configura una persona con los comandos del PR que agregó ADR-026: `develop` exige `verificar` y la revisión de los dueños del código; `main`, `verificar` y una aprobación. El repositorio debe tener activa «Allow auto-merge».
- **Pendiente:** hasta aplicar esa protección, GitHub deja integrar un PR en rojo y el workflow no puede activar la integración automática.

## Reglas
- Las imágenes se construyen solo en GitHub Actions y se publican en `ghcr.io` con el SHA del commit y `vX.Y.Z`, nunca `latest`. Dokploy las descarga por digest; nunca construye.
- Secretos con sops/age o el gestor del entorno. Nada de `.env` reales en el repositorio. El servidor no arranca sin `TECHSTORE_KEYCLOAK_ADMIN_SECRET` y `TECHSTORE_AUDIT_KEY` ([qué son](compose/README.md#claves-del-servidor)).
- Traefik no publica `/admin` de Keycloak. El servidor administra las cuentas por la red interna: `TECHSTORE_KEYCLOAK_ADMIN_URL`, por ejemplo `http://keycloak:8080`.
- Imágenes mínimas, usuario no root, versiones fijadas.
- CI/CD: máximo dos intentos; nunca se desactivan pruebas para que pase.
- Antes de un PR: `docker compose config` válido y health checks en verde en local.

## Tareas futuras
- [ ] **Simulacro: falla una actualización de Keycloak** ([guion](backup/simulacro-keycloak.md)). En staging, cuando haya respaldos automáticos y antes del Sprint 14 (RNF-07). No ejecutar todavía.

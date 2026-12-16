# infra/

Infraestructura y operación de TechStore, según ADR-015: todo corre en la nube con Dokploy; la tienda no tiene servidor local. Dueño: agente `devops-agent` (stream A). Los workflows viven en `.github/`.

| Carpeta (prevista) | Contenido | Sprint |
|---|---|---|
| [`compose/`](compose/README.md) | `docker-compose` de desarrollo, con su guía: PostgreSQL, Keycloak, MongoDB (sesiones y caché); SeaweedFS (archivos S3, ADR-022) se suma con el catálogo (spec 004) | S1 |
| [`keycloak/`](keycloak/README.md) | Cuentas ficticias, página de ingreso y realm `techstore` (clientes BFF y app, MFA), sin secretos | S1–S3 |
| `dokploy/` | Configuración de staging y producción, Traefik (TLS, balanceo entre réplicas, rate limit, WAF Coraza con el OWASP CRS, ADR-018) | S1–S2 |
| `observability/` | OpenTelemetry, Prometheus, Grafana, Loki; paneles y alertas (`docs/02` §11) | S2 |
| `backup/` | WAL-G o pgBackRest, PITR y runbook de restauración (RTO 4 h) | S2 |

## Reglas
- Las imágenes se construyen solo en GitHub Actions y se publican en `ghcr.io` con el SHA del commit y `vX.Y.Z`, nunca `latest`. Dokploy las descarga por digest; nunca construye.
- Secretos con sops/age o el gestor del entorno. Nada de `.env` reales en el repositorio.
- Imágenes mínimas, usuario no root, versiones fijadas.
- CI/CD: máximo dos intentos; nunca se desactivan pruebas para que pase.
- Antes de un PR: `docker compose config` válido y health checks en verde en local.

## Tareas futuras
- [ ] **Simulacro: falla una actualización de Keycloak** ([guion](backup/simulacro-keycloak.md)). En staging, cuando haya respaldos automáticos y antes del Sprint 14 (RNF-07). No ejecutar todavía.

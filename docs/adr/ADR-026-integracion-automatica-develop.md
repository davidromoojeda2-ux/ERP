# ADR-026 Integración automática en `develop` de los PR no críticos

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-21 por la persona responsable del proyecto |
| Fecha | 2026-12-21 |
| Requisitos | RNF-24, `docs/03` §5.3.1, constitución (calidad y versionado) |
| Relacionados | Modifica ADR-025 (punto 2 de la decisión). ADR-013 (Spec Kit), ADR-024 (registro de cambios) |

## Contexto
ADR-025 pide la aprobación de una persona para cada PR hacia `develop`. Casi todos los PR los abren agentes, y la persona responsable es hoy la única que aprueba: cada historia queda esperando su clic aunque `verificar` (`.github/workflows/verificar.yml`) ya revisó compilación, pruebas, vulnerabilidades y secretos. Además GitHub todavía deja integrar un PR en rojo, porque `develop` y `main` no están protegidas (pendiente T078).

La persona responsable decidió que los cambios no críticos entren solos a `develop` cuando `verificar` pasa, y que ella revise solo lo crítico y todo lo que va a `main`.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| A. Mantener ADR-025: todo PR con aprobación | Una persona ve todo | Cuello de botella; la revisión se vuelve un clic sin leer | Alto en tiempo |
| B. Todo PR a `develop` se integra solo con `verificar` en verde | Lo más rápido | Un cambio en el CI, el contrato o la seguridad entraría sin que nadie lo lea; un PR podría debilitar su propia verificación | Alto en seguridad |
| **C. Integración automática solo si el PR no toca rutas críticas; las críticas, con revisión de los dueños del código (`CODEOWNERS`)** | Rápido en lo común; lo delicado sigue con una persona; la regla la hace cumplir GitHub, no un script | Hay que mantener la lista de rutas críticas | Bajo |

## Decisión
Se elige **C**. El punto 2 de ADR-025 queda así:

1. Un PR hacia `develop` que **no** toca rutas críticas se integra solo (`gh pr merge --auto`) en cuanto `verificar` está en verde. Lo activa el workflow `.github/workflows/integrar-automatico.yml`.
2. Un PR hacia `develop` que toca una ruta crítica necesita además la aprobación del dueño del código. GitHub la exige con la regla «Require review from Code Owners» de `develop`.
3. Todo PR hacia `main` (versiones, arreglos urgentes) necesita `verificar` y la aprobación de una persona, como dice ADR-025.
4. Ninguna verificación se desactiva ni se salta. Si `verificar` falla, el PR no entra.

**Rutas críticas** (`.github/CODEOWNERS`, que es la fuente única; el workflow la lee):
- `.github/` (CI, `CODEOWNERS`, reglas de Trivy) y `.claude/settings.json` (hooks de los agentes).
- `contracts/` (contrato primero).
- `infra/` (despliegue, Keycloak, secretos cifrados).
- Seguridad del backend: `backend/src/main/java/com/techstore/identity/` (ingreso, perfiles y permisos, PIN), `backend/src/main/java/com/techstore/audit/` (auditoría), `backend/src/main/java/com/techstore/channels/security/`, y sus migraciones `backend/src/main/resources/db/migration/identity/` y `.../audit/`.
- Dependencias del backend: `backend/pom.xml` (cadena de suministro).
- Reglas del proyecto: `CLAUDE.md`, `.specify/memory/constitution.md`, `docs/adr/`.

## Consecuencias
- **Más fácil:** las historias que no tocan lo crítico entran sin esperar a nadie.
- **Más difícil:** la lista de rutas críticas debe crecer con el código (por ejemplo, un módulo nuevo de seguridad o sus pruebas). Se revisa en cada cierre de sprint.
- **Aprobar lo propio:** GitHub no deja aprobar un PR propio. Si el dueño es el único revisor y abre él mismo un PR crítico o hacia `main`, necesita una segunda persona o integrarlo como administrador (la protección no se aplica a administradores mientras sea así). Los PR que abren los agentes con la cuenta del dueño tienen el mismo problema; se resuelve con una cuenta propia para los agentes o con la excepción de administrador.
- **GitHub:** la protección de ramas la configura una persona (comandos en `infra/README.md`, «Verificación de cada PR»). Sin ella, el workflow solo activa la integración automática, que GitHub rechaza si el repositorio no la permite.
- **Integración de una en una:** cada integración en `develop` obliga a las ramas abiertas a traer `develop` y repetir sus pruebas, como ya pide `CLAUDE.md`.
- **Revisar** si entra a `develop` algo que debió revisarse: se agrega su ruta a `CODEOWNERS`.

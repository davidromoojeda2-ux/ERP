# ADR-024 Protección del registro de cambios: punto de control fuera de la base, aviso si deja de revisarse, cuentas separadas, cambio de clave y guardado junto con el cambio

| Campo | Valor |
|---|---|
| Estado | **Propuesta** (2026-12-16). La parte 5 (T101) necesita la decisión de la persona responsable del proyecto |
| Fecha | 2026-12-16 |
| Requisitos | RNF-08, RNF-10, RNF-16, FR-037 de `specs/007`, tareas T097 a T101 de `specs/007-cu-19-usuarios-perfiles/tasks.md` |
| Relacionados | ADR-009 (esquema por módulo), ADR-015 (despliegue y observabilidad), ADR-022 (bucket `auditoria` con bloqueo de objetos), research R8 y R9 de `specs/007` |

## Contexto
El registro de cambios (`audit.audit_entry`, research R8) ya resiste lo más común. Un disparador rechaza `UPDATE`, `DELETE` y `TRUNCATE`. Cada fila lleva un HMAC-SHA256 que incluye el de la anterior, con la clave `TECHSTORE_AUDIT_KEY` fuera de la base. `audit.audit_head` sella la última posición. La revisión de cada noche (`AuditReviewJob`, 03:00) recorre la cadena.

La revisión de seguridad de CU-19 dejó cinco puntos abiertos. Hoy no hay riesgo real porque todavía no hay producción:

| Tarea | Qué pasa hoy | Dónde se ve |
|---|---|---|
| T097 | Quien entre a PostgreSQL puede reponer una copia antigua de `audit_entry` y `audit_head`. La cadena sigue siendo válida y se pierden los últimos cambios sin aviso. El comentario de `AuditReviewJob` dice que el número de entradas queda fuera de la base, pero solo se escribe en el log, y nadie lo compara. | `AuditReviewJob.java`, `data-model.md` (`audit.audit_head`) |
| T098 | Si la revisión deja de correr, o un evento se queda sin entregar (y por eso el cambio no figura en el registro), nadie se entera. | `AuditReviewJob.java`, `PendingEventsJob.java` |
| T099 | El servidor usa la cuenta `techstore`, dueña de la base, para trabajar y para migrar. Con esa cuenta se puede `ALTER TABLE ... DISABLE TRIGGER` o `DROP TRIGGER` y después borrar filas. | `compose.yml` (`postgres-init`), `application-*.yml` |
| T100 | `HmacSeal.keyId()` devuelve siempre `1`. Si la clave se filtra y se cambia, las entradas anteriores no se pueden comprobar. | `HmacSeal.java`, `AuditChain.java` |
| T101 | `identity` guarda el cambio y publica el evento. `audit` lo anota después, en otra transacción (`@ApplicationModuleListener`). Si falla, se reintenta cada minuto: durante ese rato el cambio no figura en el registro. | `IdentityEventsListener.java`, R9 |

Las cinco capas se cubren entre sí. Ninguna basta sola: la cuenta separada (T099) no frena a quien administra el servidor de base de datos, y el punto de control externo (T097) sí lo nota.

```mermaid
flowchart LR
    A["Cambio en identity"] -->|"T101: misma transacción"| B["audit.audit_entry"]
    B -->|"T100: HMAC según key_id"| C["Cadena sellada"]
    D["Cuenta del servidor (T099): solo agrega"] --> B
    C -->|"revisión nocturna"| E["Punto de control en B2 con bloqueo (T097)"]
    E -->|"hora de la última revisión correcta"| F["Alertas en Grafana (T098)"]
    G["platform.event_publication"] -->|"evento más antiguo sin entregar"| F
```

## 1. Punto de control fuera de la base (T097)

### Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Solo el log (como hoy) | Nada que construir | Nadie compara. Loki no está en marcha y no guarda años | Riesgo alto |
| Colección en MongoDB con permiso de solo agregar | Ya está en el entorno y en las pruebas | ADR-015 deja MongoDB solo para sesiones y caché. Corre junto al servidor: quien administre ese equipo puede borrarla | Medio |
| Métrica en Prometheus con alerta si baja | Barata y fuera de producción | No sirve para saber si cambió la huella en una posición. Prometheus no guarda años. Todavía no existe | Medio |
| **Objeto en el bucket `auditoria` de B2 con bloqueo de objetos** | Ya decidido en ADR-022. En modo `compliance` nadie lo borra ni lo reemplaza antes de que venza, ni la cuenta dueña. Está fuera del servidor y de la base | Depende de internet. SeaweedFS (desarrollo) todavía no está instalado. Falta probar que su bloqueo responda igual que el de B2 | Bajo |

### Decisión propuesta
- Puerto `AuditCheckpoints` en `audit/application/port/out/` con `latest()` y `save(Checkpoint)`. Adaptador S3 en `audit/infrastructure/checkpoint/`.
- `Checkpoint` guarda `seq`, `hash`, `reviewedAt`, `keyId` y `seal`. El sello es el HMAC de los cuatro datos anteriores: un objeto inventado en el bucket no pasa.
- Un objeto por revisión, `checkpoints/<reviewedAt ISO UTC>-<seq>.json`, con retención de 5 años en modo `compliance`. El nombre se ordena solo, así que el último es el mayor del prefijo.
- La revisión nocturna, después de recorrer la cadena:
  1. Lee el último punto de control y comprueba su sello.
  2. Exige `seq actual >= seq del punto` **y** que la entrada en esa posición tenga la misma huella. Si no se cumple: error `AUDIT_TRAIL_ROLLED_BACK`.
  3. Si todo está bien, guarda el punto nuevo. Si el bucket no responde, la revisión no cuenta como correcta: lo nota T098.
- Primera revisión con entradas y sin punto de control: se acepta y se avisa una sola vez.
- La aplicación de B2 usa una clave con `listFiles`, `readFiles` y `writeFiles` del bucket `auditoria`, sin `deleteFiles`.
- No hay datos personales (solo posición y huella), así que no se aplica la condición de ADR-022 sobre transferir datos fuera del Perú. Copiar las entradas completas al bucket queda para más adelante.

## 2. Avisos si el registro deja de funcionar (T098)

### Opciones
| Opción | A favor | En contra |
|---|---|---|
| El propio servidor se vigila y escribe un error | Sin otra pieza | Si el servidor o sus trabajos se detienen, tampoco avisa |
| **Métricas por OpenTelemetry y reglas de alerta en Grafana, con «sin datos» como alerta** | Es lo previsto en RNF-16 y `docs/02` §11. La alerta salta también si el servidor deja de informar | Necesita la observabilidad del VPS del panel, que todavía no existe |

### Decisión propuesta
- Tres métricas, con Micrometer y envío OTLP al colector del VPS del panel, sin abrir otro punto de `management` (hoy solo `/health`):
  | Métrica | De dónde sale | Alerta |
  |---|---|---|
  | `techstore_audit_review_last_success_seconds` | `reviewedAt` del último punto de control (T097), no la memoria: sobrevive a reinicios | `time() - valor > 26 h` |
  | `techstore_audit_review_failed` | 1 si la última revisión encontró la cadena alterada o retrocedida | `== 1`, crítica |
  | `techstore_events_pending_oldest_age_seconds` | `now() - min(publication_date)` de `platform.event_publication` sin `completion_date` | `> 10 min` |
- Las tres alertas también saltan si la métrica no llega en 30 minutos.
- Reglas versionadas en `infra/observability/alertas/registro-cambios.yaml`, enviadas a Slack `#techstore-avisos`.
- **Mientras no exista la observabilidad:** un trabajo cada 5 minutos escribe un error con código estable (`AUDIT_REVIEW_OVERDUE`, `EVENTS_STUCK`). Sirve en staging. Producción no sale sin las reglas en Grafana.

## 3. Dos cuentas de base de datos (T099)

### Opciones
| Opción | A favor | En contra |
|---|---|---|
| Una cuenta (hoy) | Simple | Quien la robe puede apagar los disparadores y borrar |
| **Cuenta dueña para migrar y cuenta de trabajo sin dueño** | Sin ser dueña, la cuenta de trabajo no puede apagar ni quitar disparadores, cambiar tablas ni vaciarlas | Un paso más al publicar, y permisos que mantener en cada migración |
| Además, seguridad por filas (RLS) | Otra barrera | No agrega nada sobre `GRANT` para una tabla de solo agregar |

### Decisión propuesta
- `techstore_owner`: dueña de la base y de los esquemas; solo la usa Flyway. No es superusuaria.
- `techstore_app`: la usa el servidor. `NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`. Permisos:
  | Objeto | Permiso |
  |---|---|
  | Tablas de `identity` y `platform` | `SELECT, INSERT, UPDATE, DELETE` (y `ALTER DEFAULT PRIVILEGES` para las que vengan) |
  | `audit.audit_entry` | `SELECT, INSERT`. Sin `UPDATE`, `DELETE` ni `TRUNCATE` |
  | `audit.audit_head` | `SELECT, UPDATE` (su sello la protege) |
  | `platform.flyway_schema_history` | `SELECT` |
  | Esquemas | `USAGE`, sin `CREATE` |
  - En `audit` no hay permisos por defecto: cada tabla nueva da los suyos en su migración.
- Las migraciones de permisos usan el marcador de Flyway `${appRole}`. Un módulo nuevo da sus permisos en su primera migración. Lo comprueba una prueba que recorre los esquemas.
- **Staging y producción:** las migraciones corren en un paso aparte con la misma imagen (`--techstore.migrate`), antes de arrancar las réplicas. La clave de la cuenta dueña está solo en ese paso. El servidor arranca con `spring.flyway.enabled=false`.
- **Local y pruebas:** Flyway usa la cuenta dueña (`spring.flyway.user`) y el servidor, la de trabajo. Así las pruebas comprueban los mismos permisos que producción.
- Prueba `DatabaseRolesIT` con la cuenta de trabajo:
  - `UPDATE`, `DELETE` y `TRUNCATE` de `audit_entry` dan `permission denied`, no el error del disparador.
  - `DISABLE TRIGGER`, `DROP TRIGGER` y `CREATE TABLE` en cualquier esquema se rechazan.
- El dueño o un superusuario todavía pueden todo. Por eso existe T097.

## 4. Cambiar la clave del registro (T100)

### Opciones
| Opción | A favor | En contra |
|---|---|---|
| Volver a sellar todo con la clave nueva | Una sola clave viva | Exige `UPDATE` sobre el registro, justo lo que se prohíbe. Quien lo haga podría alterar de paso |
| **Llavero: cada entrada se comprueba con la clave de su `key_id`** | Lo ya sellado no se toca. La columna `key_id` ya existe | Hay que guardar las claves retiradas, solo para comprobar |

### Decisión propuesta
- Configuración: `techstore.audit.keys` (id → clave, desde `TECHSTORE_AUDIT_KEYS`) y `techstore.audit.current-key-id`. Si solo está `TECHSTORE_AUDIT_KEY`, es la clave 1: nada cambia en los entornos de hoy. Toda clave pasa por `ServerSecret.requireStrong`.
- `Seal.of(keyId, text)` y `Seal.currentKeyId()`. `AuditChain.follows` usa el `key_id` de cada entrada.
- Migración: `audit.audit_head.key_id smallint NOT NULL DEFAULT 1`. El sello de la cabecera incluye ese `key_id`.
- **El `key_id` nunca baja** en la cadena. Quien tenga una clave retirada, aunque se haya filtrado, no puede agregar entradas ni sellar la cabecera. Tampoco puede rehacer lo anterior: la primera entrada con la clave nueva guarda la huella de la última con la vieja.
- Al cambiar, la primera escritura agrega una entrada `SYSTEM` `audit.key_rotated` (de la clave *k* a *k+1*), y se guarda un punto de control (T097).
- Cada réplica sella con `max(current-key-id, key_id de la cabecera)`. Así no falla ninguna escritura mientras se publica.
- Procedimiento en dos publicaciones, en `docs/manual-comandos.md`:
  1. Agregar la clave nueva al llavero.
  2. Pasarla a vigente.
- Hacerlo antes de producción cuesta menos: con pocas entradas, el procedimiento se prueba de punta a punta en staging.

## 5. ¿El registro se guarda junto con el cambio? (T101) — necesita decisión

### Opciones
| Opción | A favor | En contra |
|---|---|---|
| A. Por evento, después del cambio (hoy, R9) | Si el registro falla, el cambio igual se hace. Pocos bloqueos | Por un rato el cambio no figura. Si el evento se pierde, depende del reintento y de T098 |
| **B. En la misma transacción, solo en `identity`** (usuarios, perfiles, permisos, designaciones) | Nunca hay un cambio de accesos sin su entrada. Son pocos cambios y delicados | Si el registro falla, el cambio no se puede hacer. La fila `audit_head` queda bloqueada hasta el fin de la transacción del cambio |
| C. En la misma transacción en todos los módulos | Una sola regla | Ventas, stock y caja quedarían en fila tras `audit_head` |

### Propuesta: B
- `audit` escucha los eventos de `identity` con `@EventListener`, que corre en el mismo hilo y la misma transacción, en lugar de `@ApplicationModuleListener`.
  - No se invierte la dependencia entre módulos: `identity` sigue sin conocer a `audit`.
  - El oyente que lleva el cambio a Keycloak (R11) sigue por evento con reintento.
- Para que la espera tenga límite: `SET LOCAL lock_timeout = '2s'` antes de bloquear `audit_head`. Si se vence, responde `503` y se puede reintentar: los cambios llevan `If-Match` o `Idempotency-Key`.
- Si la cadena está alterada, `AuditChain.append` lanza `AlteredTrailException` y los cambios de accesos se detienen hasta repararla. Es lo que se busca, pero debe estar en el manual, con quién la repara.
- Se revisa con T102 (repetición de 403): los intentos rechazados también esperan en `audit_head`.
- Los demás módulos deciden cuando lleguen. Por defecto, A.

## Consecuencias
- **Más fácil:** demostrar que el registro está completo y sin cortes ante una auditoría (RNF-10). Cambiar la clave si se filtra.
- **Más difícil:**
  - Publicar tiene un paso de migración aparte.
  - Cada migración da permisos.
  - El registro depende de B2 para la revisión.
  - Con B, un registro caído detiene los cambios de accesos.
- **Por vigilar:** la espera en `audit_head` (métrica de tiempo de bloqueo) cuando lleguen más módulos al registro.
- **Revisar** esta decisión antes del Sprint 14 (dos servidores) o si el registro pasa de unas decenas de escrituras por minuto.

## Plan de implementación
Todo antes de salir a producción. Ninguna tarea frena las pantallas de usuarios y perfiles.

| Orden | Tarea | Depende de | Archivos principales |
|---|---|---|---|
| 1 | **T099** Cuentas separadas | Nada | `infra/compose/compose.yml`, `entorno.ps1`, `application-*.yml`, migración `platform/V<fecha>__app_role.sql`, `DatabaseRolesIT` |
| 2 | **T100** Llavero de claves | Nada | `audit/infrastructure/seal/`, `audit/domain/AuditChain.java`, migración `audit/V<fecha>__audit_head_key.sql`, pruebas de cadena |
| 3 | **T101** Misma transacción (si se aprueba B) | Nada | `audit/infrastructure/event/IdentityEventsListener.java`, `JdbcAuditTrail` (`lock_timeout`), research R8 y R9 |
| 4 | **T097** Punto de control en B2 | T100 (el sello lleva `keyId`); SeaweedFS en `compose.yml` y el SDK de S3 en `build.gradle.kts` (los comparte con el catálogo, spec 004) | `audit/application/VerifyAuditTrail.java`, `audit/infrastructure/checkpoint/`, `AuditReviewJob.java` |
| 5 | **T098** Métricas y alertas | T097; colector OTLP del VPS del panel para las alertas reales | `audit/infrastructure/metrics/`, `channels/background/`, `infra/observability/alertas/` |

> [!WARNING]
> La rama `feat/cu-19-us1` está cambiando ahora los módulos `audit` e `identity` y `specs/007` (`tasks.md`, `data-model.md`). Según las reglas de trabajo en paralelo, la implementación empieza cuando esa rama esté en `main`. Esta propuesta solo agrega archivos nuevos y una fila en `docs/02` §12.

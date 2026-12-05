# ADR-005 App offline-first con sincronización por operaciones idempotentes y revalidación en el servidor

| Campo | Valor |
|---|---|
| Estado | Propuesta. La valida la persona responsable del proyecto antes del Sprint 5, cuando empieza el motor de sincronización |
| Fecha | 2026-12-04 |
| Requisitos | RF-OFF-01..10, RF-POS-11, RN-08, RN-10, RNF-02, RNF-05, RNF-06; `docs/02` §4 |
| Relacionados | ADR-003 (app nativa), ADR-007 (comprobantes de contingencia), ADR-012 (constancia del vendedor sin conexión), ADR-015 (la tienda no tiene servidor local) |

## Contexto
Cada sucursal debe vender hasta 72 h sin internet y sincronizar 500 operaciones en menos de 2 min al volver (RNF-05), sin ventas duplicadas por reintentos (RNF-06). Desde ADR-015 la tienda no tiene servidor local: durante un corte solo trabaja la app. El servidor es la única fuente de verdad y debe revalidar todo lo que llega, incluidos los permisos (ADR-014).

Si no se decide, cada feature inventa su propia caché y su propio reintento, y aparecen ventas duplicadas, stock incoherente y permisos que no se revalidan.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Solo en línea, con doble WAN (fibra + 4G) | Simple; sin conflictos | Un corte total o una caída de la nube detiene la venta | Incumple RNF-05 |
| Réplica genérica de datos (motor de sincronización de terceros o réplica bidireccional de tablas) | Sincroniza "todo" sin programar cada caso | Mezcla en el cliente datos que solo el servidor puede decidir (stock, permisos, numeración); resolver conflictos por fila no entiende reglas de negocio; dependencia de un proveedor | Alto: reglas de negocio duplicadas en el cliente o resueltas mal |
| **Offline-first por operaciones**: pull incremental de lo necesario y push de operaciones de negocio idempotentes, que el servidor aplica con el mismo caso de uso que en línea | Una sola implementación de las reglas (en el servidor); idempotencia por clave; conflictos explícitos en una bandeja; el cliente lee siempre de su base local | Hay que definir cada tipo de operación y su revalidación; diseñar la bandeja de conflictos y su resolución | Medio, acotado por el protocolo de `docs/02` §4.4 |

## Decisión
Se propone **offline-first con sincronización por operaciones idempotentes**:
- **La app lee siempre de Room** (SQLCipher) y escribe operaciones de negocio en `pending_operation` (`PENDING/SENDING/APPLIED/CONFLICT`). WorkManager las envía con reintentos exponenciales cuando hay red.
- **Pull:** `GET /sync/changes?since={row_version}&scope=branch:{id}`, paginado, cada 15 min con conexión y al recibir un push de cambios importantes. Las tablas replicadas llevan `row_version` (bigint secuencial global).
- **Push:** `POST /sync/operations` con un lote firmado por la clave del dispositivo. Cada operación lleva su `idempotencyKey` (RN-10). El servidor verifica firma y dispositivo, devuelve el resultado anterior si la clave ya existe, revalida permisos y aplica el caso de uso normal. Responde `APPLIED`, `APPLIED_WITH_WARNINGS` o `CONFLICT`. Procesa en orden por dispositivo.
- **Conflictos** a una bandeja que resuelve un supervisor (CU-12). Una venta ya cobrada nunca se rechaza: se aplica y lo dudoso va a revisión.
- **Numeración de contingencia** por bloques exclusivos por dispositivo (RN-08); el formato del comprobante lo cierra ADR-007.
- Los contratos del protocolo viven en `contracts/openapi/sync-api.yaml`.

## Consecuencias
- Más fácil: vender sin red con las mismas reglas; reintentar sin miedo a duplicar; auditar qué hizo cada dispositivo.
- Más difícil: cada tipo de operación necesita su payload, su revalidación y sus pruebas de duplicado, desorden y revocación; la bandeja de conflictos es una pantalla más para el supervisor.
- Vigilar: crecimiento de la cola por dispositivo (alerta si hay dispositivos sin sincronizar más de 2 h con conexión, `docs/02` §11); tamaño de la base local; tiempos de sincronización de 500 operaciones.
- Revisar al cierre del Sprint 12 (resiliencia offline), con la prueba de corte de 72 h en staging.

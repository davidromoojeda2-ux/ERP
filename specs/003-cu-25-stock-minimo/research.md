# Research: Stock mínimo y avisos de stock bajo (CU-25, Sprint 6)

Fase 0 de `/speckit-plan`. Cada punto: decisión, por qué y alternativas. Base: `docs/02-diseno-sistema.md` §2, §3.2 y §14, `docs/uml/18-secuencia-stock-bajo.puml`, ADR-009, ADR-014 y ADR-015.

> **Ajuste del 2026-12-07 (spec 004, R2):** el stock se cuenta por variante, así que los datos usan `variant_id` en lugar de `product_id`. Lo aprobado en `spec.md` no cambia: el «producto» que se ve en pantalla, como «Samsung Galaxy A55 5G 256 GB», es una variante.

## R1. Módulos dueños
- **Decisión:** `inventory` es dueño del mínimo, del aviso, del cálculo del disponible y del listado "Sin movimiento". `notifications` es dueño del envío (push y correo), de los tokens de push y del registro de envíos. `identity` resuelve los destinatarios por permiso y sucursal. `audit` consume `StockMinimumChanged`. `catalog` aporta los datos del producto por una vista publicada (R6).
- **Por qué:** es la división de `docs/02` §14 y del diagrama 18; el aviso depende del stock y el envío es transversal (también lo usan `SellerLocked` y los leads).
- **Alternativas:** que `notifications` calcule el disponible (rompe el límite de `inventory`); un módulo nuevo de alertas (más piezas para una sola regla).

## R2. Disponible para el aviso
- **Decisión:** vista publicada `inventory.pub_alert_available` (producto, sucursal): Σ(`on_hand` − `separated`) de los almacenes con `kind` `TIENDA` o `DEPOSITO` de la sucursal; también expone, para el panel de detalle, lo que no cuenta (servicio técnico, mermas y `reserved`). La columna `inventory.stock.separated` se agrega en esta historia con valor 0 si el Sprint 5 no la creó; hasta que existan las separaciones (CU-23) siempre vale 0. `Stock.available()` para vender no cambia (`on_hand − reserved − separated`).
- **Tránsito dentro de la sucursal:** si la historia de transferencias (RF-INV-06, Sprint 6) descuenta el origen al enviar, la vista suma las cantidades de las transferencias `EN_TRÁNSITO` cuyo origen y destino son almacenes de tienda o depósito de la misma sucursal; así mover de la tienda al depósito no abre un aviso falso (CU-25-E13). Lo que viene de otra sucursal cuenta al recibirse, y lo que va de la tienda a servicio técnico deja de contar al enviarse. Si esa historia mueve el stock en un solo paso dentro de la sucursal, el término vale 0.
- **Por qué:** RN-41 y FR-003; una sola definición en SQL que usan el caso de uso, los listados y, en el Sprint 14, `reports` (§14.4 ya cuenta con una vista publicada de `inventory`). Las reservas de carrito duran 15 min y se liberan solas: contarlas abriría avisos falsos (CU-25-E11).
- **Alternativas:** guardar el disponible en una columna (otra copia que mantener en cada movimiento); calcularlo en Java trayendo filas por almacén (más idas a la base en cada evaluación).

## R3. Detección: cuándo y cómo se evalúa
- **Decisión:** cada caso de uso que cambia `on_hand` o `separated` publica el evento interno `StockChanged(variantId, warehouseId)`; el listener `@ApplicationModuleListener` de `inventory` resuelve la sucursal del almacén y ejecuta `EvaluateLowStock(variantId, branchId)` en su propia transacción, con el registro de publicaciones de Spring Modulith como reintento. `SetStockMinimum`, `StopReplenishment`, `ResumeReplenishment` y el cambio de estado del producto (R7) evalúan en la misma transacción. Las operaciones de una caja sin conexión mueven el stock al sincronizarse y siguen el mismo camino (CU-25-E17). Las publicaciones pendientes se reenvían cada minuto si tienen más de un minuto (`IncompleteEventPublications`), con ShedLock para que lo haga una sola réplica; si el esqueleto del Sprint 2 ya lo configura, se reutiliza.
- **Por qué:** el movimiento no espera al aviso (la venta no se frena) y el aviso no se pierde si falla: la publicación queda pendiente y se reenvía. Un evento interno no es contrato entre módulos.
- **Alternativas:** evaluar dentro de la transacción del movimiento (alarga la venta y la bloquea si el aviso falla); un job cada minuto (retrasa el push y evalúa productos sin cambios).

## R4. Un aviso por caída, también con movimientos simultáneos
- **Decisión:** `EvaluateLowStock` toma primero `SELECT … FOR UPDATE` sobre la fila de `inventory.stock_minimum` del producto y la sucursal (si no hay fila, no hay nada que evaluar) y recién después lee el disponible. Abre con `INSERT … ON CONFLICT DO NOTHING RETURNING id` contra el índice único parcial `(variant_id, branch_id) WHERE closed_at IS NULL`; solo si devuelve fila publica `StockBelowMinimum`. Cierra con `UPDATE … SET closed_at = now(), close_reason = … WHERE closed_at IS NULL`, sin evento.
- **Por qué:** el bloqueo serializa las evaluaciones de un mismo producto y sucursal, de modo que la última siempre lee el stock final (evita cerrar un aviso con una lectura vieja mientras otra salida lo deja bajo el mínimo); el índice único es la segunda barrera (CU-25-E15, SC-002). El movimiento no toma este bloqueo, así que la venta no compite con el aviso.
- **Alternativas:** solo el índice único (cubre la apertura doble, pero no el cierre con lectura vieja); `pg_advisory_xact_lock` (equivalente, pero el bloqueo de fila se ve en el modelo y no necesita convertir ids a enteros); nivel `SERIALIZABLE` (reintentos en cada conflicto).

## R5. Reglas del dominio
- **Decisión:** agregado `StockMinimum` (producto, sucursal, `minQty`, `replenish`, `version`) con `setMinimum(n)`, `stopReplenishment(reason)`, `resumeReplenishment()` y `shouldAlert(available, productActive)` = `productActive && replenish && minQty > 0 && available <= minQty`. Agregado `LowStockAlert` con `open(...)` y `close(reason)`. `minQty` es entero ≥ 0 (CU-25-E4). Bloqueo optimista con `version`: `setStockMinimum` y las dos transiciones exigen `If-Match`; un producto sin fila tiene versión 0, y si alguien creó la fila mientras tanto responde 409 (CU-25-E3).
- **Idempotencia de los reintentos:** si el mínimo pedido es igual al vigente, o la reposición ya está en el estado pedido, responde 200 con el estado actual, sin evento ni auditoría; ese chequeo va antes del de `If-Match` (mismo criterio que MKT-01 R14).
- **Por qué:** RN-41, RN-42 y FR-001, FR-004, FR-005 y FR-011 en el dominio, sin Spring ni JPA (constitución III).
- **Alternativas:** guardar el motivo de "dejar de reponer" en la tabla (lo pide la auditoría, no la pantalla; queda en el evento y en `audit`).

## R6. Datos del producto en los listados
- **Decisión:** los listados de `inventory` leen `catalog.pub_variant_ref` (variant_id, sku, name, brand_id, brand_name, category_id, category_name, tracking_mode, active), una vista que `catalog` publica a propósito, con el índice de trigramas de búsqueda de productos que ya pide ADR-009. Si el Sprint 4 aún no la publica, esta historia la agrega en `catalog` como migración repetible (`R__`).
- **Qué productos lista "Stock mínimo":** los productos activos con fila de stock en algún almacén de la sucursal o con fila de mínimo en ella; el buscador permite además fijar el mínimo de un producto activo del catálogo sin stock aún en la sucursal.
- **Por qué:** ADR-009 permite leer entre módulos solo vistas o funciones publicadas; filtrar por categoría y marca y buscar por nombre o SKU con paginación en 5 000 productos (SC-005) necesita la consulta en la base, no ids traídos de otro módulo.
- **Alternativas:** réplica local de productos en `inventory` alimentada por eventos (otra copia y otro consumidor); pedir ids a `CatalogApi` y paginar en Java (no escala con 5 000 productos ordenados por nombre).

## R7. Producto desactivado
- **Decisión:** la evaluación lee `active` de `catalog.pub_variant_ref`. Para cerrar el aviso al desactivar (edge case de la spec), `inventory` consume `ProductStatusChanged(active, variantIds)` de `catalog`: al desactivar cierra los avisos abiertos de esas variantes en todas las sucursales (`close_reason = PRODUCT_INACTIVE`); al reactivar evalúa cada sucursal con mínimo. Si el Sprint 4 no publica ese evento, esta historia lo agrega en `catalog` (una línea en el caso de uso de activar o desactivar).
- **Por qué:** la spec pide cerrarlo al desactivar, no en la próxima venta; los productos inactivos no se venden, así que sin evento el aviso quedaría abierto para siempre.
- **Alternativas:** cerrar en el job de las 08:00 (el aviso seguiría abierto y aparecería en el listado hasta el día siguiente).

## R8. Destinatarios
- **Decisión:** `identity.api.AuthorizationDirectory.findUsersWithPermission("stock_alert:receive", branchId)` devuelve `RecipientRef` (userId, displayName, email?) de usuarios activos con un perfil que incluye el permiso en esa sucursal. Se resuelve al enviar, nunca al abrir el aviso.
- **Por qué:** quien pierde el permiso deja de recibir desde ese momento (edge case); el catálogo de permisos y los perfiles son de `identity` (ADR-014). Nunca se comparan nombres de perfil.
- **Alternativas:** guardar los destinatarios en el aviso (quedarían desactualizados); que `notifications` lea `identity.user_profile` (rompe ADR-009).

## R9. Push: horario, agrupado e idempotencia
- **Decisión:**
  - `StockBelowMinimum` lleva `openedAt`. El consumidor de `notifications` decide por esa hora (America/Lima): si cae entre `push-window-start` (08:00) y `push-window-end` (21:00), envía ya; si no, no hace nada en ese momento.
  - A las 08:00 el job `StockDigestJob` (R11) envía un push agrupado por usuario y sucursal con los avisos que siguen abiertos y se abrieron entre las 21:00 del día anterior y las 08:00 de hoy ("Stock bajo en Miraflores: 1 producto bajo el mínimo"). No guarda una cola de diferidos: los saca de los avisos abiertos (API de `inventory`).
  - Cada envío se registra en `notifications.notification_delivery` con clave única: `STOCK_ALERT_PUSH:{alertId}:{userId}` y `STOCK_DIGEST_PUSH:{branchId}:{fecha}:{userId}`. Antes de enviar se inserta la fila (`ON CONFLICT DO NOTHING`); si ya existe y está `SENT`, no se repite.
  - Reintento: si FCM falla, el listener deja la publicación pendiente y Spring Modulith la reenvía; antes de cada intento se pregunta a `inventory` si el aviso sigue abierto (si no, `SKIPPED`). A los 5 intentos queda `FAILED` y el listener termina; lo que no llegó se ve en «Stock bajo» y, si hay correo configurado, en el resumen.
- **Por qué:** FR-007, FR-008, CU-25-E15 y E16; decidir por `openedAt` y no por la hora de proceso evita perder un aviso abierto a las 20:59 que se procesa a las 21:00. El registro da la idempotencia por usuario y la medición de SC-001.
- **Alternativas:** tabla de push diferidos (otra cola que limpiar); decidir por la hora de proceso (pierde avisos en el borde del horario).

## R10. Envío por FCM y token del dispositivo
- **Decisión:** adaptador `FcmPushGateway` con la API HTTP v1 de FCM (`RestClient` de Spring y `google-auth-library-oauth2-http` para el token de la cuenta de servicio). Credenciales fuera del repo (`TECHSTORE_FCM_CREDENTIALS_FILE`). Mensaje de datos con `type` (`STOCK_LOW` o `STOCK_LOW_DIGEST`), `alertId`, `variantId`, `branchId`, `userId`, título y texto; sin datos de clientes. El token vive en `notifications.push_token` (un token activo por dispositivo): la app lo registra al iniciar sesión y cuando FCM lo renueva (`registerPushToken` de `mobile-api`) y lo da de baja al cerrar sesión (`deletePushToken`). Un `UNREGISTERED` de FCM revoca el token. Si el Sprint 3 ya registra el token con el dispositivo, se reutiliza y estas dos operaciones no se agregan.
- **Permiso:** `push_token:register`, declarado en el catálogo de `notifications` y dado a cualquier colaborador con usuario, como `commission:read:self` (`docs/02` §3.2). Las dos operaciones solo actúan sobre el usuario y el dispositivo de la propia sesión: nunca reciben un id de usuario ni de dispositivo en la petición. Así cumplen la constitución VI sin abrir una excepción nueva.
- **Por qué:** la spec da por supuesto que esta historia construye el push si falta; la API HTTP v1 evita el SDK completo de Firebase en el servidor (constitución VIII). El token por dispositivo con baja al cerrar sesión cumple el edge case "sin la app con sesión no recibe el push".
- **Alternativas:** Firebase Admin SDK (dependencia grande para una sola llamada); token por usuario (en un equipo compartido le llegarían avisos a otro).

## R11. Resumen diario por correo (opcional)
- **Decisión:** `StockDigestJob` a las 08:00 America/Lima con ShedLock (tabla `platform.shedlock`; se agrega si el Sprint 5 no la creó). Por cada sucursal con avisos abiertos: primero el push agrupado (R9) y luego un correo por destinatario (CU-25-E19, E21) con producto, disponible, mínimo, fecha de apertura y enlace a Inventario › Stock bajo. Clave única `STOCK_DIGEST_EMAIL:{branchId}:{fecha}:{userId}`: un reintento el mismo día no repite (CU-25-E22). Sucursal sin avisos: no hay correo (E20). Usuario sin correo: fila `SKIPPED` con motivo `NO_EMAIL` para el soporte, sin detener a los demás. Adaptador `SmtpMailGateway` (`spring-boot-starter-mail`) con plantilla Thymeleaf de texto y HTML; servidor SMTP por entorno, credenciales fuera del repo.
- **Por qué:** FR-009 y SC-003; ShedLock evita que dos réplicas (ADR-015) armen el mismo resumen y el registro evita el correo repetido si el job se relanza. Las sugerencias del día (§14.3) llegan con RF-INV-11 en el Sprint 14.
- **Alternativas:** sin ShedLock, solo con la clave única (las dos réplicas armarían el resumen; correcto pero el doble de trabajo); un correo por usuario con todas sus sucursales (la spec pide uno por sucursal).
- **Sin correo configurado (2026-12-29):** el job envía el push agrupado y termina: no arma el correo ni crea filas `STOCK_DIGEST_EMAIL` (CU-25-E34). `MailGateway` dice si está configurado. «No configurado» no es una falla; si está configurado y falla, se reintenta y se avisa al equipo técnico. Si la Parte B de la especificación 009 ya creó el envío de correo, se reutiliza.

## R12. Parámetros
- **Decisión:** propiedades de configuración de toda la empresa, con valores por defecto: `techstore.notifications.stock.push-window-start=08:00`, `push-window-end=21:00`, `digest-time=08:00`, `techstore.inventory.stale-stock.default-days=90`, zona `America/Lima`. Se cambian por entorno, sin pantalla.
- **Por qué:** la spec los fija como parámetros de toda la empresa; no pide editarlos desde el ERP (constitución VIII).
- **Alternativas:** tabla de parámetros con pantalla (alcance de otra historia).

## R13. Permisos y filtro por sucursal
- **Decisión:** `InventoryPermissions` declara `stock_minimum:view`, `stock_minimum:edit`, `stock_alert:view` y `stock_alert:receive` (este último no habilita pantallas: solo marca destinatarios). Cada caso de uso declara su permiso; el servidor verifica permiso y sucursal en la capa de aplicación. Sucursal sin el permiso de lectura: 404, como inexistente (CU-25-E7, RN-23). Con `view` pero sin `edit`: 403 (CU-25-E2). Las plantillas de perfil de `docs/02` §3.2 ya tienen estos permisos. La web oculta menú y acciones según el contexto de autorización (`permissionGuard`).
- **Por qué:** FR-013, RN-23, RN-24 y ADR-014.

## R14. Auditoría
- **Decisión:** `StockMinimumChanged` (cambio `MIN_SET`, `REPLENISHMENT_STOPPED` o `REPLENISHMENT_RESUMED`, antes, después, motivo, `source = MANUAL`) se publica en la misma transacción; `audit` lo consume. La apertura y el cierre de avisos no se auditan: quedan en `low_stock_alert` con sus horas (FR-015).
- **Por qué:** FR-014 y SC-007; el evento ya está en `docs/02` §2.3 y `reports` lo usará en el Sprint 14 (`source = SUGGESTION`).

## R15. Sin movimiento
- **Decisión:** función `inventory.fn_stale_stock(branch_id, min_days, warehouse_id?, q?)` (migración repetible): unidades serializadas en almacenes de la sucursal cuyo último movimiento es anterior a hoy − `min_days`, y para productos sin serie la cantidad por almacén sin movimientos en ese plazo; devuelve producto, serie o IMEI, almacén, fecha y tipo del último movimiento y días. Índices `movement (unit_id, occurred_at DESC)` y `movement (variant_id, warehouse_id, occurred_at DESC)`. `minDays` entre 1 y 3650 (90 por defecto, R12). No publica eventos ni envía nada (CU-25-E33).
- **Por qué:** `docs/02` §14.5 y ADR-009 (lectura pesada en la base, regla en Java); con 20 000 unidades serializadas debe responder en menos de 2 s (SC-005), lo que se prueba con `EXPLAIN` y un volumen sembrado.
- **Alternativas:** guardar "último movimiento" en la unidad (otra columna que mantener en cada movimiento; se puede agregar si la prueba de volumen no llega).

## R16. App: abrir la consulta de stock desde el push
- **Decisión:** `PushMessagingService` (Firebase Messaging en la app) muestra la notificación solo si `userId` coincide con la sesión activa. Tocar `STOCK_LOW` abre por enlace interno la consulta de stock del producto en la sucursal, que lee Room, y encola con WorkManager una descarga inmediata del alcance de la sucursal si hay conexión. `STOCK_LOW_DIGEST` abre la consulta de stock de la sucursal. Si la consulta de stock del producto no existe aún en la app, esta historia agrega una pantalla de solo lectura con el desglose por almacén (componentes de `:core:designsystem`). En Android 13 o superior la app pide el permiso de notificaciones después de iniciar sesión y explica para qué; si la persona lo niega, el token igual se registra, el push no se muestra y el correo sigue llegando (edge case de la spec). Sin conexión, tocar el push abre la consulta con lo último sincronizado.
- **Por qué:** FR-007 y CU-25-E18; offline-first (constitución VII): la pantalla funciona sin conexión con lo último sincronizado y se actualiza al llegar la descarga.
- **Alternativas:** abrir una vista web (no funciona sin conexión); traer el stock por la API en línea (rompe offline-first).

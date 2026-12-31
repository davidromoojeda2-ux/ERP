# Diseño del sistema — Plataforma TechStore

| Campo | Valor |
|---|---|
| Versión | 1.7.49 (añade el motor de remuneraciones, la autenticación del vendedor en cada venta y la comisión ganada individual; en 1.3, perfiles configurables en `identity` (ADR-014), componentes reutilizables, buenas prácticas y el bloqueo del vendedor por caja; en 1.4, el módulo `marketing` con leads por canal y bots de IA (§13, ADR-016); en 1.5, despliegue en la nube con Dokploy, Traefik con réplicas, base gestionada, MongoDB e imágenes construidas en GitHub (ADR-015); en 1.5.1, vencimiento de la reserva en §2.4; en 1.6, el evento `CampaignChanged` y el SLA de prioridad en `marketing.assignment_rule`; en 1.6.1, §12 enlaza los ADR 001 a 012 ya redactados; en 1.7, Angular Material y CDK en la librería `ui` (ADR-008) y, en §2.4, esquema `platform`, índices obligatorios y procedimientos almacenados para consultas (ADR-009); en 1.7.1, identificación del cliente sin consulta externa: validación local e ingreso manual más lectura del DNI con la cámara (§10, ADR-017); en 1.7.2, WAF con el plugin Coraza de Traefik y el OWASP CRS (§3.4, ADR-018) y, en §10, Claude como proveedor del LLM del bot de leads y un solo número de WhatsApp para el bot y los avisos transaccionales (ADR-016); en 1.7.3, ADR-004 y ADR-005 aceptados: base propia de Keycloak, sesión del POS de 12 h y sincronización autenticada por el dispositivo (§3.1), sin sincronización local entre dispositivos (§4.3), versión de esquema por operación y hora del dispositivo (§4.4); en 1.7.4, ADR-006, ADR-010 y ADR-012 aceptados: voz solo con reconocimiento en el dispositivo (§7.1, §7.3); job de garantías en Java sobre fechas guardadas e indexadas, garantías de solo lectura sin avisos ni alertas (§2.3, §2.4, §5.2, §5.3, §10); límite global de 8 PIN de vendedor fallidos en 24 h entre todas las cajas (§2.3, §2.4, §3.3); en 1.7.5, stock mínimo por producto y sucursal, aviso de stock bajo con un push por caída y resumen diario por correo, y sugerencias de mínimo, reposición y descarte calculadas en Java (§2.1, §2.3, §2.4, §3.2, §8, §9, §11, §14); en 1.7.6, diseño detallado de CU-25 del plan de Spec Kit: vistas publicadas del disponible y del producto, evaluación serializada por producto y sucursal, motivo de cierre del aviso, almacenes con su tipo, estado del producto con `ProductStatusChanged`, token de push con el permiso base `push_token:register` y registro de envíos en `notifications`, y transferencias en tránsito dentro de la sucursal en el disponible para el aviso (§2.3, §2.4, §3.2, §14); en 1.7.7, validación de datos en dos capas, cliente y servidor, con el contrato como fuente única de las reglas de forma (§1.1, §4.4, §8, §9, §11.2, RNF-29); en 1.7.8, comprobantes firmados en el backend con el certificado de TechStore y enviados a una OSE, con un modelo genérico hasta elegirla, y contingencia que la tablet no firma (§3.4, §4.5, §10, §12, ADR-007); en 1.7.9, ADR-011 aceptada con las reglas legales de remuneraciones como parámetros por validar con el contador antes del Sprint 7 (§6.4, §12); en 1.7.10, alta disponibilidad propia desde la salida a producción del Sprint 14: dos servidores de producción con PostgreSQL primario y réplica en caliente y respaldos a S3, en lugar de una base gestionada (§1, §3.1, §4.1, §11, §12, ADR-015); en 1.7.11, Dokploy sin funciones de pago, con el panel, staging y la observabilidad en el VPS de 16 GB, y producción en servidores aparte desde el Sprint 6 (§11, §12, ADR-015); en 1.7.12, equipo recordado, Mi cuenta y edición de perfiles por módulo (§3.1, §9); en 1.7.13, permisos del catálogo para Administrador y Comprador (§3.2); en 1.7.14, la variante como lo que se vende y se cuenta, tablas y eventos de `catalog` y `pricing`, y quién depende de quién (§2.1, §2.3, §2.4, §14); en 1.7.15, validación del token de la app con un OAuth2 Resource Server y una cadena de seguridad por API, con sus puertas de CI (§3.1, §3.4, ADR-004); en 1.7.16, permiso `lead_rule:edit` para los minutos de respuesta y aviso de adelanto sin verificar (§2.3, §2.4, §3.2, §13.3, §13.4, §13.9); en 1.7.17, tres repositorios (§11, §12, ADR-019); en 1.7.18, «Mis leads» con un cliente a la vez: responder toma el lead, envíos que se pueden deshacer, fotos, llamadas, permiso `separation:request`, recordatorio de recojo a las 10:00 y cobro que reconoce al cliente (§2.4, §3.2, §4.2, §13.1, §13.5, §13.6, §13.8, §13.9); en 1.7.19, orden único de dependencias sin ciclos entre módulos, controladores en cada módulo, capas con sus pruebas de arquitectura, patrones de diseño y `:core:domain` en la app (§2.1, §2.2, §2.3, §5.1, §6.3, §6.4, §8, §9, §11.1, §13.9, ADR-001); en 1.7.20, tablas de usuario, sucursal y su asignación para H1, y permisos base `self:view` y `session:close` (§2.4, §3.2); en 1.7.21, estilos propios con CDK y pnpm en la web, regla de versiones y archivos S3 en lugar de MinIO (§1, §2.4, §3.4, §9, §11.1, §12, §13.8, ADR-020 a 022); en 1.7.22, diseño detallado de CU-19 del plan de Spec Kit: permisos leídos de PostgreSQL en cada solicitud, sin caché, acceso delicado solo con código del celular, cliente de servicio de Keycloak, corte de sesiones, designaciones y registro encadenado con clave (§2.3, §2.4, §3.1, §3.2, ADR-004, ADR-014, ADR-015); en 1.7.23, Trivy y gitleaks en cada PR (§3.4); en 1.7.24, puertos del sistema y sello del final del registro de cambios (§2.2, §2.4); en 1.7.25, construcción del backend con Maven y uso de Lombok (§11.1, §12, ADR-023); en 1.7.26, el diagrama de despliegue antiguo sale de `docs/uml/` y queda en el historial de git (§1); en 1.7.27, porcentaje propio en el esquema de sueldo, `pay_scheme` y `commission_policy` editables solo por el Administrador y complemento a la RMV apagado (§2.4, §3.2, §6); en 1.7.28, otro producto y equipo en otra sucursal al cobrar una separación (§13.9); en 1.7.29, resolución de los conflictos de sincronización (§4.4, §13.9); en 1.7.30, `marketing_report:read` para el Gerente y el panel de marketing (§3.2, §13.6); en 1.7.31, `contact:edit` y `contact:delete`, y qué ve quien solo consulta contactos (§3.2, §13.10); en 1.7.32, fecha límite de una separación con traslado, con `transfer_id`, `TransferReceived` y `SeparationDeadlineChanged` (§2.3, §2.4, §13.9); en 1.7.33, `commission_goal:edit`, `commission:read` y `finance:view` por perfil, y la comisión pendiente de las ventas al crédito (§3.2, §6); en 1.7.34, los envíos a grupos en el panel y su inversión en `campaign_spend` (§13.6, §13.10); en 1.7.35, traslado cancelado de una separación, con `TransferCancelled` y `full_refund` (§2.3, §2.4, §13.9); en 1.7.36, cobro de una reparación en la caja, con `sales.pending_charge` y `pending_charge_id` (§2.1, §2.3, §2.4, §3.2); en 1.7.37, módulo `workforce`, dueño del colaborador (ADR-027; §2.1, §2.4, §12); en 1.7.38, consulta de la auditoría: sucursal, quién autorizó y hora de llegada en `audit_entry`, `audit:export` y la revisión diaria (§2.4, §3.2, §3.4); en 1.7.39, `margin:view` para ver costos y ganancia, y el gerente crea borradores de compra desde la app (§3.2, §6.4, §14.4); en 1.7.40, dirección, teléfono, horario y cierre de la sucursal, almacenes sin uso, `BranchClosingCheck` y el permiso `config:edit` (§2.1, §2.4, §3.2, §13.6); en 1.7.41, módulo `licensing`, paquete y disponibilidad de cada módulo y vista `v_permission` (§2.1, §2.4, §3.2); en 1.7.42, la dirección de un módulo no contratado en la web (§3.2, RF-LIC-03); en 1.7.43, el permiso se revisa antes de leer la solicitud (§3.2, §11.2); en 1.7.44, Messenger, Instagram y TikTok después de ERP 1.0 (integraciones, ADR-016); en 1.7.45, avisos de resultado con `ts-toaster` (§9, RNF-30); en 1.7.46, el gerente aprueba compras hasta su límite y el almacenero registra ajustes de stock (§3.2); en 1.7.47, el correo es opcional y no se recuerda el equipo para omitir el código (§3.1, §10, §14.3); en 1.7.48, registro y aprobación de equipos: `DeviceChanged`, sus cinco tablas y los permisos `device:*` (§2.3, §2.4, §3.1, §3.2); en 1.7.49, cambiar la contraseña y el celular desde Mi cuenta: tres tablas, `kept_session_id` y `self:edit` (§2.3, §2.4, §3.1, §3.2)) |
| Fecha | 30 de diciembre de 2026 |
| Requisitos | `01-especificacion-tecnica.md` |
| Diagramas | `uml/` (PlantUML) |

---

## 1. Vista general

```text
                   ┌──────────────────────── Sucursal ─────────────────────────┐
                   │  App Kotlin (POS / inventario / proyecciones)             │
                   │   Room (SQLite cifrada) · cola de sincronización · voz    │
                   │  Impresora térmica · lector de códigos · terminal tarjeta │
                   │  Router con failover fibra → 4G                           │
                   └───────────────┬───────────────────────────────────────────┘
                                   │ HTTPS (OIDC tokens, mTLS opcional)
 Navegador (Angular ERP) ──HTTPS──▶│
                                   ▼
             ┌──────────── Nube (Dokploy + Docker; ADR-015) ──────────────┐
             │ Traefik (TLS, balanceo, rate limit, WAF)                   │
             │   ├─ Keycloak (identidad, MFA)                             │
             │   ├─ ERP web (estáticos Angular)                           │
             │   └─ techstore-backend × 2 réplicas (Spring Boot + Modulith)│
             │        ├─ BFF web (sesión) · API móvil · API sincronización │
             │        ├─ Módulos de dominio (hexagonal)                   │
             │        └─ Jobs (garantías, outbox, OSE), bloqueo distrib.  │
             │ PostgreSQL + réplica · MongoDB · S3 B2 · Prometheus/Grafana│
             └───────────────┬────────────────────────────────────────────┘
                             ▼
                 OSE (SUNAT) · pasarela · correo/WhatsApp · Meta y TikTok (webhooks de leads) · LLM (bot de leads desde la fase 1, ADR-016)
```

Diagramas: contexto y componentes en `uml/02-componentes.puml`, despliegue en `uml/14-despliegue-nube.puml` (ADR-015). La tienda no tiene servidor: sin internet opera solo con la app.

### 1.1 Principios
1. **Un solo backend con reglas de negocio**; web y app son clientes. La app replica solo lo necesario para operar sin conexión, y el servidor siempre revalida. Los datos se validan en dos capas: el cliente valida para avisar al instante y el servidor revalida todo, sin confiar en el cliente (§11.2, RNF-29).
2. **Monolito modular** (Spring Modulith) con arquitectura hexagonal por módulo.
3. **Contratos primero**: OpenAPI para REST y AsyncAPI/esquemas JSON para eventos y sincronización; los clientes Angular y Kotlin se generan del contrato.
4. **Seguro por defecto**: autorización en el backend, mínimo privilegio, auditoría de todo lo sensible.
5. **Offline como requisito**, no como añadido: idempotencia y versionado de datos desde el Sprint 2.

---

## 2. Backend

### 2.1 Módulos (Spring Modulith)
```text
com.techstore
├── shared          Money, Ids (UUIDv7), errores, eventos base, utilidades de tiempo
├── identity        usuarios↔Keycloak, perfiles (módulos y acciones), permisos y límites, sucursales asignadas, dispositivos, PIN
├── licensing       paquetes contratados por la instalación; desde la Fase 3, licencia firmada (ADR-028)
├── audit           registro inmutable encadenado por hash
├── catalog         categorías, marcas, atributos, productos, variantes, fotos, garantías e importación
├── pricing         listas de precios, impuestos, tipo de cambio
├── inventory       almacenes, existencias, unidades serializadas, movimientos, kárdex, reservas, stock mínimo y avisos de stock bajo
├── purchasing      proveedores, cotizaciones, órdenes de compra, recepciones
├── customers       clientes y consentimientos
├── workforce       colaboradores; desde el Sprint 16, horarios, marcas, días de asistencia, permisos y horas extra (ADR-027)
├── sales           ventas, devoluciones, cotizaciones
├── pos             cajas, turnos, arqueos, autorizaciones de supervisor
├── invoicing       comprobantes, series y correlativos, bloques de contingencia, firma XML y adaptadores OSE
├── payments        medios de pago, conciliación
├── warranty        garantías (venta, proveedor, reparación), reclamos, RMA, motor de plazos
├── service         órdenes de servicio técnico
├── finance         CxC, CxP, caja, exportación contable
├── compensation    esquemas de sueldo (fijo, porcentaje, mixto), políticas de comisión, devengos y liquidaciones
├── reports         consultas de lectura y proyecciones básicas (incluidas las sugerencias de mínimo, reposición y descarte)
├── sync            protocolo de sincronización con dispositivos (pull de cambios, push de operaciones)
├── notifications   correo, WhatsApp, push (FCM): avisos transaccionales
├── marketing       campañas, leads, contactos y segmentos, conversaciones, bot de IA (calificar, derivar y solicitar separaciones), asignación, atribución, remarketing (stream H, §13)
└── channels        entrada común: webbff (sesión), mobileapi (token), webhooks (Meta, TikTok), (fase 3) storefrontapi, mcp; sin reglas de negocio
```
Fases 2–4 añaden `documents`, `ai`, `forecasting`, `ecommerce`.

**Reglas de dependencia** (verificadas con `ApplicationModules.verify()` en CI):
- Un módulo solo usa la API pública (`api` / `@NamedInterface`) de otro o reacciona a sus eventos.
- `channels` depende de los módulos; ningún módulo depende de `channels`.
- **Sin ciclos.** Escuchar un evento de otro módulo también es depender de él. Cada módulo solo depende de los que están antes en este orden, sea por llamada o por evento:

| Nivel | Módulos |
|---|---|
| 1 | `shared` |
| 2 | `identity` |
| 3 | `pricing`, `customers`, `payments`, `workforce`, `licensing` |
| 4 | `catalog`, `pos` |
| 5 | `inventory` |
| 6 | `purchasing`, `sales` |
| 7 | `invoicing` |
| 8 | `warranty` |
| 9 | `service` |
| 10 | `finance`, `marketing` |
| 11 | `compensation` |
| 12 | `reports` |
| 13 | `sync` |
| 14 | `audit`, `notifications` |
| 15 | `channels` |

- Para avisar a un módulo de más abajo se usa su API pública; para avisar a uno de más arriba, un evento. Si un módulo necesita un dato de uno de más arriba, declara una interfaz en su `api` y el de arriba la implementa (inversión de dependencias): `identity` declara `SupervisorAuthorizationCheck` y `pos` la implementa (CU-09).
- `identity` es dueño de la sucursal e `inventory`, de sus almacenes (RF-INV-01). Una sucursal nueva se guarda con sus almacenes en una sola transacción: el caso de uso es de `inventory` y crea la sucursal con `IdentityApi`. Para cerrarla, `identity` declara `BranchClosingCheck` y cada módulo dueño dice cuánto le falta terminar: `inventory` (unidades y traslados), `pos` (cajas abiertas), `sales` (separaciones) y `service` (reparaciones). Si alguno responde más de cero, no se cierra: `409` con la lista.
- `inventory` no escucha a `sales`, `purchasing` ni `service`: ellos llaman a `InventoryApi` en la misma transacción (recibir, reservar, vender, devolver, separar, liberar, consumir repuestos, cambiar el estado de la unidad). Así cada operación mueve el stock una sola vez (RN-01).
- `catalog` usa la API pública de `pricing` para guardar y mostrar precios; `pricing` guarda el id de la variante como dato opaco y no conoce `catalog`. `inventory`, `purchasing`, `sales`, `warranty` y `marketing` usan `CatalogApi` (qué se puede vender y a cuánto, garantía que vale, marcar un producto como usado); `catalog` no depende de ninguno de ellos (spec 004).
- `warranty` escucha `SaleConfirmed`, `SaleReturned`, `SaleVoided`, `GoodsReceived` y `UnitReplaced`; no llama a `sales` directamente ni conoce `service`. `service` llama a `WarrantyApi` para saber si la orden está cubierta (RF-SRV-03), abrir y cerrar el reclamo y crear la garantía de reparación; `warranty` guarda el id de la orden como dato opaco.
- Para cobrar una reparación (RF-SRV-07), `service` llama a `SalesApi.registerPendingCharge` cuando el técnico entrega el equipo a la caja, con las líneas de repuestos y mano de obra; `sales` guarda el id de la orden como dato opaco y no conoce `service`. Al cobrar, `sales` confirma la venta con ese cobro, sin vendedor en esas líneas (RN-20) y sin mover stock, porque los repuestos ya se consumieron en el taller. `service` escucha `SaleConfirmed`, pasa la orden a `ENTREGADO`, crea la garantía de reparación y publica `ServiceOrderClosed`. Un cobro pendiente admite una sola venta: el segundo intento responde `409`.
- `compensation` escucha `SaleConfirmed`, `SaleReturned`, `SaleVoided` y `ServiceOrderClosed`; `sales` solo guarda quién vendió y en qué proporción, sin saber nada de comisiones. Al cerrar el periodo, `compensation` registra la provisión con `FinanceApi`; `finance` no la escucha.
- `workforce` es dueño del colaborador (ADR-027) y solo depende de `shared` e `identity`. `sales` recibe el usuario de quien vendió y pide su colaborador a `WorkforceApi`; `compensation` consulta ahí al colaborador y, desde el Sprint 17, sus minutos y días. `workforce` no maneja dinero ni conoce sueldos. La ficha con datos y sueldo (CU-15) se guarda en una sola transacción: el caso de uso es de `compensation` y registra al colaborador con `WorkforceApi`.
- `marketing` escucha `SaleConfirmed`, `SaleReturned` y `SaleVoided` para la atribución y consulta `catalog`, `pricing` e `inventory` solo por su API pública (herramientas de solo lectura del bot). La única escritura del bot es `SalesApi.requestSeparation`. `sales` guarda el `lead_id` opcional en la venta y en la separación, sin saber nada de campañas; `marketing` escucha `SeparationConfirmed`, `SeparationExpired`, `SeparationCancelled` y `SeparationCompleted` para priorizar el lead.
- `inventory` detecta el stock bajo y publica `StockBelowMinimum` sin saber a quién avisar: `notifications` resuelve los destinatarios por permiso con la API pública de `identity` y arma el resumen diario con las APIs públicas de `inventory` (avisos abiertos) y `reports` (sugerencias nuevas). `reports` calcula las sugerencias, pero aplicarlas pasa por las APIs de `inventory` y `purchasing` (§14).
- `sales` es dueño de la separación (dinero, precio congelado y paso a venta); reserva la unidad con `InventoryApi` al pedirla y al confirmarla, y la libera al vencer o cancelar; `invoicing` emite el comprobante del adelanto y lo descuenta en el de la venta; `payments` registra el adelanto y su verificación.

### 2.2 Estructura interna de un módulo
```text
inventory/
├── api/                  InventoryApi (fachada pública), DTOs y eventos publicados
├── domain/               InventoryUnit, Stock, Movement, reglas (sin Spring)
├── application/          casos de uso: ReceiveUnits, ReserveUnit, TransferStock…
│   └── port/             in: interfaces de casos de uso · out: InventoryRepository, Clock
└── infrastructure/
    ├── persistence/      entidades JPA, repositorios, mapeadores
    ├── event/            listeners de eventos, que solo llaman a un puerto de entrada
    ├── scheduling/       jobs, que solo llaman a un puerto de entrada
    ├── startup/          lo que corre al arrancar, que solo llama a un puerto de entrada
    └── web/              controladores REST del módulo
```

**Quién puede depender de quién dentro del módulo:**

| Capa | Puede usar | No puede usar |
|---|---|---|
| `domain` | `shared` (sin Spring ni JPA) y su propio código | Spring, Jakarta, Hibernate, Jackson ni otra capa |
| `api` | `shared` | `domain`, `application`, `infrastructure` |
| `application` | `domain`, su `api`, sus puertos y la `api` de otros módulos | `infrastructure`, JPA, HTTP |
| `infrastructure` | Puertos, `domain` y `api` | `web`, `event`, `scheduling` y `startup` no usan `persistence`: entran por un puerto de entrada |

- **Spring en `application`:** solo `@Service`, `@Transactional`, `@PreAuthorize`, `ApplicationEventPublisher` y Jakarta Validation en los comandos. Es una concesión aceptada (ADR-001): envolverlos en puertos propios agrega código sin desacoplar nada útil.
- **Puertos del sistema:** lo que nadie pide, como guardar un evento en el registro, va en `application/port/in/system`, sin permiso porque no hay una persona detrás. Solo lo llaman `event`, `scheduling` y `startup`, nunca `web` (`AccessRulesArchTest`).
- **Controladores:** viven en `infrastructure/web` de su módulo, también los de `/mobile/**` y `/sync/**`. `channels` pone la sesión, las cadenas de seguridad y los webhooks, y solo llama a la `api` de los módulos: los puertos de entrada son internos.

### 2.3 Eventos de dominio principales
| Evento | Emisor | Consumidores |
|---|---|---|
| `GoodsReceived` | purchasing | warranty (garantía de proveedor), finance (CxP) |
| `SaleConfirmed` | sales | warranty, service (cierra la orden cobrada), invoicing, finance, reports, compensation, marketing (atribución) |
| `SaleReturned` / `SaleVoided` | sales | warranty (anular/ajustar), invoicing (nota de crédito), compensation (reversión), marketing (atribución) |
| `TransferReceived` / `TransferCancelled` | inventory | sales (fecha límite de la separación que esperaba esa unidad; si se canceló, además queda por decidir con el cliente, RN-36 y RN-38) |
| `UnitReplaced` | inventory | warranty (transfiere o reinicia la garantía, RF-WAR-07) |
| `ServiceOrderOpened/Closed` | service | compensation (comisión del técnico al cerrar), notifications, reports |
| `InvoiceRejected` | invoicing | notifications (avisa a la caja) |
| `PayPeriodClosed` | compensation | notifications, audit |
| `CommissionAccrued` | compensation | notifications (aviso al vendedor con el monto ganado en esa venta), reports |
| `SellerVerified` / `SellerVerificationFailed` | identity | audit (sin PIN, hash ni firma) |
| `SellerLocked` (alcance `DEVICE` o `GLOBAL`) | identity | audit, notifications (push a los supervisores de la sucursal; si es global, también a las cajas de sus sucursales) |
| `SellerUnlocked` | identity | audit |
| `CampaignChanged` | marketing | audit (antes, después y motivo), notifications (solo el cierre automático por fin de vigencia, al creador de la campaña) |
| `LeadCaptured` | marketing | reports, audit (sin el contenido de la conversación) |
| `LeadQualified` / `LeadAssigned` | marketing | notifications (push o correo al vendedor asignado), reports |
| `LeadSlaBreached` | marketing | notifications (aviso al supervisor), reports |
| `LeadConverted` / `LeadLost` | marketing | reports |
| `SeparationRequested` | sales | marketing (lead `CALIENTE`) |
| `SeparationPaymentOverdue` | sales | notifications (aviso al supervisor: venció el bloqueo y el comprobante del cliente sigue sin verificar, RN-36) |
| `SeparationConfirmed` | sales | invoicing (comprobante del adelanto), finance (anticipo de cliente), marketing (lead `SEPARADO` y `PRIORITARIO`), notifications |
| `SeparationExpired` / `SeparationCancelled` | sales | finance y invoicing (devolución o saldo a favor según la condición aceptada), marketing (lead vuelve a `EN_ATENCION`; segmento "separación vencida") |
| `SeparationDeadlineChanged` | sales | marketing (reprograma los recordatorios), notifications (avisa al cliente la fecha nueva, RN-38) |
| `SeparationCompleted` | sales | marketing (atribución), reports |
| `ContactClassified` | marketing | reports (recurrencia, intereses y valor del contacto) |
| `StockBelowMinimum` | inventory | notifications (push a quienes tengan `stock_alert:receive` en la sucursal; idempotente por `alertId`, RN-41) |
| `StockMinimumChanged` | inventory | audit (antes, después y si vino de una sugerencia), reports (actualiza la sugerencia de ese producto y sucursal) |
| `ProductStatusChanged` (con `variantIds`, las variantes que cambiaron) | catalog | inventory (al desactivar el producto o una variante cierra sus avisos de stock bajo abiertos; al reactivar los evalúa, §14.2) |
| `CatalogChanged` | catalog | audit (productos, marcas, categorías, atributos y garantías: antes, después y motivo) |
| `PricingChanged` | pricing | audit (precios, listas y tipo de cambio: antes, después y motivo; hasta 500 precios por evento) |
| `ProfileChanged` / `UserProfilesChanged` | identity | audit (antes, después y motivo), identity (pone o quita a la persona del grupo de Keycloak que pide el código), sync (envía la autorización nueva a los dispositivos) |
| `UserAccountChanged` | identity | audit (alta, datos, contraseña temporal, celular, desbloqueo, sesiones, baja, reactivación y lo que cada persona cambia en su cuenta; nunca la contraseña), identity (lleva el estado a Keycloak) |
| `DeviceChanged` | identity | audit (código generado o anulado, registro, aprobación, rechazo y retiro de un equipo; nunca el código, la clave ni las tres palabras) |

Se publican con **Spring Modulith Events** (registro persistente = outbox transaccional); se reintentan si un consumidor falla.

### 2.4 Persistencia
- PostgreSQL con migraciones Flyway; un esquema por módulo (`inventory.*`, `sales.*`…) para reforzar límites (ADR-009). Las tablas técnicas compartidas (outbox de Spring Modulith, bloqueos de jobs, historial de Flyway) van en el esquema `platform`, nunca en `public`.
- Sin claves foráneas entre esquemas: un módulo guarda el id del dato de otro y lo valida por su API pública o por eventos. Las lecturas entre módulos (`reports` incluido) usan solo vistas o funciones que el módulo dueño publica.
- Índices obligatorios: cada consulta nueva de lista, búsqueda, filtro u orden llega con su índice en la misma migración (ids de otros módulos, claves naturales únicas, `branch_id` con los filtros habituales, `row_version`, índices parciales por estado y `pg_trgm` para buscar productos). Las consultas críticas de RNF-01 se prueban con `EXPLAIN`.
- Procedimientos y funciones almacenadas (PL/pgSQL), vistas y vistas materializadas para lecturas pesadas y procesos masivos (kárdex valorizado, reportes y paneles, incluido el de garantías). Viven en el esquema del módulo dueño, se versionan con Flyway y se usan por un puerto de salida. Las reglas de negocio y las escrituras de los casos de uso siguen en el dominio Java.
- Claves UUIDv7; códigos legibles aparte (`OC-2027-000123`, `OS-2027-000045`).
- Bloqueo optimista (`@Version`) en agregados; `SELECT … FOR UPDATE` al reservar unidades serializadas; la reserva vence a los 15 min (parámetro, RF-INV-08).
- Columna `row_version` (bigint secuencial global) en tablas replicadas a dispositivos para sincronización incremental.

Modelo de datos principal (extracto; diagrama de clases en `uml/04-clases-dominio.puml`):

| Tabla | Campos clave |
|---|---|
| `catalog.category` / `catalog.attribute` / `catalog.brand` | categoría: parent_id? (dos niveles), name, hasta tres atributos en orden (`category_attribute`), default_tracking_mode; atributo: name y sus valores (`attribute_value`); marca: name, active (RF-CAT-01) |
| `catalog.product` | id, name, brand_id, category_id, tracking_mode (`NONE/SERIAL/IMEI/DUAL_IMEI`; fijo si ya se usó), tax_affectation (`GRAVADO/EXONERADO/INAFECTO`), status (`ACTIVO/INACTIVO`), used_at? (primer movimiento o documento), deleted_at?, version |
| `catalog.variant` | id, product_id, label, sku (único), barcode? (EAN-13, único), active, search_text. Es lo que se vende y se cuenta: los demás módulos guardan `variant_id`. Un producto sin variantes tiene una sola |
| `catalog.product_photo` / `catalog.product_import` / `catalog.change_log` | fotos (archivo en el almacenamiento S3, ADR-022, hasta 8 por producto), importaciones con sus filas revisadas (se borran a los 7 días) e historial de cambios (spec 004, `data-model.md`) |
| `catalog.warranty_policy` | id, scope (`PRODUCT/BRAND/CATEGORY`) + target_id (único), store_months, manufacturer_months, extend_on_repair, expiring_threshold_days; vale la del producto, luego la de la marca y al final la de la categoría |
| `pricing.price_list` | code (`PUBLICO/MAYORISTA/WEB`), currency (`PEN/USD`), tax_included, version, revision (sube en cada guardado de precios) |
| `pricing.price` | variant_id + list_code (PK), amount (> 0), revision; cada cambio queda en `pricing.price_change_set` y `pricing.price_change` |
| `pricing.exchange_rate` | day (PK, America/Lima), rate (soles por dólar, tres decimales), version (RN-12) |
| `inventory.warehouse` | id, branch_id, name, kind (`TIENDA/DEPOSITO/SERVICIO_TECNICO/MERMAS`; solo tienda y depósito cuentan para el aviso de stock bajo, RN-41), active, inactive_since?, version (RF-INV-01). Nombre único por sucursal sin distinguir mayúsculas ni tildes; toda sucursal tiene uno `TIENDA` activo; solo se desactiva sin existencias |
| `inventory.inventory_unit` | id, variant_id, serial, imei1, imei2, warehouse_id, status, unit_cost, received_at, row_version |
| `inventory.stock` | variant_id, warehouse_id, on_hand, reserved (reservas de carrito de 15 min), separated (unidades retenidas por separaciones confirmadas, CU-23), avg_cost, version |
| `inventory.stock_minimum` | variant_id + branch_id (PK), min_qty (≥ 0), replenish (bool; `false` al dejar de reponer), updated_by, updated_at, version (RF-INV-09) |
| `inventory.low_stock_alert` | id, variant_id, branch_id, available_at_open, min_at_open, opened_at, closed_at?, close_reason? (`ABOVE_MINIMUM/MINIMUM_ZERO/REPLENISHMENT_STOPPED/PRODUCT_INACTIVE`); índice único parcial (variant_id, branch_id) `WHERE closed_at IS NULL`: un solo aviso abierto por variante y sucursal (RN-41) |
| `inventory.movement` | id, type, variant_id, unit_id?, qty, cost, warehouse_id, source_doc, occurred_at, user_id, device_id |
| `sales.sale` | id, number, branch_id, customer_id, status, totals, currency, fx_rate, idempotency_key, device_id, offline (bool), lead_id? (referencia opaca que elige el vendedor; viaja en `SaleConfirmed`), separation_id?, pending_charge_id? (cobro de una reparación; viaja en `SaleConfirmed`) |
| `sales.pending_charge` | id, source (`SERVICE_ORDER`), source_id (opaco, único), branch_id, customer_id, contact_phone, lines (jsonb: descripción, tipo `PART/LABOR` e importe), total, status (`PENDIENTE/COBRADO`), handed_at, sale_id? (único), version, row_version (se copia a la caja para cobrar sin internet, RF-SRV-07) |
| `sales.separation` | id, code (`SEP-2027-000123`), branch_id, variant_id, unit_id?, customer_doc, customer_name, contact_phone, list_price (congelado), deposit_amount, deposit_policy_snapshot (jsonb: mínimo, vigencia, condición de devolución aceptada), status (`PENDIENTE_PAGO/EXPIRADA_SIN_PAGO/CONFIRMADA/COMPLETADA/VENCIDA/CANCELADA`), payment_hold_until, expires_at, transfer_id? (traslado pedido para esta separación), full_refund (bool: la tienda no pudo entregar la unidad; manda sobre la condición aceptada, RN-36), payment_method (`YAPE/PLIN/TRANSFERENCIA/PASARELA`), payment_evidence_uri?, payment_evidence_at?, payment_overdue_at?, verified_by?, verified_at?, deposit_invoice_id?, sale_id?, lead_id?, requested_by (`BOT/USER`), idempotency_key, version |
| `sales.sale_seller` | sale_id, employee_id, share_pct (la suma por venta es 100), verification_id, auth_method (`PIN/QR_PIN/BIOMETRIC`), verified_at, device_id, device_signature?, attribution_status (`VALIDA/EN_CONFLICTO`) |
| `identity.app_user` | id, keycloak_sub (único), username (único en minúsculas), display_name, email?, status (`ACTIVO/INACTIVO`), search_key, phone_connected_at?, last_login_at?, sessions_valid_from? (un ingreso anterior ya no vale), kept_session_id? (la sesión que sigue valiendo: la que hizo un cambio propio), code_off_at? (los ingresos anteriores ya no cuentan como hechos con código), delegation_notice, creation_key?, version (sin contraseña: la guarda Keycloak) |
| `identity.branch` | id, name (único), address, phone, opening_hours (jsonb: `weekdays`, `saturday` y `sunday`, cada uno con `opens` y `closes`, o vacío si no abre; al menos uno con horario), status (`ACTIVO/INACTIVO`), closed_at?, closed_reason?, version (RF-INV-01). Dirección, teléfono y horario quedan vacíos en las sucursales creadas antes de este cambio hasta que alguien los llene |
| `identity.app_module` | code (`inventory`, `sales`…), name, menu_group?, menu_order, package_code, available (si la instalación contrató su paquete; RF-LIC-01), limits (los que se fijan en él), retired_at? (catálogo declarado por el código, no editable). Los límites en vigor se leen de `identity.v_profile_limit`; los que se fijan en cada módulo contratado, de `identity.v_module_limit`, y el módulo del menú que abre cada permiso, de `identity.v_menu_opening`. Todo permiso se lee de la vista `identity.v_permission`, que solo trae lo vigente y contratado |
| `identity.permission` | code (`recurso:acción`), module_code, action (`VIEW/CREATE/EDIT/DELETE/VOID/APPROVE/EXPORT/PRINT/OWN`), label, position, sensitive (bool), administrator_only (bool), retired_at? (catálogo declarado por el código) |
| `identity.profile` | id, code? (solo en los doce iniciales), name, name_key (único), status (`ACTIVO/INACTIVO`), version |
| `identity.profile_permission` | profile_id, permission_code |
| `identity.profile_limit` | profile_id, limit_type (`DISCOUNT_PCT/VOID_AMOUNT/RETURN_AMOUNT/PO_APPROVAL_AMOUNT`), value |
| `identity.user_profile` | id, user_id, profile_id, branch_id? (vacío solo con Administrador: todas las sucursales), assigned_by?, assigned_at |
| `identity.profile_delegation` | user_id + branch_id + permission_code (PK), delegated_by, delegated_at (designación para administrar perfiles, RF-SEC-20) |
| `identity.temporary_password` | user_id (PK), issued_at, expires_at (24 h; la contraseña no se guarda) |
| `identity.device_code` | id, branch_id, use (`CAJA/DEPOSITO/CELULAR`), name, name_key (único por sucursal entre los códigos sin usar ni anular), assigned_user_id? (solo con `CELULAR`), code_hash (HMAC-SHA256 con una clave fuera de la base; el código no se guarda), created_by, created_at, expires_at (15 min), used_at?, cancelled_at?, cancelled_by? |
| `identity.device` | id (el de su código), branch_id, use, name, name_key (único por sucursal entre los que esperan o tienen acceso), assigned_user_id?, model, public_key (EC P-256), key_id (huella de la clave, única), status (`POR_APROBAR/ACTIVO/RECHAZADO/QUITADO`), created_by, code_created_at, registered_at, decided_by?, decided_at?, removed_by?, removed_at?, removal_reason?, last_seen_at? (nunca se borra; «Sin conexión» se calcula al leer) |
| `identity.device_request` | key_id + nonce (PK), received_at (número de un solo uso de cada solicitud firmada; se borra a los 11 min) |
| `identity.device_session` | session_id (PK), device_id, user_id, started_at (en qué equipo nació cada sesión de la app; se borra a las 24 h) |
| `identity.device_code_attempt` | source (PK; huella del equipo o `*` para todos), failures, window_started_at, blocked_until? (freno a los códigos incorrectos: 5 seguidos en un equipo o 3 000 entre todos en 15 min, con aviso al equipo técnico desde 500) |
| `identity.account_change` | event_id (PK, el de Keycloak: cada cambio se aplica una vez), user_id, kind (`PASSWORD/PHONE`), occurred_at, session_id?, result (`PASSWORD_CHANGED/PHONE_CONNECTED/PHONE_CHANGED/PHONE_DISCARDED`), credentials_to_remove (celulares que falta quitar en Keycloak), applied_at? (se borra a las 48 h de aplicado) |
| `identity.phone_change` | user_id (PK), session_id, granted_at, expires_at (permiso de 10 min y un solo uso para conectar un celular desde Mi cuenta) |
| `identity.code_check` | user_id (PK), checks (1..5), window_started_at (tope de códigos comprobados en Mi cuenta: 5 en 15 min, buenos o malos) |
| `identity.seller_credential` | user_id, pin_hash (Argon2id, formato PHC), badge_qr_id?, rotated_at, global_locked_at?, global_unlocked_at? (bloqueo en todas las cajas, ADR-012) |
| `identity.seller_lockout` | user_id + device_id (PK), failed_attempts (0..5), locked_at?, unlocked_at?, unlocked_by?, unlock_reason? (bloqueo por vendedor y caja; el global va en `seller_credential`) |
| `identity.seller_pin_failure` | id, user_id, device_id, failed_at, offline (bool) (fallos para el límite global de 24 h; índice (user_id, failed_at); se purgan a los 30 días y la auditoría guarda el registro permanente) |
| `identity.seller_verification` | id, user_id, branch_id, device_id, sale_draft_hash, method, verified_at, expires_at, used_by_sale_id?, offline (bool), device_signature? |
| `identity.seller_biometric_key` | user_id + device_id (PK), public_key (EC P-256), registered_at, revoked_at? (solo en el teléfono asignado al vendedor) |
| `warranty.warranty` | id, type (`SALE/SUPPLIER/REPAIR`), unit_id, sale_id?, policy_snapshot (jsonb), starts_on, ends_on, expiring_on (= ends_on − umbral de la política; ambas fechas las calcula el dominio Java), extension_days, status (materializado; índices parciales sobre `ends_on` y `expiring_on` para `VIGENTE` y `POR_VENCER`, ADR-010) |
| `warranty.claim` | id, warranty_id, service_order_id, opened_at, closed_at, resolution |
| `reports.stock_suggestion` | variant_id + branch_id (PK), avg_daily_units, suggested_min, current_min, available, pending_po_qty, kind (`AJUSTAR_MINIMO/REPONER/DEJAR_DE_REPONER`), suggested_qty, first_suggested_on, computed_at (la escribe el job de las 06:00; RF-INV-11, §14) |
| `invoicing.contingency_block` | id, device_id, series, from_number, to_number, next_number, status |
| `sync.inbound_operation` | idempotency_key (PK), device_id, type, payload_hash, status, result, received_at |
| `notifications.push_token` | device_id (PK), user_id, token, platform, registered_at, refreshed_at, revoked_at? (un token de FCM activo por dispositivo; se da de baja al cerrar sesión, §14.3) |
| `notifications.notification_delivery` | id, kind, dedup_key (único), user_id, branch_id, ref_id?, status (`PENDING/SENT/SKIPPED/FAILED`), skip_reason?, attempts, last_error?, created_at, sent_at? (idempotencia de push y correos y medición del tiempo de entrega, §14.3) |
| `audit.audit_entry` | seq (PK, sin saltos), event_id (único), at, received_at?, branch_id?, actor_id?, actor_name, authorized_by_id?, authorized_by_name?, channel, client?, action, entity_type, entity_id?, entity_label?, outcome (`DONE/DENIED`), detail (antes y después), reason?, key_id, prev_hash, hash (HMAC-SHA256 con la clave fuera de la base; un disparador impide cambiar o borrar). `received_at` (cuándo llegó lo hecho sin internet), `branch_id` y `authorized_by_*` los pide la consulta de RF-SEC-10 y todavía no están en la tabla creada: se agregan como columnas opcionales que entran en el hash solo de las entradas nuevas, con una versión de formato, para que las anteriores se sigan comprobando |
| `audit.audit_head` | seq, hash, seal? (una sola fila: la última entrada; el sello usa la misma clave, así se nota si borran el final y corrigen esta fila) |
| `workforce.employee` | id, user_id?, doc_type, doc_number, full_name, branch_id, position, full_time (bool), hired_on, terminated_on?, status |
| `compensation.pay_scheme` | id, employee_id, type (`FIJO/PORCENTAJE/MIXTO`), base_salary?, commission_rate?, commission_source? (`SALES/LABOR`), commission_policy_id?, valid_from, valid_to? |
| `compensation.commission_policy` | id, name, version, base (`NET_SALES/GROSS_MARGIN`), default_rate, rules (jsonb), cap?, accrual (`ON_CONFIRM/ON_PAYMENT`), valid_from, status |
| `compensation.commission_entry` | id, employee_id, period, source_type (`SALE/RETURN/VOID/SERVICE_ORDER/ADJUSTMENT`), source_id, base_amount, rate, share_pct, amount, policy_snapshot (jsonb), created_at (solo inserción) |
| `compensation.pay_period` | id, period (`2027-07`), frequency (`MENSUAL/QUINCENAL`), status (`ABIERTO/EN_REVISION/APROBADO/CERRADO`), approved_by?, closed_at? |
| `compensation.settlement_line` | pay_period_id, employee_id, scheme_type, fixed_amount, commission_amount, reversal_amount, rmv_top_up, adjustments, gross_total |
| `marketing.campaign` | id, code (único, incluye eliminadas; fijo desde la primera activación), name, objective, start_date, end_date, channels[], branch_ids[], product_ids[], category_ids[], budget (PEN)?, status (`BORRADOR/ACTIVA/PAUSADA/CERRADA`), status_reason?, was_activated, whatsapp_number_id?, whatsapp_message?, destination_url?, created_by, deleted_at?, version (MKT-01) |
| `marketing.whatsapp_number` | id, phone_e164 (único), display_name, active (números de la tienda a los que apuntan los enlaces de clic) |
| `marketing.campaign_spend` | campaign_id, channel, period, amount (Money, PEN), registered_by |
| `marketing.lead` | id, contact_key (E.164 o id del canal), phone?, display_name?, origin_channel, campaign_id?, attribution_signal (`AD_REFERRAL/FORM/CODE/UTM/ORGANIC`), status, score (`PRIORITARIO/CALIENTE/TIBIO/FRIO`)?, contact_id, separation_id?, qualification (jsonb), branch_id?, assigned_to?, first_human_reply_at?, sla_due_at?, customer_id?, sale_id?, lost_reason?, marketing_consent_at?, consent_revoked_at?, last_message_at, version |
| `marketing.lead_channel_identity` | lead_id, channel, external_id (PSID, IGSID, wa_id, id de TikTok) (único por canal) |
| `marketing.conversation_message` | id, lead_id, channel, direction (`IN/OUT`), author (`LEAD/BOT/USER`), user_id?, kind (`TEXT/IMAGE/CALL`), provider_message_id (único, idempotencia), client_message_id? (único, reintentos de la app), body, media_key? (objeto en el almacenamiento S3), tool_calls (jsonb)?, created_at (retención según RNF-27) |
| `marketing.assignment_rule` | id, branch_id, strategy (`ROTACION/CATEGORIA/CARGA`), params (jsonb), sla_minutes (por defecto 15, entre 5 y 60, RF-MKT-10), priority_sla_minutes (por defecto 5, entre 1 y `sla_minutes`, RF-MKT-20), business_hours (jsonb), active |
| `marketing.bot_config` | id, version, status (`BORRADOR/PUBLICADA`), tone, welcome_text, privacy_notice, faq (jsonb), allowed_topics[], handoff_threshold, monthly_budget, published_by, published_at |
| `marketing.contact` | id, phone? (E.164), email?, doc_number?, display_name?, customer_id?, recurrence (`NUEVO/RECURRENTE/CLIENTE/CLIENTE_FRECUENTE/INACTIVO`), stage, leads_count, purchases_12m, amount_12m, last_interaction_at, last_purchase_at?, remarketing_consent_at?, audience_transfer_consent_at?, consent_revoked_at?, classified_at, anonymized_at? |
| `marketing.contact_interest` | contact_id, kind (`CATEGORIA/MARCA/PRODUCTO`), ref_id, weight, source (`BOT/FORMULARIO/COMPRA`), last_seen_at |
| `marketing.segment` | id, name, type (`DINAMICO/LISTA`), rules (jsonb), status, version, created_by |
| `marketing.segment_member` | segment_id, contact_id, added_at (materializado a diario para los dinámicos) |
| `marketing.remarketing_send` | id, campaign_id, segment_id, channel (`WHATSAPP/META_AUDIENCE/TIKTOK_AUDIENCE`), template_or_audience_id, eligible, sent, excluded_no_consent, excluded_frequency, executed_by, executed_at, reason |
| `marketing.bot_usage` | period, provider, input_tokens, output_tokens, cost, template_messages, template_cost |

---

## 3. Capa de seguridad: autenticación y autorización

Diagramas: `uml/12-secuencia-autenticacion.puml`, `uml/02-componentes.puml`.

### 3.1 Autenticación
| Cliente | Mecanismo |
|---|---|
| Web Angular | **Patrón BFF**: el backend actúa como cliente OIDC confidencial (Spring Security `oauth2Login`). El navegador solo tiene una cookie de sesión `HttpOnly; Secure; SameSite=Strict`; los tokens nunca llegan a JavaScript. CSRF con token de doble envío. |
| App Kotlin | **Authorization Code + PKCE** con AppAuth contra Keycloak. Access token corto (5 min) y refresh token rotativo, cifrados con Android Keystore. El cliente del POS en Keycloak tiene sesión de 12 h, el largo del turno (el máximo por defecto del realm es de 10 h). |
| Sesión de turno POS | Tras un login completo, el cajero desbloquea con **PIN de 6 dígitos** durante máximo 12 h. El PIN se verifica en línea; en contingencia, contra un hash Argon2 entregado al dispositivo y cifrado. 5 intentos fallidos → bloqueo local. |
| Vendedor en cada venta | **Paso obligatorio antes de confirmar cada venta** (RF-SEC-13): cada vendedor al que se atribuye se identifica (lista de la sucursal o fotocheck QR) y teclea su PIN de vendedor; en su propio teléfono, biometría del sistema. No reutiliza la sesión del cajero: aunque sea la misma persona, vuelve a autenticarse. Detalle en §3.3. |
| Contraseña olvidada | El Administrador da una temporal desde Usuarios; a un Administrador sin otro que lo atienda lo recupera el equipo técnico con un comando del servidor. Si el correo está configurado, se suma un enlace de un solo uso de 30 min, con topes por cuenta, por origen y general (RF-SEC-22) |
| Cambiar la contraseña o el celular | La persona lo pide en Mi cuenta y lo escribe en la página de Keycloak: el ERP nunca recibe la contraseña. Cierra sus demás sesiones, web y app, en menos de 60 s aunque no vuelva a Mi cuenta: el servidor lee el cambio en Keycloak al volver, en todo ingreso y cada 20 s. Un celular conectado sin permiso se quita solo (specs/009 R17 a R23) |
| Ingreso desde un equipo nuevo | Aviso en las otras sesiones de la persona y en Mi cuenta; no lo puede quitar el equipo que lo originó. Si el correo está configurado, también por correo (RF-SEC-21) |
| Integraciones | Client Credentials con alcances mínimos (OSE webhook, futuros socios). |
| MFA | TOTP obligatorio para quien tenga un perfil con acciones sensibles (RF-SEC-02, RF-SEC-18; por grupo de Keycloak). El servidor lo comprueba en el token (`amr`) al entrar |
| Cuentas | `identity` crea, desactiva y desbloquea cuentas, y da contraseñas temporales, con un cliente de servicio de Keycloak de permisos mínimos (ADR-004, precisión 6). Cerrar sesiones, dar contraseña, quitar el celular o dar de baja invalida todo ingreso anterior en la siguiente solicitud, en la web y en la app; un cambio de la propia persona conserva solo la sesión que lo hizo |

**Registro de dispositivos:** cada POS se da de alta con un código de un solo uso, de 8 letras y números y 15 minutos, que genera quien tiene `device:create`. El dispositivo genera un par de claves en Android Keystore (no exportable), envía la pública al usar el código y queda por aprobar; la web y el equipo muestran las mismas tres palabras, que salen de su clave, para comprobar que es ese. Desde entonces firma cada solicitud (`contracts/device-signature.md`). Detalle en `specs/009-cu-08-equipos-mi-cuenta/research.md` R1 a R8. Se puede revocar al instante; un dispositivo revocado recibe `401` y borra sus datos locales. Opcional: Play Integrity API para detectar dispositivos alterados. La sincronización (`/sync/changes` y `/sync/operations`) se autentica con esta identidad del dispositivo, no con la sesión del usuario: una cola de hasta 72 h se sube aunque haya vencido el token del cajero, y el servidor revalida los permisos del autor de cada operación (ADR-004, ADR-005).

**Validación en el backend (ADR-004, precisión 5):** cada API tiene su propia cadena de Spring Security y una credencial no sirve en otra: `/api/**` usa la cookie de la web, `/mobile/**` el token de la app más la firma del dispositivo (salvo usar un código de registro y consultar cómo va, que van solo con la firma), `/sync/**` la firma del dispositivo y `/webhooks/**` la firma del proveedor; lo demás se niega. La API móvil es un **OAuth2 Resource Server**: valida el JWT en el propio backend con las claves públicas de Keycloak (firma, `iss`, `exp`, `nbf` y `aud` = `techstore-mobile-api`, que agrega el realm y exige un validador fijo en el código). Del token solo toma el usuario (`sub`); los permisos salen de `identity`, igual que en la web. Otras secciones y diagramas abrevian las rutas de la app sin `/mobile` (`POST /sales`).

**Base de Keycloak:** base de datos propia (`keycloak`) en la misma instancia de PostgreSQL, con su propio usuario y sin acceso a los esquemas del ERP; sus migraciones las hace Keycloak, no Flyway (ADR-004).

### 3.2 Autorización
Modelo **RBAC + atributos** (sucursal, monto, estado de conexión) con **perfiles configurables por el Administrador** (RF-SEC-03, RF-SEC-15..19, CU-19; ADR-014). Keycloak solo autentica (identidad, contraseña, MFA); qué módulos ve cada usuario y qué acciones puede hacer vive en el módulo `identity`.

**Catálogo en el código, asignación en datos.** Cada módulo del backend declara en su API pública su entrada de menú y sus permisos (`SalesPermissions.CREATE = "sale:create"`, con acción y si es sensible); al arrancar, `identity` sincroniza ese catálogo en `identity.app_module` y `identity.permission`. Cada módulo declara también su paquete: si la instalación no lo contrató, sus permisos no valen para nadie, tampoco para el Administrador, y nada lo nombra (RF-LIC-01 a 03, `ContractedPackages`, que implementa `licensing`). Desde la interfaz no se inventan permisos: el Administrador solo combina los que el código declara. Un permiso que el código deja de declarar se marca como retirado: deja de valer en todos los perfiles y queda en el historial, pero se conserva quién lo tenía por si vuelve. Al sincronizar también se quita lo que pasó a ser solo del Administrador (RN-28) y las acciones de un módulo que el perfil ya no puede ver (RN-24). Un módulo nuevo llega con sus permisos de fábrica a los perfiles iniciales, no a los que creó la tienda.

Acciones estándar por módulo: `view`, `create`, `edit`, `delete` (borrado lógico de maestros sin movimientos, RN-27), `void` (anular documentos), `approve`, `export`, `print`; más las propias del módulo (`discount:apply`, `cash:open`, `conflict:resolve`…). `view` es requisito del resto (RN-24).

Perfiles iniciales (plantillas del sistema; el Administrador los duplica y ajusta, no los elimina):

| Perfil | Permisos representativos |
|---|---|
| ADMIN | `user:*`, `profile:*` (incluido `profile:delegate`, exclusivo), `device:view`, `device:create` (generar y anular códigos), `device:approve` (aprobar o rechazar) y `device:revoke` (quitar), `config:*`, `product:*`, `price:edit`, `product_cost:view`, `warranty_policy:edit`, `employee:*`, `pay_scheme:*`, `commission_policy:*`, `commission_goal:edit`, `commission:read` (sin operar ventas) |
| GERENTE | `report:read`, `margin:view` (costos y ganancia), `forecast:read`, `po:create` (solo borradores desde la reposición; pedir sigue en Compras), `po:approve≤límite` (monto por validar con gerencia; nunca una compra propia, RN-26), `marketing_report:read` (solo mira el panel), `stock_minimum:view`, `stock_alert:view`, `discount:approve≤30%`, `adjustment:approve`, `payroll:approve`, `sale_seller:change`, `commission:read`, `commission_goal:edit` (las metas de todas las sucursales), `finance:view` (solo mira) |
| SUPERVISOR | `cash:open/close`, `sale:void`, `discount:approve≤15%`, `conflict:resolve`, `seller_lockout:unlock`, `lead:view` y `lead:assign` en su sucursal, `separation:refund`, `campaign:view`, `stock_alert:view`, `stock_alert:receive` |
| CAJERO | `sale:create`, `discount:apply≤5%`, `warranty:read`, `customer:create`, `separation:view`, `separation:confirm_payment`, `separation:complete`, `service:view` (ver cómo van las reparaciones de su sucursal; cobrarlas usa `sale:create`) |
| VENDEDOR | `sale:attribute` (puede recibir la atribución de una venta tras autenticarse), `commission:read:self`, `lead:view:self`, `lead:attend`, `separation:view`, `separation:request` (solo para un lead que atiende) |
| ALMACENERO | `receipt:create`, `transfer:*`, `count:*`, `adjustment:create` (dañado, perdido o encontrado; lo aprueba el gerente), `unit:read`, `stock_minimum:view`, `stock_alert:view`, `stock_alert:receive` |
| TECNICO | `service:*`, `warranty:claim`, `rma:create` |
| COMPRADOR | `product:view`, `product:create`, `product:edit`, `product:export`, `supplier:*`, `po:create`, `po:approve≤límite`, `stock_minimum:view`, `stock_minimum:edit` (fijar el mínimo, aplicar la sugerencia, dejar de reponer), `stock_alert:view`, `stock_alert:receive` |
| CONTADOR | `finance:*`, `export:accounting`, `report:read`, `margin:view`, `payroll:read`, `payroll:export` |
| AUDITOR | `audit:read`, `audit:export` (sensible), `report:read` |
| MARKETING | `campaign:*`, `lead:view`, `lead:assign`, `lead_rule:edit`, `lead:export` (sensible), `bot_config:edit` (sensible), `marketing_report:read`, `contact:view`, `contact:edit`, `contact:delete` (sensible), `segment:*`, `remarketing:send` (sensible), `audience:sync` (sensible) |
| RRHH | `employee:*`, `pay_scheme:view`, `commission_policy:view`, `commission:read`, `payroll:prepare`, `payroll:export` |
| Cualquier colaborador con usuario | `self:view` (su nombre, sus perfiles y sus sucursales), `self:edit` (cambiar su contraseña y su celular; apagar el código solo si sus accesos no lo obligan), `session:close` (cerrar su sesión), `commission:read:self` (solo su propia comisión ganada y su detalle por venta), `push_token:register` (registrar y dar de baja el token de push de su propio dispositivo, §14.3) |
| Un dispositivo, sin una persona | `device:enroll` (usar un código y ver cómo va su registro). Lo tiene quien firmó con su clave; no se ofrece en los perfiles y ninguna persona lo recibe |
| SUPERVISOR (adicional) | `commission:read:branch` (comisión ganada de cada vendedor de su sucursal), `commission_goal:edit` en su sucursal; no ve sueldos ni el costo de personal |

Facultades del catálogo (RF-CAT-12): el Administrador agrega `price:edit`, `product_cost:view`, `warranty_policy:edit` y `product:delete` al perfil Comprador cuando lo decide (CU-19). El costo y el stock de la ficha se leen de `inventory`; la web los junta, así `catalog` no depende de ese módulo.

Implementación:
- **Perfiles, permisos y límites** viven en `identity` (editables sin desplegar, versionados y auditados). En cada solicitud se resuelven en un `AuthorizationContext` (usuario, permisos y límites por sucursal) que se lee de PostgreSQL y vive solo en ella, sin caché: todo cambio rige en la solicitud siguiente (RF-SEC-17). Si armarlo pasa de 20 ms en el 95 % de las solicitudes, se vuelve a evaluar una caché (ADR-014, specs/007 R2).
- **Acceso delicado solo con código del celular:** si la persona no entró con código, el contexto se arma sin sus permisos sensibles. Los recibe cuando vuelve a entrar con él (specs/007 R3 y R10).
- Keycloak conserva el usuario y la política de MFA: si un usuario recibe un permiso sensible, `identity` lo agrega al grupo `codigo-celular` de Keycloak, que exige TOTP (RF-SEC-18).
- Verificación en la **capa de aplicación**, no solo en controladores: `@PreAuthorize("hasPermission(#branchId, 'Branch', 'sale:create')")` con un `PermissionEvaluator` propio, y reglas de límite dentro del caso de uso (`DiscountPolicy.check(ctx, discount)`). Una prueba de arquitectura (ArchUnit) falla si un puerto de entrada no declara su permiso (RNF-22).
- **El permiso, antes de leer la solicitud.** Sin permiso, o con el módulo sin contratar, la respuesta es siempre el mismo `403` y el intento queda registrado, aunque el cuerpo, la versión (`If-Match`) o el identificador estén mal (specs/007 FR-037, specs/008 FR-003 y FR-009).
  - Cada operación del controlador indica con `@Calls` el primer puerto de entrada que llama, nunca el permiso. `channels` lee el `@PreAuthorize` de ese puerto y lo decide antes que nada (`PermissionFirst`); el puerto lo vuelve a decidir.
  - Todavía no se conoce la sucursal: si el permiso es de una, primero se pide tenerlo en alguna y el puerto decide en cuál. Quien lo tiene en otra sucursal y envía datos inválidos recibe el `422`.
  - El servidor no arranca si a una operación le falta `@Calls`, y una prueba de arquitectura falla si nombra un puerto que no es el primero que llama.
- **Sucursales y almacenes** (RF-INV-01): `config:view` para consultarlos y `config:edit` para agregar, cambiar, cerrar o abrir otra vez. Los dos son sensibles (specs/007 FR-024) y de inicio solo los tiene el Administrador. Una sucursal `INACTIVO` no entra en el `AuthorizationContext` para operar, aunque la asignación se conserva por si se abre otra vez; sus documentos se siguen consultando con acceso a todas las sucursales.
- Filtrado por sucursal automático en repositorios de lectura (criterio por `branch_id` desde el contexto).
- Los clientes piden su autorización efectiva (módulos visibles, acciones por módulo y límites) con `getMyAuthorization` (`contracts/`, Sprint 3). La web arma el menú y las rutas con ella (guarda de ruta `permissionGuard`, directiva `*hasPermission` y componentes de `ui` que reciben el permiso). La dirección de un módulo no contratado lleva a Inicio, como una que no existe (`moduleGuard` con `availableModules`); «Sin acceso» queda para los contratados que el perfil no permite (RF-LIC-03). La app la guarda en Room y la actualiza en cada sincronización.
- La interfaz oculta lo no permitido, pero **el servidor revalida todo**, incluidas las operaciones sincronizadas desde contingencia (si el permiso se revocó entretanto, la operación va a revisión).
- Salvaguardas en el caso de uso, no en la pantalla: al menos un administrador activo, nadie se quita a sí mismo Administración, perfiles del sistema no se eliminan, bloqueo optimista por `version` del perfil (RN-25, CU-19 6b). Los cambios de acceso se aplican de uno en uno y vuelven a leer lo que puede hacer quien los pide, para que dos Administradores no se quiten el perfil a la vez.
- **Designación de administradores de perfiles** (RF-SEC-20): permisos `profile:view`, `profile:create`, `profile:edit`, `profile:deactivate` y `profile:assign`, delegables por sucursal; `profile:delegate` (designar quién administra perfiles) es sensible, solo del perfil Administrador y no se puede incluir en otro perfil. Cada caso de uso de perfiles aplica `NoEscalationPolicy.check(ctx, cambio)` (RN-28): permisos otorgados ⊆ permisos efectivos del actor en esa sucursal, límites ≤ los suyos, sucursales ⊆ las suyas, actor ≠ usuario afectado. La auditoría guarda quién designó y quién hizo cada cambio; retirar la designación publica `UserProfilesChanged`.

### 3.3 Autenticación del vendedor en cada venta
Diagrama: `uml/05-secuencia-venta-pos.puml`.

**Por qué:** la comisión depende de quién vendió. Si la venta se atribuyera al usuario que tiene abierta la caja, en una caja compartida cualquiera podría quedarse con la venta de otro. Por eso cada venta lleva la prueba de que su vendedor estuvo presente y la aceptó.

**En línea:**
1. Al pulsar Cobrar, la app calcula `sale_draft_hash` (ítems, cantidades, precios, total) y muestra "¿Quién vendió?".
2. El vendedor elige su nombre o escanea su fotocheck y teclea su PIN. La app envía `POST /seller-verifications { userId, method, pin, saleDraftHash }` (la caja se identifica por su firma de dispositivo). Antes de comparar el PIN, el servidor comprueba que el vendedor esté activo, asignado a la sucursal y con `sale:attribute`. El PIN viaja dentro del TLS con pinning y se compara con el hash Argon2id; nunca se registra.
3. El servidor responde un `verificationId` de **un solo uso**, ligado a ese vendedor, ese dispositivo y ese `sale_draft_hash`, que caduca a los 5 minutos.
4. `POST /sales` exige un `verificationId` vigente por cada vendedor de `sellers[]`. Si falta uno, si caducó, si ya se usó o si el carrito cambió (hash distinto), responde `422 SELLER_VERIFICATION_REQUIRED` y la app repite el paso.

**En contingencia:**
- El dispositivo tiene, cifrados en SQLCipher, los hashes Argon2id de los PIN de vendedor de su sucursal (se rotan al sincronizar; un vendedor cesado se elimina en el siguiente pull).
- La app verifica el PIN localmente y crea una constancia `{ attestationId, userId, method, verifiedAt, saleDraftHash, deviceId }` firmada con la clave del dispositivo (ECDSA P-256); viaja dentro de `SALE_CREATED` como `sellerAttestations[]`.
- Al sincronizar, el servidor valida la firma, que el vendedor estuviera activo, asignado a la sucursal y con `sale:attribute` en `verifiedAt` y que la constancia no se haya usado antes. Si algo falla, la venta se aplica (el cliente ya pagó), pero la atribución va a la bandeja de conflictos y no genera comisión hasta que gerencia la resuelva.

**Controles:**
- 5 PIN fallidos seguidos bloquean a ese vendedor en esa caja (`identity.seller_lockout`; en otra caja puede seguir vendiendo). El desbloqueo lo hace un supervisor con `seller_lockout:unlock` y autorización CU-09, o el propio vendedor con un login completo.
- **Límite global (ADR-012):** 8 PIN fallidos en 24 h sumando todas las cajas (`identity.seller_pin_failure`) bloquean al vendedor en todas (`seller_credential.global_locked_at`). Un acierto reinicia el contador de la caja, pero no borra esos fallos. Solo lo levanta el propio vendedor con un login completo, y desde ahí cuentan solo los fallos nuevos; un supervisor no puede levantarlo. Las cajas lo reciben en el pull de `branch_sellers` (`globallyLocked`) y por push; una caja sin conexión lo aplica al reconectar, y una venta que atribuyó al vendedor después de la hora del bloqueo va a la bandeja de conflictos.
- Cada fallo publica `SellerVerificationFailed`; cada bloqueo, `SellerLocked` con su alcance (`DEVICE` o `GLOBAL`; aviso push a los supervisores); el desbloqueo, `SellerUnlocked`. Sin conexión, la caja lleva su propio contador y sube cada intento con `SELLER_PIN_ATTEMPT`, que también cuenta para el límite global con la hora del intento.
- El teclado del PIN es numérico, aleatorio opcional y sin eco; el PIN no se acepta por voz.
- Cada autenticación queda en la auditoría con quién, método, hora, dispositivo y venta.
- Cambiar la atribución de una venta confirmada requiere `sale_seller:change` (gerencia), motivo y aviso a los vendedores afectados; mueve la comisión con entradas negativas y positivas en el periodo actual.

### 3.4 Protección de datos y plataforma
- TLS en todo; HSTS; cabeceras de seguridad y rate limiting por IP y por usuario con middlewares de Traefik (ADR-015). WAF gratuito con el plugin Coraza de Traefik y el OWASP Core Rule Set en todos los routers públicos: solo detección en staging desde el Sprint 2 y bloqueo en producción después de la prueba de rendimiento y falsos positivos (ADR-018).
- Cifrado en reposo: disco del servidor, base local de la app con SQLCipher, backups cifrados.
- Datos personales mínimos; consentimiento registrado (Ley 29733); enmascarado de DNI/teléfono en reportes para perfiles que no lo necesitan.
- Sueldos y comisiones: columnas de montos cifradas a nivel de aplicación, acceso solo con permisos de `payroll:*` y auditoría de cada lectura de la liquidación.
- Secretos en variables de entorno cifradas (sops/age) o Vault; rotación de credenciales de OSE y pasarela. El certificado digital que firma los comprobantes vive solo aquí, nunca en tablets, imágenes ni registros, con una alerta 30 días antes de su vencimiento (ADR-007).
- Auditoría encadenada por hash (cada registro incluye el hash del anterior), exportada diariamente a almacenamiento inmutable (bucket S3 con bloqueo de objetos, ADR-022). Cada noche una tarea recorre la cadena y guarda cuándo terminó; si un hash no coincide o falta un `seq`, avisa y la pantalla de Auditoría muestra el registro afectado junto a lo que dice la copia exportada (RNF-10).
- Consulta de la auditoría (RF-SEC-10): solo lectura con `audit:read` y las sucursales del perfil. `compensation` publica los cambios de sueldo sin el monto, así que ni la consulta ni la descarga lo contienen. Descargar pide `audit:export` y deja su propia entrada.
- Puertas de CI de las cadenas de seguridad (ADR-004, precisión 5): el backend rechaza todo token cuyo `aud` no sea `techstore-mobile-api`, la última cadena niega lo que no tiene una propia y una prueba recorre todas las rutas y falla si alguna queda fuera de los prefijos de §3.1.
- Pruebas: OWASP ZAP en CI contra staging, dependencias e imagen con Trivy y secretos con gitleaks en cada PR, revisión de seguridad por cada entrega.

---

## 4. Plan de resiliencia ante desconexión de internet

### 4.1 Niveles de defensa
| Nivel | Medida | Cubre |
|---|---|---|
| 1. Evitar | Router con doble WAN (fibra + 4G/5G) y failover automático en cada sucursal; UPS para router, impresora y carga de dispositivos. | La mayoría de cortes (minutos/horas). |
| 2. Tolerar | App Kotlin **offline-first**: lee siempre de la base local y sincroniza en segundo plano. | Cortes totales hasta 72 h. |
| 3. Cumplir | Comprobantes de contingencia con numeración reservada y envío diferido a la OSE. | Obligación tributaria durante el corte (validar plazos y formato vigentes con el contador). |
| 4. Recuperar | Sincronización idempotente, bandeja de conflictos, conciliación de caja. | Consistencia posterior. |
| 5. Servidor central caído | Igual que nivel 2 para todas las sucursales. En la nube: 2 réplicas del backend tras Traefik con rollback por health check y, desde la salida a producción del Sprint 14, un segundo servidor con la réplica en caliente de PostgreSQL, que se promueve por runbook si cae el primario (ADR-015). Se mantienen PITR y el runbook de restauración (RTO 4 h). | Falla de una réplica, de un nodo o del proveedor. |

### 4.2 Qué funciona sin conexión
| Función | Sin conexión | Condición |
|---|---|---|
| Buscar productos, precios, stock local | ✅ | Datos sincronizados ≤ 72 h |
| Vender no serializados | ✅ | Stock local puede quedar negativo y se reporta |
| Vender serializados | ✅ | Unidad en la sucursal y `DISPONIBLE` en la caché |
| Comprobante electrónico | ✅ contingencia | Bloque de numeración disponible |
| Pago en efectivo / tarjeta con terminal autónomo | ✅ | — |
| Billeteras QR / transferencias | ⚠️ | "Pendiente de verificación"; el supervisor concilia luego |
| Descuentos | ✅ hasta el límite del perfil | Autorización de supervisor con PIN/QR local |
| Anulaciones, cambios de precio, alta de usuarios | ❌ | Requieren servidor |
| Consultar garantías | ✅ | Garantías de unidades vendidas en la sucursal (caché) |
| Conteos y recepciones | ✅ | Se validan al sincronizar |
| Comandos de voz | ✅ | Reconocimiento en el dispositivo (Android 13+) |
| Autenticación del vendedor | ✅ | PIN verificado contra el hash local; constancia firmada por el dispositivo que viaja en `SALE_CREATED` y el servidor revalida |
| Comisión ganada del vendedor | ⚠️ | Muestra la última cifra confirmada por el servidor con su hora, y aparte la comisión estimada de las ventas locales como "pendiente" |
| "Mis leads" | ⚠️ solo lectura | Lo último que llegó, en Room. No se responde: un mensaje en cola podría salir cuando el lead ya es de otro vendedor. El texto escrito se conserva |
| Asistente IA, reportes consolidados | ❌ | — |

### 4.3 Por qué el riesgo de doble venta es bajo
Una unidad serializada es un objeto físico en una sucursal. Sin conexión solo puede venderla quien la tiene en la mano en esa tienda. El riesgo real es: (a) el mismo IMEI escaneado dos veces por error en dos dispositivos de la misma tienda; (b) la unidad reservada en línea por otro canal (fase 3). Mitigaciones: en (a), la segunda venta se aplica con advertencia y va a la bandeja de conflictos, porque una venta cobrada no se rechaza; no hay sincronización local entre los dispositivos de la sucursal (descartada el 2026-12-05, ADR-005, en línea con ADR-015). En (b), el e-commerce solo reserva stock de sucursales en línea en los últimos 5 min.

### 4.4 Protocolo de sincronización
Diagrama: `uml/06-secuencia-sincronizacion-offline.puml`.

**Descarga (pull):** `GET /sync/changes?since={row_version}&scope=branch:{id}` devuelve cambios de catálogo, precios, unidades, clientes y garantías de la sucursal, paginados. El dispositivo guarda el último `row_version`. Cada 15 min con conexión y al recibir un push FCM de "cambios importantes" (precios).

**Subida (push):** `POST /sync/operations` con un lote firmado por el dispositivo:
```json
{
  "deviceId": "dev_01J…",
  "batchSignature": "base64…",
  "sentAt": "2027-06-10T18:05:00-05:00",
  "operations": [
    { "idempotencyKey": "0193…", "type": "SALE_CREATED", "schemaVersion": 1, "occurredAt": "2027-06-10T15:42:10-05:00",
      "offline": true, "baseRowVersion": 884512, "payload": { "…": "…" } }
  ]
}
```
Por cada operación el servidor: verifica firma y dispositivo → busca `idempotencyKey` (si existe, devuelve el resultado anterior) → revalida permisos → valida la carga con las mismas reglas que una solicitud en línea (§11.2) → aplica el caso de uso normal → responde `APPLIED`, `APPLIED_WITH_WARNINGS` (p. ej. stock negativo) o `CONFLICT` (a la bandeja). Una carga que no pasa la validación queda en `CONFLICT` con sus errores por campo; no se pierde. Las operaciones se procesan en orden por dispositivo.

**Autenticación, versión y hora (ADR-005):** la sincronización se autentica con el dispositivo, no con la sesión del usuario (§3.1). Cada operación lleva `schemaVersion`: el servidor acepta la versión vigente y la anterior de cada tipo; una versión que ya no acepta va a la bandeja de conflictos sin perderse y la app avisa que debe actualizarse, y las migraciones de Room conservan `pending_operation`. El servidor compara `sentAt` con su hora, guarda el desfase con el lote y avisa en la app y al supervisor si supera el umbral (parámetro, 5 min por defecto); `occurredAt` se guarda tal como llegó, junto a la hora de recepción.

**En la app:** Room guarda `pending_operation` (estado `PENDING/SENDING/APPLIED/CONFLICT`); WorkManager ejecuta la sincronización con reintentos exponenciales y restricción "red disponible". La venta se confirma localmente al cliente; el estado de sincronización se muestra en la barra superior ("3 operaciones pendientes").

**Resolución (CU-12):** la bandeja está en la caja y pide `conflict:resolve`. El PIN de quien resuelve vale hasta que se vuelve a vender en esa caja; cada resolución queda auditada con su nombre. Además rige el permiso propio de lo que se haga: `sale:void` para anular la venta repetida y `separation:refund` para devolver un adelanto; el conteo crea un ajuste que se aprueba en inventario (RF-INV-07). La atribución de un vendedor se ve en la bandeja, pero la resuelve gerencia (§3.3).

### 4.5 Numeración de contingencia
- El servidor asigna a cada dispositivo bloques de, p. ej., 200 números de una serie de contingencia exclusiva (`RF-OFF-04`, `RN-08`).
- Cuando quedan < 25 % de números, el dispositivo pide un bloque nuevo mientras tenga conexión.
- La tablet no firma: emite el comprobante de contingencia con la numeración de su bloque e imprime la representación que valide el contador. Al reconectar, `invoicing` lo firma con el certificado de TechStore y lo envía a la OSE dentro del plazo legal (ADR-007). El formato y los plazos los valida el contador con la norma vigente.

### 4.6 Pruebas de resiliencia
- Prueba de corte simulado (modo avión) de 4 h en el piloto (H3) y de 72 h en staging con datos sintéticos.
- Pruebas automatizadas: sincronización con duplicados, desorden, reintentos, revocación de permiso a mitad del corte, bloque agotado.
- Runbook para el personal: qué hacer si no hay internet, si no hay luz, si la impresora falla.

---

## 5. Motor de garantías

Diagramas: `uml/08-estado-garantia.puml`, `uml/04-clases-dominio.puml`.

### 5.1 Tipos
| Tipo | Origen | Inicio | Duración |
|---|---|---|---|
| `SALE` | `SaleConfirmed` | Fecha de entrega | `store_months` de la política (snapshot) |
| `SUPPLIER` | `GoodsReceived` | Fecha de recepción o de factura del proveedor | Condiciones del proveedor/fabricante |
| `REPAIR` | `service` al cerrar la orden pagada (`WarrantyApi`) | Fecha de entrega de la reparación | Días configurados (p. ej. 90) |

### 5.2 Cálculo
```text
ends_on        = starts_on + months(policy.store_months) + extension_days
expiring_on    = ends_on − policy.expiring_threshold_days
days_remaining = ends_on − today (America/Lima)
status         = ANULADA     si la venta fue devuelta
               | EN_RECLAMO  si hay un reclamo abierto
               | VENCIDA     si days_remaining < 0
               | POR_VENCER  si days_remaining ≤ policy.expiring_threshold_days
               | VIGENTE
```
- `extension_days` se suma al cerrar un reclamo si `extend_on_repair = true` (días entre apertura y cierre).
- Al reemplazar la unidad, la garantía se transfiere a la nueva unidad con la fecha de fin restante (o se reinicia, según política).
- **Una sola regla, en Java (ADR-010).** El dominio calcula y guarda `ends_on` y `expiring_on` al crear la garantía, al extenderla, al transferirla y al cerrar un reclamo. La consulta puntual (POS, web) calcula el estado al leer con esa función; la app sin conexión aplica la misma regla en Kotlin sobre las fechas de su caché, y las dos pasan los mismos casos de prueba compartidos.
- **Job diario 02:00 (America/Lima), en Java** con bloqueo entre réplicas (ShedLock, tabla en `platform`). Pasa la fecha de hoy a dos `UPDATE` por conjunto en PostgreSQL que solo comparan fechas guardadas: `VIGENTE`/`POR_VENCER` → `VENCIDA` si `ends_on < hoy`, y `VIGENTE` → `POR_VENCER` si `expiring_on ≤ hoy`, cada uno con su índice parcial. `RETURNING` solo da los conteos para las métricas del job; no publica eventos ni alertas (§5.3). Al terminar, refresca con `REFRESH … CONCURRENTLY` la vista materializada del panel.
- Si un día el job no corre, la corrida siguiente se pone al día (compara con `<` y `≤`); correrlo dos veces el mismo día no cambia nada.
- Los eventos que cambian el estado al momento (reclamo abierto o cerrado, devolución, reemplazo) actualizan el estado y las fechas en la misma transacción.

### 5.3 Consulta, listados y panel (solo lectura)
- **Sin avisos ni alertas** (decidido el 2026-12-05, ADR-010): el sistema no envía avisos al cliente (vencimiento u ofertas de extensión) ni alertas internas. El cliente consulta su garantía en la tienda (CU-05) y, más adelante, en la web (RF-WAR-12).
- Garantías de **proveedor** por vencer (RF-WAR-08): listado de solo lectura con filtros por estado, proveedor, sucursal y situación de la unidad (en stock, en servicio o con reclamo), para tramitar el RMA a tiempo.
- Panel: por vencer, en reclamo, tiempo medio de resolución, tasa de fallas por marca/modelo/proveedor. Los conteos por estado salen de la vista materializada que refresca el job.

---

## 6. Motor de remuneraciones (sueldo fijo, por porcentaje o mixto)

Diagramas: `uml/04-clases-dominio.puml` (paquete Remuneraciones) y `uml/13-actividad-liquidacion.puml`. Requisitos: RF-REM-*, RN-13..19.

### 6.1 Esquemas
| Tipo | Componente fijo | Componente variable | Validación al guardar |
|---|---|---|---|
| `FIJO` | `base_salary` | — | `base_salary > 0`, sin política |
| `PORCENTAJE` | — | `commission_rate` sobre `commission_source` | `commission_rate > 0` y `commission_source` obligatorios; política opcional |
| `MIXTO` | `base_salary` | `commission_rate` sobre `commission_source` | base y porcentaje obligatorios; política opcional |

El esquema tiene vigencia (`valid_from`, `valid_to`). Para cada fecha hay un solo esquema vigente por colaborador; el cambio cierra el anterior el día previo. No se aceptan fechas dentro de un periodo cerrado. Guardar los mismos valores vigentes no crea otro esquema.

Cambiar `base_salary` o `commission_rate` exige `pay_scheme:edit`, que por defecto solo tiene el Administrador (RNF-20).

### 6.2 Políticas de comisión
Las políticas son datos, no código: el negocio las crea y versiona en el ERP. Ejemplo de `rules`:
```json
{
  "base": "NET_SALES",
  "defaultRate": 0.02,
  "byCategory": { "Accesorios": 0.05, "Laptops": 0.015 },
  "excluded": { "categories": ["Servicios de instalación"] },
  "discountPenalty": { "overPct": 10, "rateFactor": 0.5 },
  "tiers": [
    { "fromGoalPct": 0,   "multiplier": 1.0 },
    { "fromGoalPct": 100, "multiplier": 1.25 }
  ],
  "cap": null,
  "accrual": "ON_CONFIRM",
  "service": { "laborRate": 0.10, "warrantyRepairFixed": 0 }
}
```
Precedencia de tasas: producto, luego marca, luego categoría y al final el porcentaje propio del colaborador (`commission_rate`). `defaultRate` es el valor que se propone al asignar la política. Sin política, todo usa el porcentaje propio. Cada versión publicada es inmutable; editar una política crea la versión siguiente con su fecha de vigencia.

### 6.3 Devengo (al confirmar la venta)
```text
para cada vendedor v de la venta (share_pct):
  para cada línea l:
    base_l   = l.neto_sin_igv            (NET_SALES)
             | l.neto_sin_igv − l.costo  (GROSS_MARGIN)
    tasa_l   = tasa por precedencia de la política vigente en la fecha de la venta
    tasa_l   = tasa_l × rateFactor       si el descuento de la línea supera overPct
  comision_v = Σ (base_l × tasa_l) × share_pct
  → commission_entry(SALE, monto = comision_v, policy_snapshot)
```
- `SaleReturned` o `SaleVoided` crean entradas negativas proporcionales a lo devuelto, en el periodo **actual**.
- Con `accrual = ON_PAYMENT` (ventas al crédito), el devengo espera el evento de cobro de `finance`.
- Las entradas solo se insertan, nunca se editan: la liquidación es la suma de entradas y siempre se puede recalcular (RNF-19).
- Los tramos por meta (`tiers`) se aplican al liquidar, porque dependen del total del periodo.
- Solo devengan los vendedores de `sale_seller` con autenticación válida (RN-21); una atribución en conflicto no devenga hasta resolverse.
- Tras insertar cada entrada se publica `CommissionAccrued { employeeId, saleId, amount }`, que alimenta el aviso al vendedor (RF-REM-14) y el saldo "ganado" del periodo.

**Comisión ganada individual (lectura):** `GET /me/commissions?period=2027-07` devuelve, solo para el usuario autenticado, `earned` (suma de entradas de ventas confirmadas, ya restadas las reversiones), `pending` (ventas al crédito sin cobrar, según `accrual`, y el estimado de ventas aún no sincronizadas, que calcula la app con la política en caché), `reversed`, `goalProgress` y la lista por venta (`saleNumber`, fecha, base, tasa, `share_pct`, monto). `GET /commissions?branchId=…&period=…` da lo mismo por vendedor para supervisor (su sucursal), RR. HH. y gerencia. Ningún endpoint permite a un vendedor ver la comisión de otro.

### 6.4 Liquidación del periodo
```text
fijo        = base_salary × días_trabajados / días_del_periodo        (FIJO, MIXTO)
variable    = Σ commission_entry del periodo × multiplicador_de_tramo  (PORCENTAJE, MIXTO)
variable    = min(variable, cap)                                      si hay tope
complemento = 0                                                       parámetro apagado (RN-19)
            | max(0, RMV_proporcional − (fijo + variable))           si se enciende, con full_time y PORCENTAJE o MIXTO
bruto       = fijo + variable + complemento + ajustes_manuales
```
Desde el cierre de octubre de 2027 se suman las líneas de asistencia y las cuotas de adelantos, con `días_del_periodo` de 30 o los reales según la regla ([diseño de asistencia](levantamiento/03-asistencia-adelantos/diseno.md) §4.4 y §5, ADR-027).

Estados: `ABIERTO` → `EN_REVISION` → `APROBADO` (gerencia) → `CERRADO`. Al cerrar se registra la provisión con `FinanceApi`, se publica `PayPeriodClosed` y se genera la exportación (CSV/Excel) para el software de planillas. Las cifras de RMV, días del periodo, redondeo y frecuencia y corte del periodo son parámetros con valores supuestos; el contador los valida con el cuestionario de `docs/levantamiento/01-remuneraciones-contador/` antes del Sprint 7 (ADR-011).

### 6.5 Pantallas
- **Web (Administrador):** datos y sueldo del colaborador en una sola pantalla, con un gráfico de cuánto ganaría según lo que venda; editor de políticas con vista previa sobre ventas reales.
- **Web (RR. HH.):** colaboradores con su esquema vigente e historial, sin cambiar montos; liquidación del periodo con detalle por venta, ajustes, aprobación y exportación.
- **POS, paso "¿Quién vendió?":** aparece al pulsar Cobrar; lista de vendedores de la sucursal con foto, botón para escanear fotocheck, teclado de PIN sin eco y, con dos o más vendedores, el reparto (partes iguales por defecto). Confirmar queda deshabilitado hasta que todos estén verificados.
- **POS, después de confirmar:** aviso discreto "Ganaste S/ 28.11 con esta venta" para cada vendedor, que se cierra solo a los 4 s y no aparece en la pantalla orientada al cliente; la política puede desactivarlo y dejar solo el aviso en el teléfono del vendedor.
- **App (vendedor), "Mis comisiones":** total ganado del periodo en grande, pendiente de sincronizar aparte, reversiones, avance de meta y lista venta por venta con su monto. En una caja compartida se abre solo tras el PIN del vendedor y se cierra a los 30 s.
- **Web (supervisor, RR. HH., gerencia):** tabla de comisión ganada por vendedor con detalle por venta, filtrada por sucursal según el permiso.

---

## 7. Comandos de voz en el POS

Diagrama: `uml/07-secuencia-comando-voz.puml`.

### 7.1 Arquitectura en la app
```text
Botón "pulsar para hablar"
   └─▶ SpeechRecognizer (Android, idioma es-PE/es-419, solo reconocimiento en el dispositivo)
         └─▶ texto + alternativas (n-best)
               └─▶ VoiceCommandParser (gramática local, determinista)
                     ├─ normaliza números ("dos" → 2, "ciento veintiocho" → 128)
                     ├─ detecta intención por patrones
                     └─ extrae entidades (cantidad, producto, medio de pago, serie)
                           └─▶ ProductMatcher (búsqueda difusa local: FTS4 + sinónimos + trigramas)
                                 └─▶ CommandExecutor → ViewModel del POS (mismas acciones que la UI táctil)
```
- **Sin LLM en la ruta crítica**: la gramática es rápida, funciona sin conexión y es predecible. En el Sprint 19 (RF-VOZ-11) se añade un intérprete con Claude (ADR-016) solo para las frases que la gramática no entienda y solo con conexión: recibe el texto transcrito, nunca el audio, devuelve una intención del catálogo de §7.2 y nada se ejecuta sin el "Entendí: …" ni sin las confirmaciones táctiles de RN-09.
- Diccionario de sinónimos editable desde el ERP ("tipo c" = "USB-C", "cel" = "celular", nombres comerciales de modelos).
- **Solo en el dispositivo (ADR-006):** nunca se usa el reconocedor en línea. Si el equipo no tiene el paquete de voz en español sin conexión, o tiene Android 12 o anterior, el micrófono no aparece, la caja se usa con la pantalla táctil y la pantalla de Inicio lo indica.

### 7.2 Gramática inicial
| Intención | Ejemplos | Acción | Confirmación |
|---|---|---|---|
| `BUSCAR` | "buscar Galaxy A55", "busca laptop Lenovo i5" | Muestra resultados | — |
| `AGREGAR` | "agrega dos cargadores tipo C", "añade iPhone 15 128 negro" | Agrega con opción deshacer | Si hay > 1 candidato, elegir |
| `QUITAR` | "quita el último", "elimina las fundas" | Quita ítem | Deshacer |
| `CANTIDAD` | "cambia a tres" | Cambia cantidad del ítem seleccionado | — |
| `STOCK` | "cuántos Redmi Note 13 hay" | Muestra stock por almacén | — |
| `PRECIO` | "precio del AirPods Pro" | Muestra precio | — |
| `GARANTIA` | "garantía del IMEI 3569…" | Abre consulta de garantía | — |
| `DESCUENTO` | "descuento de cinco por ciento" | Prepara descuento | **Táctil** (+ supervisor si excede) |
| `COBRAR` | "cobrar en efectivo", "cobrar con tarjeta" | Abre pantalla de cobro con el medio | **Táctil** |
| `CLIENTE` | "cliente DNI 4…" | Busca cliente | — |
| `VACIAR` | "vaciar carrito" | Vacía | **Táctil** |

### 7.3 UX y privacidad
- Indicador visual de escucha, transcripción en vivo y "Entendí: Agregar 2 × Cargador USB-C 25W" antes de ejecutar.
- El audio no se graba ni sale de la tablet, ni hacia el servidor ni hacia un reconocedor en línea; solo se registra la intención ejecutada en la auditoría.
- Ruido de tienda: recomendar auriculares con micrófono para cajas de alto tráfico; umbral de confianza configurable.
- Conjunto de evaluación de 200 frases reales grabadas en el piloto para medir RNF-03.

---

## 8. App Kotlin (POS, inventario, proyecciones)

| Aspecto | Elección |
|---|---|
| UI | Jetpack Compose + Material 3; diseño adaptable teléfono/tablet (layout de 2 paneles en tablet) |
| Arquitectura | MVVM + casos de uso, módulos Gradle por función (`:feature:pos`, `:feature:inventory`, `:feature:warranty`, `:feature:forecast`, `:feature:commissions`, `:core:domain`, `:core:designsystem`, `:core:data`, `:core:network`, `:core:database`, `:core:sync`, `:core:security`, `:core:voice`) |
| Capas | `:core:domain` es Kotlin puro, sin Android: montos e IGV, reparto, plazos de garantía, comisión estimada, validadores, casos de uso e interfaces de repositorio. Cada `:feature:*` usa solo `:core:domain` y `:core:designsystem`; `:feature:pos` usa además `:core:voice`. `:core:data`, `:core:sync` y `:core:security` implementan las interfaces y `:app` las une con Hilt. Una feature no depende de otra. El plugin de convención de Gradle hace fallar el build si se rompe |
| Componentes | `:core:designsystem`: tema Material 3 con los tokens v2 y componentes compartidos (encabezado, botón y acción con permiso, tarjeta de producto, lista con estados vacío/carga/error, teclado de PIN, selector de vendedor, banda de contingencia, insignia de estado de garantía, campo de monto y de serie/IMEI). Las features no definen colores ni estilos propios; cada componente tiene Compose Preview y prueba de UI (RNF-23). |
| Validación | El ViewModel valida antes de guardar una operación sincronizable: reglas de forma del cliente generado y validadores compartidos (RUC, DNI, IMEI, montos) en `:core:domain`; los campos de `:core:designsystem` muestran el error. Una operación inválida no entra a la cola. El servidor revalida al sincronizar (§4.4, §11.2) |
| DI | Hilt |
| Datos locales | Room + SQLCipher; DataStore para preferencias |
| Red | Retrofit/OkHttp con cliente generado desde OpenAPI; certificado fijado (pinning) |
| Sincronización | WorkManager (periódico + en reconexión), FCM para avisos |
| Escaneo | CameraX + ML Kit Barcode; soporte de lectores integrados (Zebra DataWedge / Honeywell) vía intents |
| Voz | `SpeechRecognizer` (en el dispositivo cuando esté disponible) |
| Impresión | ESC/POS por Bluetooth/red; PDF para correo/WhatsApp |
| Gráficos (proyecciones) | Vico (Compose) |
| Seguridad | AppAuth, Android Keystore, bloqueo por PIN, borrado remoto al revocar el dispositivo |
| Distribución | Google Play privado (Managed Google Play) o MDM; actualizaciones forzadas por versión mínima |
| Pruebas | JUnit, Turbine, Compose UI tests, pruebas de sincronización con servidor simulado |

**Pantallas principales:** Login → PIN de turno → Inicio (caja, sincronización) → POS (catálogo/carrito/voz) → Cobro → ¿Quién vendió? (PIN del vendedor) → Comprobante con aviso de comisión · Inventario (recepción, conteo, transferencia, consulta de unidad; el push de stock bajo abre la consulta de stock del producto) · Garantías (consulta, reclamo) · Proyecciones (ventas vs meta, cobertura de stock, sugerencias de reposición de RF-INV-11, solo lectura) · Mis comisiones (vendedores con esquema por porcentaje o mixto) · Sincronización y conflictos (supervisor).

---

## 9. Web Angular (ERP / back-office)

| Aspecto | Elección |
|---|---|
| Framework | Angular 22 (ADR-002) con componentes standalone, signals y control de flujo nativo |
| Workspace | Angular CLI con proyectos `erp-admin` (fase 1) y `storefront` (fase 3, SSR) + librerías compartidas `ui`, `api-client`, `auth` |
| Componentes | Librería compartida `ui` (prefijo `ts-`) con SCSS propio, Angular CDK y los tokens v2, sin Angular Material ni Tailwind (ADR-020); las pantallas usan `ui`, nunca CDK directo, para poder cambiar el kit sin tocarlas (RNF-23). Componentes base: `ts-page-header`, `ts-data-table` (paginación, orden, columnas, exportar), `ts-filter-bar`, `ts-form-field` y validadores, `ts-money-input`, `ts-serial-input`, `ts-branch-selector`, `ts-status-badge` (semáforo), `ts-confirm-dialog`, `ts-empty-state` / `ts-error-state` / `ts-loading`, `ts-permission-matrix` (CU-19), `ts-toaster` (los avisos de resultado de RNF-30: el marco lo pone una vez y cada pantalla llama a `Toasts.show`) y `ts-action-button` que recibe el permiso y se oculta o deshabilita solo. Catálogo en Storybook con pruebas de accesibilidad. |
| Paquetes | pnpm 12, versiones exactas y sin scripts de instalación (ADR-021) |
| Patrón de pantalla | Componente contenedor (ruta, datos, permisos) + componentes de presentación sin lógica de negocio (`input`/`output`, `OnPush`); una pantalla CRUD típica es una composición de `ts-page-header` + `ts-filter-bar` + `ts-data-table` + formulario en `ts-form-field` |
| Límites | Cada función se divide en `data/`, `ui/` y `pages/`. Solo `data/` usa `api-client`; `ui/` no inyecta servicios ni importa `data/`; una función no importa otra. Lo verifica angular-eslint con `no-restricted-imports`. Sin hexagonal completa: las reglas de negocio viven en el servidor |
| Estado | Signals + servicios por función; NgRx SignalStore solo en vistas complejas |
| API | Cliente generado con OpenAPI Generator; interceptor de errores y de correlación |
| Autenticación | BFF: sesión por cookie; guardas de ruta y directiva `*hasPermission` (solo UX; el servidor decide) |
| Formularios | Reactive Forms tipados con las reglas de forma del contrato y validadores compartidos (RUC, DNI, IMEI) de `ui`; error junto al campo al salir de él y un formulario inválido no se envía. Un `422` del servidor marca cada campo de `errors[]` con el texto de su `code` (§11.2) |
| Pruebas | Vitest para unidades; Playwright para Python con Chromium para E2E, humo y capturas (ver §5.6 de 03-plan-orquestacion) |
| i18n | es-PE; formatos de moneda y fecha con `Intl` |

**Pantallas fase 1:** panel, catálogo, inventario (stock, unidades, kárdex, transferencias, conteos, stock mínimo con sugerencias, stock bajo y sin movimiento), compras, recepciones, ventas, clientes, garantías (tablero con semáforo y días restantes), servicio técnico (kanban por estado), cajas, finanzas, personal y remuneraciones (colaboradores, esquemas, políticas de comisión, liquidación), reportes, configuración (usuarios, perfiles y permisos por módulo con historial, sucursales, dispositivos, políticas, bloques de contingencia), auditoría, Mi cuenta.

---

## 10. Integraciones
| Integración | Patrón | Notas |
|---|---|---|
| OSE | Modelo de comprobante genérico; XML UBL 2.1 firmado en `invoicing` con el certificado de TechStore; puerto `OseGateway` con un adaptador por OSE; envío asíncrono con outbox y reintentos (Resilience4j) | OSE por elegir. Los Sprints 10 y 12 usan un certificado de prueba y el simulador de `contracts/mocks/`; la integración real espera la OSE, el certificado y la validación del contador, y debe quedar probada antes del Sprint 14 (ADR-007) |
| Terminal de tarjetas | Independiente (autónomo con SIM); registro manual del voucher | Integración directa en fase posterior si el proveedor ofrece SDK |
| Billeteras QR | Registro con verificación manual o por API del banco si existe | |
| Correo (opcional) | Puerto `MailGateway` en `notifications`, con adaptador SMTP; se activa por configuración del servidor. Sin él no se detiene ninguna función: enlace de contraseña, correo de equipo nuevo y resumen de stock solo se suman | Elegir un servicio externo pide un ADR y revisar la Ley 29733 |
| WhatsApp | Adapter; WhatsApp Business API para comprobantes y avisos de servicio técnico (sin avisos de garantía, ADR-010), con el mismo número que el bot de leads (ADR-016) | Consentimiento del cliente; fuera de la ventana de 24 h, solo plantillas de utilidad aprobadas |
| WhatsApp Cloud API (conversacional) | Webhook entrante en `channels.webhooks` (firma `X-Hub-Signature-256`, idempotencia por id de mensaje); respuestas por `ConversationGateway` en `marketing` | Ventana de 24 h; fuera de ella, solo plantillas aprobadas con consentimiento (RN-33). Un solo número para el bot y los avisos transaccionales (ADR-016): calidad y límites de envío compartidos; las respuestas a un aviso entran como conversación en `marketing` |
| Meta Graph API (Messenger, Instagram Direct, Lead Ads) | Webhooks de páginas y de `leadgen`; lectura del formulario con un token de usuario del sistema | Se conecta después de ERP 1.0, con sus permisos aprobados (ADR-016) |
| TikTok for Business (Lead Generation) | Webhook o descarga programada de leads de formularios; mensajería solo si la API está disponible en Perú | Se conecta después de ERP 1.0, con la app aprobada (ADR-016) |
| Meta Marketing API (audiencias personalizadas) y TikTok Audiences | Adaptador `AudienceGateway` en `marketing`; carga diaria de altas y bajas con teléfono y correo cifrados con SHA-256 | Después de ERP 1.0 (ADR-016); solo contactos con consentimiento de transferencia (RN-39); mínimo de tamaño de audiencia de cada plataforma |
| Yape / Plin / transferencias (adelantos) | Instrucciones de pago (QR y cuenta) por sucursal; evidencia enviada por el chat y verificación humana | Si el banco ofrece API de confirmación, se agrega como adaptador de `payments`; enlace de pago de la pasarela cuando esté contratada (ADR-016) |
| Proveedor de LLM (bot de leads) | Puerto `LeadAssistant` con adaptador sobre la API de Claude (Anthropic, SDK oficial para Java); herramientas de solo lectura sobre el ERP más `requestSeparation`; reintentos y corte por presupuesto | Claude, confirmado el 2026-12-05 (ADR-016); modelos en la configuración versionada del bot. Sin datos de pago en el contexto; el aviso de privacidad informa el flujo transfronterizo de datos (Ley 29733) |
| Identificación del cliente (DNI/RUC/CE) | Sin servicio externo de padrón. Validación local del formato en web y app (dígito verificador del RUC) e ingreso manual; en la app, lectura del DNI con la cámara: OCR de la zona de lectura mecánica en el dispositivo, sin conexión | ADR-017. El documento del cliente no se envía a terceros; la imagen no se guarda y el PDF417 del reverso (huella) no se decodifica |
| Software contable | Exportación por archivo (CSV/Excel) en fase 1 | |
| Software de planillas | Exportación de la liquidación por archivo (CSV/Excel) en fase 1 | La planilla legal (aportes, CTS, gratificaciones, PLAME) no se calcula en el ERP |

---

## 11. Despliegue, operación y calidad
Rige ADR-015 (aceptado el 2026-12-04); diagrama `uml/14-despliegue-nube.puml`.

- **Entornos:** `dev` (Docker Compose local con Testcontainers y MongoDB), `staging` en el VPS de 16 GB donde corre el panel de Dokploy, junto con la observabilidad, y `prod` en servidores remotos aparte: uno desde el Sprint 6, para el piloto de marketing con datos reales, y dos desde el Sprint 14. Staging trabaja solo con datos sintéticos. El panel no usa funciones de pago de Dokploy y solo se entra por Tailscale, con doble factor (ADR-015).
- **Producción:** Traefik como entrada (TLS, balanceo, rate limit) con 2 réplicas del backend desde el Sprint 6 (probadas en staging desde el Sprint 2) y, desde la salida a producción del Sprint 14, dos servidores en Docker Swarm. PostgreSQL primario en un servidor y réplica en caliente en el otro, con respaldos continuos a S3 (Backblaze B2); la compra del primer servidor se aprueba antes del Sprint 5 y la del segundo antes del Sprint 12. MongoDB solo para sesiones del BFF y caché de autorización.
- **Tienda:** sin servidor local. Sin internet opera solo con la app (§4.2). El nodo local de tienda es una opción diferida de ADR-015.
- **CI/CD (GitHub Actions):** build + pruebas + verificación de módulos + análisis estático (SpotBugs/Detekt/ESLint) + escaneo de dependencias → imagen Docker → despliegue a staging automático → producción con aprobación manual.
  - Las imágenes se construyen solo en GitHub Actions y se publican en GitHub Container Registry (`ghcr.io`, privado). Ningún servidor construye imágenes: ni el VPS ni Dokploy.
  - Etiquetas: el SHA del commit, más `vX.Y.Z` en las versiones; nunca `latest`.
  - La misma imagen, fijada por su digest, pasa de staging a producción.
  - Los servidores la descargan con un token de solo lectura que no vive en el repositorio.
  - Detalle en ADR-015, "Imágenes construidas en GitHub".
  - Cada repositorio tiene sus workflows (ADR-019): la base construye el backend, `techstore-web` la web y `techstore-app` la app. Las pruebas E2E viven en la base y corren contra staging.
  - App Android: build firmado y publicación en canal interno de pruebas.
- **Backups:** pgBackRest/WAL-G a almacenamiento S3 externo, PITR, restauración probada cada mes.
- **Observabilidad:** OpenTelemetry → Prometheus, Grafana, Loki, Tempo, en el VPS del panel y fuera de producción. Los paneles gratuitos de Dokploy y su función "Logs & Metrics" cubren la salud de servidores y contenedores (ADR-015). Paneles: latencia, errores, cola de sincronización por dispositivo, comprobantes pendientes, garantías por vencer.
- **Alertas:** comprobantes rechazados, dispositivos sin sincronizar > 2 h con conexión, backups fallidos, errores 5xx, jobs diarios que no corrieron (garantías, sugerencias de stock, resumen de stock bajo).

### 11.1 Buenas prácticas de código (RNF-23, RNF-24)
| Tema | Práctica |
|---|---|
| Diseño | SOLID; hexagonal en el backend (dominio sin Spring ni JPA); una responsabilidad por clase y por componente; composición antes que herencia; inmutabilidad en valores (`Money`, ids, comandos). |
| Patrones | Solo cuando resuelven un problema presente (constitución VIII). Adapter: todo servicio externo detrás de un puerto (`OseGateway`, `PushGateway`, `LeadAssistant`). Strategy: variantes que cambian por configuración (OSE, base y tasa de comisión). Repository: un puerto por agregado. Facade: `<Modulo>Api`. Observer con outbox: avisar a módulos de más arriba. Inversión de dependencias: pedir algo a un módulo de más arriba. Estados: métodos del agregado con una tabla de transiciones; el patrón State solo si cada estado cambia varios comportamientos. |
| Reutilización | Regla de tres: lo repetido dos veces se vigila, a la tercera se extrae; lo visual va a `ui` o `:core:designsystem`, lo de dominio a `shared` o a la API del módulo dueño. Nunca copiar entre módulos para saltarse un límite. |
| Nombres | Código en inglés con los términos del glosario (`Warranty`, `SaleSeller`, `PayScheme`); textos de interfaz en español (es-PE) desde archivos de traducción, nunca escritos en el componente. |
| Errores | `ProblemDetail` en la API con códigos estables; sin excepciones tragadas; logs estructurados con id de correlación y sin datos personales, PIN ni montos de sueldo. |
| Estilo y análisis | Backend (Maven, `pom.xml`, con Lombok y `lombok.config`, ADR-023): Spotless, Checkstyle, SpotBugs, ArchUnit y `ApplicationModules.verify()`. Web: angular-eslint, Prettier, Stylelint con regla de solo tokens. App: ktlint, Detekt, Android Lint. Puerta de calidad en CI: complejidad ≤ 10, duplicación ≤ 3 %, cobertura ≥ 80 % en dominio y aplicación, dependencias sin vulnerabilidades altas. |
| Pruebas de arquitectura | Se crean con el esqueleto (H1), valen para todos los módulos y bloquean el CI. `ModularityTest`: `ApplicationModules.verify()`, sin ciclos. `ModuleOrderTest`: cada módulo depende solo de niveles anteriores (§2.1). `LayerRulesTest`: la tabla de capas de §2.2, más listeners, jobs y controladores sin acceso a `persistence`. `PermissionDeclaredTest`: todo puerto de entrada declara su permiso (RNF-22). `CrossSchemaArchTest`: sin consultas a tablas de otro esquema (ADR-009). Cada regla se prueba también con una clase que la viola. |
| Versiones | La última LTS si la tecnología publica LTS (Java, Node); si no, una versión estable con soporte que cubra la salida a producción (Angular, Spring Boot, PostgreSQL, MongoDB). Exactas en el repositorio, con los parches al día. Excepción vigente: Node 24, LTS con soporte hasta abril de 2028; la 26 se prueba antes de la salida a producción. |
| Cambios | Commits atómicos con Conventional Commits; PR pequeño, uno por historia, revisado por una persona; refactor, formato y funcionalidad en commits separados. |

### 11.2 Validación en dos capas (RNF-29)
El cliente valida para avisar al instante; el servidor valida para decidir. Ninguna capa omite una validación porque otra ya la hizo.

| Capa | Dónde | Qué valida | Si falla |
|---|---|---|---|
| Web | Reactive Forms tipados con `ts-form-field` y los validadores de `ui` | Obligatorios, formato, rangos, longitudes, dígito verificador (RUC, DNI, IMEI) y coherencia entre campos del mismo formulario (fin después del inicio) | Mensaje junto al campo; el formulario no se envía |
| App | ViewModel, antes de guardar la operación en Room (§8) | Lo mismo, más lo que se puede comprobar con los datos locales | Mensaje junto al campo; la operación no entra a la cola |
| Servidor: permiso | Antes de leer la solicitud (§3.2) | Que la persona tenga el permiso, al menos en una sucursal | `403`, siempre igual |
| Servidor: adaptador | DTO generado del contrato con `@Valid` (Jakarta Validation) en el controlador y en el procesador de `/sync/operations` | Forma del dato según el contrato | `422` con `ValidationProblem`; `400` solo si el cuerpo no se puede leer |
| Servidor: aplicación | Caso de uso | Permiso y sucursal (§3.2), referencias existentes, idempotencia, versión (`If-Match`) | `403`, `404`, `409` |
| Servidor: dominio | Agregados y objetos de valor (`Money`, `Imei`, `Ruc`) | Invariantes y RN: estados, stock, límites, totales | Excepción de dominio con `code` estable, `409` o `422` |
| Base de datos | `NOT NULL`, `CHECK`, `UNIQUE` e índices parciales (§2.4) | Última defensa de las RN críticas (RN-01: una unidad no se vende dos veces) | `409` con su `code`, nunca `500` |

- **Una sola fuente.** Las reglas de forma se escriben una vez en el contrato OpenAPI (`required`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `enum`, `format`). De ahí salen el DTO del servidor y los clientes Angular y Kotlin, así que no se copian a mano. Lo que el contrato no expresa (dígito verificador del RUC, Luhn del IMEI, fin después del inicio) se implementa en cada plataforma con el mismo nombre y se prueba con un archivo de casos compartido en `contracts/examples/` que corren las pruebas de Java, TypeScript y Kotlin.
- **Solo en el servidor.** Lo que depende de datos que el cliente no tiene o pueden cambiar: stock disponible, código único, permiso vigente, precio actual. El cliente puede consultar para avisar antes (proponer un código libre, mostrar el stock), pero decide el servidor.
- **Formato del error.** `application/problem+json` con `code` estable y `errors[]` (`field`, `code`, `message`), el esquema `ValidationProblem` del contrato. La interfaz marca cada `field` con el texto que corresponde a su `code` en el archivo de traducción, no con el `message` crudo; los errores sin campo van arriba del formulario. Cliente y servidor usan el mismo `code` para la misma regla, así el usuario ve el mismo texto venga de donde venga.
- **Sincronización.** Las operaciones de la app pasan por las mismas validaciones que una solicitud en línea; si fallan, quedan en `CONFLICT` con sus errores (§4.4).
- **Pruebas.** Unitarias de cada validador con los casos compartidos. Por cada operación de escritura, una prueba de integración que envía datos inválidos directo a la API, sin cliente, y espera `422` con el `field` correcto. En la web y la app, una prueba de que un `422` del servidor se muestra en el campo. ArchUnit: todo `@RequestBody` lleva `@Valid`.

---

## 12. Registro de decisiones (ADRs en `docs/adr/`)
| ADR | Decisión | Estado |
|---|---|---|
| 001 | [Monolito modular con Spring Modulith y hexagonal](adr/ADR-001-monolito-modular-spring-modulith.md) | Aceptada |
| 002 | [Angular para web (ERP y futura tienda con SSR)](adr/ADR-002-angular-web.md) | Aceptada (negocio) |
| 003 | [Kotlin nativo + Compose para la app](adr/ADR-003-kotlin-compose-app.md) | Aceptada (negocio) |
| 004 | [Keycloak como proveedor de identidad; BFF para web](adr/ADR-004-keycloak-bff.md) | Aceptada (2026-12-05; precisión 7, 2026-12-30) |
| 005 | [Offline-first en la app con sincronización por operaciones idempotentes](adr/ADR-005-offline-first-operaciones-idempotentes.md) | Aceptada (2026-12-05) |
| 006 | [Reconocimiento de voz solo en el dispositivo y gramática local; el intérprete con LLM de RF-VOZ-11 recibe solo texto](adr/ADR-006-voz-gramatica-local.md) | Aceptada (2026-12-05) |
| 007 | [Comprobantes firmados en el backend con certificado propio y enviados a una OSE; modelo genérico hasta elegirla](adr/ADR-007-ose-pse-contingencia.md) | Aceptada (2026-12-05) |
| 008 | [Angular Material y Angular CDK como kit de componentes](adr/ADR-008-angular-material-libreria-ui.md) | Reemplazada por ADR-020 |
| 009 | [Esquema por módulo en PostgreSQL, con índices obligatorios y procedimientos almacenados para optimizar consultas](adr/ADR-009-esquema-por-modulo-postgresql.md) | Aceptada (2026-12-05) |
| 010 | [Estado de garantía calculado al leer y materializado a diario por un job en Java sobre PostgreSQL; garantías de solo lectura, sin avisos ni alertas](adr/ADR-010-estado-garantia-calculado-materializado.md) | Aceptada (2026-12-05) |
| 011 | [Remuneraciones: esquemas fijo, porcentaje o mixto; políticas de comisión como datos versionados; devengos solo de inserción; planilla legal fuera del ERP](adr/ADR-011-remuneraciones-esquemas-politicas.md) | Aceptada (2026-12-05; reglas legales por validar con el contador antes del Sprint 7) |
| 012 | [Autenticación del vendedor en cada venta con PIN propio (o biometría en su teléfono), verificación de un solo uso ligada al carrito y constancia firmada en contingencia; límite global de 8 PIN fallidos en 24 h](adr/ADR-012-autenticacion-vendedor-cada-venta.md) | Aceptada (2026-12-05) |
| 013 | [Desarrollo guiado por especificaciones con GitHub Spec Kit](adr/ADR-013-spec-driven-development-spec-kit.md) | Aceptada |
| 014 | [Perfiles configurables con permisos por módulo y acción en `identity`; Keycloak solo autentica](adr/ADR-014-perfiles-configurables.md) | Aceptada |
| 015 | [Despliegue en la nube con Dokploy y balanceo; la tienda opera sin internet solo con la app (nodo local diferido)](adr/ADR-015-despliegue-nube-dokploy.md) | Aceptada (2026-12-04; el 2026-12-05: alta disponibilidad desde el Sprint 14, y Dokploy sin funciones de pago con panel y staging en el VPS existente) |
| 016 | [Módulo `marketing`: campañas y leads por canal con bots de IA que califican, derivan y solicitan separaciones con adelanto, más contactos clasificados para remarketing, adelantado a la Fase 1 en el stream H](adr/ADR-016-marketing-leads-bots-ia.md) | Aceptada |
| 017 | [Identificación del cliente sin consulta externa: validación local e ingreso manual, más lectura del DNI físico con la cámara de la tablet](adr/ADR-017-identificacion-cliente-sin-consulta-externa.md) | Aceptada |
| 018 | [WAF gratuito en Traefik: plugin Coraza con el OWASP Core Rule Set, primero en modo de solo detección](adr/ADR-018-waf-coraza-traefik.md) | Aceptada (2026-12-05) |
| 019 | [Tres repositorios en una misma carpeta de trabajo: base con el backend, web y app](adr/ADR-019-tres-repositorios.md) | Aceptada (2026-12-07) |
| 020 | [Estilos propios con los tokens v2 y Angular CDK en `ui`, sin Tailwind ni Angular Material](adr/ADR-020-estilos-propios-cdk.md) | Aceptada (2026-12-15) |
| 021 | [pnpm como único gestor de paquetes de Node](adr/ADR-021-pnpm.md) | Aceptada (2026-12-15) |
| 022 | [Archivos en Backblaze B2, con SeaweedFS en desarrollo, en lugar de MinIO](adr/ADR-022-almacenamiento-archivos.md) | Aceptada (2026-12-15) |
| 023 | [Maven como herramienta de construcción del backend y uso de Lombok](adr/ADR-023-maven-lombok-backend.md) | Aceptada (2026-12-17) |
| 024 | [Protección del registro de cambios: punto de control fuera de la base, aviso si deja de revisarse, cuentas separadas, cambio de clave y guardado junto con el cambio](adr/ADR-024-proteccion-registro-cambios.md) | Aceptada (2026-12-18) |
| 025 | [Rama `develop` para integrar cada historia y `main` solo para versiones](adr/ADR-025-rama-develop.md) | Aceptada (2026-12-21); punto 2 modificado por ADR-026 |
| 026 | [Integración automática en `develop` de los PR no críticos](adr/ADR-026-integracion-automatica-develop.md) | Aceptada (2026-12-21) |
| 027 | [Módulo `workforce`, dueño del colaborador, su horario y su asistencia; `compensation` solo calcula y paga](adr/ADR-027-modulo-workforce.md) | Aceptada (2026-12-23) |
| 028 | [Una instalación por cliente, un solo programa y una licencia firmada que enciende paquetes](adr/ADR-028-licencias-por-paquete.md) | Aceptada (2026-12-23) |

---

## 13. Marketing y leads con bots de IA (stream H, ADR-016)

Requisitos: RF-MKT-01..24, CU-20..24, RN-29..40, RNF-25..28 (`01` §3.12). Calendario: `01` §7.2.1. Diagramas: `uml/15-secuencia-lead-bot.puml`, `uml/16-estado-lead.puml` y `uml/17-estado-separacion.puml`.

### 13.1 Piezas
```text
Meta (WhatsApp, Messenger, Instagram, Lead Ads) · TikTok
        │ webhooks firmados
        ▼
channels.webhooks ── valida firma, responde 200 en ≤ 2 s, guarda el evento crudo (idempotente) ──▶ cola (outbox)
        ▼
marketing.application
  ├── ReceiveInboundMessage   crea o actualiza el lead (RN-29), atribuye canal y campaña, guarda el mensaje
  ├── RunAssistantTurn        llama a LeadAssistant si el lead está con el bot (RN-32)
  ├── QualifyLead / HandOff   puntaje y derivación (RF-MKT-08, RF-MKT-09)
  ├── AssignLead / CheckSla   reglas por sucursal y SLA (job cada minuto)
  ├── ReplyAsUser             respuesta, foto o llamada del vendedor desde la bandeja o la app;
  │                           si el lead está ASIGNADO a él, lo toma en la misma transacción (RN-32)
  └── AttributeSale           escucha SaleConfirmed / SaleReturned / SaleVoided
        │ puertos de salida
        ├── LeadAssistant ──────▶ adaptador LLM (herramientas: searchProducts, getPrice, getStockByBranch,
        │                         getWarrantyPolicy, getStoreInfo de solo lectura; requestSeparation y
        │                         getSeparationStatus sobre SalesApi, idempotentes y ligadas al lead)
        ├── AudienceGateway ─────▶ audiencias de Meta y TikTok (SHA-256)
        ├── ConversationGateway ─▶ adaptadores WhatsApp / Messenger / Instagram / TikTok
        └── LeadRepository, CampaignRepository, BotConfigRepository (esquema marketing)
```

### 13.2 Flujo de un mensaje
1. El webhook llega a `channels.webhooks`: se verifica la firma con el secreto de la app; si falla, responde 401 y registra un evento de seguridad. Se guarda `provider_message_id`; si ya existe, responde 200 y no procesa (los proveedores reintentan).
2. `ReceiveInboundMessage` (transacción): busca el lead abierto por `contact_key` o por identidad de canal; si no hay, crea uno `NUEVO` con la señal de atribución (referencia del anuncio de clic a WhatsApp, id del formulario, código de campaña en el texto o UTM).
3. Si el lead está `NUEVO`, `EN_CONVERSACION` o `CALIFICADO` sin vendedor, `RunAssistantTurn` arma el contexto (configuración publicada del bot, últimos N mensajes, calificación parcial) y llama a `LeadAssistant`.
4. El modelo decide qué herramientas usar; cada resultado lleva su hora de consulta. Un **filtro de salida** en el caso de uso revisa la respuesta: montos que no aparecen en los resultados de las herramientas, palabras de descuento o reserva, pedidos de datos de pago. Si algo falla, reemplaza la respuesta por una fija y deriva (RN-30).
5. Se envía la respuesta por `ConversationGateway` y se publican `LeadCaptured`, `LeadQualified` o `LeadAssigned`, según corresponda.

### 13.3 Bot: salvaguardas y evaluación
- **Solo herramientas para los hechos:** el prompt del sistema prohíbe inventar datos y el filtro de salida lo verifica. Sin herramienta para algo (reclamos, garantía de una unidad, descuentos), se deriva.
- **Derivación** (RF-MKT-09): intención "hablar con persona", confianza baja (< umbral de `bot_config`), tema fuera de `allowed_topics`, puntaje `CALIENTE` o `PRIORITARIO`, tres turnos sin avance o una persona con `lead:assign` que pasa el lead a un vendedor.
- **Única herramienta de escritura:** `requestSeparation(leadId, sku, branchId, customerDoc, customerName)`. El `leadId` lo pone el caso de uso, no el modelo; la clave de idempotencia es lead + sku + sucursal + día. Devuelve precio, adelanto, vigencia, condición de devolución e instrucciones de pago calculados por `sales`. El bot no tiene herramienta para confirmar pagos.
- **Modelos:** uno rápido y barato para clasificar la intención y calificar; uno mayor para redactar respuestas con herramientas. Los dos van detrás del mismo puerto. Se registran tokens y costo en `marketing.bot_usage`.
- **Evaluación (RNF-26):** conjunto de 200 conversaciones anotadas en `backend/src/test/resources/marketing/eval/` (preguntas de catálogo, precios, stock, garantía, intentos de descuento, inyección de instrucciones en el mensaje del cliente, spam). Corre en CI con el adaptador real en un trabajo nocturno y con respuestas grabadas en cada PR. Publicar una configuración nueva del bot exige pasar la evaluación.
- **Inyección de instrucciones:** el texto del cliente nunca se trata como instrucción; las herramientas son de solo lectura, salvo `requestSeparation`, que solo crea una separación pendiente de pago para el lead de esa conversación; ninguna recibe ids que el cliente pueda elegir para leer datos de otros clientes.

### 13.4 Asignación y SLA
- La sucursal sale de la calificación (sucursal preferida) o de la campaña; si no hay, va a la sucursal por defecto del canal.
- Estrategias: `ROTACION` (rotación entre vendedores con turno abierto), `CATEGORIA` (vendedores etiquetados por categoría) y `CARGA` (menos leads abiertos). Solo reciben leads usuarios con `lead:attend` en esa sucursal.
- `sla_due_at` = asignación + `sla_minutes` dentro de `business_hours`. Un job cada minuto reasigna los vencidos y publica `LeadSlaBreached`. Cambiar los minutos exige `lead_rule:edit`, queda auditado con antes y después, y no mueve el `sla_due_at` de los leads ya asignados.

### 13.5 Atribución
- Explícita: al vender desde la conversación, el `lead_id` viaja en la venta y en `SaleConfirmed`.
- En la caja, después de verificar al vendedor (RF-SEC-13): la app busca entre sus leads abiertos por teléfono o documento del cliente y, si no hay coincidencia, propone una sola vez el más reciente que pidió un producto del carrito (RN-34). Si responde que no es ese cliente, la venta viaja con `lead_declined` y `AttributeSale` no la vincula. Funciona sin conexión con los leads guardados en Room.
- Implícita: si la venta no trae `lead_id` ni `lead_declined`, `AttributeSale` busca un lead abierto o derivado cuyo teléfono o documento coincida con el del cliente dentro de la ventana de 30 días (RN-34).
- `SaleReturned` y `SaleVoided` no reabren el lead: marcan la atribución como devuelta para el panel.
- Las ventas en contingencia se atribuyen cuando se sincronizan.

### 13.6 Pantallas
- **Web, Marketing › Campañas:** lista y formulario; detalle con enlaces de clic a WhatsApp, código, inversión y resultados.
- **Web, Marketing › Leads:** bandeja con filtros (RF-MKT-11); ficha con la conversación (mensajes del bot marcados), la calificación, el historial, las acciones "Tomar", "Devolver al bot", "Reasignar" y "Cerrar como perdido", y la caja de respuesta (con aviso de ventana de 24 h y selector de plantilla).
- **Web, Marketing › Bot:** configuración en borrador, vista previa con chat de prueba, resultado de la evaluación y publicación con motivo.
- **Web, Marketing › Panel:** resumen con ventas, vendido, inversión y costo por venta; lista por campaña, canal o sucursal y una ficha por fila con el embudo y los tiempos. La inversión por sucursal se calcula al leer, repartiendo `campaign_spend` según los leads de cada una (RF-MKT-02); no se guarda. Las campañas de remarketing van juntas en una fila, «Envíos a grupos», con su lista y una ficha por envío; «Ver el grupo» abre el segmento y pide `contact:view`. Registrar inversión pide `campaign:edit` y repartir leads, `lead:assign`. Prototipo `web-panel-marketing.html`.
- **App, "Mis leads":** un cliente a la vez. Orden: quien espera con plazo (primero `PRIORITARIO`, luego el que vence antes), quien escribió y sigue sin respuesta, y el resto. Conversación con respuestas listas, foto, llamada, "Separar equipo" y "Vender" o "Cobrar". Respuesta también desde el aviso con el celular desbloqueado.
- **Respuestas listas:** precio, stock y saldo se leen del ERP al enviarlas; dirección y horario salen de la sucursal del lead (`identity.branch`, RF-INV-01), igual que en las respuestas del bot; las demás, de las respuestas fijas publicadas en `bot_config` (RF-MKT-16). La app espera 5 segundos antes de enviar al servidor lo que se manda con un toque, para poder deshacerlo.
- Todo con componentes de `ui` y `:core:designsystem` (RNF-23); prototipos `web-leads.html`, `web-campanas.html` y `app-mis-leads.html` en `prototipos-v2/` (Sprint 2).

### 13.7 Proyección: canal web y tienda física (fuera del MVP)
| Canal | Cómo entra el lead | Qué se reutiliza | Qué falta | Cuándo |
|---|---|---|---|---|
| Tienda física | (a) El vendedor registra al visitante interesado en la app ("Nuevo lead": nombre, teléfono, producto de interés, consentimiento firmado en pantalla). (b) QR en vitrina y mostrador que abre WhatsApp con un mensaje prellenado con el código de la sucursal o la campaña. | Lead, estados, asignación (el que registra queda asignado), atribución y panel; el QR reutiliza toda la entrada por WhatsApp. | Formulario en la app (funciona offline: el lead se guarda en Room y se sincroniza como operación idempotente); canal `TIENDA` en el panel; impresión de QR por sucursal y campaña. | Sprints 15–16 (tras el go-live) |
| Web | (a) Formulario de contacto o "Avísame cuando haya stock" en la ficha de producto. (b) Chat web con el mismo bot (mismo `LeadAssistant` y configuración) en la tienda Angular SSR. | Todo el módulo `marketing`; el bot y sus herramientas; atribución por UTM, que ya existe. | Adaptador `ConversationGateway` web (WebSocket o SSE vía `storefrontapi`), widget en la tienda, protección contra bots (rate limit y desafío), vínculo lead–pedido web además de lead–venta POS. | Sprints 23–25 (Fase 3, tienda en línea) |

Ambos canales entran como un `origin_channel` nuevo, sin cambiar el modelo del lead ni las reglas RN-29..35. Por eso pueden planificarse más tarde sin rehacer el MVP.

### 13.8 Seguridad, privacidad y costos
- Secretos de las apps (app secret, tokens de usuario del sistema, claves de TikTok y del LLM) en el gestor de secretos del despliegue, nunca en el repositorio; rotación trimestral.
- `lead:export` y `bot_config:edit` son sensibles: exigen MFA (ADR-014) y quedan auditados con antes y después.
- Logs sin el cuerpo de los mensajes ni teléfonos completos (se enmascaran); la conversación solo vive en `marketing.conversation_message`.
- Retención: leads sin conversión anonimizados a los 12 meses (job mensual); derechos ARCO atendidos desde la ficha del lead.
- Presupuesto: alerta al 80 % del gasto mensual de IA y plantillas; al 100 %, `LeadAssistant` cambia a respuestas fijas y deriva todo (RNF-27).
- Revisión obligatoria de `security-reviewer` en todo PR que toque `channels.webhooks`, los adaptadores de canal o el filtro de salida.
- Avisos push de leads: la pantalla bloqueada muestra solo el nombre de pila, el producto y los minutos (versión pública de la notificación); el mensaje del cliente se ve al desbloquear.
- Separaciones: la evidencia de pago (imagen del comprobante de Yape, Plin o transferencia) se guarda en el almacenamiento S3 (ADR-022) con acceso solo para `separation:confirm_payment`; si el chat trae algo con forma de número de tarjeta, se enmascara antes de guardarlo y no llega al LLM.

### 13.9 Separaciones con adelanto (CU-23)
- **Dueño:** `sales` (agregado `Separation`), porque maneja dinero, precio congelado y el paso a venta. El stream H lo implementa en el Sprint 11 con revisión del responsable del stream B; la solicitud sin pago (Sprint 7) solo crea `PENDIENTE_PAGO` y prioriza el lead.
- **Quién la pide:** el bot con `requestSeparation` o el vendedor que atiende el lead con `separation:request`. Es el mismo caso de uso de `sales`, con la misma política y la misma clave de idempotencia; quien la pide no puede confirmar el pago (RN-37).
- **Unidad:** `sales` la bloquea, reserva y libera con `InventoryApi` en la misma transacción que cambia la separación (§2.1).
- **Política** (RN-36) en `sales.separation_policy` por categoría: porcentaje mínimo, vigencia, bloqueo para pagar y condición de devolución. Se copia en la separación al crearla.
- **Ciclo:** `PENDIENTE_PAGO` → (`EXPIRADA_SIN_PAGO` | `CONFIRMADA`) → (`COMPLETADA` | `VENCIDA` | `CANCELADA`); diagrama `uml/17-estado-separacion.puml`. Un job cada minuto vence los bloqueos sin comprobante; si `payment_evidence_at` es anterior a `payment_hold_until`, no libera la unidad: marca `payment_overdue_at` y publica `SeparationPaymentOverdue` una vez. Rechazar el pago después de ese momento pasa la separación a `EXPIRADA_SIN_PAGO`. Otro job cierra las separaciones vencidas a las 00:00 America/Lima, salvo las que esperan una transferencia.
- **Verificación:** bandeja "Adelantos por verificar" en la web y en la app del cajero, con la evidencia, el monto esperado y el titular; acciones "Confirmar" y "Rechazar con motivo" (RN-37). Con pasarela, el webhook firmado de la pasarela confirma sin intervención.
- **Comprobante del adelanto:** `invoicing` emite boleta o factura por el anticipo al confirmar; la venta final lo descuenta según la norma de SUNAT para anticipos. Devoluciones por vencimiento o cancelación con nota de crédito (RN-07).
- **POS:** "Cobrar separación" busca por código, DNI o teléfono, trae el producto y la unidad reservada, cobra el saldo y completa la separación. En contingencia, la separación se cobra con los datos replicados en Room y el servidor revalida al sincronizar. Otro producto entra como línea de la misma venta o en una venta aparte, según elija quien cobra. Si la unidad está en otra sucursal, `sales` pasa la reserva a una igual de esta con `InventoryApi` o pide la transferencia (RF-INV-06) y guarda `transfer_id` (CU-23, 9c a 9e). Mientras la transferencia no se recibe, el job de vencimiento salta esa separación; al recibir `TransferReceived`, `sales` fija `expires_at` en la fecha mayor entre la que tenía y las 23:59 (America/Lima) del día siguiente a la recepción, y publica `SeparationDeadlineChanged` si cambió (RN-38). Con `TransferCancelled`, `sales` hace la misma cuenta desde la cancelación, borra `transfer_id` y `unit_id` y marca `full_refund`; la caja la muestra primero en «En otra tienda» para que el cliente elija (CU-23, 9g). Al reservar otra unidad igual se quita `full_refund`; si se cancela o vence con la marca puesta, se devuelve todo el adelanto. Si la unidad separada se vendió sin conexión, la venta queda y la separación recibe otra unidad, espera una transferencia o se cancela con devolución de todo el adelanto (CU-23, 9f).
- **Prioridad:** `marketing` sube el lead a `PRIORITARIO`, aplica `priority_sla_minutes` de la regla de la sucursal (por defecto 5) y programa un recordatorio al vendedor y otro al cliente a las 10:00 (America/Lima) del día anterior al vencimiento (al cliente, mensaje de servicio dentro de la ventana de 24 h o plantilla de utilidad).

### 13.10 Contactos, clasificación y remarketing (CU-24)
- **Contacto único:** cada lead apunta a un `marketing.contact`. Se fusionan por teléfono E.164, correo o documento; la fusión conserva el historial y queda auditada. Al convertirse en cliente, el contacto guarda `customer_id` (la ficha del cliente sigue siendo de `customers`).
- **Guardar a todos:** se registra a todo el que escribe, deja un formulario, separa o compra, aunque no haya dado consentimiento de remarketing; sin consentimiento solo se usa para atenderlo y medir, nunca para remarketing (RN-39).
- **Clasificación diaria** (job a las 02:00 America/Lima y ante cada `LeadCaptured`, `SaleConfirmed` o `Separation*`): recurrencia según RN-40; intereses desde la calificación del bot, los productos consultados por herramientas, los formularios y las compras, con peso que decae con el tiempo; etapa; valor con recencia, frecuencia y monto (RFM en quintiles). Publica `ContactClassified`.
- **Segmentos:** reglas en JSON sobre esos campos (`recurrence in [...]`, `interest.category = ...`, `last_interaction_at < now - 60d`, `stage = SEPARACION_VENCIDA`, `purchases_12m >= 2`…), materializados a diario en `segment_member`; vista previa con conteo y consentimiento.
- **Activación:** `RemarketingSend` crea la campaña de remarketing con código, filtra por consentimiento y tope de frecuencia (RN-39) y envía por `ConversationGateway` (plantillas) o sincroniza por `AudienceGateway` (Meta y TikTok, con audiencia de exclusión de compradores recientes). Las respuestas crean leads nuevos con esa campaña de origen. En un envío de WhatsApp, `marketing` guarda la inversión en `campaign_spend` (mensajes enviados por el precio de cada mensaje, un parámetro) una sola vez por envío, aunque se reintente; la de los anuncios la registra una persona.
- **Pantallas:** Marketing › Contactos (lista con recurrencia, intereses, etapa y valor; ficha con línea de tiempo de leads, separaciones y compras) y Marketing › Segmentos (editor de reglas, vista previa, activaciones y resultados). Prototipo `web-contactos-segmentos.html`.
- **Privacidad:** el consentimiento de remarketing y el de transferencia a Meta y TikTok se piden aparte y con texto propio; el banco de datos se inscribe ante la Autoridad Nacional de Protección de Datos Personales; ARCO desde la ficha del contacto (anula, exporta o corrige en todos sus leads). Corregir, exportar y quitar un consentimiento piden `contact:edit`; borrar pide `contact:delete` y un motivo, anonimiza al contacto y sus conversaciones, y conserva las ventas y los comprobantes. Con solo `contact:view`, el servidor entrega el celular tapado y omite documento y correo. Además, los contactos sin interacción ni compra en 24 meses se anonimizan.

---

## 14. Stock mínimo, avisos de stock bajo y sugerencias (RF-INV-09, RF-INV-11, CU-25)
Diagrama `uml/18-secuencia-stock-bajo.puml`. El mínimo y los avisos van en el Sprint 6; las sugerencias, en el Sprint 14, porque necesitan historial de ventas. En esta sección, «producto» es la variante que se vende y se cuenta (`variant_id`, spec 004).

### 14.1 Mínimo y disponible
- **Mínimo por producto y sucursal** (`inventory.stock_minimum`). Lo fija quien tenga `stock_minimum:edit` en la sucursal: a mano o aplicando la sugerencia. Cada cambio publica `StockMinimumChanged` y queda auditado. Sin fila, o con `min_qty = 0`, el producto no genera avisos.
- **Disponible para el aviso** (RN-41) = Σ (`on_hand` − `separated`) de los almacenes de tipo tienda y depósito de la sucursal, más las unidades en tránsito entre dos de esos almacenes de la misma sucursal (mover stock de la tienda al depósito no baja el disponible; lo que viene de otra sucursal cuenta al recibirse). No cuentan los almacenes de servicio técnico ni de mermas, ni las reservas de carrito de 15 min (`reserved`), que se liberan solas y abrirían avisos falsos. `Stock.available()` para vender sigue siendo `on_hand − reserved − separated`. El cálculo vive en la vista publicada `inventory.pub_alert_available`, que usan los listados y, en el Sprint 14, `reports`; los datos del producto (nombre, SKU, marca, categoría, activo) vienen de la vista publicada `catalog.pub_variant_ref` (ADR-009).
- **Dejar de reponer:** `replenish = false` cierra el aviso abierto y saca el producto de los avisos y de las sugerencias de reposición en esa sucursal; se puede reanudar (`stock_minimum:edit`).

### 14.2 Detección y aviso
- Cada movimiento que cambia `on_hand` o `separated` (venta, devolución, transferencia, ajuste, conteo, recepción, separación confirmada, vencida o completada) publica el evento interno `StockChanged` (producto, sucursal). Un listener de `inventory` (`@ApplicationModuleListener`, en su propia transacción y con reintento por el outbox) ejecuta `EvaluateLowStock`. Cambiar el mínimo o reanudar la reposición también evalúa.
- `EvaluateLowStock` toma primero `SELECT … FOR UPDATE` sobre la fila del mínimo del producto y la sucursal, así la última evaluación siempre lee el stock final; el movimiento no toma ese bloqueo y la venta no espera.
- **Abre** el aviso si el disponible ≤ mínimo, el producto está activo, la reposición está activa y no hay aviso abierto: `INSERT … ON CONFLICT DO NOTHING` contra el índice único parcial, de modo que dos movimientos simultáneos abren uno solo. Solo quien insertó publica `StockBelowMinimum` (alertId, producto, sucursal, disponible, mínimo).
- **Cierra** el aviso cuando el disponible supera el mínimo, el mínimo pasa a 0, se deja de reponer o el producto se desactiva (`ProductStatusChanged`), con `closed_at` y `close_reason`; no publica evento. Una nueva caída abre otro aviso y otro push.
- **Sin conexión:** una venta de contingencia mueve el stock al sincronizar y se evalúa en ese momento (CU-25 3c).

### 14.3 Push y resumen diario (`notifications`)
- **Push:** al recibir `StockBelowMinimum`, pide a `identity` los usuarios con `stock_alert:receive` en la sucursal y envía un push por FCM (API HTTP v1) a sus dispositivos, idempotente por `alertId` y usuario (`notifications.notification_delivery`). Decide por la hora de apertura del aviso: fuera del horario de push (08:00 a 21:00 America/Lima, parámetro) no envía, y a las 08:00 sale un solo push agrupado por usuario y sucursal con los avisos abiertos entre las 21:00 y las 08:00 que siguen abiertos ("3 productos bajo el mínimo"). Si FCM falla se reintenta, salvo que el aviso ya se haya cerrado. El token de cada dispositivo vive en `notifications.push_token`: la app lo registra al iniciar sesión y lo da de baja al cerrarla, con el permiso base `push_token:register` y solo sobre el usuario y el dispositivo de la propia sesión. El texto lleva producto, disponible y mínimo; ningún dato de clientes.
- **Resumen diario por correo** (job a las 08:00 America/Lima con ShedLock; solo si el correo está configurado, y sin él quedan el push y el listado «Stock bajo»): por usuario y sucursal, los avisos abiertos (API de `inventory`) y, a quien tenga `stock_minimum:edit`, las sugerencias nuevas del día (`first_suggested_on` = hoy, API de `reports`) más el total pendiente. Si no hay nada, no se envía. Un correo por usuario, sucursal y día (clave única en el registro de envíos), así un reintento del job no lo repite.

### 14.4 Sugerencias (`reports`, RF-INV-11)
- **Cálculo con PostgreSQL y regla en Java** (como ADR-010): a las 06:00 (America/Lima, ShedLock) un job refresca con `REFRESH … CONCURRENTLY` la vista materializada `reports.mv_sales_velocity`, que solo agrega datos: unidades vendidas netas de devoluciones en los últimos 90 días por producto y sucursal, desde la vista publicada por `sales`. Lee también las vistas publicadas por `inventory` (disponible, mínimo, reposición y fecha de primer ingreso a la sucursal) y por `purchasing` (pendiente en OC aprobadas). La política `StockSuggestionPolicy`, en Java, decide y el job guarda el resultado en `reports.stock_suggestion`.
- **Fórmulas** (parámetros con su valor por defecto):
  - venta diaria = unidades netas de 90 días / 90;
  - mínimo sugerido = ⌈venta diaria × días de cobertura del mínimo (14)⌉;
  - cantidad a reponer = ⌈venta diaria × días objetivo de stock (30)⌉ − disponible − pendiente en OC aprobadas, si es mayor que 0;
  - `AJUSTAR_MINIMO` si no hay mínimo o si el sugerido difiere del vigente en más del 30 %;
  - `REPONER` si el disponible está en el mínimo o por debajo y la cantidad a reponer es mayor que 0;
  - `DEJAR_DE_REPONER` si hubo 0 ventas en 90 días y el producto lleva más de 90 días en la sucursal (RN-42).
- **Decide una persona** (RN-42): "Aplicar mínimo" llama a `SetStockMinimum` de `inventory`; "Crear borrador de OC" llama a la API de `purchasing` con la cantidad sugerida (`po:create`); "Dejar de reponer" llama a `StopReplenishment` de `inventory`. Ninguna sugerencia cambia datos por sí sola. La app muestra las mismas sugerencias en Reportes, «Este mes» (RF-REP-03): quien tiene `po:create` crea desde ahí el borrador de OC, uno por proveedor y con internet; el mínimo y dejar de reponer se cambian solo en la web.

### 14.5 Sin movimiento
- Función `inventory.fn_stale_stock(branch_id, min_days)` (90 días por defecto): unidades serializadas cuyo último movimiento tiene más de `min_days` días y, para productos sin serie, la cantidad por almacén sin movimientos en ese plazo. Índices sobre `movement (unit_id, occurred_at)` y `movement (variant_id, warehouse_id, occurred_at)`. Solo lectura y sin avisos (`stock_alert:view`).

### 14.6 Pantallas y contratos
- **Web:** Inventario › Stock mínimo (por sucursal: disponible, mínimo, venta diaria, sugerencia y acciones), Inventario › Stock bajo (avisos abiertos con la cantidad a reponer y el botón de borrador de OC) e Inventario › Sin movimiento. Prototipo `web-stock-minimo.html` (parte del Sprint 6, sin la columna de sugerencia ni el botón de borrador de OC).
- **Contratos (propuesta para `contract-designer`):** operaciones `listStockMinimums`, `getStockMinimum` (desglose del disponible), `setStockMinimum`, `stopReplenishment`, `resumeReplenishment`, `listLowStockAlerts` y `listStaleStock` de `admin-api`, y `registerPushToken` y `deletePushToken` de `mobile-api` si el registro de dispositivos no los trae (Sprint 6); `listStockSuggestions` (Sprint 14); eventos `StockBelowMinimum`, `StockMinimumChanged` y `ProductStatusChanged`, y el mensaje de push `STOCK_LOW`. Propuesta detallada en `specs/003-cu-25-stock-minimo/contracts/`. `setStockMinimum` usa `If-Match` con la versión (409 si cambió) y responde 403 sin `stock_minimum:edit` en la sucursal.

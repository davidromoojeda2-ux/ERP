# Análisis y mejoras del plan de implementación — TechStore

**Documento base:** `plan_implementacion_techstore.md` v1.1 (2 dic 2026)
**Propósito:** señalar puntos débiles o imprecisos y proponer correcciones concretas para la v1.2, más la evaluación de un servidor MCP para agentes externos y de MCP Apps.

> Convención: 🔴 bloqueante (cambiar antes del Sprint 1) · 🟠 importante (resolver antes de la entrega afectada) · 🟢 mejora recomendable.

---

## 1. Resumen ejecutivo

El plan tiene buena base: monolito modular, hexagonal, patrones aplicados "cuando resuelvan un problema", IA con validación humana y datos dinámicos fuera del RAG. Sus debilidades principales no son técnicas sino de **alcance y huecos funcionales**:

| # | Hallazgo | Severidad |
|---|---|---|
| 1 | El módulo **service** (reparaciones, garantías) está en la visión y en los módulos, pero **no tiene ningún sprint**. | 🔴 |
| 2 | No hay **facturación electrónica** ni impuestos (el plan habla de "boletas", lo que sugiere Perú/SUNAT). Sin esto el POS no puede operar legalmente. | 🔴 |
| 3 | No hay **MVP definido** ni tamaño de equipo: 16 meses con cualquier número de personas es una cifra sin respaldo. | 🔴 |
| 4 | **Inventario serializado** (IMEI/serie) llega en Sprint 6 sobre un modelo de stock agregado del Sprint 5 → retrabajo seguro. | 🟠 |
| 5 | Faltan **precios/listas de precios, multimoneda, costeo y kárdex**. | 🟠 |
| 6 | "Finanzas y reportes" en **un solo sprint** es irreal; falta decidir construir vs. integrar con software contable. | 🟠 |
| 7 | **UI/UX** casi ausente: sin investigación de usuarios, sistema de diseño, accesibilidad ni métricas de usabilidad. | 🟠 |
| 8 | Decisiones abiertas ("Angular o Astro", "Flutter o Kotlin", servidor OAuth) sin fecha ni criterio. | 🟠 |
| 9 | Sin **requisitos no funcionales** (rendimiento, disponibilidad, RPO/RTO) ni plan de **migración de datos y puesta en marcha**. | 🟠 |
| 10 | La estructura del sprint usa "días 1–14", pero 2 semanas = **10 días hábiles**. | 🟢 |

---

## 2. Alcance, MVP y planificación

### 2.1 Definir el MVP explícitamente 🔴
Añadir una sección "Alcance del MVP (ERP 1.0)" con **dentro / fuera** y la condición de salida a producción. Propuesta:

- **Dentro:** catálogo, inventario serializado multi-almacén, compras y recepción, ventas y POS, facturación electrónica, devoluciones/notas de crédito, servicio técnico básico (orden de servicio + garantía por serie), caja y reportes operativos.
- **Fuera (v1.0):** contabilidad completa (se exporta a software contable), CRM avanzado, promociones complejas, multiempresa.

### 2.2 Supuestos de capacidad 🔴
El cronograma debe declarar: número de personas por rol, dedicación (h/semana), velocidad estimada y margen. Recomendación: medir velocidad real en Sprints 2–4 y **re-planificar la Entrega 1 en el Sprint 4**, no al final.

### 2.3 Entregar valor antes 🟠
Hoy no hay nada en manos de clientes hasta el mes 7. Opciones:
- Publicar un **catálogo web de solo lectura** (con "consultar disponibilidad en tienda") justo después del Sprint de catálogo + inventario. Es barato si la API ya existe y genera SEO meses antes.
- Hacer **go-live interno del ERP por módulos** (primero inventario y compras, luego POS) en lugar de un big-bang en el Sprint 12.

### 2.4 Roadmap de la Entrega 1 corregido
Incluye los huecos detectados. Pasa de 12 a **14 sprints**; si no hay holgura, recortar "Finanzas" a exportación contable.

| Sprint | Objetivo | Entregable clave |
|---|---|---|
| 1 | Descubrimiento | Mapa de procesos actuales, personas y journeys, MVP, ADRs de stack, NFRs, prototipos de baja fidelidad de POS y recepción |
| 2 | Esqueleto andante | Repo, CI/CD, Docker, staging, Spring Modulith con verificación de módulos, Keycloak, observabilidad base; un flujo trivial desplegado de punta a punta |
| 3 | Identidad y auditoría | Usuarios, roles por sucursal, permisos, auditoría, sistema de diseño base (tokens, layout, componentes) |
| 4 | Catálogo | Categorías, marcas, productos, atributos, variantes, imágenes, **producto serializable sí/no**, listas de precios, impuestos por producto |
| 5 | Inventario I | Almacenes, existencias, movimientos, **unidades serializadas desde el inicio**, kárdex valorizado (costo promedio) |
| 6 | Inventario II | Transferencias, conteos/ajustes con aprobación, alertas de stock, reservas |
| 7 | Proveedores y compras | Proveedores, cotizaciones, órdenes de compra con estados |
| 8 | Recepción | Recepción parcial, captura de seriales por escáner, diferencias, costo de entrada |
| 9 | Clientes y ventas | Clientes, ventas, descuentos con límites por rol, cotizaciones |
| 10 | POS y caja | Apertura/cierre de caja, pagos mixtos, POS orientado a teclado y lector |
| 11 | **Facturación electrónica** | Boletas, facturas, notas de crédito/débito vía OSE/PSE, contingencia, devoluciones |
| 12 | **Servicio técnico y garantías** | Orden de servicio, diagnóstico, presupuesto, repuestos desde inventario, estados, garantía por serie/IMEI, RMA a proveedor |
| 13 | Finanzas y reportes | CxC, CxP, flujo de caja, reportes operativos, **exportación contable** |
| 14 | Estabilización y puesta en marcha | Migración de datos, pruebas E2E, seguridad, capacitación, cutover y soporte post-salida |

**Criterio de aceptación ampliado:** al flujo actual (proveedor → OC → recepción con serie → POS → pago → reporte) añadir: *emitir comprobante electrónico aceptado*, *devolver la unidad con nota de crédito*, e *ingresar esa misma serie a servicio técnico por garantía*.

### 2.5 Calendario del sprint 🟢
Reemplazar "días 1–14" por días hábiles:

| Día hábil | Actividad |
|---|---|
| 1 | Planning (≤ 4 h) |
| 1–8 | Desarrollo con integración continua (no una fase de "integración" separada) |
| 9 | Endurecimiento, pruebas exploratorias, demo en staging |
| 10 | Review (con usuarios reales del negocio) + Retrospectiva |

El refinamiento del backlog es continuo (≈10 % del tiempo), no un día aparte.

---

## 3. Dominio y reglas de negocio

| Tema | Problema | Mejora |
|---|---|---|
| Inventario serializado 🟠 | Se agrega tarde. | Modelar desde el Sprint 5: `Product.trackingMode = NONE | SERIAL | IMEI`; tabla `inventory_unit` (serie, IMEI1/IMEI2, estado: `DISPONIBLE, RESERVADO, VENDIDO, EN_SERVICIO, DEVUELTO, BAJA`, almacén, costo). Validar IMEI con Luhn y unicidad. |
| Costeo 🟠 | No se menciona. | Costo promedio ponderado por producto/almacén; costo específico para serializados. Kárdex valorizado (suele ser exigencia tributaria). |
| Precios 🟠 | Sin listas, monedas ni reglas. | Listas de precios (público, mayorista, web), precio con/sin impuesto, moneda por lista (PEN/USD), tipo de cambio diario, redondeo. Dinero como `BigDecimal` + moneda (tipo `Money`). |
| Impuestos 🔴 | Ausentes. | Afectación por producto (gravado/exonerado), tasa configurable, nunca codificada. |
| Comprobantes 🔴 | Solo se dice "comprobantes". | Módulo `invoicing` como adaptador a OSE/PSE (Strategy por proveedor), series y correlativos, envío asíncrono con reintentos, contingencia, resúmenes diarios si aplican. Confirmar normativa vigente con un contador. |
| Servicio técnico 🔴 | Sin sprint. | Agregado `ServiceOrder` con máquina de estados (`RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO → EN_REPARACIÓN → LISTO → ENTREGADO`), checklist de recepción con fotos, consumo de repuestos, garantía de la reparación, aviso al cliente. |
| Garantías 🟠 | Implícitas. | Garantía ligada a la unidad vendida (serie + fecha de venta + política), RMA hacia proveedor, garantía de fábrica vs. de tienda. |
| Reservas 🟠 | Solo en Entrega 2. | Las reservas con expiración sirven también al POS (cotización apartada) — diseñarlas en Inventario II. |

**Glosario ubicuo:** añadir un glosario (producto, variante, SKU, unidad, existencia, reserva, disponibilidad) para que equipo y negocio usen los mismos términos.

---

## 4. Arquitectura

### 4.1 Módulos 🟠
La lista mezcla dominios con canales y tiene duplicados:

- `mobile` y `ecommerce` son **canales** (adaptadores de entrada/BFF), no dominios. Si contienen reglas de negocio se duplicarán. Moverlos a una capa `channels` (`channels.web`, `channels.mobile`, `channels.storefront`, `channels.mcp`).
- `notifications` aparece dos veces (raíz y dentro de `mobile`). Dejar uno, con canales (email, push, WhatsApp) como adaptadores.
- `suppliers` y `purchasing` pueden empezar juntos; separar si crecen.
- Añadir `pricing`, `invoicing` y `warranty` (o dentro de `service`).
- `ai.tools` no debería conocer repositorios: invoca **casos de uso públicos** de cada módulo.

Estructura propuesta:

```text
com.techstore
├── shared            (Money, ids, errores, eventos base — mínimo)
├── identity · audit
├── catalog · pricing · inventory
├── purchasing (incluye suppliers)
├── sales · pos · invoicing · payments
├── customers · service (órdenes, garantías, RMA)
├── finance · reports
├── documents · notifications
├── marketing · ai
└── channels          (adaptadores de entrada)
    ├── adminapi · storefrontapi · mobileapi
    └── mcp
```

Reglas: cada módulo expone una API pública (`package-info` + `@NamedInterface`) y eventos; `ApplicationModules.verify()` en CI para fallar si se rompe un límite.

### 4.2 Decisiones que deben cerrarse en el Sprint 1 (ADRs) 🟠

| Decisión | Recomendación | Criterio |
|---|---|---|
| Servidor de identidad | **Keycloak** | Evita construir login, MFA, recuperación de clave; el módulo `identity` solo mapea roles y sucursales. |
| Storefront | **Angular SSR** si el equipo es pequeño (un solo stack); **Astro** si SEO y rendimiento son críticos y hay capacidad. | Core Web Vitals y tamaño del equipo. |
| Móvil | **Flutter** si se necesitan iOS y Android; **Kotlin** si solo son terminales Android con lector integrado. | Dispositivos reales que usará la tienda. |
| Búsqueda | PostgreSQL FTS + `pg_trgm` al inicio; OpenSearch solo si el catálogo/consultas lo exigen. | Volumen y latencia medidos. |
| Identificadores | UUIDv7 internos + códigos legibles (`OC-2026-000123`). | Ordenables y seguros de exponer. |
| Mensajería | Spring Modulith Events + outbox en tabla; RabbitMQ solo para integración externa. | Ya lo sugiere el plan; dejarlo como decisión. |
| Componentes UI admin | Una librería (PrimeNG o Angular Material), no ambas. | Densidad de tablas/formularios del ERP. |

Guardar cada ADR en `docs/adr/NNNN-titulo.md`.

### 4.3 Concurrencia y consistencia 🟠
Precisar el mecanismo, no solo "usar concurrencia":
- Unidades serializadas: `SELECT … FOR UPDATE SKIP LOCKED` o versión optimista al reservar.
- Stock agregado: actualización condicional `UPDATE … SET qty = qty - :n WHERE qty >= :n`.
- Reservas con TTL y job de expiración; la venta consume la reserva.
- Idempotency-Key en `POST` de pedidos, pagos y sincronización móvil (tabla con clave, hash de cuerpo y respuesta).

### 4.4 Requisitos no funcionales 🟠
Añadir una tabla de NFRs medibles, por ejemplo:

| Atributo | Objetivo inicial |
|---|---|
| Latencia API (p95) | < 300 ms en consultas de catálogo y POS |
| Venta en POS | < 2 s desde "cobrar" hasta comprobante en pantalla |
| Storefront | LCP < 2,5 s, INP < 200 ms, CLS < 0,1 en móvil 4G |
| Disponibilidad | 99,5 % mensual en horario comercial |
| Respaldo | RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h, restauración probada mensualmente |
| Seguridad | OWASP ASVS nivel 2 para API y web |

### 4.5 Infraestructura 🟠
- Un solo VPS es **punto único de falla**. Mínimo: staging y producción separados, base de datos con backups fuera del servidor (pgBackRest o WAL-G a almacenamiento S3), y valorar PostgreSQL gestionado.
- Secretos fuera del repo (variables cifradas, sops o Vault).
- Observabilidad con OpenTelemetry → Prometheus/Grafana/Loki; alertas desde el Sprint 2.
- Plan de contingencia del POS si cae internet (ver §5.3).

### 4.6 Pruebas 🟢
Añadir al stack: **ArchUnit / Modulith verify** (límites), **Playwright** (E2E web), **contract tests** de API (OpenAPI + validación en CI), pruebas de carga en flujos de stock (k6) antes de la Entrega 2.

---

## 5. UI/UX

El plan no tiene una línea de trabajo de diseño. Propuesta:

### 5.1 Investigación y personas 🟠
Sprint 1: observar la tienda real (caja, almacén, mostrador de servicio). Personas mínimas:

| Persona | Contexto | Necesidad crítica |
|---|---|---|
| Cajero/vendedor | De pie, cliente esperando, lector de códigos | Vender en pocos pasos, sin ratón |
| Almacenero | Recepción con cajas, escanea series | Captura masiva por escáner, tolerante a errores |
| Técnico | Mostrador de servicio | Registrar equipo, fotos, estado, avisar al cliente |
| Gerente | Escritorio y móvil | Ver indicadores y aprobar excepciones |
| Cliente web | Móvil, compara modelos | Encontrar, comparar, saber si hay stock y cuándo llega |

### 5.2 Sistema de diseño 🟠
- Tokens (color, tipografía, espaciado, densidad) compartidos entre ERP y storefront; la marca del storefront puede variar, la base no.
- Patrones del ERP documentados: tablas con filtros y acciones masivas, formularios largos con guardado, estados vacíos/carga/error, confirmaciones de acciones destructivas.
- Accesibilidad **WCAG 2.2 AA**: contraste, foco visible, navegación por teclado, etiquetas.

### 5.3 POS 🟠
- **Keyboard-first**: atajos (F2 buscar, F4 cobrar…), el foco siempre vuelve al campo del escáner.
- El lector de códigos actúa como teclado: detectar ráfagas para distinguir escaneo de escritura.
- Si el producto es serializado, pedir el escaneo de la serie antes de agregarlo.
- Modo contingencia: si cae la conexión, permitir cola local de ventas solo para productos no serializados y emitir comprobantes al recuperar (sujeto a la normativa de contingencia).

### 5.4 Storefront 🟠
- Ficha de producto orientada a tecnología: especificaciones comparables (RAM, almacenamiento, procesador), comparador de hasta 4 productos, disponibilidad por sucursal y "recoger en tienda".
- Filtros por facetas generados desde los atributos del catálogo (Specification).
- Datos estructurados **schema.org `Product`/`Offer`** en cada ficha (útil para buscadores y agentes de IA, ver §7).

### 5.5 Móvil
- Definir qué funciona **sin conexión**: consulta de catálogo cacheado y conteos de inventario en cola sí; **ventas de unidades serializadas offline no** (riesgo de doble venta). El plan deja esto abierto.
- Escaneo con cámara y con lectores integrados (Zebra/Honeywell) si se usan.

### 5.6 Validación
- Prueba de usabilidad con 3–5 usuarios reales en cada Review de entrega.
- Métricas: tiempo por venta en POS, errores de captura en recepción, conversión y abandono del carrito.

---

## 6. Seguridad, datos e IA

| Tema | Mejora |
|---|---|
| Protección de datos 🟠 | Si opera en Perú, aplicar la Ley 29733 de protección de datos personales (consentimiento, finalidad, derechos ARCO). Validar con asesoría legal. |
| Pagos 🟠 | No almacenar datos de tarjeta (tokenización por la pasarela) para quedar en alcance PCI mínimo. |
| Permisos finos 🟢 | Además de roles, límites por monto (descuento máximo, anulación) y por sucursal. |
| RAG 🟠 | Definir un conjunto de evaluación (≥ 50 preguntas reales con respuesta esperada) y medir precisión/recall de recuperación antes de producción. |
| Costos de IA 🟠 | Presupuesto mensual de tokens, caché de respuestas, modelo pequeño por defecto y grande solo cuando haga falta; métricas de costo por función. |
| Prompt injection 🟠 | Tratar el contenido de documentos, OCR y descripciones de producto como datos no confiables; las herramientas de los agentes no deben ejecutar acciones de escritura sin aprobación humana. |
| Pronóstico 🟢 | Empezar con modelos simples (media móvil, Holt-Winters) y comparar contra una línea base ingenua antes de ML complejo. |
| Redes sociales 🟠 | La revisión de apps de Meta/TikTok tarda semanas: **iniciar el trámite en la Entrega 3**, no en el Sprint 26. |

### Migración y puesta en marcha 🟠
Falta por completo. Añadir: inventario inicial y conteo físico, carga de productos/clientes/proveedores desde el sistema actual, período de operación en paralelo, capacitación por rol y manual corto por proceso.

---

## 7. MCP para que agentes externos consulten productos del e-commerce

### 7.1 ¿Es viable? Sí, y encaja bien con la arquitectura
Un servidor MCP es **otro adaptador de entrada** (como el REST del storefront) que invoca los mismos casos de uso de solo lectura de `catalog`, `pricing` e `inventory`. No duplica reglas. Spring AI ya incluye soporte de servidor MCP (starter `spring-ai-starter-mcp-server-webmvc`, transporte Streamable HTTP), así que el costo es bajo una vez existe la API del Sprint de "API para E-commerce".

Casos de uso: asistentes como Claude o ChatGPT respondiendo "¿qué laptop con 16 GB y menos de S/ 3 000 tienen en stock en Lima?", agentes de compra comparando tiendas, o integraciones B2B de clientes corporativos.

### 7.2 Diseño propuesto

```text
Agente externo (Claude, ChatGPT, agente propio…)
        │  MCP (Streamable HTTP, /mcp)
        ▼
 Nginx ── rate limit por IP/cliente, WAF, TLS
        ▼
 channels.mcp  (adaptador)  ── caché Redis (TTL corto)
        │  solo casos de uso públicos de lectura
        ▼
 catalog · pricing · inventory · ai.rag (KB pública)
```

**Herramientas (tools) — Fase 1, públicas y de solo lectura:**

| Tool | Entrada | Salida | Notas |
|---|---|---|---|
| `search_products` | `query`, `category?`, `brand?`, `price_min?`, `price_max?`, `in_stock_only?`, `limit≤20` | lista: sku, nombre, precio, moneda, disponibilidad, url | Búsqueda híbrida si existe |
| `get_product` | `sku` | especificaciones, variantes, precio, garantía, imágenes, url | Solo campos públicos |
| `check_availability` | `sku`, `branch?` | `EN_STOCK / POCAS_UNIDADES / SIN_STOCK / BAJO_PEDIDO`, sucursales | **No exponer cantidades exactas** |
| `compare_products` | `skus[2..4]` | tabla de atributos comunes | |
| `list_categories` / `list_branches` | — | árbol / direcciones y horarios | Mejor como *resources* MCP |
| `get_store_policy` | `topic` (garantía, devoluciones, envíos) | texto + fuente | Solo KB **pública** del RAG |

**Fase 2 (con OAuth 2.1 del cliente final, vía Keycloak):** `get_order_status`, `get_my_warranties`. **Fuera de alcance inicial:** crear pedidos o pagar por MCP; en su lugar devolver un enlace al carrito prellenado (`add_to_cart_url`) con `utm_source=mcp`, y que el humano confirme en la web.

**Ejemplo (Spring AI; verificar la versión al implementar):**

```java
@Component
class StorefrontMcpTools {
    private final SearchPublicProducts search;   // caso de uso de catalog

    @Tool(description = "Busca productos del catálogo público con filtros. "
        + "Devuelve precio, moneda, disponibilidad aproximada y URL.")
    List<ProductSummary> searchProducts(
            @ToolParam(description = "Texto libre, p. ej. 'laptop 16GB'") String query,
            @ToolParam(required = false) String category,
            @ToolParam(required = false) BigDecimal priceMax,
            @ToolParam(required = false) Boolean inStockOnly) {
        return search.execute(new PublicProductQuery(query, category, priceMax,
                inStockOnly, 20));
    }
}
```

```yaml
spring.ai.mcp.server:
  name: techstore-catalog
  version: 1.0.0
  protocol: STREAMABLE
```

### 7.3 Seguridad y operación
- **DTOs públicos dedicados**: nunca devolver costo, margen, proveedor, stock exacto ni datos de clientes.
- Rate limiting por IP y por API key (para socios B2B); cuotas y paginación obligatoria.
- Sanitizar descripciones (pueden contener texto que un agente interprete como instrucciones).
- Auditoría de llamadas y métricas por tool (¿qué buscan los agentes? sirve para catálogo y marketing).
- Precios con `valid_at` y aviso de que el precio final se confirma en el checkout.
- Versionar las tools; cambios incompatibles = nueva tool o nueva versión del servidor.

### 7.4 Complementos baratos (hacer igual)
Muchos agentes descubren productos leyendo la web, no por MCP. Hacer en paralelo:
- schema.org `Product`/`Offer`/`AggregateRating` en las fichas.
- Feed de productos (Google Merchant Center) generado desde el catálogo.
- Sitemap y `llms.txt` con enlaces a categorías y políticas.

### 7.5 Ubicación en el roadmap
- **Entrega 2, junto al Sprint "API para E-commerce" o "Integración omnicanal"**: Fase 1 (tools públicas). Esfuerzo estimado: 1 historia grande (~3–5 días) si los casos de uso ya existen.
- **Entrega 3, Sprint de RAG**: añadir `get_store_policy` sobre la KB pública.
- **Entrega 3–4**: Fase 2 con OAuth, si hay demanda medida.

---

## 8. MCP Apps — ¿vale la pena?

**Qué es:** extensión de MCP que permite que una tool devuelva, además de datos, una **interfaz interactiva** (HTML empaquetado como recurso `ui://`) que el cliente (Claude, ChatGPT y otros hosts compatibles) muestra en un iframe aislado dentro del chat. Para TechStore sería, por ejemplo, un carrusel de productos con imagen, precio, selector de variante, comparador y botón "ver/comprar en la tienda".

### Pros
- **Experiencia visual en el chat**: tarjetas con fotos, comparadores y filtros convierten mejor que texto plano, sobre todo en tecnología (specs).
- **Un solo desarrollo para varios hosts** compatibles con el estándar, en lugar de un plugin por plataforma.
- **Reutiliza el mismo servidor MCP**: la UI es una capa encima de las tools de §7; la lógica sigue en el backend.
- **Canal adicional de adquisición** donde ya están los usuarios, con la marca de la tienda visible.
- Puede servir **internamente**: un panel de stock o de una orden de servicio dentro del asistente del ERP.

### Contras
- **Estándar joven y soporte desigual** entre hosts; las capacidades (checkout, tamaño, interacciones) cambian. Hay que revisar el estado actual al momento de implementarlo.
- **Más superficie que mantener**: bundle HTML autocontenido, CSP, comunicación con el host por `postMessage`, pruebas en cada host.
- **Checkout limitado**: pagar dentro del chat depende de protocolos y acuerdos de cada plataforma; lo realista es derivar a la web.
- **Publicación en directorios** de apps con revisión y políticas propias de cada plataforma.
- **Analítica y SEO limitados**: menos datos de comportamiento que en la web propia.
- **Siempre hace falta respuesta en texto** para hosts sin UI, así que no reemplaza §7.
- Para un equipo pequeño compite con trabajo del ERP que sí es crítico.

### Recomendación
1. **No incluir MCP Apps en el MVP ni en la Entrega 2.**
2. Lanzar el **servidor MCP de solo texto** (§7) y medir: llamadas por día, tools más usadas, clics hacia la tienda.
3. Si hay tracción, construir **una sola vista** (resultados de búsqueda + comparador) como MCP App en la **Entrega 4**, con *fallback* en texto, y derivar la compra a la web.
4. Revaluar el checkout dentro del chat cuando el soporte de los hosts y pasarelas locales sea estable.

---

## 9. Riesgos que faltan en la matriz

| Riesgo | Medida |
|---|---|
| Incumplimiento tributario (comprobantes) | Sprint dedicado, validación con contador, pruebas en ambiente beta del proveedor |
| Dependencia de proveedores (OSE, pasarela, LLM, redes) | Adaptadores + Strategy, contratos revisados, plan de salida |
| Adopción baja por parte del personal | Usuarios clave en Reviews, capacitación, puesta en marcha por módulos |
| Costos de IA descontrolados | Presupuesto, límites por usuario, métricas de costo |
| Datos iniciales sucios | Limpieza y conteo físico antes del go-live |
| Persona clave única (bus factor) | Revisión de código cruzada, ADRs y documentación |

---

## 10. Próximos pasos sugeridos

1. Cerrar MVP, supuestos de equipo y NFRs (incorporarlos al plan v1.2).
2. Redactar los ADRs del §4.2.
3. Descubrimiento en tienda y prototipos de POS, recepción con series y orden de servicio.
4. Desglosar Sprints 1–3 en historias con criterios de aceptación (el plan ya lo propone).
5. Añadir al backlog la épica "Canal MCP" en la Entrega 2 y la épica "MCP App" como opcional en la Entrega 4.

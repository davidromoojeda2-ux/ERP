# Research: Campañas con código y enlaces para anuncios (MKT-01)

Fase 0 de `/speckit-plan`. Cada punto: decisión, por qué y alternativas. Base: `docs/02-diseno-sistema.md` §2, §3.2 y §13, ADR-014 y ADR-016.

## R1. Módulo dueño y momento de creación
- **Decisión:** la campaña vive en el módulo nuevo `marketing` (esquema `marketing`). Esta historia crea el módulo si el andamiaje del Sprint 2 del stream H aún no lo hizo (`/nuevo-modulo marketing`).
- **Por qué:** ADR-016 fija `marketing` como dueño de campañas, leads y atribución; el código de campaña lo consumirán las historias de captura (RF-MKT-03..06) por la API pública del módulo.
- **Alternativas:** guardar campañas en `reports` o en `catalog` (mezcla responsabilidades y rompe ADR-016).

## R2. Formato y propuesta del código
- **Decisión:** código de 4 a 20 caracteres, solo `A-Z`, `0-9` y `-`, guardado en mayúsculas. La propuesta se arma así: quitar tildes, pasar a mayúsculas, eliminar palabras vacías (`A`, `DE`, `DEL`, `LA`, `EL`, `LOS`, `LAS`, `Y`, `PARA`, `EN`) y los números de 4 cifras iguales al año, unir las palabras, recortar a 18 caracteres y agregar los dos dígitos del año de inicio. Si está tomado, se agrega `-2`, `-3`… hasta encontrar uno libre. "Vuelta a clases 2027" → `VUELTACLASES27`.
- **Por qué:** corto y legible para escribirlo en un mensaje de WhatsApp o en un anuncio; sin caracteres que se rompan en URL o que el teclado del cliente cambie (tildes, ñ, espacios).
- **Alternativas:** UUID o código aleatorio (ilegible para el cliente que lo escribe); permitir tildes (problemas de codificación y de comparación).

## R3. Unicidad, incluso de campañas eliminadas
- **Decisión:** índice único sobre `code` (ya en mayúsculas) en `marketing.campaign`, que incluye las filas con borrado lógico. La validación de la aplicación da el mensaje amigable y propone otro (MKT-01-E3); el índice cierra la carrera entre dos usuarios.
- **Por qué:** un código pudo circular en un anuncio aunque la campaña se haya eliminado; reutilizarlo atribuiría leads a la campaña equivocada (FR-002, FR-009).
- **Alternativas:** índice parcial solo sobre filas no eliminadas (permitiría reutilizar un código publicado).

## R4. Estados y reglas de edición
- **Decisión:** agregado `Campaign` con estados `BORRADOR`, `ACTIVA`, `PAUSADA`, `CERRADA`, más `wasActivated` (bool) y `deletedAt`. Reglas en el dominio: el código cambia solo si `!wasActivated`; nada cambia en `CERRADA`; eliminar solo si `BORRADOR` y `!wasActivated`; activar solo si `endDate >= hoy (America/Lima)`; pausar y cerrar exigen motivo. Bloqueo optimista con `version` (MKT-01-E20 → `409` con `ProblemDetail` `CAMPAIGN_VERSION_CONFLICT`).
- **Por qué:** cubre FR-003, FR-004, FR-005, FR-008 y FR-009 en un solo lugar sin Spring ni JPA (constitución III).
- **Alternativas:** máquina de estados con librería (Spring Statemachine): demasiado para cuatro estados.

## R5. Cierre automático diario
- **Decisión:** job programado a las 00:05 America/Lima que ejecuta el caso de uso de sistema `CloseExpiredCampaigns` (`@SystemOperation`). Hace un `UPDATE … SET status = 'CERRADA', status_reason = 'Fin de vigencia' WHERE status IN ('ACTIVA','PAUSADA') AND end_date < :hoy RETURNING id` y publica un evento por cada fila devuelta.
- **Por qué:** la actualización condicional es idempotente; si corre en dos réplicas (ADR-015), cada campaña se cierra y se notifica una sola vez, sin un candado distribuido ni dependencias nuevas.
- **Alternativas:** ShedLock (dependencia nueva sin necesidad); cerrar "al leer" (el aviso de E17 nunca saldría).

## R6. Enlace de clic a WhatsApp
- **Decisión:** `https://wa.me/<número E.164 sin "+">?text=<mensaje codificado en UTF-8 con percent-encoding>`. Mensaje por defecto: "Hola, vi su anuncio {CODIGO} y quiero más información". El mensaje es editable (máximo 500 caracteres) y debe contener el código como palabra completa; se guarda por campaña.
- **Por qué:** es el formato oficial de clic para chatear de WhatsApp y funciona igual en Android, iOS y web; el código dentro del texto es la señal de atribución que leerá RF-MKT-06.
- **Alternativas:** `api.whatsapp.com/send` (equivalente, más largo); acortadores (fuera de alcance, ocultan el destino).

## R7. Números de WhatsApp de la tienda
- **Decisión:** tabla `marketing.whatsapp_number` (número E.164, nombre visible, activo). En esta historia solo se lee (operación `listWhatsAppNumbers`); los números de cada entorno se cargan con el script de datos de `infra/` y su alta desde la interfaz llega con RF-MKT-03 (conexión con la API de WhatsApp, Sprint 4). El enlace guarda el número usado; si el número deja de estar activo, el detalle lo advierte (edge case de la spec).
- **Por qué:** la spec da por hecho que el número existe en la configuración; no se agrega una pantalla de administración que la spec no pide (constitución VIII).
- **Alternativas:** propiedad de configuración del backend (no permite elegir entre varios números ni advertir cambios); pantalla de alta ahora (alcance de otra historia).

## R8. Parámetros UTM
- **Decisión:** `utm_source` por canal (`whatsapp`, `facebook` para Messenger, `instagram`, `facebook` con `utm_content=lead_ads` para Meta Lead Ads, `tiktok`), `utm_medium=paid_social`, `utm_campaign=<código en minúsculas>`. Los valores en minúsculas evitan que las herramientas de analítica separen `CLASES27` de `clases27`; la atribución compara sin distinguir mayúsculas. Al construir la URL con destino se conservan los parámetros y el fragmento existentes y se reemplazan solo los `utm_*` repetidos.
- **Por qué:** convención estándar de Google Analytics y de los paneles de Meta y TikTok; FR-007 y MKT-01-E9/E10.
- **Alternativas:** código en mayúsculas en `utm_campaign` (las herramientas lo tratan como distinto si alguien lo escribe a mano en minúsculas).
- **Estado:** confirmado en la spec (MKT-01-E9 y FR-007) el 2026-12-04, tras `/speckit-analyze`. La URL de destino por defecto se guarda en la campaña; `getCampaignUtmLink` acepta otra en la consulta.

## R9. Productos y categorías promocionados
- **Decisión:** la campaña guarda ids de producto y de categoría como referencias opacas y los valida con `CatalogApi` (existencia y estado activo) al guardar. Como `catalog` llega en el Sprint 4, el selector de productos y categorías se implementa al final de la historia (US1 parte B), cuando la API pública del catálogo esté en `contracts/`; antes, las campañas se crean como generales (MKT-01-E5 ya lo permite).
- **Por qué:** no se accede a tablas de otro módulo (constitución III) y no se frena el piloto por el calendario de catálogo.
- **Alternativas:** copiar nombres de productos en la campaña (se desactualizan); esperar al catálogo para empezar la historia (retrasa H-M1).

## R10. Sucursales y filtro por sucursal
- **Decisión:** las sucursales se validan con `BranchApi` de `identity` (activas al agregarlas). La lista filtra por las sucursales del `AuthorizationContext` del usuario: ve una campaña si comparte al menos una sucursal con sus permisos `campaign:view` (MKT-01-E22).
- **Por qué:** RN-23 y la regla de filtro por sucursal de CLAUDE.md, con una campaña que abarca varias sucursales.
- **Alternativas:** campañas sin sucursal (incumple el filtro y el reparto de leads de RF-MKT-10).

## R11. Auditoría
- **Decisión:** el caso de uso publica `CampaignChanged` (tipo de cambio, antes, después, motivo, actor) por el outbox; `audit` lo registra con su hash encadenado; `notifications` escucha el cierre automático para avisar a quien creó la campaña.
- **Por qué:** mismo patrón que `ProfileChanged` (docs/02 §2.3); `marketing` no depende de `audit`.
- **Alternativas:** llamar a `AuditApi` en la transacción (acopla y bloquea si `audit` falla).

## R12. Dinero
- **Decisión:** `budget` como `Money` en soles (`BigDecimal`, escala 2, `HALF_EVEN` solo al mostrar); el contrato lo expresa como string decimal (`"3000.00"`) con moneda fija `PEN`.
- **Por qué:** constitución V; sin `double` en ninguna capa.

## R13. Pantallas web y componentes
- **Decisión:** tres vistas en `web/` (lista con filtros, formulario crear/editar, detalle con enlaces y acciones de estado) armadas con `ui`: tabla de datos, barra de filtros, campos de formulario, selector múltiple, insignia de estado, diálogo de confirmación con motivo y botón con permiso. Si `ui` no tiene un "campo de solo lectura con copiar", se agrega a `ui` con su historia de catálogo y pruebas (commit `feat(ui)`), no dentro de la pantalla.
- **Por qué:** constitución IX y RNF-23; el botón de copiar se reutilizará en leads y segmentos.
- **Alternativas:** implementar el copiar dentro de la pantalla (duplicación segura en otras pantallas de marketing).

## R14. Transiciones de estado repetidas
- **Decisión:** activar, pausar, reactivar y cerrar son idempotentes por estado: si la campaña ya está en el estado pedido, el caso de uso devuelve el detalle actual con 200, sin cambiar la versión ni publicar `CampaignChanged`. Ese chequeo va antes del de `If-Match`, así el reintento de una llamada que sí se aplicó (con la versión vieja) no termina en `CAMPAIGN_VERSION_CONFLICT`.
- **Por qué:** constitución VI (idempotencia en toda operación reintentable) y FR-003, sin agregar `Idempotency-Key` ni una tabla de claves a operaciones que ya son idempotentes por naturaleza.
- **Alternativas:** `Idempotency-Key` en cada transición (más infraestructura sin ganancia); responder 409 al reintento (obliga al cliente a recargar aunque el cambio se aplicó).

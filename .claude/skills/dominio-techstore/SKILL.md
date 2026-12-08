---
name: dominio-techstore
description: Reglas de negocio, glosario y convenciones del ERP TechStore (Perú) que todo código debe respetar - montos e IGV, garantías, unidades con IMEI, ventas y autenticación del vendedor, comisiones, contingencia y permisos. Úsala antes de diseñar o implementar cualquier historia, al revisar código de dominio o cuando dudes del significado de un término del negocio.
---

# Dominio TechStore

Fuente de verdad: `docs/01-especificacion-tecnica.md` (RF, RNF, CU, RN) y `docs/02-diseno-sistema.md`. Si esta skill y los documentos difieren, ganan los documentos: léelos y avisa de la diferencia. Léelos por índice: Grep del ID en `docs/indice-spec.md` y `Read` solo del rango de líneas que indica.

## Antes de escribir código
1. Ubica la historia en la especificación: requisito (`RF-XXX-nn`), caso de uso (`CU-nn`) y reglas (`RN-nn`) que aplican.
2. Ubica el módulo dueño (`docs/02-diseno-sistema.md` §2.1). Un módulo no lee tablas de otro.
3. Revisa los diagramas en `docs/uml/` que nombra la matriz de trazabilidad de la especificación.
4. Cita los identificadores (RF, CU, RN) en el PR y en el nombre de las pruebas cuando validen una regla.

## Dinero e impuestos
- Moneda base PEN; montos siempre `BigDecimal` (backend), `Long` en céntimos o `BigDecimal` (Kotlin), nunca `double`/`number` para calcular.
- Tipo `Money` del módulo `shared`; 2 decimales, redondeo `HALF_UP` salvo que la norma o el contador indiquen otra cosa (RNF-18).
- Precios de venta incluyen IGV 18 %: `gravada = round(total / 1.18, 2)`, `igv = total - gravada`. La suma de líneas es el total.
- Comisiones se calculan sobre el neto sin IGV (o margen bruto según la política).
- Zona horaria `America/Lima`; guarda instantes en UTC (`timestamptz`) y muestra en hora local.

## Productos, unidades y stock
- La variante (`catalog.variant`, «iPhone 15 128 GB negro») es lo que se vende y se cuenta: tiene código, precio y stock; los demás módulos guardan `variant_id`.
- `tracking_mode`: `NONE`, `SERIAL`, `IMEI` (uno) o `DUAL_IMEI` (dos). Una unidad serializada es un registro de `inventory_unit` con estado (`DISPONIBLE`, `RESERVADO`, `VENDIDO`, `EN_TRANSITO`, `EN_SERVICIO`…).
- Valida el IMEI con Luhn; reserva con `SELECT … FOR UPDATE` y vencimiento de 15 min (parámetro, RF-INV-08).
- `sales`, `purchasing` y `service` mueven el stock con `InventoryApi` en su misma transacción; `inventory` no escucha sus eventos (`docs/02` §2.1).
- Todo cambio de stock deja un `movement` (kárdex) con documento de origen, usuario y dispositivo.

## Ventas (CU-01, CU-02)
- Cada venta lleva `Idempotency-Key` (UUIDv7) para que reintentos no dupliquen.
- **Autenticación del vendedor (RF-SEC-13, RN-20, RN-21):** ninguna venta se confirma sin una verificación válida por cada vendedor atribuido. La verificación es de un solo uso, caduca a los 5 min y está ligada al `saleDraftHash`. Sin ella: `422 SELLER_VERIFICATION_REQUIRED`. El PIN nunca se dicta por voz ni se guarda en claro (Argon2id).
- Reparto entre vendedores suma 100 %. Corregir la atribución requiere `sale_seller:change` y mueve la comisión en el periodo actual.
- Descuentos sobre el límite del perfil: `403 REQUIRES_SUPERVISOR` y autorización CU-09.
- En contingencia la venta se registra local, con numeración de contingencia del bloque del dispositivo, y se sincroniza después sin perder la idempotencia.

## Garantías
- Tipos `SALE`, `SUPPLIER`, `REPAIR`; la política se copia (`policy_snapshot`) al crearla.
- `starts_on` = fecha de entrega; `ends_on` = inicio + meses de tienda + extensiones. El estado se calcula al leer (ADR-010).
- `warranty` reacciona a eventos (`SaleConfirmed`, `GoodsReceived`, `UnitReplaced`); nunca llama a `sales`. `service` llama a `WarrantyApi` para la cobertura, el reclamo y la garantía de reparación.

## Remuneraciones
- Esquemas `FIJO`, `PORCENTAJE`, `MIXTO`. Políticas de comisión versionadas e inmutables una vez publicadas.
- `commission_entry` es solo de inserción; devoluciones y anulaciones crean entradas negativas en el periodo actual. Un periodo `CERRADO` no se reabre.
- La comisión "ganada" solo incluye ventas confirmadas por el servidor; las de contingencia son "pendiente" (RN-22).
- Un vendedor solo ve su propia comisión (`commission:read:self`).
- La planilla legal (AFP/ONP, EsSalud, CTS, PLAME) está fuera del ERP: solo se exporta.

## Seguridad transversal
- Perfiles configurables (CU-19): el Administrador asigna a cada perfil módulos y acciones (`view`, `create`, `edit`, `delete`, `void`, `approve`, `export`, `print` y propias). Denegación por defecto; varios perfiles suman permisos y en límites rige el mayor (RN-23); `view` es requisito del resto (RN-24).
- Permisos de la forma `recurso:acción[≤límite]` (ver §3.2 del diseño), declarados en el catálogo del módulo dueño, nunca escritos sueltos; se verifican en la capa de aplicación, no solo en el controlador.
- El Administrador puede designar a otros usuarios para administrar perfiles (RF-SEC-20). Sin escalada (RN-28): el designado solo otorga lo que él tiene, en sus sucursales, nunca sobre sí mismo, y no designa a otros (`profile:delegate` es exclusivo del Administrador).
- "Eliminar" es borrado lógico de maestros sin movimientos; los documentos con efecto contable, tributario o de inventario se anulan (RN-27).
- Filtra por sucursal desde el `AuthorizationContext`.
- Toda acción sensible escribe en `audit` (hash encadenado).
- Operaciones sincronizadas desde contingencia se revalidan en el servidor como si fueran en línea.

## Textos de interfaz
- Español de Perú, oración normal (sin mayúsculas forzadas), verbos concretos ("Confirmar venta", no "Enviar").
- Sin "·" para unir metadatos ni flechas en botones (dirección visual v2, `docs/04-direccion-visual-v2.md`).

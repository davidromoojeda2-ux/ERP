# Research: Catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)

Fase 0 de `/speckit-plan`. Cada punto: decisión, por qué y alternativas. Base: `docs/02-diseno-sistema.md` §2, §3.2, §9 y §11.2, `docs/uml/02-componentes.puml`, ADR-008, ADR-009, ADR-014, ADR-015 y ADR-018.

## R1. Módulos dueños y dirección de la dependencia
- **Decisión:** `catalog` es dueño de categorías, marcas, atributos, productos, variantes, fotos, garantías, importación e historial del catálogo. `pricing` es dueño de listas, montos, tipo de cambio y cálculo. `catalog` usa la API pública de `pricing`; `pricing` guarda el id de la variante como dato opaco y no conoce `catalog`. `inventory` y, más adelante, `purchasing`, `sales` y `marketing` usan `catalog`; `catalog` no depende de ninguno de ellos.
- **Qué operación va en cada uno:** todo lo que necesita nombres, categorías o variantes junto al precio (ficha, tabla de precios, porcentaje, importación) entra por `catalog`, que llama a `PricingApi`. Las listas y el tipo de cambio entran por `pricing`.
- **Por qué:** es la flecha `CAT --> PRC` de `02-componentes`. La pantalla guarda el producto, sus precios y su garantía con un solo botón; si `pricing` dependiera de `catalog`, ese guardado quedaría repartido en varias llamadas con estados a medias, o habría un ciclo que `ApplicationModules.verify()` rechaza.
- **Alternativas:** `pricing` → `catalog` con la web haciendo varias llamadas (un producto podría quedar guardado sin sus precios); un solo módulo (contradice `docs/02` §2.1).

## R2. La variante es lo que se vende y se cuenta
- **Decisión:** `catalog.product` es el modelo («iPhone 15») y `catalog.variant` lo que tiene código, código de barras, precio y stock («128 GB negro»). Un producto sin variantes tiene una sola, «Única», sin valores de atributos. Los demás módulos que cuentan, venden o separan guardan `variant_id`: `inventory_unit`, `stock`, `stock_minimum`, `low_stock_alert`, `movement`, `sales.separation` y `reports.stock_suggestion`. Las campañas siguen apuntando al producto.
- **Efecto en otras historias:** `docs/02` §2.4 y §14, `uml/04-clases-dominio` y los documentos técnicos de la spec 003 pasan de `product_id` a `variant_id`. El comportamiento aprobado de CU-25 no cambia: su prototipo ya lista «Samsung Galaxy A55 5G 256 GB», que es una variante. En el carrito de CU-17 (research de la spec 001) la línea lleva `variantId`.
- **Por qué:** dos colores del mismo modelo tienen códigos y unidades distintas (spec, Key Entities y Assumptions).
- **Alternativas:** dejar el nombre `product_id` con un id de variante dentro (confunde a quien implemente); un producto por cada color (repite datos, fotos y garantía).

## R3. Cómo se forman las variantes
- **Decisión:** cada categoría tiene de 0 a 3 atributos en orden. La pantalla combina los valores encendidos de los atributos que tienen al menos uno. El servidor recibe la lista de variantes con sus valores y comprueba: al menos una variante activa al crear, hasta 100 por producto, como máximo un valor por atributo, sin combinaciones repetidas (`UNIQUE (product_id, combination_key)`) y atributos de la categoría actual en las variantes nuevas. `combination_key` son los ids de los valores ordenados; vacío para «Única».
- **Al editar:** una variante guardada que no llega en la lista queda inactiva, nunca se borra (RF-CAT-E15). Si vuelve la misma combinación, se reactiva la fila y recupera sus códigos. Cambiar los atributos de una categoría, o mover el producto, no toca las variantes guardadas.
- **Agregar o quitar un dato completo (RF-CAT-E59 y E60):** una variante guardada solo se apaga si se apaga uno de sus valores o su interruptor. Cuando se enciende un atributo que el producto no usaba, sus variantes toman el primer valor encendido; cuando se apaga el único valor que usaban, lo pierden. Una inactiva a la que le falta el dato lo toma al volver a encenderse. La web envía el `id` de la variante con sus valores nuevos. El servidor permite agregar o quitar el valor de un atributo, nunca cambiarlo por otro (422 `VARIANT_VALUE_CHANGED`), y rechaza una combinación que ya es de otra variante guardada. El id no cambia, así que stock, precios, códigos e historial siguen igual y no se publica `ProductStatusChanged`; se recalculan `label`, `combination_key` y la búsqueda.
- **Por qué:** con la regla anterior, encender «8 GB» en el iPhone 15 dejaba sus 9 unidades en variantes apagadas, sin poder venderse. Lo mostró el prototipo al agregar el tercer atributo.
- **Código propuesto (RF-CAT-E8):** lo arma la web (prefijo del nombre más una abreviatura de cada valor) y pregunta a `findTakenCodes` cuáles están ocupados; si lo están, agrega `-2`, `-3`… El servidor solo valida.
- **Alternativas:** que el servidor genere las combinaciones (no permitiría apagar una que no se vende).

## R4. Códigos únicos
- **Decisión:** índice único sobre `upper(sku)` y único parcial sobre `barcode`, sin excluir variantes inactivas ni productos eliminados. El código admite de 1 a 40 caracteres: letras, números, punto, guion, guion bajo y barra. El código de barras se guarda siempre con 13 dígitos; con 12 se antepone un cero y se comprueba el dígito de control. `findTakenCodes` dice de quién es cada código para el mensaje «Ya es de iPhone 15 128 GB negro.» (RF-CAT-E16); la violación del índice se traduce a `422` con el campo exacto.
- **Intercambiar códigos entre variantes del mismo producto:** el índice se revisa fila por fila, así que `UpdateProduct` primero deja un código provisional (su `id`, y vacío el de barras) en las variantes que cambian y después pone los definitivos, en la misma transacción. Sin esto, corregir dos códigos puestos al revés respondería «ya es de otra variante».
- **Por qué:** la consulta avisa al escribir y el índice cierra la carrera entre dos personas (RNF-29, última capa).
- **Vectores compartidos:** `contracts/examples/ean13.json` con códigos válidos, de 12 dígitos y con el último dígito mal; los corren las pruebas de Java y de TypeScript.

## R5. Categorías, marcas y nombres
- **Decisión:** la función SQL `catalog.fn_search_key(text)`, inmutable, quita espacios repetidos, pasa a minúsculas y cambia las letras con tilde y la ñ. Sostiene la columna generada `name_key`, con índices únicos: por padre en categorías, global en marcas y atributos, por atributo en valores. La profundidad máxima de dos niveles se valida en el dominio.
- **Categoría con productos o con otras dentro (RF-CAT-E35):** crear una categoría dentro de otra y asignar un producto toman primero el bloqueo de la fila de la categoría (`FOR UPDATE` y `FOR SHARE`), así las dos operaciones no se cruzan. Guardar un producto toma también `FOR SHARE` sobre su marca: si alguien la renombra a la vez, la búsqueda no se queda con el nombre anterior.
- **Control propuesto y dibujo:** la categoría guarda `default_tracking_mode` (Celulares propone dos IMEI, RF-CAT-E7) e `icon_key`. Una categoría nueva toma los de su padre; si no tiene padre, sin serie y el dibujo genérico. No se editan en pantalla: la spec no lo pide.
- **Datos iniciales:** las 11 categorías del prototipo, sus 7 atributos y sus valores llegan por migración. Las marcas las crea la tienda o la semilla de pruebas.

## R6. Guardar el producto completo de una vez
- **Decisión:** `createProduct` y `updateProduct` reciben datos, variantes y fotos, y dos partes opcionales: `prices` (exige `price:edit`) y `warranty` (exige `warranty_policy:edit`). Todo va en una transacción. Si llega una parte sin su permiso, responde 403 y no guarda nada (RF-CAT-E26). Al crear con `price:edit`, el precio Público de cada variante activa es obligatorio (RF-CAT-E10); sin ese permiso, el producto queda sin precio (RF-CAT-E11).
- **Por qué:** el prototipo tiene un solo «Guardar producto». La transacción toca el agregado `Product` y los montos de `pricing`, en contra de la guía de un agregado por transacción; se acepta porque las dos partes están en la misma base y un producto a medias confunde (plan, Complexity Tracking).
- **Reintento (RF-CAT-E12):** `Idempotency-Key` obligatoria al crear, guardada en `product.creation_key` con índice único, junto a la huella del contenido. La misma clave con el mismo contenido devuelve el producto ya creado; con otro contenido, 409 `IDEMPOTENCY_KEY_REUSED`.
- **Edición a la vez (RF-CAT-E18):** `If-Match` con `product.version`, que sube con cualquier cambio de datos, variantes, fotos o garantía propia; los precios se comparan con su `revision` (R7). El 409 `PRODUCT_VERSION_CONFLICT` lleva quién lo cambió y a qué hora.
- **Reintento de una edición:** antes de comparar `If-Match`, si lo que llega es igual a lo guardado, responde 200 sin cambios ni eventos, como en CU-25. Así, reintentar un guardado cuya respuesta se perdió no muestra un conflicto con uno mismo. Vale para productos, categorías, marcas, garantías, listas y tipo de cambio. Crear dos veces una categoría, una marca, un atributo o una garantía choca con su índice único y no duplica nada.
- **Alternativas:** una operación por parte (el botón único daría guardados parciales); guardar borradores en el servidor (otra máquina de estados sin pedido de la spec).

## R7. Precios: revisión por lista
- **Decisión:** tres listas fijas (`PUBLICO`, `MAYORISTA`, `WEB`). Cada lista tiene `version` (cambia con la moneda o el IGV) y `revision`, un contador que sube en cada guardado de precios. Todo guardado bloquea primero las filas de sus listas, en orden de código (`FOR UPDATE`), sube el contador y lo copia en cada precio que cambia.
- **Conflictos (RF-CAT-E49, FR-016, FR-029):** cada monto escrito a mano viaja con la `revision` que la persona vio (0 si no había precio). Cada porcentaje viaja con la `revision` de la lista en el momento de la revisión: si algún precio del alcance tiene una mayor, hubo un cambio. Si la lista cambió de moneda o de IGV, responde `PRICE_LIST_CHANGED`. En todos los casos es todo o nada, con los nombres de lo que cambió.
- **Por qué:** como los guardados de una lista van uno tras otro, el orden del contador es el orden real y no se escapa ningún cambio. Los precios los tocan pocas personas: la espera no se nota.
- **Alternativas:** `@Version` por precio (obliga a enviar miles de versiones en un cambio por porcentaje); comparar fechas (dos transacciones pueden confirmarse en otro orden).

## R8. Cambio por porcentaje
- **Decisión:** el cuerpo describe el cambio, no los montos: `adjustments[]` (hasta 10, en orden: lista o todas, categoría, marca, porcentaje con un decimal de 1 a 50, sube o baja, a enteros) y `changes[]` con lo escrito a mano después (hasta 500). `previewPriceChanges` calcula sin guardar y devuelve cuántos cambian, un ejemplo y todos los montos resultantes; la tabla los pinta encima de los guardados. `savePrices` recibe el mismo cuerpo, con la revisión y la cantidad que se vieron, vuelve a calcular y guarda.
- **Reglas:** parte del monto guardado; redondeo al céntimo con el medio hacia arriba y después, si se pide, al entero. No toca variantes sin precio en esa lista, variantes inactivas ni productos inactivos (RF-CAT-E48). Un resultado de 0 se marca y bloquea el guardado.
- **Por qué:** la persona trabaja con miles de precios y la tabla está paginada; enviar todos los montos pasaría de 2 MB y chocaría con el límite de cuerpo que inspecciona el WAF (ADR-018). El servidor hace la única cuenta que se guarda.
- **Reintento:** `Idempotency-Key` en `savePrices`, que es el id de `price_change_set`. Un reintento devuelve el resultado guardado; el porcentaje nunca se aplica dos veces.

## R9. Cálculo de montos
- **Decisión:** objeto de dominio `PriceMath` en `pricing`, con `BigDecimal`:
  - lo que paga el cliente = monto × (1.18 si la lista no incluye IGV y el producto es gravado) × (tipo de cambio si la lista va en dólares), con un solo redondeo al final: 760.00 × 3.742 × 1.18 = 3 355.83;
  - sin IGV en soles = monto × tipo de cambio si toca ÷ 1.18 si la lista incluye IGV y el producto es gravado;
  - ganancia = sin IGV en soles, redondeado al céntimo, menos costo; porcentaje sobre ese mismo monto sin IGV, redondeado al entero.
- **En la web:** la misma cuenta en `price-math.ts`, para mostrar el monto mientras se escribe. `contracts/examples/price-math.json` trae 1 000 casos calculados con Python (`decimal`), independientes de las dos versiones (SC-003).
- **Por qué:** la ganancia solo se muestra, así que el servidor no la calcula ni la envía; envía el costo, y solo a quien puede verlo (RF-CAT-E54).

## R10. Vender: qué se puede y a cuánto
- **Decisión:** `CatalogApi.quoteForSale(variantId, listCode, fecha)` devuelve moneda, monto, si incluye IGV, tipo de cambio y total en soles con IGV, o uno de estos errores: `VARIANT_INACTIVE`, `VARIANT_WITHOUT_PRICE` (falta el precio Público, aunque tenga Mayorista) o `EXCHANGE_RATE_MISSING`. La usarán `sales` (Sprint 9) y las herramientas del bot (stream H).
- **Por qué:** una sola regla para RF-CAT-E21, FR-012, FR-013 y SC-005. La venta guarda los dos montos (RN-12); esta historia entrega el cálculo.

## R11. Tipo de cambio
- **Decisión:** una fila por día de America/Lima en `pricing.exchange_rate`, de 1.000 a 9.999 con hasta tres decimales. `setExchangeRate` solo acepta la fecha de hoy en Lima: una pantalla abierta desde ayer recibe `EXCHANGE_RATE_ONLY_TODAY`. Corregir el de hoy exige `If-Match`. `getPricingSettings` devuelve las listas, el de hoy si existe y los dos anteriores, que muestra el prototipo.
- **Por qué:** FR-013 y RN-12. El rango evita un 37.42 escrito por error.

## R12. Garantía
- **Decisión:** `catalog.warranty_policy` con `scope` y `target_id`, única por destino; reemplaza a `product.warranty_policy_id`. `WarrantyResolver` busca en orden: producto, marca, categoría y la categoría donde está. `CatalogApi.warrantyFor(variantId)` devuelve la política que vale y su origen, para que `warranty` guarde su copia al vender (Sprint 11).
- **Quitar la del producto:** en la ficha, encender «Usar la garantía de…» borra la política del producto y lo deja en el historial. Quitar la de una marca o una categoría no está en la spec; se cambian sus meses.
- **Días para «por vencer»:** la ficha no los pide; al crear la del producto se copian de la garantía que heredaba, o 30.

## R13. ¿El producto ya se usó?
- **Decisión:** columna `catalog.product.used_at`. Quien crea el primer movimiento o documento con una variante llama a `CatalogApi.markUsed(variantIds)` en su misma transacción; solo escribe si está vacía, así que las ventas siguientes no compiten por la fila. Cambiar el control de cada unidad y eliminar exigen `used_at IS NULL` sobre la fila bloqueada (FR-008, FR-020, RN-27).
- **Por qué:** `catalog` no depende de `inventory`, la regla vale antes de que exista inventario (nada está usado) y no hay carrera entre eliminar y el primer ingreso.
- **Alternativas:** preguntar a `inventory` (ciclo entre módulos); un evento (llega tarde: se podría eliminar un producto recién recibido).

## R14. Activar, desactivar, eliminar y recuperar
- **Decisión:** `status` `ACTIVO` o `INACTIVO` en el producto, `active` en la variante y `deleted_at` en el producto. Se elimina solo inactivo y sin uso. Recuperar lo devuelve inactivo, con `product:delete`. `ProductStatusChanged` lleva `productId`, `active` y `variantIds`, las variantes cuyo estado de venta cambió de verdad, también cuando solo se apaga un color. `inventory` cierra o evalúa los avisos de esas variantes (CU-25 R7).
- **Dónde se recupera:** con «Ver inactivos» encendido, quien tiene `product:delete` ve al final los eliminados con el botón «Recuperar». Está en la vista `lista-eliminados` del prototipo (tarea T005), aprobada el 2026-12-07.
- **Unidades que quedan (RF-CAT-E36):** `getProductStock` de `inventory` trae además `companyUnits`, el total de la empresa, solo para quien tiene `product:edit`: desactivar afecta a todas las sucursales.

## R15. Búsqueda
- **Decisión:** columna `variant.search_text` (nombre, marca, categoría y su padre, valores, código y código de barras, pasados por `fn_search_key`), con índice GIN de `pg_trgm`. La función `catalog.fn_refresh_search(uuid[])` la recalcula al guardar un producto y al renombrar una marca o una categoría. Cada palabra buscada debe estar en el texto (`LIKE`, unidas con Y). El resultado es una fila por producto con la variante que coincide. Un texto de 12 dígitos busca también con el cero delante.
- **Paginación:** por página con total, como CU-25, porque el prototipo muestra «1 a 10 de 19» y deja pasar de página.
- **Por qué:** «iphone azul» mezcla nombre y color (RF-CAT-E1); RNF-01 pide p95 < 300 ms con 50 personas y SC-002 menos de 1 s. Se prueba con `EXPLAIN` y 5 000 productos.
- **Alternativas:** búsqueda de texto completo en español (no encuentra partes de un código); Elasticsearch (otro servicio para 5 000 productos).

## R16. Importar
- **Decisión:** dos pasos en el servidor. `createProductImport` recibe el archivo (hasta 5 MB y 5 000 filas), lo lee y guarda cada fila ya revisada en `catalog.product_import_row`: `NUEVA`, `ACTUALIZA` o `RECHAZADA`. `confirmProductImport` recibe `updateExisting`, vuelve a revisar contra la base y guarda todo lo correcto en una sola transacción; lo que cambió entretanto pasa a rechazado. Confirmar dos veces devuelve el mismo resultado. Solo confirma quien subió el archivo; se borra a los 7 días.
- **El interruptor «Actualizar los productos que ya existen»** está en la revisión, no antes de subir: apagarlo muestra las filas `ACTUALIZA` como «El código ya existe» sin volver a subir. Actualizar exige además `product:edit`, por la misma razón que FR-022.
- **Una fila es una variante.** La plantilla trae: Código, Producto, Marca, Categoría, una columna por atributo existente, Control, Impuesto, Código de barras, Precio Público, Precio Mayorista y Precio Web. Las filas con el mismo producto, marca y categoría forman un solo producto. Marca, categoría o valor que no existe es un error de la fila. Un código nuevo para un producto que ya existe se agrega como variante si se actualiza, y si no sale como «El producto ya existe». Una celda vacía no borra nada. Una fila que actualiza puede completar un dato que le falta a la variante, no cambiar uno por otro: sale como «El código es de otra variante» (R3). Web vacío toma el Público.
- **Sin `price:edit` (RF-CAT-E43):** las columnas de precio se ignoran y la revisión lo dice; el permiso se comprueba otra vez al confirmar.
- **Lectura segura:** Apache POI por eventos, con límite de expansión del ZIP y sin fórmulas (se usa el valor guardado); Commons CSV con coma o punto y coma, en UTF-8 o Windows-1252. El archivo de filas por corregir escribe como texto lo que empiece con `=`, `+`, `-` o `@`. La ruta queda fuera de la inspección del cuerpo del WAF (ADR-018).
- **Alternativas:** proceso en segundo plano con consulta de avance (5 000 filas toman segundos, no minutos; se revisa si la prueba de rendimiento pasa de 20 s); un guardado por fila (dejaría la lista a medias si se corta).

## R17. Fotos
- **Decisión:** la web reduce cada foto a 1 600 px antes de subirla, lo que además quita la ubicación que guardan los celulares. `uploadProductPhoto` acepta JPG, PNG o WebP de hasta 5 MB, comprueba el tipo por el contenido y guarda el archivo en el almacenamiento S3 (ADR-022) por el puerto `PhotoStorage`. El producto enlaza hasta 8 fotos en orden al guardar. `getProductPhoto` la sirve por el BFF, con `nosniff` y caché privada. Un job diario borra las que nadie enlazó en 24 horas.
- **Por qué:** FR-023; el almacenamiento S3 ya está en la arquitectura (`02-componentes`, `CAT --> S3`). La caché evita volver a bajar la misma foto.
- **Alternativas:** enlaces firmados de S3 (expone otro servicio); guardar imágenes en PostgreSQL (hace crecer los respaldos).

## R18. Historial y auditoría
- **Decisión:** `catalog.change_log` y `pricing.price_change` se escriben en la misma transacción del cambio, con persona, hora, antes, después y motivo. `getProductHistory` junta los cambios del producto, sus precios (vista publicada `pricing.pub_price_change`), los de las listas y los de garantía de su marca y su categoría desde que existe el producto (SC-007). Cada registro guarda el nombre de la persona en ese momento (R22). Sin motivo, la pantalla dice «Sin motivo» (RF-CAT-E58).
- **Auditoría:** eventos `CatalogChanged` y `PricingChanged` por el outbox; un cambio masivo se parte en eventos de hasta 500 precios con el mismo `changeSetId`.
- **Por qué:** el historial es parte de la pantalla y debe verse al guardar; la auditoría encadenada tiene otro permiso (`audit:read`) y llega por evento.

## R19. Costo, ganancia y stock (Sprint 5)
- **Decisión:** dos operaciones de `inventory`, que ya depende de `catalog`. `getProductStock` (`product:view`) devuelve unidades por variante en las sucursales de la persona. `listVariantCosts` (`product_cost:view`) devuelve el costo sin IGV por variante, filtrado por producto, categoría o marca.
- **Cálculo del costo (FR-025):** promedio de lo que costaron las unidades en stock de toda la empresa (`unit_cost` de las unidades disponibles o reservadas; `avg_cost` ponderado por cantidad en los productos sin serie); si no quedan, el costo del último ingreso; si nunca hubo, la variante no aparece en la respuesta y la pantalla dice «Sin costo aún».
- **Precios bajo el costo (RF-CAT-E53):** la web cruza los montos de `previewPriceChanges` con los costos y los cuenta. Quien no tiene el permiso no recibe ningún costo.

## R20. Permisos
- **Decisión:** `CatalogModule` (`catalog/infrastructure/config`) declara el módulo Catálogo del paquete Básico (`BASIC`, ADR-028), con `product:view`, `product:create`, `product:edit`, `product:delete`, `product:export`, `product_cost:view` y `warranty_policy:edit`. `price:edit` se define en `PricingPermissions`, que lo exige en sus casos de uso, y `CatalogModule` lo incluye en el módulo Catálogo: un módulo del menú necesita un permiso «ver» y `pricing` no tiene uno propio. Ninguno es sensible, como en el prototipo de perfiles (RF-SEC-18). El catálogo es de toda la empresa, así que basta tener el permiso en alguna sucursal; el filtro por sucursal se aplica solo al stock.
- **Cambio de permiso en un minuto (RF-CAT-E56):** lo da el contexto de autorización del Sprint 3, que se lee en cada solicitud: rige desde la siguiente (`docs/02` §3.2).

## R21. Lo que el prototipo suma antes de construir
- **Estado:** dibujados y aprobados el 2026-12-07.
- **Decisión:** la tarea T005 actualiza `web-catalogo.html` con cuatro detalles y los aprueba una persona antes de las pantallas que los usan: agregar un valor en el paso de variantes (RF-CAT-E13), los tres atributos de la categoría, el aviso de que los precios no se cargarán al importar sin permiso (RF-CAT-E43) y los eliminados con «Recuperar» (RF-CAT-E38).
- **Por qué:** la spec ya los define y la pantalla sigue al prototipo (RNF-23). El backend no espera por esto.

## R22. Puesta al día antes de construir (2026-12-29)
Esta historia se planeó el 2026-12-07, antes de construir `identity`, `audit` y los paquetes. El comportamiento de `spec.md` no cambia; esto precisa cómo se construye.

| Tema | Antes | Ahora |
|---|---|---|
| Migraciones | `V<n>` en una sola carpeta | `V<yyyyMMddHHmm>__…` en `db/migration/<módulo>/` |
| Vistas que leen otros módulos | `v_…` | `pub_…`: lo exige `CrossSchemaArchTest` |
| Permisos | Semilla de `identity` | Los declara el código y `identity` los guarda al arrancar (specs/007 R4). El módulo se publica con US1, su primera operación: antes, el Administrador vería en Perfiles acciones que no hacen nada |
| Rutas | `/catalog`, `/pricing`, `/inventory` | Con `/api` delante: el prefijo decide la cadena de seguridad (ADR-004) |
| Errores 409, 428 y 422 | Un manejador por módulo | Los traduce `channels/security`; los módulos solo lanzan `BusinessException` |
| Quién lo cambió, en un 409 | Objeto con id y nombre | Solo el nombre, como en el resto del contrato |
| Eventos de auditoría | `actorUserId` y `area` | `actor` (persona, nombre, canal y equipo) y `kind`, como los de `identity` |
| Nombres en el historial | API de usuarios de `identity`, que no existe | Se guarda el nombre junto al id, igual que en la auditoría |
| Persistencia | Entidades JPA | `JdbcClient`, como los almacenes de `identity` |
| Puertos, propiedades y librerías | Todos en la base | Cada uno llega con el primer caso de uso que lo usa (principio VIII): S3 con las fotos (US2); Excel y CSV con la importación (US8) |
| Declaración del módulo | En `catalog/api` | En `catalog/infrastructure/config/CatalogModule.java`, porque `api` solo puede usar `shared` (`LayerRulesTest`); en `api` quedan los códigos de los permisos |
| Quién y qué cambió en un evento | Tipos de `identity` | `Actor` y `FieldChange` pasan a `shared/event`, por la misma regla |
| Reglas de arquitectura | `CatalogArchTest` | Las pruebas generales ya revisan todos los módulos; no se copian |
| Componentes de la web | Angular Material | SCSS propio con Angular CDK dentro de `ui` (ADR-020) |

- **Motivo opcional:** `Reason` del contrato es obligatorio (CU-19). El catálogo usa `OptionalReason` (FR-028).
- **Páginas:** los listados siguen con número de página y total (R15), como `listUsers`.
- **Orden de entrega:** contrato en un PR, base del servidor en otro y la base de la web (T023, T030, T031) después, para no cruzarse con las historias abiertas de CU-19.

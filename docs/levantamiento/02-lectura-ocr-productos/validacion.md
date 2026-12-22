# Validación: lectura con la cámara para identificar y registrar productos

**Estado:** aprobada el 2026-12-22 por la persona responsable del proyecto. El texto vigente está en `docs/01` §3.14, CU-26 y RN-43 a 45.

## Requisitos
| ID | Texto propuesto | Fuente | Prioridad y sprint | Resultado |
|---|---|---|---|---|
| RF-DOC-01 | La app debe leer con la cámara el IMEI, la serie o el código del producto: primero el código de barras y, si falta o no se puede leer, el texto impreso (OCR). La lectura ocurre en el dispositivo y sin conexión, y siempre se puede escribir a mano. | H-01 | S, 16 | Acepta |
| RF-DOC-02 | Con el dato leído, el sistema debe buscar en este orden: unidad registrada, código de barras o código de la variante, y marca y modelo. Si hay una coincidencia, muestra el producto; si hay varias, la persona elige; si no hay, ofrece registrar uno nuevo a quien tenga permiso. | H-01 | S, 16 | Acepta |
| RF-DOC-03 | El sistema debe validar lo leído como si se hubiera escrito: IMEI de 15 dígitos con Luhn y serie o IMEI sin repetir (RF-INV-03). Una serie leída como texto se muestra junto a su imagen para que la persona la compare. | H-01 | S, 16 | Acepta |
| RF-DOC-04 | Al registrar un producto nuevo, el sistema debe rellenar los campos que reconozca en la etiqueta o caja: marca, modelo, atributos de la categoría (color, memoria), código de barras, y serie o IMEI. Lo que no reconozca o lea con duda queda marcado para completar; nunca se inventa un valor. | H-02 | S, 17 | Acepta |
| RF-DOC-05 | Antes de guardar, el sistema debe mostrar todos los campos leídos, editables, y un botón «Confirmar y guardar». Al pulsarlo, los campos obligatorios vacíos o inválidos se marcan en rojo con su frase y no se guarda nada hasta corregirlos. | H-03 | S, 16 | Acepta |
| RF-DOC-06 | El sistema debe leer documentos de compra (factura, boleta o guía) y extraer proveedor, RUC, número, fecha, productos, cantidades, costos y series si aparecen; compararlos con la orden de compra y mostrar las diferencias antes de confirmar. | H-04 | S, 17 | Acepta |
| RF-DOC-07 | El sistema debe registrar en auditoría quién confirmó, cuándo, desde qué dispositivo, y qué campos se leyeron, se corrigieron o se escribieron a mano. | H-03 | S, 16 | Acepta |
| RF-DOC-08 | El sistema debe leer el XML de la factura electrónica del proveedor cuando exista, y usar el OCR solo si no lo hay. | Propuesta del equipo | S, 17 | Acepta |

## Reglas
| ID | Regla |
|---|---|
| RN-43 | Ningún dato leído por la cámara o desde un documento crea ni cambia productos, unidades, stock o cuentas por pagar hasta que una persona con el permiso de esa acción lo confirme. |
| RN-44 | El costo de un documento de compra nunca se usa como precio de venta. Un producto creado por lectura queda sin precio y no se vende hasta que alguien con `price:edit` lo fije (RF-CAT-12). |
| RN-45 | La marca y el modelo deducidos de un IMEI nuevo son una sugerencia: la variante (color, memoria) la elige o confirma la persona. |

## CU-26 Identificar o registrar un producto con la cámara
- **Actor:** Almacenero o Comprador; el Cajero, solo para identificar.
- **Precondición:** sesión iniciada en la app. Para registrar unidades o productos, el permiso correspondiente.
- **Flujo principal:**
  1. La persona apunta la cámara a la etiqueta, la caja o la pantalla del equipo.
  2. La app lee el código de barras o, si no puede, el texto.
  3. El sistema valida el dato y busca el producto.
  4. Si la unidad ya está registrada, muestra el producto, su estado y su historial. Fin.
  5. Si es una unidad nueva de un producto conocido, propone la variante y rellena la serie o los IMEI.
  6. La persona revisa, corrige y pulsa «Confirmar y guardar».
  7. El sistema vuelve a validar en el servidor, guarda y deja constancia en auditoría.
- **Alternos:**
  - 2a. No se puede leer: ofrece repetir o escribir a mano.
  - 3a. IMEI inválido: avisa y no continúa con ese dato.
  - 3b. Varias coincidencias: la persona elige.
  - 5a. El producto no está en el catálogo: con `product:create`, abre el registro con los campos reconocidos ya llenos; sin ese permiso, avisa que lo debe crear el Comprador.
  - 6a. Faltan datos: los marca en rojo y no guarda.
  - 6b. La persona cancela: no se guarda nada.
- **Requisitos:** RF-DOC-01 a 05 y 07, RF-INV-02 y 03, RF-CAT-02, RNF-29.

Las unidades nuevas entran al stock por una recepción (CU-04) o un ajuste aprobado (RF-INV-04 y 07), para que el kárdex conserve su documento de origen.

## Decisiones tomadas con la aprobación
| # | Decisión |
|---|---|
| 1 | Se construye en la Fase 2 (Sprints 16 y 17). No se adelanta la identificación por IMEI o serie. |
| 2 | Crea productos nuevos solo quien tenga `product:create`; hoy, el perfil Comprador (RF-CAT-12). |
| 3 | La foto de una etiqueta no se guarda. La de un documento de compra se guarda como sustento. |

## Pendientes
| # | Pregunta | Propuesta | Responsable | Fecha |
|---|---|---|---|---|
| 1 | ¿Cuánto tiempo se guarda la foto de un documento de compra? | Por validar | Contador | Antes del Sprint 16 |
| 2 | ¿Se puede crear un producto nuevo sin conexión? | La lectura funciona sin conexión, pero el código único lo decide el servidor (RNF-29) | Arquitecto | Antes del Sprint 16 |
| 3 | ¿Con qué motor se lee y de dónde sale la marca y el modelo de un IMEI nuevo? | OCR en el dispositivo y una tabla propia que aprende de cada unidad confirmada, sin servicio externo | Arquitecto, en un ADR | Antes del Sprint 16 |
| 4 | ¿Qué tasa de lectura correcta se exige? | Fijarla con las muestras reales del paso 2 del plan | Persona responsable del proyecto | Antes del Sprint 16 |

## Aprobación
Requisitos, reglas y CU-26 aprobados por la persona responsable del proyecto el 2026-12-22.

# Hallazgos: lectura con la cámara para identificar y registrar productos

| ID | Fuente (técnica, cargo, fecha) | Hallazgo literal o cifra | Tipo | Requisito afectado | Estado |
|---|---|---|---|---|---|
| H-01 | Conversación, persona responsable del proyecto, 2026-12-22 | «Se desea que el lector OCR ayude a identificar el producto mediante la lectura del IMEI/serie, entre otros.» | Necesidad | RF-INV-10, RF-CAT-08, RF-DOC-01 a 03 | Nuevo |
| H-02 | Conversación, persona responsable del proyecto, 2026-12-22 | «Cuando se inventaré nuevos productos el lector OCR ayude a ingresar los datos según el campo.» | Necesidad | RF-CAT-02, RF-DOC-04 | Nuevo |
| H-03 | Conversación, persona responsable del proyecto, 2026-12-22 | «El respensable verifica y guarda los datos mediante un boton de confirmacion.» | Regla | RF-DOC-05, RN-43 | Confirma la «validación humana» de `docs/01` §3.13 |
| H-04 | Conversación, persona responsable del proyecto, 2026-12-22 | Pregunta si el proyecto contempla «leer los datos de productos desde documentos (facturas, boletas)» | Necesidad | RF-DOC-06 | Confirma `docs/01` §3.13 |

## Interpretación, por validar
- «Entre otros» se entiende como código de barras del producto, código de modelo y texto de la etiqueta.
- «Inventariar nuevos productos» puede ser agregar unidades de un producto conocido o crear uno que no está en el catálogo. La propuesta cubre ambos.
- «El responsable» se entiende como quien tenga el permiso de la acción, no un cargo fijo (ADR-014).

# Plan de levantamiento 02: lectura con la cámara para identificar y registrar productos

## Objetivo y alcance
- **Qué habilita:** pasar la fila «Documentos, OCR, extracción» de `docs/01` §3.13 a requisitos con ID, listos para una historia.
- **Qué cubre:** identificar un producto leyendo su IMEI, serie o código; rellenar los campos al registrar productos nuevos; leer documentos de compra; revisión y confirmación por el responsable.
- **Qué queda fuera:** la lectura del DNI (ADR-017), los asientos contables y el asistente interno (Sprints 18 y 19).

## Lo que ya se sabe
| Fuente | Qué dice | Hueco |
|---|---|---|
| `docs/01` §3.13 y §7.2 | OCR en el Sprint 16; extracción, comparación con la OC y validación humana en el Sprint 17 | Sin requisitos con ID, caso de uso ni prototipo |
| RF-PUR-05, CU-04, RF-POS-03 | IMEI y series se capturan con escáner | Qué hacer si el código de barras falta o está dañado |
| RF-INV-03 | IMEI de 15 dígitos con Luhn, y serie o IMEI únicos | Las series no siempre tienen dígito de control |
| RF-INV-10 | Historial de una unidad por serie o IMEI | Solo sirve si la unidad ya está registrada |
| RF-CAT-01, 02, 09 y 12; spec 004 | El catálogo se llena a mano o con Excel/CSV | No hay registro de productos desde la app |
| ADR-017 | OCR en el propio dispositivo para el DNI, desde el Sprint 9 | No decide el OCR de etiquetas ni de documentos |

## Límite que condiciona el diseño
Un IMEI o una serie no siempre dice qué producto es:

| Lo que se lee | Qué permite saber |
|---|---|
| IMEI o serie de una unidad registrada | El producto exacto y su historial |
| IMEI de una unidad nueva | Sus primeros 8 dígitos (TAC) señalan marca y modelo, no de forma fiable el color ni la memoria. Hace falta una tabla propia o un servicio externo |
| Serie de una unidad nueva | Nada por sí sola: cada fabricante usa su formato |
| Código de barras del producto (EAN o UPC) | La variante, si ese código ya está en el catálogo |
| Texto de la caja o etiqueta | Marca, modelo, color y memoria, si están impresos |

## Interesados
| Cargo | Interés | Influencia | Conocimiento | Técnica |
|---|---|---|---|---|
| Persona responsable del proyecto | Registrar más rápido y con menos errores | Alta | Alto | Validación de `validacion.md` |
| Almacenero | Recibir e inventariar | Media | Alto | Observación en una recepción real |
| Comprador | Crear productos y revisar facturas | Media | Alto | Entrevista |
| Cajero | Ubicar el producto en el mostrador | Baja | Medio | Prueba con el prototipo |

## Pasos
| Paso | Resultado | Quién |
|---|---|---|
| 1 | Respuestas a las preguntas abiertas de `validacion.md` | Persona responsable del proyecto |
| 2 | Fotos de al menos 30 etiquetas y 10 facturas reales, sin datos de clientes, para medir la lectura | Almacenero y Comprador |
| 3 | Requisitos aceptados en `docs/01` | `analista-requisitos` |
| 4 | ADR del motor de lectura | `arquitecto` |
| 5 | Prototipo en `prototipos-v2/app/` | `ux-designer` |

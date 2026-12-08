# Dirección visual v2 — TechStore (skill frontend-design)

| Campo | Valor |
|---|---|
| Versión | 2.4 (reemplaza la dirección visual v1; en 2.1, colores de placa y dibujos por categoría; en 2.2, colores de canal y termómetro del interés; en 2.3, la caja: la boleta como camino, fotochecks y medios de pago; en 2.4, formas suaves) |
| Fecha | 3 de diciembre de 2026 |
| Prototipos | `prototipos-v2/` (enlaces de Figma en `docs/README.md`) |
| Documentos relacionados | `01-especificacion-tecnica.md`, `02-diseno-sistema.md` §8 (app) y §9 (web) |

## Brief
- **Tema:** tienda de celulares, laptops y componentes con taller de reparación, en Lima.
- **Público:** cajeros de pie con un lector en la mano y clientes esperando; almaceneros escaneando cajas; técnicos de mostrador; gerencia.
- **Tarea principal:** identificar una unidad física (IMEI o serie) y saber al instante qué se puede hacer con ella: venderla, cuánta garantía le queda y en qué estado está su reparación.

## Por qué cambiar la v1
La v1 era el kit genérico de SaaS: barra lateral de pizarra oscura, Inter, tarjetas idénticas redondeadas con sombra, cuatro KPI en fila y metadatos unidos con "·". Funcionaba, pero podría ser cualquier producto.

## Concepto: el mundo de la etiqueta técnica
El vocabulario sale de lo que hay físicamente en la tienda: la **placa verde de circuito** (máscara de soldadura), la **etiqueta amarilla** de precio y advertencia, la **etiqueta de serie/IMEI** pegada en la caja y la **regla de corte** del mostrador del técnico.

## Tokens
| Nombre | Hex | Uso |
|---|---|---|
| Máscara | `#1E4D3B` | Barra lateral, barras superiores, acción principal |
| Máscara profunda | `#123328` | Texto sobre amarillo, estados presionados |
| Etiqueta | `#F5C532` | Lo que requiere atención: escaneo activo, garantía por vencer, modo contingencia |
| Antiestática | `#E9EDEA` | Fondo de trabajo (gris frío, no crema) |
| Papel | `#FFFFFF` | Tablas, ticket |
| Tinta | `#1A2421` | Texto |
| Falla | `#B83A2B` | Vencida, errores |
| Cobalto | `#2D5BA6` | En reclamo / en servicio |
| Placa petróleo | `#146C78` | Categoría Computadoras |
| Placa cobre | `#8A5A33` | Categoría Accesorios |
| Placa violeta | `#68478D` | Categoría Audio |

Las placas de circuito también se fabrican en otros colores: cada categoría principal lleva uno (Celulares usa Máscara). Solo identifican la categoría, siempre con su dibujo y su nombre, y nunca indican un estado.

**Leads (2.2, `web-leads.html`):** cada canal lleva el color con que la gente lo reconoce, siempre con su dibujo: WhatsApp `#1B7F45`, Messenger `#2563C9`, Instagram `#B32C77`, TikTok `#1A2421` y formulario `#55605B`. El interés se lee en un termómetro, siempre con su palabra: caliente `#B4471F`, tibio `#94661A` y frío `#2D5BA6`. En una conversación, el cliente va en cobalto, el vendedor en máscara y el bot en antiestática con su dibujo.

**Caja (2.3, `pos-venta.html`):** cada medio de pago lleva su color, siempre con su dibujo y su nombre: efectivo en Máscara, tarjeta en Cobalto, Yape o Plin en Placa violeta y transferencia en Placa petróleo. Vendedores y supervisores se reconocen por su fotocheck, con foto y nombre, nunca por un círculo con iniciales.

**Tipografía:** una sola familia, **Barlow** (de origen en la señalética vial californiana, legible a distancia). Se usa en dos anchos:
- **Barlow Semi Condensed** (SemiBold/Bold) para números, IMEI, precios, títulos y días restantes; cabe más dígitos en poco ancho.
- **Barlow** (Regular/Medium) para el texto corrido y las etiquetas.
- Escala: 12 / 14 / 16 / 20 / 28 / 44 / 72. En la caja, de 16 a 72, y 112 solo para el vuelto y los montos que se escriben.

**Forma:** radios jerárquicos y no uniformes: 2 px para datos y etiquetas (como etiquetas impresas), 8 px para controles táctiles y 0 px para superficies de layout. Sin sombras decorativas; la separación es por tono de fondo y reglas de 1 px.

## Formas suaves (2.4, aprobadas el 2026-12-08)
Pedido del negocio (2026-12-08): menos letras, más orden y contornos redondos, con los mismos colores. La pantalla modelo es `app-mis-leads.html`. Una pantalla usa estas formas cuando enlaza `compartido/base.css` y `compartido/base.js`; las demás siguen con la forma de arriba hasta que se migren.

| Pieza | Regla |
|---|---|
| Botones, etiquetas y campos de escribir | Píldora. Un solo botón verde largo por pantalla |
| Tarjetas y hojas | Radio de 28 px, sin contorno ni sombra |
| Dibujos y fotos | Radio de 16 a 18 px; línea fina de un solo grosor |
| Botones de solo dibujo | Círculo de 52 px o más, con nombre para el lector de pantalla |
| Listas | Filas con línea fina, sin una caja por fila |
| Campos de un formulario | Contorno `#77837D`, para que se vea dónde escribir |

1. **Una caja por pantalla:** solo lo más importante va en caja. Lo demás es lista, y el espacio separa.
2. **Amarillo solo para lo urgente:** 5 minutos o menos, sin internet, un pago por llegar, una garantía por vencer, una campaña en su última semana o la línea de hoy.
3. **Dibujo sin palabra solo si todos lo conocen:** volver, llamar, buscar, enviar, agregar y más opciones. Lo que cobra, borra o cierra lleva su palabra. El menú de la app muestra el nombre solo del módulo abierto.
4. **Nada importante se esconde por ahorrar letras:** modelo exacto, precio, plazo y estado se quedan.
5. **Letra:** Barlow en un solo ancho, de 15 px como mínimo.
6. **Conversación:** cliente en blanco a la izquierda; vendedor en verde y bot en verde suave a la derecha, con su nombre. Sin caras.

Plantillas para migrar el resto:

| Plantilla | Para qué | Pantalla modelo |
|---|---|---|
| Lista | Elegir a quién o qué atender | Mis leads |
| Línea de tiempo | Fechas que se cruzan | Campañas (aprobada el 2026-12-08) |
| Ficha | Todo sobre una unidad o un cliente | Garantía en la app (aprobada el 2026-12-08) |
| Número | Un monto grande y su avance | Comisiones |
| Paso a paso | Una pregunta por pantalla | Venta en caja |

Cada pantalla modelo se aprueba antes de migrar las de su plantilla. En la caja y en las tablas del ERP web se usa menos espacio vacío.

## Layout
```
ERP web
┌────┬───────────────────────────────────────────────────────────┐
│riel│ Garantías                      [ Escanea o escribe IMEI… ] │
│verde│ 86 vencen en los próximos 30 días   ▇▇▇▇▇▇▇▇▇▇▆▆▃ (reparto)│
│     ├──────────────────────────────────────────┬────────────────┤
│     │ tabla: unidad | cliente | regla 12 meses │ ETIQUETA       │
│     │ ─────────────────────────────────────── │ amarilla con   │
│     │ cada fila lleva su regla con la marca    │ días restantes │
│     │ de "hoy"                                 │ (la unidad     │
│     │                                          │ seleccionada)  │
└─────┴──────────────────────────────────────────┴────────────────┘

POS tablet (2.3): la barra es la impresora y la boleta es el camino
┌──────────────────────────────────────────────────────────────┐
│ barra verde: caja, cajera, internet (amarilla si no hay)     │
├─┬────────────────┬───────────────────────────────────────────┤
│ │ ✓ productos    │ una sola pregunta                         │
│ │ ✓ cliente      │                                           │
│ └∨∨∨∨∨∨∨∨∨∨∨∨∨∨∨∨┘ lo que se toca o se lee, en grande        │
│ [paso actual    >                                            │
│   lo que falta     │                                         │
│ ────────────────                                             │
│ total grande       [opcional]                 [lo que sigue] │
└──────────────────────────────────────────────────────────────┘
```
Todo alineado a la izquierda; los números se alinean a la derecha en tablas y tickets.

## Principios
1. **Un solo elemento memorable: la regla de garantía.** Doce marcas, una por mes, con lo transcurrido relleno y una aguja en "hoy". Aparece en la tabla (pequeña) y en la etiqueta (grande). Todo lo demás es sobrio.
2. **El amarillo significa "mira aquí"**, nunca decora. En contingencia, toda la barra superior se vuelve amarilla: el cambio de modo es imposible de ignorar.
3. **Escanear primero.** El campo de escaneo es el control más grande de cada pantalla operativa.
4. **El ticket parece un ticket.** El carrito es la vista previa de lo que se imprimirá. En la caja, la boleta crece con cada paso terminado y se corta al entregar.
5. **Texto en minúscula de oración**, sin etiquetas en mayúsculas, sin "·" para unir metadatos, sin flechas en botones.

## Revisión frente al brief (antes de construir)
- *Fondo crema + serif + terracota* → descartado; el fondo es un gris frío antiestático.
- *Kit de tarjetas SaaS* → reemplazado: no hay fila de 4 KPI; hay una frase con el número clave y una barra de reparto. Paneles separados por reglas y tonos, sin sombras.
- *Verde oscuro + acento brillante* podría parecerse al patrón "oscuro + acento ácido"; se corrige usando el verde como máscara de circuito sobre fondo claro (no fondo negro) y un amarillo cálido de etiqueta impresa, no un neón.
- *Monoespaciada para datos* → se usa la semicondensada de la misma familia.
- *Numeración 01/02/03* → no se usa: la única secuencia real son los estados de la orden de servicio, que se muestran como carriles.

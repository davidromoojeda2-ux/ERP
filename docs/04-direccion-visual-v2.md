# Dirección visual v2 — TechStore (skill frontend-design)

| Campo | Valor |
|---|---|
| Versión | 2.4 (reemplaza la dirección visual v1; en 2.1, colores de placa y dibujos por categoría; en 2.2, colores de canal y termómetro del interés; en 2.3, la caja: la boleta como camino, fotochecks y medios de pago; en 2.4, una regla para toda la lista, la repisa del taller y la wincha) |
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

**Tiempo y lugar (2.4, por aprobar):** cada pantalla usa un objeto de la tienda para responder su pregunta.
- **Una regla para toda la lista** (`web-garantias.html`, `web-campanas.html`): una aguja de «hoy» cruza las filas y cada barra llega hasta su fecha. No se repite una regla por fila.
- **La repisa** (`web-servicio.html`): los equipos están dibujados en el lugar donde se encuentran. Amarillo, con sus días, el que lleva más de 7.
- **La wincha** (`app-garantia.html`): la garantía se mide con una cinta que sale del equipo, con una marca por mes.
- **La colilla** (`app-comisiones.html`): cada venta es un corte de papel con lo que ganó el vendedor.
- **La etiqueta que se llena**: al recibir un equipo o crear una campaña, cada respuesta aparece en la etiqueta de la derecha.
- En los gráficos, lo vendido va lleno, lo que falta va rayado y la meta es una marca, siempre con su leyenda.

**Tipografía:** una sola familia, **Barlow** (de origen en la señalética vial californiana, legible a distancia). Se usa en dos anchos:
- **Barlow Semi Condensed** (SemiBold/Bold) para números, IMEI, precios, títulos y días restantes; cabe más dígitos en poco ancho.
- **Barlow** (Regular/Medium) para el texto corrido y las etiquetas.
- Escala: 12 / 14 / 16 / 20 / 28 / 44 / 72. En la caja, de 16 a 72, y 112 solo para el vuelto y los montos que se escriben.

**Forma:** radios jerárquicos y no uniformes: 2 px para datos y etiquetas (como etiquetas impresas), 8 px para controles táctiles y 0 px para superficies de layout. Sin sombras decorativas; la separación es por tono de fondo y reglas de 1 px.

## Layout
```
ERP web
┌────┬───────────────────────────────────────────────────────────┐
│riel│ Garantías                      [ Escanea o escribe IMEI… ] │
│verde│ [86 vencen pronto] 1 248 vigentes  7 en el taller          │
│     ├──────────────────────────────────────────┬────────────────┤
│     │ equipo y cliente │hoy  5  10  15  20  25 │ ¿TIENE         │
│     │ parlante         │▇▇▇ 7 días             │ GARANTÍA?      │
│     │ celular          │▇▇▇▇▇▇▇▇ 18 días       │ días que le    │
│     │ laptop           │▇▇▇▇▇▇▇▇▇▇ 22 días     │ quedan y regla │
│     │                                          │ por meses      │
└─────┴──────────────────────────────────────────┴────────────────┘

POS tablet (2.3, por aprobar): la barra es la impresora y la boleta es el camino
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
1. **Un solo elemento memorable: la regla de garantía.** Una marca por mes, con lo transcurrido relleno y una aguja en "hoy". Aparece en la ficha del equipo y, en la lista, como una sola regla para todos. Todo lo demás es sobrio.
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

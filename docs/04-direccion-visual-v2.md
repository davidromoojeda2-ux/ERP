# Dirección visual v2 — Tech Solutions (skill frontend-design)

| Campo | Valor |
|---|---|
| Versión | 2.9 (reemplaza la dirección visual v1; en 2.1, colores de placa y dibujos por categoría; en 2.2, colores de canal y termómetro del interés; en 2.3, la caja: la boleta como camino, fotochecks y medios de pago; en 2.4, formas suaves; en 2.5, formas suaves en todas las pantallas y un solo ancho de letra; en 2.6, la marca Tech Solutions: logo, gris grafito en lugar del verde y el amarillo de la marca; en 2.7, el botón apagado hasta completar y una regla por campo; en 2.8, colores con jerarquía: menú amarillo, encabezado grafito, tres acentos y dibujos de las listas en gris; en 2.9, los desplegables y el aviso de resultado) |
| Fecha | 28 de diciembre de 2026 |
| Prototipos | `prototipos-v2/` (enlaces de Figma en `docs/README.md`) |
| Documentos relacionados | `01-especificacion-tecnica.md`, `02-diseno-sistema.md` §8 (app) y §9 (web) |

## Brief
- **Tema:** tienda de celulares, laptops y componentes con taller de reparación, en Lima.
- **Público:** cajeros de pie con un lector en la mano y clientes esperando; almaceneros escaneando cajas; técnicos de mostrador; gerencia.
- **Tarea principal:** identificar una unidad física (IMEI o serie) y saber al instante qué se puede hacer con ella: venderla, cuánta garantía le queda y en qué estado está su reparación.

## Por qué cambiar la v1
La v1 era el kit genérico de SaaS: barra lateral de pizarra oscura, Inter, tarjetas idénticas redondeadas con sombra, cuatro KPI en fila y metadatos unidos con "·". Funcionaba, pero podría ser cualquier producto.

## Concepto: el mundo de la etiqueta técnica
El vocabulario sale de lo que hay físicamente en la tienda: la **carcasa gris** de los equipos, la **etiqueta amarilla** de precio y advertencia, la **etiqueta de serie/IMEI** pegada en la caja y la **regla de corte** del mostrador del técnico. La **placa verde de circuito** se queda como color de la categoría Celulares.

## Marca (2.6, aprobada el 2026-12-21)
El negocio se llama **Tech Solutions**: es el nombre que ven las personas en pantallas, documentos, avisos y comprobantes. TechStore queda solo como nombre interno del código (paquetes, repositorios y el realm de ingreso).

- **Ícono:** un celular derecho con su canto a la vista: marco gris grafito, pantalla amarilla, cámara arriba y barra de inicio abajo. Se lee como un objeto que se toma con la mano.
- **Nombre:** «TECH» en Barlow SemiBold y «SOLUTIONS» en Barlow Regular, en una línea y del mismo gris. En negativo, TECH va en blanco y SOLUTIONS en amarillo.
- **Archivos:** `prototipos-v2/compartido/marca/` (logo, negativo, ícono, ícono en una tinta, ícono de app, favicon y PDF para imprenta). Se generan desde `tools/marca/marca.html` con `python tools/marca/exportar_marca.py`; no se editan a mano.
- **Variantes:** sobre blanco o gris claro, el logo en color; sobre grafito, el negativo; para grabar, bordar o sellar, el ícono en una tinta; en la app y como favicon, el ícono solo.
- **Espacio y tamaño:** alrededor del logo queda libre al menos el ancho de la pantalla del celular. El logo completo se usa desde 140 px de ancho; por debajo va solo el ícono, que se reconoce desde 16 px.
- **No se hace:** cambiar los colores, inclinar o deformar el ícono, separar el canto del celular, poner el logo en color sobre amarillo ni escribir el nombre con otra letra.

## Tokens
| Nombre | Hex | Uso |
|---|---|---|
| Grafito | `#4A4A4C` | Encabezado, acción principal y opción marcada (con texto blanco, 8,8 a 1) |
| Grafito profundo | `#2E2E30` | Texto sobre amarillo, módulo abierto en el menú y botones secundarios del encabezado |
| Grafito suave | `#E6E6E7` | Fondo de lo secundario |
| Etiqueta | `#F4C711` | El amarillo de la marca: menú, monto principal, acción principal del encabezado, cinta sin internet y logo |
| Etiqueta suave | `#FDF3C4` | La fila o la tarjeta elegida |
| Antiestática | `#ECECED` | Fondo de trabajo (gris neutro, no crema) |
| Papel | `#FFFFFF` | Tablas, ticket |
| Tinta | `#1F1F21` | Texto |
| Tinta suave | `#5B5B5F` | Texto secundario (6,8 a 1 sobre blanco) |
| Rojo | `#D92D20` | Relleno: ya venció, no hay stock, error (con texto blanco, 4,8 a 1) |
| Ámbar | `#F57C00` | Relleno: vence hoy, por vencer, por reponer, por aprobar (con texto Tinta, 6,1 a 1) |
| Verde | `#00805A` | Relleno: cobrar, pagar, entregar dinero y paso terminado (con texto blanco, 5 a 1) |
| Falla | `#B42318` | El rojo de las letras y de los contornos |
| Cobalto | `#2D5BA6` | En reclamo / en servicio |
| Placa verde | `#1E4D3B` | Categoría Celulares y pago en efectivo |
| Placa petróleo | `#146C78` | Categoría Computadoras |
| Placa cobre | `#8A5A33` | Categoría Accesorios |
| Placa violeta | `#68478D` | Categoría Audio |

Las placas de circuito también se fabrican en otros colores: cada categoría principal lleva uno (Celulares usa Placa verde). Solo se usan en las piezas grandes, como la tarjeta del producto o el botón para elegir la categoría, siempre con su dibujo y su nombre. Nunca indican un estado ni pintan el dibujo de una fila (§ Jerarquía del color).

### Jerarquía del color (2.8, aprobada el 2026-12-26)
Pedido del negocio: las pantallas se veían monótonas y todo pesaba lo mismo. Cada color tiene ahora un solo trabajo, y lo que más importa lleva color entero.

| Se lee | Color | Dónde |
|---|---|---|
| 1.º | Rojo, ámbar o verde enteros | Un estado que pide algo o el botón que mueve dinero |
| 2.º | Amarillo entero | El monto principal, uno por pantalla, y el menú |
| 3.º | Grafito | El encabezado y la acción principal |
| 4.º | Amarillo suave | La fila elegida, con su dibujo en amarillo entero |
| 5.º | Blanco y grises | Todo lo demás; un estado normal («Vigente», «Activo») va en gris |

- **Rojo = ya pasó o falta; ámbar = está por pasar; verde = cobrar, pagar o terminado.** El amarillo no dice cómo está un dato.
- **Un estado va siempre con su palabra o su dibujo,** nunca solo con el color.
- **El ámbar no ocupa superficies grandes,** porque compite con el amarillo: un aviso va en blanco con contorno ámbar y su «!». El error sí va en rojo entero.
- **Nunca** letras amarillas ni ámbar sobre blanco: no se leen.
- **Menú del ERP web:** conserva su forma ovalada, separado del borde; amarillo, con el módulo abierto en Grafito profundo. En la app, el módulo abierto es una píldora amarilla.
- **Encabezado:** grafito, con la misma curva que el menú. Lo que se escribe o se elige va en blanco; lo secundario, en Grafito profundo; la acción principal, en amarillo. Si la ficha de la derecha ya pide una decisión, el botón del encabezado pasa a Grafito profundo. En la app, la hora, el título y el buscador forman un solo bloque grafito.
- **Caja:** encabezado grafito; en la boleta, lo hecho lleva su marca verde, el paso de ahora va en amarillo suave y el total en amarillo. El botón que cobra, recibe el pago o confirma la venta va en verde.
- **Asistencia y calendarios:** ámbar para lo que falta resolver y rojo para la falta. El día o la hora de ahora va en Tinta, porque no es un estado.
- **Sin internet:** cinta amarilla con rayas grafito, pegada al encabezado. En la caja, el encabezado entero pasa a ser la cinta.
- **Dibujo de una fila:** línea grafito sobre un cuadro gris claro, igual en todas las listas del ERP web, la app y la caja. Solo la fila elegida lleva el cuadro amarillo. Si la fila ya es gris, el cuadro va en blanco. Así el color de la lista queda para los estados.
- El color de la categoría va solo en las piezas grandes. Los del canal y del medio de pago no cambian: identifican, no avisan.

**Leads (2.2, `web-leads.html`):** cada canal lleva el color con que la gente lo reconoce, siempre con su dibujo: WhatsApp `#1B7F45`, Messenger `#2563C9`, Instagram `#B32C77`, TikTok `#1F1F21` y formulario `#5B5B5F`. El interés se lee en un termómetro, siempre con su palabra: caliente `#B4471F`, tibio `#94661A` y frío `#2D5BA6`. En una conversación, el cliente va en cobalto, el vendedor en grafito y el bot en antiestática con su dibujo.

**Caja (2.3, `pos-venta.html`):** cada medio de pago lleva su color, siempre con su dibujo y su nombre: efectivo en Placa verde, tarjeta en Cobalto, Yape o Plin en Placa violeta y transferencia en Placa petróleo. Vendedores y supervisores se reconocen por su fotocheck, con foto y nombre, nunca por un círculo con iniciales.

**Tipografía:** una sola familia, **Barlow** (de origen en la señalética vial californiana, legible a distancia), en un solo ancho:
- Regular y Medium para el texto; SemiBold para títulos, precios y lo que hay que leer primero. No se usa Bold.
- 15 px como mínimo. En la caja, 16 px como mínimo, y 88 px solo para el vuelto y los montos que se escriben.
- Los números que se comparan en columna llevan cifras del mismo ancho.

**Forma:** la de «Formas suaves». Sin sombras decorativas; la separación es por tono de fondo, espacio y líneas de 1 px.

## Formas suaves (2.4, aprobadas el 2026-12-08)
Pedido del negocio (2026-12-08): menos letras, más orden y contornos redondos, con los mismos colores. La pantalla modelo es `app-mis-leads.html`.

El 2026-12-15, a pedido del negocio, pasaron a estas formas **todas** las pantallas que faltaban (2.5). Los pasos, los permisos y los montos son los mismos. Tres ajustes acompañan la forma: en garantías, «Avisar al cliente por WhatsApp» pasó a «Enviar constancia» (ADR-010); «Cerrar sesión» está en Mi cuenta, y las partes de Inventario se eligen con pestañas arriba. Toda pantalla enlaza `compartido/base.css` y `compartido/base.js`.

| Estado | Pantallas |
|---|---|
| Aprobadas el 2026-12-08 | `app-mis-leads.html`, `app-garantia.html`, `app-inventario.html`, `web-campanas.html` y `web-inventario.html` |
| Aprobadas con esta forma el 2026-12-15 | Web: garantías, servicio técnico, stock mínimo, catálogo, leads, acceso, perfiles, usuarios y Mi cuenta. App: acceso, PIN, comisiones y proyecciones. Caja: `pos-venta.html` |

| Pieza | Regla |
|---|---|
| Botones, etiquetas y campos de escribir | Píldora. Un solo botón principal por pantalla: grafito, o verde si cobra, paga o entrega dinero |
| Tarjetas y hojas | Radio de 28 px, sin contorno ni sombra |
| Dibujos y fotos | Radio de 16 a 18 px; línea fina de un solo grosor, grafito sobre gris claro en las filas |
| Botones de solo dibujo | Círculo de 52 px o más, con nombre para el lector de pantalla |
| Listas | Filas con línea fina, sin una caja por fila |
| Campos de un formulario | Contorno `#7A7A7E` (4,3 a 1 sobre blanco), para que se vea dónde escribir |
| Desplegables (pedido el 2026-12-28) | La lista abierta es blanca, con el radio y el contorno del campo y filas de 44 px o más; la opción elegida va en Etiqueta suave, con letra fuerte y su visto. Es una regla global: `web/libs/ui/src/_desplegable.scss` en la web y `compartido/base.css` en los prototipos. Siempre es el `<select>` del navegador; el que no permite darle estilo (Firefox, por ahora) muestra su lista normal |

1. **Una caja por pantalla:** solo lo más importante va en caja. Lo demás es lista, y el espacio separa.
2. **Ámbar para lo que está por pasar** (5 minutos o menos, vence hoy, una garantía por vencer, una campaña en su última semana) **y rojo para lo que ya pasó** (venció, llegó tarde, no hay). El amarillo queda para la marca, el monto principal y sin internet (ver «Jerarquía del color»).
3. **Dibujo sin palabra solo si todos lo conocen:** volver, llamar, buscar, enviar, agregar y más opciones. Lo que cobra, borra o cierra lleva su palabra. El menú de la app muestra el nombre solo del módulo abierto.
4. **Nada importante se esconde por ahorrar letras:** modelo exacto, precio, plazo y estado se quedan.
5. **Letra:** Barlow en un solo ancho, de 15 px como mínimo.
6. **Conversación:** cliente en blanco a la izquierda; vendedor en grafito y bot en grafito suave a la derecha, con su nombre. Sin caras.
7. **Crear o agregar algo corto abre un modal:** el título dice qué se agrega, lleva uno o pocos campos, el botón de la acción y «Cancelar», y si algo falta lo dice sin cerrarse. Nunca se abre un campo en medio de la página. Si se puede agregar a varios grupos, como almacenamiento, color y memoria, es un solo modal con una pestaña por grupo, y lo escrito se conserva al cambiar de pestaña. Lo largo, como crear un producto, va paso a paso en su propia pantalla.
8. **Botón apagado y campos en rojo (pedido el 2026-12-22 y ampliado el 2026-12-26):** vale para todo campo que se llena o se elige, en la web, la app y la caja.
   - **El botón de guardar o seguir sigue apagado** hasta que todo está completo y cada campo cumple su regla; ahí se enciende solo. Apagado es hueco, con borde punteado; encendido, lleno. Así no se confunde con «Cancelar».
   - **Cada campo dice la regla que no cumple:** contorno en Falla (`#B42318`) y, debajo, una frase que dice qué hacer («El DNI tiene 8 números.»). Sale al dejar un campo que se escribió mal, nunca mientras se escribe por primera vez, y al corregir se quita o dice lo que todavía falta.
   - **Si tocan el botón apagado,** se marcan todos los campos que faltan y el cursor va al primero. Por eso no se usa `disabled`, sino `aria-disabled`: el botón se puede tocar y el lector de pantalla lo anuncia apagado.
   - Lo escrito se conserva, el color nunca va sin su frase y un campo opcional vacío no se marca.
   - El botón sí va con `disabled` cuando no hay cambios que guardar, no hay internet o falta el permiso. En la caja, donde se escribe con el teclado de la pantalla, el monto sale en rojo con su frase.
   - En los prototipos lo hace `compartido/base.js`: `data-pide` (la frase si está vacío), `data-formato` (la regla de lo escrito) y `vigilar` (lo que depende de otros datos). Si la pantalla ya arma la lista de lo que falta, usa `esperar` de `compartido/taller.js`, que se comporta igual. Modelo: «Crear usuario» en `web-usuarios.html` (RNF-29).
9. **Aviso de resultado (pedido el 2026-12-28, RNF-30):** un aviso flotante cuenta algo que ya pasó y se va solo. Si la persona tiene que leer, corregir o decidir algo, no va ahí.

   | Situación | Dónde se dice | Ejemplo |
   |---|---|---|
   | Se hizo | Aviso flotante | «Perfil guardado.» |
   | Se hizo y se puede revertir | Aviso flotante con «Deshacer» | «Pediste Audífonos JBL Tune 520BT.» |
   | Se rechazó algo a propósito | Aviso flotante | «Ajuste rechazado. El stock no cambió.» |
   | Información breve que no pide nada | Aviso flotante | «Se está preparando tu archivo.» |
   | No se pudo hacer | Franja roja que se queda, con qué hacer | «No se guardó. Vuelve a intentar.» |
   | Un dato está mal | En rojo, junto al campo (regla 8) | «El DNI tiene 8 números.» |
   | Falta el permiso | No se muestra el botón, o «Sin acceso» | |
   | Hay que confirmar antes | Ventana con la pregunta | «¿Apagar este perfil?» |
   | Sin internet | Cinta amarilla, mientras dure | |

   - **Un solo estilo:** Grafito profundo, el visto en Etiqueta, letra blanca y, si lleva botón, en Etiqueta. No hay versión roja ni ámbar.
   - **Abajo y al centro;** si ahí hay botones, sale encima de ellos. Uno a la vez: el nuevo reemplaza al anterior.
   - **Una frase corta** con lo que se hizo y a qué. Un solo botón: «Deshacer» o el paso que sigue.
   - **No sale si ya se ve el resultado,** como al encender un interruptor o al abrir lo que se acaba de crear.
   - **«Deshacer» es un atajo:** lo mismo se puede corregir desde la pantalla. No se ofrece al anular una venta u otro documento, cambiar permisos ni dar de baja a alguien.
   - En la web es `ts-toaster`; en los prototipos web, `.hecho` de `compartido/base.css`.

Reglas por campo; el servidor revisa lo mismo y decide (`docs/02` §11.2):

| Campo | Regla |
|---|---|
| Usuario | 3 a 30 letras sin tilde, números, punto o guion; sin espacios y sin repetir |
| Nombre de una persona | Nombre y apellido, solo letras, hasta 80 (falta en el contrato: hoy acepta cualquier texto) |
| Nombre de perfil, categoría o marca | Hasta 60, sin repetir aunque cambien las mayúsculas o las tildes |
| Correo | Completo, hasta 254; sin repetir entre usuarios |
| Celular | 9 números y empieza con 9 |
| DNI, RUC, IMEI | 8, 11 y 15 números; RUC e IMEI con su dígito de control |
| Contraseña y PIN | 8 caracteres o más sin el usuario; 6 números sin seguidos ni repetidos |
| Código de producto | Letras, números, punto, guion o barra, hasta 40, sin repetir |
| Garantía | Tienda, 0 a 24 meses; fabricante, 0 a 60; por vencer, 1 a 90 días |
| Precios, límites y minutos | Solo números, dentro de su rango |
| Campaña | Código de 4 a 20 letras, números o guion, sin repetir; fechas reales y el fin después del inicio; página con `https://` |
| Motivo | Obligatorio donde se pide, hasta 300 letras |

Plantillas para una pantalla nueva:

| Plantilla | Para qué | Pantalla modelo |
|---|---|---|
| Lista | Elegir a quién o qué atender | Mis leads |
| Línea de tiempo | Fechas que se cruzan | Campañas (aprobada el 2026-12-08) |
| Ficha | Todo sobre una unidad o un cliente | Garantía en la app (aprobada el 2026-12-08) |
| Número | Un monto grande y su avance | Comisiones (aprobada el 2026-12-15) |
| Paso a paso | Una pregunta por pantalla | Venta en caja (aprobada el 2026-12-15) |

En la caja y en las tablas del ERP web se usa menos espacio vacío.

## Layout
```
ERP web: fondo gris, menú amarillo, encabezado grafito y paneles blancos
  ╭────╮ ╭ Garantías ──────────────── ( Escanea o escribe IMEI ) ╮
  │ T  │  86 vencen en los próximos 30 días
  │ ⌂  │  ╭─────────────────────────────────╮ ╭──────────────╮
  │ ▣  │  │ unidad    cliente    lo que le  │ │ la unidad    │
  │(■) │  │                      queda      │ │ elegida y    │
  │ ◇  │  │ ─────────────────────────────── │ │ su única     │
  │    │  │ filas con línea fina            │ │ acción gris  │
  │ yo │  │                                 │ │              │
  ╰────╯  ╰─────────────────────────────────╯ ╰──────────────╯

POS tablet: la boleta es el camino
   Caja 2, Centro  cajera                            ● En línea     (toda amarilla si no hay internet)
  ╭──────────────────╮  una sola pregunta
  │ ✓ productos      │
  │ ✓ cliente        │  lo que se toca o se lee, en grande
  │ (paso actual)    │
  │   lo que falta   │
  │ ──────────────── │
  │ total grande     │  ( opcional )            ( lo que sigue )
  ╰──────────────────╯
```
Todo alineado a la izquierda; los números se alinean a la derecha en tablas y tickets.

## Principios
1. **Un solo elemento memorable: la regla de garantía.** Doce tramos, uno por mes, con lo que queda pintado: se vacía como una batería, sin aguja. En la tabla va pequeña; en la ficha y en la app, la misma idea es un anillo con los días. Todo lo demás es sobrio.
2. **Cada color tiene un trabajo**, nunca decora: amarillo ubica (menú, monto principal, lo elegido), grafito ordena y rojo, ámbar y verde avisan. En contingencia, toda la barra superior se vuelve amarilla: el cambio de modo es imposible de ignorar.
3. **Escanear primero.** El campo de escaneo es el control más grande de cada pantalla operativa.
4. **El ticket parece un ticket.** El carrito es la vista previa de lo que se imprimirá. En la caja, la boleta crece con cada paso terminado.
5. **Texto en minúscula de oración**, sin etiquetas en mayúsculas, sin "·" para unir metadatos, sin flechas en botones.

## Revisión frente al brief (antes de construir)
- *Fondo crema + serif + terracota* → descartado; el fondo es un gris frío antiestático.
- *Kit de tarjetas SaaS* → reemplazado: no hay fila de 4 KPI; hay una frase con el número clave y una barra de reparto. Paneles separados por reglas y tonos, sin sombras.
- *Oscuro + acento brillante* podría parecerse al patrón "oscuro + acento ácido"; se corrige usando el grafito de la marca sobre fondo claro (no fondo negro) y el amarillo cálido de etiqueta impresa, no un neón, siempre con texto oscuro encima.
- *Monoespaciada para datos* → se usa la misma Barlow, con cifras del mismo ancho.
- *Numeración 01/02/03* → no se usa: la única secuencia real son los estados de la orden de servicio, que se muestran como carriles.

# Feature Specification: Stock mínimo y avisos de stock bajo (CU-25, Sprint 6)

**Feature Branch**: `feat/cu-25-stock-minimo` (carpeta `specs/003-cu-25-stock-minimo`)

**Created**: 2026-12-05

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-05, junto con el prototipo `web-stock-minimo.html`, incluidos los supuestos de borrador de OC en el Sprint 7, ventas y separaciones probadas cuando existan sus módulos, parámetros de horario y plazo para toda la empresa y envío de push construido en esta historia si aún no existe. El 2026-12-29 la misma persona decidió que el correo es opcional (especificación 009, decisión 5): cambian la historia 3, FR-009 y SC-003, y se agrega CU-25-E34.

**Input**: User description: "Historia CU-25 parte del Sprint 6 (RF-INV-09, RN-41): el responsable de reposición de cada sucursal (permiso stock_minimum:edit) fija el stock mínimo por producto y sucursal; cuando el disponible de la sucursal (almacenes de tienda y depósito menos unidades separadas; sin reservas de carrito) llega al mínimo o baja de él, se abre un aviso de stock bajo y se envía un push en la app a quienes tengan stock_alert:receive en esa sucursal, una sola vez por caída (horario de push 08:00 a 21:00; fuera de él, un push agrupado a las 08:00); a las 08:00 se envía un resumen diario por correo (no se envía si está vacío); el aviso se cierra solo cuando el disponible supera el mínimo; el responsable puede dejar de reponer o reanudar un producto en la sucursal; listados de solo lectura "Stock bajo" (con borrador de orden de compra) y "Sin movimiento" (más de 90 días, parámetro, sin avisos). Las sugerencias según las ventas (RF-INV-11) quedan para el Sprint 14 en otra spec."

**Cubre**: RF-INV-09; CU-25 pasos 1 (sin la columna de sugerencia), 2 (fijar o ajustar el mínimo a mano), 3, 4 (sin las sugerencias), 6 y 7, y alternos 3a, 3b y 3c; RN-41; RN-42 en la parte de dejar de reponer y reanudar a mano; RN-23 y RN-24 (permisos), RF-SEC-15 (catálogo de permisos del módulo Inventario); diseño en `docs/02` §14.1, §14.2, §14.3, §14.5 y §14.6; diagrama `docs/uml/18-secuencia-stock-bajo.puml`. Prototipo: `prototipos-v2/web/web-stock-minimo.html`.

**Por qué**: hoy nadie se entera de que un producto se está agotando hasta que un cliente lo pide y no hay. Un mínimo por sucursal y un aviso a tiempo, sin repetirlo en cada venta, permiten reponer antes del quiebre de stock sin llenar de notificaciones a quien las recibe.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `CU-25-E<n>` que cada prueba debe citar. Datos de ejemplo: sucursales Miraflores (almacenes "Tienda Miraflores", "Depósito Miraflores" y "Servicio técnico Miraflores") y San Isidro; productos "Samsung Galaxy A55 5G 256 GB" (con IMEI) y "Cargador Samsung 25 W USB-C" (sin serie); comprador Jorge Ramos (`stock_minimum:edit`, `stock_alert:view` y `stock_alert:receive` en Miraflores y San Isidro); supervisora Lucía Torres (`stock_alert:view` y `stock_alert:receive` en Miraflores); almacenero Pedro Huamán (`stock_minimum:view` y `stock_alert:view` en Miraflores, sin `stock_alert:receive`). Hora: America/Lima.

### User Story 1 - Fijar el stock mínimo de un producto en la sucursal (Priority: P1)

Jorge abre Inventario › Stock mínimo, elige la sucursal Miraflores y ve, por producto, el disponible, el mínimo vigente y si la reposición está activa. Escribe el mínimo de un producto y lo guarda. El cambio queda auditado.

**Why this priority**: sin un mínimo no hay aviso. Es la base del resto de historias de CU-25.

**Independent Test**: fijar el mínimo de un producto, verlo en la lista con su disponible, cambiarlo desde dos sesiones a la vez y comprobar el conflicto, la validación y la auditoría.

**Acceptance Scenarios**:

1. **CU-25-E1** **Dado** que Jorge tiene `stock_minimum:edit` en Miraflores y el Galaxy A55 no tiene mínimo, **Cuando** fija el mínimo en 5 y guarda, **Entonces** la lista muestra el Galaxy A55 con mínimo 5, la reposición activa y su disponible, y la auditoría registra a Jorge, la hora, la sucursal, el producto y el cambio de "sin mínimo" a 5.
2. **CU-25-E2** **Dado** que Pedro solo tiene `stock_minimum:view` en Miraflores, **Cuando** abre Inventario › Stock mínimo, **Entonces** ve la lista sin el control para editar el mínimo; y si su sesión envía igual un cambio de mínimo, el servidor lo rechaza por falta de permiso y no cambia nada.
3. **CU-25-E3** **Dado** que Jorge y otra persona con `stock_minimum:edit` abren el mínimo del Galaxy A55 en Miraflores, **Cuando** la otra persona guarda 8 y después Jorge guarda 6, **Entonces** el cambio de Jorge se rechaza con un aviso de que el mínimo cambió, la pantalla le muestra el valor 8 y no se sobrescribe nada.
4. **CU-25-E4** **Dado** el formulario del mínimo, **Cuando** Jorge escribe -1, 2.5 o un texto, **Entonces** el sistema rechaza el valor: el mínimo es un número entero mayor o igual que 0.
5. **CU-25-E5** **Dado** que el Galaxy A55 tiene disponible 4 en Miraflores y no tiene mínimo, **Cuando** Jorge fija el mínimo en 5, **Entonces** se abre en ese momento un aviso de stock bajo y se envía el push según la User Story 2.
6. **CU-25-E6** **Dado** que el Galaxy A55 tiene un aviso abierto en Miraflores con disponible 4 y mínimo 5, **Cuando** Jorge cambia el mínimo a 0, **Entonces** el aviso se cierra y el producto deja de generar avisos en esa sucursal hasta que vuelva a tener un mínimo mayor que 0.
7. **CU-25-E7** **Dado** que Jorge tiene `stock_minimum:edit` solo en Miraflores y San Isidro, **Cuando** pide la lista de otra sucursal, **Entonces** el sistema la trata como inexistente y no muestra sus datos.

---

### User Story 2 - Recibir un push cuando un producto llega al mínimo, una vez por caída (Priority: P1)

Cuando un movimiento deja el disponible de un producto en la sucursal en el mínimo o por debajo, el sistema abre un aviso de stock bajo y envía un push a la app de quienes tienen `stock_alert:receive` en esa sucursal. Mientras el aviso siga abierto no se repite el push; el aviso se cierra solo cuando el disponible supera el mínimo.

**Why this priority**: es el valor principal de la historia: enterarse a tiempo sin recibir un aviso en cada venta.

**Independent Test**: con un mínimo fijado, bajar el disponible con ajustes y transferencias hasta el mínimo, seguir bajándolo, subirlo con una entrada y volver a bajarlo; contar los avisos abiertos y los push enviados, y comprobar quién los recibe.

**Acceptance Scenarios**:

1. **CU-25-E8** **Dado** que el Galaxy A55 tiene mínimo 5 y disponible 6 en Miraflores a las 10:15, **Cuando** un movimiento de salida deja el disponible en 5, **Entonces** se abre un aviso de stock bajo y Lucía y Jorge reciben en la app un push "Stock bajo en Miraflores: Samsung Galaxy A55 5G 256 GB, quedan 5 (mínimo 5)".
2. **CU-25-E9** **Dado** el aviso abierto de CU-25-E8, **Cuando** otro movimiento deja el disponible en 4, **Entonces** no se envía otro push y el aviso sigue abierto.
3. **CU-25-E10** **Dado** el aviso abierto con disponible 4, **Cuando** una entrada de 8 unidades deja el disponible en 12, **Entonces** el aviso se cierra; y **Cuando** más tarde el disponible vuelve a 5, **Entonces** se abre un aviso nuevo y se envía un push nuevo.
4. **CU-25-E11** **Dado** que el Galaxy A55 tiene mínimo 5 y disponible 6 en Miraflores, **Cuando** una reserva de carrito de 15 min retiene 2 unidades, **Entonces** no se abre ningún aviso: las reservas de carrito no cuentan para el disponible del aviso.
5. **CU-25-E12** **Dado** que el Galaxy A55 tiene mínimo 5 y disponible 6 en Miraflores, **Cuando** una separación confirmada retiene 1 unidad, **Entonces** el disponible del aviso queda en 5 y se abre el aviso.
6. **CU-25-E13** **Dado** que el Galaxy A55 tiene 4 unidades en "Tienda Miraflores", 2 en "Depósito Miraflores" y 3 en "Servicio técnico Miraflores", con mínimo 5, **Cuando** se calcula el disponible del aviso, **Entonces** es 6 y no se abre aviso; **Cuando** una transferencia mueve 1 unidad de la tienda al depósito, **Entonces** el disponible sigue en 6 y no pasa nada; **Cuando** otra transferencia mueve 1 unidad de la tienda a servicio técnico, **Entonces** el disponible queda en 5 y se abre el aviso.
7. **CU-25-E14** **Dado** que Pedro tiene `stock_alert:view` pero no `stock_alert:receive` en Miraflores, y que un usuario tiene `stock_alert:receive` solo en San Isidro, **Cuando** se abre un aviso en Miraflores, **Entonces** ninguno de los dos recibe el push.
8. **CU-25-E15** **Dado** que el cargador tiene mínimo 10 y disponible 11 en Miraflores, **Cuando** dos movimientos de salida de 1 unidad se registran al mismo tiempo, **Entonces** se abre un solo aviso y cada destinatario recibe un solo push.
9. **CU-25-E16** **Dado** que el cargador tiene mínimo 10 y disponible 11 en Miraflores a las 22:30, **Cuando** un movimiento lo deja en 10, **Entonces** el aviso se abre pero el push no sale en ese momento; a las 08:00 del día siguiente cada destinatario recibe un solo push agrupado "Stock bajo en Miraflores: 1 producto bajo el mínimo", que incluye solo los avisos abiertos fuera del horario que siguen abiertos a las 08:00.
10. **CU-25-E17** **Dado** que una caja sin conexión registró movimientos que dejan el cargador en su mínimo, **Cuando** esas operaciones se sincronizan a las 11:40, **Entonces** el aviso se evalúa y se abre al sincronizar, y el push sale en ese momento.
11. **CU-25-E18** **Dado** que Lucía recibe el push de CU-25-E8 en la app, **Cuando** lo toca, **Entonces** la app abre la consulta de stock del Galaxy A55 en Miraflores.

---

### User Story 3 - Recibir el resumen diario por correo (Priority: P2)

Si la instalación tiene correo configurado, a las 08:00 cada persona con `stock_alert:receive` recibe por correo, por cada una de sus sucursales con avisos abiertos, la lista de productos en el mínimo o por debajo. Si no hay avisos abiertos, no recibe nada. Sin correo configurado no hay resumen: quedan el push y el listado «Stock bajo», que no dependen de él.

**Why this priority**: cubre a quien no tiene la app a mano o no vio el push, y deja una foto diaria del problema; el push ya entrega el valor principal.

**Independent Test**: con avisos abiertos en una sucursal y ninguno en otra, ejecutar el resumen de las 08:00 y revisar a quién llega, con qué contenido y a quién no llega; repetirlo sin correo configurado.

**Acceptance Scenarios**:

1. **CU-25-E19** **Dado** que a las 08:00 Miraflores tiene 3 avisos abiertos, **Cuando** corre el resumen diario, **Entonces** Lucía y Jorge reciben un correo "Stock bajo en Miraflores: 3 productos" con cada producto, su disponible, su mínimo y desde cuándo está abierto el aviso, y un enlace a Inventario › Stock bajo.
2. **CU-25-E20** **Dado** que San Isidro no tiene avisos abiertos a las 08:00, **Cuando** corre el resumen, **Entonces** nadie recibe correo de San Isidro.
3. **CU-25-E21** **Dado** que Jorge tiene avisos abiertos en Miraflores y en San Isidro, **Cuando** corre el resumen, **Entonces** recibe un correo por sucursal.
4. **CU-25-E22** **Dado** que el resumen de las 08:00 ya se envió hoy, **Cuando** el proceso se ejecuta otra vez el mismo día (por un reintento), **Entonces** nadie recibe un segundo correo.
5. **CU-25-E34** **Dado** que la instalación no tiene correo configurado y Miraflores tiene 3 avisos abiertos, **Cuando** son las 08:00, **Entonces** no se intenta ningún correo ni queda un envío fallido, el push agrupado sale igual si corresponde y «Stock bajo» muestra los 3 productos.

---

### User Story 4 - Consultar el listado "Stock bajo" (Priority: P2)

Jorge, Lucía y Pedro abren Inventario › Stock bajo y ven, para sus sucursales, los productos con aviso abierto: disponible, mínimo, cuántas unidades faltan para superar el mínimo y desde cuándo está abierto el aviso.

**Why this priority**: es donde se atiende el aviso y donde se apoya la compra; sin él, el push no lleva a ninguna parte en la web.

**Independent Test**: con varios avisos abiertos en dos sucursales, entrar con usuarios de distintas sucursales y permisos y comprobar qué ve cada uno, los filtros y el orden.

**Acceptance Scenarios**:

1. **CU-25-E23** **Dado** que Miraflores tiene avisos abiertos del Galaxy A55 (disponible 4, mínimo 5, abierto el 16/03/2027 10:15) y del cargador (disponible 7, mínimo 10), **Cuando** Lucía abre Inventario › Stock bajo, **Entonces** ve ambos productos con su disponible, su mínimo, "faltan 2" y "faltan 4" para superar el mínimo y la fecha de apertura, ordenados de mayor a menor faltante.
2. **CU-25-E24** **Dado** el listado, **Cuando** Lucía filtra por categoría, marca o busca por nombre o SKU, **Entonces** ve solo los avisos que cumplen el filtro.
3. **CU-25-E25** **Dado** que un usuario no tiene `stock_alert:view` en ninguna sucursal, **Cuando** entra al ERP, **Entonces** no ve Inventario › Stock bajo ni Inventario › Sin movimiento en el menú y el servidor rechaza sus consultas a esos listados.

---

### User Story 5 - Dejar de reponer y reanudar un producto en la sucursal (Priority: P2)

Jorge decide que un producto ya no se repone en una sucursal (por ejemplo, un modelo descontinuado). Lo marca como "sin reposición" con un motivo: su aviso abierto se cierra y deja de generar avisos en esa sucursal. Puede reanudarlo cuando quiera.

**Why this priority**: evita avisos inútiles de productos que no se van a comprar; sin esto, los responsables aprenden a ignorar los avisos.

**Independent Test**: dejar de reponer un producto con aviso abierto, bajar su stock y comprobar que no hay avisos; reanudarlo y comprobar que el aviso vuelve si corresponde; revisar la auditoría.

**Acceptance Scenarios**:

1. **CU-25-E26** **Dado** que la funda del Galaxy S21 tiene un aviso abierto en Miraflores, **Cuando** Jorge la marca como "sin reposición" con el motivo "Modelo descontinuado", **Entonces** el aviso se cierra, la lista la muestra como sin reposición y la auditoría registra a Jorge, la hora, la sucursal, el producto y el motivo.
2. **CU-25-E27** **Dado** que la funda está sin reposición en Miraflores, **Cuando** su disponible baja a 0, **Entonces** no se abre ningún aviso ni se envía push; en San Isidro, donde sigue con reposición activa, los avisos funcionan igual que antes.
3. **CU-25-E28** **Dado** que la funda está sin reposición con disponible 0 y mínimo 2, **Cuando** Jorge la reanuda, **Entonces** el sistema la evalúa en ese momento, abre un aviso y envía el push; la auditoría registra la reanudación.
4. **CU-25-E29** **Dado** el formulario para dejar de reponer, **Cuando** Jorge no escribe un motivo, **Entonces** el sistema no permite guardar.

---

### User Story 6 - Consultar las unidades sin movimiento (Priority: P3)

Jorge abre Inventario › Sin movimiento y ve las unidades con serie o IMEI y las cantidades de productos sin serie que llevan más de 90 días sin moverse en su sucursal. Es un listado de consulta: no genera avisos.

**Why this priority**: ayuda a detectar stock inmovilizado, pero no evita quiebres de stock; puede llegar después de las demás.

**Independent Test**: con unidades de distintas antigüedades sin movimiento, abrir el listado con el plazo por defecto y con otro plazo, y comprobar el contenido y que no se envía ningún aviso.

**Acceptance Scenarios**:

1. **CU-25-E30** **Dado** que el 20/03/2027 una unidad del Galaxy A55 (IMEI 356789104523411) está en "Tienda Miraflores" con último movimiento el 10/12/2026, y otra con último movimiento el 15/02/2027, **Cuando** Jorge abre Inventario › Sin movimiento de Miraflores, **Entonces** ve la primera con su IMEI, almacén, fecha del último movimiento y "100 días", y no ve la segunda.
2. **CU-25-E31** **Dado** que en "Depósito Miraflores" hay 30 cargadores sin ningún movimiento desde hace 120 días, **Cuando** Jorge abre el listado, **Entonces** ve el cargador con 30 unidades, el almacén y los días sin movimiento.
3. **CU-25-E32** **Dado** el listado con el plazo por defecto de 90 días, **Cuando** Jorge elige 60 días, **Entonces** el listado incluye las unidades y cantidades con más de 60 días sin movimiento.
4. **CU-25-E33** **Dado** que una unidad lleva 200 días sin movimiento, **Cuando** pasa cualquier día, **Entonces** el sistema no envía push ni correo por esa unidad: el listado es solo de consulta.

---

### Edge Cases

- Producto desactivado en el catálogo: no abre avisos nuevos y su aviso abierto se cierra al desactivarlo; conserva su mínimo por si se reactiva.
- Cambio del mínimo con un aviso abierto: si el nuevo mínimo queda por debajo del disponible, el aviso se cierra; si el disponible sigue en el nuevo mínimo o por debajo, el aviso sigue abierto y no se envía otro push.
- Devolución o conteo que sube el stock: puede cerrar el aviso como cualquier entrada; un conteo que baja el stock puede abrirlo.
- Sucursal sin almacenes de tienda ni depósito: su disponible es 0; si tiene mínimos, sus productos quedan con aviso abierto.
- Producto sin mínimo o con mínimo 0: nunca abre avisos.
- Un usuario pierde `stock_alert:receive`: deja de recibir push y correos desde ese momento, aunque haya avisos abiertos; los destinatarios se resuelven al enviar.
- Dispositivo sin permiso de notificaciones o sin la app con sesión: no recibe el push; quedan el listado «Stock bajo» y, si hay correo configurado, el resumen.
- Falla del servicio de push: el envío se reintenta; lo que no llegó se ve en «Stock bajo» y, si hay correo configurado, en el resumen de las 08:00. Un aviso cerrado antes de que el reintento funcione ya no se envía.
- Aviso que se abre y se cierra antes de las 08:00 fuera del horario: no genera push ni aparece en el resumen.
- Usuario sin correo registrado: no recibe el resumen; el envío lo registra para el soporte, sin detener los demás correos.
- Correo configurado que falla: se reintenta y el equipo técnico recibe un aviso; no es lo mismo que no tenerlo configurado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir a un usuario con `stock_minimum:edit` en una sucursal fijar el stock mínimo de un producto activo en esa sucursal, como un número entero mayor o igual que 0, con control de edición concurrente que avise del conflicto en lugar de sobrescribir.
- **FR-002**: El sistema DEBE listar, en Inventario › Stock mínimo, los productos de la sucursal elegida con su disponible para el aviso, su mínimo (o "sin mínimo"), si la reposición está activa y si tienen un aviso abierto, con filtros por categoría, marca, "solo con aviso abierto", "sin mínimo" y "sin reposición", y búsqueda por nombre o SKU.
- **FR-003**: El disponible para el aviso de un producto en una sucursal DEBE ser la suma, en los almacenes de tipo tienda y depósito de esa sucursal, de la existencia menos las unidades retenidas por separaciones confirmadas. No cuentan los almacenes de servicio técnico ni de mermas, ni las reservas de carrito (RN-41).
- **FR-004**: El sistema DEBE abrir un aviso de stock bajo cuando el disponible para el aviso llega al mínimo o baja de él, si el producto está activo, su mínimo es mayor que 0 y su reposición está activa en la sucursal. Nunca DEBE haber más de un aviso abierto por producto y sucursal, aunque los movimientos sean simultáneos.
- **FR-005**: El sistema DEBE cerrar el aviso cuando el disponible supera el mínimo, cuando el mínimo pasa a 0, cuando se deja de reponer el producto en la sucursal o cuando el producto se desactiva. Una nueva caída abre un aviso nuevo.
- **FR-006**: El sistema DEBE evaluar el aviso después de cada cambio que afecte el disponible para el aviso (entradas, salidas, ventas, devoluciones, ajustes, conteos, transferencias, separaciones confirmadas, vencidas, canceladas o completadas) y después de cada cambio del mínimo o de la reposición. Las operaciones que llegan de una caja sin conexión se evalúan al sincronizarse.
- **FR-007**: Al abrir un aviso, el sistema DEBE enviar un solo push a la app de cada usuario con `stock_alert:receive` en la sucursal, con la sucursal, el producto, el disponible y el mínimo, sin datos de clientes. Tocar el push DEBE abrir la consulta de stock del producto en esa sucursal.
- **FR-008**: El push DEBE enviarse solo entre las 08:00 y las 21:00 (America/Lima, parámetro de configuración). Los avisos que se abren fuera de ese horario DEBEN agruparse en un solo push por usuario y sucursal a las 08:00, con la cantidad de productos, contando solo los avisos que siguen abiertos.
- **FR-009**: Si el correo está configurado, a las 08:00 (America/Lima) el sistema DEBE enviar a cada usuario con `stock_alert:receive` un correo por cada una de sus sucursales con avisos abiertos, con cada producto, su disponible, su mínimo y la fecha de apertura del aviso, y un enlace al listado "Stock bajo". No DEBE enviarse un correo sin avisos, ni más de un resumen por usuario, sucursal y día. Sin correo configurado NO DEBE intentarse ni registrarse como falla, y el resto de la historia DEBE funcionar igual.
- **FR-010**: El sistema DEBE listar, en Inventario › Stock bajo, los avisos abiertos de las sucursales del usuario con el disponible, el mínimo, las unidades que faltan para superar el mínimo y la fecha de apertura, ordenados de mayor a menor faltante, con filtros por sucursal, categoría y marca y búsqueda por nombre o SKU.
- **FR-011**: El sistema DEBE permitir a un usuario con `stock_minimum:edit` dejar de reponer un producto en una sucursal, con un motivo obligatorio, y reanudarlo. Un producto sin reposición no abre avisos en esa sucursal (RN-42).
- **FR-012**: El sistema DEBE listar, en Inventario › Sin movimiento, las unidades con serie o IMEI y las cantidades de productos sin serie, por almacén de la sucursal, cuyo último movimiento tiene más días que el plazo elegido (90 por defecto, parámetro de configuración; el usuario puede elegir otro plazo en el filtro), con la fecha del último movimiento y los días transcurridos. Este listado no DEBE generar avisos.
- **FR-013**: Cada operación DEBE declarar y verificar en el servidor su permiso del catálogo del módulo Inventario: `stock_minimum:view` (lista de mínimos), `stock_minimum:edit` (fijar el mínimo, dejar de reponer y reanudar), `stock_alert:view` (listados "Stock bajo" y "Sin movimiento") y `stock_alert:receive` (push y resumen). `view` es requisito del resto (RN-24). La interfaz DEBE ocultar lo no permitido y cada consulta DEBE limitarse a las sucursales del usuario; una sucursal ajena se trata como inexistente (RN-23).
- **FR-014**: El sistema DEBE auditar cada cambio del mínimo (antes y después) y cada vez que se deja de reponer o se reanuda un producto (con el motivo), con usuario, hora, sucursal y producto.
- **FR-015**: El sistema DEBE conservar cada aviso con su disponible y su mínimo al abrirse y la hora de apertura y de cierre, para medir cuántos avisos hubo y cuánto tardaron en cerrarse.

### Key Entities *(include if feature involves data)*

- **Stock mínimo**: por producto y sucursal; cantidad mínima, si la reposición está activa, quién y cuándo lo cambió por última vez, y versión para la edición concurrente.
- **Aviso de stock bajo**: por producto y sucursal; disponible y mínimo al abrirse, hora de apertura y hora de cierre (vacía mientras está abierto). Hay a lo sumo uno abierto por producto y sucursal.
- **Disponible para el aviso**: cantidad calculada por producto y sucursal según FR-003; no se guarda aparte del stock.
- **Destinatario**: usuario con `stock_alert:receive` en la sucursal, con sus dispositivos con la app y su correo; se resuelve al momento de enviar.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Dentro del horario de push, el 95 % de los push de stock bajo llega al dispositivo en menos de 1 minuto desde el movimiento que abrió el aviso, medido en el piloto.
- **SC-002**: Cero avisos duplicados y cero push repetidos por aviso en una prueba de 100 movimientos simultáneos sobre el mismo producto y sucursal.
- **SC-003**: Con correo configurado, los resúmenes del día llegan antes de las 08:10 a todos los destinatarios con avisos abiertos, y no se envía ningún correo vacío, verificado durante dos semanas del piloto.
- **SC-004**: Jorge fija o cambia el mínimo de un producto en menos de 15 segundos desde la lista, sin ayuda, en la prueba con usuarios.
- **SC-005**: Los listados "Stock mínimo", "Stock bajo" y "Sin movimiento" responden en menos de 2 segundos en una sucursal con 5 000 productos y 20 000 unidades con serie.
- **SC-006**: El 100 % de las operaciones de esta historia rechaza a usuarios sin el permiso correspondiente, verificado por la prueba automática de permisos (RNF-22).
- **SC-007**: El 100 % de los cambios de mínimo y de las veces que se deja de reponer o se reanuda un producto aparece en la auditoría con usuario, hora y, cuando aplica, motivo y antes/después.

## Assumptions

- Los almacenes con su tipo (tienda, depósito, servicio técnico, mermas), los movimientos y el kárdex existen desde el Sprint 5 (RF-INV-01..05); las reservas de carrito y las transferencias llegan en el mismo Sprint 6 (RF-INV-06, RF-INV-08).
- Las ventas (Sprint 9) y las separaciones (CU-23) aún no existen en el Sprint 6: el aviso reacciona a cualquier movimiento, y las pruebas de ventas y separaciones se agregan cuando esos módulos publiquen sus eventos. Hasta entonces, las unidades separadas valen 0.
- El catálogo de permisos y los perfiles configurables existen desde el Sprint 3 (ADR-014); esta historia declara los permisos `stock_minimum:*` y `stock_alert:*` y los agrega a las plantillas de perfil de `docs/02` §3.2.
- El registro de dispositivos existe desde el Sprint 3. Si el envío de push y el registro del token de notificaciones del dispositivo todavía no existen, esta historia los construye en `notifications`; el correo es opcional y usa el mismo envío que la especificación 009, con la dirección de la cuenta del usuario.
- El horario de push (08:00 a 21:00), la hora del resumen (08:00) y el plazo de "Sin movimiento" (90 días) son parámetros de configuración de toda la empresa, no de cada sucursal.
- La pantalla se arma con componentes de la librería `ui` y los tokens v2 (RNF-23); el prototipo `web-stock-minimo.html` se aprueba antes de implementar la interfaz.

## Out of Scope

- Sugerencias de mínimo, reposición y descarte según las ventas (RF-INV-11, RN-42 en la parte de sugerencias, CU-25 paso 1 en la columna de sugerencia y alternos 5a y 5b): Sprint 14, en otra spec.
- Crear un borrador de orden de compra desde el listado "Stock bajo" (CU-25 paso 5): llega con las órdenes de compra (RF-PUR-03, Sprint 7), que reutilizará este listado.
- Avisos por WhatsApp o SMS, mínimos por almacén en lugar de por sucursal, y mínimos que cambian por temporada.
- Avisos o correos por unidades sin movimiento: ese listado es solo de consulta.
- Cualquier aviso a clientes.

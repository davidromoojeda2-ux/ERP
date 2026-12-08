# Feature Specification: Campañas con código y enlaces para anuncios (MKT-01)

**Feature Branch**: `feat/mkt-01-campanas` (carpeta `specs/002-mkt-01-campanas`)

**Created**: 2026-12-04

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-04, incluidos los supuestos de un solo número de WhatsApp en el MVP, código fijo desde la primera activación y cierre automático al fin de la vigencia. Ajustes tras `/speckit-analyze` aprobados el mismo día: `utm_campaign` en minúsculas, permiso para activar, reglas de número de WhatsApp, mensaje y URL de destino, reactivación con vigencia, transiciones repetidas sin efecto y campañas fuera de sucursal tratadas como inexistentes.

**Input**: User description: "Historia MKT-01 del stream H (Sprint 3): el Responsable de marketing crea, edita, pausa y cierra campañas con objetivo, fechas, canales (WhatsApp, Messenger, Instagram, Meta Lead Ads, TikTok), sucursales, productos o categorías promocionados, presupuesto y un código de campaña único; el sistema genera enlaces de clic a WhatsApp con mensaje prellenado que incluye el código y enlaces con UTM para usar en anuncios."

**Cubre**: RF-MKT-01; RF-MKT-06 en la parte que le toca a la campaña (código y UTM como señales de atribución); CU-22 pasos 1 y 2 y alterno 1a; RN-23 y RN-24 (permisos), RF-SEC-15 (catálogo de permisos del módulo Marketing); ADR-014 y ADR-016. Prototipo: pendiente (`prototipos-v2/web/web-campanas.html`, stream H, Sprint 2).

**Por qué**: sin una campaña con un código único no se puede saber qué anuncio trajo a cada lead ni, más adelante, qué venta generó cada sol invertido. El código y los enlaces deben existir antes de publicar el primer anuncio del piloto (H-M1, Sprint 6).

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `MKT-01-E<n>` que cada prueba debe citar. Datos de ejemplo: responsable de marketing Carla Mendoza, sucursales Miraflores y San Isidro, campaña "Vuelta a clases 2027" del 01/03/2027 al 31/03/2027, presupuesto S/ 3 000.00, categoría "Laptops", número de WhatsApp de la tienda +51 999 000 111.

### User Story 1 - Crear una campaña con su código (Priority: P1)

Carla abre Marketing › Campañas, pulsa "Nueva campaña" y completa nombre, objetivo, fechas, canales, sucursales, productos o categorías promocionados y presupuesto. El sistema le propone un código único que ella puede cambiar. Guarda la campaña como borrador.

**Why this priority**: sin campaña y código no hay atribución. Es la base del resto de historias del stream H.

**Independent Test**: crear una campaña completa como borrador, verificar que aparece en la lista con su código y que nadie más puede usar ese código.

**Acceptance Scenarios**:

1. **MKT-01-E1** **Dado** que Carla tiene `campaign:create`, **Cuando** registra "Vuelta a clases 2027" con objetivo "Generar leads", del 01/03/2027 al 31/03/2027, canales WhatsApp e Instagram, sucursales Miraflores y San Isidro, categoría "Laptops" y presupuesto S/ 3 000.00, **Entonces** la campaña queda en estado `BORRADOR` con un código propuesto (por ejemplo `VUELTACLASES27`) y aparece en la lista.
2. **MKT-01-E2** **Dado** el formulario de nueva campaña, **Cuando** Carla cambia el código propuesto por `CLASES27`, **Entonces** se guarda con ese código en mayúsculas.
3. **MKT-01-E3** **Dado** que ya existe una campaña (de cualquier estado, incluida una cerrada) con código `CLASES27`, **Cuando** Carla intenta guardar otra con `clases27`, **Entonces** el sistema rechaza el código por repetido (sin distinguir mayúsculas) y le propone otro libre (CU-22 1a).
4. **MKT-01-E4** **Dado** el formulario, **Cuando** la fecha de fin es anterior a la de inicio, no elige ningún canal o ninguna sucursal, el presupuesto es negativo o el código tiene caracteres no permitidos, **Entonces** no se guarda y cada campo muestra su motivo.
5. **MKT-01-E5** **Dado** una campaña sin productos ni categorías, **Cuando** Carla la guarda, **Entonces** se acepta como campaña general de la tienda.
6. **MKT-01-E6** **Dado** que Carla guarda la campaña, **Entonces** la creación queda auditada con quién, cuándo y los datos registrados.

---

### User Story 2 - Obtener los enlaces para los anuncios (Priority: P1)

En el detalle de la campaña, Carla copia el enlace de clic a WhatsApp con un mensaje prellenado que incluye el código, y los parámetros UTM de cada canal para pegarlos en los anuncios de Meta y TikTok.

**Why this priority**: es lo que Carla usa en los anuncios. Sin el código en el mensaje o en el UTM, el lead llega sin campaña.

**Independent Test**: abrir el enlace de WhatsApp desde un teléfono y comprobar que abre el chat con la tienda con el mensaje que incluye el código; comprobar que los parámetros UTM llevan el código y el canal.

**Acceptance Scenarios**:

1. **MKT-01-E7** **Dado** la campaña `CLASES27` con canal WhatsApp, **Cuando** Carla abre el detalle, **Entonces** ve un enlace de clic a WhatsApp al número de la tienda con el mensaje prellenado "Hola, vi su anuncio CLASES27 y quiero más información", listo para copiar.
2. **MKT-01-E8** **Dado** el detalle de la campaña, **Cuando** Carla edita el texto del mensaje prellenado, **Entonces** el sistema exige que el texto, de hasta 500 caracteres, siga incluyendo el código de la campaña como palabra completa y regenera el enlace.
3. **MKT-01-E9** **Dado** la campaña `CLASES27` con canales Instagram y TikTok, **Cuando** Carla abre el detalle, **Entonces** ve por cada canal los parámetros `utm_source` (`instagram`, `tiktok`), `utm_medium` (`paid_social`) y `utm_campaign` con el código en minúsculas (`clases27`), listos para copiar.
4. **MKT-01-E10** **Dado** que Carla ingresa una URL de destino `https` (por ejemplo, la página de Facebook de la tienda), **Cuando** pide el enlace con UTM de un canal, **Entonces** recibe esa URL con los parámetros UTM agregados sin perder los que ya tenía.
5. **MKT-01-E11** **Dado** que hay más de un número de WhatsApp configurado, **Cuando** Carla genera el enlace, **Entonces** elige a qué número apunta; con uno solo, se usa ese.

---

### User Story 3 - Activar, pausar y cerrar una campaña (Priority: P1)

Carla activa la campaña cuando publica los anuncios, la pausa si necesita detenerla y la cierra al terminar. Una vez activa, el código ya no se puede cambiar.

**Why this priority**: el estado dice si los leads que llegan cuentan para una campaña en curso y protege el código que ya está publicado en los anuncios.

**Independent Test**: activar un borrador, intentar cambiar el código, pausar, reactivar y cerrar; comprobar los estados, las restricciones y la auditoría.

**Acceptance Scenarios**:

1. **MKT-01-E12** **Dado** una campaña en `BORRADOR` cuya fecha de fin no pasó y, si tiene canal WhatsApp, con un número de destino elegido, **Cuando** Carla la activa, **Entonces** pasa a `ACTIVA` y su código queda fijo.
2. **MKT-01-E13** **Dado** una campaña cuya fecha de fin ya pasó, **Cuando** Carla intenta activarla o reactivarla, **Entonces** el sistema lo impide y le pide corregir las fechas.
3. **MKT-01-E14** **Dado** una campaña `ACTIVA`, **Cuando** Carla intenta cambiar el código, **Entonces** el sistema lo rechaza indicando que el código ya puede estar publicado en anuncios.
4. **MKT-01-E15** **Dado** una campaña `ACTIVA`, **Cuando** Carla la pausa con un motivo, **Entonces** pasa a `PAUSADA`; **y Cuando** la reactiva, **Entonces** vuelve a `ACTIVA`. Ambos cambios quedan auditados con el motivo.
5. **MKT-01-E16** **Dado** una campaña `ACTIVA` o `PAUSADA`, **Cuando** Carla la cierra con un motivo, **Entonces** pasa a `CERRADA` y ya no se puede editar, activar ni pausar.
6. **MKT-01-E17** **Dado** una campaña `ACTIVA` o `PAUSADA` cuya fecha de fin terminó (23:59, America/Lima), **Cuando** corre el cierre automático diario, **Entonces** pasa a `CERRADA` con el motivo "Fin de vigencia" y Carla recibe un aviso.
7. **MKT-01-E18** **Dado** una campaña en `BORRADOR`, **Cuando** Carla la elimina, **Entonces** se borra de forma lógica y su código queda reservado; una campaña que alguna vez estuvo activa no se elimina, solo se cierra (RN-27).

---

### User Story 4 - Editar y consultar campañas según el perfil (Priority: P2)

Carla edita los datos de una campaña en curso (presupuesto, fechas, canales, productos) y cualquier usuario autorizado consulta la lista con filtros. Cada perfil ve y hace solo lo que el Administrador le asignó.

**Why this priority**: las campañas cambian sobre la marcha; la consulta y los permisos son necesarios, pero crear y obtener los enlaces ya entrega valor.

**Independent Test**: editar una campaña activa y ver el cambio auditado; entrar con un perfil sin permisos de Marketing y comprobar que no ve el módulo ni puede llamar a sus operaciones.

**Acceptance Scenarios**:

1. **MKT-01-E19** **Dado** una campaña `ACTIVA`, **Cuando** Carla cambia el presupuesto a S/ 4 000.00 y agrega el canal TikTok, **Entonces** se guarda, se generan los parámetros UTM del canal nuevo y la auditoría registra antes y después.
2. **MKT-01-E20** **Dado** que dos usuarios editan la misma campaña a la vez, **Cuando** el segundo guarda, **Entonces** recibe un aviso de conflicto, recarga y vuelve a aplicar su cambio; no se pierde el del primero.
3. **MKT-01-E21** **Dado** la lista de campañas, **Cuando** Carla filtra por estado, canal, sucursal o rango de fechas, o busca por nombre o código, **Entonces** ve solo las campañas que cumplen.
4. **MKT-01-E22** **Dado** un supervisor con `campaign:view` solo en Miraflores, **Cuando** abre la lista, **Entonces** ve solo las campañas que incluyen Miraflores y no ve los botones de crear, editar, pausar ni cerrar.
5. **MKT-01-E23** **Dado** un usuario sin ningún permiso `campaign:*`, **Cuando** entra al ERP, **Entonces** no ve el módulo Marketing › Campañas; **y Cuando** llama directamente a una operación de campañas, **Entonces** el servidor la rechaza (RN-23).
6. **MKT-01-E24** **Dado** un usuario con `campaign:edit` pero sin `campaign:close`, **Cuando** intenta cerrar una campaña, **Entonces** el servidor la rechaza aunque la interfaz no muestre el botón.

---

### Edge Cases

- Campaña con fecha de inicio futura: puede activarse antes de esa fecha (para dejar listos los anuncios); su estado es `ACTIVA` y el panel la mostrará como "programada" cuando exista (RF-MKT-15, fuera de esta historia).
- Una sucursal incluida en una campaña se desactiva: la campaña la conserva en su historial y se marca la sucursal como inactiva; no se puede agregar una sucursal inactiva a una campaña nueva.
- Un producto o categoría promocionado se desactiva en el catálogo: la campaña lo conserva marcado como inactivo.
- El número de WhatsApp de la tienda cambia: los enlaces ya publicados siguen apuntando al número anterior; el detalle de la campaña avisa que el enlace usa un número que ya no está configurado.
- Código con espacios, tildes o "ñ": se rechaza; solo letras A-Z, dígitos y guion, de 4 a 20 caracteres.
- Presupuesto vacío: se permite (campaña orgánica o sin presupuesto asignado); presupuesto en otra moneda: no se permite, solo soles.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir a un usuario con `campaign:create` registrar una campaña con nombre, objetivo (de una lista: generar leads, vender un producto o categoría, separaciones, remarketing, marca), fecha de inicio y de fin, uno o más canales (WhatsApp, Messenger, Instagram, Meta Lead Ads, TikTok), una o más sucursales activas, productos o categorías promocionados (opcional), presupuesto en soles (opcional, ≥ 0) y código.
- **FR-002**: El sistema DEBE proponer un código a partir del nombre y el año, y garantizar que cada código sea único entre todas las campañas existentes o eliminadas, sin distinguir mayúsculas; los códigos se guardan en mayúsculas y aceptan solo A-Z, dígitos y guion, de 4 a 20 caracteres.
- **FR-003**: El sistema DEBE manejar los estados `BORRADOR`, `ACTIVA`, `PAUSADA` y `CERRADA` con las transiciones activar (`BORRADOR` → `ACTIVA`), pausar (`ACTIVA` → `PAUSADA`), reactivar (`PAUSADA` → `ACTIVA`) y cerrar (`ACTIVA` o `PAUSADA` → `CERRADA`); pausar y cerrar exigen un motivo. Repetir una transición ya aplicada (por ejemplo, pausar una campaña ya pausada) responde con el estado actual y no registra un cambio nuevo.
- **FR-004**: El sistema DEBE impedir activar o reactivar una campaña cuya fecha de fin ya pasó y DEBE cerrar de forma automática, una vez al día, las campañas activas o pausadas cuya fecha de fin terminó (23:59 America/Lima), avisando a quien la creó.
- **FR-005**: El sistema DEBE impedir cambiar el código de una campaña que estuvo activa alguna vez e impedir cualquier cambio en una campaña `CERRADA`.
- **FR-006**: El sistema DEBE generar, para cada campaña con canal WhatsApp, un enlace de clic a WhatsApp al número de la tienda elegido con un mensaje prellenado editable, de hasta 500 caracteres, que siempre contenga el código de la campaña como palabra completa (sin distinguir mayúsculas). Activar una campaña con canal WhatsApp exige un número de destino elegido.
- **FR-007**: El sistema DEBE generar, para cada canal de la campaña, los parámetros UTM (`utm_source`: `whatsapp`; `facebook` para Messenger; `instagram`; `facebook` con `utm_content=lead_ads` para Meta Lead Ads; `tiktok`; `utm_medium` = `paid_social`; `utm_campaign` = código en minúsculas) y, si hay una URL de destino `https`, esa URL con los parámetros agregados, conservando los que ya tenía. La campaña guarda una URL de destino por defecto; al pedir un enlace se puede indicar otra. La atribución compara el código sin distinguir mayúsculas.
- **FR-008**: El sistema DEBE permitir a un usuario con `campaign:edit` modificar los datos de una campaña no cerrada, con control de edición concurrente que avise del conflicto en lugar de sobrescribir.
- **FR-009**: El sistema DEBE permitir eliminar (borrado lógico) solo campañas en `BORRADOR` que nunca estuvieron activas; su código queda reservado.
- **FR-010**: El sistema DEBE listar las campañas con filtros por estado, canal, sucursal y rango de fechas, y búsqueda por nombre o código, mostrando a cada usuario solo las campañas que incluyen alguna de sus sucursales; una campaña fuera de sus sucursales se trata como inexistente.
- **FR-011**: Cada operación DEBE declarar y verificar en el servidor su permiso del catálogo del módulo Marketing: `campaign:view`, `campaign:create`, `campaign:edit`, `campaign:pause`, `campaign:close` y `campaign:delete`. Activar requiere `campaign:edit`; pausar y reactivar requieren `campaign:pause`. La interfaz DEBE ocultar lo no permitido (RN-23, RN-24).
- **FR-012**: El sistema DEBE auditar la creación, cada edición (antes y después), los cambios de estado con su motivo y la eliminación, con usuario y hora.
- **FR-013**: El código de la campaña y los valores UTM DEBEN quedar disponibles para que las historias de captura de leads (RF-MKT-03, RF-MKT-06) atribuyan cada lead a su campaña; esta historia no procesa leads.

### Key Entities *(include if feature involves data)*

- **Campaña**: acción de marketing con código único, nombre, objetivo, vigencia, canales, sucursales, productos o categorías promocionados, presupuesto, estado, motivo del último cambio de estado y versión para la edición concurrente.
- **Enlace de campaña**: por canal; para WhatsApp, número de destino y mensaje prellenado con el código; para los demás, parámetros UTM y URL de destino (una por defecto por campaña; al pedir un enlace se puede indicar otra).
- **Número de WhatsApp de la tienda**: número configurado en el ERP al que apuntan los enlaces de clic (su conexión con la API de WhatsApp pertenece a RF-MKT-03).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Carla crea una campaña completa y copia sus enlaces en menos de 3 minutos, sin ayuda, en la prueba con usuarios.
- **SC-002**: El 100 % de los enlaces de WhatsApp generados abre el chat con la tienda con el código de la campaña en el mensaje, probado en Android e iOS.
- **SC-003**: Cero campañas con código repetido y cero cambios de código en campañas que estuvieron activas, verificado por pruebas.
- **SC-004**: El 100 % de las operaciones de campañas rechaza a usuarios sin el permiso correspondiente, verificado por la prueba automática de permisos (RNF-22).
- **SC-005**: El 100 % de las creaciones, ediciones y cambios de estado aparece en la auditoría con usuario, hora y, cuando aplica, motivo y antes/después.
- **SC-006**: La lista de campañas responde en menos de 1 segundo con 500 campañas registradas.

## Assumptions

- El catálogo de permisos y el perfil MARKETING existen desde el Sprint 3 (ADR-014, ADR-016); esta historia declara los permisos `campaign:*` en ese catálogo.
- La tienda tiene al menos un número de WhatsApp registrado en la configuración del ERP; en el MVP los enlaces apuntan a ese número y la sucursal se define luego en la conversación. Varios números (por ejemplo, uno por sucursal) se soportan eligiendo el número al generar el enlace.
- La tienda en línea no existe hasta la Fase 3: la URL de destino de los enlaces UTM la escribe el usuario (página de Facebook, Instagram o TikTok). En Meta Lead Ads y TikTok se usan los parámetros UTM en la configuración de seguimiento del anuncio.
- El presupuesto es informativo en esta historia; la inversión real por canal se registra en RF-MKT-02 (Sprint 10).
- El objetivo se elige de una lista fija; agregar objetivos nuevos es un cambio de especificación.
- La pantalla se arma con componentes de la librería `ui` y los tokens v2 (RNF-23); el prototipo `web-campanas.html` se aprueba antes de implementar la interfaz.

## Out of Scope

- Registro de inversión real por canal y periodo (RF-MKT-02, Sprint 10) y panel de resultados (RF-MKT-15, Sprint 10).
- Captura y atribución de leads (RF-MKT-03..06, Sprints 4 a 8); aquí solo se generan el código y los enlaces.
- Creación, publicación o pago de anuncios en Meta o TikTok desde el ERP.
- Campañas de remarketing a segmentos (RF-MKT-24, Sprint 12), que reutilizarán esta entidad.
- Acortadores de enlaces y códigos QR (el QR de tienda está en la proyección de RF-MKT-17).

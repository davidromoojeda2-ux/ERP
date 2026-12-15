# Feature Specification: Autenticar al vendedor en cada venta (CU-17)

**Feature Branch**: `feat/cu-17-verificar-vendedor` (carpeta `specs/001-cu-17-verificar-vendedor`)

**Created**: 2026-12-03

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-03; con plan y tareas. Cambio aprobado el 2026-12-03 tras `/speckit-analyze` (F3): la revalidación sin conexión también exige `sale:attribute` (FR-010, E22). Cambio aprobado el 2026-12-05 por la persona responsable del proyecto (ADR-012): límite global de 8 PIN fallidos en 24 horas entre todas las cajas, que solo levanta el propio vendedor con un inicio de sesión completo (FR-015, E35 a E37; ajustes en E9, FR-010 y el supuesto del bloqueo).

**Input**: User description: "Autenticar al vendedor en cada venta (CU-17)": antes de confirmar el cobro, cada vendedor al que se atribuye la venta se identifica y confirma con su PIN propio (o biometría en su propio teléfono), también sin conexión.

**Cubre**: CU-17, RF-SEC-13, RF-SEC-14, RF-REM-03 (atribución solo a vendedores autenticados), RN-20, RNF-21. Prototipo: [POS, ¿Quién vendió?](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=18-2) (`prototipos-v2/app/pos-venta.html`, vistas `vendedor*`).

**Por qué**: la comisión depende de quién vendió. En una caja compartida, si la venta se atribuyera al usuario que tiene abierta la caja o a quien el cajero elija, cualquiera podría quedarse con la venta de otro. Cada venta debe llevar la prueba de que su vendedor estuvo presente y la aceptó.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `CU-17-E<n>` que cada prueba debe citar. Datos de ejemplo: sucursal Miraflores, vendedores Diego Ramos y Lucía Vargas, cajera Ana Torres, venta de S/ 3 846.00 (IGV incluido).

### User Story 1 - Un vendedor confirma su venta con su PIN (Priority: P1)

Al pulsar Cobrar, el POS muestra "¿Quién vendió?". El vendedor toca su nombre en la lista de su sucursal o escanea su fotocheck, teclea su PIN de 6 dígitos y aparece verificado. Solo entonces se habilita Confirmar.

**Why this priority**: es la regla RN-20: ninguna venta se confirma sin vendedor autenticado. Sin esto no hay atribución confiable ni comisión justa; el resto de historias la extiende.

**Independent Test**: en una caja con conexión, armar un carrito, cobrar, autenticar a un vendedor y confirmar; verificar que la venta queda atribuida 100 % a ese vendedor con su constancia, y que sin autenticación no se puede confirmar.

**Acceptance Scenarios**:

1. **CU-17-E1** **Dado** un carrito de S/ 3 846.00 con medio de pago elegido en la caja de Miraflores, **Cuando** la cajera pulsa Cobrar, **Entonces** se muestra "¿Quién vendió?" con los vendedores activos asignados a Miraflores y Confirmar está deshabilitado.
2. **CU-17-E2** **Dado** la pantalla "¿Quién vendió?", **Cuando** Diego Ramos toca su nombre e ingresa su PIN correcto, **Entonces** aparece "Verificado con PIN a las HH:MM" junto a su nombre, el reparto queda en 100 % para él y se habilita Confirmar.
3. **CU-17-E3** **Dado** la pantalla "¿Quién vendió?", **Cuando** Diego escanea su fotocheck QR e ingresa su PIN correcto, **Entonces** el resultado es el mismo que al tocar su nombre.
4. **CU-17-E4** **Dado** que la cajera Ana Torres también es vendedora y es quien tiene abierta la caja, **Cuando** la venta se le atribuye a ella, **Entonces** igual debe ingresar su PIN de vendedor; la sesión de caja no la autentica.
5. **CU-17-E5** **Dado** un carrito sin vendedor autenticado, **Cuando** alguien intenta confirmar la venta (por la pantalla o por cualquier otra vía), **Entonces** el sistema la rechaza indicando que falta autenticar al vendedor y la venta no se registra.
6. **CU-17-E6** **Dado** que Diego se autenticó, **Cuando** se confirma la venta, **Entonces** la venta guarda su constancia (quién, método, hora, caja y venta) y queda en la auditoría.
7. **CU-17-E7** **Dado** que Diego teclea su PIN, **Entonces** los dígitos nunca se muestran en pantalla (solo puntos) y el PIN no puede dictarse por voz.

---

### User Story 2 - El PIN incorrecto se reintenta y bloquea al quinto fallo en la caja o al octavo entre todas (Priority: P1)

Un PIN equivocado permite reintentar, avisando que al quinto fallo seguido el vendedor queda bloqueado en esa caja. Un supervisor o el propio vendedor con un inicio de sesión completo lo desbloquea. Además, 8 fallos en 24 horas sumando todas las cajas lo bloquean en todas; ese bloqueo solo lo levanta el propio vendedor con un inicio de sesión completo.

**Why this priority**: sin límite de intentos, cualquiera podría adivinar el PIN de un compañero y apropiarse de sus ventas (RF-SEC-14). Con solo el límite por caja, en una tienda con varias cajas se podrían probar 5 PIN en cada una.

**Independent Test**: ingresar 2 PIN incorrectos y uno correcto (se verifica y el contador de la caja vuelve a cero); luego 5 incorrectos seguidos (queda bloqueado en esa caja, cada intento auditado); desbloquear como supervisor. Con otro vendedor, 4 incorrectos en la caja 1 y 4 en la caja 2 en menos de 24 horas (queda bloqueado en todas; el supervisor no puede desbloquearlo y su inicio de sesión completo sí).

**Acceptance Scenarios**:

1. **CU-17-E8** **Dado** que Lucía ingresa un PIN incorrecto, **Entonces** se muestra "PIN incorrecto" con los intentos que le quedan, sin revelar ningún dato del PIN correcto, y puede reintentar.
2. **CU-17-E9** **Dado** que Lucía falló 4 veces seguidas, **Cuando** ingresa el PIN correcto, **Entonces** queda verificada y su contador de fallos en esa caja vuelve a cero; esos 4 fallos siguen contando para el límite de 24 horas entre todas las cajas (FR-015).
3. **CU-17-E10** **Dado** que Lucía falló 4 veces seguidas, **Cuando** falla la quinta, **Entonces** queda bloqueada como vendedora en esa caja, no puede autenticarse en ella y cada intento queda auditado; se notifica al supervisor de la sucursal.
4. **CU-17-E11** **Dado** que Lucía está bloqueada en una caja, **Cuando** un supervisor autoriza el desbloqueo (CU-09) o Lucía completa un inicio de sesión completo, **Entonces** puede volver a autenticarse y el desbloqueo queda auditado.
5. **CU-17-E35** **Dado** que Lucía acumula 7 PIN fallidos en las últimas 24 horas entre las cajas 1 y 2, sin llegar a 5 seguidos en ninguna, **Cuando** falla el octavo en cualquiera de ellas, **Entonces** queda bloqueada como vendedora en todas las cajas, cada intento queda auditado y se notifica al supervisor de la sucursal.
6. **CU-17-E36** **Dado** que Lucía está bloqueada en todas las cajas, **Cuando** un supervisor intenta desbloquearla, **Entonces** el sistema lo rechaza indicando que solo ella puede hacerlo con un inicio de sesión completo; **Cuando** Lucía completa un inicio de sesión completo, **Entonces** el bloqueo se levanta en todas las cajas, queda auditado y los fallos anteriores ya no cuentan para el límite.

---

### User Story 3 - La autenticación vale para una sola venta y caduca (Priority: P1)

La autenticación queda ligada a ese vendedor, esa caja y ese carrito exacto. Caduca a los 5 minutos o si cambia el carrito, y no puede reutilizarse en otra venta.

**Why this priority**: sin esto, una autenticación podría reciclarse para atribuir otras ventas al mismo vendedor o desde otro carrito (RN-20).

**Independent Test**: autenticar, cambiar una cantidad del carrito e intentar confirmar; autenticar y esperar más de 5 minutos; reusar la autenticación de una venta ya confirmada en otra.

**Acceptance Scenarios**:

1. **CU-17-E12** **Dado** que Diego se autenticó, **Cuando** se agrega, quita o cambia un ítem, cantidad, precio o descuento del carrito, **Entonces** su autenticación caduca, aparece "Vuelve a confirmar tu PIN" y Confirmar se deshabilita.
2. **CU-17-E13** **Dado** que Diego se autenticó hace más de 5 minutos, **Cuando** se intenta confirmar, **Entonces** la autenticación ya no es válida y debe repetirla.
3. **CU-17-E14** **Dado** una venta ya confirmada con la autenticación de Diego, **Cuando** alguien intenta usar esa misma autenticación para otra venta, **Entonces** el sistema la rechaza.
4. **CU-17-E15** **Dado** una autenticación hecha en la caja 1, **Cuando** se intenta usar para confirmar una venta en la caja 2, **Entonces** el sistema la rechaza.

---

### User Story 4 - Venta compartida entre dos vendedores (Priority: P2)

Si dos vendedores atendieron al cliente, ambos se autentican y se fija el reparto. Por defecto es en partes iguales y siempre suma 100 %.

**Why this priority**: es común en tienda (uno asesora, otro cierra). Es necesario para la comisión, pero una venta con un solo vendedor ya entrega valor por sí sola.

**Independent Test**: autenticar a dos vendedores, ajustar el reparto y confirmar; verificar que sin la segunda autenticación no se confirma.

**Acceptance Scenarios**:

1. **CU-17-E16** **Dado** que Diego está verificado, **Cuando** Lucía se agrega y se autentica, **Entonces** el reparto pasa a 50 % y 50 %.
2. **CU-17-E17** **Dado** dos vendedores en la venta y solo uno verificado, **Entonces** Confirmar sigue deshabilitado y se muestra "Falta su PIN" para el otro.
3. **CU-17-E18** **Dado** dos vendedores verificados, **Cuando** el reparto se cambia a 70 % y 30 %, **Entonces** se acepta; **y Cuando** los porcentajes no suman 100 %, **Entonces** Confirmar se deshabilita con el motivo.
4. **CU-17-E19** **Dado** una venta con dos vendedores, **Cuando** se quita a uno, **Entonces** el otro queda con 100 % y conserva su autenticación si el carrito no cambió.

---

### User Story 5 - Sin conexión la venta sigue (Priority: P2)

Durante una caída de internet, la caja verifica el PIN con la información que tiene guardada y adjunta a la venta una constancia firmada por el dispositivo. Al volver la conexión, el servidor la revalida.

**Why this priority**: la tienda no puede dejar de vender por falta de internet (contingencia, RNF-21), pero es una extensión del flujo en línea.

**Independent Test**: cortar la red, vender autenticando con PIN, reconectar y comprobar que la venta se sincroniza con su atribución; repetir con un vendedor cesado durante el corte.

**Acceptance Scenarios**:

1. **CU-17-E20** **Dado** la caja sin conexión, **Cuando** Diego ingresa su PIN correcto, **Entonces** queda verificado en menos de medio segundo, la venta se confirma localmente y lleva una constancia firmada por la caja.
2. **CU-17-E21** **Dado** una venta hecha sin conexión con constancia válida, **Cuando** la caja sincroniza, **Entonces** el servidor acepta la atribución y la venta queda igual que una hecha en línea.
3. **CU-17-E22** **Dado** una venta hecha sin conexión cuya constancia no es válida (firma alterada, constancia ya usada, o vendedor inactivo, de otra sucursal o sin la acción "recibir la atribución de ventas" a esa hora), **Cuando** la caja sincroniza, **Entonces** la venta se registra (el cliente ya pagó), pero la atribución va a la bandeja de conflictos para gerencia y no genera comisión hasta resolverse.
4. **CU-17-E23** **Dado** un vendedor cesado mientras la caja estaba sin conexión, **Cuando** la caja sincroniza, **Entonces** su información de PIN se elimina de esa caja y ya no puede autenticarse en ella.
5. **CU-17-E24** **Dado** la caja sin conexión, **Cuando** un vendedor falla el PIN 5 veces seguidas, **Entonces** queda bloqueado en esa caja igual que en línea y los intentos se auditan al sincronizar.
6. **CU-17-E37** **Dado** que Lucía quedó bloqueada en todas las cajas mientras la caja 3 estaba sin conexión, **Cuando** la caja 3 sincroniza, **Entonces** aplica el bloqueo y ya no la deja autenticarse; los fallos que la caja 3 registró sin conexión cuentan para el límite con la hora en que ocurrieron, y una venta que la caja 3 le atribuyó después de la hora del bloqueo se registra, pero su atribución va a la bandeja de conflictos y no genera comisión hasta resolverse.

---

### User Story 6 - Biometría en el teléfono propio del vendedor (Priority: P3)

Cuando la venta se hace en el teléfono del propio vendedor, este puede confirmar con su huella o su rostro en lugar del PIN.

**Why this priority**: agiliza la venta asistida en piso, pero el PIN cubre todos los casos.

**Independent Test**: en el teléfono asignado a Diego, cobrar y confirmar con huella; comprobar que en una caja compartida no se ofrece biometría.

**Acceptance Scenarios**:

1. **CU-17-E25** **Dado** que la venta se hace en el teléfono asignado a Diego con biometría registrada, **Cuando** Diego confirma con su huella, **Entonces** queda verificado con método "biometría" en menos de 2 segundos.
2. **CU-17-E26** **Dado** una caja compartida, **Entonces** la biometría no se ofrece y solo se acepta el PIN.
3. **CU-17-E27** **Dado** que la biometría falla o se cancela, **Entonces** Diego puede usar su PIN.

---

### Edge Cases

- **CU-17-E28** Vendedor inactivo, cesado, asignado a otra sucursal o sin la acción "recibir la atribución de ventas" en su perfil: no aparece en la lista y, si escanea su fotocheck, se rechaza con "No puedes vender en esta sucursal".
- **CU-17-E29** El vendedor ya se fue de la tienda: la venta no puede atribuírsele; se atribuye a quien esté presente y se autentique. No existe vendedor por defecto ni autorización de supervisor que reemplace la autenticación.
- **CU-17-E30** Se cancela el cobro o se vuelve al carrito: las autenticaciones hechas se descartan.
- **CU-17-E31** Se cae la conexión entre la autenticación en línea y la confirmación: se pide autenticar de nuevo en modo contingencia antes de confirmar.
- **CU-17-E32** Dos cajas confirman a la vez ventas del mismo vendedor: cada una usa su propia autenticación; ambas son válidas.
- **CU-17-E33** Un fotocheck QR desconocido, dañado o de otra empresa: "Fotocheck no reconocido"; se puede elegir el nombre en la lista.
- **CU-17-E34** Vendedor sin PIN registrado aún: aparece en la lista con "Sin PIN: pide a tu supervisor que lo active" y no puede autenticarse (el registro del PIN es otra historia).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST impedir confirmar una venta si alguno de los vendedores a los que se atribuye no se autenticó en esa misma venta (RN-20, RF-SEC-13). La regla se valida también en el servidor, no solo en la pantalla.
- **FR-002**: Al cobrar, el sistema MUST mostrar los vendedores activos asignados a la sucursal de la caja cuyo perfil en esa sucursal incluye la acción "recibir la atribución de ventas" (la asigna el Administrador, CU-19), y permitir identificarse tocando el nombre o escaneando el fotocheck QR.
- **FR-003**: El vendedor MUST confirmar con un PIN numérico de 6 dígitos propio; en su teléfono asignado MAY usar biometría. La sesión de caja nunca reemplaza esta autenticación.
- **FR-004**: El PIN MUST ingresarse con teclado numérico sin eco; no se muestra, no se acepta por voz, no se guarda ni viaja en claro y no se registra en ningún log ni auditoría.
- **FR-005**: Cada autenticación MUST valer para una sola venta, en una sola caja, para el carrito exacto en que se hizo, y caducar a los 5 minutos o ante cualquier cambio del carrito.
- **FR-006**: Tras 5 PIN incorrectos seguidos, el sistema MUST bloquear al vendedor en esa caja; un acierto reinicia el contador. El desbloqueo lo hace un supervisor (CU-09) o el vendedor con un inicio de sesión completo (RF-SEC-14).
- **FR-007**: El sistema MUST auditar cada intento (exitoso o fallido), bloqueo y desbloqueo con quién, método, hora, caja, sucursal y venta, sin el PIN.
- **FR-008**: El sistema MUST permitir varios vendedores autenticados por venta con reparto en porcentajes, por defecto en partes iguales, que debe sumar exactamente 100 % (RF-REM-03).
- **FR-009**: Cada venta confirmada MUST guardar, por vendedor, una constancia con quién, método, hora, caja y venta.
- **FR-010**: Sin conexión, la caja MUST verificar el PIN localmente y emitir una constancia firmada por la caja que viaja con la venta; al sincronizar, el servidor MUST revalidar firma, uso único y que el vendedor estuviera activo, asignado a la sucursal, con la acción "recibir la atribución de ventas" en su perfil y sin bloqueo en todas las cajas a esa hora (E37).
- **FR-011**: Si la revalidación de una venta sin conexión falla, el sistema MUST registrar la venta, enviar su atribución a la bandeja de conflictos y no generar comisión hasta que gerencia la resuelva.
- **FR-012**: Al sincronizar, la caja MUST actualizar la información de PIN de los vendedores de su sucursal y eliminar la de los vendedores cesados o reasignados.
- **FR-013**: El sistema MUST rechazar a vendedores inactivos, cesados, de otra sucursal o cuyo perfil no incluye "recibir la atribución de ventas", con un mensaje claro y sin revelar si el PIN era correcto.
- **FR-014**: El sistema MUST avisar al supervisor de la sucursal cuando un vendedor queda bloqueado.
- **FR-015**: Además del bloqueo por caja, 8 PIN incorrectos en 24 horas sumando todas las cajas (los hechos sin conexión cuentan al sincronizarse, con la hora del intento) MUST bloquear al vendedor en todas las cajas. Un acierto reinicia el contador de la caja, pero no borra esos fallos. Este bloqueo solo lo levanta el propio vendedor con un inicio de sesión completo, y desde ese momento cuentan solo los fallos nuevos; un supervisor MUST NOT poder levantarlo. Los intentos que quedan (E8) son los menores entre los de la caja y los del límite global. Las cajas reciben el bloqueo en su siguiente sincronización o por aviso push (E35 a E37; ADR-012).

### Key Entities *(include if feature involves data)*

- **Credencial de vendedor**: el PIN protegido (nunca en claro), el fotocheck asociado, los fallos seguidos por caja, los fallos de las últimas 24 horas entre todas las cajas y los bloqueos vigentes (por caja y en todas). Pertenece a un colaborador.
- **Autenticación de vendedor**: una prueba de un solo uso de que un vendedor confirmó una venta concreta; tiene vendedor, sucursal, caja, carrito, método (PIN o biometría), hora, caducidad, si fue sin conexión y la venta en que se usó.
- **Constancia de la venta**: lo que la venta confirmada guarda de cada vendedor atribuido (quién, método, hora, caja; firmada por la caja si fue sin conexión) y su porcentaje de reparto.
- **Conflicto de atribución**: una venta sin conexión cuya constancia no pasó la revalidación, pendiente de decisión de gerencia.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de las ventas confirmadas tiene al menos un vendedor con constancia válida, o una atribución en la bandeja de conflictos; ninguna venta queda atribuida sin autenticación.
- **SC-002**: El paso de autenticación tarda 4 segundos o menos con PIN y 2 segundos o menos con biometría para el 95 % de las ventas; sin conexión, la verificación del PIN tarda medio segundo o menos (RNF-21).
- **SC-003**: Una venta típica con un vendedor sigue requiriendo 5 toques o menos además del PIN.
- **SC-004**: Ningún intento de reutilizar una autenticación (otra venta, otra caja, carrito cambiado o caducada) tiene éxito en las pruebas.
- **SC-005**: El PIN no aparece en ningún log, auditoría, aviso ni pantalla (verificado en pruebas y en revisión de seguridad).
- **SC-006**: En una prueba de corte de red, el 100 % de las ventas hechas sin conexión se sincroniza con su atribución o llega a la bandeja de conflictos, sin pérdidas.

## Assumptions

- El PIN es de 6 dígitos, como en el prototipo "¿Quién vendió?" (nodo Figma 18-2).
- El registro, cambio y reinicio del PIN y la asociación del fotocheck son otra historia (alta de colaboradores, Sprint 9); esta historia supone que ya existen.
- La lista de "¿Quién vendió?" muestra a todos los vendedores activos asignados a la sucursal, con los de turno abierto primero.
- Hay dos bloqueos. Por vendedor y caja (5 fallos seguidos; RF-SEC-14 dice "en el dispositivo"): bloqueado en una caja, puede autenticarse en otra. Y en todas las cajas (8 fallos en 24 horas entre todas, FR-015), decidido por la persona responsable del proyecto el 2026-12-05 (ADR-012).
- La biometría solo se ofrece en el teléfono asignado al propio vendedor, usando la biometría del sistema del teléfono; el sistema nunca recibe ni guarda la huella o el rostro.
- El aviso de comisión ganada por venta (RF-REM-14, CU-18) y la corrección de la atribución de una venta confirmada (RF-REM-03, gerencia) quedan fuera de esta historia.
- El flujo de autorización de supervisor (CU-09) ya existe o se implementa en su propia historia; aquí solo se usa para desbloquear.
- Los perfiles configurables (CU-19, Sprint 3) ya existen: el Administrador asigna a los perfiles de venta la acción "recibir la atribución de ventas" (permiso `sale:attribute`). Si un perfil la pierde, el vendedor deja de aparecer en la lista desde la siguiente sincronización de la caja.

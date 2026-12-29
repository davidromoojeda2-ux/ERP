# Feature Specification: Usuarios, perfiles y permisos (CU-19, Sprint 3)

**Feature Branch**: `feat/cu-19-usuarios-perfiles` (carpeta `specs/007-cu-19-usuarios-perfiles`)

**Created**: 2026-12-16

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-16, con los ocho supuestos de Assumptions. Los prototipos que usa están aprobados desde el 2026-12-15.

**Input**: User description: "Usuarios, perfiles y permisos (CU-19, Sprint 3), según los prototipos aprobados web-usuarios.html, web-perfiles.html y las vistas de web-acceso.html que hacen falta para entrar con ellos."

**Cubre**: CU-19 completo. De CU-08, el ingreso con contraseña temporal, con código del celular y con la cuenta bloqueada. RF-SEC-02 (menos recordar el equipo), RF-SEC-03, RF-SEC-04, RF-SEC-05 (solo fijar los límites), RF-SEC-09, RF-SEC-10 (en los cambios de usuarios y perfiles), RF-SEC-11 y RF-SEC-15 a RF-SEC-20; RN-23 a RN-26 y RN-28; RNF-10, RNF-13, RNF-22, RNF-23 y RNF-29; ADR-014; diseño en `docs/02` §3.1 y §3.2. Prototipos: `prototipos-v2/web/web-perfiles.html` (17 vistas), `web-usuarios.html` (las 13 vistas de usuarios) y `web-acceso.html` (`login-bloqueado`, `contrasena-nueva`, `mfa-configurar`, `mfa-codigo`, `mfa-error`, `sin-acceso` y `sin-perfil`).

**Por qué**: hoy quien tiene cuenta entra y no hay forma de decidir qué puede hacer. Antes de construir catálogo, inventario o ventas, el Administrador necesita decidir quién entra a qué, sin llamar a un técnico, y saber quién dio cada acceso.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `CU-19-E<n>` que cada prueba debe citar. Datos de ejemplo, todos ficticios, con fecha 22/02/2027:

- Sucursales Centro, Miraflores y San Isidro.
- Elena Paredes, Administradora, en todas las sucursales y con el celular conectado para el código.
- Beatriz Luna, también Administradora.
- Raúl Benavides, Gerente en todas las sucursales.
- Ana Torres, Supervisora en Miraflores.
- Jorge Ramos, Comprador en Miraflores y San Isidro, sin celular conectado.
- Hugo Salas y Patricia León, Jefes de tienda en San Isidro y Centro. «Jefe de tienda» es un perfil que Elena creó desde Supervisor.
- Silvia Campos, Contadora en todas las sucursales, sin celular conectado.
- Marco Huamán, Vendedor en Centro.
- Rocío Salinas, que acaba de entrar a la empresa.

Los escenarios nombran módulos como Ventas o Compras, que llegan en sprints siguientes. Mientras no existan, las pruebas usan módulos de ejemplo con las mismas acciones.

### User Story 1 - Cada persona entra solo a lo suyo (Priority: P1)

Cada persona ve en el menú los módulos de sus perfiles y, en cada pantalla, los botones de lo que puede hacer, con los datos de sus sucursales.

**Why this priority**: es el resultado que busca todo lo demás, y los módulos siguientes se construyen sobre esto.

**Independent Test**: con perfiles ya cargados, entrar como Elena, Jorge y Rocío, abrir direcciones ajenas y enviar solicitudes sin permiso.

**Acceptance Scenarios**:

1. **CU-19-E1** **Dado** que Jorge es Comprador, **Cuando** entra, **Entonces** su menú muestra Inicio, Catálogo, Inventario y Compras, y ningún otro módulo.
2. **CU-19-E2** **Dado** que Jorge no tiene «Eliminar» en Catálogo, **Cuando** abre ese módulo, **Entonces** no ve el botón; y si su sesión envía igual la solicitud, el servidor la rechaza y no cambia nada.
3. **CU-19-E3** **Dado** que Jorge no tiene Finanzas, **Cuando** escribe esa dirección en el navegador, **Entonces** ve «Sin acceso», ningún dato y el botón «Ir al inicio».
4. **CU-19-E4** **Dado** que Rocío tiene cuenta y ningún perfil, **Cuando** entra, **Entonces** ve «Aún no tienes perfil»; **Cuando** Elena le asigna uno y Rocío toca «Comprobar de nuevo», **Entonces** ve su menú.
5. **CU-19-E5** **Dado** que Jorge trabaja en Miraflores y San Isidro, **Cuando** consulta cualquier lista por sucursal, **Entonces** no recibe datos de Centro, aunque cambie la solicitud para pedirlos.
6. **CU-19-E6** **Dado** una persona que es Supervisora en Miraflores y Cajera en San Isidro, **Cuando** intenta anular una venta de San Isidro, **Entonces** el servidor la rechaza: cada permiso vale solo en la sucursal donde se lo dieron.
7. **CU-19-E7** **Dado** una persona con dos perfiles en la misma sucursal, uno con descuento hasta 5 % y otro hasta 15 %, **Cuando** se consulta lo que puede hacer, **Entonces** tiene las acciones de ambos y un límite de 15 %.

---

### User Story 2 - Crear y cambiar un perfil (Priority: P1)

Elena arma un perfil por partes: elige un módulo, su nivel y, si hace falta, enciende cada acción con su interruptor. Antes de guardar ve qué se gana, qué se pierde y a quién afecta.

**Why this priority**: los perfiles iniciales no alcanzan; cada tienda reparte el trabajo a su manera.

**Independent Test**: crear un perfil vacío y otro copiado, cambiarlos, revisar el resumen y comprobar el efecto en una persona que lo usa.

**Acceptance Scenarios**:

1. **CU-19-E8** **Dado** un sistema recién instalado, **Cuando** Elena abre Perfiles y permisos, **Entonces** ve los doce perfiles iniciales, con los módulos a los que entra cada uno, cuántas personas lo usan y si está activo.
2. **CU-19-E9** **Dado** que Elena crea «Cajero de campaña» y elige copiar los permisos de Cajero, **Cuando** lo crea, **Entonces** tiene las mismas acciones y límites que Cajero, y cambiar uno después no cambia el otro.
3. **CU-19-E10** **Dado** que ya existe «Jefe de tienda», **Cuando** Elena crea «jefe de tienda», **Entonces** ve que ese nombre ya existe y no se crea.
4. **CU-19-E11** **Dado** un módulo en «Sin acceso», **Cuando** Elena enciende «Crear», **Entonces** «Ver» se enciende solo y el nivel pasa a «A medida»; **Cuando** apaga «Ver», **Entonces** se apagan todas las acciones de ese módulo.
5. **CU-19-E12** **Dado** el módulo Compras, **Cuando** Elena elige el nivel «Solo ver» o «Todo», **Entonces** las acciones quedan encendidas o apagadas según ese nivel y puede cambiarlas una por una.
6. **CU-19-E13** **Dado** que Elena agregó «Ver» en Compras, quitó «Eliminar» en Clientes y subió el descuento de 15 % a 20 %, **Cuando** toca «Revisar cambios», **Entonces** ve lo que se gana, lo que se pierde, el límite con su valor de antes, el menú que resulta y los nombres de Hugo y Patricia, que usan el perfil.
7. **CU-19-E14** **Dado** ese resumen, **Cuando** Elena no escribe el motivo, **Entonces** no puede guardar; **Cuando** lo escribe y guarda, **Entonces** Hugo y Patricia ven el menú nuevo en un minuto como máximo, sin volver a entrar.
8. **CU-19-E15** **Dado** cambios sin guardar, **Cuando** Elena toca «Descartar» o sale de la pantalla, **Entonces** el perfil queda como estaba.
9. **CU-19-E16** **Dado** el límite de descuento, **Cuando** Elena escribe 101 o letras, **Entonces** ve el error junto al campo y no puede guardar; con 0, ese perfil no puede dar descuentos y se lee «No puede».
10. **CU-19-E17** **Dado** que Hugo y Patricia usan «Jefe de tienda», **Cuando** Elena apaga el perfil, **Entonces** ve sus nombres y debe escribir un motivo; al guardar, ambos pierden esos permisos en un minuto. **Cuando** lo vuelve a encender, **Entonces** los recuperan.

---

### User Story 3 - Crear un usuario y darle sus perfiles (Priority: P1)

Elena crea la cuenta de una persona nueva, le entrega una contraseña temporal y decide en qué sucursales vale cada perfil.

**Why this priority**: sin cuentas no hay a quién dar permisos; hoy solo un técnico puede crearlas.

**Independent Test**: crear a Rocío, entrar con su contraseña temporal, cambiarla, agregarle un segundo perfil y quitárselo.

**Acceptance Scenarios**:

1. **CU-19-E18** **Dado** que Rocío no tiene cuenta, **Cuando** Elena escribe su nombre, el usuario «rsalinas», elige Cajero y enciende San Isidro, **Entonces** la cuenta queda creada y Elena ve una sola vez la contraseña temporal, que vence en 24 horas.
2. **CU-19-E19** **Dado** esa contraseña temporal, **Cuando** Rocío entra por primera vez, **Entonces** debe crear la suya antes de ver cualquier dato, y la temporal deja de servir.
3. **CU-19-E20** **Dado** que Rocío crea su contraseña, **Cuando** tiene menos de 8 caracteres, incluye «rsalinas» o no se repite igual, **Entonces** ve qué regla falta y no puede guardarla.
4. **CU-19-E21** **Dado** que «jramos» ya existe, aunque esté de baja, **Cuando** Elena crea otra persona con «JRamos», **Entonces** ve que ese usuario ya existe y no se crea.
5. **CU-19-E22** **Dado** que Elena toca «Crear usuario» y la respuesta se pierde, **Cuando** el sistema reintenta, **Entonces** queda una sola cuenta, y si Elena no llegó a ver la contraseña temporal, puede dar otra.
6. **CU-19-E23** **Dado** que Jorge es Comprador en Miraflores, **Cuando** Elena le agrega Recursos humanos en Centro, **Entonces** antes de guardar ve que entrará también a Personal y que necesitará un código del celular; guarda con un motivo y cada perfil conserva sus sucursales.
7. **CU-19-E24** **Dado** que Jorge tiene dos perfiles, **Cuando** Elena le quita uno con un motivo, **Entonces** en un minuto deja de poder hacer lo que solo ese perfil permitía.
8. **CU-19-E25** **Dado** que el correo de Jorge está mal escrito, **Cuando** Elena lo corrige con un motivo, **Entonces** queda el nuevo y el historial muestra quién lo cambió.
9. **CU-19-E26** **Dado** la lista de usuarios, **Cuando** Elena busca «ramos» o filtra por Centro, **Entonces** ve solo las personas que coinciden; primero salen las bloqueadas, luego las que deben conectar su celular y al final las que están de baja.

---

### User Story 4 - Evitar errores que dejan la tienda sin control (Priority: P1)

El sistema no permite quedarse sin administradores, avisa cuando una misma persona podría crear y aprobar lo mismo, y no deja que dos cambios se pisen.

**Why this priority**: un error aquí deja a toda la empresa fuera del sistema o abre la puerta a un fraude.

**Independent Test**: intentar cada caso desde la pantalla y enviando la solicitud directo al servidor.

**Acceptance Scenarios**:

1. **CU-19-E27** **Dado** que Elena es la única Administradora activa, **Cuando** intenta quitarse ese perfil o darse de baja, o alguien lo intenta con ella, **Entonces** el sistema lo rechaza y dice que nadie podría administrar los perfiles.
2. **CU-19-E28** **Dado** que Elena y Beatriz son Administradoras, **Cuando** Elena intenta quitarse a sí misma ese perfil, **Entonces** el sistema lo rechaza: solo Beatriz puede hacerlo.
3. **CU-19-E29** **Dado** el perfil Administrador, **Cuando** Elena le quita acciones de Usuarios o de Perfiles y permisos, **Entonces** no se guarda y ve «No se guardó: nadie podría administrar los perfiles.»
4. **CU-19-E30** **Dado** un perfil con «Crear» en Compras, **Cuando** Elena enciende también «Aprobar», **Entonces** ve «Cuidado: la misma persona podrá crear y aprobar órdenes de compra.» y puede guardar igual con su motivo.
5. **CU-19-E31** **Dado** que Elena y Beatriz abrieron el mismo perfil, **Cuando** Beatriz guarda primero y después guarda Elena, **Entonces** el cambio de Elena no se aplica, ve quién lo cambió y a qué hora, y puede cargar esa versión.
6. **CU-19-E32** **Dado** una persona sin permiso para editar perfiles, **Cuando** envía un cambio directo al servidor, **Entonces** se rechaza, no cambia nada y el intento queda registrado.
7. **CU-19-E57** **Dado** que Jorge tiene en Miraflores un perfil con «Crear» en Compras, **Cuando** Elena le agrega ahí otro perfil con «Aprobar» en Compras, **Entonces** antes de guardar ve «Cuidado: la misma persona podrá crear y aprobar órdenes de compra.» con la sucursal, y puede guardar igual con su motivo. Si el otro perfil es solo para San Isidro, no hay aviso.

---

### User Story 5 - Pedir un código del celular en los accesos delicados (Priority: P1)

Quien recibe acceso a Administración, Finanzas, Personal o Auditoría, o a las acciones delicadas de Marketing, entra con su contraseña y con un código que cambia cada 30 segundos en su celular.

**Why this priority**: con una contraseña robada de Elena, cualquiera se daría todos los permisos. Por eso Administración no puede usarse sin este paso.

**Independent Test**: dar un perfil delicado a una persona sin celular conectado, conectarlo, entrar con códigos buenos, malos y repetidos, y cambiar de celular.

**Acceptance Scenarios**:

1. **CU-19-E33** **Dado** que Silvia no conectó su celular, **Cuando** entra con su contraseña, **Entonces** ve «Conecta tu celular» y no llega a ningún dato hasta escanear el cuadro y escribir el código.
2. **CU-19-E34** **Dado** que Elena ya conectó su celular, **Cuando** entra con su contraseña correcta, **Entonces** debe escribir el código; con uno incorrecto, vencido (más viejo que el anterior, FR-026) o ya usado, ve «Código incorrecto. Espera el siguiente.» y no entra.
3. **CU-19-E35** **Dado** que Jorge tiene su sesión abierta sin código, **Cuando** Elena le da Recursos humanos, **Entonces** Personal no aparece ni responde en esa sesión; aparece cuando vuelve a entrar y conecta su celular. Lo demás lo sigue usando.
4. **CU-19-E36** **Dado** que Ana perdió su celular, **Cuando** Elena comprueba que es ella y quita el celular anterior con un motivo, **Entonces** se cierran las sesiones de Ana, los códigos viejos dejan de servir y en su próximo ingreso conecta el nuevo.
5. **CU-19-E37** **Dado** un perfil sin celular obligatorio que usan Hugo y Patricia, **Cuando** Elena le agrega «Ver» en Finanzas, **Entonces** antes de guardar ve que ambos necesitarán un código para entrar.

---

### User Story 6 - Cuidar las cuentas: bloqueo, contraseña, sesiones y baja (Priority: P1)

Elena ayuda a quien no puede entrar y corta el acceso de quien se va o pierde un equipo.

**Why this priority**: una cuenta abierta de alguien que ya no trabaja en la tienda es un riesgo directo.

**Independent Test**: bloquear una cuenta con intentos fallidos, desbloquearla, dar una contraseña temporal, cerrar sesiones, dar de baja y reactivar.

**Acceptance Scenarios**:

1. **CU-19-E38** **Dado** que Marco falla su contraseña 5 veces seguidas, **Cuando** intenta otra vez, aun con la correcta, **Entonces** no entra durante 15 minutos y ve «Espera 15 minutos»; con un usuario que no existe, el aviso es el mismo.
2. **CU-19-E39** **Dado** que Marco está bloqueado, **Cuando** Elena abre su ficha, **Entonces** ve a qué hora se bloqueó y a qué hora podrá entrar; **Cuando** toca «Desbloquear ahora», **Entonces** Marco puede entrar en ese momento.
3. **CU-19-E40** **Dado** que Jorge olvidó su contraseña, **Cuando** Elena toca «Dar contraseña», **Entonces** ve una temporal una sola vez, la anterior deja de servir, se cierran las sesiones de Jorge y debe crear una nueva al entrar.
4. **CU-19-E41** **Dado** que Jorge tiene dos sesiones abiertas, **Cuando** Elena toca «Cerrar todas», **Entonces** en un minuto como máximo ninguna recibe datos y debe entrar otra vez.
5. **CU-19-E42** **Dado** que Jorge dejó la empresa, **Cuando** Elena lo da de baja con un motivo, **Entonces** en un minuto como máximo no puede usar el sistema en ningún equipo ni volver a entrar; su historial se conserva.
6. **CU-19-E43** **Dado** que Jorge vuelve a la empresa, **Cuando** Elena activa su cuenta, **Entonces** recupera sus perfiles que siguen activos y Elena recibe una contraseña temporal nueva; ninguna sesión anterior revive.
7. **CU-19-E44** **Dado** que Raúl recibió Usuarios y no es Administrador, **Cuando** intenta dar una contraseña, quitar el celular, cerrar las sesiones, cambiar el correo o dar de baja a Elena o a Silvia, **Entonces** el sistema lo rechaza: solo el Administrador maneja la cuenta de quien tiene accesos delicados. Con Marco sí puede hacerlo.

---

### User Story 7 - Designar a quien ayuda con los perfiles (Priority: P2)

Elena le encarga a Ana los perfiles de Miraflores. Ana solo puede dar lo que ella misma tiene, en su sucursal, y no puede pasarle el encargo a nadie.

**Why this priority**: con varias tiendas, una sola persona no alcanza; el sistema ya funciona sin esto, con Elena haciendo todo.

**Independent Test**: designar a Ana en Miraflores, hacer con ella cada cosa permitida y cada cosa prohibida, también enviándola directo al servidor, y retirarle el encargo.

**Acceptance Scenarios**:

1. **CU-19-E45** **Dado** que Ana no administra perfiles, **Cuando** Elena la designa en Miraflores con «Crear», «Editar» y «Asignar» y un motivo, **Entonces** Ana debe entrar con código del celular, ve los módulos Perfiles y permisos y Usuarios, y al entrar lee una vez que ahora administra los perfiles de Miraflores.
2. **CU-19-E46** **Dado** que Ana puede cerrar caja y no puede crear ventas, **Cuando** edita «Caja de apoyo Miraflores», **Entonces** puede encender «Cerrar caja»; «Crear» en Ventas sale apagado y sin poder tocarse, y el servidor lo rechaza si lo envía.
3. **CU-19-E47** **Dado** que Ana da descuentos hasta 15 %, **Cuando** pone 20 % en un perfil, **Entonces** el sistema no lo acepta y le dice cuál es su límite.
4. **CU-19-E48** **Dado** un perfil con permisos que Ana no tiene, **Cuando** lo abre, **Entonces** puede verlo, pero no cambiarlo ni asignarlo. **Dado** un perfil con permisos que sí tiene y que también usan personas de San Isidro, **Entonces** puede asignarlo en Miraflores, pero no cambiarlo.
5. **CU-19-E49** **Dado** que Ana abre Usuarios, **Cuando** ve la lista, **Entonces** salen solo las personas con algún perfil en Miraflores; puede cambiar sus perfiles en esa sucursal y no ve sus sesiones ni los botones de contraseña, celular o baja.
6. **CU-19-E50** **Dado** que Ana está designada, **Cuando** intenta cambiar sus propios perfiles, editar uno que ella usa, asignar en San Isidro o designar a otra persona, **Entonces** el sistema lo rechaza con una frase que dice por qué, y el intento queda registrado.
7. **CU-19-E51** **Dado** que Ana creó dos perfiles, **Cuando** Elena le quita la designación con un motivo, **Entonces** en un minuto deja de administrarlos, y los perfiles que creó siguen funcionando con su nombre en el historial.

---

### User Story 8 - Comparar, probar y ver quién cambió qué (Priority: P2)

Antes de decidir, Elena compara dos perfiles y mira el sistema como lo vería ese perfil. Después, el historial responde quién dio cada acceso y por qué.

**Why this priority**: evita errores y discusiones, pero la tienda puede trabajar unos días sin esto.

**Independent Test**: comparar dos perfiles con diferencias conocidas, abrir «Ver como este perfil» con cambios sin guardar y revisar el historial después de varios cambios.

**Acceptance Scenarios**:

1. **CU-19-E52** **Dado** Supervisor y Jefe de tienda, **Cuando** Elena los compara con «Solo diferencias», **Entonces** ve solo las acciones y límites distintos, con su valor en cada uno y el total de diferencias.
2. **CU-19-E53** **Dado** un perfil con cambios sin guardar, **Cuando** Elena toca «Ver como este perfil», **Entonces** ve el menú y los botones que tendría con esos cambios, sin datos reales ni acciones que funcionen; al salir, sus cambios siguen ahí sin guardar.
3. **CU-19-E54** **Dado** que Beatriz subió la anulación de «Jefe de tienda» de S/ 3 000.00 a S/ 5 000.00, **Cuando** Elena abre el historial de ese perfil, **Entonces** ve la fecha, el nombre de Beatriz, el valor de antes, el de ahora y el motivo.
4. **CU-19-E55** **Dado** que Jorge recibió San Isidro y después fue dado de baja, **Cuando** Elena abre su historial, **Entonces** ve los dos cambios, con quién los hizo, cuándo y por qué.
5. **CU-19-E56** **Dado** un cambio ya guardado en el historial, **Cuando** cualquier persona, incluida Elena, intenta cambiarlo o borrarlo, **Entonces** no hay forma de hacerlo desde el sistema, y una alteración por fuera se detecta al revisar el registro.

---

### Edge Cases

- Dos Administradoras se quitan el perfil una a la otra al mismo tiempo: se aplica solo el primer cambio; el segundo se rechaza.
- La única Administradora pierde su celular o su contraseña: nadie puede ayudarla desde la pantalla. El equipo técnico la recupera con un procedimiento escrito, que también queda en el registro. Conviene tener dos Administradores.
- Una persona pierde un permiso mientras usa una pantalla: al guardar, el servidor rechaza el cambio y la pantalla se lo dice sin borrar lo que escribió.
- La contraseña temporal venció o ya se usó: ve el mismo mensaje que con una contraseña equivocada y pide otra.
- La cuenta se bloqueó por intentos en otro equipo: su dueño ve el mensaje de siempre, sin el aviso de los 15 minutos, porque decirlo revelaría que la cuenta existe.
- Alguien bloquea a propósito la cuenta de otra persona con intentos fallidos: se desbloquea sola a los 15 minutos o la desbloquea quien puede editar usuarios. Las sesiones ya abiertas siguen funcionando.
- Los códigos del celular incorrectos cuentan igual que las contraseñas para el bloqueo de 5 intentos.
- Todos los perfiles de una persona quedan desactivados: ve «Aún no tienes perfil».
- A una persona le quitan su último perfil delicado: deja de ser obligatorio el código, pero su celular sigue conectado y se lo sigue pidiendo.
- Un módulo nuevo llega al sistema: los perfiles iniciales reciben sus acciones de fábrica; los creados por la tienda quedan en «Sin acceso» a ese módulo. El historial lo muestra como cambio del sistema.
- Una acción deja de existir: sale de los perfiles sin afectar al resto y el historial lo muestra.
- La persona designada se queda sin un permiso que ya había dado: lo dado se conserva; no puede darlo otra vez.
- Dan de baja a una persona designada: pierde la designación y no la recupera al volver.
- Se abre una sucursal nueva: solo el Administrador entra a ella hasta que alguien asigne perfiles ahí.
- Se abre «Ver como este perfil» con un perfil sin módulos: dice «Sin módulos».

## Requirements *(mandatory)*

### Functional Requirements

**Qué puede hacer cada persona**

- **FR-001**: Todo lo que no está encendido en algún perfil activo de la persona, en la sucursal donde trabaja, DEBE estar prohibido (RN-23). Con varios perfiles en una sucursal, las acciones se suman y en cada límite rige el mayor.
- **FR-002**: El menú DEBE mostrar solo los módulos que la persona puede ver en al menos una de sus sucursales, y cada pantalla, solo los botones de sus acciones. Una dirección sin permiso muestra «Sin acceso» y ningún dato.
- **FR-003**: El servidor DEBE comprobar el permiso y la sucursal en cada solicitud, también en las que llegan de la app. Ocultar un botón no reemplaza esa comprobación.
- **FR-004**: Todo cambio de perfil, asignación, baja o cierre de sesiones DEBE regir en 60 segundos como máximo en la web, sin publicar una versión nueva y sin que la persona vuelva a entrar.
- **FR-005**: Una persona sin ningún perfil activo DEBE ver «Aún no tienes perfil», poder comprobar de nuevo y cerrar su sesión. Las sucursales de cada persona salen de sus perfiles asignados.

**Perfiles**

- **FR-006**: El sistema DEBE traer doce perfiles iniciales: Administrador, Gerente, Supervisor, Cajero, Vendedor, Almacenero, Técnico, Comprador, Contador, Recursos humanos, Auditor y Marketing, con los permisos de `docs/02` §3.2. Se pueden editar, duplicar y desactivar, pero no eliminar; el Administrador no se puede desactivar.
- **FR-007**: Un perfil DEBE tener un nombre único sin distinguir mayúsculas ni tildes, de hasta 60 caracteres, y puede empezar vacío o copiado de otro.
- **FR-008**: Cada módulo DEBE ofrecer los niveles «Sin acceso», «Solo ver», «Todo» y «A medida», y un interruptor por acción: ver, crear, editar, eliminar, anular, aprobar, exportar, imprimir y las propias del módulo. Encender una acción enciende «Ver»; apagar «Ver» apaga las demás (RN-24).
- **FR-009**: La pantalla DEBE mostrar solo módulos y acciones que ya existen en el sistema; nadie puede inventar una acción desde ella. Al llegar un módulo nuevo, sus acciones de fábrica se suman a los perfiles iniciales y no a los que creó la tienda.
- **FR-010**: Un perfil DEBE poder tener cuatro límites: descuento máximo (0 a 100 %, entero), y anulación, devolución y aprobación de órdenes de compra (0 a S/ 999 999, en soles enteros). Con 0 se lee «No puede». Cada límite se muestra en el módulo donde se usa.
- **FR-011**: Antes de guardar, el sistema DEBE mostrar lo que se gana, lo que se pierde, los límites con su valor anterior, el menú resultante, las personas afectadas y quiénes necesitarán un código del celular.
- **FR-012**: Si un perfil combina crear y aprobar órdenes de compra, registrar y aprobar ajustes, o preparar y aprobar la liquidación, el sistema DEBE advertirlo y permitir guardar con motivo (RN-26). Lo mismo al asignar perfiles a una persona, si perfiles distintos juntan esas acciones en una misma sucursal; el aviso dice en cuál.
- **FR-013**: Un perfil NO DEBE eliminarse: se desactiva y se puede volver a activar. Desactivarlo quita sus permisos a quien lo usa, conserva la asignación y muestra antes a quiénes afecta. Un perfil inactivo no se puede asignar.
- **FR-014**: El sistema DEBE permitir comparar dos perfiles activos y ver el menú y los botones de un perfil, incluidos los cambios sin guardar, sin mostrar datos reales ni ejecutar acciones.

**Usuarios**

- **FR-015**: Crear un usuario DEBE pedir nombre y apellido (hasta 80 caracteres), usuario, un perfil con sus sucursales y, si se quiere, el correo. El usuario tiene de 3 a 30 letras sin tilde, números, puntos o guiones; es único sin distinguir mayúsculas, incluso entre los que están de baja, y no cambia después. Reintentar la creación NO DEBE duplicar la cuenta.
- **FR-016**: El sistema DEBE permitir corregir el nombre y el correo de una persona, con motivo.
- **FR-017**: Cada perfil DEBE asignarse sucursal por sucursal, y una persona puede tener varios. Antes de guardar se muestra a qué módulos nuevos entrará y si necesitará un código del celular, y el aviso de FR-012 si corresponde.
- **FR-018**: El perfil Administrador DEBE valer en todas las sucursales, incluidas las que se abran después. Los demás valen solo en las sucursales encendidas.
- **FR-019**: La lista DEBE buscar por nombre, usuario y perfil sin distinguir tildes ni mayúsculas, filtrar por sucursal y poner primero a quien necesita atención. La ficha DEBE mostrar estado, perfiles con sus sucursales, módulos a los que entra, último ingreso y sesiones abiertas.
- **FR-020**: Dar de baja DEBE cerrar todas las sesiones, impedir el ingreso y conservar el historial. Reactivar DEBE devolver los perfiles que siguen activos y dar una contraseña temporal nueva, sin devolver la designación.

**Ingreso**

- **FR-021**: La contraseña temporal DEBE generarla el sistema, mostrarse una sola vez, vencer a las 24 horas, servir para un solo ingreso y obligar a crear una propia antes de ver datos. Darla a una cuenta que ya existe anula la contraseña anterior y cierra sus sesiones. No queda en registros ni en el historial.
- **FR-022**: Una contraseña DEBE tener 8 caracteres como mínimo y no incluir el usuario (RF-SEC-09).
- **FR-023**: Tras 5 intentos fallidos seguidos, la cuenta DEBE quedar bloqueada 15 minutos. Los mensajes de ingreso NO DEBEN revelar si un usuario existe. Quien tiene permiso puede desbloquearla antes.
- **FR-024**: Son accesos delicados todas las acciones de Usuarios, Perfiles y permisos, Dispositivos, Configuración, Finanzas, Personal y remuneraciones y Auditoría, y en Marketing exportar, configurar el bot, enviar remarketing y enviar listas. Quien tiene uno DEBE entrar con contraseña y código del celular, en la web y en la app.
- **FR-025**: Si una persona recibe un acceso delicado con la sesión abierta y sin haber entrado con código, ese acceso NO DEBE funcionar hasta que vuelva a entrar con él.
- **FR-026**: El código DEBE tener 6 números, cambiar cada 30 segundos, servir una sola vez y venir de cualquier app de códigos común. Por si el reloj del celular está un poco atrasado o adelantado, DEBE aceptar también el código anterior y el siguiente; uno más viejo que el anterior está vencido. Quitar el celular de una persona DEBE pedir que se compruebe su identidad y un motivo, y cerrar sus sesiones.

**Salvaguardas**

- **FR-027**: DEBE existir siempre al menos una persona activa con el perfil Administrador. Nadie puede quitarse ese perfil ni darse de baja a sí mismo, y el perfil Administrador conserva siempre todas las acciones de Usuarios y de Perfiles y permisos (RN-25).
- **FR-028**: Solo el Administrador DEBE poder cambiar los datos, dar una contraseña, quitar el celular, cerrar sesiones, desbloquear, dar de baja o reactivar a una persona con accesos delicados (FR-024). Quien tiene esas acciones sin ser Administrador las usa únicamente con personas sin accesos delicados cuyas sucursales están todas entre las suyas.
- **FR-029**: La contraseña y el celular propios NO DEBEN cambiarse desde Usuarios: eso va en Mi cuenta, que pide la contraseña o el código actual.
- **FR-030**: Si otra persona guardó antes el mismo perfil o usuario, el sistema NO DEBE sobrescribirlo: dice quién lo cambió y a qué hora.

**Designados**

- **FR-031**: Solo el Administrador DEBE poder designar a otras personas para ver, crear, editar, desactivar o asignar perfiles, en las sucursales que elija, y retirarlas cuando quiera. Esa facultad no se puede incluir en otro perfil ni pasar a nadie (RF-SEC-20).
- **FR-032**: Quien administra perfiles sin ser Administrador, por designación o porque un perfil se lo permite, solo DEBE poder dar acciones y límites que ella misma tiene en esa sucursal, y ninguna de Perfiles y permisos. No puede cambiar sus propios perfiles, editar uno que ella usa, editar o asignar uno con permisos que no tiene, ni asignar fuera de sus sucursales (RN-28).
- **FR-033**: Esa misma persona solo DEBE poder editar o desactivar perfiles que no usa nadie fuera de sus sucursales, porque un perfil es el mismo en toda la empresa. Los demás los puede duplicar, si tiene todos sus permisos.
- **FR-034**: Una persona designada para asignar DEBE ver en Usuarios solo a quienes tienen un perfil en sus sucursales, con nombre, perfiles y sucursales, y cambiar únicamente las asignaciones de esas sucursales.
- **FR-035**: Quitar una designación NO DEBE deshacer lo que la persona ya hizo. Al designarla, la persona recibe un aviso la siguiente vez que entra.

**Historial y permisos**

- **FR-036**: El sistema DEBE pedir un motivo de hasta 300 caracteres al editar o desactivar un perfil, cambiar los perfiles de una persona, corregir sus datos, quitar su celular, darla de baja, designar y quitar una designación. Crear, reactivar, desbloquear, dar contraseña y cerrar sesiones no lo piden.
- **FR-037**: Cada cambio de FR-036, con o sin motivo, y cada intento rechazado por falta de permiso DEBEN quedar en un registro que no se puede cambiar ni borrar, con persona, fecha, equipo, antes y después, por 5 años como mínimo (RNF-10). El historial DEBE verse por perfil y por persona.
- **FR-038**: Cada operación DEBE declarar y verificar en el servidor su permiso. Usuarios: `user:view`, `user:create`, `user:edit` (datos, contraseña, celular y desbloqueo), `user:deactivate` (baja y reactivación) y `user:revoke_sessions`. Perfiles: `profile:view`, `profile:create`, `profile:edit`, `profile:deactivate`, `profile:assign` y `profile:delegate`. Crear un usuario con perfil exige además `profile:assign`.
- **FR-039**: Los errores DEBEN mostrarse junto al campo, en una frase corta, y el servidor DEBE revisar las mismas reglas (RNF-29).

### Key Entities *(include if feature involves data)*

- **Módulo**: una parte del sistema, como Ventas; tiene nombre, lugar en el menú y sus acciones. Lo define el sistema, no la tienda.
- **Acción**: algo que se puede hacer en un módulo, como «Anular»; indica si es delicada.
- **Perfil**: nombre, acciones encendidas, límites, si es inicial y si está activo.
- **Usuario**: nombre, usuario, correo opcional, estado (activa, bloqueada o de baja), si conectó su celular y su último ingreso.
- **Sucursal**: tienda donde vale un perfil; ya existe desde H1.
- **Asignación**: une una persona, un perfil y una sucursal.
- **Designación**: persona, sucursales y qué puede hacer con los perfiles.
- **Cambio**: fecha, quién, sobre qué perfil o persona, antes, después y motivo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En la prueba con usuarios, Elena crea a una persona con su perfil en menos de 1 minuto y un perfil copiado con tres cambios en menos de 3 minutos, sin ayuda.
- **SC-002**: El 100 % de los cambios de perfil, asignación, baja y cierre de sesiones rige en 60 segundos como máximo, medido en 50 cambios seguidos.
- **SC-003**: El 100 % de las operaciones del sistema rechaza a quien no tiene el permiso o la sucursal, comprobado de forma automática en cada cambio.
- **SC-004**: Ninguno de los intentos prohibidos de las historias 4, 6 y 7, enviados también directo al servidor, da un acceso de más.
- **SC-005**: El 100 % de los cambios aparece en el historial con persona, fecha, antes y después, y con motivo cuando es obligatorio.
- **SC-006**: Con 300 personas y 50 perfiles, el 95 % de las búsquedas y fichas se muestra en menos de 1 segundo.
- **SC-007**: Ningún acceso delicado se usa sin haber entrado con código del celular.
- **SC-008**: Todas las pantallas se usan solo con teclado y cumplen el contraste de RNF-13.

## Assumptions

Confirmado al aprobar esta especificación (2026-12-16):

1. **Alcance en dos partes.** Aquí va lo que el Administrador hace con personas y perfiles, y el código del celular, porque sin él Administración quedaría protegida solo con contraseña. Registrar equipos (RF-SEC-07), Mi cuenta (RF-SEC-21), recuperar la contraseña por correo y recordar el equipo 7 días van en la especificación siguiente, también del Sprint 3.
2. **Los módulos aparecen cuando se construyen** (FR-009). Al terminar esta parte, la pantalla de perfiles mostrará pocos módulos, sobre todo los de Administración; Catálogo llega en el Sprint 4 y así sucesivamente. El prototipo los muestra todos.
3. **Motivo** (FR-036): obligatorio cuando el cambio afecta a alguien que ya trabaja con ese acceso. Crear y reactivar no lo piden, como en los prototipos. RF-SEC-17 quedó precisado así en `docs/01` v1.7.15.
4. **Solo el Administrador maneja las cuentas con accesos delicados** (FR-028). No estaba escrito: sin esta regla, quien puede dar contraseñas entraría con la cuenta de la Administradora.
5. **Personas designadas** (FR-033 y FR-034): solo cambian perfiles que no usa otra sucursal, y entran a Usuarios únicamente para asignar. Sin lo primero, Ana cambiaría permisos en San Isidro; sin lo segundo, no tendría dónde asignar.
6. **Corregir nombre y correo** (FR-016): los prototipos no tienen esa pantalla y un correo mal escrito enviaría la recuperación a otra persona.
7. **Acceso delicado con la sesión abierta** (FR-025): espera al siguiente ingreso con código, como dice CU-19 7a.
8. **Sucursales nuevas** (FR-018): solo el Administrador entra automáticamente.

Agregado después, aprobado por la persona responsable del proyecto el 2026-12-29:

9. **Aviso al juntar dos perfiles** (FR-012, CU-19-E57): advierte, no bloquea, porque en una tienda pequeña una persona puede cubrir dos puestos. Se revisa por sucursal, igual que se suman los permisos. Está pendiente de construir: el contrato de la vista previa de perfiles de una persona aún no trae estos avisos.

Ajustes de los prototipos antes de construir esas pantallas, hechos el 2026-12-16 (dos vistas nuevas en `web-perfiles.html` y cuatro en `web-usuarios.html`):

- Agregar la ventana para corregir nombre y correo.
- Agregar la vista de Usuarios de una persona designada, y Usuarios en su menú.
- Permitir que una persona designada con «Desactivar» apague un perfil.
- Mostrar la contraseña temporal al reactivar una cuenta y el aviso a quien recibe una designación.
- Corregir dos ejemplos que las reglas no permiten: Ana figura como creadora de «Caja de apoyo Miraflores», que confirma separaciones y ella no; y Raúl cambia «Jefe de tienda», que abre cajas y él no.

Dependencias y cambios en lo ya construido:

- El ingreso, la sesión de 30 minutos y la página de ingreso existen desde H1.
- Con esta parte, quien no tiene perfil ve «Aún no tienes perfil» en lugar del aviso de sucursal de H1-E6, y las sucursales salen de los perfiles (FR-005). Está anotado en la especificación 005.
- El sistema empieza con una Administradora creada en la instalación, con contraseña temporal; conecta su celular en el primer ingreso.
- Fijar los límites se hace aquí; aplicarlos en ventas y compras llega con esos módulos (Sprints 7 y 9).
- El plan divide el trabajo en un PR por historia de usuario.

## Out of Scope

- Registrar, aprobar y quitar equipos; Mi cuenta; «Olvidé mi contraseña»; recordar el equipo y avisos por correo: especificación siguiente del Sprint 3.
- PIN de turno, PIN del vendedor y autorización de un supervisor (Sprint 9).
- El menú de la app según permisos: llega con su primer módulo. Aquí, la app pide el código cuando corresponde y el servidor aplica los permisos.
- Crear o editar sucursales.
- Pantalla general de auditoría: aquí se ve el historial de perfiles y de personas.
- Eliminar perfiles o usuarios, y cambiar el usuario con el que alguien entra.
- Permisos por horario o con fecha de término.
- Enlazar usuarios con la ficha del colaborador (módulo Personal).

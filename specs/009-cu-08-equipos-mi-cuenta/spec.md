# Feature Specification: Equipos de la app y Mi cuenta (CU-08, Sprint 3)

**Feature Branch**: `chore/spec-009-equipos-mi-cuenta` (carpeta `specs/009-cu-08-equipos-mi-cuenta`)

**Created**: 2026-12-29

**Status**: Borrador, por aprobar. De las diez decisiones de Assumptions, el 2026-12-29 se confirmaron seis (3, 4, 6, 8, 9 y 10) y siguen abiertas cuatro (1, 2, 5 y 7). La Parte A se puede aprobar antes que la Parte B.

**Input**: User description: "Segunda parte de la seguridad del Sprint 3: registrar, aprobar y revocar equipos POS (RF-SEC-07), Mi cuenta en la web y en la app (RF-SEC-21, sin PIN ni huella), recuperar la contraseña por correo y recordar el equipo 7 días (RF-SEC-02)."

**Cubre**:

- De CU-08, lo que la especificación 007 dejó para después: el equipo registrado, la contraseña olvidada, el equipo recordado y la cuenta propia.
- RF-SEC-07 completo, RF-SEC-21 menos el PIN y la huella o el rostro (Sprint 9), y la parte de RF-SEC-02 sobre no repetir el código por 7 días.
- RF-SEC-10 y RF-SEC-11 en estos cambios; RN-23, RNF-08, RNF-09, RNF-10, RNF-13, RNF-22, RNF-23 y RNF-29; ADR-004 y ADR-014; diseño en `docs/02` §3.1.
- Recuperar la contraseña por correo, que todavía no tiene un requisito propio en `docs/01` (ver «Cambios propuestos a los documentos»).

Prototipos aprobados el 2026-12-15:

- `prototipos-v2/web/web-usuarios.html`: `dispositivos`, `dispositivo-nuevo`, `dispositivo-codigo` y `dispositivo-quitar`.
- `prototipos-v2/app/app-acceso.html`: `registrar`, `registrar-error`, `por-aprobar`, `inicio`, `login`, `mi-cuenta` y `sin-acceso`.
- `prototipos-v2/web/web-acceso.html`: `recuperar`, `recuperar-enviado`, `contrasena-nueva` y `mfa-codigo`.
- `prototipos-v2/web/web-mi-cuenta.html`: `cuenta`, `contrasena` y `celular`.

**Por qué**: hoy cualquier teléfono con la app sirve para entrar si alguien conoce una contraseña, y un equipo robado no se puede apagar desde lejos. Por eso la app no puede salir a producción, y la venta con PIN (CU-17) necesita saber desde qué caja se vende. Además, quien olvida su contraseña o cambia de celular depende siempre del Administrador.

## User Scenarios & Testing *(mandatory)*

Formato: **Dado** / **Cuando** / **Entonces**, con ID `CU-08-E<n>` que cada prueba debe citar. Datos de ejemplo, todos ficticios, con fecha 22/02/2027:

- Sucursales Centro, Miraflores y San Isidro.
- Elena Paredes y Beatriz Luna, Administradoras en todas las sucursales, con el celular conectado para el código.
- Raúl Benavides, Gerente, con el celular conectado; Silvia Campos, Contadora, con accesos delicados y sin celular conectado todavía.
- Ana Torres, Supervisora en Miraflores, con el celular conectado.
- Jorge Ramos, Comprador en Miraflores y San Isidro, con correo y con un teléfono de trabajo.
- Lucía Vargas, Cajera en Centro. Marco Huamán y Diego Ramos, Vendedores en Centro; Diego tiene un teléfono de trabajo.
- Omar, un perfil de prueba que solo administra equipos y solo en Miraflores.
- Caja 1 y Caja 3 de Centro, y Lector del depósito de Miraflores.

«Equipo» es la tablet, el teléfono o el lector Android que usa la app. «Navegador» es el programa con el que se abre la web en una computadora.

## Parte A. Equipos de la app

### User Story 1 - Registrar un equipo y aprobarlo (Priority: P1)

Elena da nombre y sucursal a un equipo nuevo y obtiene un código. Alguien de la tienda lo escribe en la app. El equipo muestra tres palabras, la tienda se las dice a Elena por teléfono y ella lo aprueba si son las mismas que ve en su pantalla.

**Why this priority**: sin equipos registrados la app no puede salir a producción, y CU-17 no puede empezar.

**Independent Test**: registrar Caja 3 de Centro con un código, comparar las palabras y aprobarla; repetir con un código vencido, uno usado y uno rechazado.

**Acceptance Scenarios**:

1. **CU-08-E1** **Dado** que Elena abre Dispositivos y toca «Registrar equipo», **Cuando** elige Centro y Caja, escribe «Caja 3» y toca «Generar código», **Entonces** ve un código de 8 letras y números, y la hora en que vence, 15 minutos después.
2. **CU-08-E2** **Dado** que Centro ya tiene un equipo «Caja 1» que no se ha quitado, **Cuando** Elena escribe «caja 1» para Centro, **Entonces** ve que ya hay un equipo con ese nombre y no recibe un código; para San Isidro sí puede usarlo.
3. **CU-08-E3** **Dado** un código vigente para Caja 3, **Cuando** alguien lo escribe en la app de una tablet, **Entonces** la tablet muestra «Falta que lo aprueben» con tres palabras, y Elena ve Caja 3 primera en la lista, «Por aprobar», con las mismas tres palabras.
4. **CU-08-E4** **Dado** que las palabras coinciden, **Cuando** Elena toca «Aprobar equipo» y en la tablet tocan «Comprobar ahora», **Entonces** la tablet muestra «Equipo aprobado» y permite iniciar sesión.
5. **CU-08-E5** **Dado** que la tienda dicta unas palabras distintas, **Cuando** Elena toca «Rechazar», **Entonces** ese equipo ve «Este equipo ya no tiene acceso», y para intentarlo otra vez necesita un código nuevo.
6. **CU-08-E6** **Dado** un código vencido, usado, anulado o que nunca existió, **Cuando** alguien lo escribe en la app, **Entonces** ve siempre el mismo mensaje, «Ese código ya no sirve», y no se registra nada.
7. **CU-08-E7** **Dado** que en un equipo se escribieron 5 códigos incorrectos seguidos, **Cuando** alguien escribe otro, aunque sea bueno, **Entonces** debe esperar 15 minutos.
8. **CU-08-E8** **Dado** que la tablet envió un código bueno y se cortó internet antes de la respuesta, **Cuando** lo envía otra vez esa misma tablet, **Entonces** ve «Falta que lo aprueben» y en la lista hay un solo equipo.
9. **CU-08-E9** **Dado** que Elena elige «Celular de una persona», **Cuando** escoge a Diego y Centro, **Entonces** el equipo queda a su nombre y así se ve en la lista.
10. **CU-08-E10** **Dado** que Omar administra equipos solo en Miraflores, **Cuando** abre Dispositivos, **Entonces** ve solo los de Miraflores; si envía directo al servidor un registro o una aprobación para Centro, se rechaza y el intento queda registrado.

---

### User Story 2 - La app funciona solo en equipos aprobados (Priority: P1)

El servidor responde a la app solo si la solicitud sale de un equipo aprobado y la persona puede usarlo.

**Why this priority**: registrar equipos no sirve de nada si el servidor atiende igual a los demás.

**Independent Test**: enviar solicitudes con una sesión válida desde un equipo sin registrar, uno por aprobar, uno aprobado y uno al que se le copió la sesión de otro.

**Acceptance Scenarios**:

1. **CU-08-E11** **Dado** un equipo sin registrar o por aprobar, **Cuando** pide datos con un usuario y una contraseña correctos, **Entonces** el servidor lo rechaza sin devolver ningún dato, también en las pruebas y en staging.
2. **CU-08-E12** **Dado** que Caja 1 de Centro está aprobada, **Cuando** Lucía inicia sesión en ella, **Entonces** entra y trabaja con los datos de Centro.
3. **CU-08-E13** **Dado** que alguien copia la sesión de Lucía de Caja 1 a otro equipo, **Cuando** la usa desde ahí, **Entonces** el servidor la rechaza.
4. **CU-08-E14** **Dado** que alguien captura una solicitud que envió Caja 1, **Cuando** la envía otra vez o le cambia un dato, **Entonces** el servidor la rechaza y no cambia nada.
5. **CU-08-E15** **Dado** que Ana trabaja solo en Miraflores, **Cuando** inicia sesión en Caja 1 de Centro, **Entonces** no recibe datos y la app le dice que no trabaja en esa sucursal; Elena, que trabaja en todas, sí entra.
6. **CU-08-E16** **Dado** el teléfono registrado a nombre de Jorge, **Cuando** Jorge inicia sesión, **Entonces** trabaja con Miraflores y San Isidro; **Cuando** lo intenta Marco, **Entonces** no entra y la app le dice que ese teléfono es de otra persona.
7. **CU-08-E17** **Dado** que Lucía cierra su sesión en Caja 1, **Cuando** otra persona de Centro abre la app, **Entonces** el equipo sigue aprobado y le pide solo su usuario y su contraseña.
8. **CU-08-E18** **Dado** que Lucía intenta desde Caja 1 algo que no tiene permitido, **Cuando** se consulta el registro, **Entonces** dice «Caja 1, Centro» como equipo.

---

### User Story 3 - Quitar un equipo desde lejos (Priority: P1)

Un equipo se pierde, lo roban o ya no se usa. Elena lo quita desde la web y deja de servir.

**Why this priority**: es la respuesta a un robo; mientras no exista, la app no debe usarse con datos reales.

**Independent Test**: quitar un equipo con conexión y otro sin conexión, volver a conectar el segundo y registrar de nuevo el primero.

**Acceptance Scenarios**:

1. **CU-08-E19** **Dado** que Caja 1 está en uso, **Cuando** Elena la quita y escribe el motivo, **Entonces** el servidor rechaza su siguiente solicitud, y la app borra los datos guardados y muestra «Este equipo ya no tiene acceso».
2. **CU-08-E20** **Dado** que quitaron un equipo que estaba sin internet, **Cuando** se conecta otra vez con la app abierta, **Entonces** borra sus datos y muestra el mismo aviso; mientras siga sin internet, lo guardado deja de verse a las 12 horas del último ingreso, como hasta hoy.
3. **CU-08-E21** **Dado** la ventana para quitar un equipo, **Cuando** Elena no escribe el motivo, **Entonces** no puede quitarlo, tampoco enviando la solicitud directo al servidor.
4. **CU-08-E22** **Dado** que Elena quitó Caja 1, **Cuando** quiere usarla otra vez, **Entonces** debe registrarla con un código nuevo y aprobarla; la anterior sigue en la lista, «Sin acceso», con quién la quitó, cuándo y por qué.
5. **CU-08-E23** **Dado** que Jorge tiene su teléfono y una computadora con sesión abierta, **Cuando** Elena quita el teléfono, **Entonces** su sesión de la computadora sigue abierta.
6. **CU-08-E24** **Dado** una persona sin permiso para quitar equipos, **Cuando** envía esa solicitud al servidor, **Entonces** se rechaza, el equipo sigue funcionando y el intento queda registrado.

---

## Parte B. Mi cuenta y el ingreso

### User Story 4 - Recuperar la contraseña por correo (Priority: P1)

Quien olvidó su contraseña pide un enlace, lo recibe en su correo del trabajo y crea una nueva sin llamar a nadie.

**Why this priority**: es el pedido más común en cualquier sistema; hoy detiene a la persona hasta que un Administrador esté disponible.

**Independent Test**: pedir el enlace con una cuenta normal, una sin correo, una dada de baja, una bloqueada y un usuario inventado; usar el enlace dos veces y después de vencido.

**Acceptance Scenarios**:

1. **CU-08-E25** **Dado** que Jorge tiene correo, **Cuando** toca «Olvidé mi contraseña», escribe su usuario y toca «Enviar enlace», **Entonces** ve «Revisa tu correo» y el enlace le llega en 5 minutos como máximo.
2. **CU-08-E26** **Dado** un usuario que no existe, uno sin correo o uno dado de baja, **Cuando** alguien pide el enlace, **Entonces** ve la misma pantalla en un tiempo parecido y no se envía nada.
3. **CU-08-E27** **Dado** que Jorge abre el enlace, **Cuando** crea una contraseña que cumple las reglas, **Entonces** la anterior deja de servir, se cierran todas sus sesiones de la web y de la app, y entra con la nueva.
4. **CU-08-E28** **Dado** un enlace ya usado, con más de 30 minutos o pedido antes de que Jorge cambiara su contraseña, **Cuando** alguien lo abre, **Entonces** ve que ya no sirve y puede pedir otro.
5. **CU-08-E29** **Dado** que Raúl entra con código, **Cuando** recupera su contraseña por correo, **Entonces** al entrar debe escribir también el código: el enlace nunca lo reemplaza.
6. **CU-08-E30** **Dado** que Silvia tiene accesos delicados y no conectó su celular, **Cuando** pide el enlace, **Entonces** ve la misma pantalla y no se envía: un Administrador le da una contraseña temporal.
7. **CU-08-E31** **Dado** que la cuenta de Marco se bloqueó por 5 intentos fallidos, **Cuando** crea una contraseña nueva desde su correo, **Entonces** puede entrar de inmediato.
8. **CU-08-E32** **Dado** que se pidieron 3 enlaces para Jorge en una hora, **Cuando** alguien pide otro, **Entonces** ve la misma pantalla y no se envía.
9. **CU-08-E33** **Dado** que Diego está en el ingreso de la app, **Cuando** toca «Olvidé mi contraseña», **Entonces** hace lo mismo en el navegador del teléfono y después entra en la app con la contraseña nueva.

---

### User Story 5 - Cambiar mi contraseña y mi celular (Priority: P2)

Cada persona abre Mi cuenta, ve qué puede hacer y cambia lo suyo.

**Why this priority**: evita pedidos al Administrador, pero la tienda puede trabajar unos días sin esto: él ya puede dar contraseñas y quitar celulares.

**Independent Test**: cambiar la contraseña y el celular de Ana con datos buenos y malos, encender y apagar el código de Marco, e intentar cambiar la cuenta de otra persona.

**Acceptance Scenarios**:

1. **CU-08-E34** **Dado** que Ana abre Mi cuenta en la web, **Cuando** mira sus datos, **Entonces** ve sus perfiles con sus sucursales, los módulos a los que entra y sus límites, sin poder cambiarlos; no ve nada del PIN.
2. **CU-08-E35** **Dado** que Ana escribe bien su contraseña actual, **Cuando** guarda una nueva que cumple las reglas, **Entonces** la anterior deja de servir, sus otras sesiones se cierran en un minuto como máximo y la que está usando sigue abierta.
3. **CU-08-E36** **Dado** que Ana escribe mal su contraseña actual, **Cuando** intenta cambiarla, **Entonces** no cambia y el fallo cuenta para el bloqueo de 5 intentos.
4. **CU-08-E37** **Dado** una contraseña nueva de menos de 8 caracteres, con su usuario o que no se repite igual, **Cuando** Ana la escribe, **Entonces** ve qué regla falta y no puede guardarla.
5. **CU-08-E38** **Dado** que Ana cambió de teléfono y conserva el anterior, **Cuando** escribe un código del anterior y conecta el nuevo, **Entonces** los códigos del anterior dejan de servir y sus otras sesiones se cierran.
6. **CU-08-E39** **Dado** que Ana empezó a cambiar de celular, **Cuando** sale antes de conectar el nuevo, **Entonces** el anterior sigue sirviendo.
7. **CU-08-E40** **Dado** que el perfil de Marco no exige el código, **Cuando** enciende «Pedir código del celular» y conecta su teléfono, **Entonces** se lo piden desde su próximo ingreso; **Cuando** lo apaga, **Entonces** debe escribir antes un código bueno.
8. **CU-08-E41** **Dado** que el perfil de Elena exige el código, **Cuando** abre Mi cuenta, **Entonces** ese interruptor está encendido y fijo, con «Tu perfil lo necesita»; si envía el cambio directo al servidor, se rechaza.
9. **CU-08-E42** **Dado** que Diego abre Mi cuenta en la app, **Cuando** la mira, **Entonces** ve su nombre, su perfil y su sucursal, y puede cambiar su contraseña o cerrar su sesión; no ve el PIN ni la huella. **Dado** que no hay internet, **Entonces** ve lo mismo, y cambiar la contraseña le dice que necesita internet.
10. **CU-08-E43** **Dado** que Marco cambia la solicitud para nombrar a Diego, **Cuando** llega al servidor, **Entonces** no cambia la cuenta de Diego ni recibe datos suyos.

---

### User Story 6 - No repetir el código por 7 días (Priority: P2)

Quien entra con código puede pedir que no se lo pidan en ese navegador por 7 días. La contraseña se pide siempre.

**Why this priority**: Elena y Raúl entran varias veces al día; sin esto escriben el código cada vez.

**Independent Test**: entrar con código y la opción encendida, volver a entrar en el mismo navegador y en otro, adelantar 7 días y repetir después de cada cambio que la anula.

**Acceptance Scenarios**:

1. **CU-08-E44** **Dado** que Elena enciende «No pedirlo en este equipo por 7 días» y escribe un código bueno, **Cuando** cierra su sesión y entra otra vez en ese navegador, **Entonces** le piden solo su contraseña y usa todos sus módulos, también los delicados.
2. **CU-08-E45** **Dado** que pasaron 7 días desde ese código, aunque Elena haya entrado todos los días, **Cuando** entra otra vez, **Entonces** le piden el código.
3. **CU-08-E46** **Dado** el navegador donde Elena encendió la opción, **Cuando** entra Raúl, **Entonces** a él sí le piden su código; **Cuando** Elena entra en otro navegador, **Entonces** también se lo piden.
4. **CU-08-E47** **Dado** que Elena apaga «Recordar este equipo» en Mi cuenta, **Cuando** entra otra vez, **Entonces** le piden el código.
5. **CU-08-E48** **Dado** un navegador recordado, **Cuando** Elena cambia o recupera su contraseña, cambia de celular, u otra Administradora le da una contraseña, le quita el celular o cierra sus sesiones, **Entonces** en el próximo ingreso le piden el código en todos sus navegadores.
6. **CU-08-E49** **Dado** que Raúl inicia sesión en la app, **Cuando** le piden el código, **Entonces** no ve la opción de recordar.

---

### User Story 7 - Ver mis sesiones y enterarme de un ingreso extraño (Priority: P2)

Cada persona ve dónde tiene su cuenta abierta, cierra lo que no reconoce y recibe un correo cuando alguien entra desde un equipo nuevo.

**Why this priority**: ayuda a notar un robo de contraseña; el Administrador ya puede cerrar sesiones.

**Independent Test**: abrir la cuenta de Ana en dos navegadores y en la app, cerrar una sesión, y entrar desde un navegador nuevo con el aviso encendido y apagado.

**Acceptance Scenarios**:

1. **CU-08-E50** **Dado** que Ana tiene tres sesiones abiertas, **Cuando** abre Mi cuenta en la web, **Entonces** ve cada una con su navegador, o con el nombre del equipo si es de la app, y su último uso; la que está usando dice «Este equipo, ahora».
2. **CU-08-E51** **Dado** esa lista, **Cuando** Ana cierra una sesión, **Entonces** en un minuto como máximo deja de recibir datos, y si ese navegador estaba recordado, vuelve a pedir el código.
3. **CU-08-E52** **Dado** que Marco envía la solicitud para cerrar una sesión de Ana, **Cuando** llega al servidor, **Entonces** se rechaza y la sesión de Ana sigue abierta.
4. **CU-08-E53** **Dado** que Ana tiene correo y «Avisarme por correo» encendido, **Cuando** alguien entra con su cuenta desde un navegador o equipo que ella no había usado, **Entonces** recibe en 5 minutos como máximo un correo con la fecha, la hora, el navegador o equipo y qué hacer si no fue ella.
5. **CU-08-E54** **Dado** que Ana ya entró desde ese navegador, **Cuando** entra otra vez, **Entonces** no recibe otro correo; con el interruptor apagado no recibe ninguno.
6. **CU-08-E55** **Dado** que Marco no tiene correo, **Cuando** abre Mi cuenta, **Entonces** «Avisarme por correo» está apagado y sin poder tocarse, y dice que pida al Administrador agregar su correo.

---

### Edge Cases

**Equipos**

- Elena cierra la ventana del código sin anotarlo: genera otro para el mismo nombre y el anterior deja de servir.
- Alguien ajeno escribe el código antes que la tienda: su equipo queda «Por aprobar» con otras palabras, Elena lo rechaza y genera uno nuevo. Sin aprobación no recibe ningún dato.
- Dos personas aprueban y rechazan el mismo equipo a la vez: vale la primera; la segunda ve cómo quedó y quién lo decidió.
- Un equipo por aprobar no tiene internet: conserva sus palabras y «Comprobar ahora» le dice que no hay conexión.
- Se desinstala la app o se borran sus datos: el equipo pierde su registro y necesita un código nuevo. El anterior sigue en la lista hasta que alguien lo quite; mientras tanto, su nombre está ocupado.
- El equipo tiene mal la hora: la app sigue funcionando o le dice que la corrija. Nunca falla sin decir por qué.
- Un equipo pasa a otra tienda, cambia de nombre o de dueño: se quita y se registra otra vez.
- Dan de baja a la dueña de un teléfono: deja de entrar, como en la especificación 007, y sus datos se borran al conectarse. El teléfono sigue en la lista hasta que alguien lo quite; si la reactivan, vuelve a servirle.
- A la dueña de un teléfono le cambian las sucursales: el teléfono trabaja con las nuevas.
- Se cierra una sucursal: nadie trabaja en sus cajas; si se abre otra vez, vuelven a servir sin registrarlas.
- Un equipo registrado lleva más de 24 horas sin comunicarse: se ve «Sin conexión». No pierde su registro por eso.

**Cuenta e ingreso**

- El servicio de correo no responde: la pantalla de «Olvidé mi contraseña» no cambia, el sistema reintenta mientras el enlace sirva y el equipo técnico recibe un aviso. El Administrador puede dar una contraseña temporal.
- El correo de una persona está mal escrito: el enlace llega a otra persona, que tendría que abrirlo en 30 minutos. El correo muestra solo el nombre y el usuario, ningún dato de la tienda. El Administrador lo corrige en Usuarios.
- Dos personas comparten el mismo correo: cada enlace dice de qué usuario es y cambia solo esa cuenta.
- Una persona perdió su celular: no puede cambiarlo desde Mi cuenta; lo quita un Administrador (CU-19-E36).
- La única Administradora olvida su contraseña: la recupera por correo si ya conectó su celular.
- Una persona con contraseña temporal sin usar pide el enlace: puede crear la suya y la temporal deja de servir.
- Alguien pide muchos enlaces para molestar a Jorge: recibe 3 por hora como máximo, y su contraseña y sus sesiones no cambian mientras no abra uno.
- Alguien borra las cookies de su navegador: le piden el código y, si tiene el aviso encendido, recibe un correo, porque el sistema ya no reconoce ese navegador.
- El primer ingreso de una cuenta no envía aviso.
- Un perfil deja de exigir el código a una persona: su celular sigue conectado y desde ese momento puede apagarlo en Mi cuenta.

## Requirements *(mandatory)*

### Functional Requirements

**Registrar y aprobar equipos**

- **FR-001**: Registrar un equipo DEBE pedir su sucursal, para qué se usará (caja, depósito o celular de una persona) y un nombre de hasta 60 caracteres. El nombre no se repite entre los equipos sin quitar de la misma sucursal, sin distinguir mayúsculas ni tildes. Si es el celular de una persona, DEBE elegirse una persona activa que trabaje en esa sucursal.
- **FR-002**: El código DEBE tener 8 letras y números que no se confundan entre sí, vencer a los 15 minutos, servir para un solo equipo y poder anularse. Generar otro para el mismo nombre y sucursal anula el anterior. No queda escrito en registros ni en el historial.
- **FR-003**: La app DEBE aceptar el código escrito a mano, sin distinguir mayúsculas ni espacios, o leído de un cuadro QR con la cámara. Un código que no sirve DEBE dar siempre el mismo mensaje, sin decir la causa.
- **FR-004**: Tras 5 códigos incorrectos seguidos, un equipo DEBE esperar 15 minutos. El servidor DEBE frenar también a quien prueba códigos sin usar la app.
- **FR-005**: Un equipo que usó su código DEBE quedar «Por aprobar», sin acceso a ningún dato. El equipo y la web DEBEN mostrar las mismas tres palabras, que salen de la identidad de ese equipo: otro equipo muestra otras. Repetir el envío desde el mismo equipo NO DEBE crear otro registro.
- **FR-006**: Aprobar DEBE dejar el equipo en uso; rechazar DEBE dejarlo sin acceso. La identidad del equipo se crea en él y NO DEBE poder copiarse a otro.
- **FR-007**: La lista DEBE mostrar nombre, sucursal, último uso y estado: «Por aprobar», «Activo», «Sin conexión» (más de 24 horas sin comunicarse) o «Sin acceso». Primero van los que esperan aprobación. La ficha DEBE mostrar el modelo, la persona dueña si la hay, y quién generó el código, lo aprobó, lo rechazó o lo quitó, y cuándo.

**Usar equipos**

- **FR-008**: El servidor DEBE atender a la app solo si la solicitud viene de un equipo activo y lo demuestra en cada una; una sesión copiada a otro equipo, una solicitud repetida o una alterada se rechazan. Los reintentos normales de la app NO DEBEN rechazarse por eso ni aplicarse dos veces.
- **FR-009**: Termina la excepción de la especificación 005 que dejaba usar la app sin registro en local y staging: la regla DEBE valer en todos los entornos.
- **FR-010**: En una caja o un equipo de depósito DEBE entrar solo quien trabaja en su sucursal, y ver únicamente los datos de ella. En el celular de una persona DEBE entrar solo esa persona, con todas sus sucursales. Si no puede entrar, la app DEBE decir por qué en una frase.
- **FR-011**: Cerrar la sesión, dejar que venza o actualizar la app NO DEBE quitar el registro del equipo.
- **FR-012**: Lo que se haga desde la app DEBE quedar en el historial y en la lista de sesiones con el nombre y la sucursal del equipo.

**Quitar equipos**

- **FR-013**: Quitar un equipo DEBE pedir un motivo de hasta 300 caracteres y regir desde la siguiente solicitud de ese equipo. No cierra las sesiones de la persona en otros equipos.
- **FR-014**: Un equipo quitado o rechazado que se comunica con el servidor DEBE borrar los datos y las sesiones guardados en él, y mostrar que ya no tiene acceso. Para volver a usarlo necesita un código nuevo. Su ficha anterior se conserva.

**Recuperar la contraseña**

- **FR-015**: Desde el ingreso de la web y de la app, una persona DEBE poder pedir un enlace con su usuario. La respuesta DEBE ser la misma y tardar parecido exista o no la cuenta, tenga o no correo.
- **FR-016**: El enlace DEBE enviarse solo al correo registrado de una cuenta activa, vencer a los 30 minutos y servir una vez. Cambiar la contraseña por cualquier camino DEBE anular los enlaces anteriores. Como máximo se envían 3 por hora a una cuenta.
- **FR-017**: Crear la contraseña desde el enlace DEBE aplicar las reglas de siempre (8 caracteres como mínimo y sin el usuario), cerrar todas las sesiones, anular la temporal si había una y quitar el bloqueo por intentos fallidos.
- **FR-018**: El enlace NO DEBE reemplazar el código del celular. A una persona con accesos delicados que todavía no conectó su celular NO DEBE enviársele: si no, quien lea su correo podría conectar el suyo.

**Mi cuenta**

- **FR-019**: Mi cuenta DEBE mostrar a cada persona sus perfiles con sus sucursales, y en la web también sus módulos y límites, sin poder cambiarlos. Cada persona DEBE ver y cambiar solo su propia cuenta.
- **FR-020**: Cambiar la contraseña DEBE pedir la actual en ese momento, aunque la sesión esté abierta, y aplicar las reglas de siempre. Los fallos cuentan para el bloqueo de 5 intentos. La contraseña DEBE escribirse solo en la página de ingreso, tanto desde la web como desde la app.
- **FR-021**: Cambiar de celular DEBE pedir un código del anterior; el anterior sirve hasta conectar el nuevo.
- **FR-022**: Quien no está obligado a usar el código DEBE poder encenderlo, y apagarlo con un código bueno. Quien está obligado NO DEBE poder apagarlo.
- **FR-023**: Cambiar la contraseña o el celular propios DEBE cerrar las demás sesiones de esa persona en 60 segundos como máximo y conservar la que está usando.
- **FR-024**: La web DEBE mostrar las sesiones abiertas de la persona y permitir cerrar una por una las que no está usando, con efecto en 60 segundos como máximo.
- **FR-025**: En la app, Mi cuenta DEBE permitir cambiar la contraseña y cerrar la sesión, y verse también sin internet. El celular del código, las sesiones, el equipo recordado y los avisos se manejan en la web.

**Recordar el equipo**

- **FR-026**: Al escribir un código bueno en la web, la persona DEBE poder pedir que ese navegador no se lo pida por 7 días, contados desde ese momento y sin alargarse con el uso. El plazo es un parámetro. La opción está apagada al inicio y no se ofrece en la app.
- **FR-027**: Lo recordado DEBE valer solo para esa persona en ese navegador, y nunca reemplaza la contraseña. Entrar así cuenta como haber entrado con código para los accesos delicados.
- **FR-028**: Lo recordado DEBE dejar de valer al apagarlo en Mi cuenta, al cerrar esa sesión desde la lista y, en todos los navegadores, al cambiar o recuperar la contraseña, al cambiar o quitar el celular, al dar una contraseña temporal, al dar de baja y cuando el Administrador cierra las sesiones. Cerrar la propia sesión con «Cerrar sesión» no lo quita.

**Avisos por correo**

- **FR-029**: Cuando una persona con correo entra desde un navegador o equipo que no había usado antes, el sistema DEBE avisarle por correo, salvo que lo haya apagado. El aviso está encendido al inicio y no se envía en el primer ingreso de la cuenta. Si el correo falla, la persona entra igual.
- **FR-030**: Los correos DEBEN estar en español, decir de qué usuario se trata y qué hacer si no fue esa persona, y no incluir contraseñas, códigos ni datos de la tienda. El aviso de equipo nuevo NO DEBE traer enlaces.

**Permisos, historial y errores**

- **FR-031**: Cada operación DEBE declarar y verificar en el servidor su permiso y su sucursal. Equipos: `device:view` (ver), `device:create` (generar y anular códigos), `device:approve` (aprobar y rechazar) y `device:revoke` (quitar); los cuatro son delicados y de inicio solo los tiene el Administrador. Cuenta propia: `self:view` y `session:close`, que ya existen, y `self:edit`, nuevo, para la contraseña, el celular, lo recordado y los avisos; los tiene toda persona con cuenta, solo sobre la suya.
- **FR-032**: DEBEN quedar en el registro que no se puede cambiar: generar y anular un código, registrar, aprobar, rechazar y quitar un equipo; pedir un enlace para una cuenta que existe, recuperar o cambiar la contraseña; cambiar, encender o apagar el celular; recordar u olvidar un navegador; cerrar una sesión propia, encender o apagar los avisos, y cada intento rechazado por falta de permiso. Con persona si se conoce, fecha y equipo, y nunca con la contraseña, el código ni el enlace.
- **FR-033**: Los errores DEBEN mostrarse junto al campo en una frase corta, el botón DEBE estar apagado hasta completar, y el servidor DEBE revisar las mismas reglas (RNF-29).

### Key Entities *(include if feature involves data)*

- **Equipo**: nombre, sucursal, uso, modelo, persona dueña si es un celular, su identidad que no se puede copiar, estado, último uso, y quién lo registró, aprobó o quitó, cuándo y por qué.
- **Código de registro**: equipo que se va a registrar, vencimiento, quién lo generó y si ya se usó o se anuló.
- **Enlace de recuperación**: cuenta, vencimiento y si ya se usó.
- **Navegador recordado**: persona, navegador y hasta cuándo no se pide el código.
- **Navegador o equipo conocido**: persona y desde dónde ya entró, para no repetir el aviso.
- **Preferencia de avisos**: si la persona recibe el correo de equipo nuevo.
- **Sesión**: ya existe desde H1; suma el equipo registrado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En la prueba con usuarios, una persona en la oficina y otra en la tienda registran y aprueban un equipo en menos de 3 minutos, sin ayuda técnica.
- **SC-002**: Ninguna solicitud de un equipo sin registrar, por aprobar, rechazado o quitado recibe datos, comprobado de forma automática en todas las operaciones de la app y en cada cambio.
- **SC-003**: En 50 equipos quitados seguidos, el 100 % queda sin acceso en su siguiente solicitud, y la app con conexión borra sus datos en menos de 1 minuto.
- **SC-004**: El 95 % de los correos de recuperación y de aviso llega al servidor de correo de la persona en menos de 1 minuto, y el 99 % en menos de 5.
- **SC-005**: Con usuarios que existen y que no existen, ni el mensaje ni el tiempo de respuesta permiten distinguirlos, medido en 100 intentos de cada uno.
- **SC-006**: Una persona recupera su contraseña en menos de 3 minutos desde que le llega el correo, sin ayuda.
- **SC-007**: Ninguno de los intentos de cambiar la cuenta de otra persona, enviados directo al servidor, tiene efecto.
- **SC-008**: Demostrar que la solicitud viene de un equipo aprobado agrega menos de 50 milisegundos en el 95 % de las solicitudes de la app.
- **SC-009**: Con 50 equipos, la lista y la ficha se muestran en menos de 1 segundo en el 95 % de los casos.
- **SC-010**: Las pantallas web se usan solo con teclado, las de la app con el lector de pantalla del teléfono, y todas cumplen el contraste de RNF-13.

## Assumptions

### Decisiones

Cada una dice lo que propone esta especificación. Estado al 2026-12-29, según lo que respondió la persona responsable del proyecto. Confirmar una decisión no aprueba la especificación.

| Decisión | Estado | Qué falta |
|---|---|---|
| 1. Una especificación en dos partes | Abierta | Su respuesta |
| 2. Quién entra en cada equipo | Abierta | Su respuesta, y saber cómo se cobra hoy en la tienda |
| 3. Dónde se escribe la contraseña | Confirmada | |
| 4. Sin enlace para quien no conectó su celular | Confirmada | |
| 5. Servicio de correo | Abierta | Confirmar el proveedor, el dominio de la empresa y quién administra su configuración |
| 6. Plazos | Confirmada | |
| 7. Recordar por 7 días | Abierta | Elegir entre pedir el código cada 7 días por navegador o en cada ingreso |
| 8. Cerrar las otras sesiones | Confirmada | |
| 9. Se acaba la app sin registro | Confirmada | |
| 10. Aviso de equipo nuevo encendido | Confirmada | |

1. **Una sola especificación, en dos partes.** Las cuatro piezas cambian el mismo módulo, el mismo contrato y el mismo servicio de ingreso, que en este proyecto se tocan en una sola rama a la vez: dos especificaciones no permitirían avanzar en paralelo. La Parte A no depende de la B, va primero y basta para CU-17. Si el correo se atrasa, la Parte A se aprueba y se construye sola.
2. **Quién entra en cada equipo** (FR-010): en una caja o depósito, solo quien trabaja en esa sucursal; en el celular de una persona, solo ella, con todas sus sucursales. No estaba escrito en ningún documento. Falta saber si el vendedor lleva la venta a una caja central o cobra él mismo; ninguna de esas formas cambia esta regla. Que el vendedor prepare la venta en su equipo y la envíe a la caja no está en los documentos: si se quiere, necesita su propia especificación.
3. **Dónde se escribe la contraseña** (FR-020): solo en la página de ingreso. El prototipo de Mi cuenta la pide en una ventana del ERP; se propone que «Cambiar» lleve a la página de ingreso y vuelva. Así el ERP nunca ve una contraseña, y la web y la app hacen lo mismo. Cambia un prototipo aprobado.
4. **Sin enlace para quien tiene accesos delicados y no conectó su celular** (FR-018). Afecta solo a cuentas nuevas o a las que les quitaron el celular.
5. **Servicio de correo.** El sistema todavía no envía ninguno y no hay proveedor elegido. Una persona debe decidir cuál se contrata y desde qué dirección se envía. Hace falta para la historia 4 y para los avisos de la 7; lo demás no lo espera. El resumen diario de stock (especificación 003) usará el mismo. En conversación está Resend, enviando desde el dominio de la empresa y sin servidor propio; no está confirmado. Antes de contratarlo hay que revisar la Ley 29733, porque recibiría nombres y correos del personal.
6. **Plazos**: 30 minutos para el enlace, 3 enlaces por hora y 24 horas para ver un equipo «Sin conexión». Los 15 minutos del código, los 5 minutos del correo y los 7 días ya estaban en los prototipos o en los requisitos.
7. **Recordar es solo para la web** (FR-026 y FR-027): 7 días fijos, no en la app, porque las cajas se comparten. Entrar así vale como entrar con código; si no, no serviría a quienes más lo necesitan. Lo que se recuerda es el código, nunca la contraseña, que se pide siempre. Si se elige pedir el código en cada ingreso, sale la historia 6 con lo que depende de ella (CU-08-E44 a E49, FR-026 a FR-028 y lo de navegador recordado en CU-08-E51, FR-025, FR-031 y FR-032), y hay que cambiar RF-SEC-02.
8. **Cambiar la contraseña o el celular cierra las otras sesiones** (FR-023), y la que se está usando sigue.
9. **Se acaba la app sin registro** (FR-009): al publicar la Parte A en staging, los teléfonos de prueba dejan de entrar hasta que se registren.
10. **El aviso de equipo nuevo empieza encendido** (FR-029), como en el prototipo, para quien tiene correo.

### Pantallas

Aprobar, rechazar y quitar equipos sí está dibujado: `web-usuarios.html`, vistas `dispositivos`, `dispositivo-nuevo`, `dispositivo-codigo` y `dispositivo-quitar`. Falta dibujar o ajustar, antes de construir cada historia:

| Dónde | Qué falta | Historia |
|---|---|---|
| Web, Dispositivos | El cuadro QR junto al código: la app ofrece «Escanear código QR» y la web no lo muestra | 1 |
| Web, Dispositivos | Elegir a la persona al registrar «Celular de una persona» | 1 |
| Web, Dispositivos | La lista vacía, que es lo primero que verá Elena | 1 |
| Web, Dispositivos | «Lo rechazó» y el motivo en la ficha de un equipo sin acceso | 1 y 3 |
| Web, Dispositivos | Un ejemplo que las reglas no permiten: Patricia León figura como quien registró Caja 3 y su perfil no tiene Dispositivos | 1 |
| App, registro | Espera de 15 minutos, sin conexión y cámara para el QR | 1 |
| App, ingreso | «No trabajas en esta sucursal» y «Este teléfono es de otra persona» | 2 |
| Página de ingreso | Enlace que ya no sirve, y las vistas de recuperar en el ancho de un teléfono | 4 |
| Correos | Los dos textos: recuperar la contraseña e ingreso desde un equipo nuevo | 4 y 7 |
| Web, Mi cuenta | «Cambiar» contraseña lleva a la página de ingreso (decisión 3) | 5 |
| Web, Mi cuenta | Ventana que pide un código antes de apagar «Pedir código del celular» | 5 |
| Web, Mi cuenta | «Recordar este equipo» solo se apaga; se enciende al escribir un código | 6 |
| Web, Mi cuenta | «Avisarme por correo» para quien no tiene correo | 7 |
| Web, Mi cuenta | Las sesiones dicen «tienda Miraflores»; el sistema conoce el navegador, no el lugar | 7 |

Partes dibujadas que esperan a su sprint y no se muestran todavía: el PIN y la huella en Mi cuenta (9), «Puede tener ventas sin enviar» y el aviso de ventas perdidas al quitar un equipo (12), y la pestaña «Para marcar asistencia» (asistencia).

### Dependencias

- El ingreso, las sesiones y la app existen desde H1. El código del celular, la contraseña temporal, el bloqueo, el cierre de sesiones y el historial vienen de la especificación 007, cuya historia 6 termina ahora en la web: esta parte empieza después de integrarla.
- CU-17 (especificación 001) usa de aquí el equipo activo, su sucursal, su persona dueña y su identidad para firmar.
- Dispositivos es parte de Administración y no se vende aparte (especificación 008).
- El plan divide el trabajo en un PR por historia, en el orden 1, 2, 3 y después 4 a 7. Las historias 1 y 2 se publican juntas en staging.

Por comprobar en el plan, porque puede cambiar lo que ve la persona:

- Si el servicio de ingreso trae lo de recordar 7 días por navegador o hace falta una extensión (`docs/02` §3.1 lo dejó pendiente). Se comprueba primero.
- Si puede enviar el enlace sin revelar si la cuenta existe, tampoco por el tiempo de respuesta.
- Cuánto dura abierta la página «Crea tu contraseña». Otro hilo lo está midiendo. Importa porque una página que quedó abierta podría guardar una contraseña después de que otra persona la cambió (especificación 007, `research.md` R13), y el enlace por correo abre esa misma página.

### Cambios propuestos a los documentos

No se aplicaron; esperan la aprobación.

- **`docs/01`**: agregar RF-SEC-22, «Recuperar la contraseña con un enlace de un solo uso enviado al correo registrado», prioridad M, Sprint 3. Hoy ningún requisito lo pide y solo aparece en el prototipo y en la especificación 007.
- **`docs/01`, RF-SEC-07**: precisar que un equipo es de una sucursal o de una persona, y quién puede entrar en él (decisión 2).
- **`docs/02` §2.4**: agregar las tablas de equipos y códigos de registro. Otras tablas ya nombran `device_id` y ninguna lo define.
- **`docs/02` §3.1**: resolver el «por verificar» del equipo recordado y sumar la recuperación por correo.
- **`docs/02` §3.2**: detallar `device:*` en sus cuatro acciones y agregar `self:edit` a «Cualquier colaborador con usuario».
- **`docs/02` §10**: el proveedor de correo (decisión 5), en un ADR si se contrata un servicio externo, porque recibe datos personales (Ley 29733).
- **ADR-004 y especificación 005**: anotar que terminó la excepción temporal de H1.
- **Especificación 007, SC-007**: aclarar que un navegador recordado cuenta como ingreso con código.

## Out of Scope

- PIN de turno, PIN del vendedor, huella y rostro, también en Mi cuenta: Sprint 9.
- Vender sin internet, enviar lo pendiente y los números de contingencia por equipo: Sprint 12. Qué pasa con las ventas sin enviar de un equipo quitado se revisa ahí.
- Formas de marcar asistencia y equipo de la tienda para marcar: módulo de asistencia.
- Detectar equipos alterados, ubicar un equipo en el mapa, y bloquear el teléfono entero o borrar algo fuera de la app.
- Cambiar el nombre, la sucursal o la persona de un equipo ya registrado.
- Registrar las computadoras que usan la web.
- Que cada persona cambie su nombre o su correo: lo hace el Administrador (especificación 007).
- Recuperar la contraseña por WhatsApp o mensaje de texto, y códigos de respaldo para el celular.
- Avisos por correo de otros cambios de la cuenta.
